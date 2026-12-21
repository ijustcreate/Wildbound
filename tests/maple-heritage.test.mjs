import test from 'node:test';
import assert from 'node:assert/strict';
import {businesses,cottages,makeCourtCars,X,Y} from '../src/maple-court.mjs';
import {residents} from '../src/maple-court-people.mjs';
import {syncCourtCars,interactCourt} from '../src/maple-court-life.mjs';
import {heritageTarget,useHeritage} from '../src/maple-heritage.mjs';

test('Commercial layouts keep both exits and isolate the residential furniture',()=>{
 assert.equal(businesses.length,8);
 for(const b of businesses){
  assert.equal(b.doors.length,2);
  assert.ok(b.furniture.every(f=>f.kind==='trade'&&!f.television));
  assert.ok(cottages[b.index].furniture.every(f=>f.kind!=='trade'));
 }
});

test('Pioneer paths clear the furniture and field hands can talk during harvest',()=>{
 for(let elapsed=0;elapsed<96;elapsed++){
  const g={sky:{elapsed}},cast=residents(g,true);
  assert.equal(new Set(cast.map(a=>a.id)).size,14);
  for(const a of cast){
   for(const f of businesses[a.lot].furniture)
    assert.ok(a.x<=f.x-9||a.x>=f.x+f.w+9||a.y<=f.y-9||a.y>=f.y+f.h+9,a.name+' '+f.part);
   if(a.job==='gleaner'||a.job==='seed keeper')
    assert.equal(heritageTarget(g,{...a,mapleWest:true},cast)?.person,a);
  }
 }
});

test('Seven sacks pays once and leaves the modern player alone',()=>{
 const g={trainTest:{finalGame:{},time:1}},p={x:X(95),y:Y(287),mapleWest:true,id:1,coins:0};
 assert.equal(heritageTarget(g,{...p,mapleWest:false},[]),undefined);
 useHeritage(g,p,heritageTarget(g,p,[]));
 assert.ok(p.reedSeed);
 for(let j=0;j<2;j++)useHeritage(g,p,{shop:businesses[2]});
 assert.equal(p.coins,3);
});

test('A restored fleet repairs stale references and refuses recall of an occupied car across eras',()=>{
 const fleet=makeCourtCars(),car=fleet.find(v=>v.kind==='time-machine');
 const p={id:1,x:X(202),y:Y(128),mapleWest:true,hp:100},q={id:2,mapleWest:false,vehicleId:car.id};
 const g={players:[p,q],message(){},house:{vehicles:structuredClone(fleet)},
  trainTest:{design:{},finalGame:{neighborhood:true,courtCars:fleet}}};
 car.seats.driver=81;
 syncCourtCars(g);
 assert.equal(car.seats.driver,q.id);
 assert.equal(g.house.vehicles.filter(v=>v.id===car.id).length,1);
 assert.ok(g.house.vehicles.includes(car));
 assert.ok(interactCourt(g,p));
 assert.equal(car.mapleWest,false);
 q.vehicleId=null;
 syncCourtCars(g);
 assert.ok(interactCourt(g,p));
 assert.ok(car.mapleWest&&car.occupiable&&!car.occupiedBy);
 assert.equal(q.mapleWest,false);
 car.sink=.2;car.occupiable=false;
 syncCourtCars(g);
 assert.ok(car.occupiable&&!car.sink);
});
