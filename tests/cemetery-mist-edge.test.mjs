import test from 'node:test';
import assert from 'node:assert/strict';
import {cemeteryMistWeight} from '../src/cemetery-night.mjs';
import {wildLandsGround} from '../src/wild-lands-world.mjs';

test('WL-84 mist fades across the east fence while the meadow stays outside the cemetery',()=>{
 const zone=(i,j)=>Number(wildLandsGround({},i*64,j*64)==='graveyard');
 const weights=[83,84,85,86,87,88,89].map(i=>cemeteryMistWeight(zone,i,116));
 assert.equal(zone(86,116),0);
 assert.equal(weights[0],1);
 assert.equal(weights.at(-1),0);
 for(let i=1;i<weights.length;i++)assert.ok(weights[i]<weights[i-1]);
 assert.ok(weights[4]>.1 && weights[4]<.4);
});

test('mist has bounded falloff on either axis without changing solid regions',()=>{
 for(let i=-4;i<=4;i++){
  const a=cemeteryMistWeight(x=>x<0,i,0);
  assert.equal(a,cemeteryMistWeight((x,y)=>y>0,0,-i));
  assert.ok(a>=0&&a<=1);
  if(i>=2)assert.equal(a,0);
  if(i<=-3)assert.equal(a,1);
 }
});
