import test from 'node:test';
import assert from 'node:assert/strict';
import {cottages,courtStructures,doorstep,courtBlocked,lots,creekDistance,unit} from '../src/maple-court.mjs';

for(const b of cottages)test('Lot '+b.index+' connects street, garden, rooms and fixtures',()=>{
 const lot=lots[b.index],start=doorstep(b,-42),state={};
 const layout=courtStructures(state).cottages[b.index];
 const shower=layout.furniture.find(f=>f.kind==='shower');shower.slide=1;
 const blocked=(x,y)=>courtBlocked(x,y,10,[],null,state);
 const q=[start],seen=new Set(),step=6;
 assert.ok(!blocked(start.x,start.y),'entry');
 for(let i=0;i<q.length;i++){
  const p=q[i];
  for(const [x,y] of [[p.x-step,p.y],[p.x+step,p.y],[p.x,p.y-step],[p.x,p.y+step]]){
   if(x<lot.left-20||x>lot.right+20||y<lot.top-20||y>lot.bottom+20)continue;
   const id=x+y*50000;if(seen.has(id))continue;
   seen.add(id);if(!blocked(x,y))q.push({x,y});
  }
 }
 const issues=[];
 for(const f of lot.fences)for(let i=0;i<=20;i++)
  if(creekDistance(f.x+i*f.w/20,f.y+i*f.h/20)<7*unit+8)issues.push('fence in creek');
 if(!q.some(p=>Math.hypot(p.x-lot.gate.x,p.y-lot.gate.y)<8))issues.push('gate');
 if(!q.some(p=>Math.hypot(p.x-lot.patio.x,p.y-lot.patio.y)<44))issues.push('garden');
 for(const f of layout.furniture){
  if(!['shower','toilet','chair','sofa','sink','bed','stove','piano'].includes(f.kind))continue;
  if(!q.some(p=>f.kind==='shower'?p.x>f.x&&p.x<f.x+f.w&&p.y>f.y&&p.y<f.y+f.h:
   Math.hypot(Math.max(f.x-p.x,p.x-f.x-f.w,0),Math.max(f.y-p.y,p.y-f.y-f.h,0))<29))issues.push(f.kind);
 }
 for(const [i,f] of layout.furniture.entries())for(const a of [...layout.furniture.slice(i+1),...layout.walls])
  if(f.x<a.x+a.w&&f.x+f.w>a.x&&f.y<a.y+a.h&&f.y+f.h>a.y)issues.push(f.kind+' overlaps '+a.kind);
 assert.deepEqual(issues,[]);
});
