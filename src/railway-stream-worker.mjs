import {beats} from './pixel-beats.mjs';
// The native painters need only canvas creation, supplied by OffscreenCanvas.
import {railwayRegionInterior} from './railway-stream.mjs';
import {wildLandsTop} from './wild-north-geography.mjs';
import {forestSettings} from './forest-settings.mjs';

globalThis.document={createElement(tag){if(tag!=='canvas')throw Error('Unsupported worker element '+tag);const canvas=new OffscreenCanvas(1,1);canvas.getContext('2d',{willReadFrequently:true});return canvas;}};
let t,initialization,fieldSent=false;
const meadowCache=new Map();
async function prepareMeadowField(){
 if(t.meadowRailField)return;
 const {buildRailwayMeadowField}=await import('./railway-meadow-field.mjs');
 t.meadowRailField=buildRailwayMeadowField(t.design,[t.route,...t.otherRoutes]);
}
function includeMeadowField(result){
 if(!fieldSent&&t.meadowRailField){result.railField=t.meadowRailField;fieldSent=true;}
 return result;
}
async function meadow(x,y,seed=42){const key=[t.design.activeRoom||'surface',x,y,seed].join(':');let image=meadowCache.get(key);if(!image){const {paintPixelMeadow}=await import('./pixel-meadow.mjs');image=paintPixelMeadow({seed,trainTest:t,generatedEnvironment:'forest',environment:'forest',mapMode:'boundless',forestLandscape:{seed}},x,y).transferToImageBitmap();meadowCache.set(key,image);if(meadowCache.size>256){const first=meadowCache.keys().next().value;meadowCache.get(first).close();meadowCache.delete(first);}}return image;}
const sentWorlds=new Set(),sentPrepared=new Set(),sentForest=new Set();
self.onmessage=async({data})=>{
 // Shared design and forest settings are mutable. Finish each job in
 // order and publish its own bitmap as soon as it is ready.
 if(data.kind!=='props')return paintJob(data);
 for(const job of data.jobs)if(await paintJob(job)===false)break;
};
async function paintJob(j){try{
 if(j.kind==='init'){
  initialization=import('./train-track.mjs').then(({buildTrainRoute})=>{
   t={design:j.design,route:buildTrainRoute(j.design),otherRoutes:j.design.routes.filter(r=>r.id!==j.design.activeRoute).map(r=>buildTrainRoute(j.design,r.id)),streamDisabled:true,prepareWorkerRegions:true,time:0,viewZoom:1};
  });
  await initialization;return;
 }
 await initialization;
 t.design.activeRoom=j.args.room;let canvas,value;const baseGrass=[];const a=j.args;
 if(j.kind==='cat-path'){const {stationCatPath}=await import('./railway-station.mjs');self.postMessage({key:j.key,value:{path:stationCatPath(t.design,a.id,a.actor,a.choice)}});return;}
 if(j.kind==='mountain'){
  const {buildMountainRaster}=await import('./wild-mountain-art.mjs');
  const bitmap=buildMountainRaster(j.args.layer).transferToImageBitmap();
  self.postMessage({key:j.key,bitmap},[bitmap]);
  return;
 }
 if(j.kind==='water'){
  const {nativeWaterBlock}=await import('./wild-lands-art.mjs');
  const tiles=nativeWaterBlock(t.design,a.x,a.y);
  self.postMessage({key:j.key,value:{tiles}});return;
 }
 if(j.kind==='grass'){
  const {grassFieldInstances}=await import('./grass-field.mjs');
  const g={seed:a.seed,trainTest:t,generatedEnvironment:'forest',environment:'forest',mapMode:'boundless',forestLandscape:{seed:a.seed},scenery:a.local};
  await prepareMeadowField();
  const slots=new Map(a.local.map((patch,i)=>[patch,a.slots[i]]));
  const data=grassFieldInstances(g,{sx:a.x,sy:a.y,ex:a.x+256,ey:a.y+256},a.local,patch=>slots.get(patch));
  const value={data},transfer=[data.buffer];
  if(!a.geometryOnly){value.ground=await createImageBitmap(await meadow(a.x,a.y,a.seed));transfer.push(value.ground);}
  self.postMessage(includeMeadowField({key:j.key,value}),transfer);
  return;
 }
 if(j.kind==='region'){
  const bounds=railwayRegionInterior(a.cx,a.cy);t.viewZoom=1;
  if(t.design.wildLands){const {nativeWildProps}=await import('./wild-native-biomes.mjs');nativeWildProps(t,bounds);}
  else{const {railwayForestProps}=await import('./railway-forest.mjs');railwayForestProps(t,bounds);}
 }
 else{canvas=new OffscreenCanvas(a.size||256,a.height||a.size||256);const c=canvas.getContext('2d',{willReadFrequently:true});if(j.kind==='prop'){
  const {drawProp}=await import('./environment.mjs');
  if(a.forestSettings)Object.assign(forestSettings,a.forestSettings);
  c.translate(a.half,a.above);if(a.scale)c.scale(a.scale,a.scale);c.translate(-a.prop.x,-a.prop.y);
  drawProp(c,a.prop,a.phase/beats.branch,{environment:a.biome,generatedEnvironment:a.biome==='jungle'?'temple':a.biome,phase:'play',spriteLibrary:a.sprite?{[a.prop.kind]:a.sprite}:{}},{dynamicShadows:true});
 }
 else if(j.kind==='overview'){
  const {drawWildLandsFloor}=await import('./wild-lands-art.mjs'),top=wildLandsTop(t.design);
  t.wildExploration={opened:new Set(a.opened)};
  c.scale(canvas.width/t.design.width,canvas.height/(t.design.height-top));
  c.translate(0,-top);
  drawWildLandsFloor(c,t,{left:0,top,right:t.design.width,bottom:t.design.height},true);
 }
 else if(j.kind==='landmarks'){const {drawWildBuildingGround,wildBuildingSubjects,drawWildBuildingSubject}=await import('./wild-landmark-buildings.mjs');c.scale(canvas.width/t.design.width,canvas.height/t.design.height);drawWildBuildingGround(c,t.design);for(const o of wildBuildingSubjects(t.design)){const damage=a.damaged.find(b=>b.id===o.wildBuildingAsset.id);if(damage)Object.assign(o.wildBuildingAsset,damage);drawWildBuildingSubject(c,{},o);}}
 else if(j.kind==='station'){const {railwayStations,drawStationGround,stationSubjects,drawStationSubject}=await import('./railway-station.mjs'),world=railwayStations(t.design).find(w=>{const o=w._stationContext||w.station;return o.x===a.origin.x&&o.y===a.origin.y;});if(world){c.translate(80,80);c.scale(.1,.1);c.translate(-a.origin.x,-a.origin.y);drawStationGround(c,world,0);const players=a.inside?[{x:a.origin.x,y:a.origin.y}]:[];for(const o of stationSubjects(world,0))if(!o.stationCat)drawStationSubject(c,world,o,0,{animator:{draw(){}}},players,{});}}
 else if(j.kind==='car'){const {drawTrainCar}=await import('./train-art.mjs');t.design.paint=a.paint;t.design.trackRevision=a.revision;c.translate(80,100);c.scale(.25,.25);drawTrainCar(c,t.design,a.car,{time:0,distance:0,speed:0,engine:a.engine,doors:a.doors,roofAlpha:a.roof,staticArt:true});}
 else if(j.kind==='map'){const {drawWildLandsMap}=await import('./wild-lands-art.mjs');drawWildLandsMap(c,t,0,0,canvas.width,canvas.height);}
 else{c.scale(canvas.width/a.span,canvas.width/a.span);c.translate(-a.x,-a.y);const bounds={left:a.x,top:a.y,right:a.x+a.span-.1,bottom:a.y+a.span-.1};if(j.kind==='floor'){
  const {drawWildLandsFloor}=await import('./wild-lands-art.mjs');
  t.viewZoom=a.far?.2:1;drawWildLandsFloor(c,t,bounds,false);
  if(!t.design.activeRoom){
   await prepareMeadowField();
   if(a.far){const {paintCoarseMeadow}=await import('./pixel-meadow.mjs');paintCoarseMeadow(c,{seed:a.seed||42,trainTest:t},bounds);}
   else{
    const {grassFieldInstances}=await import('./grass-field.mjs');
    for(let y=a.y;y<a.y+a.span;y+=256)for(let x=a.x;x<a.x+a.span;x+=256){const seed=a.seed||42;c.drawImage(await meadow(x,y,seed),x,y,256,256);const data=grassFieldInstances({seed,trainTest:t},{sx:x,sy:y,ex:x+256,ey:y+256},[]);baseGrass.push({key:`surface:${x}:${y}:${seed}`,data});}
   }
  }
 }else if(j.kind==='forest'){
  const {railwayForestProps,drawRailwayForestFloor}=await import('./railway-forest.mjs');
  const cx=Math.floor(a.x/1600),cy=Math.floor(a.y/1600);
  // Visible floor requests can be scheduled ahead of their scenery region.
  if(!t.forestChunks?.has(cx+':'+cy))railwayForestProps(t,railwayRegionInterior(cx,cy));
  drawRailwayForestFloor(c,t,bounds,0);
 }}}
 const newWorlds=t.wildNativeWorlds?[...t.wildNativeWorlds].filter(([key,r])=>!sentWorlds.has(key)||r.prepared&&!sentPrepared.has(key)):[];
 const worlds=[];
 if(newWorlds.length){
  for(const [key,r] of newWorlds){
   sentWorlds.add(key);
   const prepared=r.prepared;
   if(prepared)sentPrepared.add(key);
   worlds.push([key,{cx:r.cx,cy:r.cy,biome:r.biome,props:r.accepted||r.props,accepted:r.accepted,prepared,world:{seed:r.world.seed,terrain:r.world.terrain,environment:r.world.environment,generatedEnvironment:r.world.generatedEnvironment}}]);
  }
 }
 const result=includeMeadowField({key:j.key,baseGrass,worlds,forest:t.forestChunks?[...t.forestChunks].filter(([k])=>!sentForest.has(k)&&sentForest.add(k)):null});if(canvas){result.bitmap=canvas.transferToImageBitmap();self.postMessage(result,[result.bitmap,...baseGrass.map(item=>item.data.buffer)]);}else self.postMessage(result);
 }catch(e){self.postMessage({key:j.key,error:String(e.stack||e)});return false;}}
