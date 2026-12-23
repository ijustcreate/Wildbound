import test from 'node:test';
import assert from 'node:assert/strict';
import {WILDS_OVERLOOK,VILLA_OVERLOOK,inOverlookGround,inOverlookNorthApron,overlookSnowCoverage} from '../src/overlook-maze-layout.mjs';
import {wildLandsGround,wildLandsSurface} from '../src/wild-lands-world.mjs';
import {nativeWildBiome,nativeWildTile,nativeWildIceDepthAt,nativeIceAt} from '../src/wild-native-biomes.mjs';

test('Overlook north apron is dry native snow, not frozen lake or green house terrain',()=>{
 const design={wildLands:true},t={design},m=WILDS_OVERLOOK;
 for(let y=m.y-65;y<m.y+32;y+=16)for(let x=m.x-60;x<m.x+m.w+54;x+=32){
  assert.ok(inOverlookNorthApron(m,x,y));assert.ok(inOverlookGround(m,x,y));
  assert.equal(wildLandsGround(design,x,y),'ice');assert.equal(nativeWildBiome(design,x,y),'ice');
  assert.equal(nativeWildTile(t,x,y),'snow');assert.equal(wildLandsSurface(design,x,y),'grass');
  assert.equal(nativeWildIceDepthAt(t,x,y),null);assert.equal(nativeIceAt(t,x,y),false);
  assert.equal(overlookSnowCoverage(m,x,y),1);
 }
});
test('north apron bounds preserve maze interior, south grass, and Classic Villa snow distribution',()=>{
 const m=WILDS_OVERLOOK,d={wildLands:true};assert.equal(wildLandsGround(d,m.x+100,m.y+700),'house');assert.equal(wildLandsGround(d,m.x+100,m.y+m.h-60),'house');
 assert.equal(inOverlookNorthApron(m,m.x+100,m.y-74),false);assert.equal(inOverlookNorthApron(m,m.x+100,m.y+32),false);
 assert.ok(overlookSnowCoverage(VILLA_OVERLOOK,VILLA_OVERLOOK.x+100,VILLA_OVERLOOK.y-65)<.45);
});
