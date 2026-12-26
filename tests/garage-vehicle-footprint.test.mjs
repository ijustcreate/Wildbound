import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {garageBench,nearBench} from '../src/treasure-workshop.mjs';
import {trainWorldBlocked,trainPrompt} from '../src/train-test.mjs';
import {interactWildHomestead} from '../src/wild-homestead.mjs';
import {houseVehicleEntry,enterOrExitHouseVehicle} from '../src/house-vehicles.mjs';
import {carProject} from '../src/car-projection.mjs';
import {carBlocks} from '../src/car-surface.mjs';
import {vehicleGroundIntrusion} from '../src/vehicle-ground-footprint.mjs';
import {defaultHouse} from '../src/house-design.mjs';
import {truckAt,truckBlocks} from '../src/maple-visits.mjs';

function fixture(){
 const g=new Game(()=>.42,{deferWorld:true});g.addPlayer('keyboard');g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;
 g.update(.05,{keyboard:{}});g.portalTransition=null;
 const p=g.players[0],h=wildHomestead(g.trainTest.design),f=h.floors.find(f=>f.garageBay),b=garageBench(h),v=h.vehicles[0];
 return {g,p,h,f,b,v};
}
test('stock bench relocated to right window; explicit edits and blocked target preserved',()=>{
 const {h,f,b}=fixture();assert.equal(b.x-f.x,202);assert.equal(b.y-f.y,151);
 const custom=structuredClone(h);custom.furniture.push({kind:'table',x:b.x-20,y:b.y-10,w:40,h:30});
 assert.equal(garageBench(custom).x,f.x+39);
 custom.furniture.push({kind:'workbench',x:f.x+40,y:f.y+60,w:42,h:16});
 assert.deepEqual(garageBench(custom),{x:f.x+61,y:f.y+76,authored:true});
});
test('garage body stops actual explorer, both side lanes and workshop front remain available',()=>{
 const {g,p,b,v}=fixture();
 assert.ok(trainWorldBlocked(g,v.x,v.y,8));
 Object.assign(p,{x:v.x-66,y:v.y});for(let i=0;i<25;i++)g.moveActor(p,3,0);
 assert.ok(p.x<=v.x-v.w*.43-7&&p.x>=v.x-v.w*.43-11,p.x-v.x);
 assert.ok(houseVehicleEntry(g,p));assert.match(trainPrompt(g,p),/ENTER CAR/);
 assert.ok(enterOrExitHouseVehicle(g,p));assert.equal(p.vehicleId,v.id);
 assert.ok(enterOrExitHouseVehicle(g,p));assert.equal(p.vehicleId,null);assert.equal(trainWorldBlocked(g,p.x,p.y,8),false);
 Object.assign(p,{x:v.x+60,y:v.y+20});assert.ok(houseVehicleEntry(g,p));assert.equal(nearBench(g,p),false);
 assert.ok(trainWorldBlocked(g,b.x,b.y,8));Object.assign(p,{x:b.x,y:b.y+18});assert.equal(trainWorldBlocked(g,p.x,p.y,8),false);
 assert.match(trainPrompt(g,p),/GARAGE WORKBENCH/);assert.ok(interactWildHomestead(g,p));assert.equal(p.ui?.mode,'workshop');
});
test('native projected chassis blocks all headings and sizes, embedded actor can retreat, driver can move',()=>{
 for(const [kind,w,h] of [['car',80,128],['pickup',90,156],['rv',96,208],['time-machine',76,137],['iceCream',96,208],['hover',60,84]]){
  for(let i=0;i<8;i++){
   const v={kind,w,h,x:100,y:100,heading:i*Math.PI/4};
   assert.ok(carBlocks(v,100,100,8,0));
   const far=carProject(v,w,0),edge=carProject(v,w*.35,0);
   assert.equal(carBlocks(v,far.x,far.y,8,0),false);
   assert.equal(carBlocks(v,edge.x,edge.y,8,0),true);
   // The same body-to-body chassis is used; a step out decreases intrusion.
   assert.ok(vehicleGroundIntrusion(v,100,100,8)>vehicleGroundIntrusion(v,far.x,far.y,8));
   assert.equal(carBlocks(v,edge.x,edge.y,8,0,{x:100,y:100,vehicleId:v.id||'test'}),false);
  }
 }
 const v={kind:'car',x:100,y:100,w:80,h:128,heading:0};
 assert.equal(carBlocks(v,104,100,8,0,{x:100,y:100}),false);
 assert.equal(carBlocks(v,100,100,8,0,{x:104,y:100}),true);
});
test('ordinary classic house locomotion also observes car body and outdoor moving truck',()=>{
 const g=new Game(()=>.5);Object.assign(g,{house:defaultHouse(),generatedEnvironment:'house',environment:'house',phase:'play',openingBoard:false,enemies:[],scenery:[]});
 const p=g.addPlayer('keyboard'),v=g.house.vehicles[0];Object.assign(p,{x:v.x-52,y:v.y});
 for(let i=0;i<20;i++)g.moveActor(p,3,0);
 assert.ok(p.x<v.x-35);assert.ok(g.blocked(v.x,v.y,8,false,false,false,0));
 const t={time:95,finalGame:{neighborhood:true}},truck=truckAt(95);assert.ok(truck&&!truck.stop);
 assert.ok(truckBlocks(t,truck.x,truck.y,8));assert.equal(truckBlocks(t,truck.x+300,truck.y+300,8),false);
});