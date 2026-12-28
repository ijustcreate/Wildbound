import {flooHearths} from '../src/floo-travel.mjs';
import {discoverFloo} from '../src/floo-knowledge.mjs';
const teachExisting=p=>{for(const h of flooHearths(null,ALLEY_SHOP_HEARTH))if(h.id!=='whale-boat'&&!h.twilight)discoverFloo(null,p,h.id);};
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {ALLEY_SHOP_HEARTH,alleyGate,inDiagon} from '../src/diagon-alley.mjs';
import {flooFireGreen,flooFireTint,HOMESTEAD_HEARTH,THREE_BROOMSTICKS_HEARTH} from '../src/floo-travel.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {give} from '../src/items.mjs';
import {enterWildLandsByFloo,lobbyFlooDestinations} from '../src/lobby-floo.mjs';
import {leaveTrainTest,trainPrompt,trainWorldBlocked} from '../src/train-test.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {merchantAction,merchantRows} from '../src/traveling-merchant.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {snapshotWildLands} from '../src/wild-lands-session.mjs';
import {GREYHAVEN_HEARTH} from '../src/wild-castle.mjs';

const powder=p=>p.inventory.find(item=>item?.type==='floo_powder')?.qty||0;
const step=(g,input={})=>g.update(.05,{keyboard:input});
const waitForFlame=g=>{for(let i=0;i<7;i++)step(g);};
const select=(g,p,id)=>{
 assert.ok(npcDialogueView(g,p).choices.some(choice=>choice.action==='floo:'+id));
 g.inventoryAction(p,'floo:'+id);
};

function freshLobby(count=2){
 const g=new Game(()=>.42,{deferWorld:true});
 const players=Array.from({length:count},(_,i)=>g.addPlayer(i?'pad:'+i:'keyboard','Explorer '+(i+1)));
 players.forEach(teachExisting);
 return {g,players};
}

test('the lobby fireplace checks the entire party and destination before spending powder',()=>{
 const {g,players:[initiator,partner]}=freshLobby();
 const id=THREE_BROOMSTICKS_HEARTH.id;
 give(initiator.inventory,'floo_powder',2);
 give(partner.inventory,'floo_powder',3);
 give(initiator.inventory,'starter_wand');
 assert.ok(lobbyFlooDestinations(initiator,g.players).find(hearth=>hearth.id===id).disabled);
 assert.equal(enterWildLandsByFloo(g,initiator,'homestead',[initiator]).ok,false);
 assert.equal(enterWildLandsByFloo(g,initiator,'missing').ok,false);
 assert.equal(enterWildLandsByFloo(g,initiator,id).ok,false);
 assert.equal(g.trainTest,undefined);
 assert.equal(g.phase,'lobby');
 assert.deepEqual(g.players.map(powder),[2,3]);
 give(partner.inventory,'starter_wand');
 assert.equal(lobbyFlooDestinations(initiator,g.players).find(hearth=>hearth.id===id).disabled,false);
});

test('each linked lobby fireplace starts a fresh Wilds checkpoint for all six players and charges only the initiator',()=>{
 const rooms={homestead:null,'nocturne-curios':'diagon','three-broomsticks':null,'castle-greyhaven':'castle-greyhaven-1',
  'hogwarts-main-entry':'hogwarts-floor-1','hogwarts-reading-room':'hogwarts-floor-2','hogwarts-observatory':'hogwarts-floor-3','hogwarts-tunnel-library':'hogwarts-tunnel','brinebell-sedge-salve':null,'felix-arcade':'felix-arcade'};
 for(const id of Object.keys(rooms)){
  const {g,players}=freshLobby(6),initiator=players[3];
  for(const player of players){give(player.inventory,'starter_wand');give(player.inventory,'floo_powder',2);give(player.inventory,'real_world_pixel',1);}
  assert.deepEqual(lobbyFlooDestinations(initiator,players).map(hearth=>hearth.id),Object.keys(rooms));
  assert.ok(enterWildLandsByFloo(g,initiator,id,players).ok,id);
  assert.equal(g.trainTest.design.activeRoom||null,rooms[id],id);
  assert.equal(g.trainTest.persistent,true);
  assert.equal(g.trainTest.homeStart,true);
  assert.equal(g.time,0);
  assert.deepEqual(g.portalTransition.ids,[initiator.id,...players.filter(player=>player!==initiator).map(player=>player.id)]);
  assert.equal(g.portalTransition.effect,id==='felix-arcade'?'digital-floo':'floo');
  assert.equal(flooFireTint(g,id),id==='felix-arcade'?'blue':true);
  for(const [index,player] of players.entries()){
   assert.equal(trainWorldBlocked(g,player.x,player.y,9),false,id);
   assert.ok(players.slice(0,index).every(other=>Math.hypot(other.x-player.x,other.y-player.y)>=20),id);
  }
  const checkpoint=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  assert.deepEqual(checkpoint.players.map(powder),[2,2,2,1,2,2]);
  assert.deepEqual(checkpoint.players.map(({x,y})=>[x,y]),players.map(({x,y})=>[x,y]),id);
  assert.equal(checkpoint.trainTest.design.activeRoom||null,rooms[id],id);
  assert.equal(checkpoint.trainTest.homeStart,true);
 }
});

function setup(persistent){
 const g=new Game(()=>.5),original=g.addPlayer('keyboard');
 g.phase='play';g.openingBoard=false;
 const saves=[];
 g.persist=()=>{if(g.trainTest)saves.push(snapshotWildLands(g.trainTest));};
 original.coins=100;teachExisting(original);
 assert.ok(enterWildLands(g,{persistent}).ok);
 g.trainTest.preparing=false;
 return {g,p:g.players[0],original,saves};
}

function walkInto(g,p,hearth){
 Object.assign(p,{x:hearth.x,y:hearth.y+19});
 assert.ok(trainWorldBlocked(g,hearth.x,hearth.y-6,8),'solid hearth center');
 assert.ok(trainWorldBlocked(g,hearth.x+20,hearth.y-6,8),'solid jamb');
 assert.ok(trainWorldBlocked(g,hearth.x,hearth.y-24,8),'solid rear');
 assert.ok(!trainPrompt(g,p).includes('FLOO'),'standing outside does not offer travel');
 g.moveActor(p,0,-25);
 assert.ok(p.y>=hearth.y+8&&p.y<=hearth.y+16,'explorer stops just outside the hearth');
}

test('Floo travel spends one purchased pinch per direction and immediate save records the destination',()=>{
 const {g,p,saves}=setup(true);
 const gate=alleyGate(g);
 p.equipment.hand1='starter_wand';
 Object.assign(p,{x:gate.x,y:gate.y+55});
 step(g,{interact:true});g.trainTest.time+=1;step(g);step(g,{interact:true});
 assert.ok(inDiagon(g));
 step(g);
 Object.assign(p,{x:9190,y:4942});step(g,{interact:true});
 assert.equal(p.ui.alleyShop,'nocturne-curios');
 p.ui.index=merchantRows(g,p).findIndex(row=>row.item.type==='floo_powder');
 merchantAction(g,p,'use');merchantAction(g,p,'use');
 assert.equal(powder(p),2);assert.equal(p.coins,80);
 p.ui=null;step(g);
 walkInto(g,p,ALLEY_SHOP_HEARTH);
 assert.match(trainPrompt(g,p),/USE FLOO POWDER/);
 step(g,{interact:true});
 assert.equal(p.ui.flooHearth,'nocturne-curios');
 select(g,p,'homestead');
 assert.ok(flooFireGreen(g,ALLEY_SHOP_HEARTH.id));assert.equal(powder(p),2);
 waitForFlame(g);
 assert.ok(!inDiagon(g));assert.equal(powder(p),1);
 assert.ok(flooFireGreen(g,HOMESTEAD_HEARTH.id));
 assert.ok(Math.hypot(p.x-HOMESTEAD_HEARTH.x,p.y-HOMESTEAD_HEARTH.y)<25);
 walkInto(g,p,HOMESTEAD_HEARTH);
 assert.match(trainPrompt(g,p),/USE FLOO POWDER/);
 step(g,{interact:true});select(g,p,'nocturne-curios');waitForFlame(g);
 assert.ok(inDiagon(g));assert.equal(powder(p),0);
 assert.equal(saves.at(-1).design.activeRoom,'diagon');
 walkInto(g,p,ALLEY_SHOP_HEARTH);
 assert.ok(!trainPrompt(g,p).includes('FLOO'));
 step(g,{interact:true});waitForFlame(g);
 assert.ok(inDiagon(g));assert.equal(powder(p),0);
});

test('leaving the hearth before the burst costs nothing and a preview commits only the used powder',()=>{
 const {g,p,original}=setup(false);
 give(original.inventory,'floo_powder',2);give(p.inventory,'floo_powder',2);
 walkInto(g,p,HOMESTEAD_HEARTH);step(g,{interact:true});select(g,p,'nocturne-curios');
 step(g,{y:1});step(g,{y:1});waitForFlame(g);
 assert.ok(!inDiagon(g));assert.equal(powder(p),2);
 assert.ok(!flooFireGreen(g,HOMESTEAD_HEARTH.id));
 walkInto(g,p,HOMESTEAD_HEARTH);step(g,{interact:true});select(g,p,'nocturne-curios');waitForFlame(g);
 assert.ok(inDiagon(g));assert.equal(powder(p),1);
 assert.ok(g.trainTest.alleyReturn);
 leaveTrainTest(g);
 assert.equal(powder(original),1);
});

test('the Three Broomsticks Use menu invites other players and preserves a pending inventory panel',()=>{
 const {g,p}=setup(true);
 p.equipment.hand1=p.equipment.hand2=null;
 const visitor=g.addPlayer('gamepad-0','Visitor');
 Object.assign(visitor,{x:7855,y:4140,ui:{panel:'pack',index:0}});
 const {x,y}=visitor,visitorPack=visitor.ui;
 give(p.inventory,'floo_powder',3);
 const usePowder=()=>{
  p.ui={panel:'pack',index:p.inventory.findIndex(item=>item?.type==='floo_powder')};
  g.inventoryAction(p,'use');
 };
 Object.assign(p,{x:THREE_BROOMSTICKS_HEARTH.x,y:THREE_BROOMSTICKS_HEARTH.y+19});
 usePowder();
 assert.equal(p.ui.flooHearth,'three-broomsticks');
 assert.deepEqual(npcDialogueView(g,p).choices.slice(0,2).map(c=>c.label),['Wilds Homestead','Nocturne Alley']);
 g.inventoryAction(p,'close');
 assert.equal(powder(p),3);
 usePowder();select(g,p,'homestead');
 assert.ok(flooFireGreen(g,THREE_BROOMSTICKS_HEARTH.id));
 assert.equal(visitor.ui,visitorPack);
 g.trainTest.time+=15; // Unanswered invitations expire while the recipient uses their pack.
 waitForFlame(g);
 assert.equal(powder(p),2);
 assert.equal(g.portalTransition.effect,'floo');
 assert.deepEqual(g.portalTransition.ids,[p.id]);
 assert.deepEqual({x:visitor.x,y:visitor.y}, {x,y});
 assert.equal(visitor.ui,visitorPack);
 visitor.ui=null;
 usePowder();select(g,p,'nocturne-curios');
 assert.deepEqual(npcDialogueView(g,visitor).choices.map(choice=>choice.label),['Yes','No']);
 g.inventoryAction(visitor,'floo-join');waitForFlame(g);
 assert.ok(inDiagon(g));
 assert.equal(powder(p),1);
 for(const hero of [p,visitor]){
  assert.ok(!trainWorldBlocked(g,hero.x,hero.y,8));
  assert.ok(Math.hypot(hero.x-ALLEY_SHOP_HEARTH.x,hero.y-ALLEY_SHOP_HEARTH.y)<80);
 }
 assert.ok(Math.hypot(p.x-visitor.x,p.y-visitor.y)>=20);
 usePowder();
 assert.ok(npcDialogueView(g,p).choices.find(c=>c.action==='floo:three-broomsticks').disabled);
 give(p.inventory,'starter_wand');
 give(visitor.inventory,'starter_wand');
 select(g,p,'three-broomsticks');g.inventoryAction(visitor,'floo-join');waitForFlame(g);
 assert.ok(!inDiagon(g));
 assert.equal(powder(p),0);
 assert.ok(flooFireGreen(g,THREE_BROOMSTICKS_HEARTH.id));
 assert.ok(Math.hypot(p.x-THREE_BROOMSTICKS_HEARTH.x,p.y-THREE_BROOMSTICKS_HEARTH.y)<27);
});

test('Greyhaven kitchen connects both ways and keeps each interior on its own layer',()=>{
 const {g,p,saves}=setup(true),t=g.trainTest;
 const visitor=g.addPlayer('gamepad-0','Visitor');
 give(p.inventory,'floo_powder',4);
 const kitchen=GREYHAVEN_HEARTH;
 const surfaceLoot={id:'floo-test-surface',x:17840,y:2300,type:'potion',qty:1};
 const kitchenLoot={id:'floo-test-kitchen',x:16480,y:5540,type:'potion',qty:1};
 g.loot=[surfaceLoot];
 function depart(from,to){
  step(g);
  if(from===kitchen)Object.assign(p,kitchen.approach);
  else walkInto(g,p,from);
  assert.match(trainPrompt(g,p),/USE FLOO POWDER/);
  step(g,{interact:true});
  assert.equal(p.ui?.flooHearth,from.id);
  if(to===kitchen)assert.equal(npcDialogueView(g,p).choices.find(c=>c.action==='floo:'+to.id)?.label,kitchen.name);
  select(g,p,to.id);
  assert.ok(flooFireGreen(g,from.id));
  g.inventoryAction(visitor,'floo-join');
  waitForFlame(g);
  assert.equal(t.design.activeRoom||null,to.room);
  assert.ok(flooFireGreen(g,to.id));
  for(const hero of [p,visitor])assert.equal(trainWorldBlocked(g,hero.x,hero.y,9),false);
  assert.ok(Math.hypot(p.x-visitor.x,p.y-visitor.y)>=20);
 }
 depart(HOMESTEAD_HEARTH,kitchen);
 assert.deepEqual({x:p.x,y:p.y},kitchen.landing);
 assert.equal(saves.at(-1).design.activeRoom,kitchen.room);
 assert.ok(!g.loot.includes(surfaceLoot));
 g.loot.push(kitchenLoot);
 depart(kitchen,ALLEY_SHOP_HEARTH);
 assert.ok(t.alleyReturn);
 assert.ok(!g.loot.includes(kitchenLoot));
 depart(ALLEY_SHOP_HEARTH,kitchen);
 assert.ok(g.loot.includes(kitchenLoot));
 depart(kitchen,HOMESTEAD_HEARTH);
 assert.ok(g.loot.includes(surfaceLoot));
 assert.equal(powder(p),0);
});
test('together-mode Floo decline or timeout leaves both explorers and their powder where they started; unanimous Yes travels',()=>{
 const storage=new Map(),old=globalThis.localStorage;globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 storage.set('wildbound-multiplayer-view-mode','together');
 try{
  const {g,p}=setup(true);const q=g.addPlayer('gamepad-0','Visitor');
  Object.assign(q,{x:THREE_BROOMSTICKS_HEARTH.x+55,y:THREE_BROOMSTICKS_HEARTH.y+19});
  give(p.inventory,'floo_powder',3);Object.assign(p,{x:THREE_BROOMSTICKS_HEARTH.x,y:THREE_BROOMSTICKS_HEARTH.y+19});
  const use=()=>{p.ui={panel:'pack',index:p.inventory.findIndex(i=>i?.type==='floo_powder')};g.inventoryAction(p,'use');select(g,p,'nocturne-curios');};
  use();const origin=[p.x,p.y,q.x,q.y];g.inventoryAction(q,'floo-decline');waitForFlame(g);assert.equal(powder(p),3);assert.equal(inDiagon(g),false);assert.deepEqual([p.x,p.y,q.x,q.y],origin);
  use();g.trainTest.time+=15;waitForFlame(g);assert.equal(powder(p),3);assert.equal(inDiagon(g),false);
  use();g.players=g.players.filter(r=>r!==q);waitForFlame(g);assert.equal(powder(p),3);assert.equal(inDiagon(g),false);assert.equal(g.trainTest.flooTransfer,undefined);g.players.push(q);q.ui=null;
  use();g.inventoryAction(q,'floo-join');waitForFlame(g);assert.equal(powder(p),2);assert.equal(inDiagon(g),true);
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});
