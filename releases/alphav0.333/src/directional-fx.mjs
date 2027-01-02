import {DIRECTIONAL_FX_CATALOG} from './directional-fx-catalog.mjs';
export {DIRECTIONAL_FX_CATALOG};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const entries=new Map(),failed=new Set();
let pending=0,decoded=0,clock=0,loads=0,evictions=0;
const memoryBudget=()=>((globalThis.wildboundHandheld?.enabled||globalThis.__WILDBOUND_HANDHELD__)?12:28)*1024*1024;
const MAX_PENDING=2;
function remove(key,entry){
 if(entry.state!=='ready')return;
 entries.delete(key);decoded-=entry.bytes;evictions++;
}
function makeRoom(bytes){
 const cap=memoryBudget();if(bytes>cap)return false;
 while(decoded+bytes>cap){
  let oldest=null;
  for(const [k,v] of entries)if(v.state==='ready'&&(!oldest||v.last<oldest[1].last))oldest=[k,v];
  if(!oldest)return false;
  remove(...oldest);
 }
 return true;
}
function load(key,path,w,h){
 let e=entries.get(key);
 if(e){e.last=++clock;return e.state==='ready'?e.image:null;}
 if(failed.has(key)||pending>=MAX_PENDING||typeof globalThis.Image!=='function')return null;
 const bytes=w*h*4;
 if(!makeRoom(bytes))return null;
 // Reserve the decoded footprint before asynchronous image loading; pending
 // and ready references share the same cap. No eager catalogue image decode.
 e={state:'loading',last:++clock,bytes,image:null};entries.set(key,e);decoded+=bytes;pending++;loads++;
 const image=new Image();image.decoding='async';
 const finish=ok=>{
  if(e.state!=='loading')return;
  pending--;
  if(ok&&(image.naturalWidth||image.width)===w&&(image.naturalHeight||image.height)===h){
    e.image=image;e.state='ready';e.last=++clock;
  }else{entries.delete(key);decoded-=bytes;failed.add(key);e.state='failed';}
 };
 const loaded=()=>{if(typeof image.decode==='function'){try{Promise.resolve(image.decode()).then(()=>finish(true),()=>finish(false));}catch{finish(false);}}else finish(true);};
 image.onload=loaded;image.onerror=()=>finish(false);
 try{image.src=new URL('../assets/8way-pixel-effects/'+path,import.meta.url).href;if(image.complete&&(image.naturalWidth||image.width)&&typeof image.decode==='function')loaded();}
 catch{finish(false);}
 return e.state==='ready'?e.image:null;
}
export function directionalFxStats(){return {entries:entries.size,pending,decodedBytes:decoded,budgetBytes:memoryBudget(),loads,evictions,failed:failed.size};}
export function directionalFxMeta(id){return DIRECTIONAL_FX_CATALOG[id]||null;}
export function directionalFxList(category){return Object.keys(DIRECTIONAL_FX_CATALOG).filter(id=>!category||DIRECTIONAL_FX_CATALOG[id].category===category);}
export function directionalFxRow(dx=0,dy=1){return Math.hypot(dx,dy)<.001?0:(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8;}
export function directionalFxFrame(meta,time,{duration,loop=meta.loop,seed=0,reducedMotion=false}={}){
 if(reducedMotion)return Math.max(0,Math.floor((meta.frames-1)*.42));
 if(loop){const f=Math.floor((Math.max(0,time)+((Number(seed)||0)%97)*.007)*meta.fps);return (f%meta.frames+meta.frames)%meta.frames;}
 return clamp(Math.floor((Number.isFinite(duration)&&duration>0?Math.max(0,time)/duration*meta.frames:Math.max(0,time)*meta.fps)),0,meta.frames-1);
}
function isVisible(c,x,y,size){
 if(!c.getTransform||!c.canvas)return true;
 const m=c.getTransform(),sx=m.a*x+m.c*y+m.e,sy=m.b*x+m.d*y+m.f,r=size*1.6*Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d));
 return sx+r>=0&&sy+r>=0&&sx-r<=c.canvas.width&&sy-r<=c.canvas.height;
}
function drawRect(c,im,rect,x,y,pivot,scale){
 if(!rect)return;
 const [sx,sy,sw,sh,ox,oy]=rect;
 const dx=Math.round(x+(ox-pivot[0])*scale),dy=Math.round(y+(oy-pivot[1])*scale);
 const dw=Math.max(1,Math.round(x+(ox+sw-pivot[0])*scale)-dx),dh=Math.max(1,Math.round(y+(oy+sh-pivot[1])*scale)-dy);
 c.drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh);
}
// All catalogue entries render via their original eight rows and pivots.
// Active gameplay effects use losslessly cropped atlases to reduce decode size.
// A true return means drawn or deliberately culled/budgeted; false means
// cold/missing asset, leaving the existing effect renderer as a safe fallback.
export function drawDirectionalFx(c,id,x,y,time=0,options={}){
 const m=directionalFxMeta(id);if(!m||!Number.isFinite(x)||!Number.isFinite(y))return false;
 const size=clamp(options.size??m.cell,.1,384),layer=options.layer||'both',row=options.row==null?directionalFxRow(options.faceX,options.faceY):clamp(Math.floor(options.row),0,7);
 const packed=m.packed,scale=options.pixelScale??size/(packed?.span||m.cell);
 if(!isVisible(c,x,y,Math.max(size,m.cell*scale)))return true;
 const w=packed?.size[0]||m.sheetSize[0],h=packed?.size[1]||m.sheetSize[1];
 let images=[];
 if(packed){
  const im=load(id+'-packed','optimized/'+id+'.png',w,h);if(!im)return false;
  if(!m.split&&layer==='back')return true;
  images=m.split?(layer==='both'?[['back',im],['front',im]]:[[layer,im]]):[['sheet',im]];
 }else{
  // The full CC0 catalogue remains available: no on-disk image exists only
  // to serve the active mapping. Split assets need both layers together
  // only when a caller explicitly requests an around-actor composite.
  if(!m.split&&layer==='back'){const im=load(id,'sheets/'+id+'.png',w,h);return !!im;}
  const layers=m.split&&layer!=='both'?[layer]:['sheet']; // original composed sheet for generic 'both'
  for(const side of layers){const suffix=side==='sheet'?'':'_'+side;const im=load(id+suffix,'sheets/'+id+suffix+'.png',w,h);if(!im)return false;images.push([side,im]);}
 }
 const reservation=options.permit?options.permit(c,images.length):true;
 if(reservation===false)return true;
 const reduced=!!(options.reducedMotion||reservation?.reducedMotion),frame=directionalFxFrame(m,time,{duration:options.duration,loop:options.loop??m.loop,seed:options.seed,reducedMotion:reduced});
 let pivot=m.pivot[row];
 if(options.anchor==='contact'&&packed){const q=packed.envelopes[row];pivot=[(q[0]+q[2])/2,(q[1]+q[3])/2];}
 c.save();c.imageSmoothingEnabled=false;c.globalCompositeOperation='source-over';c.globalAlpha*=clamp(options.opacity??1,0,1)*(reduced?.58:1);
 for(const [side,im] of images){
  const rect=packed?packed.rects[side]?.[row*m.frames+frame]:[frame*m.cell,row*m.cell,m.cell,m.cell,0,0];
  drawRect(c,im,rect,x,y,pivot,scale);
 }
 c.restore();return true;
}

// Preview-only atlas: the 18-cell editor gallery never decodes 18 huge
// full sheets every animation frame. A category is just 192x768 pixels.
export function drawDirectionalGalleryFx(c,id,x,y,time=0,size=94,permit){
 const m=directionalFxMeta(id);if(!m)return false;
 const im=load('gallery-'+m.category,'gallery/'+m.category+'.png',192,768);if(!im)return false;
 if(permit&&permit(c,1)===false)return true;const t=(Math.max(0,time)/(m.frames/m.fps+.25))%1,f=Math.min(3,Math.floor(t*4));
 c.save();c.imageSmoothingEnabled=false;c.drawImage(im,f*48,m.galleryIndex*48,48,48,Math.round(x-size/2),Math.round(y-size/2),size,size);c.restore();return true;
}
export const DIRECTIONAL_FX_PRESETS=Object.freeze(Object.fromEntries(Object.entries(DIRECTIONAL_FX_CATALOG).map(([id,m])=>['8way-'+id,{name:'GameSlash · '+m.title,description:'CC0 8-direction '+m.category+' effect · '+m.frames+' frames at '+m.fps+' fps.',directionalFx:id,count:1,life:m.frames/m.fps,speedX:0,speedY:0,spread:0,gravity:0,size:1,orbit:0,shape:'square',blend:'source-over',start:'#ffffff',end:'#ffffff',pxScale:.55,pxAngle:0,pxFlip:false,loop:m.loop}])));
export function validDirectionalFx(effect){return !!directionalFxMeta(effect?.directionalFx)&&!effect.pixelfx&&!effect.fx&&Number.isFinite(effect.pxScale)&&effect.pxScale>=.1&&effect.pxScale<=4&&Number.isFinite(effect.pxAngle)&&Math.abs(effect.pxAngle)<=360;}
