// Retained railway rasters must not survive a lost/restored 2D backing store.
// Restoration clears pixels even when a canvas still reports its old dimensions.
// The small critical caches use CPU-backed canvases to avoid GPU surface eviction.
const health=new WeakMap();
export function railwayRasterReady(canvas){
 if(!canvas?.width||!canvas?.height)return false;
 const state=health.get(canvas);
 return !state||(!state.invalid&&!state.context?.isContextLost?.());
}
// Register an already painted raster (e.g. a native detail-raster result)
// without changing its dimensions or discarding the art it just painted.
export function watchRailwayRaster(canvas,kind){
 if(!canvas||health.has(canvas))return canvas;
 const context=canvas.getContext?.('2d'),state={context,kind,invalid:!context};health.set(canvas,state);
 const invalidate=()=>{state.invalid=true;};
 canvas.addEventListener?.('contextlost',invalidate);canvas.addEventListener?.('contextrestored',invalidate);
 return canvas;
}
export function railwayRaster(width,height,kind,previous,{cpu=true}={}){
 const canvas=railwayRasterReady(previous)?previous:document.createElement('canvas');
 canvas.width=width;
 if(canvas.height!==height)canvas.height=height;
 let state=health.get(canvas);
 if(!state){
  const context=canvas.getContext('2d',cpu?{willReadFrequently:true}:undefined);
  state={context,kind,invalid:!context};health.set(canvas,state);
  const invalidate=()=>{state.invalid=true;};
  canvas.addEventListener?.('contextlost',invalidate);
  canvas.addEventListener?.('contextrestored',invalidate);
 }else state.kind=kind;
 return {canvas,context:state.context};
}
// Crossfade must advance with wall time, not wait for the last missing tile.
// Moving cameras can continually request new tiles and never reach zero pending.
export function railwayFloorDetailAlpha(lod,far,now){
 if(far){lod.far=true;lod.transition=false;delete lod.start;return 0;}
 if(lod.far){lod.transition=true;lod.start=now;}
 lod.far=false;
 if(!lod.transition)return 1;
 lod.start??=now;
 const a=Math.min(1,Math.max(0,(now-lod.start)/300));
 if(a===1)lod.transition=false;
 return a;
}
export function driverControlLines(text){
 const parts=String(text||'').split(/\s*·\s*/u).map(s=>s.trim()).filter(Boolean);
 if(parts.length>4)return [...parts.slice(0,2),parts.slice(2,4).join(' · '),parts.slice(4).join(' · ')].filter(Boolean);
 return [...parts.slice(0,2),parts.slice(2).join(' · ')].filter(Boolean);
}
