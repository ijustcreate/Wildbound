import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourtCars,courtBlocked} from '../src/maple-court.mjs';
import {carProject} from '../src/car-projection.mjs';
import {sameCarEra,withMapleView} from '../src/car-time.mjs';
import {houseVehicleEntry,vehicleForPoint} from '../src/house-vehicles.mjs';
import {carSupport} from '../src/car-surface.mjs';
import {treeSeason} from '../src/forest-tree-art.mjs';

test('the two dates share fleet identity but not modern car surfaces, entry or collision',()=>{
 const fleet=makeCourtCars(),rv=fleet.find(v=>v.kind==='rv'),car=fleet.find(v=>v.kind==='time-machine');
 const state={neighborhood:true,opened:false,western:false,courtCars:fleet};
 const p={id:1,mapleWest:false,...carProject(rv,30,rv.h*.5+23)},other={id:2,mapleWest:true};
 const g={house:{vehicles:fleet},trainTest:{finalGame:state,design:{}},players:[p,other]};
 assert.equal(houseVehicleEntry(g,p)?.ladder,true);
 assert.ok(!sameCarEra(g,other,rv));
 assert.ok(sameCarEra(g,p,rv));
 p.mapleWest=true;state.western=true;
 assert.equal(houseVehicleEntry(g,p),null);
 Object.assign(p,{x:rv.x,y:rv.y,groundHeight:94});
 assert.equal(carSupport(g,p),0);assert.equal(vehicleForPoint(g,p),null);
 assert.equal(courtBlocked(rv.x,rv.y,0,[rv],p,state),courtBlocked(rv.x,rv.y,0,[],p,state));
 car.mapleWest=true;withMapleView(g,p,()=>assert.deepEqual(g.house.vehicles,[car]));
 assert.equal(g.house.vehicles,fleet);
 p.mapleWest=false;state.western=false;car.mapleWest=false;
 assert.equal(vehicleForPoint(g,p),rv);
 assert.equal(carSupport(g,p),94);
});
test('Western deciduous trees use native autumn or bare season without altering modern trees',()=>{
 const state={neighborhood:true,opened:false,western:true},g={trainTest:{finalGame:state,design:{}}};
 const trees=Array.from({length:100},(_,i)=>({x:i,y:i,seed:i,treeType:'oak'}));
 const colors=trees.map(p=>treeSeason(p,g));
 assert.ok(colors.filter(c=>c==='autumn').length>50);
 assert.ok(colors.filter(c=>c==='winter').length>15);
 assert.equal(treeSeason({treeType:'pine'},g),'summer');
 state.western=false;assert.ok(trees.every(p=>treeSeason(p,g)==='summer'));
});
