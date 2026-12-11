import test from 'node:test';import assert from 'node:assert/strict';import {paintLayers} from '../src/render-order.mjs';import {ITEMS} from '../src/items.mjs';import {paintItem} from '../src/item-art.mjs';
test('Item-specific layer paint overrides stay outside the shared bone art',()=>{const model={boneSprites:{}},calls=[],ctx={fillRect:(...r)=>calls.push([ctx.fillStyle,...r])},sprite={width:1,height:1,x:2,y:3,palette:['transparent','#fe00fe'],pixels:[1]},queue=[{id:'Held item R',bone:'handR',fn:()=>calls.push('native'),depth:0}];paintLayers(queue,model,0,ctx,{handR:{x:10,y:20}},false,{'Held item R':sprite});assert.deepEqual(calls,[['#fe00fe',12,23,1,1]]);assert.deepEqual(model.boneSprites,{});calls.length=0;paintLayers(queue,model,0,ctx,{handR:{x:10,y:20}});assert.deepEqual(calls,['native']);});
test('Custom inventory icon pixels remain exact without procedural recoloring',()=>{const old=ITEMS.sword.artPixels;try{ITEMS.sword.artPixels=Array(576).fill(null);ITEMS.sword.artPixels[25]='#ff00ff';const calls=[],ctx={fillRect:(...r)=>calls.push([ctx.fillStyle,...r])};paintItem(ctx,'sword');assert.deepEqual(calls,[['#ff00ff',1,1,1,1]]);}finally{if(old===undefined)delete ITEMS.sword.artPixels;else ITEMS.sword.artPixels=old;}});

test('Supply-only gear keeps an icon shaped like the item',()=>{
 for(const [id,x,y] of [
  ['arena_clerk_tie',6,5], ['brinebell_shears',4,4],
  ['greyhaven_rowan_staff',10,2], ['energy_blade_red',12,3],
 ]){
  const pixels=new Set();
  paintItem({fillRect(left,top,w,h){
   for(let row=top;row<top+h;row++)for(let col=left;col<left+w;col++)pixels.add(row*24+col);
  }},id);
  assert.ok(pixels.has(y*24+x),id+' should draw its identifying silhouette');
 }
});
