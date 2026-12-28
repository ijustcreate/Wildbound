import test from 'node:test';
import assert from 'node:assert/strict';
import {huntClimate} from '../src/felix-arcade-survivor-world.mjs';
import {huntSnowIntensity,visitHuntSnow,drawHuntSnow} from '../src/felix-arcade-survivor-snow.mjs';
const seed=4321,active=Array.from({length:44},(_,i)=>i).find(t=>huntSnowIntensity(seed,t)===1);
function flakes(seed,time,x,y,w=384,h=216){
 const f=[];const count=visitHuntSnow(seed,time,x,y,w,h,(...args)=>f.push(args));assert.equal(count,f.length);return f;
}
test('weather alternates clear spells and feathered seeded showers',()=>{
 for(let s=1;s<=12;s++){
  let full=0,clear=0,partial=0;
  for(let t=0;t<132;t+=.25){const v=huntSnowIntensity(s,t);assert(v>=0&&v<=1);if(v===0)clear++;else if(v===1)full++;else partial++;}
  assert(clear>full+partial&&full>0&&partial>0);
 }
 assert.equal(huntSnowIntensity(seed,0),0);
 assert.notDeepEqual(Array.from({length:44},(_,t)=>huntSnowIntensity(seed,t)),Array.from({length:44},(_,t)=>huntSnowIntensity(seed+1,t)));
});
test('actual snow biome and mixed edge only, no flakes in other climates',()=>{
 const dense=flakes(seed,active,1600,180);assert(dense.length>20&&dense.length<90);assert(dense.some(f=>f[2]===2));
 for(const [x,y]of [[200,200],[200,900],[1500,900]])assert.equal(flakes(seed,active,x,y).length,0);
 const mixed=flakes(seed,active,950,270);assert(mixed.length>0&&mixed.length<dense.length);
 for(const f of [...dense,...mixed]){assert.equal(huntClimate(f[4],f[5]),'snow');if(f[2]===2)assert.equal(huntClimate(f[4]+1,f[5]+1),'snow');}
 assert.equal(flakes(seed,0,1600,180).length,0);
});
test('motion stays deterministic across saved run times and camera panning',()=>{
 const a=flakes(seed,active,1600,180),b=flakes(seed,active,1600,180);
 assert.deepEqual(a,b);assert.notDeepEqual(a,flakes(seed,active+.7,1600,180));
 const panned=flakes(seed,active,1630,180),world=new Set(panned.map(f=>f.slice(4).join(',')));
 assert(a.filter(f=>f[4]>=1630&&f[4]+f[2]<=1984).every(f=>world.has(f.slice(4).join(','))));
});
test('draw is tiny, bounded and restores canvas state; clear weather is free',()=>{
 const calls=[],c={save:()=>calls.push('save'),restore:()=>calls.push('restore'),fillRect:(...a)=>calls.push(a)};
 assert.equal(drawHuntSnow(c,seed,0,1600,180,384,216),0);assert.equal(calls.length,0);
 const count=drawHuntSnow(c,seed,active,1600,180,384,216);
 assert(count>0&&calls.length<=count*2+2);assert.equal(calls[0],'save');assert.equal(calls.at(-1),'restore');
});
