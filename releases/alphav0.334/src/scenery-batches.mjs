import {blackHoleVegetation,blackHoleTreeRoot} from './black-hole-wand.mjs';
import {isTallCrop} from './wheat-grass.mjs';
// Batch distant scenery in depth order. Every live subject and any tree whose
// opacity depends on a nearby actor ends a run, preserving native occlusion.
const LIMIT=28*1024*1024,BAND=256;
const overlaps=(a,b)=>a.left<=b.right&&a.right>=b.left&&a.top<=b.bottom&&a.bottom>=b.top;
function footprint(o){if(o.tree){const p=o.tree,size=p.size||90;return {left:p.x-Math.max(70,size*(p.treeVariant==='two-tier'?1.2:.85)),right:p.x+Math.max(70,size*(p.treeVariant==='two-tier'?1.2:.85)),top:p.y-Math.max(100,size*(p.treeVariant==='two-tier'?2.8:1.8),p.height||0),bottom:p.y+Math.max(40,size*.65,p.depth||0)};}const a=o.player||o.enemy||o.subject||o.car||o.owl||o.frog||o,rx=o.car?(a.length||320)+60:o.subject?220:85,above=o.car?240:o.subject?300:140,y=a.y-(a.jumpHeight||a.groundHeight||0);return {left:a.x-rx,right:a.x+rx,top:y-above,bottom:y+80};}
// The live prop painter needs the camera's scenery and the biome overrides.
// Keep snapshots local to this pass so split screens and later frames never
// see another view's scenery, lighting or clock.
export function propWorldForView(game){
 const worlds=new Map();
 return biome=>{
  let world=worlds.get(biome);
  if(!world){
   world={...game,generatedEnvironment:biome==='jungle'?'temple':biome,environment:biome};
   worlds.set(biome,world);
  }
  return world;
 };
}
// Index only busy split panes: the exact AABB test still controls every
// live-depth boundary. Wide/nonfinite queries use the original scan path.
function movingFootprints(objects){
 const boxes=objects.filter(o=>!o.tree).map(footprint);
 if(boxes.length<96)return boxes;
 const bins=new Map(),wide=[];
 for(const box of boxes){
  const lo=Math.floor(box.left/BAND),hi=Math.floor(box.right/BAND);
  if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||hi-lo>12){wide.push(box);continue;}
  for(let i=lo;i<=hi;i++){let bucket=bins.get(i);if(!bucket)bins.set(i,bucket=[]);bucket.push(box);}
 }
 return {boxes,bins,wide};
}
function touchesMovingObject(moving,o){
 if(Array.isArray(moving)){if(!moving.length)return false;const box=footprint(o);return moving.some(a=>overlaps(a,box));}
 if(!moving.boxes.length)return false;
 const box=footprint(o),lo=Math.floor(box.left/BAND),hi=Math.floor(box.right/BAND);
 if(!moving.bins||!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||hi-lo>12)
  return moving.boxes.some(a=>overlaps(a,box));
 for(const a of moving.wide)if(overlaps(a,box))return true;
 for(let i=lo;i<=hi;i++){const bucket=moving.bins.get(i);if(bucket)for(const a of bucket)if(overlaps(a,box))return true;}
 return false;
}
export function sceneryBatches(renderer,g,t,objects,paint){
 if(!renderer.splitChild||(t.viewZoom>.26&&t.viewZoom<.3)||renderer.camera.zoom>.85||t.design.activeRoom||objects.some(o=>o.wildBuildingAsset))return objects;
 if(t.sceneryBatchStats?.frame!==renderer.frameSerial)t.sceneryBatchStats={frame:renderer.frameSerial,builds:0,hits:0,live:0};const metrics=t.sceneryBatchStats;
 const moving=movingFootprints(objects),runs=[];let list=[],band=null;
 const flush=()=>{if(list.length)runs.push(list);list=[];};
 for(const o of objects){const p=o.tree,b=Math.floor(o.depth/BAND),live=!p||(/tree|palm/.test(p.kind)&&blackHoleVegetation(g,p.x,blackHoleTreeRoot(p)))||o.canopyFade||p.eastwoodPart||p.forestSilk||p.forestFixture||p.graveyard&&t.viewZoom>=.42||p.falling||p.burning||Number.isFinite(p.bushBurnAt)||p.harvest||p.chipped||p.depleted||isTallCrop(p)||p.kind==='bush'&&renderer.camera.zoom>=.55||['campfire','torch','grave_candles','spirit_lamp','wild_campsite'].includes(p.kind)||touchesMovingObject(moving,o);
  if(live){flush();runs.push(o);band=null;}else{if(band!==b)flush();band=b;list.push(o);}
 }flush();t.sceneryBands??=new Map();t.sceneryBandBytes??=0;const output=[];
 for(const run of runs){if(!Array.isArray(run)){output.push(run);continue;}if(run.length<3){metrics.live+=run.length;output.push(...run);continue;}
  const key=(t.viewZoom<.3?'overview:':'detail:')+run.map(o=>{const p=o.tree;return [p.id,p.kind,p.x,p.y,p.rootY,p.size,p.width,p.height,p.seed,p.variant,p.treeType,p.season,p.leafHabit,p.fallen,p.autumnAccent,p.grassTint,p.grassShade,p.cut,p.charred,p.grassBurnRevision||0,g.spriteLibrary?.[p.kind]?.revision||0].join(',');}).join(';');let entry=t.sceneryBands.get(key);
  if(!entry){metrics.builds++;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const o of run){const b=footprint(o);minX=Math.min(minX,b.left);minY=Math.min(minY,b.top);maxX=Math.max(maxX,b.right);maxY=Math.max(maxY,b.bottom);}const left=Math.floor(minX),top=Math.floor(minY),right=Math.ceil(maxX),bottom=Math.ceil(maxY),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil((right-left)/2));canvas.height=Math.max(1,Math.ceil((bottom-top)/2));entry={canvas,left,top,w:right-left,h:bottom-top,bytes:canvas.width*canvas.height*4,ready:false,members:run.map(o=>o.tree.id)};
   while(t.sceneryBands.size&&(t.sceneryBandBytes+entry.bytes>LIMIT||t.sceneryBands.size>=256)){const [id,old]=t.sceneryBands.entries().next().value;t.sceneryBandBytes-=old.bytes;t.sceneryBands.delete(id);}t.sceneryBands.set(key,entry);t.sceneryBandBytes+=entry.bytes;
  }
  else metrics.hits++;
  if(!entry.ready||entry.pending&&performance.now()>(entry.retryAt||0)){const c=entry.canvas.getContext('2d'),before=t.streamCoverage?.propPending||0;c.resetTransform();c.clearRect(0,0,entry.canvas.width,entry.canvas.height);c.setTransform(.5,0,0,.5,-entry.left*.5,-entry.top*.5);c.imageSmoothingEnabled=false;for(const o of run)paint(c,o.tree);entry.pending=(t.streamCoverage?.propPending||0)>before;entry.retryAt=entry.pending?performance.now()+90:0;entry.ready=true;}
  t.sceneryBands.delete(key);t.sceneryBands.set(key,entry);output.push({sceneryBatch:entry,depth:run[0].depth});
 }
 return output;
}
export function drawSceneryBatch(c,entry){c.drawImage(entry.canvas,entry.left,entry.top,entry.w,entry.h);}
