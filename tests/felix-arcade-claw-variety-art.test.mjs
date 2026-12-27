import test from 'node:test';import assert from 'node:assert/strict';
import {drawClawEssenceGlow,clawPrizeArtSpec} from '../src/felix-arcade-claw-art.mjs';
test('only actual essence prizes light up with two bounded particles and two translucent pools',()=>{
 for(const type of ['magic_essence','dark_essence','legendary_essence','fruit','arrow','potion','empty_jar']){
  const calls=[],c={globalAlpha:1,beginPath(){},ellipse(...a){calls.push(['pool',...a])},fill(){calls.push(['fill',this.globalAlpha])},fillRect(...a){calls.push(['particle',...a,this.globalAlpha])}};
  const expected=type.endsWith('_essence'),ok=drawClawEssenceGlow(c,{type,id:'prize-12'},100,100,24,2);assert.equal(ok,expected);assert.equal(c.globalAlpha,1);
  if(!expected){assert.equal(calls.length,0);continue;}assert.equal(calls.filter(a=>a[0]==='pool').length,2);const dots=calls.filter(a=>a[0]==='particle');assert.equal(dots.length,2);assert(dots.every(a=>a[1]>=90&&a[1]<=110&&a[2]>=88&&a[2]<=108&&a[3]===1&&a[4]===1&&a[5]<.65));
 }
});
test('corked jars use a rounder less-flattened pose while original potion remains lying down',()=>{
 const jar=clawPrizeArtSpec({type:'caught_frog',id:'prize-12'}),potion=clawPrizeArtSpec({type:'potion',id:'prize-12'});
 assert(jar.flatten>potion.flatten&&Math.abs(jar.tilt)<Math.abs(potion.tilt));assert.equal(potion.flatten,.64);
});
