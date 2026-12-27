import {isNeffBeanie} from '../src/neff-beanie-items.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ITEMS,fitsSlot,equippedShield} from '../src/items.mjs';
import {pieces} from '../src/atelier-sets.mjs';
import {hasHandGearIcon} from '../src/hand-gear-icon-art.mjs';
import {swordIds,swordIcon} from '../src/sword-art.mjs';
import {shieldIds,shieldFacing} from '../src/shield-art.mjs';

test('New stock icons must have a native inventory painter',()=>{
 const legacy=readFileSync(new URL('./legacy-inventory-art.txt',import.meta.url),'utf8').trim().split(/\r?\n/);
 const fallback=Object.keys(ITEMS).filter(id=>ITEMS[id].artPixels?.length===576 ||
  !(isNeffBeanie(id)||id==='anaconda_fang'||id==='babblefish'||id==='grey_alien_head'||id==='white_figure_skates'||pieces[id]||hasHandGearIcon(id)||swordIds.includes(id)));
 assert.deepEqual(fallback.sort(),legacy.sort());
});
test('Blade artwork uses distinct integer pixels within the inventory grid',()=>{
 const seen=new Set();
 for(const id of swordIds){
  const rows=[];
  swordIcon({fillRect(x,y,w,h){
   assert.ok([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&x+w<=48&&y+h<=48,id);
   rows.push([x,y,w,this.fillStyle]);
  }},id);
  assert.ok(rows.length>30,id);
  seen.add(JSON.stringify(rows));
  if(!ITEMS[id].npcOnly)assert.ok(fitsSlot(id,'hand1')&&fitsSlot(id,'hand2'),id);
 }
 assert.equal(seen.size,swordIds.length);
});
test('Shield stats follow either slot and grip depth mirrors in all eight directions',()=>{
 for(const id of shieldIds)for(const slot of ['hand1','hand2']){
  assert.ok(fitsSlot(id,slot));
  assert.equal(equippedShield({equipment:{hand1:'sword',hand2:'sword',[slot]:id}}),ITEMS[id]);
 }
 for(let d=0;d<8;d++)for(const guard of [false,true]){
  const a=shieldFacing(d,'L',guard,{x:6,y:3},{x:3,y:2});
  const b=shieldFacing((8-d)%8,'R',guard,{x:-6,y:3},{x:-3,y:2});
  assert.ok(Math.abs(a.center.x+b.center.x)<1e-8&&Math.abs(a.depth-b.depth)<1e-8&&Math.abs(a.lean+b.lean)<1e-8);
 }
});
