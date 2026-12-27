import test from 'node:test';
import assert from 'node:assert/strict';
import {createClawGame,clawGripTarget} from '../src/felix-arcade-claw.mjs';
import {createClawStock,clawSlipOutcome,clawPrizeDef,clawChuteContains} from '../src/felix-arcade-claw-stock.mjs';
const tick=(m,n=1,input={})=>{for(let i=0;i<n;i++)m.update(1/60,input);return m.getState()};
function fixture(reason=null,type='potion'){
 const seed=Array.from({length:500},(_,i)=>i+1).find(s=>clawSlipOutcome(s,1)===reason);assert(seed);
 const record=createClawStock(seed,'claw-dynamics-'+seed);for(const p of record.entries)p.status='claimed';
 const prize=record.entries[0];Object.assign(prize,{type,qty:1,x:55,z:28,status:'stock'});
 const hero={id:1,profileId:'dynamics-fixture',device:'keyboard',hp:100,coins:100,inventory:Array(32).fill(null),wildLandsRoom:'felix-arcade'};
 const world={phase:'play',players:[hero],trainTest:{design:{wildLands:true,activeRoom:'felix-arcade'},felixArcadeClaw:record},persist(){}};
 const m=createClawGame({game:world,hero});assert(m.start());const q=m.getState().prizes.find(p=>p.id===prize.id);tick(m,1,{pointerTap:true,pointerX:q.screen.x,pointerY:q.screen.y});tick(m,180);
 return {m,hero,prize,record};
}
test('near-center ordinary and essence pickups are now feasible beyond old tolerance, clear far misses stay misses',()=>{
 for(const [type,frames] of [['potion',8],['legendary_essence',4]]){
  const {m,hero,prize}=fixture(null,type);tick(m,frames,{x:1});tick(m,65);const s=m.getState(),error=Math.hypot(s.claw.hookX-prize.x,(s.claw.hookZ-prize.z)*1.16);
  assert(error>clawPrizeDef(type).grip&&error<s.selected.grip,[type,error,s.selected]);assert.equal(s.selected.type,type);
  tick(m,1,{action:true});tick(m,310);assert.equal(m.getState().reserved,1,type);assert.equal(hero.coins,99);assert.equal(m.getState().result.type,type);
 }
 const {m,hero,prize}=fixture();tick(m,18,{x:1});tick(m,65);assert.equal(m.getState().selected,null);tick(m,1,{action:true});tick(m,310);assert.equal(hero.coins,99);assert.equal(m.getState().reserved,0);assert.equal(prize.status,'stock');
});
test('gripped prize starts at exact stock screen pose; all lift and travel frames share the dangling pose',()=>{
 const {m,prize}=fixture();tick(m,1,{action:true});let prev=null,first=null,maxJump=0,top=0;
 for(let i=0;i<300;i++){
  const s=tick(m),stock=s.prizes.find(p=>p.id===prize.id);
  if(s.carried){if(!first){first=s.carried;assert(Math.hypot(first.screen.x-stock.screen.x,first.screen.y-stock.screen.y)<.1);}if(prev)maxJump=Math.max(maxJump,Math.hypot(s.carried.screen.x-prev.screen.x,s.carried.screen.y-prev.screen.y));prev=s.carried;if(s.phase==='top')top++;}
  if(s.phase==='aim'&&i>100)break;
 }
 assert(first&&top>=18&&top<=21);assert(maxJump<5.8,maxJump);assert.equal(m.getState().reserved,1);
});
test('actual top and travel slip preserve exact last grip location and momentum, then fall by gravity and remain stock',()=>{
 for(const reason of ['top','travel']){
  const {m,hero,prize,record}=fixture(reason);tick(m,1,{action:true});let prev=null,r=null,slowWobble=0,samples=0;
  for(let i=0;i<320;i++){const s=tick(m);
   if(s.carried){if(prev&&s.phase==='top'){slowWobble=Math.max(slowWobble,Math.abs(s.carried.screen.x-prev.screen.x));samples++;}prev=s.carried;}
   if(s.result?.reason===reason){r=s.prizes.find(p=>p.id===prize.id);break;}
  }
  assert(r&&prev);assert(Math.hypot(r.screen.x-prev.screen.x,r.screen.y-prev.screen.y)<5.5,[reason,r,prev]);
  assert(Math.abs(r.vx-prev.vx)<18&&Math.abs(r.vz-prev.vz)<18,reason);assert(r.h>25);
  if(reason==='top'){assert(samples>10&&slowWobble<2,slowWobble);assert(Math.abs(r.vx)<20&&Math.abs(r.vz)<20);}else assert(r.vx<-8&&r.vz>1,[r.vx,r.vz]);
  const next=tick(m).prizes.find(p=>p.id===prize.id);assert(next.vh<r.vh,'gravity starts at actual departure velocity');
  tick(m,300);assert.equal(m.getState().reserved,0);assert.equal(prize.status,'stock');assert.equal(hero.coins,99);assert.equal(record.dropSerial,1);assert(!clawChuteContains(prize.x,prize.z,clawPrizeDef(prize.type).radius));
 }
});
