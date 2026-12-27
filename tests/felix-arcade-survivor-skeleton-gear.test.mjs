import test from 'node:test';import assert from 'node:assert/strict';
import {drawHuntSkeletonGear,huntSkeletonGearPose} from '../src/felix-arcade-survivor-skeleton-gear.mjs';
const context=()=>({calls:[],balance:0,fillRect(x,y,w,h){this.calls.push([x,y,w,h,this.fillStyle]);},save(){this.balance++},restore(){this.balance--}});
test('default and death skeletons are untouched, draw original body exactly once',()=>{
 for(const e of [{},{huntGear:'helmet'},{huntGear:'sword'}]){const c=context();let n=0;const drawBase=()=>{n++;};drawHuntSkeletonGear(c,e,{x:100,y:100,action:'death',drawBase});assert.equal(n,1);assert.equal(c.calls.length,0);}
 const c=context();let n=0;drawHuntSkeletonGear(c,{}, {x:100,y:100,drawBase:()=>n++});assert.equal(n,1);assert.equal(c.calls.length,0);assert.equal(c.balance,0);
});
test('real indexed head/grip and animated weapon geometry remain bounded, distinct in all eight headings and twelve frames',()=>{
 for(let d=0;d<8;d++){const blade=new Set();for(const action of ['idle','walk','attack'])for(let frame=0;frame<4;frame++){
  const a=huntSkeletonGearPose(d,action,frame);assert(a.every(Number.isInteger));assert(a[0]>=13&&a[0]<=17&&a[1]>=7&&a[1]<=10&&a[2]>=11&&a[2]<=21&&a[3]>=14&&a[3]<=23);
  for(const huntGear of ['helmet','sword']){for(const scale of [1,2]){const c=context();let count=0;drawHuntSkeletonGear(c,{huntGear},{x:100,y:100,dir:d,action,frame,scale,drawBase:()=>count++});assert.equal(count,1);assert.equal(c.balance,0);assert(c.calls.length>=12&&c.calls.length<=100);assert(c.calls.every(v=>v.slice(0,4).every(Number.isInteger)&&v[2]>0&&v[3]>0&&Math.abs(v[0]-100)<40&&v[1]>20&&v[1]<120));if(huntGear==='sword'&&scale===1&&action==='attack')blade.add(JSON.stringify(c.calls));}}
 }assert(blade.size>=3);}
});
test('sword layers behind rear-facing body, after base when facing forward; helmet overlays skull',()=>{
 for(const [dir,gear,behind] of [[0,'sword',false],[4,'sword',true],[7,'helmet',false]]){const c=context();let before;drawHuntSkeletonGear(c,{huntGear:gear},{x:100,y:100,dir,drawBase:()=>before=c.calls.length});assert.equal(before>0,behind);assert(c.calls.length>0);}
});
