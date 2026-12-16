import test from 'node:test';
import assert from 'node:assert/strict';
import {neighbors,residents,advanceResidents} from '../src/maple-court-people.mjs';
import {courtBlocked,lots,makeCourtCars} from '../src/maple-court.mjs';
import {yardAt} from '../src/maple-yard-life.mjs';
import {activeHouseSeat,interactHouseSeat,houseSeatPrompt} from '../src/house-chair-seating.mjs';

test('Residents reach equipment, use it together and return home along clear routes',()=>{
 const g={sky:{elapsed:140},players:[]},cars=makeCourtCars();
 const blocked=(x,y)=>courtBlocked(x,y,7,cars);
 const actions=new Set(),ride=new Set(),hop=new Set();
 let rally=false;
 for(let k=1400;k<=2600;k++){
  const t=g.sky.elapsed=k/10;
  advanceResidents(g,blocked);
  const list=residents(g);
  for(const [i,a] of list.entries()){
   const n=neighbors[i],p=yardAt(n,t);
   if(p)assert.ok(!blocked(p.x,p.y),a.name+' planned '+t);
   if(!a.indoors)assert.ok(!blocked(a.x,a.y),a.name+' walking '+t);
   if(!a.yardUse)continue;
   assert.equal(a.yardUse,lots[n.lot].jobs[n.slot]);
   actions.add(i);
   if(a.yardUse.action==='ride')ride.add(Math.floor(a.x/12));
   if(a.yardUse.action==='hop')hop.add(a.y);
  }
  if(list.filter(a=>a.yardUse?.action==='rally').length===2)rally=true;
 }
 assert.equal(actions.size,neighbors.length);
 assert.ok(rally&&ride.size>12&&hop.size===7);
 assert.ok(residents(g).every(a=>a.indoors&&!a.yardUse));
});

test('Both players and returning residents respect yard chair occupancy',()=>{
 const chair=lots[0].chairs[0],p={x:chair.cx,y:chair.cy+22,hp:10};
 const g={players:[p],house:{furniture:[]},trainTest:{design:{},finalGame:{neighborhood:true}},sky:{elapsed:170}};
 interactHouseSeat(g,p,chair);
 assert.equal(activeHouseSeat(g,p),chair);
 g.sky.elapsed=196;
 assert.ok(!residents(g)[1].yardUse);
 assert.equal(houseSeatPrompt(g,p,chair),'STAND UP');
 interactHouseSeat(g,p,chair);
 g.sky.elapsed+=.05;
 advanceResidents(g,()=>false);
 assert.equal(residents(g)[1].yardUse.f,chair);
 assert.equal(houseSeatPrompt(g,p,chair),'SEAT OCCUPIED');
 interactHouseSeat(g,p,chair);
 assert.equal(activeHouseSeat(g,p),null);
});
