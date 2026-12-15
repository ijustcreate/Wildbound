import test from 'node:test';
import assert from 'node:assert/strict';
import {graveFlights,wispAt} from '../src/cemetery-night.mjs';
import {wildCemeteryProps} from '../src/wild-cemetery-site.mjs';
import {drawBriar} from '../src/cemetery-briar.mjs';
import {useCemetery} from '../src/cemetery-vaults.mjs';
import {BACKPACK_SLOTS,ITEMS} from '../src/items.mjs';

test('The hedge keeps rooted stems, loses flowers and still sways after picking',()=>{
 for(const p of wildCemeteryProps().filter(p=>p.kind==='grave_briar')){
  function art(time){
   const pixels=[];
   drawBriar({fillRect(...args){pixels.push([this.fillStyle,...args]);}},p,time);
   return pixels;
  }
  const a=art(0),b=art(2);
  assert.deepEqual(a[0],b[0]);
  assert.notDeepEqual(a,b);
  if(!p.rose)continue;
  assert.ok(a.some(([color])=>color==='#cc3149'));
  p.picked=true;
  assert.ok(!art(0).some(([color])=>color==='#cc3149'));
  assert.notDeepEqual(art(0),art(2));
 }
});
test('Picking is atomic and a second player cannot collect a bare shrub',()=>{
 const o=wildCemeteryProps().find(p=>p.rose);
 const p={x:o.x,y:o.y+22,hp:1,inventory:Array.from({length:BACKPACK_SLOTS},()=>({type:'rose',qty:ITEMS.rose.stack}))};
 const g={trainTest:{design:{wildLands:true},nativeCollision:new Map([[Math.floor(o.x/256)+':'+Math.floor(o.y/256),[o]]])}};
 p.inventory[0].qty-=2;
 assert.ok(useCemetery(g,p));assert.ok(!o.picked);
 assert.equal(p.inventory[0].qty,ITEMS.rose.stack-2);
 p.inventory[0].qty--;
 assert.ok(useCemetery(g,p));assert.ok(o.picked);
 assert.equal(p.inventory[0].qty,ITEMS.rose.stack);
 const other={...p,inventory:[]};
 assert.equal(useCemetery(g,other),false);assert.deepEqual(other.inventory,[]);
});
test('Every orbit completes one or two revolutions before a continuous transfer',()=>{
 const props=wildCemeteryProps(),removed=props[0];removed.depleted=true;
 const routes=graveFlights(props);
 assert.ok(routes.length);
 for(const route of routes){
  for(const stop of route.stops){
   assert.notEqual(stop.p,removed);
   assert.notEqual(stop.p,stop.next);
   const start=stop.start-route.offset;
   let turns=0,prev=0;
   for(let i=0;i<=100;i++){
    const v=wispAt(route,start+i*stop.orbit/100);
    const a=Math.atan2((v.ground-stop.p.y)/17,(v.x-stop.p.x)/30);
    if(i)turns+=Math.atan2(Math.sin(a-prev),Math.cos(a-prev));
    prev=a;
   }
   assert.ok([1,2].includes(stop.turns));
   assert.ok(Math.abs(Math.abs(turns)/(2*Math.PI)-stop.turns)<.00001);
   const end=start+stop.orbit+stop.travel;
   const q=wispAt(route,end);
   assert.ok(Math.abs(q.x-stop.next.x-30)<.001&&Math.abs(q.ground-stop.next.y)<.001);
   for(const t of [start,start+stop.orbit,end]){
    const a=wispAt(route,t-.001),b=wispAt(route,t+.001);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.2);
   }
  }
 }
});

test('Rose timers are independent, count sleep and ignore paused time',async()=>{
 const {tickNightCycle,DAY_LENGTH}=await import('../src/night-cycle.mjs');
 const {tickCampSleep}=await import('../src/camp-sleep.mjs');
 const {harvestRoses,syncRoseGrowth}=await import('../src/rose-growth.mjs');
 const [a,b]=wildCemeteryProps().filter(o=>o.rose);
 const t={pickedRoses:{[a.id]:true},cemeterySiteProps:[a,b]};
 const g={phase:'paused',players:[{id:1}],trainTest:t};
 syncRoseGrowth(t,a);
 tickNightCycle(g,DAY_LENGTH);
 assert.equal(a.roseBud,0);
 g.phase='play';
 tickNightCycle(g,DAY_LENGTH/2);
 harvestRoses(t,b);
 g.campSleep={phase:'fade',age:.45,members:[1]};
 tickCampSleep(g,.1,{});
 assert.deepEqual([a.roseBud,b.roseBud],[1,0]);
 tickNightCycle(g,DAY_LENGTH);
 assert.deepEqual([a.roseBud,b.roseBud],[2,1]);
 tickNightCycle(g,DAY_LENGTH-.01);
 assert.ok(a.picked&&b.picked);
 tickNightCycle(g,.01);
 assert.ok(!a.picked&&b.picked);
 delete t.cemeterySiteProps;
 tickNightCycle(g,DAY_LENGTH/2);
 syncRoseGrowth(t,b);
 assert.ok(!b.picked);
 assert.deepEqual(t.pickedRoses,{});
});
