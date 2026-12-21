import test from 'node:test';
import assert from 'node:assert/strict';
import {carProject} from '../src/car-projection.mjs';
import {rvEntry,useRv,enterCabin} from '../src/rv-cabin.mjs';
import {interactHouseVehicle} from '../src/house-vehicles.mjs';
import {ridingDeck} from '../src/car-surface.mjs';
function fixture(){
 const v={id:'rv',kind:'rv',x:100,y:200,w:96,h:208,heading:.7,seats:{}};
 const p={id:1},q={id:2},g={house:{vehicles:[v]},players:[p,q],message(){},blocked(){return false}};
 return {v,p,q,g};
}
test('both outside cab doors admit their respective front occupants',()=>{
 const {v,p,q,g}=fixture();
 Object.assign(p,carProject(v,-52,-51));Object.assign(q,carProject(v,52,-51));
 assert.equal(rvEntry(g,v,p).seat.id,'driver');
 assert.equal(interactHouseVehicle(g,p),true);
 assert.equal(rvEntry(g,v,q).seat.id,'front');
 assert.equal(interactHouseVehicle(g,q),true);
 assert.deepEqual(v.seats,{driver:1,front:2});
});
test('interior cab access and over-cab bed return to the aisle',()=>{
 const {v,p,g}=fixture();enterCabin(v,p);
 Object.assign(p,carProject(v,-12,12));
 assert.equal(rvEntry(g,v,p).seat.id,'driver');
 Object.assign(p,carProject(v,0,16));
 const entry=rvEntry(g,v,p);assert.equal(entry.rv,'bed');useRv(g,p,entry);
 assert.equal(p.rvRest,'bed');assert.equal(ridingDeck(v,p),true);
 useRv(g,p,rvEntry(g,v,p));assert.equal(p.rvRest,undefined);
 assert.equal(rvEntry(g,v,p)?.rv,'bed');
});
