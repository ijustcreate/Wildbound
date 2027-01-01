import {drawShoreRockFoam} from './shore-rock-foam.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {paintPixelCaustics} from './pixel-water-atmosphere.mjs';
import {drawDirectionalOceanCrests,OCEAN_SWELL} from './ocean-swell.mjs';
import {olthoiIslandMargin} from './olthoi-island-layout.mjs';

import {beats} from './pixel-beats.mjs';
import {drawShoreStarfish} from './shore-starfish-art.mjs';
import {fillStrips,washColors,oceanWashPaths} from './ocean-wash.mjs';
import {bankRibbon,prepareBankRun,paintBankRun,touchesBlock,bankViewport} from './rendering/railway/bank-geometry.mjs';
import {brinebellAt,harborDepth,arloCottageSaltwater,arloCottageVisualDepth,arloCottageWaterVisualAt} from './brinebell-layout.mjs';
import {drawWaterSurface,waterShaderStatus} from './water-surface.mjs';
import {EAST_WOODLAND_LAKE_BOUNDS,eastWoodlandLakeDepth,wildLandsCoastDistance,wildLandsOpenOcean,wildLandsRiverDistance} from './wild-lands-geography.mjs';
import {tideglassEdge,tideglassLagoonAt} from './tideglass-layout.mjs';
import {greywakeShoreDepth} from './wild-mountain-shore.mjs';
import {wildHash} from './wild-lands-world.mjs';
import {MERMAID_LAGOON_BOUNDS,mermaidLagoonWaterOpacity,mermaidLagoonWaterTone,mermaidLagoonDepth} from './wild-mermaid-lagoon.mjs';
import {skullRockShoreDepth} from './wild-skull-rock.mjs';

const shelfColors=['#f2d7a0e8','#e4d4a4b8','#c1d7ac93','#96c6ac69','#82bbaa42','#75b5aa22'];
const oceanTint='#6ba9a375';
const cellSize=4;
const causticPatterns=new WeakMap();
const waterBottoms=new WeakMap();
const shelfRasters=new WeakMap();
function drawShelf(c,area,shelf){
 // Every shelf cell is a solid 4x4 square aligned to the water tile grid.
 const {left,top,width,height}=area;
 if(!shelf.length)return;
 let raster=shelfRasters.get(shelf);
 if(!raster){
  raster=document.createElement('canvas');
  raster.width=width/cellSize;raster.height=height/cellSize;
  const pen=raster.getContext('2d');
  pen.scale(1/cellSize,1/cellSize);pen.translate(-left,-top);
  fillStrips(pen,shelf,shelfColors);
  shelfRasters.set(shelf,raster);
 }
 c.imageSmoothingEnabled=false;
 c.drawImage(raster,left,top,width,height);
}
const freshwaterBankPaths=new WeakMap();
let causticTexture;

export function wildOceanAt(x,y){
 const arlo=arloCottageSaltwater(x,y);if(arlo!==null)return arlo;
 // The saltwater shelf on the west of Greyhaven overlaps the old
 // mainland outline. Follow the inlet down to the woodland boundary.
 if(x>15200&&x<15650&&y>3420&&y<4450&&tideglassEdge(x,y)<0)return true;
 // The rendered edge has up to nine pixels of coastal scalloping.
 return brinebellAt(x,y)||wildLandsOpenOcean(x,y)&&!tideglassLagoonAt(x,y,10);
}

const soften=u=>{const t=Math.max(0,Math.min(1,u));return t*t*(3-2*t);};
// Signed distance lets the same surface texture flow from inland green
// through the mouth and into the blue sea. Narrow the plume at the banks.
export function estuarySalinity(x,y,river=wildLandsRiverDistance(x,y)){
 const sea=wildOceanAt(x,y),distance=wildLandsCoastDistance(x,y);
 const grain=5*Math.sin(x*.081+y*.026)+8*Math.sin(x*.033-y*.044);
 const channel=soften((222-river)/65);
 const mix=soften((110+(sea?distance:-distance)+grain)/262);
 return (sea?1:0)*(1-channel)+channel*mix;
}
const estuaryTints=Array.from({length:33},(_,i)=>{
 const t=i/32;
 return 'rgba('+Math.round(110-3*t)+','+Math.round(128+41*t)+','+Math.round(95+68*t)+','+(206-89*t)/255+')';
});
export function brackishWaterBands(x,y,mask){
 if(arloCottageWaterVisualAt(x+16,y+16,32))return null;
 if(wildLandsRiverDistance(x+16,y+16)>249||wildLandsCoastDistance(x+16,y+16)>202||tideglassLagoonAt(x+16,y+16,48))return null;
 const bands=[],wetBanks=new Path2D();
 for(let row=y;row<y+32;row+=2)for(let col=x;col<x+32;col+=2){
  const river=wildLandsRiverDistance(col+1,row+1);
  const amount=Math.round(estuarySalinity(col+1,row+1,river)*32);
  (bands[amount]??=new Path2D()).rect(col,row,2,2);
  if(!mask.shallowRuns.some(([u,v,w,h])=>col>=u&&row>=v&&col<u+w&&row<v+h))continue;
  const shoreDistance=wildLandsCoastDistance(col,row);
  // Continue the facing shore's surf across the outer brackish tiles.
  const channel=col>15000&&row>2600&&row<3300;
  const opposite=channel?soften((shoreDistance-90)/82):0;
  if(wildOceanAt(col+1,row+1)&&river>(1-opposite)*(164+Math.min(51,shoreDistance*.48)+5*Math.sin(row*.12)+3*Math.cos(col*.17)))wetBanks.rect(col,row,2,2);

 }
 return {bands,wetBanks,oceanShore:mask.shore.filter(([x,y])=>wildOceanAt(x,y)),
  freshShore:mask.shore.filter(([x,y])=>!wildOceanAt(x,y))};
}

function originalCoastalDepth(x,y){
 const harbor=harborDepth(x,y);
 if(harbor!==null)return harbor;
 const skull=skullRockShoreDepth(x,y);
 if(skull!==null)return skull;
 const greywake=greywakeShoreDepth(x,y);
 if(greywake!==null)return greywake;
 const eastern=-tideglassEdge(x,y);
 // Where the opposing shallows cover the mainland, the old coast
 // line runs down the middle of the water. Fade out its sand band.
 if(x>15200&&x<15650&&y>3420&&y<4450&&eastern>=0){
  const west=wildLandsCoastDistance(x,y)/110;
  const reach=soften((y-3450)/270)*soften((4450-y)/180);
  return Math.min(west+reach,eastern/90);
 }
 const river=wildLandsRiverDistance(x,y);
 const coast=Math.hypot(wildLandsCoastDistance(x,y),Math.max(0,219-river)*2.03)/110;
 return eastern>=-24?Math.min(coast,eastern/90):coast;
}

export function coastalDepth(x,y){return arloCottageVisualDepth(x,y,originalCoastalDepth(x,y));}

// Cached only on the swell's coarse lattice: real coastal depth plus
// upstream open-water fetch. Islands and bay headlands damp NW swell.
export function oceanSwellGeography(x,y){
 const margin=olthoiIslandMargin(x,y),isletDepth=Number.isFinite(margin)?Math.max(0,-margin/112):1;
 const open=(x,y)=>wildOceanAt(x,y)&&olthoiIslandMargin(x,y)<0;
 const depth=open(x,y)?Math.max(0,Math.min(1,coastalDepth(x,y),isletDepth)):0;
 const {x:dx,y:dy}=OCEAN_SWELL;
 let exposure=0;
 for(const distance of [100,250,460])if(open(x-dx*distance,y-dy*distance))exposure++;
 return {depth,exposure:exposure/3};
}
function oceanWeatherStrength(g){
 const w=g.weather;if(!w)return 0;
 const storm=['monsoon','thunderstorm','rainstorm','storm','rain'].includes(w.type);
 return storm?Math.min(1,Math.max(.25,(Number(w.intensity)||1)*.50)):0;
}

// The shallow mask supplied by the native terrain painter clips these tint bands.
export function wildCoastShelf(x,y){
 const bands=new Array(shelfColors.length);
 for(let py=y;py<y+32;py+=cellSize)for(let px=x;px<x+32;px+=cellSize){
  const cx=px+cellSize/2,cy=py+cellSize/2;
  const grain=(wildHash(px,py)-.5)*.075+Math.sin(cx*.077+cy*.125)*.037;
  const index=Math.max(0,Math.min(bands.length-1,Math.floor((coastalDepth(cx,cy)+grain)*bands.length)));
  const band=bands[index]??=new Path2D();
  band.rect(px,py,cellSize,cellSize);
 }
 return bands;
}

function createCausticTexture(){
 const size=120,cells=12;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const c=canvas.getContext('2d'),pixels=c.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  const xx=u*cells+.23*Math.sin(v*Math.PI*4)+.12*Math.cos((u+v)*Math.PI*6);
  const yy=v*cells+.16*Math.cos(u*Math.PI*4)+.15*Math.sin((u-v)*Math.PI*8);
  const col=Math.floor(xx),row=Math.floor(yy);
  let first=Infinity,second=Infinity;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const cx=col+dx,cy=row+dy,hx=(cx+cells)%cells,hy=(cy+cells)%cells;
   const rx=cx+.17+wildHash(hx+15,hy+13)*.66-xx;
   const ry=cy+.17+wildHash(hx+37,hy+51)*.66-yy;
   const range=rx*rx+ry*ry;
   if(range<first){second=first;first=range;}
   else second=Math.min(second,range);
  }
  const ridge=Math.max(0,1-(second-first)/.23);
  const i=(y*size+x)*4;
  pixels.data[i]=255;
  pixels.data[i+1]=248;
  pixels.data[i+2]=198;
  pixels.data[i+3]=Math.round(ridge*ridge*(57+45*wildHash(x,y)));
 }
 c.putImageData(pixels,0,0);
 return canvas;
}

function drawCoastalCaustics(c,area,time,quality){
 if(quality.water&&paintPixelCaustics(c,area,time,{strength:quality.water>1?.78:.60,scale:3,quality}))return;
 causticTexture??=createCausticTexture();
 let pattern=causticPatterns.get(c);
 if(!pattern){pattern=c.createPattern(causticTexture,'repeat');causticPatterns.set(c,pattern);}
 const {left,top,width,height}=area;
 c.imageSmoothingEnabled=false;
 c.fillStyle=pattern;
 c.globalAlpha*=.8+.2*Math.sin(time*.96);
 pattern.setTransform({a:2,d:2,e:Math.floor(time*2.1)%240,f:Math.floor(time*1.2)%240});
 c.fillRect(left,top,width,height);
}

function drawWaterGlints(c,area,wet,time,ocean){
 const {left,top,width,height}=area,path=new Path2D();
 const spacing=ocean?40:53;
 for(let y=Math.floor(top/spacing)*spacing;y<top+height;y+=spacing){
  for(let x=Math.floor(left/spacing)*spacing;x<left+width;x+=spacing){
   const seed=wildHash(x,y),swell=Math.sin(time*(ocean?.78:1.14)+seed*24);
   if(swell<(ocean?.54:.67))continue;
   const px=Math.round(x+seed*30+Math.sin(time*.68+seed*25)*3);
   const py=Math.round(y+wildHash(x+3,y+9)*36+Math.sin(time*.52+seed*13)*2);
   const length=Math.round((ocean?16:12)*swell*seed+4);
   path.rect(px,py,length,1);
   if(seed>.86)path.rect(px+4,py-1,Math.max(2,Math.round(length*.48)),1);
  }
 }
 c.save();
 c.clip(wet);
 c.fillStyle=ocean?'#f2f6d56c':'#eeead083';
 c.fill(path);
 c.restore();
}

// Cache neighbourhoods across tile boundaries. Smoothing the position and
// normal together keeps the wash attached on diagonal and curved beaches.
const oceanContours=new WeakMap();
export function oceanWashStats(c){
 const view=oceanContours.get(c);
 return view&&{samples:view.points.length,width:view.raster?.width,height:view.raster?.height,
  local:view.local||0,worker:view.worker||0};
}
function oceanContour(c,tiles){
 const saved=oceanContours.get(c);
 if(saved&&tiles.length===saved.tiles.length&&tiles.every((v,i)=>v===saved.tiles[i]))return saved.points;
 if(saved){
  saved.retired=true;
  saved.bitmap?.close();
  saved.ready?.bitmap.close();
 }
 const samples=tiles.flat(),at=new Map(samples.map(p=>[p[0]+p[1]*65536,p]));
 const points=samples.map(([x,y,nx,ny])=>{
  let sx=0,sy=0,dx=0,dy=0,total=0;
  for(let i=-6;i<=6;i+=2)for(let j=-6;j<=6;j+=2){
   const neighbour=at.get(x+i+(y+j)*65536);
   if(!neighbour||neighbour[2]*nx+neighbour[3]*ny<.45)continue;
   const w=1/(8+i*i+j*j);
   sx+=w*neighbour[0];sy+=w*neighbour[1];dx+=w*neighbour[2];dy+=w*neighbour[3];total+=w;
  }
  const length=Math.hypot(dx,dy)||1;
  return {x:sx/total,y:sy/total,nx:dx/length,ny:dy/length,grain:wildHash(x,y)};
 });
 for(let i=0;i<samples.length;i++)at.set(samples[i][0]+samples[i][1]*65536,points[i]);
 for(const [k,p] of points.entries()){
  const [x,y]=samples[k];let best=-Infinity;
  for(let i=-4;i<=4;i+=2)for(let j=-4;j<=4;j+=2){
   const q=at.get(x+i+(y+j)*65536),along=j*p.nx-i*p.ny;
   if(!q||along<1||p.nx*q.nx+p.ny*q.ny<.55)continue;
   const score=along/Math.hypot(i,j)-along*.13;
   if(score>best){p.next=q;best=score;}
  }
 }
 oceanContours.set(c,{tiles,points});return points;
}
function washRaster(points){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const {x,y} of points){
  left=Math.min(left,x);right=Math.max(right,x);
  top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 // The outermost ripple reaches 34 + 6 * 1.5 + 1.4 pixels.
 left=Math.floor(left)-48;top=Math.floor(top)-48;
 const width=Math.ceil(right)+48-left,height=Math.ceil(bottom)+48-top;
 if(!points.length||width*height>2000000||width>4096||height>4096)return null;
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const pen=canvas.getContext('2d',{willReadFrequently:true});
 pen.translate(-left,-top);
 return {canvas,pen,left,top,width,height};
}
// Keep one wave tick in flight. If a slow render crosses a tick boundary,
// consume the finished image before asking for the next one. Avoid doing
// the worker's job twice when the game is already catching up.
let washWorker,busy=false,workerContour;
function prepareWash(contour,frame){
 if(busy||washWorker===null||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return;
 try{
  washWorker??=new Worker(new URL('./ocean-wash-worker.mjs',import.meta.url),{type:'module'});
  const {left,top,width,height}=contour.raster;
  let geometry;
  if(workerContour!==contour){
   const indices=new Map(contour.points.map((p,i)=>[p,i]));
   const samples=contour.points.map(({x,y,nx,ny,grain,next})=>({x,y,nx,ny,grain,next:indices.get(next)}));
   geometry={samples,left,top,width,height};
   workerContour=contour;
  }
  washWorker.onmessage=({data})=>{
   busy=false;
   if(!contour.retired&&data.frame>contour.paintedFrame){
    contour.ready?.bitmap.close();
    contour.ready=data;
   }
   else data.bitmap.close();
  };
  washWorker.onerror=stopWashWorker;
  washWorker.postMessage({frame,geometry});
  busy=true;
 }catch{stopWashWorker();}
}
function stopWashWorker(){
 washWorker?.terminate();washWorker=null;workerContour=null;busy=false;
}
function drawOceanWash(c,tiles,time){
 const points=oceanContour(c,tiles);
 // Match freshwater timing. A new set of visible tiles replaces the contour
 // and its paths together, even within the same animation frame.
 const frame=Math.floor(time*beats.water+1e-8),contour=oceanContours.get(c);
 if(contour.frame!==frame||contour.ready?.frame===frame){
  if(contour.raster===undefined)contour.raster=washRaster(points);
  const ready=contour.ready;
  const continuous=frame>=contour.frame&&frame-contour.frame<=3;
  if(ready&&ready.frame<=frame&&frame-ready.frame<=2&&continuous){
   contour.bitmap?.close();
   contour.bitmap=ready.bitmap;
   contour.worker=(contour.worker||0)+1;
   contour.paintedFrame=ready.frame;
   contour.ready=null;
  }else if(!continuous||!contour.raster||!busy||workerContour!==contour||frame-contour.paintedFrame>2){
   contour.bitmap?.close();
   contour.bitmap=null;
   contour.ready?.bitmap.close();
   contour.ready=null;
   contour.paths=oceanWashPaths(points,frame/beats.water);
   contour.local=(contour.local||0)+1;
   contour.paintedFrame=frame;
   if(contour.raster){
    const {pen,left,top,width,height}=contour.raster;
    pen.clearRect(left,top,width,height);
    fillStrips(pen,contour.paths,washColors);
    contour.paths=null;
   }
  }
  contour.frame=frame;
  if(contour.raster)prepareWash(contour,frame+1);
 }
 if(!contour.raster)return fillStrips(c,contour.paths,washColors);
 const {canvas,left,top}=contour.raster;
 c.drawImage(contour.bitmap||canvas,left,top);
}

// Trace the two-pixel shore grid along its tangent. Both the material bands
// and the moving waterline use the same end sections, including diagonal runs.
const bankTiles=new WeakMap();
function buildBankTile(samples){
 const byPosition=new Map(samples.map(p=>[p[0]+','+p[1],p])),used=new Set(),runs=[];
 function neighbour(p,sign){
  const [x,y,nx,ny]=p;
  let best=null,score=.68;
  for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2],[2,2],[2,-2],[-2,2],[-2,-2]]){
   const tangent=sign*(dx*(-ny)+dy*nx)/Math.hypot(dx,dy);
   if(tangent<score)continue;
   const q=byPosition.get((x+dx)+','+(y+dy));
   if(!q||q[2]*nx+q[3]*ny<.90)continue;
   const rank=tangent-(dx&&dy?.055:0);
   if(rank>score){best=q;score=rank;}
  }
  return best;
 }
 function trace(first){
  let a=first,b=a;
  while(a&&!used.has(a)){
   used.add(a);b=a;
   for(let i=1;i<9;i++){
    const next=neighbour(b,1);
    if(!next||used.has(next)||a[2]*next[2]+a[3]*next[3]<.97)break;
    // Keep every intermediate sample within a pixel of the straight run.
    if(Math.abs((next[0]-a[0])*a[2]+(next[1]-a[1])*a[3])>1)break;
    used.add(next);b=next;
   }
   const next=neighbour(b,1);
   const bend=!next||b[2]*next[2]+b[3]*next[3]<.97;
   runs.push({a,b,bend});
   a=next;
  }
 }
 for(const p of samples)if(!used.has(p)&&!neighbour(p,-1))trace(p);
 for(const p of samples)if(!used.has(p))trace(p);
 const paths=Array.from({length:4},()=>new Path2D());
 for(const run of runs){
  const [x,y,nx,ny]=run.a,slope=Math.sin(x*.048+y*.069);
  const width=5+Math.round(slope*3+Math.max(0,ny)*2);
  bankRibbon(paths[0],run,-width,-.8);
  if(Math.sin(x*.195+y*.151)>-.4)bankRibbon(paths[1],run,-width-2,-width+1);
  bankRibbon(paths[2],run,.6,7+slope*2);
  bankRibbon(paths[3],run,-.9,2.4);
 }
 return {paths,runs:runs.map(prepareBankRun)};
}
const BANK_BLOCK=128;
const bankBlocks=new WeakMap();
function freshwaterBankGeometry(c,tiles){
 let views=freshwaterBankPaths.get(c);
 if(!views)freshwaterBankPaths.set(c,views=[]);
 const cached=views.find(view=>view.tiles.length===tiles.length&&view.tiles.every((tile,i)=>tile===tiles[i]));
 if(cached)return cached.blocks;
 let rasters=bankBlocks.get(c);
 if(!rasters)bankBlocks.set(c,rasters=new Map());
 const sources=new Map();
 for(const shore of tiles){
  if(!shore.length)continue;
  const x=Math.floor(shore[0][0]/32)*32,y=Math.floor(shore[0][1]/32)*32;
  // Include adjacent tiles whose bank projects over a block edge.
  for(let by=Math.floor((y-16)/BANK_BLOCK);by<=Math.floor((y+47)/BANK_BLOCK);by++)
   for(let bx=Math.floor((x-16)/BANK_BLOCK);bx<=Math.floor((x+47)/BANK_BLOCK);bx++){
    const key=bx+','+by;
    if(!sources.has(key))sources.set(key,{x:bx*BANK_BLOCK,y:by*BANK_BLOCK,tiles:[]});
    sources.get(key).tiles.push(shore);
   }
 }
 const blocks=[];
 for(const [key,source] of sources){
  let block=rasters.get(key);
  if(!block||block.tiles.length!==source.tiles.length||!block.tiles.every((tile,i)=>tile===source.tiles[i])){
   const paths=Array.from({length:4},()=>new Path2D()),runs=[];
   for(const shore of source.tiles){
    let tile=bankTiles.get(shore);
    if(!tile){tile=buildBankTile(shore);bankTiles.set(shore,tile);}
    tile.paths.forEach((path,i)=>paths[i].addPath(path));
    for(const run of tile.runs)if(touchesBlock(run,source.x,source.y,BANK_BLOCK))runs.push(run);
   }
   const canvas=document.createElement('canvas');canvas.width=canvas.height=BANK_BLOCK;
   const pen=canvas.getContext('2d');pen.translate(-source.x,-source.y);
   block={...source,paths,runs,canvas,pen};
  }
  rasters.delete(key);rasters.set(key,block);blocks.push(block);
 }
 while(rasters.size>64)rasters.delete(rasters.keys().next().value);
 // Never keep additional block canvases alive through an old camera list.
 views.length=0;views.push({tiles,blocks});return blocks;
}
function drawFreshwaterBanks(c,tiles,time){
 const frame=Math.floor(time*beats.water+1e-8),sampleTime=frame/beats.water;
 c.save();c.imageSmoothingEnabled=false;
 const view=bankViewport(c);
 for(const block of freshwaterBankGeometry(c,tiles)){
  if(view&&!touchesBlock(view,block.x,block.y,BANK_BLOCK))continue;
  if(block.frame!==frame){
   const rim=new Path2D(),ripples=new Path2D();
   for(const run of block.runs)paintBankRun(rim,ripples,run,sampleTime);
   block.pen.clearRect(block.x,block.y,BANK_BLOCK,BANK_BLOCK);
   fillStrips(block.pen,[...block.paths,rim,ripples],
    ['#b49a68d9','#8a945ec2','#344c372e','#415940a3','#eeebc5c1','#dde7bc7e']);
   block.frame=frame;
  }
  c.drawImage(block.canvas,block.x,block.y);
 }
 c.restore();
}
const woodlandLakeColors=['#a4c5ad','#91c1b4','#7cb9b8','#6aafb6','#59a3ae','#4d96a4','#438a98','#3b7f8e','#347386','#306a80'];
function woodlandLakeTone(x,y,col,row){
 const depth=eastWoodlandLakeDepth(x,y);
 const mottling=.43*Math.sin(x*.031-y*.039)+.24*Math.sin(x*.108+y*.066)+(wildHash(col,row)-.5)*.24;
 const index=Math.round(Math.min(9,Math.max(0,Math.sqrt(Math.max(0,depth)/172)*8.5+mottling)));
 return woodlandLakeColors[index];
}
// The opaque lagoon depth tint used to cover the shared surface shader.
 // Reapply only a translucent surface layer after the bottom, within the
 // existing mask. The original shader's frame and texture are already
 // cached; low-profile/software paths reuse the bounded caustic texture.
let lagoonCausticRaster;
function paintLagoonCaustics(c,g,bounds){
 const bottom=waterBottoms.get(bounds);if(!bottom)return;
 const step=4;
 if(!lagoonCausticRaster){
  causticTexture??=createCausticTexture();
  const canvas=document.createElement('canvas');canvas.width=bottom.width;canvas.height=bottom.height;
  const pen=canvas.getContext('2d'),pattern=pen.createPattern(causticTexture,'repeat');
  lagoonCausticRaster={canvas,pen,pattern,frame:-1};
 }
 const raster=lagoonCausticRaster,{canvas,pen,pattern}=raster,frame=Math.floor((g.time||0)*5);
 if(raster.frame!==frame){
  const t=frame/5;
  pen.clearRect(0,0,canvas.width,canvas.height);pen.save();
  pen.imageSmoothingEnabled=false;pen.globalAlpha=.8+.2*Math.sin(t*.96);
  pattern.setTransform({a:2/step,b:0,c:0,d:2/step,e:(Math.floor(t*2.1)%240-bounds.left)/step,f:(Math.floor(t*1.2)%240-bounds.top)/step});
  pen.fillStyle=pattern;pen.fillRect(0,0,canvas.width,canvas.height);
  pen.globalAlpha=1;pen.globalCompositeOperation='destination-in';pen.drawImage(bottom,0,0);pen.restore();
  raster.frame=frame;
 }
 c.imageSmoothingEnabled=false;
 c.drawImage(canvas,bounds.left,bounds.top,canvas.width*step,canvas.height*step);
}
// One cached low-resolution optical-depth raster, rather than clipping
// three large contour paths per view. Depth attenuates the focused light;
// the authored bottom and the caller's exact wet path exclude all dry land.
let lagoonOpticalRaster;
function drawLagoonOpticalCaustics(c,area,time,quality){
 if(!quality.water)return;
 const b=MERMAID_LAGOON_BOUNDS,bottom=waterBottoms.get(b);if(!bottom)return;
 const step=4,depthStep=12;
 if(!lagoonOpticalRaster){
  const canvas=document.createElement('canvas');canvas.width=bottom.width;canvas.height=bottom.height;
  const pen=canvas.getContext('2d'),mask=document.createElement('canvas');
  mask.width=Math.ceil((b.right-b.left)/depthStep);mask.height=Math.ceil((b.bottom-b.top)/depthStep);
  const m=mask.getContext('2d'),pixels=m.createImageData(mask.width,mask.height);
  for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++){
   const depth=mermaidLagoonDepth(b.left+(x+.5)*depthStep,b.top+(y+.5)*depthStep),i=(y*mask.width+x)*4;
   pixels.data[i+3]=depth<0||depth>=105?0:Math.round(255*Math.exp(-depth/42)*Math.min(1,(105-depth)/24));
  }
  m.putImageData(pixels,0,0);lagoonOpticalRaster={canvas,pen,mask,key:''};
 }
 const r=lagoonOpticalRaster,frame=Math.floor(time*7),key=quality.foamFrames+':'+frame;
 if(r.key!==key){
  const t=frame/7,{canvas,pen,mask}=r;
  pen.save();pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,canvas.width,canvas.height);pen.imageSmoothingEnabled=false;
  paintPixelCaustics(pen,{left:0,top:0,width:canvas.width,height:canvas.height},t,{quality,scale:.75,offsetX:-b.left/step,offsetY:-b.top/step,strength:quality.water>1?.82:.62});
  pen.globalCompositeOperation='destination-in';pen.drawImage(mask,0,0,canvas.width,canvas.height);pen.drawImage(bottom,0,0);pen.restore();r.key=key;
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(r.canvas,b.left,b.top,r.canvas.width*step,r.canvas.height*step);c.restore();
}
function drawLagoonSurface(c,g,area,mask){
 const bounds=MERMAID_LAGOON_BOUNDS;
 const left=Math.max(area.left,bounds.left),top=Math.max(area.top,bounds.top);
 const right=Math.min(area.left+area.width,bounds.right),bottom=Math.min(area.top+area.height,bounds.bottom);
 if(right<=left||bottom<=top)return;
 const width=right-left,height=bottom-top;
 c.save();c.clip(mask);
 if(waterShaderStatus()==='webgl'){
  c.save();c.globalAlpha*=.32;
  drawWaterSurface(c,g,left,top,width,height,{shallow:false,shoreRipples:false});c.restore();
  const quality=pixelLightQuality(g);
  if(quality.water)drawLagoonOpticalCaustics(c,{left,top,width,height},g.time||0,quality);
 }else{
  const quality=pixelLightQuality(g);
  if(quality.water)drawLagoonOpticalCaustics(c,{left,top,width,height},g.time||0,quality);
  else{c.globalAlpha*=.45;paintLagoonCaustics(c,g,bounds);}
 }
 c.restore();
}
function lagoonTone(x,y){
 const color=mermaidLagoonWaterTone(x,y);
 if(!color)return null;
 const alpha=Math.round(255*mermaidLagoonWaterOpacity(x));
 return alpha===255?color:color+alpha.toString(16).padStart(2,'0');
}

function drawWaterBottom(c,mask,bounds,tone){
 const {left,top,right,bottom}=bounds;
 const step=4;
 let raster=waterBottoms.get(bounds);
 if(!raster){
  raster=document.createElement('canvas');
  raster.width=Math.ceil((right-left)/step);raster.height=Math.ceil((bottom-top)/step);
  const pen=raster.getContext('2d');
  for(let row=0;row<raster.height;row++)for(let col=0;col<raster.width;col++){
   const x=left+col*step+step/2,y=top+row*step+step/2;
   const color=tone(x,y,col,row);
   if(color){pen.fillStyle=color;pen.fillRect(col,row,1,1);}
  }
  waterBottoms.set(bounds,raster);
 }
 c.save();c.clip(mask);c.imageSmoothingEnabled=false;
 c.drawImage(raster,left,top,raster.width*step,raster.height*step);
 c.restore();
}

export function drawWildWater(c,g,area,{wet,ocean,inland,lake,lagoon,coastalShallows,freshShallows,shelf,coastalBanks,freshBanks,brackish=[],starfish=[]}){
 const {left,top,width,height}=area,time=g.time||0;
 c.save();
 c.clip(wet);
 drawWaterSurface(c,g,left,top,width,height,{shallow:false,shoreRipples:false});
 c.restore();
 if(brackish.length){
  c.save();c.clip(wet);fillStrips(c,brackish,estuaryTints);c.restore();
 }
 if(ocean){
  c.fillStyle=oceanTint;
  c.fill(ocean);
  drawDirectionalOceanCrests(c,area,ocean,Math.floor(time*beats.water)/beats.water,{sample:oceanSwellGeography,weather:oceanWeatherStrength(g),quality:pixelLightQuality(g).water,portable:!!globalThis.wildboundHandheld?.enabled});
 }
 if(inland){
  c.fillStyle='#6e805fce';
  c.fill(inland);
  c.fillStyle='#9aa77c3b';
  c.fill(freshShallows);
  const quality=pixelLightQuality(g);
  if(quality.water&&freshShallows)paintPixelCaustics(c,area,time,{quality,path:freshShallows,strength:quality.water>1?.28:.19,scale:4});
  drawWaterGlints(c,area,inland,time,false);
 }
 if(lake){
  drawWaterBottom(c,lake,EAST_WOODLAND_LAKE_BOUNDS,woodlandLakeTone);
  drawWaterGlints(c,area,lake,time,false);
 }
 if(lagoon){
  c.fillStyle=oceanTint;
  c.fill(lagoon);
 }
 if(coastalShallows){
  c.save();
  c.clip(coastalShallows);
  drawShelf(c,area,shelf);
  for(const star of starfish)drawShoreStarfish(c,star);
  drawCoastalCaustics(c,area,time,pixelLightQuality(g));
  c.restore();
 }
 if(lagoon){
  drawWaterBottom(c,lagoon,MERMAID_LAGOON_BOUNDS,lagoonTone);
  drawLagoonSurface(c,g,area,lagoon);
  drawWaterGlints(c,area,lagoon,time,false);
 }

 if(!freshBanks.length&&!coastalBanks.length&&!coastalShallows)return;
 return ()=>{
  if(freshBanks.length)drawFreshwaterBanks(c,freshBanks,time);
  if(coastalBanks.length)drawOceanWash(c,coastalBanks,time);
  if(coastalBanks.length||coastalShallows){c.save();c.clip(wet);drawShoreRockFoam(c,g.trainTest?.visibleForest||g.scenery,{left,top,right:left+width,bottom:top+height},time,(x,y)=>wildOceanAt(x,y));c.restore();}
 };
}

export { drawWaterGlints };
