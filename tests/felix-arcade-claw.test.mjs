import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give,ITEMS} from '../src/items.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM} from '../src/felix-arcade-layout.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {createClawStock,ensureClawStock,sanitizeClawStock,awardClawPrize,reserveClawPrize,claimHeldClawPrize,clawPrizeDef,CLAW_CHUTE,clawChuteContains,clawSlipOutcome,CLAW_FRESH_STOCK_COUNT} from '../src/felix-arcade-claw-stock.mjs';
import {clawExtrusionPixel,clawPrizeArtSpec} from '../src/felix-arcade-claw-art.mjs';
import {createClawGame,clawGripTarget} from '../src/felix-arcade-claw.mjs';
const count=(p,t)=>p.inventory.filter(i=>i?.type===t).reduce((n,i)=>n+i.qty,0)
function newNative(random=.42){
 const g=new Game(()=>random,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer'),q=g.addPlayer('pad:1','Friend');
 p.profileId='portrait-player-a';q.profileId='portrait-player-b';p.coins=q.coins=100;give(p.inventory,'floo_powder',2);
 give(p.inventory,'real_world_pixel');give(q.inventory,'real_world_pixel');
 assert.equal(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok,true);g.trainTest.preparing=false;
 return {g,p,q}
}
const claim=(game,touch=false)=>{game.update(.034,touch?{pointerTap:true,pointerX:139,pointerY:197}:{secondary:true});game.update(.034,{});return game.getState()};
const step=(game,n)=>{for(let i=0;i<n*30;i++)game.update(1/30,{})};
function aim(game,id){let s=game.getState();const prize=s.prizes.find(p=>p.id===id);assert.ok(prize);game.update(.034,{pointerX:prize.screen.x,pointerY:prize.screen.y,pointerTap:true});game.update(.034,{});step(game,3);return game.getState()}
function drop(game){game.update(.034,{action:true});game.update(.034,{});step(game,5);return game.getState()}
test('native new expedition generates finite shared stock once; reopening and save/reload preserve exact record',()=>{
 const {g,p,q}=newNative();const stock=ensureClawStock(g);assert.ok(stock.entries.length>=15);assert.ok(stock.entries.every(i=>ITEMS[i.type]&&i.status==='stock'));
 const same=ensureClawStock(g);assert.equal(stock,same);
 const contents=JSON.stringify(stock);const a=createClawGame({game:g,hero:p}),b=createClawGame({game:g,hero:q});a.start();a.dispose();b.start();b.dispose();assert.equal(JSON.stringify(stock),contents);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.deepEqual(ensureClawStock(restored),stock);
 const other=newNative();assert.notEqual(other.g.trainTest.felixArcadeClaw.runId,stock.runId);
});
test('stock has ordinary health supplies, varied weapons, actual jars, few essences and no exclusive developer items',()=>{
 for(let seed=1;seed<=30;seed++){
  const stock=createClawStock(seed,'claw-test-'+seed);assert.equal(stock.entries.length,CLAW_FRESH_STOCK_COUNT);
  assert.ok(stock.entries.filter(p=>p.type==='potion').length>=3);
  assert.equal(stock.entries.filter(p=>clawPrizeDef(p.type).kind==='weapon').length,4);
  assert.equal(stock.entries.filter(p=>clawPrizeDef(p.type).kind==='jar').length,3);assert.equal(stock.entries.filter(p=>p.type==='chocolate_frog').length,2);
  assert.equal(stock.entries.filter(p=>p.type==='magic_essence').length,1);assert.equal(stock.entries.filter(p=>p.type==='dark_essence').length,2);assert(stock.entries.filter(p=>p.type==='magic_essence'||p.type==='dark_essence').every(p=>p.qty===1));assert(stock.entries.filter(p=>p.type==='fruit').length>=3);assert(stock.entries.some(p=>p.type==='apple'));assert(stock.entries.filter(p=>p.type==='arrow').length>=2&&stock.entries.filter(p=>p.type==='arrow').every(p=>p.qty===5));assert(!stock.entries.some(p=>p.type==='torch'));assert.equal(new Set(stock.entries.filter(p=>clawPrizeDef(p.type).kind==='weapon').map(p=>p.type)).size,4);
  assert.ok(stock.entries.filter(p=>clawPrizeDef(p.type).kind==='essence').length>=3&&stock.entries.filter(p=>clawPrizeDef(p.type).kind==='essence').length<=4);
  assert.ok(stock.entries.every(p=>ITEMS[p.type]&&!ITEMS[p.type].devOnly&&(!ITEMS[p.type].questReward||p.type==='chocolate_frog')));assert.ok(stock.entries.every(p=>!clawChuteContains(p.x,p.z,clawPrizeDef(p.type).radius)));
 }
});
test('complete crane animation delivers to owner tray, explicit claim adds native prize exactly once',()=>{
 const {g,p,q}=newNative();g.trainTest.felixArcadeClaw=createClawStock(17,'claw-grab-17');
 const machine=createClawGame({game:g,hero:p});machine.start();
 // Choose an actual easy potion with known position and move via real public pointer.
 const item=g.trainTest.felixArcadeClaw.entries.find(p=>p.type==='potion');
 const before=count(p,item.type),beforeStock=machine.getState().remaining;
 aim(machine,item.id);assert.equal(machine.getState().selected?.type,item.type);const result=drop(machine);
 assert.equal(result.remaining,beforeStock-1);assert.equal(count(p,item.type),before);assert.equal(item.status,'held');assert.equal(result.result.ok,true);assert.equal(result.reserved,1);assert.equal(result.personalClaims,0);
 assert.equal(result.claw.x,CLAW_CHUTE.x);assert.equal(result.claw.z,CLAW_CHUTE.z);assert.equal(result.phase,'aim');
 assert.equal(awardClawPrize(g,q,g.trainTest.felixArcadeClaw,item.id).reason,'other-owner');
 machine.dispose();const reopened=createClawGame({game:g,hero:p});reopened.start();assert.equal(reopened.getState().reserved,1);assert.equal(count(p,item.type),before);
 claim(reopened,true);assert.equal(count(p,item.type),before+item.qty);assert.equal(item.status,'claimed');assert.equal(reopened.getState().reserved,0);assert.equal(reopened.getState().personalClaims,1);
 claim(reopened,true);assert.equal(count(p,item.type),before+item.qty);reopened.dispose();
 assert.equal(awardClawPrize(g,p,g.trainTest.felixArcadeClaw,item.id).ok,false);
 assert.equal(awardClawPrize(g,q,g.trainTest.felixArcadeClaw,item.id).ok,false);
 machine.dispose();const next=createClawGame({game:g,hero:q});next.start();assert.equal(next.getState().remaining,beforeStock-1);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));const entry=restored.trainTest.felixArcadeClaw.entries.find(x=>x.id===item.id);
 assert.equal(entry.status,'claimed');assert.equal(count(restored.players[0],item.type),before+item.qty);assert.equal(awardClawPrize(restored,restored.players[0],restored.trainTest.felixArcadeClaw,item.id).ok,false);
});
test('mid-lift cancellation and miss never grant; restart and reopen cannot reroll',()=>{
 const {g,p}=newNative();g.trainTest.felixArcadeClaw=createClawStock(17,'claw-cancel-17');const machine=createClawGame({game:g,hero:p});machine.start();
 const item=g.trainTest.felixArcadeClaw.entries.find(p=>p.type==='potion'),before=count(p,item.type);
 aim(machine,item.id);machine.update(.034,{action:true});step(machine,1.4);assert.ok(['closing','lifting'].includes(machine.getState().phase));machine.dispose();
 assert.equal(item.status,'stock');assert.equal(count(p,item.type),before);
 const other=createClawGame({game:g,hero:p});other.start();other.restart();assert.equal(other.getState().remaining,CLAW_FRESH_STOCK_COUNT);
 // Far corner, deliberately outside any target radius.
 other.update(.034,{pointerX:15,pointerY:167,pointerTap:true});step(other,3);assert.equal(other.getState().selected,null);const state=drop(other);assert.equal(state.remaining,CLAW_FRESH_STOCK_COUNT);
});
test('full backpack reserves winner-only item, no duplicate, claim after capacity frees; bottle metadata native',()=>{
 const {g,p,q}=newNative();const stock=ensureClawStock(g),item=stock.entries.find(i=>i.type.startsWith('caught_'));p.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));
 const result=awardClawPrize(g,p,stock,item.id);assert.equal(result.reason,'full');assert.equal(item.status,'held');assert.equal(item.owner,p.profileId);assert.equal(awardClawPrize(g,q,stock,item.id).reason,'other-owner');
 assert.equal(claimHeldClawPrize(g,p,stock).reason,'full');p.inventory[31]=null;
 const ok=claimHeldClawPrize(g,p,stock);assert.equal(ok.ok,true);assert.equal(item.status,'claimed');assert.equal(p.inventory[31].captureContainer,'empty_jar');assert.equal(p.inventory[31].type,item.type);assert.equal(claimHeldClawPrize(g,p,stock).reason,'none');
});
test('profile claim receipt reconciles an older saved stock state and prevents cross-player duplicate',()=>{
 const {g,p,q}=newNative();let stock=ensureClawStock(g),entry=stock.entries.find(i=>i.type==='potion');const old=structuredClone(stock);assert.equal(awardClawPrize(g,p,stock,entry.id).ok,true);
 // Simulate profile save completing before older world checkpoint: native
 // reconciliation restored the newer profile with durable claimed bit.
 g.trainTest.felixArcadeClaw=old;stock=ensureClawStock(g);assert.equal(stock.entries.find(i=>i.id===entry.id).status,'claimed');assert.equal(awardClawPrize(g,q,stock,entry.id).reason,'claimed');
});
test('grip geometry deterministic and invalid stock quarantine cannot create prizes',()=>{
 const a={id:'prize-0',type:'potion',x:25,z:20,h:0,status:'stock'},b={id:'prize-1',type:'legendary_essence',x:29,z:20,h:0,status:'stock'};
 assert.equal(clawGripTarget([a,b],25,20).p,a);assert.equal(clawGripTarget([a,b],29,20).p,b);assert.equal(clawGripTarget([a,b],80,50),null);
 assert.equal(sanitizeClawStock({version:1,entries:[{id:'prize-0',type:'not-valid',qty:1,x:20,z:30,status:'stock'}]}).entries.length,0);
});

test('precision mode and last aim persist per owner and matching adventure; interrupted drop cannot replay an inventory award',()=>{
 const {g,p,q}=newNative();g.trainTest.felixArcadeClaw=createClawStock(17,'claw-save-17');
 const a=createClawGame({game:g,hero:p});a.start();a.update(.034,{secondary:true});a.update(.034,{});
 assert.ok(a.getState().precision);
 const item=g.trainTest.felixArcadeClaw.entries.find(p=>p.type==='potion');
 const before=count(p,item.type);aim(a,item.id);a.update(.034,{action:true});step(a,1.4);
 const snapshot=JSON.parse(JSON.stringify(a.exportSave()));a.dispose();
 const b=createClawGame({game:g,hero:p});assert.equal(b.importSave(snapshot),true);assert.equal(b.getState().phase,'aim');assert.equal(b.getState().mode,'paused');assert.equal(b.getState().attempts,1);assert.equal(b.getState().remaining,CLAW_FRESH_STOCK_COUNT);assert.equal(count(p,item.type),before);assert.ok(b.getState().precision);
 b.setPaused(false);aim(b,item.id);const delivered=drop(b);assert.equal(delivered.result.ok,true);assert.equal(count(p,item.type),before);assert.equal(delivered.reserved,1);const result=claim(b);assert.equal(count(p,item.type),before+item.qty);assert.equal(result.personalClaims,1);assert.ok(result.score>0);
 const afterScore=result.score;b.dispose();
 const c=createClawGame({game:g,hero:p});assert.equal(c.importSave(snapshot),true);assert.equal(c.getState().score,afterScore);assert.equal(c.getState().remaining,CLAW_FRESH_STOCK_COUNT-1);assert.equal(count(p,item.type),before+item.qty);
 const d=createClawGame({game:g,hero:q});assert.equal(d.importSave(snapshot),false);assert.equal(d.getState().score,0);
});

test('owner tray survives session reload and a full pack without auto-claiming',()=>{
 const {g,p,q}=newNative();const stock=ensureClawStock(g),item=stock.entries.find(i=>i.type.startsWith('caught_'));
 assert.equal(reserveClawPrize(g,p,stock,item.id).ok,true);assert.equal(reserveClawPrize(g,p,stock,item.id).reason,'held');
 assert.equal(reserveClawPrize(g,q,stock,item.id).reason,'other-owner');
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));const a=restored.players[0],b=restored.players[1];
 const other=createClawGame({game:restored,hero:b});other.start();assert.equal(other.getState().reserved,0);other.dispose();
 a.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));
 const owner=createClawGame({game:restored,hero:a});owner.start();assert.equal(owner.getState().reserved,1);assert.equal(count(a,item.type),0);
 claim(owner);assert.equal(owner.getState().reserved,1);assert.equal(owner.getState().result.reason,'full');
 a.inventory[31]=null;claim(owner);assert.equal(owner.getState().reserved,0);assert.equal(a.inventory[31].type,item.type);assert.equal(a.inventory[31].captureContainer,'empty_jar');
});
test('claw starts and parks over physical shaft; closing jaws gently nudge neighbouring loose stock',()=>{
 const {g,p}=newNative();const stock=g.trainTest.felixArcadeClaw=createClawStock(17,'claw-nudge-17');
 const entries=stock.entries;for(let i=0;i<entries.length;i++)entries[i].status='claimed';
 const grabbed=entries[0],neighbor=entries[1];Object.assign(grabbed,{type:'potion',qty:1,x:54,z:30,status:'stock'});Object.assign(neighbor,{type:'potion',qty:1,x:64.4,z:30,status:'stock'});
 const machine=createClawGame({game:g,hero:p});machine.start();
 assert.equal(machine.getState().claw.x,CLAW_CHUTE.x);assert.equal(machine.getState().claw.z,CLAW_CHUTE.z);
 // No drop attempt can be initiated in the empty shaft.
 machine.update(.034,{action:true});machine.update(.034,{});assert.equal(machine.getState().attempts,0);
 aim(machine,grabbed.id);const before=machine.getState().prizes.find(e=>e.id===neighbor.id);const result=drop(machine);
 assert.equal(result.reserved,1);assert.equal(result.claw.x,CLAW_CHUTE.x);assert.equal(result.claw.z,CLAW_CHUTE.z);
 const moved=result.prizes.find(e=>e.id===neighbor.id);assert.ok(moved&&moved.x>before.x+.05);
 assert.ok(!clawChuteContains(moved.x,moved.z,clawPrizeDef(moved.type).radius));
});

test('seeded slip outcomes occur once per valid paid attempt at intended population rate',()=>{
 let top=0,travel=0;const n=50000;for(let i=1;i<=n;i++){const outcome=clawSlipOutcome(1389,i);assert.equal(outcome,clawSlipOutcome(1389,i));if(outcome==='top')top++;if(outcome==='travel')travel++;}
 assert(top/n>.09&&top/n<.11,top);assert(travel/(n-top)>.045&&travel/(n-top)<.055,travel);
});
function slipFixture(reason){
 const {g,p}=newNative(),seed=Array.from({length:500},(_,i)=>i+1).find(s=>clawSlipOutcome(s,1)===reason);assert(seed);
 const record=createClawStock(seed,'claw-slip-'+reason+'-'+seed);g.trainTest.felixArcadeClaw=record;
 for(const e of record.entries)e.status='claimed';
 const item=record.entries[0],neighbor=record.entries[1];Object.assign(item,{type:'potion',qty:1,x:55,z:28,status:'stock'});Object.assign(neighbor,{type:'potion',qty:1,x:66,z:28,status:'stock'});
 const machine=createClawGame({game:g,hero:p});machine.start();aim(machine,item.id);
 return {machine,g,p,item,neighbor,record,seed};
}
test('actual top and transit slips visibly shake, fall from suspended height, retain stock and charge exactly one gold',()=>{
 for(const reason of ['top','travel']){
 const {machine,g,p,item,record}=slipFixture(reason),before=p.coins,beforeItems=count(p,item.type);
 machine.update(1/60,{action:true});let maxWiggle=0,maxHeight=0,sawPhase=false;
 for(let i=0;i<330;i++){const st=machine.update(1/60,{});if(st.carried)maxWiggle=Math.max(maxWiggle,Math.abs(st.carried.wiggle));if(st.result?.reason===reason){sawPhase=true;maxHeight=Math.max(maxHeight,st.prizes.find(v=>v.id===item.id)?.h||0);}}
 assert(sawPhase,reason);assert(maxWiggle>1,reason);assert(maxHeight>20,reason);assert.equal(machine.getState().phase,'aim');
 assert.equal(record.dropSerial,1);assert.equal(p.coins,before-1);assert.equal(item.status,'stock');assert.equal(machine.getState().reserved,0);assert.equal(count(p,item.type),beforeItems);
 assert.equal(claim(machine).reserved,0);assert.equal(count(p,item.type),beforeItems);
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(saved.trainTest.felixArcadeClaw.dropSerial,1);assert.equal(saved.trainTest.felixArcadeClaw.entries[0].status,'stock');
 }
});
test('still hook is straight; x/z steering stops after quarter second and hook physically swings before grab',()=>{
 const {machine,p}=slipFixture(null),gold=p.coins;
 machine.update(1/60,{action:true});let st=machine.getState(),initial={x:st.claw.x,z:st.claw.z};
 for(let i=0;i<20;i++)st=machine.update(1/60,{});
 assert.equal(st.claw.hookX,st.claw.x);assert.equal(st.claw.hookZ,st.claw.z);assert.equal(st.claw.x,initial.x);assert.equal(st.claw.z,initial.z);
 const second=slipFixture(null),m=second.machine;
 m.update(1/60,{action:true,x:.7,y:.7});let peakX=0,peakZ=0;
 for(let i=0;i<17;i++){st=m.update(1/60,{x:.7,y:.7});peakX=Math.max(peakX,Math.abs(st.claw.swayX));peakZ=Math.max(peakZ,Math.abs(st.claw.swayZ));}
 assert(st.claw.x>initial.x+2&&st.claw.z>initial.z+2);assert(peakX>.1&&peakZ>.1);assert(peakX<=1.8&&peakZ<=1.5);
 const stopped={x:st.claw.x,z:st.claw.z};
 for(let i=0;i<30;i++)st=m.update(1/60,{x:-1,y:-1});
 assert.equal(st.claw.x,stopped.x);assert.equal(st.claw.z,stopped.z);assert.equal(second.p.coins,100-1);assert.equal(p.coins,gold-1);
});
test('new denser stock supports all 28 receipt IDs; legacy records do not replenish; edge shade retains material hue',()=>{
 const old=createClawStock(6,'claw-legacy-test');old.entries=old.entries.slice(0,18);delete old.dropSerial;const migrated=sanitizeClawStock(old);assert.equal(migrated.entries.length,18);assert.equal(migrated.dropSerial,0);
 const {g,p}=newNative();const stock=ensureClawStock(g);assert.equal(stock.entries.length,28);const last=stock.entries[27];assert.equal(last.id,'prize-27');assert(awardClawPrize(g,p,stock,last.id).ok);assert.equal(awardClawPrize(g,p,stock,last.id).ok,false);
 const loaded=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(loaded.trainTest.felixArcadeClaw.entries[27].status,'claimed');
 assert.deepEqual(clawExtrusionPixel(200,60,20,.56),[112,34,11]);assert(clawExtrusionPixel(20,60,200,.56)[2]>100);assert(clawPrizeArtSpec({type:'potion',id:'prize-1'}).flatten<.8);
});

test('recent cart motion persists into paid drop, whereas settled hook stays vertical; same fixed-step result with chunked frames',()=>{
 const a=slipFixture(null),b=slipFixture(null);
 for(const m of [a.machine,b.machine]){for(let i=0;i<10;i++)m.update(1/60,{x:.7,y:.5});m.update(1/60,{});m.update(1/60,{action:true});}
 let s=a.machine.getState();assert(Math.abs(s.claw.swayX)>.05&&Math.abs(s.claw.swayZ)>.05);
 for(let i=0;i<90;i++)a.machine.update(1/60,{});
 for(let i=0;i<45;i++)b.machine.update(1/30,{});
 const sa=a.machine.getState(),sb=b.machine.getState();assert.equal(sa.phase,sb.phase);assert.equal(sa.result?.reason,sb.result?.reason);assert.deepEqual(sa.claw,sb.claw);
});

test('boxed chocolate frog is a real stock prize, delivered and claimed just once for one gold',()=>{
 const {g,p}=newNative(),stock=createClawStock(17,'claw-boxed-frog-17');g.trainTest.felixArcadeClaw=stock;
 const item=stock.entries.find(e=>e.type==='chocolate_frog');const m=createClawGame({game:g,hero:p});m.start();
 const before=count(p,item.type),gold=p.coins;aim(m,item.id);assert.equal(m.getState().selected.type,item.type);const result=drop(m);
 assert.equal(result.reserved,1);assert.equal(result.result.type,item.type);assert.equal(p.coins,gold-1);claim(m,true);assert.equal(count(p,item.type),before+1);claim(m,true);assert.equal(count(p,item.type),before+1);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(restored.trainTest.felixArcadeClaw.entries.find(e=>e.id===item.id).status,'claimed');assert.equal(count(restored.players[0],item.type),before+1);m.dispose();
});

test('old torch and older arrow quantities stay valid; fresh bundle is five arrows and the real claim grants five',()=>{
 const {g,p}=newNative(),stock=createClawStock(17,'claw-variety-arrow-17');g.trainTest.felixArcadeClaw=stock;
 const entry=stock.entries.find(e=>e.type==='arrow');assert.equal(entry.qty,5);
 const legacy=structuredClone(stock);Object.assign(legacy.entries[0],{type:'torch',qty:1});Object.assign(legacy.entries[1],{type:'arrow',qty:3});const restored=sanitizeClawStock(legacy);assert.equal(restored.entries[0].type,'torch');assert.equal(restored.entries[1].qty,3);
 for(const e of stock.entries)if(e!==entry)e.status='claimed';
 const m=createClawGame({game:g,hero:p});m.start();const before=count(p,'arrow'),gold=p.coins;aim(m,entry.id);assert.equal(m.getState().selected.type,'arrow');const result=drop(m);assert.equal(result.reserved,1);assert.equal(p.coins,gold-1);claim(m,true);assert.equal(count(p,'arrow'),before+5);claim(m,true);assert.equal(count(p,'arrow'),before+5);
 const loaded=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(loaded.trainTest.felixArcadeClaw.entries.find(e=>e.id===entry.id).status,'claimed');assert.equal(count(loaded.players[0],'arrow'),before+5);m.dispose();
});
