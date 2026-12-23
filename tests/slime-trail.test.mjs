import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSlimeTrail,slimeTrailFootprint} from '../src/slime-motion.mjs';
const samples=[43,47,43*2.55];
for(const size of samples)test('slime trail projected width and taper at size '+size,()=>{
 for(let d=0;d<8;d++){
  const faceX=-Math.sin(d*Math.PI/4),faceY=Math.cos(d*Math.PI/4),actor={faceX,faceY,oozeTrail:Array.from({length:24},(_,i)=>({x:100+i*faceX*7,y:100+i*faceY*7,time:1+i/23}))};
  const head=actor.oozeTrail.at(-1),tail=actor.oozeTrail[0],bounds=mark=>{
   const rects=[],ctx={globalAlpha:.8,save(){},restore(){},fillRect(x,y,w,h){rects.push({x,y,w,h})}};
   drawSlimeTrail(ctx,actor,2,p=>p===mark,size);
   assert.ok(rects.length<=4);
   const left=Math.min(...rects.map(r=>r.x)),right=Math.max(...rects.map(r=>r.x+r.w));
   return right-left;
  };
  const {rx}=slimeTrailFootprint(actor,size);
  assert.ok(Math.abs(bounds(head)-2*rx)<=2);
  assert.ok(bounds(tail)<=bounds(head)*.3);
  const widths=actor.oozeTrail.map(bounds);
  assert.ok(widths.every((w,i)=>i===0||w>=widths[i-1]));
  let stale=0;
  drawSlimeTrail({save(){},restore(){},globalAlpha:1,fillRect(){stale++}},actor,8,()=>true,size);
  assert.equal(stale,0);
 }
});
