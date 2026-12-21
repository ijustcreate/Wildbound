import test from 'node:test';
import assert from 'node:assert/strict';
import {drawRailwayFloorFallback} from '../src/railway-floor-fallback.mjs';

test('moving cameras share exact fallback samples without painting the unseen tile',t=>{
 const original=globalThis.document;
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 const samples=new Set(),design={},ctx={drawImage(){}};
 let calls=0;
 function paint(bounds,room='surface'){
  drawRailwayFloorFallback(ctx,design,512,-512,512,32,(x,y)=>{
   calls++;
   samples.add([room,x,y].join('/'));
   return '#246';
  },room,bounds);
 }
 const first={left:512,right:550,top:-512,bottom:-471};
 paint(first);
 assert.ok(calls>0&&calls<32);
 assert.ok(samples.has('surface/528/-496'));
 const before=calls;
 paint(first);
 assert.equal(calls,before);
 paint({left:988,right:1024,top:-45,bottom:0});
 assert.ok(samples.has('surface/1008/-16'));
 paint(first,'cave');
 assert.ok(samples.has('cave/528/-496'));
 paint();
 assert.equal(calls,256+before);
 assert.equal(samples.size,calls);
});
