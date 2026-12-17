import test from 'node:test';
import assert from 'node:assert/strict';
import {drawHeldExcalibur,drawnSword,swordPalette} from '../src/excalibur-art.mjs';

test('held Excalibur rotates the lifted silhouette about the leather grip',()=>{
 for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
  const pixels=new Map();
  const c={fillRect(x,y,w,h){
   assert.equal(w,1);assert.equal(h,1);
   pixels.set([6+x*dy-y*dx,4+x*dx+y*dy].join(),this.fillStyle);
  }};
  drawHeldExcalibur(c,{x:0,y:0},{x:dx*14,y:dy*14});
  for(const [y,row] of drawnSword.entries())for(const [x,key] of [...row].entries()){
   assert.equal(pixels.has([x,y].join()),key!=='.');
  }
  assert.equal(pixels.get('6,21'),swordPalette.i);
  assert.equal(pixels.get('6,4'),swordPalette.c);
  assert.equal(pixels.get('6,8'),swordPalette.w);
 }
});
