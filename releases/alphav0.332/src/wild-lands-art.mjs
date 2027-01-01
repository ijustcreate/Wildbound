import {paintForbiddenForestMap} from './hogwarts-forest-art.mjs';
import {railwayRaster,railwayRasterReady,railwayFloorDetailAlpha} from './railway-raster-health.mjs';
import {hollowdeepInBounds,HOLLOWDEEP_BOUNDS} from './hollowdeep-gallery.mjs';
import {hollowdeepContourDistance} from './hollowdeep-contour.mjs';
import {hollowdeepWorkerAvailable,requestHollowdeepDetail,hollowdeepWorkerStats} from './hollowdeep-floor-stream.mjs';
import {caveChunkGrid,advanceCaveDetailChunk} from './hollowdeep-floor-painter.mjs';
import {caches,drawCache} from './regional-caches.mjs';
import {FERN_GLADE} from './fern-glade.mjs';
import {drawFernGladeGround,drawSunstone} from './fern-glade-art.mjs';
import {WaterCoverage} from './water-coverage.mjs';
import {DEN} from './spider-den.mjs';
import {drawDenGate} from './spider-den-art.mjs';
import {railwayStream,streamImage} from './railway-stream.mjs';
import {rainwheelHeight} from './rainwheel-site.mjs';
import {drawWildBuildingGround} from './wild-landmark-buildings.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {nativeWildProps,drawNativeWildTile,nativeWildBiome,nativeWildGroundMaterialAt,nativeWildTile} from './wild-native-biomes.mjs';
import {drawPortal} from './portal-art.mjs';
import {drawProp} from './environment.mjs';
import {eastWoodlandLakeDepth,eastWoodlandUniformTile,sketchBiome,sketchSurfaceAt,sketchUniformSurfaceTile,wildLandsCoastDistance,wildLandsPathAt,mossbellPathAt,WILD_BRIDGES,REGION_SHAPES} from './wild-lands-geography.mjs';
import {WILD_LANDS_SITES,wildSiteVisible,VEIL_GLAIVE_CHEST} from './wild-lands-content.mjs';
import {drawStarterChest} from './starter-chest.mjs';
import {drawIceChest} from './ice-chest-art.mjs';
import {drawVeilkeeperChest} from './glaive-art.mjs';
import {forestGroundTone} from './forest-art.mjs';
import {brackishWaterBands,drawWildWater,wildCoastShelf,wildOceanAt,coastalDepth} from './wild-water-art.mjs';
import {shoreStarfishAt} from './shore-starfish-art.mjs';
import {drawCastleBeachEdge,drawWildSandTile,wildSandTone} from './wild-sand-art.mjs';
import {drawRailwayFloorFallback} from './railway-floor-fallback.mjs';
import {wildHash,wildLandsGround,overlookEastSnowAt,wildLandsSurface,wildLandsSurfaceAt,WILD_LANDS_STOPS,WILD_LANDS_GATES,WILD_LANDS_EXIT} from './wild-lands-world.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {railwayTreeClear} from './railway-tree-clearance.mjs';
import {HOLLOW_ROOM,MOUNTAIN_BOUNDS} from './wild-mountain-layout.mjs';
import {GREYWAKE_SHORE_BOUNDS} from './wild-mountain-shore.mjs';
import {drawMountainMap} from './wild-mountain-art.mjs';
import {tideglassEdge,tideglassIntersects} from './tideglass-layout.mjs';
import {castleMoatTone,drawTideglassGroundTile,drawTideglassMapMarks,tideglassGroundTone} from './tideglass-ground-art.mjs';
import {GREYHAVEN,castleMoatIntersects,castleOuterBankIntersects,castleSurface} from './wild-castle-site.mjs';
import {drawCastleMapMark} from './wild-castle-exterior.mjs';
import {WILD_SLIME_HOLLOW} from './wild-slime-hollow-site.mjs';
import {MOONVEIL_CIRCLE} from './wild-runic-sanctuary-site.mjs';
import {coastalSiteIntersects} from './wild-coastal-sites.mjs';
import {beaconDeck,stoneBridgeDeck,BRINEBELL_WOOD_PIERS,brinebellSurface,brinebellRoadAt,brinebellClearing,outlyingPierAt,arloCottageWaterVisualAt,arloCottageVisualSurface,arloCottageTerrainMargin} from './brinebell-layout.mjs';
import {inReedwatchBasin} from './reedwatch-layout.mjs';
import {drawMermaidLagoonMap,mermaidLagoonGroundTone,mermaidLagoonWaterOpacity,mermaidLagoonWaterTone} from './wild-mermaid-lagoon.mjs';
import {drawSkullRockMap,skullRockGround} from './wild-skull-rock.mjs';
import {wildLandsTop} from './wild-north-geography.mjs';
import {drawHogwartsMapMark} from './wild-north-art.mjs';
import {drawJungleApproachGround} from './wild-jungle-approach-art.mjs';
import {stationWaterBlocker} from './railway-station.mjs';
import {drawWildStationVerge} from './wild-station-ground-art.mjs';
import {desertSandTone,NORTH_PYRAMID} from './wildbound-north-desert.mjs';
import {drawNorthDesertTile,northDesertGroundTone,northDesertMapTone} from './wildbound-north-desert-art.mjs';
import {wildLandsMinimapPreview} from './wild-lands-minimap-preview.mjs';
import {frostmereFrozenLakeDepthAt} from './frostmere-lake-layout.mjs';
import {paintMinimapBase} from './wild-lands-minimap-base.mjs';
import {paintWildTerrainTransition} from './wild-terrain-transitions.mjs';
import {paintWildFootbridge} from './wild-footbridge-art.mjs';
import {TWILIGHT_MAP_BOUNDS} from './wildbound-twilight-edge.mjs';
import {twilightMinimapTerrain} from './twilight-minimap-terrain.mjs';
const COLORS={forest:['#4a663c','#4b673d','#4c683e'],jungle:['#3d6339','#3e643a','#3f653b'],ice:['#bccfd0','#c4d6d5','#b3c9cd'],graveyard:['#354b43','#394e47','#3d5148'],house:['#526f40','#587645','#5e7947'],beach:['#b9a57b','#c5b188','#cdb992'],swamp:['#465c42','#4c6145','#40573e'],caverns:['#35434c','#3c4a53','#414e56'],mountain:['#48594c','#4b5d50','#536255'],shadow:['#343547','#393a50','#3e3c54'],water:['#235765','#265e6c','#2b6470'],shallow:['#59918e','#629e98','#6ba49b']};
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const nativePlan={seed:42,routes:[],landmarks:[],routeField:new Float32Array(10000).fill(200),paving:{cells:Array(576).fill(0)}};
const waterMasks=new WeakMap();
const waterViews=new WeakMap();
export function cachedWildWaterShadowPaths(view,d,bounds){const record=waterViews.get(view);if(record?.design!==d||!record.layers.wet||bounds&&(bounds.left<record.left||bounds.top<record.top||bounds.right>record.left+record.width||bounds.bottom>record.top+record.height))return null;if(record.shadowPaths)return record.shadowPaths;const shallow=record.layers.shadowShallows||null;const deep=new Path2D(record.layers.wet);if(shallow)deep.addPath(shallow);return record.shadowPaths={wet:record.layers.wet,shallow,deep};}
const coastDirections=[[-1,0],[1,0],[0,-1],[0,1]];
const wetCell=(at,col,row)=>Number(at(col,row)!==1);

// Extend the sea outside the authored terrain raster. The native water pass
// adds waves and animation wherever this extra water is visible at play zoom.
function drawWildOceanApron(c,d,bounds,distant=false){
 const {left,top,right,bottom}=bounds,north=wildLandsTop(d),step=distant?96:32;
 const band=(l,t,r,b)=>{
  if(l>=r||t>=b)return;
  for(let y=Math.floor(t/step)*step;y<b;y+=step)for(let x=Math.floor(l/step)*step;x<r;x+=step){
   const x0=Math.max(x,l),y0=Math.max(y,t);
   c.fillStyle=COLORS.water[Math.floor(wildHash(x/32,y/32)*3)];
   c.fillRect(x0,y0,Math.min(x+step,r)-x0,Math.min(y+step,b)-y0);
  }
 };
 band(left,top,right,Math.min(north,bottom));
 band(left,Math.max(d.height,top),right,bottom);
 const upper=Math.max(top,north),lower=Math.min(bottom,d.height);
 band(left,upper,Math.min(0,right),lower);
 band(Math.max(d.width,left),upper,right,lower);
}

const oceanMapAprons=new WeakMap();
export function drawWildOceanMapApron(c,d,twilight=false){
 const area=TWILIGHT_MAP_BOUNDS,width=area.right-area.left,height=area.bottom-area.top;
 let image=oceanMapAprons.get(d);
 if(!image){
  image=document.createElement('canvas');
  image.width=Math.ceil(width/96);image.height=Math.ceil(height/96);
  const pen=image.getContext('2d');
  pen.scale(image.width/width,image.height/height);pen.translate(-area.left,-area.top);
  drawWildOceanApron(pen,d,area,true);
  oceanMapAprons.set(d,image);
 }
 c.imageSmoothingEnabled=false;
 c.drawImage(twilight?twilightMinimapTerrain(image):image,area.left,area.top,width,height);
}

function coastNormal(cells,col,row){
 let nx=0,ny=0;
 for(let i=-2;i<=2;i++){
  const weight=3-Math.abs(i);
  nx+=(wetCell(cells,col+2,row+i)-wetCell(cells,col-2,row+i))*weight;
  ny+=(wetCell(cells,col+i,row+2)-wetCell(cells,col+i,row-2))*weight;
 }
 const magnitude=Math.hypot(nx,ny);
 if(magnitude)return [nx/magnitude,ny/magnitude];
 return coastDirections.find(([dx,dy])=>!wetCell(cells,col-dx,row-dy));
}

// Adjacent tiles share their two-sample shoreline margins. Keep only raw
// terrain in this job-local grid. Station paving is evaluated per tile.
export function nativeWaterBlock(d,left,top){
 const tiles=[],grid=new Uint8Array(260*260);
 const surface=(x,y)=>{
  const i=((y-top+3)/2)*260+(x-left+3)/2;
  const known=grid[i];
  if(known)return material[known];
  const kind=wildLandsSurfaceAt(d,x,y);
  grid[i]=code(kind);
  return kind;
 };
 for(let y=top;y<top+512;y+=32)for(let x=left;x<left+512;x+=32)
  tiles.push(nativeWaterRuns(d,x,y,surface));
 return tiles;
}
const material=[null,'grass','water','shallow'];
const code=kind=>kind==='grass'?1:kind==='shallow'?3:2;
function nativeWaterRunsRaw(d,x,y,surface){
 if(!d.activeRoom&&[beaconDeck,stoneBridgeDeck,...BRINEBELL_WOOD_PIERS].some(deck=>x+36>deck.x&&x-4<deck.x+deck.w&&y+36>deck.y&&y-4<deck.y+deck.h))
  return waterRunsAt(x,y,(u,v)=>brinebellSurface(u,v,true)??sketchSurfaceAt(u,v));
 // Decks are walkable but the surf follows the natural bank underneath.
 if(!d.activeRoom&&outlyingPierAt(x+16,y+16,29))return waterRunsAt(x,y,sketchSurfaceAt);
 const paved=stationWaterBlocker(d,x,y);
 const mountain=x+32>MOUNTAIN_BOUNDS.left&&x<MOUNTAIN_BOUNDS.right&&y+32>MOUNTAIN_BOUNDS.top&&y<MOUNTAIN_BOUNDS.bottom;
 const tideglass=!d.activeRoom&&tideglassIntersects(x,y,x+32,y+32)?tideglassEdge(x+16,y+16):-Infinity;
 const castle=!d.activeRoom&&castleMoatIntersects(x-4,y-4,x+36,y+36);
 const coastal=!d.activeRoom&&(arloCottageWaterVisualAt(x+16,y+16,32)||coastalSiteIntersects(x-4,y-4,x+36,y+36)||brinebellClearing(x+16,y+16)||brinebellSurface(x+16,y+16));
 const woodland=d.activeRoom?undefined:eastWoodlandUniformTile(x,y);
 const reedwatch=!d.activeRoom&&inReedwatchBasin(x+16,y+16,24);
 if(!mountain&&!castle&&!coastal&&!reedwatch){
  if(woodland==='grass'||woodland===undefined&&tideglass>42)return {x,y,wet:[],shallow:[],shore:[]};
  if(!paved&&woodland==='water')return {x,y,wet:[[x,y,32,32]],shallow:[],shore:[]};
 }
 const greywake=x+32>GREYWAKE_SHORE_BOUNDS.left&&x<GREYWAKE_SHORE_BOUNDS.right&&y+32>GREYWAKE_SHORE_BOUNDS.top&&y<GREYWAKE_SHORE_BOUNDS.bottom;
 if(!paved&&!d.activeRoom&&!mountain&&!greywake&&!coastal&&!reedwatch&&tideglass<-132&&!d.wildStops?.some(s=>Math.abs(x+16-s.x)<660&&y+32>s.y-438&&y<s.y+148)){
  const uniform=sketchUniformSurfaceTile(x,y);
  if(uniform)return {x,y,wet:uniform==='grass'?[]:[[x,y,32,32]],shallow:uniform==='shallow'?[[x,y,32,32]]:[],shore:[]};
 }
 return waterRunsAt(x,y,(px,py)=>paved?.(px,py)?'grass':surface?surface(px,py):wildLandsSurfaceAt(d,px,py));
}

// Keep the existing native wet and shoreline runs byte-for-byte. Extend
// only the art's shallow mask, using already verified wet pixels.
export function nativeWaterRuns(d,x,y,surface){
 const runs=nativeWaterRunsRaw(d,x,y,surface);
 if(d.activeRoom||!arloCottageWaterVisualAt(x+16,y+16,32)||!runs.wet.length)return runs;
 const marks=new Uint8Array(256);let added=false;
 for(const [u,v,w,h] of runs.shallow)for(let py=v;py<v+h;py+=2)for(let px=u;px<u+w;px+=2)marks[((py-y)>>1)*16+((px-x)>>1)]=1;
 for(const [u,v,w,h] of runs.wet)for(let py=v;py<v+h;py+=2)for(let px=u;px<u+w;px+=2){
  const i=((py-y)>>1)*16+((px-x)>>1);
  if(!marks[i]&&arloCottageVisualSurface(px+1,py+1,'water')==='shallow'){marks[i]=1;added=true;}
 }
 if(!added)return runs;
 const shallow=[];
 for(let row=0;row<16;row++){let start=-1;for(let col=0;col<=16;col++){
  if(col<16&&marks[row*16+col]){if(start<0)start=col;}
  else if(start>=0){shallow.push([x+start*2,y+row*2,(col-start)*2,2]);start=-1;}
 }}
 return {...runs,shallow};
}

export function waterRunsAt(x,y,surface){
 const wet=[],shallow=[],shore=[],cells=new Uint8Array(400);
 // Only a shoreline normal needs the outermost ring. Preserve each exact
 // 2-unit sample location and evaluate it at most once.
 const at=(col,row)=>{
  const i=(row+2)*20+col+2;
  return cells[i]|| (cells[i]=code(surface(x+col*2+1,y+row*2+1)));
 };
 for(let row=0;row<16;row++){
  let wetStart=-1,shallowStart=-1;
  for(let col=0;col<=16;col++){
   const py=y+row*2,px=x+col*2,kind=col<16?material[at(col,row)]:'grass';
   if(kind!=='grass'&&wetStart<0)wetStart=col;
   if(kind==='grass'&&wetStart>=0){wet.push([x+2*wetStart,py,2*(col-wetStart),2]);wetStart=-1;}
   if(kind==='shallow'&&shallowStart<0)shallowStart=col;
   if(kind!=='shallow'&&shallowStart>=0){shallow.push([x+2*shallowStart,py,2*(col-shallowStart),2]);shallowStart=-1;}
   if(kind!=='grass'&&(at(col-1,row)===1||at(col+1,row)===1||at(col,row-1)===1||at(col,row+1)===1)){
    const [nx,ny]=coastNormal(at,col,row);
    shore.push([px+1,py+1,nx,ny]);
   }
  }
 }
 return {x,y,wet,shallow,shore};
}

export function wildWaterTileMask(x,y,d,t,requestedChunks){
 if(typeof Path2D==='undefined')return null;
 let cache=waterMasks.get(d);
 if(!cache)waterMasks.set(d,cache=new Map());
 const room=d.activeRoom||'surface',tx=Math.floor(x/32),ty=Math.floor(y/32),key=`${room}:${tx}:${ty}`;
 if(cache.has(key))return cache.get(key);
 let tile;
 if(t&&railwayStream(t)){
  const cx=Math.floor(x/512)*512,cy=Math.floor(y/512)*512,chunkKey=`water:${room}:${cx}:${cy}`;
  // A visible 512-unit block can supply 256 tiles. Request it once per view
  // and construct only the water masks this frame actually needs.
  let data=requestedChunks?.get(chunkKey);
  if(!requestedChunks?.has(chunkKey)){
   data=streamImage(t,'water',chunkKey,{x:cx,y:cy},170);
   requestedChunks?.set(chunkKey,data);
  }
  tile=data?.tiles[(ty-cy/32)*16+tx-cx/32];
  if(!tile){
   // An adjoining worker chunk may finish later. Both sides of a world
   // seam use the same pixel coverage even during that handoff.
   tile=nativeWaterRuns(d,x,y);
  }
 }else tile=nativeWaterRuns(d,x,y);
 let mask=null;
 if(tile.wet.length){
  const [wx,wy,width,height]=tile.wet[0];
  mask={wet:new Path2D(),shallow:new Path2D(),hasWet:true,hasShallow:!!tile.shallow.length,
   wetRuns:tile.wet,shallowRuns:tile.shallow,shore:tile.shore,sampleX:wx+width/2,sampleY:wy+height/2};
  for(const run of tile.wet)mask.wet.rect(...run);
  for(const run of tile.shallow)mask.shallow.rect(...run);
  if(!d.activeRoom&&wildLandsCoastDistance(x+16,y+16)<32)mask.waterRuns=tile;
 }
 if(cache.size>=6000)cache.delete(cache.keys().next().value);
 cache.set(key,mask);return mask;
}
function splitRiverMouth(mask){
 if(mask.mouth!==undefined)return mask.mouth;
 const tile=mask.waterRuns;
 if(!tile)return mask.mouth=null;
 const ocean=new Path2D(),fresh=new Path2D(),oceanShallows=new Path2D(),freshShallows=new Path2D();
 let salt=false,river=false;
 for(const [shallow,runs]of [[false,tile.wet],[true,tile.shallow]])for(const [left,top,width,height]of runs){
  for(let y=top;y<top+height;y+=2)for(let x=left;x<left+width;x+=2){
   const isSalt=wildOceanAt(x+1,y+1);
   (isSalt?(shallow?oceanShallows:ocean):(shallow?freshShallows:fresh)).rect(x,y,2,2);
   if(isSalt)salt=true;else river=true;
  }
 }
 if(!salt||!river)return mask.mouth=null;
 return mask.mouth={ocean,fresh,oceanShallows,freshShallows,
  oceanShore:tile.shore.filter(([x,y])=>wildOceanAt(x,y)),
  freshShore:tile.shore.filter(([x,y])=>!wildOceanAt(x,y))};
}
function coastalSiteTone(d,x,y,surface){
 if(d.activeRoom)return null;
 if(surface!=='grass')return mermaidLagoonWaterTone(x,y);
 return mermaidLagoonGroundTone(x,y)??(skullRockGround(x,y)?wildSandTone(x,y):null);
}
function floorColor(d,x,y,detail=false,map=false,dry=false){
 if(d.activeRoom==='caverns'&&!hollowdeepInBounds(x,y))return '#101923';
 const water=dry?'grass':wildLandsSurface(d,x,y);
 if(!d.activeRoom&&water==='grass'&&brinebellRoadAt(x,y))return '#b1a07b';
 const coastal=coastalSiteTone(d,x,y,water);if(coastal)return coastal;
 if(water==='water'&&!d.activeRoom&&castleSurface(x,y)==='water')return castleMoatTone(x,y);
 if(water==='grass'&&!d.activeRoom){
  const eastern=tideglassGroundTone(x,y);
  if(eastern)return eastern;
 }
 if(water==='grass'&&!d.activeRoom&&(!detail||map||y<0)&&wildLandsPathAt(x,y))return mossbellPathAt(x,y)?'#9f8659':'#94876c';
 if(water==='grass'&&!d.activeRoom){
  const desert=map&&northDesertMapTone(x,y)||northDesertGroundTone(x,y);if(desert)return desert;
 }
 if(water==='grass'&&!detail&&wildLandsGround(d,x,y)==='beach')return wildSandTone(x,y);
 const biome=water==='grass'?(overlookEastSnowAt(d,x,y)?'ice':nativeWildBiome(d,x,y)):water,kind=biome==='beach'?sketchBiome(x,y):biome;
 if(kind==='desert')return desertSandTone(x,y);
 return ['forest','jungle','house'].includes(kind)?forestGroundTone(nativePlan,x,y):(COLORS[kind]||COLORS.forest)[Math.floor(wildHash(x/32,y/32)*3)];
}
function drawFineDryBank(c,d,x,y,originX,originY,scale){
 const arlo=!d.activeRoom&&arloCottageWaterVisualAt(x+16,y+16,24);
 if(!arlo&&sketchUniformSurfaceTile(x,y))return;
 for(let dy=0;dy<32;dy+=16)for(let dx=0;dx<32;dx+=16){
  const left=x+dx,top=y+dy;
  if(wildLandsSurface(d,left+8,top+8)==='grass')continue;
  for(let py=top;py<top+16;py+=2)for(let px=left;px<left+16;px+=2){
   const sx=px+1,sy=py+1;
   if(wildLandsSurfaceAt(d,sx,sy)!=='grass')continue;
   const shore=arlo?arloCottageTerrainMargin(sx,sy):null;
   c.fillStyle=shore!==null&&shore<120?wildSandTone(sx,sy):floorColor(d,sx,sy,true,false,true);
   c.fillRect((px-originX)/scale,(py-originY)/scale,2/scale,2/scale);
  }
 }
}
// Crisp 32-unit native topology while the worker prepares the full textured
// 512-unit chunk. No generic grass or missing wall is ever displayed on entry.
// Prepare local native detail only while the shared worker is busy. One
// small time slice per render, preserving surface jobs and input latency.
// The worker's image always wins and the scratch cache is strictly bounded.
function advanceCaveFinePreview(t,tiles,span,budget=3.5){
 if(span!==512||tiles.every(q=>q.image))return;
 t.caveFinePreview??=new Map();const cache=t.caveFinePreview,start=performance.now();
 for(const q of tiles){
  const x=q.cx*span,y=q.cy*span,key=`${x}:${y}`;let existing=cache.get(key);if(existing&&!railwayRasterReady(existing.canvas)){cache.delete(key);existing=null;}
  if(q.image){if(existing)cache.delete(key);continue;}
  if(existing?.done){q.image=existing.canvas;continue;}
  if(performance.now()-start>budget)continue;
  let r=existing;if(!r){
   const raster=railwayRaster(256,256,'cave-fine-warm');if(!railwayRasterReady(raster.canvas))continue;
   r={canvas:raster.canvas,pen:raster.context,index:0,done:false,grid:caveChunkGrid(x,y,(a,b)=>nativeWildTile(t,a*32+16,b*32+16))};
   if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(key,r);
  }
  // The native painter is identical to the detailed worker floor path.
  r.index=advanceCaveDetailChunk(r.pen,x,y,r.grid,r.index,start+budget);
  if(r.index===256){r.done=true;q.image=r.canvas;}
 }
}
function drawImmediateCaveFloor(c,t,x,y,span,bounds){
 t.caveFloorPreview??=new Map();const key=`${x}:${y}:${span}`;let image=t.caveFloorPreview.get(key);
 if(!image){const step=span===512?8:32,side=span/step,canvas=document.createElement('canvas');canvas.width=canvas.height=side;const pen=canvas.getContext('2d'),cells=new Map();
  const kindAt=(tx,ty)=>{const id=tx+':'+ty;let kind=cells.get(id);if(!kind){kind=nativeWildTile(t,tx*32+16,ty*32+16);cells.set(id,kind);}return kind;};
  const open=(tx,ty)=>kindAt(tx,ty)!=='cave_void';
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const wx=x+i*step+step/2,wy=y+j*step+step/2,tx=Math.floor(wx/32),ty=Math.floor(wy/32),kind=kindAt(tx,ty);
   const d=step===8?hollowdeepContourDistance(wx,wy,open):(kind==='cave_void'?16:-16);
   const edge=d>=0&&[[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dy])=>open(tx+dx,ty+dy));
   pen.fillStyle=d<0?(kind==='water'?'#294d60':kind==='shallow'?'#4d7780':d>-6?'#43585e':wildHash(wx,wy)>.62?'#607178':'#586970'):d<7&&edge?'#71817d':edge?'#44555e':'#101923';pen.fillRect(i,j,1,1);
  }image=canvas;if(t.caveFloorPreview.size>=48)t.caveFloorPreview.delete(t.caveFloorPreview.keys().next().value);t.caveFloorPreview.set(key,image);
 }
 c.imageSmoothingEnabled=false;c.drawImage(image,x,y,span,span);
}
function drawWildFloorFallback(c,d,x,y,span,bounds){
 const room=d.activeRoom||'surface';
 drawRailwayFloorFallback(c,d,x,y,span,span===512?32:64,(wx,wy)=>{
  if(d.activeRoom==='caverns'&&!hollowdeepInBounds(wx,wy))return '#101923';
  const surface=wildLandsSurface(d,wx,wy);
  const coastal=coastalSiteTone(d,wx,wy,surface);if(coastal)return coastal;
  if(surface==='water'&&!d.activeRoom&&castleSurface(wx,wy)==='water')return castleMoatTone(wx,wy);
  if(surface==='grass'&&!d.activeRoom){const eastern=tideglassGroundTone(wx,wy);if(eastern)return eastern;}
  if(surface==='grass'&&!d.activeRoom&&wildLandsPathAt(wx,wy))return mossbellPathAt(wx,wy)?'#9f8659':'#94876c';
  if(surface==='grass'&&!d.activeRoom){
   const desert=northDesertGroundTone(wx,wy);if(desert)return desert;
  }
  const kind=surface==='grass'?wildLandsGround(d,wx,wy):surface;
  if(kind==='beach')return wildSandTone(wx,wy);
  if(kind==='desert')return desertSandTone(wx,wy);
  const palette=COLORS[kind]||COLORS.forest;
  return palette[Math.floor(wildHash(wx/32,wy/32)*3)];
 },room,bounds,span===512&&!d.activeRoom);
}

let castleBankFloor;
function drawCastleBankFloor(c,bounds){
 const {moat}=GREYHAVEN;
 const left=Math.floor(moat.left/32)*32-64,top=Math.floor(moat.top/32)*32-64;
 const right=Math.ceil(moat.right/32)*32+64,bottom=Math.ceil(moat.bottom/32)*32+64;
 if(bounds.left>=right||bounds.right<=left||bounds.top>=bottom||bounds.bottom<=top)return;
 const width=right-left,height=bottom-top,scale=2;
 if(!castleBankFloor){
  castleBankFloor=document.createElement('canvas');
  castleBankFloor.width=width/scale;
  castleBankFloor.height=height/scale;
  const pen=castleBankFloor.getContext('2d');
  for(let y=top;y<bottom;y+=32)for(let x=left;x<right;x+=32){
   if(castleOuterBankIntersects(x-48,y-48,x+80,y+80))drawTideglassGroundTile(pen,x,y,left,top,scale);
  }
 }
 c.imageSmoothingEnabled=false;
 c.drawImage(castleBankFloor,left,top,width,height);
}
// Keep the offline minimap samples and the live fallback on the same painter.
export function wildMapTerrainColor(d,x,y){
 if(d.wildLands&&!d.activeRoom){
  const depth=frostmereFrozenLakeDepthAt(x,y);
  if(depth>=0)return depth<=64?'#a7c9d2':'#83aebb';
 }
 return floorColor(d,x,y,false,true);
}
function paintMapTerrain(pen,d,width,height,step){
 const top=wildLandsTop(d),scaleX=d.width/width,scaleY=(d.height-top)/height,half=step/2;
 for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step)
  rect(pen,x,y,step,step,wildMapTerrainColor(d,(x+half)*scaleX,top+(y+half)*scaleY));
}
function paintMapMarkers(pen,overview=false){
 const pyramidScale=overview?102:93;
 rect(pen,NORTH_PYRAMID.x-pyramidScale/2,NORTH_PYRAMID.y-pyramidScale/2,pyramidScale,pyramidScale,'#e5c087');
 drawMountainMap(pen);drawTideglassMapMarks(pen);drawCastleMapMark(pen,GREYHAVEN.x,GREYHAVEN.y,24);drawMossbellMapMark(pen);drawMoonveilMapMark(pen);
 drawMermaidLagoonMap(pen);drawSkullRockMap(pen);drawHogwartsMapMark(pen,overview);paintForbiddenForestMap(pen,overview);
}
const mapHeight=(d,width)=>Math.ceil(width*(d.height-wildLandsTop(d))/d.width);
function scaleMap(pen,d,canvas){
 const top=wildLandsTop(d);
 pen.scale(canvas.width/d.width,canvas.height/(d.height-top));
 pen.translate(0,-top);
}
const miniDetails=new WeakMap(),miniCustomPreviews=new WeakMap();
function cachedMiniLayer(design,width,cache){
 const stored=cache.get(design);if(stored)return stored;
 const d={...design,activeRoom:null},canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=mapHeight(d,width);
 const pen=canvas.getContext('2d');
 if(!paintMinimapBase(pen,d,wildLandsTop(d),canvas.width,canvas.height,wildMapTerrainColor))
   paintMapTerrain(pen,d,canvas.width,canvas.height,2);
 scaleMap(pen,d,canvas);paintMapMarkers(pen);
 cache.set(design,canvas);
 return canvas;
}
function miniLayer(t){
 const {design}=t,stream=railwayStream(t);
 if(!stream){t.forestMapPreviewOverride=false;return cachedMiniLayer(design,320,miniDetails);}
 const detail=stream.request('map','map',{size:320,height:mapHeight(design,320),room:design.activeRoom||null},194);
 // Sector and nearby ground jobs may take priority. Keep their shared worker
 // free while the real terrain preview displays underneath the live markers.
 const preview=!detail&&wildLandsMinimapPreview(design,wildLandsTop(design));t.forestMapPreviewOverride=!!preview;return detail||preview||cachedMiniLayer(design,56,miniCustomPreviews);
}
function overviewLayer(t,g){
 const twilight=!!g&&inTwilightReality(g);
 const revision=`${t.wildExploration?.opened.size||0}:${twilight}`;if(t.wildOverview&&t.wildOverviewRevision===revision)return t.wildOverview;
 const d={...t.design,activeRoom:null},top=wildLandsTop(d),bounds={left:0,top,right:d.width,bottom:d.height};
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=mapHeight(d,1200);const pen=canvas.getContext('2d');
 paintMapTerrain(pen,d,canvas.width,canvas.height,4);
 scaleMap(pen,d,canvas);pen.imageSmoothingEnabled=false;paintMapMarkers(pen,true);
 const savedVisible=t.visibleForest,savedZoom=t.viewZoom;
 let all;
 t.viewZoom=.05;
 try{all=wildLandsProps(t,bounds);}
 finally{t.visibleForest=savedVisible;t.viewZoom=savedZoom;}
 for(const prop of all){const x=prop.x,y=prop.rootY||prop.y;if(prop.kind==='gravestone'){rect(pen,x-14,y-30,28,30,'#9caaa0');continue;}rect(pen,x-5,y-15,10,18,'#69533f');const winter=prop.kind==='snow_tree';rect(pen,x-38,y-90,76,66,winter?'#466868':'#294d36');rect(pen,x-28,y-105,56,60,winter?'#c5d5ce':'#47713b');}
 drawWildLandsLandmarks(pen,{...t,design:d,viewZoom:.05},bounds,null,twilight);t.wildOverview=canvas;t.wildOverviewRevision=revision;return canvas;
}
export function drawWildLandsFloor(c,t,bounds,overview=false,g=null,viewOwner=c){
 const d=t.design,top=wildLandsTop(d);
 if(d.activeRoom==='caverns'){
  c.fillStyle='#101923';c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
  const b=HOLLOWDEEP_BOUNDS;bounds={left:Math.max(bounds.left,b.left-64),right:Math.min(bounds.right,b.right+64),top:Math.max(bounds.top,b.top-64),bottom:Math.min(bounds.bottom,b.bottom+64)};
  if(bounds.left>=bounds.right||bounds.top>=bounds.bottom)return;
 }
 if(g&&d.wildLands&&!d.activeRoom){
  if(overview)drawWildOceanMapApron(c,d);
  else drawWildOceanApron(c,d,bounds,(t.viewZoom||1)<.3);
 }
 // Small cached native-resolution tile chunks; never rasterize the entire world at play scale.
 if(overview&&!d.activeRoom){
  c.imageSmoothingEnabled=false;
  const opened=[...(t.wildExploration?.opened||[])];
  const image=railwayStream(t)&&!(g&&inTwilightReality(g))?streamImage(t,'overview','overview:'+opened.length,{size:1200,height:mapHeight(d,1200),opened},195)||miniLayer(t):overviewLayer(t,g);
  if(image)c.drawImage(image,0,top,d.width,d.height-top);
  return;
 }

 const far=(t.viewZoom||1)<.3,chunkSize=far?2048:512,tile=far?32:16,scale=chunkSize/256;
 const minRow=Math.floor(Math.max(top,bounds.top)/chunkSize);
 let refineBank=far;
 // Match the visible native tile, including scattered snow at biome margins.
 const landKind=(x,y)=>wildLandsSurface(d,x,y)==='grass'?nativeWildGroundMaterialAt(t,x,y):null;
 t.wildFloorChunks??=new Map();
 const stream=railwayStream(t),caveLocal=!!g&&d.activeRoom==='caverns'&&chunkSize===512,caveDetail=caveLocal&&hollowdeepWorkerAvailable(t);
 if(stream||caveLocal){
  const tiles=[];for(let cy=minRow;cy<=Math.min(Math.ceil(d.height/chunkSize)-1,Math.floor(bounds.bottom/chunkSize));cy++)for(let cx=Math.max(0,Math.floor(bounds.left/chunkSize));cx<=Math.min(Math.ceil(d.width/chunkSize)-1,Math.floor(bounds.right/chunkSize));cx++){const key='floor:'+ [d.activeRoom||'surface',chunkSize,cx,cy].join(':');stream?.pinned.add(key);const args={x:cx*chunkSize,y:cy*chunkSize,span:chunkSize,far,seed:t.grassSeed||42},image=caveDetail?requestHollowdeepDetail(t,args.x,args.y,chunkSize,(a,b)=>nativeWildTile(t,a*32+16,b*32+16)):stream&&(!caveLocal||typeof OffscreenCanvas!=='undefined')?streamImage(t,'floor',key,args,180):null,valid=image?.width>0&&image?.height>0;if(image&&!valid&&stream&&!caveDetail){stream.ready.delete(key);streamImage(t,'floor',key,args,180);}tiles.push({cx,cy,image:valid?image:null});}
  if(d.activeRoom==='caverns'&&(!caveDetail||(hollowdeepWorkerStats(t)?.age||0)>900))advanceCaveFinePreview(t,tiles,chunkSize,caveDetail?3.5:6);
  const missing=tiles.filter(q=>!q.image).length;if(t.streamCoverage){t.streamCoverage.groundPending+=missing;t.streamCoverage.groundReady=true;}
  let lod=t.floorLod;if(!lod||lod.room!==(d.activeRoom||'surface'))lod=t.floorLod={room:d.activeRoom||'surface',far,transition:false};
  const detailAlpha=railwayFloorDetailAlpha(lod,far,performance.now()),alpha=far?1:detailAlpha;
  lod.detailAlpha=detailAlpha;
  if(missing||alpha<1){
   refineBank=true;
   const lowerTiles=new Set(),room=d.activeRoom||'surface';
   for(const q of tiles){
    if(q.image&&alpha===1)continue;
    const x=q.cx*chunkSize,y=q.cy*chunkSize,cx=Math.floor(x/2048),cy=Math.floor(y/2048);
    const key=`floor:${room}:2048:${cx}:${cy}`;
    if(lowerTiles.has(key))continue;
    const base=far?null:stream?.ready.get(key);
    if(base?.width>0&&base?.height>0){c.imageSmoothingEnabled=false;c.drawImage(base,cx*2048,cy*2048,2048,2048);lowerTiles.add(key);}
    else if(room==='caverns')drawImmediateCaveFloor(c,t,x,y,chunkSize,bounds);
    else drawWildFloorFallback(c,d,x,y,chunkSize,bounds);
   }
  }
  if(alpha>0){c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;for(const q of tiles)if(q.image)c.drawImage(q.image,q.cx*chunkSize,q.cy*chunkSize,chunkSize,chunkSize);c.restore();}
 }else{
 for(let cy=minRow;cy<=Math.min(Math.ceil(d.height/chunkSize)-1,Math.floor(bounds.bottom/chunkSize));cy++)for(let cx=Math.max(0,Math.floor(bounds.left/chunkSize));cx<=Math.min(Math.ceil(d.width/chunkSize)-1,Math.floor(bounds.right/chunkSize));cx++){
  const key=[d.activeRoom||'surface',chunkSize,cx,cy].join(':');let canvas=t.wildFloorChunks.get(key);const local=d.activeRoom==='caverns'&&chunkSize===512?t.caveFinePreview?.get((cx*chunkSize)+':'+(cy*chunkSize)):null;if(!railwayRasterReady(canvas)&&local?.done&&railwayRasterReady(local.canvas))canvas=local.canvas;
  if(!railwayRasterReady(canvas)){const raster=railwayRaster(256,256,'floor-tile');canvas=raster.canvas;const pen=raster.context;
   if(!railwayRasterReady(canvas)){drawWildFloorFallback(c,d,cx*chunkSize,cy*chunkSize,chunkSize,bounds);continue;}
   for(let y=0;y<chunkSize;y+=tile)for(let x=0;x<chunkSize;x+=tile){const wx=cx*chunkSize+x,wy=cy*chunkSize+y,kind=far&&d.activeRoom==='caverns'?nativeWildTile(t,wx+tile/2,wy+tile/2):null,color=kind==='cave_void'?'#101923':kind==='cave_floor'?'#526268':kind==='water'?'#294d60':kind==='shallow'?'#4d7780':floorColor(d,wx+tile/2,wy+tile/2,!far);rect(pen,x/scale,y/scale,tile/scale,tile/scale,color);const n=wildHash(wx,wy);pen.globalAlpha=.18;for(let i=0;i<(far?2:1);i++)rect(pen,x/scale+Math.floor(wildHash(wx+i,wy)*Math.max(1,tile/scale-2)),y/scale+Math.floor(wildHash(wx,wy+i)*Math.max(1,tile/scale-2)),2,1,n>.5?'#ced29e':'#152d31');pen.globalAlpha=1;}
   if(far&&cy<0&&!d.activeRoom){
    const x0=cx*chunkSize,y0=cy*chunkSize;
    for(let y=0;y<chunkSize;y+=32)for(let x=0;x<chunkSize;x+=32)drawCastleBeachEdge(pen,x0+x,y0+y,x0,y0,scale);
   }
   if(!far)for(let y=0;y<chunkSize;y+=32)for(let x=0;x<chunkSize;x+=32){
    const x0=cx*chunkSize,y0=cy*chunkSize;
    const wx=x0+x,wy=y0+y;
    if(d.wildLands&&!d.activeRoom)drawFineDryBank(pen,d,wx,wy,x0,y0,scale);
    drawNativeWildTile(pen,t,wx,wy,x0,y0,scale);
    drawWildSandTile(pen,d,wx,wy,x0,y0,scale);
    if(d.wildLands&&!d.activeRoom&&arloCottageWaterVisualAt(wx+16,wy+16,24)){
     // Lock the final dry profile to the same 2px geometry as water; old
     // 16px floors and legacy coast masks cannot leave holes on the beach.
     for(let py=wy;py<wy+32;py+=2)for(let px=wx;px<wx+32;px+=2){
      const sx=px+1,sy=py+1,m=arloCottageTerrainMargin(sx,sy);
      if(m===null||m<0||m>46+9*Math.sin(sx*.021+sy*.027)||wildLandsSurfaceAt(d,sx,sy)!=='grass')continue;
      pen.fillStyle=wildSandTone(sx,sy);
      pen.fillRect((px-x0)/scale,(py-y0)/scale,2/scale,2/scale);
      const grain=wildHash(px,py);
      if(grain<.023||grain>.967){pen.fillStyle=grain<.023?'#aa9873':'#e9d5ac';pen.fillRect((px-x0)/scale,(py-y0)/scale,2/scale,2/scale);}
     }
    }
    if(d.wildLands&&!d.activeRoom&&landKind(wx+16,wy+16))paintWildTerrainTransition(pen,wx,wy,x0,y0,scale,landKind);
    drawNorthDesertTile(pen,d,wx,wy,x0,y0,scale);
    if(!d.activeRoom&&tideglassIntersects(wx,wy,wx+32,wy+32))drawTideglassGroundTile(pen,wx,wy,x0,y0,scale);
   }
   if(t.wildFloorChunks.size>=80)t.wildFloorChunks.delete(t.wildFloorChunks.keys().next().value);t.wildFloorChunks.set(key,canvas);
  }
  c.imageSmoothingEnabled=false;c.drawImage(canvas,cx*chunkSize,cy*chunkSize,chunkSize,chunkSize);
 }
 }
 if(refineBank&&g&&!d.activeRoom)drawCastleBankFloor(c,bounds);
 if(g&&!far&&!d.activeRoom){
  const requestedChunks=new Map(),coastalBanks=[],freshBanks=[];
  // Give moving cameras a margin so they don't discard wave geometry
  // whenever either edge crosses a tile. The camera still clips the result.
  // Split panes share a drawing context but visit different coastlines.
  const view=waterViews.get(viewOwner);
  if(view?.design===d&&view.left<=bounds.left&&view.top<=bounds.top&&
    view.left+view.width>=bounds.right&&view.top+view.height>=bounds.bottom&&
    view.width-(bounds.right-bounds.left)<384&&view.height-(bounds.bottom-bounds.top)<384){
   if(view.layers.wet)return ()=>drawWildWater(c,g,view.area,view.layers);
   return;
  }
  const pad=(t.viewZoom||1)>=.75?128:32;
  const left=Math.floor(bounds.left/32)*32-pad,top=Math.floor(bounds.top/32)*32-pad;
  const width=Math.ceil(bounds.right/32)*32+pad-left,height=Math.ceil(bounds.bottom/32)*32+pad-top;
  let wet=null,ocean=null,inland=null,lake=null,lagoon=null,coastalShallows=null,shadowShallows=null;
  const freshShallows=new Path2D(),shelf=[],brackish=[],starfish=[];
  for(let y=top;y<top+height;y+=32)for(let x=left;x<left+width;x+=32){
   const mask=wildWaterTileMask(x,y,d,t,requestedChunks);
   if(!mask)continue;
   (wet??=new WaterCoverage()).addRuns(mask.wetRuns);
   if(mask.hasShallow)(shadowShallows??=new WaterCoverage()).addRuns(mask.shallowRuns);
   mask.lagoon??=Boolean(mermaidLagoonWaterTone(mask.sampleX,mask.sampleY));
   if(mask.lagoon){
    (lagoon??=new Path2D()).addPath(mask.wet);
    // Continue the shallow shelf under the translucent part of the outlet.
    if(mask.hasShallow&&mermaidLagoonWaterOpacity(x+32)<1){
     (coastalShallows??=new WaterCoverage()).addRuns(mask.shallowRuns);
     (mask.shelf??=wildCoastShelf(x,y)).forEach((band,index)=>(shelf[index]??=new Path2D()).addPath(band));
    }
    if(mask.shore.length)freshBanks.push(mask.shore);
    continue;
   }
   mask.lake??=eastWoodlandLakeDepth(mask.sampleX,mask.sampleY)>=0;
   if(mask.lake){
    (lake??=new Path2D()).addPath(mask.wet);
    if(mask.shore.length)freshBanks.push(mask.shore);
    continue;
   }
   if(mask.brackish===undefined)mask.brackish=brackishWaterBands(x,y,mask);
   if(mask.brackish){
    const {bands,wetBanks,oceanShore,freshShore}=mask.brackish;
    bands.forEach((band,index)=>(brackish[index]??=new Path2D()).addPath(band));
    if(oceanShore.length)coastalBanks.push(oceanShore);
    if(freshShore.length)freshBanks.push(freshShore);
    if(mask.hasShallow){
     (coastalShallows??=new WaterCoverage()).addPath(wetBanks);
     (mask.shelf??=wildCoastShelf(x,y)).forEach((band,index)=>(shelf[index]??=new Path2D()).addPath(band));
    }
    continue;
   }
   const mouth=splitRiverMouth(mask);
   if(mouth){
    (ocean??=new WaterCoverage()).addPath(mouth.ocean);
    (inland??=new Path2D()).addPath(mouth.fresh);
    freshShallows.addPath(mouth.freshShallows);
    if(mouth.oceanShore.length)coastalBanks.push(mouth.oceanShore);
    if(mouth.freshShore.length)freshBanks.push(mouth.freshShore);
    if(mask.hasShallow){
     (coastalShallows??=new WaterCoverage()).addPath(mouth.oceanShallows);
     (mask.shelf??=wildCoastShelf(x,y)).forEach((band,index)=>(shelf[index]??=new Path2D()).addPath(band));
    }
    continue;
   }
   mask.ocean??=wildOceanAt(mask.sampleX,mask.sampleY);
   if(mask.ocean){
    (ocean??=new WaterCoverage()).addRuns(mask.wetRuns);
    if(mask.shore.length)coastalBanks.push(mask.shore);
    if(!mask.hasShallow)continue;
    // Cache an accepted bed decoration along with actual native shallow runs.
    if(mask.starfishSeed!==g.seed||mask.starfish===undefined){
     mask.starfishSeed=g.seed;
     mask.starfish=shoreStarfishAt(x,y,g.seed,(px,py)=>
      mask.shallowRuns.some(([u,v,w,h])=>px>=u&&px<u+w&&py>=v&&py<v+h)&&
      wildOceanAt(px,py)&&coastalDepth(px,py)>.13&&coastalDepth(px,py)<.67);
    }
    if(mask.starfish)starfish.push(mask.starfish);
    (coastalShallows??=new WaterCoverage()).addRuns(mask.shallowRuns);
    (mask.shelf??=wildCoastShelf(x,y)).forEach((band,index)=>(shelf[index]??=new Path2D()).addPath(band));
   }else{
    (inland??=new Path2D()).addPath(mask.wet);
    if(mask.shore.length)freshBanks.push(mask.shore);
    if(mask.hasShallow)freshShallows.addPath(mask.shallow);
   }
  }
  wet=wet?.finish();ocean=ocean?.finish();coastalShallows=coastalShallows?.finish();shadowShallows=shadowShallows?.finish();
  const area={left,top,width,height};
  const layers={wet,ocean,inland,lake,lagoon,coastalShallows,freshShallows,shelf,coastalBanks,freshBanks,brackish,starfish,shadowShallows};
  waterViews.set(viewOwner,{design:d,...area,area,layers});
  if(wet)return ()=>drawWildWater(c,g,area,layers);
 }
}
export function wildLandsProps(t,bounds){
 const native=nativeWildProps(t,bounds),home=!t.design.activeRoom&&wildHomestead(t.design);
 return home?[...native,...home.trees.filter(tree=>visiblePoint(bounds,tree,tree.size+80)&&railwayTreeClear(t,tree))]:native;
}
function visiblePoint(bounds,p,r=500){return p.x>bounds.left-r&&p.x<bounds.right+r&&p.y>bounds.top-r&&p.y<bounds.bottom+r;}
export function drawWildLandsCrossings(c,d,bounds){
 if(!d.wildLands||d.activeRoom)return;
 for(const b of WILD_BRIDGES){
  const apron=b.id==='bayou'?20:12;
  if(!visiblePoint(bounds,b,Math.max(b.w,b.h)/2+apron))continue;
  drawWildLandsCrossing(c,b);
 }
}
export function drawWildLandsCrossing(c,b){
 paintWildFootbridge(c,b);
}
function cemeteryPier(c,x,y){
 const block=(u,v,w,h,color)=>rect(c,x+u,y+v,w,h,color);
 block(-15,-3,31,6,'#19272b66');
 block(-11,-61,22,60,'#243037');
 for(let i=0;i<5;i++){
  const v=-59+i*11;
  block(-9,v,18,10,i%2?'#626b63':'#58645e');
  block(-9,v,2,10,'#92937a');block(4,v,5,10,'#404d4b');
  block(-7,v,10,1,'#7c8573');
 }
 for(const v of [-65,-8]){
  block(-14,v,28,8,'#263336');block(-13,v,25,5,'#55615b');
  block(-13,v,24,2,'#98977d');block(7,v,5,5,'#414f4c');
 }
 // Bronze diamond plaque and a hooded amber lamp.
 block(-5,-46,10,14,'#313d3b');
 for(let i=-4;i<=4;i++)block(-4+Math.abs(i),-39+i,9-2*Math.abs(i),1,'#b89a58');
 block(-1,-41,3,5,'#544431');
 block(-7,-82,14,17,'#202b30');block(-5,-80,10,12,'#c57c3e');
 block(-4,-79,7,9,'#ffcd68');block(-3,-78,3,6,'#fff2af');
 block(0,-81,2,14,'#59462f');block(-9,-83,18,3,'#202c30');
 block(-6,-86,12,3,'#404f4b');block(-3,-89,6,3,'#657568');
 block(-1,-92,2,3,'#c1a96c');
}
export function drawCemeteryFence(c,bounds,t){
 const tracks=[t.route,...(t.otherRoutes||[])].filter(Boolean);
 const points=REGION_SHAPES.graveyard.map(([x,y])=>({x:x*16000,y:y*9600}));
 const piers=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],length=Math.hypot(a.x-b.x,a.y-b.y);
  const at=z=>({x:Math.round(a.x+(b.x-a.x)*z/length),y:Math.round(a.y+(b.y-a.y)*z/length)});
  const gap=z=>Math.abs(z-length/2)<150;
  for(let z=0;z<length;z+=55){
   if(gap(z))continue;
   const p=at(z),end=Math.min(z+55,length),q=at(end);
   if(!visiblePoint(bounds,p,140))continue;
   // Leave the outer ironwork open in line with the north flagstone walk.
   if(i===0&&p.x<2450&&q.x>2350)continue;
   // Cover the whole panel, including the high lamp piers.
   if(tracks.some(route=>nearestTrainTrack(route,(p.x+q.x)/2,(p.y+q.y)/2).distance<164))continue;
   if(z>0&&gap(z-55))piers.push(p);
   if(end<length&&gap(end))piers.push(q);
   const span=Math.max(Math.abs(q.x-p.x),Math.abs(q.y-p.y));
   // Stair-step both rails along the same slope, even on steep returns.
   for(let j=0;j<span;j+=2){
    const {x,y}=at(z+(end-z)*j/span);
    for(const h of [12,36]){
     rect(c,x-1,y-h,3,4,'#1e2a30');rect(c,x-1,y-h,3,1,'#68766a');
    }
   }
   const count=Math.max(2,Math.round(Math.abs(q.x-p.x)/11));
   for(let j=0;j<count;j++){
    const {x,y}=at(z+(end-z)*j/count),h=j?44:52;
    rect(c,x-4,y-2,10,3,'#18262855');
    rect(c,x-(j?1:3),y-h,j?3:6,h,'#1d292f');
    rect(c,x-(j?1:2),y-h,1,h-3,'#50615b');
    if(!j){
     rect(c,x-5,y-6,10,6,'#303f40');rect(c,x-5,y-6,10,2,'#677362');
     rect(c,x-5,y-48,10,4,'#273337');rect(c,x-4,y-48,8,2,'#99845a');
    }
    rect(c,x-3,y-h,7,3,'#253337');rect(c,x-2,y-h-3,5,4,'#364748');
    rect(c,x-1,y-h-6,3,5,'#435551');rect(c,x-1,y-h-5,1,5,'#89917b');
   }
  }
 }
 for(const p of piers)cemeteryPier(c,p.x,p.y);
}
function brokenCache(c,t,site){
 if(!t.wildExploration?.opened.has('broken:'+site.id))return false;
 c.save();
 for(let i=0;i<12;i++){
  c.fillStyle=['#503728','#a77d4d','#cfad6d'][i%3];
  c.fillRect(site.x-14+i*17%29,site.y-6+i*7%13,3+i%5,2);
 }
 c.restore();return true;
}
const frozenExplorerCache=WILD_LANDS_SITES.find(s=>s.id==='frost-cache');
export function frozenExplorerCacheSubject(t,visible){
 if(!t.design.wildLands||t.wildLandsOverview||!wildSiteVisible(t.design,frozenExplorerCache)||!visible(frozenExplorerCache,140))return null;
 return {frozenExplorerCache:true,depth:frozenExplorerCache.y+6};
}
export function drawFrozenExplorerCache(c,t){
 const {x,y,name,id}=frozenExplorerCache;
 if(brokenCache(c,t,frozenExplorerCache))return;
 drawIceChest(c,x,y,t.wildExploration?.opened.has(id),.9);
 if((t.viewZoom||1)>.25){c.fillStyle='#ded5b2';c.font='11px system-ui';c.textAlign='center';c.fillText(name,x,y-100);c.textAlign='left';}
}
export function veilGlaiveChestSubject(t,visible){
 if(!t.design.wildLands||t.wildLandsOverview||!wildSiteVisible(t.design,VEIL_GLAIVE_CHEST)||!visible(VEIL_GLAIVE_CHEST,80))return null;
 return {veilGlaiveChest:true,depth:VEIL_GLAIVE_CHEST.y+5};
}
export function drawVeilGlaiveChest(c,t){
 const {x,y,id}=VEIL_GLAIVE_CHEST;
 if(brokenCache(c,t,VEIL_GLAIVE_CHEST))return;
 drawVeilkeeperChest(c,x,y,t.wildExploration?.opened.has(id));
}
export function drawWildSiteChest(c,t,site,scale=site.chestScale??.35){
 if(brokenCache(c,t,site))return false;
 const {x,y}=site;
 const opened=t.wildExploration?.opened.has(site.id);
 c.save();c.translate(x,y-(site.id==='jade-court'?rainwheelHeight(t.design,x,y):0));
 if(site===FERN_GLADE){
  rect(c,-12,1,25,5,'#23332077');rect(c,-9,6,19,1,'#23332055');
 }
 if(caches[site.id])drawCache(c,t,site,opened);
 else{c.scale(scale,scale);drawStarterChest(c,{x:0,y:0},opened?1:0);}
 c.restore();
 return true;
}
import {drawCampsite} from './wild-campsite.mjs';
function drawExplorationSites(c,t,bounds,depthSortedCache=false,g=null){
 for(const site of WILD_LANDS_SITES){if(!wildSiteVisible(t.design,site)||!visiblePoint(bounds,site,500))continue;const x=site.x,y=site.y;
  if(!site.item){
   if((t.viewZoom||1)<.12&&!site.id.startsWith('forest-')&&site.id!=='forbidden-forest'){
    if(site===WILD_SLIME_HOLLOW)drawMossbellMapMark(c);
    if(site===MOONVEIL_CIRCLE)drawMoonveilMapMark(c);
    c.save();c.font='bold 162px system-ui';c.textAlign='center';c.strokeStyle='#273a2e';c.lineWidth=62;
    c.strokeText(site.name,x,y-235);c.fillStyle='#f1daa2';c.fillText(site.name,x,y-235);c.restore();
   }
   continue;
  }
  if(site.kind==='boardwalk'){rect(c,x-220,y-160,440,320,'#716448');for(let i=-210;i<220;i+=20)rect(c,x+i,y-156,3,312,'#a38b61');}
  if(site.kind==='stones')for(let i=0;i<7;i++){const a=i*Math.PI*2/7,px=x+Math.cos(a)*190,py=y+Math.sin(a)*150;const kind=site.room==='shadow'?'veil_stone':site.room?'limestone_shelf':'ice_rock';drawProp(c,{kind,x:px,y:py,rootY:py,size:55,...(site.room?{realm:site.room}:{}),variant:i%4,procedural:true},t.time,{environment:'ice',generatedEnvironment:'ice',phase:'play',scenery:[]},{dynamicShadows:true});}
  if(site===FERN_GLADE){
   if(depthSortedCache)continue;
   drawFernGladeGround(c,t.time);drawSunstone(c,t.time,g);
  }else if(site.id==='driftwood'){
   drawCampsite(c,{x:x-68,y:y-4,seed:42},t.time,{},false,'tent',1);
   drawCampsite(c,{x:x-68,y:y-4,seed:42},t.time,{},false,'log',0);
  }else if(site.kind==='camp'){const cx=site.campX??x,cy=site.campY??y;rect(c,cx-110,cy-85,80,55,'#4d6041');for(let i=0;i<4;i++)rect(c,cx-105+i*18,cy-90-i%2*8,20,12,'#a49970');rect(c,cx+100,cy-15,100,18,'#6f553b');rect(c,cx+112,cy-12,85,3,'#ad8b59');}
  if(site===frozenExplorerCache){if(!depthSortedCache)drawFrozenExplorerCache(c,t);continue;}
  if(site===VEIL_GLAIVE_CHEST){if(!depthSortedCache)drawVeilGlaiveChest(c,t);continue;}
  if(site.kind==='reedwatch'&&depthSortedCache)continue;
  if(!drawWildSiteChest(c,t,site))continue;
  if(site.id!=='jade-court'&&(t.viewZoom||1)>.25){c.fillStyle='#ded5b2';c.font='11px system-ui';c.textAlign='center';c.fillText(site.name,x,y-(site.kind==='graves'?142:100));c.textAlign='left';}
 }
}
function drawMoonveilMapMark(c){
 const {x,y}=MOONVEIL_CIRCLE;
 rect(c,x-100,y-67,200,139,'#394239');
 for(const [dx,dy] of [[0,-58],[-72,-16],[72,-16],[-45,45],[45,45]])
  rect(c,x+dx-18,y+dy-18,36,36,'#d5b7e7');
}
function drawMossbellMapMark(c){
 const {x,y}=WILD_SLIME_HOLLOW;
 rect(c,x-98,y-57,196,122,'#354934');
 rect(c,x-65,y-80,130,124,'#e6c98b');
 rect(c,x-31,y-50,62,61,'#67553b');
}
export function drawWildLandsLandmarks(c,t,bounds,g=null,twilight=!!g&&inTwilightReality(g)){
 const d=t.design;if(!d.activeRoom){if(!g)drawWildLandsCrossings(c,d,bounds);drawCemeteryFence(c,bounds,t);}if(d.activeRoom){
  if(!g)drawWildLandsGatePortals(c,t,bounds,twilight);drawExplorationSites(c,t,bounds,!!g&&(t.viewZoom||1)>=.3&&!t.wildLandsOverview,g);return;
 }
 if(g&&(t.viewZoom||1)>=.26){
  drawJungleApproachGround(c,bounds);
  drawWildStationVerge(c,t,bounds);
 }
 if((t.viewZoom||1)<.3&&railwayStream(t)){const image=streamImage(t,'landmarks','landmarks:'+(t.destructionRevision||0),{size:1200,height:720,span:d.width,x:0,y:0,damaged:t.damagedBuildings||[]},40);if(image)c.drawImage(image,0,0,d.width,d.height);}else drawWildBuildingGround(c,d,bounds,g);
 drawExplorationSites(c,t,bounds,!!g&&(t.viewZoom||1)>=.3&&!t.wildLandsOverview,g);
 if(!g)drawWildLandsGatePortals(c,t,bounds,twilight);
}
export const WILD_TRAVEL_PORTAL_SCALE=1.55;
function paintWildTravelGate(c,at,time,color,scale=WILD_TRAVEL_PORTAL_SCALE){c.save();c.translate(at.x,at.y);c.scale(scale,scale);drawPortal(c,{x:0,y:0,color,closing:null},time,'');c.restore();}
export function drawWildLandsGatePortals(c,t,bounds,twilight,sorted=false){
 const d=t.design;
 if(d.activeRoom){
  if(d.activeRoom===DEN||d.activeRoom==='skull-cove'||d.activeRoom==='lagoon-waterfall-grotto')return;
  paintWildTravelGate(c,WILD_LANDS_EXIT,t.time,d.activeRoom==='shadow'?'#aa55ff':'#66c6d7',d.activeRoom==='caverns'?WILD_TRAVEL_PORTAL_SCALE:1);
  return;
 }
 for(const gate of WILD_LANDS_GATES){if(gate.id===HOLLOW_ROOM||twilight&&gate.id==='shadow'||gate.x<bounds.left-200||gate.x>bounds.right+200||gate.y<bounds.top-200||gate.y>bounds.bottom+200)continue;
  if(gate.id===DEN){if(!sorted)drawDenGate(c,gate.x,gate.y);continue;}
  paintWildTravelGate(c,gate,t.time,gate.id==='shadow'?'#aa55ff':'#66c6d7');
  c.save();c.font='14px system-ui';c.fillStyle='#ead9b0';c.textAlign='center';c.fillText(gate.name,gate.x,gate.y+30);c.restore();
 }
}
export function drawWildLandsMap(c,t,x,y,w,h,twilight=false){
 c.imageSmoothingEnabled=false;
 const image=miniLayer(t);
 if(image)c.drawImage(twilight?twilightMinimapTerrain(image):image,x,y,w,h);
 // Prior packaged world previews do not yet contain this new region. Draw
 // the modest authored marker while the real updated map worker streams.
 if(t.forestMapPreviewOverride){const d=t.design,top=wildLandsTop(d);c.save();c.translate(x,y);c.scale(w/d.width,h/(d.height-top));c.translate(0,-top);paintForbiddenForestMap(c,false,twilight);c.restore();}
}
