import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceResidents,residents} from '../src/maple-court-people.mjs';
import {courtBlocked} from '../src/maple-court.mjs';
import {queueSpots,truckAt,visitTarget,useVisit,hidingSpot,tickVisits} from '../src/maple-visits.mjs';
import {DEN,bundles,cutBundle,denBlocked} from '../src/spider-den.mjs';

test('The children leave play, line up for the van, then head back',()=>{
 const g={sky:{elapsed:0},players:[]};
 const blocked=(x,y)=>courtBlocked(x,y,7);
 const children=()=>[2,3,9,10].map(i=>residents(g)[i]);
 for(let i=0;i<=1430;i++){
  g.sky.elapsed=i/10;
  advanceResidents(g,blocked);
  if(i===1200)children().forEach((a,j)=>{
   assert.equal(a.x,queueSpots[j].x,a.name);
   assert.equal(a.y,queueSpots[j].y);
  });
 }
 assert.ok(children().every((a,j)=>a.y>queueSpots[j].y));
 assert.equal(truckAt(150),null);
});
test('Three flavor positions, payment, melting and gated hours',()=>{
 const g={sky:{elapsed:110},players:[],trainTest:{time:0,finalGame:{}}};
 const v=truckAt(110),p={x:v.x,y:v.y+27,coins:0};g.players.push(p);
 useVisit(g,p,visitTarget(g,p));assert.ok(!p.cone);
 p.coins=3;
 for(let i=0;i<3;i++){
  p.x=v.x-22+31*(i-1);useVisit(g,p,visitTarget(g,p));
  assert.equal(p.cone.flavor,i);
  g.trainTest.time+=25;tickVisits(g);assert.ok(!p.cone);
 }
 assert.equal(p.coins,0);
 g.sky.elapsed=138;assert.ok(!visitTarget(g,p));
});
test('Short keyboard steps keep the cat calm, a running approach scares it',()=>{
 const cat={index:1},g={sky:{elapsed:20},trainTest:{time:1,finalGame:{lostCat:cat}}};
 const p={...hidingSpot(g,1),hp:1,moving:true};g.players=[p];
 tickVisits(g);g.trainTest.time+=.2;tickVisits(g);
 assert.equal(visitTarget(g,p).visit,'cat');
 g.trainTest.time+=.3;tickVisits(g);assert.equal(cat.index,2);
 assert.ok(!visitTarget(g,p));
});
test('Three reachable cocoons, one of each outcome and no duplicate rewards',()=>{
 const g={trainTest:{design:{activeRoom:DEN},time:0},nextId:1,enemies:[]};
 const p={hp:1,maxHp:55,coins:0};
 for(const b of bundles){
  Object.assign(p,b);assert.ok(!denBlocked(b.x,b.y));
  assert.ok(cutBundle(g,p));assert.ok(!cutBundle(g,p));
  g.trainTest=JSON.parse(JSON.stringify(g.trainTest));
 }
 assert.equal(p.hp,55);assert.equal(p.coins,8);assert.equal(g.enemies.length,8);
});
