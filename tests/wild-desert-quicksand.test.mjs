import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands,wildLandsDesign} from '../src/wild-lands.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {wildLandsPathAt} from '../src/wild-lands-geography.mjs';
import {WILD_LANDS_SITES} from '../src/wild-lands-content.mjs';
import {buildTrainRoute,nearestTrainTrack} from '../src/train-track.mjs';
import {railwayTravelSurface} from '../src/railway-water.mjs';
import {waterAt} from '../src/environment.mjs';
import {WILD_DESERT_QUICKSAND,wildDesertQuicksandAt} from '../src/wild-desert-quicksand.mjs';
import {SAND_HEAD_DEPTH,tickQuicksandLoot} from '../src/quicksand.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';

test('four inland irregular basins leave desert shore, rail, trails and landmarks clear',()=>{
 const d=wildLandsDesign(),routes=d.routes.map(r=>buildTrainRoute(d,r.id));
 assert.equal(WILD_DESERT_QUICKSAND.length,4);
 for(const p of WILD_DESERT_QUICKSAND){
  assert.ok(wildDesertQuicksandAt(p.x,p.y));
  assert.equal(wildDesertQuicksandAt(p.x+p.rx*1.3,p.y),false);
  let samples=0;
  for(let dy=-p.ry*1.15;dy<=p.ry*1.15;dy+=16)for(let dx=-p.rx*1.15;dx<=p.rx*1.15;dx+=16){
   const x=p.x+dx,y=p.y+dy;
   if(!wildDesertQuicksandAt(x,y))continue;
   samples++;
   assert.equal(wildLandsGround(d,x,y),'desert');
   assert.equal(wildLandsSurfaceAt(d,x,y),'grass');
   assert.equal(wildLandsPathAt(x,y),false);
   assert.ok(routes.every(route=>nearestTrainTrack(route,x,y).distance>120));
   assert.ok(WILD_LANDS_SITES.every(s=>Math.hypot(x-(s.approach?.x??s.x),y-(s.approach?.y??s.y))>200));
  }
  assert.ok(samples>70);
 }
});
function setup(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.start();g.persist=()=>{};g.onSound=()=>{};
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 return {g,p,t};
}
const place=(p,x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,sink:0,quicksandUnder:false,ui:null,jumpHeight:0,jumpVelocity:0,groundHeight:0});
const tick=(g,input={},n=1)=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:input});};
test('actual Wilds input slows movement, sinks, jumps free and never becomes water',()=>{
 const {g,p,t}=setup(),f=WILD_DESERT_QUICKSAND[0];
 place(p,f.x,f.y);
 assert.equal(waterAt(g,p.x,p.y),'quicksand');assert.equal(railwayTravelSurface(t.design,p.x,p.y),'grass');
 tick(g,{},40);assert.ok(p.sink>4&&!p.swimming,String(p.sink));
 const sunk=p.sink;
 tick(g,{x:1},3);
 const moved=p.x-f.x;
 assert.ok(moved>1&&moved<15,String(moved));
 assert.ok(p.sink<sunk+1);
 tick(g,{jump:true},1);assert.ok(p.sink<sunk);
 tick(g,{x:1,jump:true},15);assert.ok(p.x>f.x+moved+15);
 place(p,f.x+f.rx*1.3,f.y);p.sink=30;
 tick(g,{},15);assert.equal(p.sink,0);assert.equal(p.quicksandUnder,false);
 t.activeTwilightReality=true;
 assert.notEqual(waterAt(g,f.x,f.y),'quicksand');
 t.activeTwilightReality=false;t.design.activeRoom='shadow';
 assert.notEqual(waterAt(g,f.x,f.y),'quicksand');
});
test('dropped loot sinks in normal Wilds and the hidden flag uses classic grace',()=>{
 const {g,p}=setup(),f=WILD_DESERT_QUICKSAND[0];
 place(p,f.x,f.y);
 g.loot=[{id:1,x:f.x,y:f.y},{id:2,x:f.x+f.rx*1.3,y:f.y}];
 tickQuicksandLoot(g,1,wildDesertQuicksandAt);
 assert.equal(g.loot[0].quicksandHidden,true);assert.equal(g.loot[1].quicksandSink,undefined);
 tickQuicksandLoot(g,1,wildDesertQuicksandAt);assert.deepEqual(g.loot.map(l=>l.id),[2]);
});

test('edge of a Wilds basin draws the stationary player toward its center without overriding movement',()=>{
 const {g,p}=setup(),f=WILD_DESERT_QUICKSAND[0];place(p,f.x+f.rx*.7,f.y);const start=p.x;
 tick(g,{},40);assert.ok(p.x<start-6&&p.x>f.x,`${start} -> ${p.x}`);assert.ok(p.sink>5);
 const before=p.x;tick(g,{x:1},12);assert.ok(p.x>before+4);const sink=p.sink;
 tick(g,{jump:true,x:1},5);assert.ok(p.sink<sink);
});
