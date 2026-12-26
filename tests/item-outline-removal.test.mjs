import {test} from 'node:test';
import assert from 'node:assert/strict';
test('legacy generated item-outline preference is retired without other storage changes',async()=>{
 const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const data=new Map([['wildbound.graphics.outline','2'],['wildbound-sound','off'],['wildbound-world','untouched']]);
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}});
 try{
   const {outlineWidth,setOutlineWidth,outlineIcon}=await import('../src/item-outline.mjs?legacy-outline-test');
   assert.equal(outlineWidth(),0);
   assert.equal(data.has('wildbound.graphics.outline'),false);
   assert.equal(data.get('wildbound-sound'),'off');assert.equal(data.get('wildbound-world'),'untouched');
   for(const n of [0,1,1.5,2,4,'2',undefined]){data.set('wildbound.graphics.outline',String(n));assert.equal(setOutlineWidth(n),0);assert.equal(outlineWidth(),0);assert.equal(data.has('wildbound.graphics.outline'),false);}
   const original={width:48,height:48,getContext(){throw Error('Original authored pixels must not be read or repainted by a retired outline pass.');}};
   assert.strictEqual(outlineIcon(original),original);
 }finally{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage;}
});
test('blocked or unavailable localStorage never re-enables an outline',async()=>{
 const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}});
 try{const {outlineWidth,setOutlineWidth,outlineIcon}=await import('../src/item-outline.mjs?blocked-storage-test');
  assert.equal(outlineWidth(),0);assert.equal(setOutlineWidth(2),0);assert.equal(outlineWidth(),0);assert.strictEqual(outlineIcon(null),null);
 }finally{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage;}
});
