import test from 'node:test';
import assert from 'node:assert/strict';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {WILD_LANDS_STOPS,wildLandsGround,wildLandsSurface,wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {nativeSwampFloor,nativeWildBiome,nativeWildProps,nativeWildWorld,nativeWildBlocked,nativeWildTile} from '../src/wild-native-biomes.mjs';
import {swampSurface} from '../src/swamp-terrain.mjs';
import {nativeWaterRuns} from '../src/wild-lands-art.mjs';
import {wildOceanAt} from '../src/wild-water-art.mjs';
import {jungleApproachDistance,wildLandsPathAt} from '../src/wild-lands-geography.mjs';
import {meadowAllowed} from '../src/pixel-meadow.mjs';
import {buildTrainRoute,nearestTrainTrack} from '../src/train-track.mjs';
import {platformSamples,railwayStations} from '../src/railway-station.mjs';
import {stationVegetationBlocked} from '../src/wild-station-grounds.mjs';
import {CASTLE_OUTER_BANK,castleOuterBankPoint,castleSurface} from '../src/wild-castle-site.mjs';
import {HOGWARTS_APPROACH,HOGWARTS_ESTATE,WILD_NORTH_TOP,hogwartsExteriorBlocked,hogwartsExteriorClearsScenery,wildLandsTop} from '../src/wild-north-geography.mjs';

function stationWorld(){
 const design=wildLandsDesign(),route=buildTrainRoute(design);
 design.wildStops=WILD_LANDS_STOPS.map(stop=>{
  const {x,y,a}=nearestTrainTrack(route,stop.x,stop.y);
  return {...stop,x,y,a};
 });
 return {design,route,streamDisabled:true};
}

test('Hollowdeep has a clear approach to amber and a stone footing under the blue cluster',()=>{
 for(const activeTwilightReality of [false,true]){
  const t={...stationWorld(),activeTwilightReality};
  t.design.activeRoom='caverns';
  const {props}=nativeWildWorld(t,7208,4583);
  const find=i=>props.find(p=>p.id.endsWith(':realm:'+i));
  const amber=find(15),blue=find(86);
  assert.equal(amber.kind,'amber_crystal');
  assert.equal(blue.kind,'cave_crystal');
  for(const p of [amber,blue]){
   for(const dx of [-.42,0,.42])for(const dy of [-6,4])
    assert.equal(nativeWildTile(t,p.x+p.size*dx,p.rootY+dy),'cave_floor');
   assert.ok(nativeWildBlocked(t,p.x,p.rootY-5,8));
  }
  for(let y=4480;y<=amber.rootY-30;y+=4){
   assert.equal(nativeWildTile(t,amber.x+14,y),'cave_floor');
   assert.equal(nativeWildBlocked(t,amber.x+14,y,12),false,'blocked at '+y);
  }
 }
});

test('the Bayou bank pond remains shallow and curves above the dry river bank',()=>{
 const design=wildLandsDesign();
 const covered=(x,y)=>nativeWaterRuns(design,Math.floor(x/32)*32,Math.floor(y/32)*32)
  .shallow.some(([left,top,width,height])=>x>=left&&x<left+width&&y>=top&&y<top+height);
 const center=[12535,2981],bank=[12535,3060],roundedShoulder=[12710,3026];
 assert.equal(wildLandsGround(design,...center),'swamp');
 assert.equal(wildLandsSurface(design,...center),'shallow');
 assert.equal(wildLandsSurfaceAt(design,...center),'shallow');
 assert.ok(covered(...center));
 for(const point of [bank,roundedShoulder]){
  assert.equal(wildLandsSurfaceAt(design,...point),'grass');
  assert.ok(!covered(...point));
 }
 assert.equal(wildLandsSurface(design,...bank),'grass');
});

test('Bayou ground uses the same dry terrain across both axes of a native region seam',()=>{
 const t={design:wildLandsDesign(),streamDisabled:true};
 const point={x:14400,y:1600};
 const northWest=nativeWildWorld(t,point.x-16,point.y-16,'swamp');
 const southEast=nativeWildWorld(t,point.x+16,point.y+16,'swamp');
 const west=nativeSwampFloor(t,northWest),east=nativeSwampFloor(t,southEast);
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
  const early=west.at(x+50,y+50),late=east.at(x,y);
  assert.equal(early,late);
  assert.ok(['mud','marsh_grass'].includes(late));
 }
 for(const [dx,dy] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
  const a=swampSurface(west.at,point.x+dx-west.x,point.y+dy-west.y);
  const b=swampSurface(east.at,point.x+dx-east.x,point.y+dy-east.y);
  assert.deepEqual(a,b);
  assert.ok(a.height>=1);
 }
});

test('Wilds markup fills the coastal forest, cemetery edge, and exterior snow around the Overlook',()=>{
 const design=wildLandsDesign();
 const markedGround=[
  [2000,3650,'forest'],[4864,8263,'forest'],[9845,8413,'forest'],
  [2188,6828,'graveyard'],[7375,4810,'ice'],[9000,5500,'ice'],
 ];
 for(const [x,y,biome]of markedGround){
  assert.equal(wildLandsSurfaceAt(design,x,y),'grass',`dry ground at ${x}, ${y}`);
  assert.equal(wildLandsGround(design,x,y),biome);
  assert.equal(nativeWildBiome(design,x,y),biome);
 }
 assert.equal(wildLandsGround(design,8200,6200),'house','the southern maze remains the Overlook');
 assert.equal(wildLandsGround(design,1150,4425),'beach','the open West Beach shore remains sandy');
});

test('The east woodland surrounds a sandy freshwater lake and populates beyond the old map width',()=>{
 const design=wildLandsDesign();
 const t={design,route:buildTrainRoute(design),streamDisabled:true};
 const water=[15580,5680];
 assert.equal(wildLandsSurface(design,...water),'water');
 assert.equal(wildLandsSurfaceAt(design,...water),'water');
 assert.equal(wildOceanAt(...water),false);
 assert.equal(wildLandsSurfaceAt(design,17070,3660),'water','the original Tideglass lagoon stays wet');
 for(const [x,y]of [[15100,5620],[15570,5935]]){
  assert.equal(wildLandsGround(design,x,y),'beach');
  assert.equal(wildLandsSurfaceAt(design,x,y),'grass');
 }
 for(const [x,y]of [[14930,5700],[15480,5000],[16130,5680]]){
  assert.equal(wildLandsGround(design,x,y),'forest');
  assert.equal(wildLandsSurfaceAt(design,x,y),'grass');
 }
 const bounds={left:14500,top:4900,right:16350,bottom:6300};
 const trees=nativeWildProps(t,bounds).filter(prop=>prop.x>16000&&prop.kind==='tree'&&prop._biome==='forest');
 assert.ok(trees.length>0,'native forest fills the extended east chunk');
 assert.ok(trees.every(prop=>wildLandsSurfaceAt(design,prop.x,prop.rootY)==='grass'));
 for(const [x,y]of [[15020,4795],[15520,4928],[15960,4800]]){
  assert.equal(wildLandsSurfaceAt(design,x,y),'grass');
  assert.ok(wildLandsPathAt(x,y),'the existing Tideglass approach remains visible through the woods');
 }

 const tile=nativeWaterRuns(design,15552,5664);
 assert.equal(tile.wet.reduce((area,[,,w,h])=>area+w*h,0),32*32);
 assert.ok(!tile.shallow.length);
 const mask=[5280,5312,5344,5376].map(y=>nativeWaterRuns(design,15328,y));
 assert.ok(mask.some(entry=>entry.shallow.length&&entry.shore.length),'the lake has a waterline and shallows in its native pixel mask');
});

test('Hogwarts has dry northern grounds and a deep ocean between the continents',()=>{
 const design=wildLandsDesign(),{x,y}=HOGWARTS_APPROACH;
 const t={design,route:buildTrainRoute(design),streamDisabled:true};
 assert.equal(wildLandsTop(design),WILD_NORTH_TOP);
 assert.equal(wildLandsTop({...design,activeRoom:'caverns'}),0);
 for(const point of [[x,y],[3600,-4300],[15000,-5400],[8500,-4100]]){
  assert.equal(wildLandsSurface(design,...point),'grass');
  assert.equal(wildLandsSurfaceAt(design,...point),'grass');
  assert.equal(wildOceanAt(...point),false);
 }
 for(const point of [[x,-1000],[6200,-1200],[10200,-4600]]){
  assert.equal(wildLandsSurface(design,...point),'water');
  assert.equal(wildLandsSurfaceAt(design,...point),'water');
  assert.equal(wildOceanAt(...point),true);
 }
 assert.ok(wildLandsPathAt(x,y+48));
 assert.equal(hogwartsExteriorBlocked(x,y,10),false);
 assert.equal(hogwartsExteriorBlocked(x,y-35,10),true);
 const grounds=nativeWildProps(t,{left:2400,top:-6300,right:4500,bottom:-4800});
 assert.ok(grounds.some(prop=>prop.kind==='tree'));
 assert.ok(HOGWARTS_ESTATE.right-HOGWARTS_ESTATE.left>2500&&HOGWARTS_ESTATE.bottom-HOGWARTS_ESTATE.top>2400);
 assert.ok(grounds.every(prop=>!hogwartsExteriorClearsScenery(prop.x,prop.rootY??prop.y,prop.kind.includes('tree')?60:22)));
 const shore=Array.from({length:12},(_,i)=>nativeWaterRuns(design,3072,-2592+i*32));
 assert.ok(shore.some(tile=>tile.wet.length&&tile.shallow.length&&tile.shore.length));
});

test('The Jungle Ruins station approach has planted shoulders and keeps the path and platform clear',()=>{
 const t=stationWorld(),g={trainTest:t};
 assert.equal(meadowAllowed(g,2940,2174),true);
 assert.equal(meadowAllowed(g,3122,2174),true);
 assert.equal(meadowAllowed(g,3013,2174),false,'the traveled path is clear of meadow cover');
 const {x,y}=railwayStations(t.design)[0].station.platformLanding;
 assert.equal(meadowAllowed(g,x,y),false,'the railway platform landing remains clear');
 const props=nativeWildProps(t,{left:2830,top:2020,right:3210,bottom:2340}).filter(o=>
  o.x>2830&&o.x<3210&&o.rootY>2020&&o.rootY<2340);
 const trees=props.filter(o=>o.kind==='tree'||o.kind==='palm');
 assert.ok(trees.length>0,'jungle trees return to the station approach');
 assert.ok(trees.every(o=>jungleApproachDistance(o.x,o.rootY)>83));
 assert.ok(props.every(o=>!wildLandsPathAt(o.x,o.rootY)));
});

test('Every Wild Lands station keeps its actual paving clear and grows native scenery around it',()=>{
 const t=stationWorld(),{design}=t,g={trainTest:t};
 for(const [i,world] of railwayStations(design).entries()){
  const station=world.station,stop=design.wildStops[i],samples=platformSamples(world);
  for(const sample of [samples[0],samples[Math.floor(samples.length/2)],samples.at(-1)]){
   const x=(sample.near.x+sample.far.x)/2,y=(sample.near.y+sample.far.y)/2;
   assert.equal(stationVegetationBlocked(design,x,y),true,station.name+' platform');
   assert.equal(meadowAllowed(g,x,y),false,station.name+' platform keeps clear');
  }
  assert.equal(stationVegetationBlocked(design,station.x,station.y),true,station.name+' waiting room');
  const bounds={left:stop.x-510,top:stop.y-510,right:stop.x+510,bottom:stop.y+510};
  const nearby=nativeWildProps(t,bounds).filter(p=>p.nativeSource&&Math.hypot(p.x-stop.x,(p.rootY??p.y)-stop.y)<510);
  assert.ok(nearby.length>0,station.name+' has native scenery inside the old cleared circle');
  assert.ok(nearby.every(p=>!stationVegetationBlocked(design,p.x,p.rootY??p.y)),station.name+' keeps fixed surfaces and fixtures clear');
 }
});

test('Greyhaven’s outer cliff lip agrees with the native water mask around every inlet',()=>{
 const design=wildLandsDesign(),tiles=new Map();
 function wetAt(x,y){
  const tx=Math.floor(x/32)*32,ty=Math.floor(y/32)*32,key=`${tx}:${ty}`;
  if(!tiles.has(key))tiles.set(key,nativeWaterRuns(design,tx,ty));
  return tiles.get(key).wet.some(([left,top,w,h])=>x>=left&&x<left+w&&y>=top&&y<top+h);
 }
 for(let i=0;i<CASTLE_OUTER_BANK.length;i++){
  const dry=castleOuterBankPoint(i,.5,7),wet=castleOuterBankPoint(i,.5,-7);
  assert.equal(castleSurface(dry.x,dry.y),null,`land above edge ${i}`);
  assert.equal(castleSurface(wet.x,wet.y),'water',`water below edge ${i}`);
  assert.equal(wildLandsSurfaceAt(design,dry.x,dry.y),'grass',`dry terrain above edge ${i}`);
  assert.equal(wetAt(dry.x,dry.y),false,`dry mask above edge ${i}`);
  assert.equal(wetAt(wet.x,wet.y),true,`wet mask below edge ${i}`);
 }
});


test('worker-prepared scenery matches local draw order and collision after a partial region activation',()=>{
 const worker=stationWorld(),local=stationWorld(),client=stationWorld();
 worker.prepareWorkerRegions=true;
 const broad={left:2400,top:-6300,right:4500,bottom:-4800};
 nativeWildProps(worker,broad);
 client.wildNativeWorlds=new Map();
 const regionActivation=new Map();
 for(const [key,source] of worker.wildNativeWorlds){
  if(!source.prepared)continue;
  const {cx,cy,biome,world,accepted,prepared}=source;
  const record=structuredClone({cx,cy,biome,world:{terrain:world.terrain,seed:world.seed},accepted,props:accepted,prepared});
  client.wildNativeWorlds.set(key,record);
  regionActivation.set(key,record);
 }
 assert.ok([...regionActivation.values()].some(r=>r.accepted.length>32));
 client.terrainStream={regionActivation};
 const view=t=>nativeWildProps(t,broad).map(o=>o.id);
 assert.deepEqual(view(client),view(local));
 const narrow={left:2950,top:-5650,right:3030,bottom:-5580};
 assert.deepEqual(nativeWildProps(client,narrow).map(o=>o.id),nativeWildProps(local,narrow).map(o=>o.id));
 const cells=t=>[...t.nativeCollision].map(([key,props])=>[key,props.map(p=>p.id).sort()]).sort(([a],[b])=>a.localeCompare(b));
 assert.deepEqual(cells(client),cells(local));
});
