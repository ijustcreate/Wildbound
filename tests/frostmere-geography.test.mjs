import test from 'node:test';
import assert from 'node:assert/strict';
import {REGION_SHAPES,wildLandsTrailDistance,wildLandsRiverDistance} from '../src/wild-lands-geography.mjs';
import {nativeWildBiome} from '../src/wild-native-biomes.mjs';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {wildLandsSurface,WILD_LANDS_STOPS} from '../src/wild-lands-world.mjs';
import {northDesertBiome} from '../src/wildbound-north-desert.mjs';
import {FROSTMERE_FROZEN_LAKE,FROSTMERE_FROZEN_LAKE_BOUNDS,frostmereFrozenLakeDepthAt} from '../src/frostmere-lake-layout.mjs';
import {buildTrainRoute,nearestTrainTrack} from '../src/train-track.mjs';
import {WARDROBE_WILDS_SITE} from '../src/wardrobe-wilds-site.mjs';
import {wildMapTerrainColor} from '../src/wild-lands-art.mjs';

const d=wildLandsDesign();d.wildStops=WILD_LANDS_STOPS;
test('connected dry Frostmere snowfield nearly triples and reaches close to north desert rim',()=>{
 // Original dry native snow baseline surveyed at 64-unit cell centers:
 // 1,046 connected samples (4,284,416 world units squared).
 // Fast regression survey independently uses 128-unit cell centers.
 const oldArea=1046*64*64,step=128,x0=4112,y0=16,nx=66,ny=55;
 const cells=new Uint8Array(nx*ny);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=x0+i*step,y=y0+j*step;
  if(nativeWildBiome(d,x,y)==='ice'&&wildLandsSurface(d,x,y)==='grass')cells[j*nx+i]=1;
 }
 let largest=0,northernmost=Infinity;
 for(let at=0;at<cells.length;at++)if(cells[at]){
  const q=[at];let minY=y0+Math.floor(at/nx)*step;cells[at]=0;
  for(let qi=0;qi<q.length;qi++){
   const k=q[qi],j=Math.floor(k/nx),i=k%nx;minY=Math.min(minY,y0+j*step);
   for(const next of [i>0?k-1:-1,i<nx-1?k+1:-1,j>0?k-nx:-1,j<ny-1?k+nx:-1])if(next>=0&&cells[next]){cells[next]=0;q.push(next);}
  }
  if(q.length>largest){largest=q.length;northernmost=minY;}
 }
 const ratio=largest*step*step/oldArea;assert.ok(ratio>=2.6&&ratio<=2.9,`native snow area ratio ${ratio}`);
 assert.ok(northernmost<=1250&&northernmost>=900,`north snow tip y=${northernmost}`);
 assert.equal(northDesertBiome(9070,-1700),'desert');
 assert.equal(nativeWildBiome(d,9000,-1700),'desert');
 assert.equal(nativeWildBiome(d,8800,1088),'ice');
 assert.equal(nativeWildBiome(d,8560,1040),'forest');
 // Unchanged authored ice south edge and established site positions.
 assert.deepEqual(REGION_SHAPES.ice.slice(-9),[[.60,.43],[.605,.49],[.655,.51],[.65,.64],[.60,.69],[.57,.665],[.49,.685],[.445,.635],[.45,.54],[.43,.50]].slice(-9));
 for(const point of [WILD_LANDS_STOPS.find(s=>s.id==='ice'),WARDROBE_WILDS_SITE]){
  assert.equal(nativeWildBiome(d,point.x,point.y),'ice');assert.equal(wildLandsSurface(d,point.x,point.y),'grass');
 }
});
test('big authored organic frozen lake has solid dry source and generous rail/road buffers',()=>{
 const b=FROSTMERE_FROZEN_LAKE_BOUNDS,lake=FROSTMERE_FROZEN_LAKE;
 assert.ok(b.right-b.left>=1250&&b.bottom-b.top>=1000);
 assert.ok(frostmereFrozenLakeDepthAt(lake.x,lake.y)>300);
 assert.ok(frostmereFrozenLakeDepthAt(8240,2576)>0&&frostmereFrozenLakeDepthAt(8240,2576)<64);
 assert.ok(frostmereFrozenLakeDepthAt(8130,2570)<0);
 const routes=d.routes.map(r=>buildTrainRoute(d,r.id));
 let area=0,deep=0,minRail=Infinity;
 for(let y=Math.floor(b.top/32)*32+16;y<=b.bottom;y+=32)for(let x=Math.floor(b.left/32)*32+16;x<=b.right;x+=32){
  const depth=frostmereFrozenLakeDepthAt(x,y);if(depth<0)continue;
  area+=1024;if(depth>64)deep+=1024;
  assert.equal(nativeWildBiome(d,x,y),'ice');assert.equal(wildLandsSurface(d,x,y),'grass');
  minRail=Math.min(minRail,...routes.map(r=>nearestTrainTrack(r,x,y).distance));
  assert.ok(wildLandsTrailDistance(x,y)>120);assert.ok(wildLandsRiverDistance(x,y)>200);
 }
 assert.ok(area>900000&&area<1050000);assert.ok(deep/area>.65&&deep/area<.85);
 assert.ok(minRail>=700,`rail clearance ${minRail}`);
});
test('native map inks distinguish organic frozen lake from snow and preserve desert',()=>{
 assert.equal(wildMapTerrainColor(d,8790,2570),'#83aebb');
 assert.equal(wildMapTerrainColor(d,8240,2576),'#a7c9d2');
 assert.notEqual(wildMapTerrainColor(d,8130,2570),'#83aebb');
 assert.notEqual(wildMapTerrainColor(d,9070,-1700),'#83aebb');
});

