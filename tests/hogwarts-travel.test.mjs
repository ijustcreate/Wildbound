import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {HOGSMEADE_SHACK} from '../src/hogsmeade-layout.mjs';
import {SHACK_TRAPDOOR} from '../src/hogsmeade-boggart.mjs';
import {HOGWARTS_TUNNEL,hogwartsTunnelWalkable} from '../src/hogwarts-tunnel.mjs';
import {HOGWARTS_FLOORS} from '../src/hogwarts-castle.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR,HOGWARTS_TUNNEL_ROOM,hogwartsHearths,hogwartsMap,hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {HOGWARTS_APPROACH} from '../src/wild-north-geography.mjs';
import {HOMESTEAD_HEARTH,flooFireGreen} from '../src/floo-travel.mjs';
import {discoverFloo} from '../src/floo-knowledge.mjs';
import {useFlooPowder} from '../src/diagon-alley.mjs';
import {give} from '../src/items.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {HOGWARTS_OBSERVATORY_FLOOR} from '../src/hogwarts-observatory-room.mjs';
import {HOGWARTS_DIVINATION_ROOM} from '../src/hogwarts-divination-room.mjs';

const active=g=>g.trainTest.design.activeRoom||null;
const port=(room,id)=>HOGWARTS_FLOORS[room].ports.find(point=>point.id===id);

function setup(count=1){
 const g=new Game(()=>.5,{deferWorld:true});
 for(let i=0;i<count;i++)g.addPlayer(i?`pad:${i}`:'keyboard',`Explorer ${i+1}`);
 g.phase='play';g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;
 g.trainTest.hogsmeade={[HOGSMEADE_SHACK.id]:{unboarded:true,broken:true}};
 g.enemies=[];
 return g;
}

function clearArrivals(g){
 for(const [i,p] of g.players.entries()){
  assert.equal(g.blocked(p.x,p.y,9),false,`clear arrival for ${p.name}`);
  assert.ok(g.players.slice(0,i).every(other=>Math.hypot(other.x-p.x,other.y-p.y)>=20));
 }
}

function usePort(g,point,dest){
 const p=g.players[0];
 Object.assign(p,hogwartsWorldPoint(point));
 assert.ok(trainPrompt(g,p).includes(point.label.toUpperCase()));
 assert.ok(trainInteraction(g,p));
 assert.equal(active(g),dest);
 clearArrivals(g);
}

for(const [name,id,x,y] of [['Boathouse','boathouse-exit',4231,-4328],['Clock Tower','clock-exit',2160,-4944]]){
 for(const count of [1,4])test(`${name} courtyard round trip with ${count} explorers`,()=>{
  const g=setup(count),p=g.players[0],exit=port(HOGWARTS_GROUND_FLOOR,id);
  Object.assign(p,{x,y});
  assert.equal(g.blocked(x,y,9),false);
  assert.ok(trainPrompt(g,p).includes(name.toUpperCase()));
  assert.ok(trainInteraction(g,p));
  assert.equal(active(g),HOGWARTS_GROUND_FLOOR);
  clearArrivals(g);
  const landing=hogwartsWorldPoint(exit.arrival);
  assert.ok(Math.hypot(p.x-landing.x,p.y-landing.y)<24);
  const gate=hogwartsWorldPoint(exit);
  for(let i=0;i<=24;i++){
   const t=i/24;
   assert.equal(g.blocked(p.x+(gate.x-p.x)*t,p.y+(gate.y-p.y)*t,9),false,'walk from landing to exit');
  }
  usePort(g,exit,null);
  assert.ok(Math.hypot(p.x-x,p.y-y)<24);
 });
}

function tunnelRoute(){
 const {shack,castle}=HOGWARTS_TUNNEL.entrances,step=12;
 const snap=({x,y})=>[Math.round(x/step),Math.round(y/step)];
 const key=([x,y])=>`${x},${y}`;
 const start=snap(shack.spawn),end=snap(castle.spawn);
 const queue=[start],cameFrom=new Map([[key(start),null]]);
 for(let i=0;i<queue.length;i++){
  const here=queue[i];
  if(key(here)===key(end)){
   const path=[];
   for(let at=here;at;at=cameFrom.get(key(at)))path.push({x:at[0]*step,y:at[1]*step});
   return path.reverse();
  }
  for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
   const point=[here[0]+dx,here[1]+dy];
   if(cameFrom.has(key(point))||!hogwartsTunnelWalkable(point[0]*step,point[1]*step,10))continue;
   cameFrom.set(key(point),here);queue.push(point);
  }
 }
 return [];
}

test('the Shack tunnel survives a checkpoint and can be walked to the second-floor statue and back',()=>{
 const g=setup(4),p=g.players[0];
 Object.assign(p,{x:SHACK_TRAPDOOR.x,y:SHACK_TRAPDOOR.y-17});
 g.players[1].trainRide={car:0};
 assert.ok(trainInteraction(g,p));
 assert.equal(active(g),null);
 delete g.players[1].trainRide;
 g.loot=[{id:'outside',x:p.x-40,y:p.y,type:'potion',qty:1}];
 assert.ok(trainInteraction(g,p));
 assert.equal(active(g),HOGWARTS_TUNNEL_ROOM);
 assert.deepEqual(g.loot,[]);
 clearArrivals(g);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),hero=restored.players[0];
 assert.equal(active(restored),HOGWARTS_TUNNEL_ROOM);
 clearArrivals(restored);
 const route=tunnelRoute();assert.ok(route.length>100);
 for(const local of route){
  const at=hogwartsWorldPoint(local);
  restored.moveActor(hero,at.x-hero.x,at.y-hero.y);
  assert.ok(Math.hypot(at.x-hero.x,at.y-hero.y)<.01,'passage walking line clears collision');
 }
 const {castle,shack}=HOGWARTS_TUNNEL.entrances;
 assert.ok(hogwartsTunnelWalkable(castle.x,castle.y,7));
 Object.assign(hero,hogwartsWorldPoint(castle));
 assert.match(trainPrompt(restored,hero),/STATUE/);
 assert.ok(trainInteraction(restored,hero));
 assert.equal(active(restored),HOGWARTS_SECOND_FLOOR);
 clearArrivals(restored);
 usePort(restored,port(HOGWARTS_SECOND_FLOOR,'statue'),HOGWARTS_TUNNEL_ROOM);
 Object.assign(hero,hogwartsWorldPoint(shack));
 assert.ok(trainInteraction(restored,hero));
 assert.equal(active(restored),null);
 assert.equal(restored.loot[0].id,'outside');
 clearArrivals(restored);
});

test('the northern approach and castle stairs connect all five floors in both directions',()=>{
 const g=setup(4),p=g.players[0],f1=HOGWARTS_GROUND_FLOOR,f2=HOGWARTS_SECOND_FLOOR;
 const b1='hogwarts-b1',b2='hogwarts-b2',f3='hogwarts-floor-3';
 Object.assign(p,HOGWARTS_APPROACH);
 assert.equal(g.blocked(p.x,p.y,9),false);
 assert.match(trainPrompt(g,p),/ENTER HOGWARTS/);
 assert.ok(trainInteraction(g,p));
 assert.equal(active(g),f1);
 clearArrivals(g);
 for(let x=475;x<=617;x++){
  Object.assign(p,hogwartsWorldPoint({x:x*2,y:528*2}));
  assert.equal(g.blocked(p.x,p.y,9),false);
  assert.doesNotMatch(trainPrompt(g,p),/RESEARCH ROOM/);
 }
 for(const [from,id,to] of [[f1,'library-down',b1],[b1,'library-up',f1],
  [f1,'entry-down',b1],[b1,'library-down',b2],[b2,'library-up',b1],[b1,'service-up',f1],
  [f1,'staff-up',f2],[f2,'west-up',f3],[f3,'west-down',f2],[f2,'research-down',f1],
  [f1,'gallery-up',f2],[f2,'observation-up',f3],[f3,'observation-down',f2],[f2,'gallery-down',f1],[f1,'grounds',null]]){
  usePort(g,port(from,id),to);
 }
 assert.ok(Math.hypot(p.x-HOGWARTS_APPROACH.x,p.y-HOGWARTS_APPROACH.y)<100);
});

test('the Divination ladder, hatch and a restored classroom checkpoint have clear party landings',()=>{
 const g=setup(4),p=g.players[0],floor='hogwarts-floor-3';
 const {x,y}=HOGWARTS_APPROACH;
 Object.assign(p,{x,y});
 assert.ok(trainInteraction(g,p));
 usePort(g,port(HOGWARTS_GROUND_FLOOR,'gallery-up'),HOGWARTS_SECOND_FLOOR);
 usePort(g,port(HOGWARTS_SECOND_FLOOR,'observation-up'),floor);
 usePort(g,port(floor,'divination-up'),HOGWARTS_DIVINATION_ROOM);

 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(active(restored),HOGWARTS_DIVINATION_ROOM);
 clearArrivals(restored);
 const map=hogwartsMap(HOGWARTS_DIVINATION_ROOM);
 for(const table of map.tables){
  const tablePoint=hogwartsWorldPoint(table);
  assert.ok(restored.blocked(tablePoint.x,tablePoint.y,9));
 }
 for(let y=168;y<=350;y+=11){
  const at=hogwartsWorldPoint({x:280,y});
  assert.ok(!restored.blocked(at.x,at.y,9),`aisle clear at ${y}`);
 }
 const [hatch]=map.ports;
 const opening=hogwartsWorldPoint(hatch);
 assert.ok(restored.blocked(opening.x,opening.y,9),'the open hatch is solid at foot level');
 const rim={...hatch,y:hatch.y-26};
 const atRim=hogwartsWorldPoint(rim);
 assert.ok(!restored.blocked(atRim.x,atRim.y,9),'reach the trapdoor from the clear rim');
 usePort(restored,rim,floor);
});

test('each Hogwarts hearth appears on the Floo network and spends one pinch per successful journey',()=>{
 const g=setup(2),p=g.players[0],t=g.trainTest;
 const main=hogwartsHearths().find(h=>h.room===HOGWARTS_GROUND_FLOOR);
 const reading=hogwartsHearths().find(h=>h.room===HOGWARTS_SECOND_FLOOR);
 const observatory=hogwartsHearths().find(h=>h.room===HOGWARTS_OBSERVATORY_FLOOR);
 assert.ok(main&&reading&&observatory);
 for(const hearth of [main,reading,observatory])discoverFloo(g,p,hearth.id);
 give(p.inventory,'floo_powder',4);
 function travel(from,to,left){
  Object.assign(p,from.approach||from);
  assert.match(trainPrompt(g,p),/USE FLOO POWDER/);
  assert.ok(trainInteraction(g,p));
  assert.equal(p.ui?.flooHearth,from.id);
  assert.ok(npcDialogueView(g,p).choices.some(choice=>choice.action==='floo:'+to.id));
  g.inventoryAction(p,'floo:'+to.id);
  for(const guest of g.players.slice(1)){
   assert.ok(guest.ui?.flooInvite);
   g.inventoryAction(guest,'floo-join');
  }
  assert.ok(flooFireGreen(g,from.id));
  for(let i=0;i<7;i++)g.update(.05,{});
  assert.equal(active(g),to.room);
  assert.ok(flooFireGreen(g,to.id));
  assert.equal(p.inventory.find(item=>item?.type==='floo_powder')?.qty||0,left);
  clearArrivals(g);
 }
 travel(HOMESTEAD_HEARTH,main,3);
 Object.assign(p,main.landing);
 p.ui={panel:'pack',index:p.inventory.findIndex(item=>item?.type==='floo_powder')};
 assert.ok(useFlooPowder(g,p));
 assert.equal(p.ui.flooHearth,main.id);
 p.ui=null;
 travel(main,observatory,2);
 travel(observatory,reading,1);
 travel(reading,HOMESTEAD_HEARTH,0);
 assert.equal(t.flooTransfer,undefined);
});
