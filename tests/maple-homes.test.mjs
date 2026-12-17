import test from 'node:test';
import assert from 'node:assert/strict';
import {cottages,courtBlocked,X,Y,lots} from '../src/maple-court.mjs';
import {damageStructureMelee,damageStructureVehicle} from '../src/structure-destruction.mjs';

for(const b of cottages)test('Garden doorway '+b.index+' clears both landing positions',()=>{
 const {x,y,nx,ny}=b.rear;
 assert.ok(b.doors.some(d=>d.garden&&d.open));
 for(let t=-32;t<=32;t++)
  assert.equal(courtBlocked(x+t*nx,y+t*ny,11,[]),false,'offset '+t);
});
for(const {garage} of lots)if(garage)test('Parking lane stays clear facing '+(garage.west?'west':'south'),()=>{
 const {x,y,w,h,west}=garage;
 for(let t=0;t<=.5;t+=.025)
  assert.equal(courtBlocked(x+w*(west?t:.5),y+h*(west?.5:1-t),38,[]),false);
});
test('Maple sword and car breaches survive restoration and leave nearby pickets standing',()=>{
 const finalGame={neighborhood:true};
 const g={trainTest:{design:{},finalGame},house:{walls:[]},players:[]};
 const blocked=(u,state=finalGame)=>courtBlocked(X(u),Y(51),9,[],null,state);
 const player={x:X(80),y:Y(51)+26,faceX:0,faceY:-1};
 assert.ok(damageStructureMelee(g,player,10,45));
 assert.ok(blocked(80));
 assert.ok(damageStructureMelee(g,player,10,45));
 assert.ok(!blocked(80)&&blocked(92));
 assert.ok(damageStructureVehicle(g,{x:X(92),y:Y(51)+6,faceX:0,faceY:-1},115,34));
 const saved=JSON.parse(JSON.stringify(finalGame));
 assert.ok(!blocked(80,saved)&&!blocked(92,saved)&&blocked(85,saved));
 assert.ok(blocked(80,{})&&blocked(92,{}));
});
