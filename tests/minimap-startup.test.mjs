import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/core.mjs';
import {drawWildLandsMap} from '../src/wild-lands-art.mjs';
import {wildLandsDesign} from '../src/wild-lands.mjs';

test('the native startup raster is cached while the worker is pending, then yields to its detailed bitmap',()=>{
 const oldWorker=globalThis.Worker,oldDocument=globalThis.document;
 let generated=0,previewPixels;
 globalThis.Worker=class {};
 globalThis.document={createElement(){
  generated++;
  return {getContext:()=>({
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   putImageData:frame=>{previewPixels=frame.data;},
  })};
 }};
 try{
  const design=wildLandsDesign(),rendered=[];
  const ctx={drawImage:(bitmap,...coords)=>rendered.push({bitmap,coords})};
  const image={width:320,height:308};
  let delivered=null,requests=0;
  const stream={design,request(kind,key,args){
   assert.equal(kind,'map');assert.equal(key,'map');assert.equal(args.size,image.width);
   requests++;return delivered;
  }};
  const t={design,terrainStream:stream};
  drawWildLandsMap(ctx,t,0,0,100,96);
  drawWildLandsMap(ctx,t,0,0,100,96);
  const colors=new Set();
  for(let i=0;i<previewPixels.length;i+=4)colors.add(previewPixels.slice(i,i+3).join(','));
  assert.ok(colors.size>30,'the startup image contains real terrain colors and features');
  assert.equal(generated,1);
  assert.equal(rendered[0].bitmap.width,128);
  assert.equal(rendered[0].bitmap,rendered[1].bitmap);
  delivered=image;
  drawWildLandsMap(ctx,t,0,0,100,96);
  assert.equal(requests,3);
  assert.equal(rendered[2].bitmap,image);
  assert.deepEqual(rendered[0].coords,rendered[2].coords);
 }finally{
  if(oldWorker===undefined)delete globalThis.Worker;else globalThis.Worker=oldWorker;
  if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
 }
});
