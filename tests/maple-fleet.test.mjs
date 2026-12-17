import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourtCars} from '../src/maple-court.mjs';
import {carProject} from '../src/car-projection.mjs';
import {carSupport,carBlocks,ridingDeck,deckHeight,carryDeck} from '../src/car-surface.mjs';
import {houseVehicleEntry,interactHouseVehicle,vehicleDoorPoint,VEHICLE_SEATS} from '../src/house-vehicles.mjs';
import {syncCourtCars} from '../src/maple-court-life.mjs';
import {currentTruck} from '../src/maple-visits.mjs';

test('Two cab seats and independent moving riders through a full rotation',()=>{
 for(const v of makeCourtCars().filter(v=>v.kind&&v.kind!=='time-machine')){
  const g={house:{vehicles:[v]},players:[],message(){},blocked:()=>false};
  for(const [id,seat] of VEHICLE_SEATS.slice(0,2).entries()){
   const p={id:id+1,...vehicleDoorPoint(v,seat)};
   g.players.push(p);
   assert.ok(interactHouseVehicle(g,p));
   assert.equal(p.vehicleSeat,seat.id);
  }
  assert.equal(houseVehicleEntry(g,v),null);
  for(const side of [-12,12]){
   const p={id:g.players.length+1,...carProject(v,side,42),groundHeight:deckHeight(v)};
   assert.equal(carSupport(g,p),p.groundHeight);
   assert.equal(carBlocks(v,p.x,p.y,8,p.groundHeight,p),false);
   g.players.push(p);
  }
  for(let i=0;i<64;i++){
   const old={...v};
   v.heading+=Math.PI/32;v.x+=3;v.y-=2;carryDeck(g,v,old);
   for(const [j,p] of g.players.slice(2).entries()){
    const q=carProject(v,j?12:-12,42);
    assert.ok(ridingDeck(v,p)&&Math.hypot(p.x-q.x,p.y-q.y)<1e-6);
   }
  }
 }
});

test('Existing five-car expeditions expand once and the vendor retains the cab en route',()=>{
 const t={design:{},time:92,finalGame:{neighborhood:true,courtCars:makeCourtCars().slice(0,5)}};
 const g={trainTest:t,house:{vehicles:[]},message(){}};
 syncCourtCars(g);syncCourtCars(g);
 assert.equal(g.house.vehicles.length,9);
 assert.ok(!g.house.vehicles.some(v=>v.iceCream));
 t.time=111;syncCourtCars(g);
 const v=currentTruck(t),p={id:1,...carProject(v,54,-53)};
 assert.ok(interactHouseVehicle(g,p));
 assert.equal(houseVehicleEntry(g,{id:2,x:p.x,y:p.y}),null);
 t.time=490;syncCourtCars(g);
 assert.equal(currentTruck(t).seats.driver,1);
 assert.equal(g.house.vehicles.filter(v=>v.iceCream).length,1);
});

test('Ladder and lounge stay distinct through turns, descent and jumping',async()=>{
 const {tickRvClimb,onRvRoof,RV_ROOF}=await import('../src/car-surface.mjs');
 const {startJump,tickJump}=await import('../src/jumping.mjs');
 for(let i=0;i<8;i++){
  const rv=makeCourtCars().find(v=>v.kind==='rv');
  rv.heading=i*Math.PI/4;
  const p={id:1,hp:100,...carProject(rv,30,127)};
  const g={house:{vehicles:[rv],furniture:[]},players:[p],blocked:()=>false};
  assert.ok(houseVehicleEntry(g,carProject(rv,0,124)).rear);
  assert.ok(houseVehicleEntry(g,p).ladder);
  interactHouseVehicle(g,p);
  tickRvClimb(g,p,.6);
  assert.ok(p.groundHeight>0&&p.groundHeight<RV_ROOF);
  rv.x+=10;rv.heading+=.15;tickRvClimb(g,p,.7);
  assert.ok(onRvRoof(rv,p));
  const old={...rv};rv.x+=23;rv.heading+=.3;carryDeck(g,rv,old);
  const target=carProject(rv,30,87);
  assert.ok(Math.hypot(p.x-target.x,p.y-target.y)<1e-6);
  assert.equal(carSupport(g,p),RV_ROOF);
  assert.ok(houseVehicleEntry(g,p).down);
  assert.equal(carBlocks(rv,p.x,p.y,8,RV_ROOF,p),false);
  assert.ok(startJump(p));assert.ok(p.jumpHeight>RV_ROOF);
  assert.equal(carSupport(g,p),RV_ROOF);
  Object.assign(p,carProject(rv,70,87));
  assert.equal(carSupport(g,p),0);
  tickJump(p,2);
  assert.equal(p.groundHeight,0);
 }
});
