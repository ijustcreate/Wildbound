import test from 'node:test';
import assert from 'node:assert/strict';
import {pixelLine} from '../src/pixel-shapes.mjs';
import {opaqueLine} from '../src/rendering/railway/opaque-line.mjs';

test('opaque rail strokes preserve exact pixel sets across octants, axes and rounding ties',()=>{
 function coverage(draw){
  const cells=new Set();
  draw({fillRect(x,y,w,h){
   for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)cells.add(i*256+j);
  }});
  return cells;
 }
 for(let w=1;w<=5;w++)for(let dx=-12;dx<=12;dx++)for(let dy=-12;dy<=12;dy++){
  const x=-5,y=4,u=x+dx,v=y+dy;
  const expected=coverage(c=>pixelLine(c,{x,y},{x:u,y:v},'#ffffff',w));
  assert.deepEqual(coverage(c=>opaqueLine(c,x,y,u,v,w)),expected);
 }
});
