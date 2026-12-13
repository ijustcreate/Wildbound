import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS} from '../src/items.mjs';
import {REEDWATCH_GEAR,REEDWATCH_OUTFITS} from '../src/reedwatch-gear.mjs';
import {outfits,pieces} from '../src/atelier-sets.mjs';
import {atelierIcon,atelierHead,atelierThigh,atelierLimb} from '../src/atelier-art.mjs';
import {rollProgressionGear} from '../src/loot-progression.mjs';

function capture(paint){
 const pixels=new Map();
 const pen={fillRect(x,y,w,h){
   assert.equal(w,1);assert.equal(h,1);
   assert.match(this.fillStyle,/^#[0-9a-f]{6}$/i);
   pixels.set(x+','+y,this.fillStyle);
 }};
 assert.ok(paint(pen));
 return pixels;
}
test('Three fitted outfits have distinct complete inventory artwork',()=>{
 const artwork=new Set();
 for(const [id,{slot,index}] of Object.entries(pieces)){
  assert.equal(ITEMS[id].slot,slot);
  assert.equal(outfits[index][slot],id);
  const pixels=capture(c=>atelierIcon(c,id,32));
  assert.ok(pixels.size>150,id);
  assert.ok(new Set(pixels.values()).size>=6,id);
  artwork.add(JSON.stringify([...pixels]));
 }
 assert.equal(artwork.size,15);
});
test('Headwear leaves front eyes clear and covers the rear of the skull',()=>{
 for(const {head} of outfits){
  const views=Array.from({length:8},(_,d)=>capture(c=>atelierHead(c,head,{x:0,y:0},d)));
  for(const x of [-2,2]){
   assert.ok(!views[0].has(x+',0'),head);
   assert.ok(views[4].has(x+',0'),head);
  }
  assert.equal(new Set(views.map(v=>JSON.stringify([...v]))).size,8,head);
 }
});
test('Reedwatch gifts and ice loot can supply the five slots in each outfit',()=>{
 for(const [i,npc] of ['klothow','lakesis'].entries()){
  assert.deepEqual(REEDWATCH_OUTFITS[npc],outfits[i]);
  for(const id of Object.values(outfits[i]))assert.ok(REEDWATCH_GEAR[id]?.supplyOnly);
 }
 for(const [slot,id] of Object.entries(outfits[2])){
  const exclude=Object.keys(ITEMS).filter(k=>k!==id);
  assert.equal(rollProgressionGear(()=>.5,{biome:'ice',minRarity:'unique',slot,exclude}),id);
 }
});

test('Worn gloves have one compact, unbroken palm in every facing',()=>{
 for(const {gloves} of outfits)for(let d=0;d<8;d++)for(const side of ['L','R']){
  const hand=capture(c=>atelierLimb(c,gloves,{x:0,y:0},d,side));
  assert.ok(hand.has('0,0'));
  const rows=new Map();
  for(const key of hand.keys()){
   const [x,y]=key.split(',').map(Number);
   assert.ok(Math.abs(x)<=2&&y>=-4&&y<=2);
   if(!rows.has(y))rows.set(y,[]);
   rows.get(y).push(x);
  }
  for(const xs of rows.values())assert.equal(xs.length,Math.max(...xs)-Math.min(...xs)+1);
 }
});
test('Glove icons show four separated fingers, a projecting thumb and a narrow wrist',()=>{
 for(const {gloves} of outfits){
  const art=capture(c=>atelierIcon(c,gloves,32));
  const row=y=>Array.from({length:32},(_,x)=>art.get(x+','+y));
  const fingers=row(9).map(v=>v&&v!=='#19152a'?'x':' ').join('').match(/x+/g);
  assert.equal(fingers.length,4,gloves);
  assert.ok(row(14)[3]&&!row(9)[3]&&!row(22)[3],gloves);
  assert.ok(row(22).filter(Boolean).length<row(14).filter(Boolean).length,gloves);
 }
});
test('Each thigh panel follows its own knee through a bent pose',()=>{
 const hip={x:0,y:0};
 for(const {pants} of outfits)for(const side of ['L','R']){
  for(const x of [-9,9]){
   const panel=capture(c=>atelierThigh(c,pants,hip,{x,y:4},7,side));
   const coords=[...panel.keys()].map(pt=>pt.split(',').map(Number));
   assert.ok(coords.some(([u,v])=>Math.hypot(u-x,v-4)<4),pants);
   assert.ok(!coords.some(([u,v])=>Math.hypot(u+x,v-4)<4),pants);
  }
 }
});
