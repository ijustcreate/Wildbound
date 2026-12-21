import test from 'node:test';
import assert from 'node:assert/strict';
import {outlineWidth,setOutlineWidth,outlineIcon} from '../src/explorer-outline.mjs';

test('mesh bounds contain all transformed pixels and leave editor hooks in charge',async()=>{
 const {layerBounds}=await import('../src/explorer-outline.mjs');
 let calls=0;
 const c={canvas:{width:432},filter:'none',getTransform:()=>({a:1,b:-2,c:-2,d:1,e:120,f:85})};
 for(const key of 'translate scale rotate setTransform transform resetTransform restore stroke fill strokeRect fillText strokeText putImageData drawImage fillRect'.split(' '))c[key]=()=>{};
 c.fillRect=()=>calls++;
 const b=layerBounds(c);b.reset();
 const grid=c.__pixelGrid();
 for(const [x,y] of [[-1,0],[4,-6],[2,4]])grid.pixel(x,y);
 grid.finish();
 assert.equal(calls,3);
 assert.deepEqual([b.x,b.y,b.r,b.b],[108,68,139,94]);
 c.fillRect=()=>{};
 assert.equal(c.__pixelGrid(),null);
});

test('item icon outlines default to two pixels and accept only Display options',()=>{
 assert.equal(outlineWidth(),2);
 for(const width of [0,1,1.5,2])assert.equal(setOutlineWidth(width),width);
 for(const invalid of [-1,NaN,3])assert.equal(setOutlineWidth(invalid),2);
});

test('costume rows project once and cover every mirrored or rotated rectangle',async()=>{
 const {layerBounds}=await import('../src/explorer-outline.mjs');
 const marks=[],m={a:-1.6,b:1.2,c:.7,d:1.3,e:200,f:90};
 let reads=0,restores=0;
 const c={canvas:{width:432},filter:'none',getTransform(){reads++;return m;}};
 for(const key of 'translate scale rotate setTransform transform resetTransform stroke fill strokeRect fillText strokeText putImageData drawImage'.split(' '))c[key]=()=>{};
 c.restore=()=>restores++;c.fillRect=(...args)=>marks.push(args);
 const bounds=layerBounds(c);bounds.reset();
 const grid=c.__costumeGrid();
 const rows=[[3,-5,8,1],[-4,2,3,2],[5,8,-8,-4]];
 for(const row of rows)grid.fillRect(...row);
 grid.restore();
 assert.deepEqual(marks,rows);
 assert.equal(restores,1);assert.equal(reads,1);
 for(const [x,y,w,h] of rows)for(const i of [x,x+w])for(const j of [y,y+h]){
   const u=m.a*i+m.c*j+m.e,v=m.b*i+m.d*j+m.f;
   assert.ok(bounds.x<=u&&bounds.y<=v&&bounds.r>=u&&bounds.b>=v);
 }
 c.fillRect=()=>{};
 assert.equal(c.__costumeGrid(),null);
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
test('sparse layer bounds cover transformed sprites, filters, paths and negative scales',async()=>{
 const {layerBounds}=await import('../src/explorer-outline.mjs');
 const noop=()=>{};
 let m={a:0,b:2,c:-3,d:0,e:60,f:10};
 const c={canvas:{width:288,height:288},filter:'none',getTransform:()=>m};
 for(const key of 'translate scale rotate setTransform transform resetTransform restore stroke fill strokeRect fillText strokeText putImageData drawImage fillRect'.split(' '))c[key]=noop;
 const bounds=layerBounds(c),values=()=>[bounds.x,bounds.y,bounds.r,bounds.b];
 bounds.reset();
 c.fillRect(2,3,4,5);
 assert.deepEqual(values(),[34,12,53,24]);
 bounds.reset();m={a:-1,b:0,c:0,d:1,e:80,f:2};c.restore();
 c.drawImage({},0,0,100,100,2,4,20,30);
 assert.deepEqual(values(),[56,4,80,38]);
 c.filter='blur(4px)';c.fillRect(1,1,1,1);
 assert.deepEqual(values(),[0,0,288,288]);
 bounds.reset();c.fill();
 assert.deepEqual(values(),[0,0,288,288]);
});
