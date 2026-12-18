import test from 'node:test';
import assert from 'node:assert/strict';
import {neighbors,advanceResidents,residents,standBlocked} from '../src/maple-court-people.mjs';
import {courtBlocked,X,Y,makeCourtCars,seats} from '../src/maple-court.mjs';
import {courtTarget,courtSeatPose,swingOffset} from '../src/maple-court-life.mjs';

function simulate(){
 const g={sky:{elapsed:0},time:0,players:[]},cars=makeCourtCars();
 const blocked=(x,y)=>courtBlocked(x,y,7,cars)||standBlocked(g,x,y,7);
 let tick=0;
 function until(end,check=()=>{}){
  for(;tick<=end*20;tick++){
   g.time=g.sky.elapsed=tick/20;
   advanceResidents(g,blocked);
   const list=residents(g);
   for(const a of list)if(!a.indoors)assert.ok(!blocked(a.x,a.y),a.name+' at '+g.time);
   check(list);
  }
  return residents(g);
 }
 return {g,cars,until};
}
test('Residents detour in both directions around a live parked car, sit, chat and go home',()=>{
 const {g,cars,until}=simulate();
 until(11);
 const car={...cars[0],id:'detour',heading:-Math.PI/2,x:X(65),y:Y(64)};
 cars.push(car);
 let outbound=false,inbound=false;
 until(35,([dad])=>{if(Math.abs(dad.y-car.y)<8&&Math.abs(dad.x-car.x)>55)outbound=true;});
 assert.ok(outbound);
 const group=until(49).slice(0,4);
 assert.deepEqual(group.map(a=>a.courtSeat),['58:-1','58:1','59:-1','59:1']);
 assert.ok(group[0].speech&&!group[1].speech);
 const child=group[2],pose=courtSeatPose(g,child,child.size);
 assert.equal(pose.animationAction,'train_sit');
 assert.equal(pose.x,seats.find(s=>s.id==='59:-1').x+swingOffset(g,59,-1).dx);
 until(52);
 assert.ok(!group[0].speech&&group[1].speech);
 assert.notEqual(courtSeatPose(g,child,child.size).x,pose.x);
 assert.ok(until(90).every(a=>!a.courtSeat));
 car.heading=.36;
 until(260,([dad])=>{if(g.time>neighbors[0].returnTime&&Math.abs(dad.y-car.y)<8)inbound=true;});
 assert.ok(inbound&&residents(g).every(a=>a.indoors));
});
test('A sealed gate stops the walk and a cleared gate lets it resume',()=>{
 const {cars,until}=simulate();
 cars.push({...cars[0],id:'gate',x:X(65),y:Y(52)});
 assert.ok(until(18)[0].y<Y(51));
 cars.pop();
 assert.equal(until(49)[0].courtSeat,'58:-1');
});
test('Players retain their seats and residents only claim a vacancy',()=>{
 const {g,until}=simulate();
 g.players.push({courtSeat:'59:-1'},{courtSeat:'58:1'});
 const group=until(50);
 assert.ok(!group[2].courtSeat&&!group[1].courtSeat&&!group[0].speech);
 g.players.length=0;until(60);
 assert.equal(group[2].courtSeat,'59:-1');
 assert.equal(group[1].courtSeat,'58:1');
 const p={x:X(59),y:Y(106),hp:10};
 assert.ok(!courtTarget(g,p)?.seat);
 until(92);
 assert.ok(courtTarget(g,p)?.seat?.swing);
});
