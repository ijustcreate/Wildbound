import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {vehicleMotion,vehicleColliderBlocked,syncHouseVehicle,resolveVehicleImpact,hitVehicleTree} from '../src/house-vehicles.mjs';
import {vehicleBodyBlocked} from '../src/vehicle-collision.mjs';
import {currentTruck} from '../src/maple-visits.mjs';

function fixture(){
 const g=new Game(()=>.5),v={id:'driver-car',kind:'car',x:1200,y:1000,w:80,h:128,heading:0,speed:0,seats:{driver:1},engineOn:true};
 Object.assign(g,{house:{walls:[],doors:[],furniture:[],floors:[],pools:[],vehicles:[v]},environment:'house',generatedEnvironment:'house',scenery:[],enemies:[],portals:[],phase:'play',openingBoard:false});
 g.terrain.fill('grass');
 const p=g.addPlayer('keyboard');v.seats.driver=p.id;Object.assign(p,{x:v.x,y:v.y,vehicleId:v.id,vehicleSeat:'driver',hp:100});
 return {g,p,v};
}
function step(g,p,input,dt){
 const x=p.x,y=p.y,m=vehicleMotion(g,p,input,dt);
 g.moveActor(p,m.dx,m.dy);syncHouseVehicle(g,p);
 const requested=Math.hypot(m.dx,m.dy);
 hitVehicleTree(g,p,x,y,dt,requested);resolveVehicleImpact(g,p,x,y,dt,requested);
}
test('holding gas breaks successive wall sections and resumes driving at different frame rates',()=>{
 for(const hz of [30,60,120]){
  const {g,p,v}=fixture();
  const wall={kind:'wall',x:1000,y:800,w:400,h:40};g.house.walls.push(wall);
  let pushed=false,slowFrames=0;
  for(let i=0;i<hz*14;i++){
   const before=p.y;step(g,p,{y:-1},1/hz);
   if(wall.sectionDamage&&p.y>=800&&p.y<950&&Math.abs(v.speed)<=12.51){pushed=true;slowFrames++;}
   assert.ok(Number.isFinite(p.y)&&Number.isFinite(before));
  }
  assert.ok(pushed,`contact at ${hz} Hz`);
  assert.ok(slowFrames>hz*.2,`sustained slow pushing at ${hz} Hz: ${slowFrames}`);
  assert.ok(p.y<750,`passed through wall at ${hz} Hz: ${p.y}`);
 }
});
test('parked ice cream truck and ordinary cars stop another vehicle; reversing separates',()=>{
 for(const iceCream of [false,true]){
  const {g,p,v}=fixture();
  const other={id:'parked',kind:'car',iceCream,x:1200,y:820,w:96,h:208,heading:0,seats:{}};g.house.vehicles.push(other);
  for(let i=0;i<240;i++)step(g,p,{y:-1},1/60);
  assert.ok(p.y>other.y,`no pass through: ${iceCream}`);assert.equal(v.speed,0);
  const stopped=p.y;
  for(let i=0;i<60;i++)step(g,p,{y:1},1/60);
  assert.ok(p.y>stopped+5,'reverse away');
  assert.equal(vehicleColliderBlocked(g,p,p.x,p.y),false);
 }
});
test('keyboard and pad reverse reach 26 mph and brake before moving forward',()=>{
 for(const pad of [false,true]){
  const {g,p,v}=fixture();p.device=pad?'pad:0':'keyboard';
  const reverse=pad?{vehicleBrake:1}:{y:1},forward=pad?{vehicleGas:1}:{y:-1};
  for(let i=0;i<600;i++)vehicleMotion(g,p,reverse,1/60);
  assert.equal(v.speed,-65);
  vehicleMotion(g,p,forward,1/60);assert.ok(v.speed<0&&v.braking);
  for(let i=0;i<180;i++)vehicleMotion(g,p,forward,1/60);
  assert.ok(v.speed>0);
 }
});
test('the scheduled ice cream truck has a body before it parks',()=>{
 const {g,p,v}=fixture();g.trainTest={time:94,design:{},finalGame:{neighborhood:true}};
 const truck=currentTruck(g.trainTest);assert.ok(truck&&!truck.stop);
 assert.equal(vehicleBodyBlocked(g,v,p,truck.x,truck.y),true);
 g.trainTest.finalGame.western=true;
 assert.equal(vehicleBodyBlocked(g,v,{...p,mapleWest:true},truck.x,truck.y),false);
});
