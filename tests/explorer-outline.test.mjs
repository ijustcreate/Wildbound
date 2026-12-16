import test from 'node:test';
import assert from 'node:assert/strict';
import {outlineWidth,setOutlineWidth,outlineIcon} from '../src/explorer-outline.mjs';

test('V2 defaults to two pixels and accepts only Display options',()=>{
 assert.equal(outlineWidth(),2);
 for(const width of [0,1,1.5,2])assert.equal(setOutlineWidth(width),width);
 for(const invalid of [-1,NaN,3])assert.equal(setOutlineWidth(invalid),2);
});
test('item strokes preserve hue, silhouette and opaque interior',()=>{
 const render=w=>{
  setOutlineWidth(w);
  const data=new Uint8ClampedArray(9*9*4);
  for(let y=1;y<8;y++)for(let x=1;x<8;x++)data.set([100,150,200,255],4*(y*9+x));
  const canvas={width:9,height:9,getContext:()=>({canvas,getImageData:()=>({data}),putImageData(){}})};
  assert.equal(outlineIcon(canvas),canvas);
  return x=>Array.from(data.slice(4*(36+x),4*(37+x)));
 };
 const off=render(0),one=render(1),half=render(1.5),two=render(2);
 assert.deepEqual(one(1),[52,78,104,255]);
 assert.deepEqual(off(1),one(2));
 assert.ok(one(2)[0]>half(2)[0]&&half(2)[0]>two(2)[0]);
 assert.deepEqual(off(4),two(4));assert.equal(two(0)[3],0);
});