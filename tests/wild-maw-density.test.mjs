import assert from 'node:assert/strict';import test from 'node:test';
import {findHouseTendrilPath,tickHousePlantTendrils,cutHousePlantTendrils} from '../src/house-plant-tendrils.mjs';
import {forestMawPlan,wildBiomePopulationLimits,wildPlantPopulationLimits} from '../src/wild-biome-spawns.mjs';
test('plant quotas multiply fourfold independently of ordinary regional budgets',()=>{
 const normal=wildBiomePopulationLimits({design:{wildLands:true}}),voidLimits=wildBiomePopulationLimits({design:{wildLands:true},activeTwilightReality:true});
 assert.equal(normal.maxLive,24);assert.equal(voidLimits.maxLive,96);
 assert.equal(wildPlantPopulationLimits(voidLimits).solo,4*wildPlantPopulationLimits(normal).solo);
 assert.equal(wildPlantPopulationLimits(voidLimits).bodies,4*wildPlantPopulationLimits(normal).bodies);
});
test('a giant wild maw wins against sustained directional input, can reach a path, and a weapon cut frees the player',()=>{
 const e={id:2,x:0,y:0,hp:100,maxHp:100,kind:'carnivorous_flower',wildPlantRole:'giant',vineTendrilCount:3,faction:'enemy'};
 const p={id:1,hp:100,x:160,y:0,faceX:-1,faceY:0},g={time:0,players:[p],enemies:[e],effects:[],blocked:()=>false,projectileBlocked:()=>false,hurt:(p,d)=>p.hp-=d,moveActor:(p,dx,dy)=>{p.x+=dx;p.y+=dy;}};
 // An ordinary path is collision-open, and the root is off it.
 assert.deepEqual(findHouseTendrilPath(g,e,e,p,315),[{x:0,y:0},{x:160,y:0}]);
 for(let i=0;i<90&&!e.houseVines?.some(v=>v.phase==='holding');i++){g.time+=.05;tickHousePlantTendrils(g,e,.05,[p]);}
 const held=e.houseVines.find(v=>v.phase==='holding');assert.ok(held);const start=p.x;
 for(let i=0;i<12;i++){p.x+=96*.05;g.time+=.05;tickHousePlantTendrils(g,e,.05,[p]);assert.equal(held.phase,'holding');}
 assert.ok(p.x<start-35,'inward movement despite continuous outward input: '+p.x);
 assert.ok(cutHousePlantTendrils(g,p,42,110,12)>0);assert.equal(held.phase,'retract');
});
