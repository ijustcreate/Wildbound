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
import {REEDWATCH_CAST,REEDWATCH_GATE,REEDWATCH_WARDS} from '../src/reedwatch-layout.mjs';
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
 place(p,{x:boss.x,y:boss.y-42});
 tick();
 assert.equal(boss.ventressMove.style,'crosscut');
 finish();
 assert.ok(hits[1][1]>hits[0][1]);
 assert.ok(boss.ventressRecovery>.4);
});

test('The Reedwatch cast uses the same registered gear players claim and equip',()=>{
 const g=expedition(),p=g.players[0],id='reedwatch_duel_coat';
 for(const outfit of Object.values(REEDWATCH_OUTFITS))for(const [slot,item] of Object.entries(outfit))
  assert.ok(fitsSlot(item,slot),item+' fits '+slot);
 for(const item of Object.keys(REEDWATCH_GEAR))assert.equal(ITEMS[item].npcOnly,undefined);
 g.trainTest.reedwatch={wards:0,sparred:true};
 talk(g,p,'ventress','gear:'+id);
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
