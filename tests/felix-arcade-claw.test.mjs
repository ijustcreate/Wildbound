import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give,ITEMS} from '../src/items.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM} from '../src/felix-arcade-layout.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {createClawStock,ensureClawStock,sanitizeClawStock,awardClawPrize,claimHeldClawPrize,clawPrizeDef} from '../src/felix-arcade-claw-stock.mjs';
import {createClawGame,clawGripTarget} from '../src/felix-arcade-claw.mjs';
const count=(p,t)=>p.inventory.filter(i=>i?.type===t).reduce((n,i)=>n+i.qty,0)
function newNative(random=.42){
 const g=new Game(()=>random,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer'),q=g.addPlayer('pad:1','Friend');
 p.profileId='portrait-player-a';q.profileId='portrait-player-b';give(p.inventory,'floo_powder',2);
 assert.equal(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok,true);g.trainTest.preparing=false;
 return {g,p,q}
}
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
  const stock=createClawStock(seed,'claw-test-'+seed);assert.equal(stock.entries.length,18);
  assert.ok(stock.entries.filter(p=>p.type==='potion').length>=3);
  assert.equal(stock.entries.filter(p=>clawPrizeDef(p.type).kind==='weapon').length,4);
  assert.equal(stock.entries.filter(p=>clawPrizeDef(p.type).kind==='jar').length,3);
  assert.ok(stock.entries.filter(p=>clawPrizeDef(p.type).kind==='essence').length>=2&&stock.entries.filter(p=>clawPrizeDef(p.type).kind==='essence').length<=3);
  assert.ok(stock.entries.every(p=>ITEMS[p.type]&&!ITEMS[p.type].devOnly&&!ITEMS[p.type].questReward));
 }
});
test('complete crane animation actual skillful grab adds native prize exactly once, shared stock decrements and persists',()=>{
 const {g,p,q}=newNative();g.trainTest.felixArcadeClaw=createClawStock(17,'claw-grab-17');
 const machine=createClawGame({game:g,hero:p});machine.start();
 // Choose an actual easy potion with known position and move via real public pointer.
 const item=g.trainTest.felixArcadeClaw.entries.find(p=>p.type==='potion');
 const before=count(p,item.type),beforeStock=machine.getState().remaining;
 aim(machine,item.id);assert.equal(machine.getState().selected?.type,item.type);const result=drop(machine);
 assert.equal(result.remaining,beforeStock-1);assert.equal(count(p,item.type),before+item.qty);assert.equal(item.status,'claimed');assert.equal(result.result.ok,true);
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
 const other=createClawGame({game:g,hero:p});other.start();other.restart();assert.equal(other.getState().remaining,18);
 // Far corner, deliberately outside any target radius.
 other.update(.034,{pointerX:15,pointerY:167,pointerTap:true});step(other,3);assert.equal(other.getState().selected,null);const state=drop(other);assert.equal(state.remaining,18);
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
