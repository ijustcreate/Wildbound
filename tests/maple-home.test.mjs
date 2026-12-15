import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceResidents,residents,neighbors,standBlocked} from '../src/maple-court-people.mjs';
import {courtBlocked,courtStructures,inCottage} from '../src/maple-court.mjs';
import {interactHouseSeat} from '../src/house-chair-seating.mjs';
import {routines} from '../src/maple-court-home.mjs';

function setup(){
 const state={neighborhood:true};
 const g={sky:{elapsed:0},players:[],trainTest:{finalGame:state,design:{}},house:{furniture:[]}};
 const blocked=(x,y)=>courtBlocked(x,y,7,undefined,null,state)||standBlocked(g,x,y,7);
 return {g,state,blocked};
}
test('All eight household routines use reachable fixtures throughout the day',()=>{
 const {g,state,blocked}=setup(),seen=neighbors.map(()=>new Set());
 const meals=new Set();
 assert.equal(new Set(routines.map(r=>r[2])).size,8);
 for(let k=0;k<=4800;k++){
  g.sky.elapsed=k/10;advanceResidents(g,blocked);
  const all=residents(g);
  for(const [i,a] of all.entries()){
   const n=neighbors[i];
   if(!a.indoors){seen[i].add('outside');continue;}
   assert.ok(inCottage(n.home,a)&&!blocked(a.x,a.y),a.name+' at '+k);
   if(!a.homeUse)continue;
   const {kind,f,table,screen}=a.homeUse;
   seen[i].add(kind);
   if(f)assert.ok(courtStructures(state).cottages[n.lot].furniture.includes(f));
   if(kind==='eat'){
    assert.equal(f.kind,'chair');assert.ok(table.dining);
    const family=all.filter((_,j)=>neighbors[j].lot===n.lot);
    if(family.every(p=>p.homeUse?.kind==='eat'&&p.homeUse.table===table)){
     assert.equal(new Set(family.map(p=>p.homeUse.f)).size,family.length);
     meals.add(n.lot);
    }
   }
   if(kind==='cook')assert.equal(f.kind,'stove');
   if(kind==='sleep')assert.equal(f.kind,'bed');
   if(kind==='watch')assert.ok(screen.television&&a.homeUse.seat);
  }
 }
 assert.equal(meals.size,8);
 for(const [i,n] of neighbors.entries()){
  for(const kind of ['eat','sleep','watch','outside'])assert.ok(seen[i].has(kind),n.actor.name+' '+kind);
  if(n.slot===(n.lot===0?1:0))assert.ok(seen[i].has('cook'),n.actor.name);
 }
});
test('Players retain occupied chairs and beds, and broken appliances stay inactive',()=>{
 const {g,blocked,state}=setup();
 g.sky.elapsed=10;
 const a=residents(g)[0],chair=a.homeUse.f;
 const p={hp:100,x:a.x,y:a.y};
 g.players.push(p);
 interactHouseSeat(g,p,chair);
 g.sky.elapsed+=.05;advanceResidents(g,blocked);
 assert.notEqual(a.homeUse?.kind,'eat');
 g.sky.elapsed=388;
 const bed=residents(g)[0].homeUse.f;
 p.bedRest={x:bed.x,y:bed.y};
 g.sky.elapsed+=.05;advanceResidents(g,blocked);
 assert.ok(residents(g).slice(0,2).every(a=>a.homeUse?.kind!=='sleep'));
 courtStructures(state).cottages[0].furniture.find(f=>f.kind==='stove').destroyed=true;
 g.sky.elapsed=1;
 assert.notEqual(residents(g)[1].homeUse?.kind,'cook');
});
