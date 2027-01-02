// Experimental clay-style view for a 2D sprite renderer. Neutralize material
// paints BEFORE their illumination is composited. Alpha, geometry, depth order,
// authored tonal detail, gradients and explicit lighting passes stay intact.
// This is a material approximation, not an actual 3D normals/depth buffer.
const KEY='wildbound-experimental-ao-lighting-view';
let value;
function storageDefault(){try{return globalThis.localStorage;}catch{return undefined;}}
export function readDiagnosticLightingView(storage=storageDefault()){
 try{return storage?.getItem(KEY)==='on';}catch{return false;}
}
export function diagnosticLightingViewEnabled(){return value??=readDiagnosticLightingView();}
export function setDiagnosticLightingView(enabled,storage=storageDefault()){
 value=!!enabled;try{storage?.setItem(KEY,value?'on':'off');}catch{}
 if(!value){imageCache.clear();cachePixels=0;}return value;
}
const states=new WeakMap(),colors=new Map(),rasterRevisions=new WeakMap();
// Only producer-declared, completed material rasters may reuse a neutral copy.
// Call after painting or repainting an existing cache canvas.
export function markDiagnosticRaster(canvas){if(canvas&&typeof canvas==='object')rasterRevisions.set(canvas,(rasterRevisions.get(canvas)||0)+1);return canvas;}
const imageCache=new Map();let cachePixels=0;
const MAX_CACHE_PIXELS=6*1024*1024,MAX_IMAGE_PIXELS=1024*1024;
const materialFilter='grayscale(1) contrast(.34) brightness(1.42)';
function materialColor(color){
 if(typeof color!=='string')return color; // gradients/patterns carry authored lighting
 if(colors.has(color))return colors.get(color);
 let r,g,b;
 if(/^#[\da-f]{6}$/i.test(color)){r=parseInt(color.slice(1,3),16);g=parseInt(color.slice(3,5),16);b=parseInt(color.slice(5,7),16);}
 else if(/^#[\da-f]{3}$/i.test(color)){r=parseInt(color[1]+color[1],16);g=parseInt(color[2]+color[2],16);b=parseInt(color[3]+color[3],16);}
 else {
  // CSS Canvas exposes translucent colors as rgba(...). Keep those, since
  // shadows, local glows and water overlays use exactly this alpha information.
  const matches=color.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  if(matches){[,r,g,b]=matches.map(Number);}else return color;
 }
 const y=.2126*r+.7152*g+.0722*b,n=Math.round(143+y*.34);
 const result='#'+n.toString(16).repeat(3);
 if(colors.size>=1024)colors.clear();colors.set(color,result);return result;
}
function cachedImage(image){
 // Only immutable bitmap/image sources can be cached across frames. The
 // reusable actor, terrain and light layers are canvases and must stay live.
 const bitmap=typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap;
 const html=typeof HTMLImageElement!=='undefined'&&image instanceof HTMLImageElement;
 const revision=rasterRevisions.get(image);
 if(!bitmap&&!html&&!revision)return null;
 const w=html?image.naturalWidth:image.width,h=html?image.naturalHeight:image.height;
 if(!w||!h||w*h>MAX_IMAGE_PIXELS)return null;
 const key=html?image.currentSrc||image.src:revision||'';
 let hit=imageCache.get(image);
 if(hit&&hit.key===key&&hit.canvas.width===w&&hit.canvas.height===h){imageCache.delete(image);imageCache.set(image,hit);return hit.canvas;}
 if(hit){imageCache.delete(image);cachePixels-=hit.pixels;}
 try{
  const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
  canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');if(!c||!('filter' in c))return null;
  c.imageSmoothingEnabled=false;c.filter=materialFilter;c.drawImage(image,0,0,w,h);
  hit={key,canvas,pixels:w*h};imageCache.set(image,hit);cachePixels+=hit.pixels;
  while(cachePixels>MAX_CACHE_PIXELS&&imageCache.size>1){const k=imageCache.keys().next().value;cachePixels-=imageCache.get(k).pixels;imageCache.delete(k);}
  return canvas;
 }catch{return null;}
}
function materialPaint(c,state){return state.active&&c.globalCompositeOperation==='source-over'&&c.globalAlpha>=.985;}
function installMaterials(c,state){
 const original=[];
 const replace=(name,fn)=>{
  const method=c[name];if(typeof method!=='function')return;
  const descriptor=Object.getOwnPropertyDescriptor(c,name);
  original.push([name,descriptor]);Object.defineProperty(c,name,{configurable:true,writable:true,value:fn(method)});
 };
 for(const [name,style] of [['fillRect','fillStyle'],['fill','fillStyle'],['strokeRect','strokeStyle'],['stroke','strokeStyle']]){
  replace(name,draw=>function(...args){
   if(!materialPaint(c,state))return draw.apply(c,args);
   const old=c[style],next=materialColor(old);if(next===old)return draw.apply(c,args);
   c[style]=next;try{return draw.apply(c,args);}finally{c[style]=old;}
  });
 }
 replace('drawImage',draw=>function(image,...args){
  if(!materialPaint(c,state)||image===c.canvas)return draw.call(c,image,...args);
  const old=c.filter;if(old==null)return draw.call(c,image,...args);
  if(old==='none'){const cached=cachedImage(image);if(cached)return draw.call(c,cached,...args);}
  // Native Canvas2D filter; no per-frame pixel readback. Preserve existing
  // blur/pose filters, dimension, alpha and source/destination rectangles.
  c.filter=(old==='none'?'':old+' ')+materialFilter;
  try{return draw.call(c,image,...args);}finally{c.filter=old;}
 });
 return ()=>{for(const [name,descriptor] of original){if(descriptor)Object.defineProperty(c,name,descriptor);else delete c[name];}};
}
export function withDiagnosticMaterials(c,paint){
 const existing=states.get(c);
 if(existing){const previous=existing.active;existing.active=true;try{return paint();}finally{existing.active=previous;}}
 const state={active:true};states.set(c,state);
 const restore=installMaterials(c,state);
 try{return paint();}finally{restore();states.delete(c);}
}
// Explicit exemption for the AO, existing lighting, and in-canvas UI passes.
// Works even when the diagnostic view is off, and for nested exemptions.
export function preserveDiagnosticLighting(c,paint){
 const state=states.get(c);if(!state)return paint();
 const previous=state.active;state.active=false;try{return paint();}finally{state.active=previous;}
}
