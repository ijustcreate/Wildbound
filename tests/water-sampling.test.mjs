import assert from 'node:assert/strict';
import test from 'node:test';
import {waterRunsAt,nativeWaterRuns,nativeWaterBlock} from '../src/wild-lands-art.mjs';
import {nativeWildBiome} from '../src/wild-native-biomes.mjs';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {pixelPolygon} from '../src/pixel-shapes.mjs';
import {BRINEBELL_DOCKS,brinebellSurface} from '../src/brinebell-layout.mjs';

test('dry tiles never request outside the tile and wet margins sample each coordinate once',()=>{
 for(const kind of ['grass','water','shallow']){
  const seen=new Set();
  const {shore,wet,shallow}=waterRunsAt(-32,-32,(x,y)=>{
   const k=x+','+y;
   assert.ok(!seen.has(k));seen.add(k);return kind;
  });
  assert.equal(seen.size,kind==='grass'?256:320);
  assert.equal(wet.length,kind==='grass'?0:16);
  assert.equal(shallow.length,kind==='shallow'?16:0);
  assert.equal(shore.length,0);
 }
});
test('block shares raw samples without changing shoreline runs or normals at tile seams',()=>{
 const d=wildLandsDesign();
 for(const [left,top] of [[13312,2048],[3072,-2560]]){
  const batch=nativeWaterBlock(d,left,top);
  assert.equal(batch.length,256);
  for(let i=0;i<256;i++)assert.deepEqual(batch[i],nativeWaterRuns(d,left+i%16*32,top+(i>>4)*32));
 }
});
test('biome pages distinguish negative coordinates and never override indoor queries',()=>{
 const d=wildLandsDesign();
 for(const x of [-4080,-16,16,1040,13200,24560]){
  for(const y of [-12272,-16,16,848,7184,12272]){
   const expected=nativeWildBiome(d,x,y);
   d.activeRoom='shadow';assert.equal(nativeWildBiome(d,x,y),'shadow');
   d.activeRoom=null;assert.equal(nativeWildBiome(d,x,y),expected);
  }
 }
});
test('the expanded pier bounds keep the rounded caps and exact 23-unit cutoff',()=>{
 for(const d of BRINEBELL_DOCKS.slice(1)){
  const dx=Math.sign(d.pierX-d.x),dy=Math.sign(d.pierY-d.y);
  for(const [x,y,s] of [[d.x,d.y,-1],[d.pierX,d.pierY,1]]){
   assert.equal(brinebellSurface(x+22*s*dx,y+22*s*dy),'grass');
   assert.equal(brinebellSurface(x+23*s*dx,y+23*s*dy),null);
  }
 }
});
test('polygon spans preserve concave gaps, winding and inclusive endpoints',()=>{
 const shape=[[0,0],[7,0],[7,2],[5,2],[5,1],[2,1],[2,2],[0,2]].map(([x,y])=>({x,y}));
 for(const points of [shape,[...shape].reverse()]){
  const spans=[];
  pixelPolygon({fillRect(...a){spans.push(a);}},points,'white');
  assert.deepEqual(spans,[[0,0,8,1],[0,1,3,1],[5,1,3,1]]);
 }
});
