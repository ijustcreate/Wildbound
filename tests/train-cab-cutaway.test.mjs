import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultTrainDesign,trainInterior} from '../src/train-design.mjs';
import {drawTrainPart,trainPartVisibilitySignature} from '../src/train-art.mjs';
import {trainEngineProfile} from '../src/train-construction.mjs';
import {trainFurnitureBlocks} from '../src/train-surfaces.mjs';
const d=defaultTrainDesign();
const ctx=()=>({globalAlpha:1,stack:[],save(){this.stack.push(this.globalAlpha)},restore(){this.globalAlpha=this.stack.pop()}});
const make=(v)=>({...d.cars[0],a:v*Math.PI/4,index:0});
const front=(car,p)=>p.points?.every(q=>Math.abs(q[0]-trainEngineProfile(car).cabFront)<=5)&&p.points.some(q=>q[2]>26);
test('cab bulkhead cannot replay over the boiler in the forward three views',()=>{
 for(const v of [1,2,3]){
  const car=make(v),pieces=[];
  drawTrainPart(ctx(),d,car,'body',{occlusionOnly:true,primitiveSink:p=>pieces.push(p),riders:[{x:-78,y:0,floor:20}]});
  assert.ok(!pieces.some(p=>front(car,p)),'view '+v);
 }
});
test('cab floor, chair and collision geometry stay native across all eight headings',()=>{
 for(let v=0;v<8;v++){
  const car=make(v),o=trainInterior(d,car),seat=o.find(x=>x.id==='cab-chair'),console=o.find(x=>x.id==='controls');
  assert.equal(seat.kind,'seat');assert.equal(seat.stool,true);assert.ok(console.x>-car.length/2+50);assert.ok(console.y<0);assert.equal(trainFurnitureBlocks(seat,seat.x,seat.y,8),false);assert.ok(Math.hypot(seat.x-console.x,seat.y-console.y)>30);
  assert.equal(trainFurnitureBlocks(seat,seat.x,seat.y,0),true);
  assert.equal(trainFurnitureBlocks(seat,seat.x,seat.y,19),false);
  const riders=[{x:-78,y:0,floor:20}];
  assert.ok(trainPartVisibilitySignature(d,car,'body',{riders}).length>0);
  assert.ok(trainPartVisibilitySignature(d,car,'furniture',{riders}).length>0);
 }
});
test('authored engine interior retains its own seat layout',()=>{
 const car=make(0),custom=[{id:'authored-seat',kind:'seat',x:-80,y:20,w:16,h:16,facing:2}];
 assert.equal(trainInterior({...d,interiors:{[car.id]:custom}},car),custom);
});
import {Game} from '../src/core.mjs';
import {enterTrainTest,trainInteraction,trainPrompt,restoreCompartmentRiders} from '../src/train-test.mjs';
import {trainCars,trainWorld} from '../src/train-track.mjs';
test('cab chair can be occupied and exited without taking driver controls',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Cab QA');g.phase='play';g.onSound=()=>{};g.persist=()=>{};assert.ok(enterTrainTest(g).ok);
 const t=g.trainTest,cs=trainCars(t),car=cs[0],seat=trainInterior(t.design,car).find(x=>x.id==='cab-chair');
 p.trainRide={car:car.index,x:seat.x,y:seat.y+14};
 Object.assign(p,trainWorld(car,p.trainRide.x,p.trainRide.y));
 assert.match(trainPrompt(g,p),/SIT/);
 assert.ok(trainInteraction(g,p,cs));assert.equal(p.trainRide.seat,car.id+':'+seat.id);assert.ok(!p.trainRide.driving);
 assert.ok(trainInteraction(g,p,cs));assert.ok(!p.trainRide.seat);assert.ok(!p.trainRide.driving);
 const console=trainInterior(t.design,car).find(x=>x.kind==='console');p.trainRide.x=console.x;p.trainRide.y=console.y+14;Object.assign(p,trainWorld(car,p.trainRide.x,p.trainRide.y));
 assert.ok(trainInteraction(g,p,cs));assert.equal(p.trainRide.driving,true);
});

test('legacy occupied cab seat relocates and unrelated walkable positions remain',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Legacy Cab');g.phase='play';g.onSound=()=>{};g.persist=()=>{};assert.ok(enterTrainTest(g).ok);
 const t=g.trainTest,car=trainCars(t)[0],stool=trainInterior(t.design,car).find(x=>x.stool);
 p.trainRide={car:0,seat:car.id+':cab-chair',x:-car.length*.34,y:car.width*.23,facing:3*Math.PI/2};
 restoreCompartmentRiders(t,[p]);assert.equal(p.trainRide.x,stool.x);assert.equal(p.trainRide.y,stool.y);
 p.trainRide={car:0,x:-car.length*.4,y:0};
 restoreCompartmentRiders(t,[p]);assert.equal(p.trainRide.x,-car.length*.4);assert.equal(p.trainRide.y,0);
});