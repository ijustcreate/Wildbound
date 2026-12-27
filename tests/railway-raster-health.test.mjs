import test from 'node:test';
import assert from 'node:assert/strict';
import {railwayRaster,railwayRasterReady,railwayFloorDetailAlpha,driverControlLines} from '../src/railway-raster-health.mjs';

test('retained CPU railway canvases are replaced after a 2D backing store loss',t=>{
 const prev=globalThis.document;let created=0,attributes;
 t.after(()=>prev===undefined?delete globalThis.document:globalThis.document=prev);
 class Canvas extends EventTarget{
  width=1;height=1;lost=false;
  getContext(type,options){attributes=options;return {isContextLost:()=>this.lost};}
 }
 globalThis.document={createElement(){created++;return new Canvas();}};
 const first=railwayRaster(256,128,'train');
 assert.ok(attributes.willReadFrequently);
 assert.ok(railwayRasterReady(first.canvas));
 const reuse=railwayRaster(256,128,'train',first.canvas);
 assert.equal(reuse.canvas,first.canvas);assert.equal(created,1);
 first.canvas.dispatchEvent(new Event('contextlost'));
 first.canvas.dispatchEvent(new Event('contextrestored'));
 assert.equal(railwayRasterReady(first.canvas),false);
 const fresh=railwayRaster(256,128,'train',first.canvas);
 assert.notEqual(fresh.canvas,first.canvas);assert.ok(railwayRasterReady(fresh.canvas));
 fresh.canvas.lost=true;assert.equal(railwayRasterReady(fresh.canvas),false);
});

test('near terrain detail fade completes even as the moving camera continuously has pending requests',()=>{
 const lod={far:true,transition:false};
 assert.equal(railwayFloorDetailAlpha(lod,false,100),0);
 assert.equal(railwayFloorDetailAlpha(lod,false,250),.5);
 assert.equal(railwayFloorDetailAlpha(lod,false,400),1);
 assert.equal(lod.transition,false);
 assert.equal(railwayFloorDetailAlpha(lod,false,500),1);
 assert.equal(railwayFloorDetailAlpha(lod,true,600),0);
 assert.equal(railwayFloorDetailAlpha(lod,false,700),0);
 assert.equal(railwayFloorDetailAlpha(lod,false,1000),1);
});

test('cab controls split actual middle-dot separators without undefined lines',()=>{
 const prompt='A LEAVE CONTROLS · LEFT STICK / D-PAD ↑↓ THROTTLE · X WHISTLE · RT BRAKE';
 assert.deepEqual(driverControlLines(prompt),['A LEAVE CONTROLS','LEFT STICK / D-PAD ↑↓ THROTTLE','X WHISTLE · RT BRAKE']);
 assert.deepEqual(driverControlLines('single notice'),['single notice']);
 assert.deepEqual(driverControlLines(''),[]);
});

test('repainted actor and train compositing can remain accelerated and still invalidate on restore',t=>{
 const prev=globalThis.document;let options,created=0;
 t.after(()=>prev===undefined?delete globalThis.document:globalThis.document=prev);
 class Canvas extends EventTarget{width=1;height=1;getContext(_kind,opts){options=opts;return {isContextLost:()=>false};}}
 globalThis.document={createElement(){created++;return new Canvas();}};
 const first=railwayRaster(192,192,'rider',undefined,{cpu:false});assert.equal(options,undefined);
 first.canvas.dispatchEvent(new Event('contextrestored'));assert.equal(railwayRasterReady(first.canvas),false);
 const second=railwayRaster(192,192,'rider',first.canvas,{cpu:false});assert.notEqual(second.canvas,first.canvas);assert.equal(created,2);assert.equal(options,undefined);assert.equal(railwayRasterReady(second.canvas),true);
});
