import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enterShackTunnel} from '../src/hogwarts-travel.mjs';
import {hogwartsWorldPoint} from '../src/hogwarts-coordinates.mjs';
import {stations,stationNear,starGlobeNear,tunnelTrail} from '../src/tunnel-secrets.mjs';
import {HOGWARTS_TUNNEL,hogwartsTunnelWalkable,hogwartsTunnelOnBridge} from '../src/hogwarts-tunnel.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {BACKPACK_SLOTS,count} from '../src/items.mjs';
import {STAR_GLOBE} from '../src/starglobe-layout.mjs';
import {hogwartsCastleBlocked,HOGWARTS_FLOORS} from '../src/hogwarts-castle.mjs';
import {SCOOBY_SNACK} from '../src/scooby-pet.mjs';

test('the falls bell can be rung from the east landing clear of the bridge',()=>{
 const bell=stations.find(([id])=>id==='bell');
 const [,x,y]=bell;
 assert.equal(hogwartsTunnelOnBridge((x-144)*1.5,y*1.5),false);
 for(let n=0;n<=60;n++){
  const px=(1150+n-144)*1.5,py=(465-Math.min(n,35)*.5)*1.5;
  assert.ok(hogwartsTunnelWalkable(px,py,9));
  if(n===35)assert.equal(stationNear(hogwartsWorldPoint({x:px,y:py})),bell);
 }
});

test('Keeper trail survives reload in reverse order and pays once after a full bag',()=>{
 let g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Keeper');
 g.openingBoard=false;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 assert.ok(enterShackTunnel(g,p));
 function move(x,y){Object.assign(p,hogwartsWorldPoint({x,y}),{consumeInput:false,previousInput:{}});}
 function use(id){
  const [,x,y]=stations.find(s=>s[0]===id);
  move((x-144)*1.5,(y+(id==='bell'?16:0))*1.5);assert.ok(trainInteraction(g,p));
 }
 function globe(){
  move(STAR_GLOBE.x,STAR_GLOBE.y+20);
  assert.match(trainPrompt(g,p),/TURN THE STAR GLOBE/);assert.ok(trainInteraction(g,p));
 }
 function toTower(){
  const {x,y}=HOGWARTS_TUNNEL.entrances.castle;
  move(x,y);assert.ok(trainInteraction(g,p));assert.equal(g.trainTest.design.activeRoom,STAR_GLOBE.room);
 }
 function toTunnel(){
  const {x,y}=HOGWARTS_FLOORS[STAR_GLOBE.room].ports.find(p=>p.id==='statue');
  move(x,y);assert.ok(trainInteraction(g,p));assert.equal(g.trainTest.design.activeRoom,'hogwarts-tunnel');
 }
 function reload(){
  g=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  p=g.players[0];
 }
 use('cart');
 move((1546-144)*1.5,154*1.5);
 assert.equal(stationNear(p),undefined);assert.doesNotMatch(trainPrompt(g,p),/STAR GLOBE/);
 assert.ok(hogwartsTunnelWalkable((1546-144)*1.5,154*1.5,8));
 toTower();globe();globe();reload();
 assert.equal(tunnelTrail(g,p).lit,2);
 assert.equal(g.trainTest.design.activeRoom,STAR_GLOBE.room);
 globe();toTunnel();use('pool');use('cache');
 assert.match(g.trainTest.notice,/bridge bell/);
 use('bell');
 const original=p.inventory;
 p.inventory=Array.from({length:BACKPACK_SLOTS},()=>({type:'wood',qty:99}));
 use('cache');
 assert.match(g.trainTest.notice,/Make room/);
 assert.match(trainPrompt(g,p),/OPEN/);
 p.inventory=original;
 const before=count(p,SCOOBY_SNACK);
 use('cache');reload();use('cache');
 assert.equal(count(p,SCOOBY_SNACK),before+5);
 assert.equal(tunnelTrail(g,p).state.claimed,true);
});

test('Directions Tower globe and constellation leave a clear stair approach',()=>{
 const {room,x,y,floorX,floorY}=STAR_GLOBE;
 assert.equal(hogwartsCastleBlocked(room,x,y-6,8),true);
 assert.equal(hogwartsCastleBlocked(room,x,y+20,8),false);
 assert.equal(hogwartsCastleBlocked(room,floorX,floorY,8),false);
 const stair=HOGWARTS_FLOORS[room].ports.find(p=>p.id==='observation-up');
 assert.equal(hogwartsCastleBlocked(room,stair.arrival.x,stair.arrival.y,8),false);
 for(let i=0;i<=16;i++){const t=i/16;assert.equal(hogwartsCastleBlocked(room,stair.arrival.x+(x-stair.arrival.x)*t,stair.arrival.y+(y+20-stair.arrival.y)*t,8),false);}
});
