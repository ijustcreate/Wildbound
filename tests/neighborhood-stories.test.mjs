import {merchantAction,merchantRows} from '../src/traveling-merchant.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceResidents,residents} from '../src/maple-court-people.mjs';
import {courtBlocked} from '../src/maple-court.mjs';
import {queueSpots,truckAt,currentTruck,truckBlocks,visitTarget,useVisit,hidingSpot,tickVisits} from '../src/maple-visits.mjs';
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
 assert.ok(truckAt(150).stop);
});
test('Five minute service, boarding, U-turn, five minutes away and a saved customer hold',()=>{
 assert.ok(!truckAt(99).stop&&truckAt(100).stop&&truckAt(399.99).stop);
 assert.ok(truckAt(400).walking&&truckAt(402).driverX>truckAt(400).driverX);
 assert.ok(truckAt(406).heading<0&&truckAt(417).x<truckAt(406).x);
 assert.equal(truckAt(418),null);assert.equal(truckAt(717.99),null);
 assert.ok(truckAt(718)&&truckAt(730).stop);
 const g={players:[{scoopShop:true,hp:1}],trainTest:{time:400,finalGame:{}}};
 tickVisits(g,.1);
 const t=JSON.parse(JSON.stringify(g.trainTest)),v=currentTruck(t);
 assert.ok(v.stop&&truckBlocks(t,v.x,v.y,7));
 assert.ok(!truckBlocks(t,v.x,v.y+3,7,{x:v.x,y:v.y}));
 assert.ok(truckBlocks(t,v.x,v.y+34,7,{x:v.x,y:v.y+40})); // projected chassis, not the old oversized bay box
 t.time+=.2;assert.ok(currentTruck(t).walking);
});
test('Maisie serves the three free Maple Court flavors during opening hours',()=>{
 const g={sky:{elapsed:110},players:[],trainTest:{time:110,finalGame:{}}};
 const v=truckAt(110),p={x:v.x-87,y:v.y+65,coins:0,inventory:Array(80).fill(null)};g.players.push(p);
 useVisit(g,p,visitTarget(g,p));assert.ok(p.scoopShop);
 useVisit(g,p,visitTarget(g,p));assert.ok(p.ui.sundae);
 const rows=merchantRows(g,p);
 assert.deepEqual(rows.map(row=>row.item.type),[
  'maple_ice_cream_vanilla','maple_ice_cream_chocolate','maple_ice_cream_strawberry',
 ]);
 for(const row of rows){
  assert.equal(row.price,0);
  merchantAction(g,p,'select:'+row.index);merchantAction(g,p,'use');
  assert.ok(p.inventory.some(i=>i?.type===row.item.type));
 }
 assert.equal(p.coins,0);
 merchantAction(g,p,'close');
 p.shopAlong=85;useVisit(g,p,visitTarget(g,p));assert.ok(!p.scoopShop);
 g.trainTest.time=410;assert.ok(!visitTarget(g,p));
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
