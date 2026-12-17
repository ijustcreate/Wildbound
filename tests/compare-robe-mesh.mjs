// Fast deterministic A/B for procedural clothing. Compare every covered
// half-pixel and its color in order before measuring the two implementations.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const load=dir=>import(pathToFileURL(resolve(dir,'src/explorer-kit-art.mjs')));
const before=await load(process.argv[2]),after=await load(process.argv[3]||'.');
function draw(mod,n,trace){
  let styles=0,rects=0,ink;
  const c={save(){},restore(){},translate(){},rotate(){},__unlined:true,
    set fillStyle(v){ink=v;styles++;},
    fillRect(x,y){rects++;if(trace)trace.push(x,y,ink);}};
  for(let i=0;i<n;i++){
    c.__kit=[5,7,14][i%3];
    c.__motion={action:['idle','walk','run','dash'][Math.floor(i/8)%4],phase:i/37};
    mod.robePanels(c,{hipL:{x:-2,y:0},hipR:{x:2,y:0},
      kneeL:{x:-3+Math.sin(i),y:8+Math.sin(i*.5)},
      kneeR:{x:3+Math.cos(i),y:7+Math.cos(i*.25)}},i%8);
  }
  return {styles,rects};
}
const ref=[],test=[];
console.log('before',draw(before,96,ref),'after',draw(after,96,test));
assert.ok(ref.length>0);
assert.equal(test.length,ref.length);
for(let i=0;i<ref.length;i++)assert.equal(test[i],ref[i]);
const samples=[[],[]];
for(let i=0;i<9;i++)for(const j of [i%2,1-i%2]){
  const start=performance.now();
  draw(j?after:before,96);
  if(i>=2)samples[j].push(performance.now()-start);
}
console.log('96 meshes, identical commands, median CPU ms',samples.map(a=>a.sort((a,b)=>a-b)[3].toFixed(2)));
