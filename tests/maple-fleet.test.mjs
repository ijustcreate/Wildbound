import {BACKPACK_SLOTS} from '../src/items.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourtCars,lots,courtBlocked,X,Y,unit} from '../src/maple-court.mjs';
import {rvDoor,tickCabin} from '../src/rv-cabin.mjs';
import {streetAt,courtMaterial} from '../src/maple-ground.mjs';
import {carProject} from '../src/car-projection.mjs';
import {carSupport,carBlocks,ridingDeck,deckHeight,carryDeck} from '../src/car-surface.mjs';
import {houseVehicleEntry,interactHouseVehicle,vehicleDoorPoint,VEHICLE_SEATS} from '../src/house-vehicles.mjs';
import {syncCourtCars} from '../src/maple-court-life.mjs';
import {currentTruck} from '../src/maple-visits.mjs';

function boardCab(g,p,v){
 if(v.kind==='rv'){
  assert.equal(houseVehicleEntry(g,p)?.cab,true);
 }
 assert.ok(interactHouseVehicle(g,p));
}

test('Maple parking leaves driver exits clear and separates garages, driveways and curbs',()=>{
 const fleet=makeCourtCars(),bays=new Set();
 const g={house:{vehicles:fleet},players:[],message(){},blocked:(x,y,r)=>courtBlocked(x,y,r,fleet)};
 let curbCars=0;
 for(const v of fleet){
  const p={id:1,...vehicleDoorPoint(v,VEHICLE_SEATS[0])};
  g.players=[p];
  boardCab(g,p,v);
  assert.equal(p.vehicleId,v.id);
  assert.ok(interactHouseVehicle(g,p)&&!p.vehicleId,v.id);
  if(v.kind==='rv'){
   assert.equal(p.rvCabin,v.id);
   tickCabin(g,p,{x:-1,y:1},2);
   assert.ok(interactHouseVehicle(g,p)&&!p.rvCabin);
  }
  const street=streetAt((v.x-X(0))/unit,(v.y-Y(0))/unit);
  if(v.kind==='rv'||v.kind==='time-machine'){
   const bay=lots.map(l=>l.garage).find(b=>b&&v.x>b.x&&v.x<b.x+b.w&&v.y>b.y&&v.y<b.y+b.h);
   assert.ok(bay&&bay.west===(v.kind==='time-machine'));
   bays.add(bay);
  }else if(v.kind==='pickup-red'){
   assert.ok(!street&&courtMaterial(v.x,v.y)==='stone');
  }else if(street||v.kind==='pickup'){
   if(!v.kind)curbCars++;
   // The painted curb starts 7.3 units from center. streetAt includes
   // the sidewalk to 11.35, so probe outward from both curbside wheels.
   for(const end of [-1,1]){
    const wheel=carProject(v,v.w*.47,end*v.h*.32);
    const paved=d=>streetAt((wheel.x-X(0))/unit+d*Math.cos(v.heading),
     (wheel.y-Y(0))/unit+d*Math.sin(v.heading));
    assert.ok(paved(4.05)&&!paved(4.6),v.id+' curb spacing');
   }
  }
 }
 assert.equal(bays.size,2);
 assert.equal(curbCars,3);
});

test('Two cab seats and independent moving riders through a full rotation',()=>{
 for(const v of makeCourtCars().filter(v=>v.kind&&v.kind!=='time-machine')){
  const g={house:{vehicles:[v]},players:[],message(){},blocked:()=>false};
  for(const [id,seat] of VEHICLE_SEATS.slice(0,2).entries()){
   const p={id:id+1,...vehicleDoorPoint(v,seat)};
   g.players.push(p);
   boardCab(g,p,v);
   assert.equal(p.vehicleSeat,seat.id);
  }
  assert.equal(houseVehicleEntry(g,v),null);
  for(const side of [-12,12]){
   const p={id:g.players.length+1,...carProject(v,side,42),groundHeight:deckHeight(v)};
   if(v.kind==='rv'){
    assert.equal(carSupport(g,p),0);
    Object.assign(p,rvDoor(v),{groundHeight:0});
    assert.ok(interactHouseVehicle(g,p));
    Object.assign(p,carProject(v,side,42));
   }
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
  assert.equal(houseVehicleEntry(g,rvDoor(rv)).rv,'enter');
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

test('RV entry and exit require a clear rear door and a stopped vehicle',()=>{
 const v=makeCourtCars().find(v=>v.kind==='rv');
 const p={id:1,hp:100},g={players:[p],house:{vehicles:[v]},blocked:()=>false};
 for(let i=0;i<8;i++){
  v.heading=i*Math.PI/4;
  for(const point of [v,carProject(v,-42,120)]){
   Object.assign(p,{x:point.x,y:point.y});
   assert.equal(houseVehicleEntry(g,p),null);
  }
  Object.assign(p,rvDoor(v));v.speed=20;interactHouseVehicle(g,p);
  assert.ok(!p.rvCabin);
  v.speed=0;interactHouseVehicle(g,p);assert.ok(ridingDeck(v,p));
  g.blocked=()=>true;interactHouseVehicle(g,p);assert.ok(ridingDeck(v,p));
  g.blocked=()=>false;v.speed=10;interactHouseVehicle(g,p);assert.ok(ridingDeck(v,p));
  v.speed=0;interactHouseVehicle(g,p);assert.ok(!p.rvCabin);
  assert.deepEqual({x:p.x,y:p.y},rvDoor(v));
 }
});

test('RV furniture reserves each seat separately and keeps a cooked meal until collected',()=>{
 const v=makeCourtCars().find(v=>v.kind==='rv');
 const players=[1,2].map(id=>({id,hp:10,maxHp:100,...rvDoor(v),inventory:Array.from({length:BACKPACK_SLOTS},()=>({type:'wand',qty:1}))}));
 const [p,q]=players,g={time:0,players,house:{vehicles:[v]}};
 const use=(actor,x,y)=>{Object.assign(actor,carProject(v,x,y));interactHouseVehicle(g,actor);};
 for(const actor of players){interactHouseVehicle(g,actor);use(actor,15,27);}
 assert.equal(p.rvRest,'front');assert.ok(!q.rvRest);
 use(q,15,72);assert.equal(q.rvRest,'back');
 interactHouseVehicle(g,p);use(p,0,10);tickCabin(g,p,{},1);
 assert.equal(p.hp,26);interactHouseVehicle(g,p);
 use(p,-15,56);g.time+=4;use(p,-15,56);
 assert.ok(v.rvMealAt!=null);
 p.inventory=[null];use(p,-15,56);
 assert.equal(p.inventory[0].type,'maple_hamburger');assert.equal(v.rvMealAt,undefined);
});
