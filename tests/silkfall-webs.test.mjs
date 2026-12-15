import test from 'node:test';
import assert from 'node:assert/strict';
import {weave,nestSilk,deckPoint,rail} from '../src/silkfall-webs.mjs';

function silkPixels(draw){
 const pixels=new Map();
 const pen={globalAlpha:1,save(){},restore(){},fillRect(x,y,w,h){
  assert.ok([x,y,w,h].every(Number.isInteger));
  pixels.set(x+','+y,this.fillStyle);
 }};
 draw(pen);
 return pixels;
}
test('Silk spokes meet their anchors and torn cross threads stay deterministic',()=>{
 const hub={x:31,y:16},anchors=[{x:0,y:1},{x:72,y:2},{x:65,y:44},{x:2,y:42}];
 const draw=c=>weave(c,hub,anchors,17);
 const pixels=silkPixels(draw);
 for(const p of [hub,...anchors])assert.ok(pixels.has(p.x+','+p.y));
 assert.deepEqual(pixels,silkPixels(draw));
 assert.notDeepEqual(silkPixels(c=>nestSilk(c,0,0,1)),silkPixels(c=>nestSilk(c,0,0,2)));
});
test('Rope rail ends meet both posts in world space on a sloping bridge',()=>{
 const deck={x:7820,y:4650,angle:2.41};
 for(const side of [-1,1]){
  const a=deckPoint(deck,6,side*26),b=deckPoint(deck,83,side*26);
  const pixels=silkPixels(c=>rail(c,a,b,true));
  for(const p of [a,b])assert.ok(pixels.has(p.x+','+(p.y-15)));
 }
});
