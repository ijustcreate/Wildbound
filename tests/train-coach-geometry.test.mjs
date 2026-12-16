import test from 'node:test';
import assert from 'node:assert/strict';
import {paintCoachSides} from '../src/train-construction.mjs';
import {trainSideDoorSpans} from '../src/train-design.mjs';
import {defaultInterior} from '../src/train-interior.mjs';

test('window posts, glass and rails fill both coach walls up to the side doorways',()=>{
 for(const length of [200,257,320,440]){
  const car={kind:'compartments',length,width:100},half=trainSideDoorSpans(car)[1].min;
  const pieces=[];
  const record=(x,y,z,w,h)=>pieces.push({left:x-w/2,right:x+w/2,side:Math.sign(y),z,top:z+h});
  paintCoachSides({wallBox:(x,y,z,w,d,h)=>record(x,y,z,w,h),windowPane:record,line(){}},car,{},half);
  for(const side of [-1,1])for(const z of [19,39,40,53,54,56]){
   const row=pieces.filter(o=>o.side===side&&o.z<=z&&o.top>z&&o.left>=-half-.001&&o.right<=half+.001);
   let edge=-half;
   for(const o of row.sort((a,b)=>a.left-b.left)){
    assert.ok(Math.abs(edge-o.left)<1e-6);
    edge=o.right;
   }
   assert.ok(Math.abs(edge-half)<1e-6);
  }
 }
});

test('each compartment has a cross wall at both ends with room for boarding',()=>{
 const car={kind:'compartments',length:320,width:100},items=defaultInterior(car);
 const walls=items.filter(o=>o.id.startsWith('partition-'));
 assert.equal(walls.length,5);
 for(const table of items.filter(o=>o.kind==='table')){
  for(const side of [-1,1])assert.ok(walls.some(w=>w.x===table.x+side*31.25));
 }
 for(const span of trainSideDoorSpans(car)){
  const center=(span.min+span.max)/2;
  assert.ok(walls.every(w=>Math.abs(w.x-center)>w.w/2+7));
 }
});
