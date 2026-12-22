import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsSurface,wildLandsTravel} from '../src/wild-lands-world.mjs';
import {trainInteraction,trainPrompt,trainWorldBlocked} from '../src/train-test.mjs';
import {npcDialogueAction,npcDialogueView} from '../src/npc-quests.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {count,equip,fitsSlot,give,ITEMS} from '../src/items.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
import {REEDWATCH_CAST,REEDWATCH_GATE,REEDWATCH_WARDS,REEDWATCH_BLIND,REEDWATCH_STONES,
 reedwatchSurface,reedwatchClearsScenery,inReedwatch,
 REEDWATCH_CAMP_SHELTER,REEDWATCH_MILL,REEDWATCH_TREES,REEDWATCH_ALTAR,reedwatchBlocked} from '../src/reedwatch-layout.mjs';
import {drawReedwatchActor} from '../src/reedwatch-art.mjs';
import {nativeWaterRuns} from '../src/wild-lands-art.mjs';
import {REEDWATCH_REWARD,tickReedwatch,tickVentress} from '../src/reedwatch.mjs';
import {REEDWATCH_GEAR,REEDWATCH_OUTFITS} from '../src/reedwatch-gear.mjs';

const actor=id=>REEDWATCH_CAST.find(p=>p.id===id);
function expedition(){
 const g=new Game(()=>.5,{deferWorld:true});
 g.addPlayer('keyboard','Reedwatch scout');
 g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 return g;
}
function place(p,point){
 Object.assign(p,{x:point.x,y:point.y,swimming:false,underBridge:false,trainRide:null,ui:null});
}
function talk(g,p,id,action){
 place(p,actor(id));
 assert.ok(trainInteraction(g,p));
 assert.equal(npcDialogueView(g,p).npc?.id,id);
 assert.ok(npcDialogueView(g,p).choices.some(c=>c.action===action),id+' offers '+action);
 npcDialogueAction(g,p,action);
 p.ui=null;
}

test('All ten Sisters use the same pale skin, including the duel and spirit rigs',()=>{
 const look=a=>{
  let appearance;
  const ctx={save(){},restore(){},fillRect(){},globalAlpha:1};
  assert.ok(drawReedwatchActor(ctx,a,0,a,{draw:(_,model)=>{appearance=model.appearance;}}));
  return appearance;
 };
 assert.equal(REEDWATCH_CAST.length,10);
 for(const a of REEDWATCH_CAST)assert.equal(look(a).skin,'#f6f5fd',a.name);
 for(const id of ['ventress','spirit']){
  const enemy={...actor(id),id:'enemy:1',reedwatchFighter:id};
  assert.deepEqual(look(enemy),look(actor(id)));
 }
 assert.equal(look({x:0,y:0,reedwatchFighter:'trooper'}).skin,'#a87d6a');
});

test('Reedwatch roofs leave passage behind them and the opening altar moves its footprint',()=>{
 const t={design:{wildLands:true},reedwatch:{parting:0}};
 for(const r of [REEDWATCH_CAMP_SHELTER,REEDWATCH_BLIND,REEDWATCH_MILL]){
  const x=r.x+r.w/2;
  assert.ok(reedwatchBlocked(t,x,r.y+r.h/2,6));
  assert.equal(reedwatchBlocked(t,x,r.y-8,6),false);
  assert.equal(reedwatchBlocked(t,x,r.y+r.h+8,6),false);
 }
 for(const tree of REEDWATCH_TREES){
  assert.ok(reedwatchBlocked(t,tree.x,tree.y,6));
  assert.equal(reedwatchBlocked(t,tree.x+17,tree.y,6),false);
 }
 const x=REEDWATCH_ALTAR.x+18,y=REEDWATCH_ALTAR.y+9;
 assert.ok(reedwatchBlocked(t,x,y,6));
 t.reedwatch.parting=1;
 assert.equal(reedwatchBlocked(t,x,y,6),false);
 assert.ok(reedwatchBlocked(t,x-36,y,6));
});

test('Reedwatch’s existing destination reaches the shrine without wet feet or visual-only platforms',()=>{
 const g=expedition(),p=g.players[0],t=g.trainTest,d=t.design;
 assert.ok(wildLandsTravel(g,'bayou-camp').ok);
 const route=[[p.x,p.y],[13262,2444],[13411,2444],[13411,2606],[13569,2606],[13569,2464],[13634,2464],[13647,2365]];
 for(let i=1;i<route.length;i++){
  const [ax,ay]=route[i-1],[bx,by]=route[i];
  const steps=Math.ceil(Math.hypot(bx-ax,by-ay)/4);
  for(let j=0;j<=steps;j++){
   const x=ax+(bx-ax)*j/steps,y=ay+(by-ay)*j/steps;
   assert.equal(wildLandsSurface(d,x,y),'grass',x+','+y+' is dry');
   assert.equal(trainWorldBlocked(g,x,y,7),false,x+','+y+' is walkable');
  }
 }
 for(const a of REEDWATCH_CAST)assert.equal(trainWorldBlocked(g,a.x,a.y,6),false,a.name+' has reachable footing');
 assert.equal(wildLandsSurface(d,13488,2555),'water');
 assert.ok(trainWorldBlocked(g,REEDWATCH_GATE.x+4,REEDWATCH_GATE.y+12,7));
 assert.ok(trainWorldBlocked(g,13487,2506,7),'the mill blocks walking');
});

test('The marsh fringe has wading depth in the world and shoreline renderer outside the quest boundary',()=>{
 const t={design:{wildLands:true}};
 for(const [x,y] of [[13045,2389],[13093,2603],[13533,2781],[13834,2542]]){
  assert.equal(inReedwatch(x,y),false);
  assert.equal(reedwatchSurface(x,y),'shallow');
  assert.equal(wildLandsSurface(t.design,x,y),'shallow');
  const runs=nativeWaterRuns(t.design,x-x%32,y-y%32);
  assert.ok(runs.shallow.some(([u,v,w,h])=>x>=u&&x<u+w&&y>=v&&y<v+h));
  assert.equal(reedwatchBlocked(t,x,y,6),false);
 }
 for(const {x,y} of REEDWATCH_STONES){
  assert.ok(reedwatchBlocked(t,x,y,6));
  assert.equal(reedwatchBlocked(t,x,y+13,6),false);
  assert.equal(reedwatchBlocked({design:{wildLands:true,activeRoom:'diagon'}},x,y,6),false);
 }
 assert.equal(reedwatchSurface(12960,2445),undefined,'the main road keeps its original surface');
 assert.equal(reedwatchSurface(13990,2555),undefined,'the railway stays outside the wetland');
 assert.equal(reedwatchClearsScenery({kind:'bayou_landing',x:13075,y:2412}),true);
 assert.equal(reedwatchClearsScenery({kind:'bayou_landing',x:12400,y:2412}),false);
});

test('Ward progress, the Trooper and per-player lantern claims survive a shared Wilds checkpoint',()=>{
 let g=expedition(),p=g.players[0];
 const q=g.addPlayer('pad-1','Second scout');
 assert.ok(wildLandsTravel(g,'bayou-camp').ok);
 talk(g,p,'talia','start');
 place(p,REEDWATCH_WARDS[0]);
 assert.match(trainPrompt(g,p),/LIGHT WARD LANTERN/);
 assert.ok(trainInteraction(g,p));
 place(q,REEDWATCH_WARDS[1]);assert.ok(trainInteraction(g,q));
 assert.equal(g.trainTest.reedwatch.wards,1,'the jammed lantern cannot be lit early');
 talk(g,q,'archer','archer');
 place(q,REEDWATCH_WARDS[1]);assert.ok(trainInteraction(g,q));
 talk(g,p,'merrin','trail');
 talk(g,q,'daka','ember');
 place(p,REEDWATCH_WARDS[2]);assert.ok(trainInteraction(g,p));
 tickReedwatch(g);tickReedwatch(g);
 let guards=g.enemies.filter(a=>a.reedwatchFighter==='trooper');
 assert.equal(guards.length,1);
 damageEnemy(guards[0],28,'physical',{g,p,secondary:true});
 const hp=guards[0].hp;
 g=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));p=g.players[0];
 tickReedwatch(g);guards=g.enemies.filter(a=>a.reedwatchFighter==='trooper');
 assert.equal(guards.length,1);
 assert.equal(guards[0].hp,hp);
 damageEnemy(guards[0],1000,'physical',{g,p,secondary:true});
 g.tickCombatActors(.05);
 assert.equal(g.trainTest.reedwatch.defeated,true);
 talk(g,p,'talzin','complete');
 assert.equal(trainWorldBlocked(g,REEDWATCH_GATE.x+4,REEDWATCH_GATE.y+12,7),false);
 talk(g,p,'talzin','claim');
 talk(g,g.players[1],'talzin','claim');
 for(const player of g.players){
  assert.equal(count(player,REEDWATCH_REWARD),1);
  place(player,actor('talzin'));trainInteraction(g,player);
  assert.equal(npcDialogueView(g,player).choices.some(c=>c.action==='claim'),false);
  player.ui=null;
 }
 g=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(g.trainTest.reedwatch.complete,true);
 assert.ok(g.players.every(player=>player.npcQuests.reedwatch.claimed));
});

test('Ventress telegraphs different attacks, misses a sidestep, and leaves an opening after the crosscut',()=>{
 const g=expedition(),p=g.players[0],hits=[];
 talk(g,p,'ventress','spar');
 tickReedwatch(g);
 const boss=g.enemies.find(e=>e.reedwatchFighter==='ventress');
 assert.ok(boss.hp>100);
 g.hurt=(player,amount)=>hits.push([player.id,amount]);
 const tick=(time=.04)=>tickVentress(g,boss,[p],time);
 const finish=()=>{
  for(let i=0;i<60&&boss.ventressMove;i++)tick();
  assert.equal(boss.ventressMove,null);
  assert.ok(boss.ventressRecovery>0);
 };
 place(p,{x:boss.x+36,y:boss.y});
 g.tickCombatActors(.04);
 assert.equal(boss.ventressMove?.style,'sweep');
 assert.equal(hits.length,0);
 finish();
 assert.equal(hits.length,1);
 tick(1);
 place(p,{x:boss.x+66,y:boss.y});
 tick();
 assert.equal(boss.ventressMove.style,'lunge');
 const start=boss.x;
 place(p,{x:p.x,y:p.y+25});
 finish();
 assert.ok(boss.x>start+45);
 assert.equal(hits.length,1);
 tick(1);
 boss.hp=boss.maxHp/2;
 place(boss,{x:13640,y:2421});
 place(p,{x:boss.x,y:boss.y-42});
 tick();
 assert.equal(boss.ventressMove.style,'lunge');
 const first=boss.ventressMove;
 place(p,{x:p.x-30,y:p.y});
 finish();
 assert.ok(boss.ventressRecovery<.25);
 tick(1);tick();
 assert.equal(boss.ventressMove.style,'lunge');
 assert.notEqual(boss.ventressMove.aim,first.aim,'the return lunge locks on again');
 place(p,{x:boss.x+36,y:boss.y+25});
 finish();
 tick(1);
 place(p,{x:boss.x+30,y:boss.y});
 tick();
 assert.equal(boss.ventressMove.style,'crosscut');
 finish();
 assert.ok(hits[1][1]>hits[0][1]);
 assert.ok(boss.ventressRecovery>.4);
});

test('Sisters offer only quest rewards and reject legacy outfit claims without removing owned gear',()=>{
 const g=expedition(),p=g.players[0];
 p.inventory=[{type:'reedwatch_trooper_helmet',qty:1}];
 p.equipment={chest:'reedwatch_talzin_robe'};
 p.npcQuests={reedwatch:{gear:{reedwatch_trooper_helmet:true}}};
 const before=JSON.stringify({inventory:p.inventory,equipment:p.equipment,quests:p.npcQuests});
 for(const complete of [false,true]){
  g.trainTest.reedwatch={wards:2,trail:true,complete,sparred:true};
  for(const a of REEDWATCH_CAST.filter(a=>!complete||a.id!=='spirit')){
   place(p,a);assert.ok(trainInteraction(g,p));
   const view=npcDialogueView(g,p);
   assert.equal(view.npc?.id,a.id);
   assert.equal(view.choices.some(c=>c.action.startsWith('gear:')),false,a.id);
   for(const id of Object.keys(REEDWATCH_GEAR))npcDialogueAction(g,p,'gear:'+id);
   assert.equal(JSON.stringify({inventory:p.inventory,equipment:p.equipment,quests:p.npcQuests}),before);
  }
 }
});

test('The Reedwatch cast keeps registered outfits and players earn and equip the quest set',()=>{
 const g=expedition(),p=g.players[0],id='reedwatch_duel_coat';
 for(const outfit of Object.values(REEDWATCH_OUTFITS))for(const [slot,item] of Object.entries(outfit))
  assert.ok(fitsSlot(item,slot),item+' fits '+slot);
 for(const item of Object.keys(REEDWATCH_GEAR))assert.equal(ITEMS[item].npcOnly,undefined);
 g.trainTest.reedwatch={wards:0,sparred:true};
 talk(g,p,'ventress','seek');
 assert.equal(count(p,id),0);
 talk(g,p,'talia','lesson');
 for(const point of REEDWATCH_WARDS.slice(0,2)){place(p,point);assert.ok(trainInteraction(g,p));}
 talk(g,p,'talia','earn');
 assert.equal(count(p,id),1);
 assert.ok(equip(p,p.inventory.findIndex(item=>item?.type===id)));
 assert.equal(p.equipment.chest,REEDWATCH_OUTFITS.ventress.chest);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const player=restored.players[0];
 assert.equal(player.equipment.chest,id);
 place(player,actor('ventress'));
 assert.ok(trainInteraction(restored,player));
 assert.equal(npcDialogueView(restored,player).choices.some(c=>c.action==='gear:'+id),false);
 const blades=['reedwatch_duel_blade','reedwatch_duel_offhand'];
 for(const blade of blades){
  assert.ok(give(player.inventory,blade));
  assert.ok(equip(player,player.inventory.findIndex(item=>item?.type===blade)));
 }
 assert.deepEqual([player.equipment.hand1,player.equipment.hand2],blades);
});

import {lessons,altarDoor,dressed} from '../src/reedwatch-lessons.mjs';
import {tickTrial,inTrial,travelTrial} from '../src/sister-trial.mjs';
import {saberColors} from '../src/reedwatch-gear.mjs';

test('Carried and equipped energy blades open the shrine before any lessons',()=>{
 const g=expedition(),p=g.players[0],t=g.trainTest;
 p.inventory=[];p.equipment={hand1:'iron_sword'};
 place(p,altarDoor);
 assert.equal(travelTrial(g,p,true),false);
 for(const [type,item] of Object.entries(ITEMS)){
  if(!item.energyBlade)continue;
  p.inventory=[{type,qty:1}];place(p,altarDoor);tickReedwatch(g,.5);
  assert.equal(t.reedwatch.parting,1,type);
  assert.equal(trainWorldBlocked(g,p.x,p.y,7),false);
  assert.match(trainPrompt(g,p),/ENTER NIGHTSISTER/,type);
  assert.ok(trainInteraction(g,p)&&inTrial(g,p),type);
  assert.equal(count(p,type),1);
  assert.ok(trainInteraction(g,p)&&!inTrial(g,p));
  p.inventory=[];p.equipment={[item.slot]:type};place(p,altarDoor);
  assert.match(trainPrompt(g,p),/ENTER NIGHTSISTER/,type);
  p.equipment={};
  assert.doesNotMatch(trainPrompt(g,p),/ENTER NIGHTSISTER/);
  assert.equal(travelTrial(g,p,true),false);
 }
 assert.ok(!p.npcQuests?.reedwatch?.opened);
 tickReedwatch(g,.5);assert.equal(t.reedwatch.parting,0);
});

test('Each lesson unlocks one piece, Ventress gives the entry saber, and the forge consumes its recipe once',()=>{
 const g=expedition(),p=g.players[0],t=g.trainTest;
 t.reedwatch={wards:3,defeated:true,complete:true,sparred:true};
 talk(g,p,'ventress','seek');
 p.equipment={};
 for(const l of lessons){
  talk(g,p,l.mentor.id,'lesson');
  for(const point of l.steps){
   place(p,point);assert.ok(trainInteraction(g,p),point.label);
   if(l.mentor.id==='archer'){t.time+=4;assert.ok(trainInteraction(g,p));}
  }
  talk(g,p,l.mentor.id,'earn');assert.equal(count(p,l.item),1);
 }
 assert.equal(dressed(p),false);
 talk(g,p,'ventress','acolyte');
 assert.equal(count(p,'old_acolyte_saber'),1);
 for(const l of lessons)assert.ok(equip(p,p.inventory.findIndex(i=>i?.type===l.item)),l.item);
 assert.ok(dressed(p));
 talk(g,p,'daka','open');place(p,altarDoor);tickReedwatch(g,.5);
 assert.equal(trainWorldBlocked(g,p.x,p.y,7),false);
 assert.ok(trainWorldBlocked(g,p.x-36,p.y,7));
 assert.match(trainPrompt(g,p),/ENTER NIGHTSISTER/);
 assert.ok(trainInteraction(g,p));assert.ok(inTrial(g,p));
 assert.ok(trainWorldBlocked(g,800,1400,7));assert.ok(trainWorldBlocked(g,944,1498,7));
 for(const [i,y] of [1400,860,320].entries()){
  place(p,{x:800,y:y+120});tickTrial(g);
  assert.equal(g.enemies.filter(e=>e.hp>0).length,[2,2,1][i]);
  if(i===0){
   const reloaded=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
   assert.ok(inTrial(reloaded,reloaded.players[0]));
   tickTrial(reloaded);
   assert.equal(reloaded.enemies.filter(e=>e.trialRole&&e.hp>0).length,2,'reload keeps the wave');
  }
  if(i<2)assert.ok(trainWorldBlocked(g,800,y-240,7));
  else assert.deepEqual(g.enemies.find(e=>e.trialRole==='shadow').equipment,p.equipment);
  for(let wave=0;wave<(i===2?1:2);wave++){
   for(let j=0;j<8;j++)g.tickCombatActors(.05);
   for(const e of g.enemies.filter(e=>e.hp>0))damageEnemy(e,1000,'physical',{g,p,secondary:true});
   g.tickCombatActors(.05);tickTrial(g);
   if(i<2&&wave===0){
    assert.ok(trainWorldBlocked(g,800,y-240,7),'seal stays closed between waves');
    for(let j=0;j<27;j++)tickTrial(g);
    assert.ok(g.enemies.some(e=>e.trialRole==='spirit'&&e.hp>0));
   }
  }
  if(i<2)assert.equal(trainWorldBlocked(g,800,y-240,7),false);
 }
 assert.match(npcDialogueView(g,p).text,/Legendary Essence/);
 npcDialogueAction(g,p,'forge');
 for(const color of Object.keys(saberColors)){
  npcDialogueAction(g,p,'crystal:'+color);
  assert.equal(npcDialogueView(g,p).forge.color,color);
 }
 npcDialogueAction(g,p,'crystal:Teal');
 assert.equal(npcDialogueView(g,p).forge.color,'Teal');
 npcDialogueAction(g,p,'crystal:Black');
 assert.equal(count(p,'shadow_kyber_core'),1);
 give(p.inventory,'legendary_essence');
 npcDialogueAction(g,p,'material:legendary_essence');
 npcDialogueAction(g,p,'material:shadow_kyber_core');
 const pack=p.inventory;
 p.inventory=Array(100).fill({type:'iron_sword',qty:1});
 npcDialogueAction(g,p,'bind');assert.ok(!p.npcQuests.reedwatch.saber);
 p.inventory=pack;
 npcDialogueAction(g,p,'bind');npcDialogueAction(g,p,'bind');
 assert.equal(count(p,'sister_saber_black'),1);
 assert.equal(count(p,'legendary_essence'),0);
 assert.equal(count(p,'shadow_kyber_core'),0);
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(inTrial(saved,saved.players[0]),'reload inside the temple');
 assert.equal(saved.players[0].npcQuests.reedwatch.saber,'sister_saber_black');
 for(const [x,y] of [[800,1200],[730,1320],[730,1470],[800,1560]]){
  for(let k=0;k<350&&Math.hypot(p.x-x,p.y-y)>.1;k++){
   const factor=Math.min(1,4/Math.hypot(x-p.x,y-p.y));
   g.moveActor(p,(x-p.x)*factor,(y-p.y)*factor);
  }
  assert.ok(Math.hypot(p.x-x,p.y-y)<.1,'walk back to '+x+','+y);
 }
 assert.ok(trainInteraction(g,p));assert.equal(inTrial(g,p),false);
});

import {hallAt,hallWidth,hallDepth,halls,axis,props,trialBlocked,causeway} from '../src/sister-layout.mjs';

test('Temple footings follow the cut stone courses, prop bases and bridge rails',()=>{
 const t={design:{activeRoom:'sister-trial-1'},reedwatch:{trials:{'sister-trial-1':{stage:3}}}};
 for(const [i,y] of halls.entries()){
  for(let dx=0;dx<=hallWidth(i);dx+=2){
   const extent=hallDepth(i,dx);
   for(const sign of [-1,1]){
    assert.ok(hallAt(i,axis+dx,y+sign*extent));
    assert.ok(!hallAt(i,axis+dx,y+sign*(extent+1)));
    assert.ok(!hallAt(i,axis-dx,y+sign*extent,6));
   }
  }
 }
 for(const a of props){
  assert.ok(trialBlocked(t,a.x,a.y,7));
  assert.equal(trialBlocked(t,a.x,a.y-a.ry-8,7),false,a.kind+' rear approach');
  assert.equal(trialBlocked(t,a.x,a.y+a.ry+8,7),false,a.kind+' front approach');
 }
 for(const y of [1130,590]){
  for(const sign of [-1,1]){
   assert.ok(trialBlocked(t,axis+sign*(causeway-5),y,7));
   assert.equal(trialBlocked(t,axis+sign*(causeway-8),y,7),false);
  }
 }
});

test('A burst cannot erase a stance, the last combo has a clean opening, and retreat allows a fresh spar',()=>{
 const g=expedition(),p=g.players[0];
 talk(g,p,'ventress','spar');tickReedwatch(g);
 const boss=g.enemies.find(e=>e.reedwatchFighter==='ventress');
 const tick=()=>{g.time+=.05;g.tickCombatActors(.05);};
 place(p,{x:boss.x-32,y:boss.y});tick();
 const q=g.trainTest.reedwatch;
 const burst=()=>damageEnemy(boss,1000,'physical',{g,p,secondary:true});
 const styles=[];
 for(let phase=0;phase<3;phase++){
  assert.equal(boss.duelPhase,phase);
  assert.ok(g.trainTest.notice.startsWith(['I ·','II ·','III ·'][phase]));
  if(phase<2){
   burst();burst();
   assert.equal(boss.hp,boss.maxHp*(2-phase)/3);
  }
  let last;
  for(let i=0;i<180;i++){
   const m=boss.ventressMove;
   if(m&&m!==last){last=m;styles.push(m.style);}
   if(phase===2&&last&&!m&&!boss.linked)break;
   tick();if(boss.duelPhase!==phase)break;
  }
 }
 assert.deepEqual(styles,['sweep','lunge','lunge','lunge','sweep','crosscut']);
 assert.ok(boss.ventressRecovery>=1);
 place(p,actor('talia'));tickReedwatch(g,1);assert.ok(q.sparring);
 place(p,actor('ventress'));tickReedwatch(g);
 assert.ok(g.enemies.includes(boss),'short absence keeps the fight');
 place(p,actor('talia'));tickReedwatch(g,3.1);
 assert.ok(!q.sparring&&!q.sparred&&!g.enemies.includes(boss));
 const second=g.addPlayer('pad-1','Sister');
 place(second,actor('ventress'));talk(g,p,'ventress','spar');tickReedwatch(g);
 const rematch=g.enemies.find(e=>e.reedwatchFighter==='ventress');
 assert.ok(rematch.hp>boss.maxHp&&rematch.hp<boss.maxHp*2);
 assert.equal(rematch.damage,boss.damage);
 place(second,actor('talia'));tickReedwatch(g,4);
 assert.ok(q.sparring&&g.enemies.includes(rematch),'one remaining scout can finish');
 rematch.duelPhase=2;
 damageEnemy(rematch,1000,'physical',{g,p,secondary:true});
 tickReedwatch(g);tick();
 assert.ok(q.sparred&&!q.sparring);
 assert.equal(g.enemies.filter(e=>e.reedwatchFighter==='ventress'&&e.hp>0).length,0,'a finishing blow cannot spawn a second fighter');
});

test('The path behind a lunge is safe and the marked line hits each player at most once',()=>{
 const g=expedition(),p=g.players[0],other=g.addPlayer('pad-1','Second');
 talk(g,p,'ventress','spar');tickReedwatch(g);
 const e=g.enemies.find(e=>e.reedwatchFighter==='ventress');
 place(p,{x:13694,y:e.y});place(other,{x:13665,y:e.y+24});
 e.duelPhase=1;e.ventressTurn=0;
 const hits=[];g.hurt=a=>hits.push(a.id);
 const tick=()=>tickVentress(g,e,[p,other],.025);
 tick();
 // The nearer partner drew the tell. Place the first scout on its line.
 const m=e.ventressMove;
 place(p,{x:m.x+m.fx*38,y:m.y+m.fy*38});
 place(other,{x:m.x+28,y:m.y-28});
 for(let i=0;i<40&&m.age<m.tell+.18;i++)tick();
 assert.ok(m.age>=m.tell+.18);
 place(other,{x:m.x+m.fx*18,y:m.y+m.fy*18});
 for(let i=0;i<6;i++)tick();
 assert.deepEqual(hits,[p.id]);
});

function beginHall(stage=0){
 const g=expedition(),p=g.players[0],t=g.trainTest;
 t.reedwatch={wards:3,defeated:true,sparred:true};
 p.equipment={...REEDWATCH_OUTFITS.ventress};
 talk(g,p,'daka','open');place(p,altarDoor);
 assert.ok(trainInteraction(g,p)&&inTrial(g,p));
 const q=t.reedwatch.trials[t.design.activeRoom];
 q.stage=stage;
 tickTrial(g);
 assert.equal(q.started,undefined,'entrance is safe');
 place(p,{x:800,y:halls[stage]+120});tickTrial(g);
 return {g,p,q};
}
const foes=g=>g.enemies.filter(e=>e.trialRole&&e.hp>0);
function kill(g,e){
 damageEnemy(e,1000,'physical',{g,p:g.players[0],secondary:true});
 assert.equal(e.hp,0);
}
function frames(g,n,dt=.05){
 for(let i=0;i<n;i++){
  g.time+=dt;g.trainTest.time+=dt;
  tickTrial(g,dt);g.tickCombatActors(dt);
 }
}
test('The choir staggers its entrance, marks a fixed circle and rewards stepping clear',()=>{
 const {g,p,q}=beginHall();
 assert.deepEqual(foes(g).map(e=>e.trialRole),['slime','slime']);
 kill(g,foes(g)[0]);frames(g,8);
 assert.equal(foes(g).length,1);
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 frames(saved,13);
 assert.equal(foes(saved).length,2,'a saved call brings one spirit, even with a surviving slime');
 kill(g,foes(g)[0]);frames(g,13);
 const spirit=foes(g)[0];
 assert.equal(spirit.trialRole,'spirit');
 place(p,{x:spirit.x+60,y:spirit.y});
 frames(g,14);
 const m=spirit.ventressMove;
 assert.equal(m.style,'pulse');
 assert.equal(m.x,p.x);
 const hp=p.hp;
 p.x+=50;frames(g,23);
 assert.equal(p.hp,hp,'the circle cannot chase a sidestep');
 frames(g,32);
 assert.equal(spirit.ventressMove.style,'pulse');
 damageEnemy(spirit,10,'physical',{g,p,secondary:true});frames(g,1);
 assert.equal(spirit.ventressMove,null,'hitting the spirit cancels the cast');
 p.hp=p.maxHp-25;
 kill(g,spirit);frames(g,2);
 assert.equal(q.stage,1);assert.equal(p.hp,p.maxHp-10);
 frames(g,12);assert.equal(p.hp,p.maxHp-10,'no repeated healing');
});

test('The spirit rounds the well when the player hugs the eastern rim',()=>{
 const {g,p}=beginHall();
 for(const e of foes(g))kill(g,e);
 frames(g,21);
 const spirit=foes(g)[0];
 place(p,{x:849,y:1413});
 assert.equal(trainWorldBlocked(g,p.x,p.y,7),false);
 const start=spirit.x;
 for(let i=0;i<90&&!spirit.ventressMove;i++)frames(g,1);
 assert.ok(spirit.x>start+4,'walk to the clear side of the well');
 assert.equal(spirit.ventressMove?.style,'pulse');
 const hp=p.hp;frames(g,22);
 assert.ok(p.hp<hp,'the cast reaches a player who stays inside the circle');
});

test('Guards and the mirror pursue inside the temple without opening the overworld sanctuary',()=>{
 for(const stage of [1,2]){
  const {g,p}=beginHall(stage),enemy=foes(g)[0];
  const gap=()=>Math.hypot(p.x-enemy.x,p.y-enemy.y);
  const start=gap();
  frames(g,34);
  assert.ok(gap()<start-20,enemy.trialRole+' closes the gap before attacking');
  const visitor={...enemy,x:800,y:halls[stage],trialRole:undefined};
  g.enemies.push(visitor);
  assert.equal(g.moveActor(visitor,4,0),0,'only trial enemies get the interior exception');
 }
});

test('The bone chant can be broken, or raises exactly one guard after a saved countdown',()=>{
 const {g,p,q}=beginHall(1);
 for(const e of foes(g))kill(g,e);
 place(p,{x:800,y:halls[1]-96});
 frames(g,39);
 assert.ok(q.raise>2&&q.raise<3.1);
 const spirit=foes(g).find(e=>e.trialRole==='spirit');
 assert.ok(Math.hypot(spirit.x-p.x,spirit.y-p.y)>=74,'avoid the occupied reinforcement point');
 const reload=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(reload.trainTest.reedwatch.trials[reload.trainTest.design.activeRoom].raise,q.raise);
 damageEnemy(spirit,10,'physical',{g,p,secondary:true});
 frames(g,80);
 assert.equal(q.raise,undefined);
 assert.equal(foes(g).filter(e=>e.trialRole==='skeleton').length,0);
 frames(reload,36);
 assert.equal(foes(reload).length,2);
 frames(reload,30);
 assert.equal(foes(reload).filter(e=>e.trialRole==='skeleton').length,1);
 frames(reload,90);
 assert.equal(foes(reload).filter(e=>e.trialRole==='skeleton').length,1);
});

test('Retreat, lost actors and a knockout restart only the unfinished chamber',()=>{
 const {g,p,q}=beginHall(1);
 const old=foes(g).map(e=>e.id);
 p.y=halls[1]+224;tickTrial(g);
 assert.equal(foes(g).length,0);assert.equal(q.stage,1);
 p.y=halls[1]+115;tickTrial(g);
 assert.ok(foes(g).every(e=>!old.includes(e.id)));
 g.enemies=[];tickTrial(g);tickTrial(g);
 assert.equal(q.stage,1,'missing actors are not free kills');
 assert.equal(foes(g).length,2);
 p.hp=0;tickTrial(g);
 assert.equal(foes(g).length,0);assert.equal(q.started,false);
 p.hp=p.maxHp;tickTrial(g);
 assert.equal(foes(g).length,2);
 place(p,{x:800,y:1560});assert.ok(trainInteraction(g,p));
 assert.equal(inTrial(g,p),false);
 place(p,altarDoor);assert.ok(trainInteraction(g,p));
 tickTrial(g);assert.equal(foes(g).length,0);assert.equal(q.stage,1);
});

test('The mirror stores a single reply, commits its aim, and recovers from a freeze',()=>{
 const {g,p}=beginHall(2),e=foes(g)[0];
 place(p,{x:e.x,y:e.y+38});
 p.attack=.34;p.attackClip='swipe_one';frames(g,18);
 assert.equal(e.ventressMove.style,'sweep');assert.ok(e.ventressMove.echo);
 const aim=e.ventressMove.aim;
 p.x+=35;p.attack=0;p.dashTime=.17;
 frames(g,1);
 assert.equal(e.ventressMove.aim,aim);
 assert.equal(e.echo,'lunge');
 p.dashTime=0;e.frozen=.15;frames(g,5);
 assert.equal(e.frozen,0);assert.equal(e.ventressMove,null);
 p.attack=.45;p.attackClip='swipe_big';
 frames(g,11);assert.equal(e.ventressMove.style,'crosscut');
 assert.equal(e.echo,undefined,'a held attack does not queue copies every tick');
 p.x=e.x;p.y=e.y+38;p.attack=0;
 frames(g,22);
 assert.ok(e.ventressRecovery>.8);
 p.dashTime=.22;frames(g,1);p.dashTime=0;
 frames(g,23);
 assert.equal(e.ventressMove.style,'lunge');
 assert.ok(e.ventressMove.echo);
});
