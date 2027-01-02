import {dynamicShadowsEnabled} from './shadow-settings.mjs';
import {transportEnabled,transportDrama} from './pixel-light-transport.mjs';
import {preserveDiagnosticLighting} from './ao-lighting-view.mjs';
// Independent, world-space ambient contact lighting. No screen readback,
// raymarch or full-viewport overlay. Stamps and chunk rasters use native pixels.
const KEY='wildbound-ambient-occlusion';
export const AO_DEFAULTS=Object.freeze({enabled:true,strength:.6});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function normalize(raw){return {enabled:raw?.enabled!==false,strength:typeof raw?.strength==='number'&&Number.isFinite(raw.strength)?clamp(raw.strength,0,1):AO_DEFAULTS.strength};}
let current;
function storageDefault(){try{return globalThis.localStorage;}catch{return undefined;}}
export function readAmbientOcclusion(storage=storageDefault()){try{return normalize(JSON.parse(storage?.getItem(KEY)||'{}'));}catch{return {...AO_DEFAULTS};}}
export function ambientOcclusionSettings(){return current??=readAmbientOcclusion();}
export function setAmbientOcclusionSettings(change,storage=storageDefault()){
 const value=normalize({...ambientOcclusionSettings(),...change});current=value;
 try{storage?.setItem(KEY,JSON.stringify(value));}catch{}
 return value;
}
globalThis.addEventListener?.('storage',event=>{if(event.key===KEY||event.key===null)current=readAmbientOcclusion();});
export function ambientOcclusionStrength(){const s=ambientOcclusionSettings();return s.enabled?s.strength:0;}
const palettes={grass:'#192d29',wood:'#292221',stone:'#232531',sand:'#62442e',snow:'#405875',water:'#1c3d53',void:'#302341',interior:'#171820'};
export function aoMaterial(name=''){name=String(name).toLowerCase();return /snow|ice|frost/.test(name)?'snow':/water|shallow|beach_wave/.test(name)?'water':/sand|desert|beach/.test(name)?'sand':/void|twilight|shadow/.test(name)?'void':/wood|plank/.test(name)?'wood':/grave|rock|stone|cave|temple|ruin/.test(name)?'stone':/room|interior/.test(name)?'interior':'grass';}
const colorFor=material=>palettes[material]||palettes.grass;
const stampCache=new Map(),chunkCache=new WeakMap();
const canvasFor=(w,h)=>{if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);if(globalThis.document?.createElement){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}return null;};
// A practical 2.5D obscurance field. Treat each contact as a rounded
// vertical occluder with an estimated height. The exposed ground near its
// boundary sees less of the hemisphere; the field falls off with distance.
// Evaluate once per quantized shape, not once per frame or screen pixel.
export function aoKernelGeometry(radiusX,radiusY,box=false,height){
 const rx=clamp(Math.round(radiusX),2,96),ry=clamp(Math.round(radiusY),2,64);
 const h=clamp(Math.round((height??Math.max(rx,ry)*1.65)/4)*4,8,120);
 const coreX=Math.max(2,Math.round(rx*(box ? .82 : .64))),coreY=Math.max(2,Math.round(ry*(box ? .75 : .62)));
 const reach=clamp(Math.round(h*.32+8),10,44);
 const x=coreX+reach,y=coreY+Math.ceil(reach*.68);
 return {rx,ry,h,coreX,coreY,reach,x,y,box};
}
export function aoKernelAlpha(x,y,g){
 const ax=Math.abs(x),ay=Math.abs(y);
 let dx,dy;
 if(g.box){dx=Math.max(0,ax-g.coreX);dy=Math.max(0,ay-g.coreY);}
 else{
  const n=Math.hypot(ax/g.coreX,ay/g.coreY);
  if(n<=1){dx=dy=0;}else{dx=ax*(1-1/n);dy=ay*(1-1/n);}
 }
 const d=Math.hypot(dx,dy/.68),t=clamp(d/g.reach,0,1);
 // The outer lobe approximates the declining solid angle of the occluder.
 // The narrow inner lobe keeps the immediately adjacent surface grounded.
 const fall=1-t,wide=fall*fall*(3-2*fall),contact=Math.max(0,1-d/5);
 return Math.round((.56*wide+.13*contact)*32)/32;
}
function stamp(radiusX,radiusY,material,box,height){
 const g=aoKernelGeometry(radiusX,radiusY,box,height),key=[g.rx,g.ry,g.h,material,+box].join(':');
 let hit=stampCache.get(key);if(hit){stampCache.delete(key);stampCache.set(key,hit);return hit;}
 const canvas=canvasFor(g.x*2+2,g.y*2+2);if(!canvas)return null;
 const c=canvas.getContext('2d');if(!c)return null;
 // A completed native raster uses one upload, rather than hundreds of
 // Canvas fillRect state changes on first contact with a new prop size.
 const color=colorFor(material),rgb=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)];
 if(c.createImageData&&c.putImageData){
  const image=c.createImageData(canvas.width,canvas.height),data=image.data;
  for(let y=-g.y;y<=g.y;y++)for(let x=-g.x;x<=g.x;x++){
   const a=aoKernelAlpha(x,y,g);if(!a)continue;const i=((y+g.y+1)*canvas.width+x+g.x+1)*4;
   data[i]=rgb[0];data[i+1]=rgb[1];data[i+2]=rgb[2];data[i+3]=Math.round(a*255);
  }
  c.putImageData(image,0,0);
 }else{
  c.fillStyle=color;
  for(let y=-g.y;y<=g.y;y++){
   let prev=0,start=-g.x;
   for(let x=-g.x;x<=g.x+1;x++){
    const a=x>g.x?0:aoKernelAlpha(x,y,g);
    if(a!==prev){if(prev){c.globalAlpha=prev;c.fillRect(start+g.x+1,y+g.y+1,x-start,1);}start=x;prev=a;}
   }
  }
 }
 hit={canvas,rx:g.x,ry:g.y};stampCache.set(key,hit);if(stampCache.size>128)stampCache.delete(stampCache.keys().next().value);
 return hit;
}
function drawStamp(c,x,y,rx,ry,material,box,height){
 const s=stamp(rx,ry,material,box,height);if(!s)return;
 c.drawImage(s.canvas,Math.round(x)-s.rx-1,Math.round(y)-s.ry-1);
}
export function paintAmbientContact(c,{x,y,rx,ry,material='grass',box=false,opacity=1,height}={}){
 const strength=ambientOcclusionStrength();if(!strength||!Number.isFinite(x+y+rx+ry)||rx<=0||ry<=0||opacity<=0)return;
 return preserveDiagnosticLighting(c,()=>{c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=strength*clamp(opacity,0,1);
 drawStamp(c,x,y,rx,ry,material,box,height);c.restore();});
}
// Players have a native projected shadow when the dynamic setting is
// active. Do not double-darken their feet with the broad ambient blob.
// Explicit renderer state wins (including temporary low-detail fallback);
// small room/lobby painters without a renderer use the saved toggle.
export function playerAmbientContactSuppressed(actor,contact={}){
 const player=actor?.isPlayer===true||actor?.device!=null;
 return player&&(contact.dynamicShadowEnabled??(contact.dynamicCast===true||dynamicShadowsEnabled()));
}
export function paintActorAO(c,actor,size,contact={},material='grass'){
 if(playerAmbientContactSuppressed(actor,contact))return;
 if(!ambientOcclusionStrength()||!actor||actor.hp===0||actor.carriedBy||actor.swimming||actor.underBridge||actor.wingHover||actor.bedRest||actor.intangible||actor.spectral||actor.patronus||actor.ghost||actor.fate==='ghost'||actor.spiritGhost||actor.isGhostActor||['ghost','dementor','fire_elemental','water_elemental'].includes(actor.kind)||contact.waterShadow)return;
 const separation=Math.max(0,contact.separation??actor.jumpHeight??0);if(separation>13||actor.roostHeight>0||actor.owlHeight>8)return;
 const sizeScale=clamp(size||43,10,100),rx=contact.rx??sizeScale*.25,ry=contact.ry??sizeScale*.1;
 if(rx<=0||ry<=0)return;
 const x=contact.x??actor.x,y=contact.y??actor.y-(actor.groundHeight||0)+1,opacity=(1-separation/14)*.85*(contact.dynamicCast ? .55 : 1);
 const extra=transportEnabled('contact',contact.quality)&&separation<8,drama=extra&&transportDrama(contact.quality);
 paintAmbientContact(c,{x,y,rx:rx*1.3,ry:ry*1.65,material,height:sizeScale*.48,opacity:drama?Math.min(1,opacity*2.15):extra?opacity*.83:opacity});
 if(extra){
  // Tighter low-occluder floor stamp, separated from the ambient body lobe.
  // Fade off the floor continuously instead of a floating dark footprint.
  paintAmbientContact(c,{x,y,rx:Math.max(2,rx*(drama?1.05:.72)),ry:Math.max(2,ry*(drama?.88:.67)),material,height:8,opacity:Math.min(1,opacity*(drama?2.05:.52))*(1-separation/8)});
 }
}
export function aoFootprint(prop,base=prop,material='grass'){
 if(!prop||prop.destroyed||prop.depleted||prop.falling||prop.picked||prop.hidden||!Number.isFinite(base.x+base.y))return null;
 const kind=String(prop.kind||'').toLowerCase(),size=clamp(Number(prop.size)||24,8,240);
 // Ignore wisps, petals, loose leaves, grass blades, web strands and markers.
 if(/grass|flower|petal|leaf_pile|water|web|firefly|spark|portal|marker|shadow_platform|path|paving/.test(kind)&&!/(tree|bush|shrub|carnivorous)/.test(kind))return null;
 let rx,ry,box=false;
 if(/tree|palm|cedar|cypress|mangrove|conifer|stump/.test(kind)){rx=size*.21+4;ry=size*.095+3;}
 else if(/rock|stone|boulder|crystal|tomb|grave|cairn|iceberg/.test(kind)){rx=size*.43+3;ry=size*.15+3;}
 else if(/bush|shrub|fern|cactus|thicket|root|log|reed/.test(kind)){rx=size*.32+3;ry=size*.13+2;}
 else if(/house|building|bench|chair|table|barrel|crate|furniture|fence|pillar|wall|well|statue|cabinet|ruin|chest|camp|vehicle|car|shelf|counter/.test(kind)){rx=(prop.w||prop.width||size)*.5+5;ry=(prop.h||prop.height||size*.32)*.5+4;box=true;}
 else return null;
 return {x:base.x,y:base.y+1,rx:clamp(rx,3,96),ry:clamp(ry,3,64),material,box,height:clamp(Number(prop.height)||size*(/tree|palm|cedar|cypress|mangrove|conifer/.test(kind)?1.25:box ? .9 : .62),8,120)};
}
const CHUNK=256,MAX_CHUNKS=48,MAX_STAMPS=320;
const overlap=(f,b)=>f.x+f.ex>=b.left&&f.x-f.ex<=b.right&&f.y+f.ey>=b.top&&f.y-f.ey<=b.bottom;
export function paintSceneryAO(c,owner,props,{bounds,baseFor=p=>p,materialFor=()=> 'grass',visible=()=>true,reduced=false,cacheKey=''}={}){
 const strength=ambientOcclusionStrength();if(!strength||!bounds||!owner||!props?.length)return {stamps:0,chunks:0};
 return preserveDiagnosticLighting(c,()=>{
 let cache=chunkCache.get(owner);if(!cache){cache=new Map();chunkCache.set(owner,cache);}
 const grouped=new Map();let count=0;
 for(const prop of props){
  if(count>=MAX_STAMPS||!visible(prop,100))continue;
  const base=baseFor(prop),f=aoFootprint(prop,base);if(!f)continue;const field=aoKernelGeometry(f.rx,f.ry,f.box,f.height);f.ex=field.x;f.ey=field.y;if(!overlap(f,bounds))continue;
  const material=materialFor(prop,base);
  // A ground-contact mask cannot be projected onto open water or a wet
  // shoreline with a circular stamp. Existing water-shadow paths handle it.
  if(material==='water')continue;
  f.material=material;
  count++;
  for(let cy=Math.floor((f.y-f.ey)/CHUNK);cy<=Math.floor((f.y+f.ey)/CHUNK);cy++)
   for(let cx=Math.floor((f.x-f.ex)/CHUNK);cx<=Math.floor((f.x+f.ex)/CHUNK);cx++){
    const x=cx*CHUNK,y=cy*CHUNK;if(x+CHUNK<bounds.left||x>bounds.right||y+CHUNK<bounds.top||y>bounds.bottom)continue;
    const k=cx+':'+cy;let g=grouped.get(k);if(!g){g={x,y,items:[]};grouped.set(k,g);}g.items.push(f);
   }
 }
 const q=owner.animator?.lighting?.quality,drama=transportEnabled('contact',q)&&transportDrama(q);c.save();c.globalAlpha*=Math.min(1,strength*(drama?1.7:1))*(reduced?.75:1);c.imageSmoothingEnabled=false;
 let chunks=0,rebuilt=0;
 for(const [key,g] of grouped){
  // Quantization pins the mask to the world grid; a cut tree, moved/destroyed
  // prop, changed ID/room or biome invalidates just its affected chunks.
  const signature=cacheKey+';'+g.items.map(f=>[Math.round(f.x),Math.round(f.y),Math.round(f.rx),Math.round(f.ry),f.height,f.material,+f.box].join(',')).sort().join(';');
  let entry=cache.get(key);
  if(entry?.signature!==signature){
   const canvas=entry?.canvas||canvasFor(CHUNK,CHUNK);if(!canvas){continue;}
   const pen=canvas.getContext('2d');if(!pen)continue;
   pen.clearRect(0,0,CHUNK,CHUNK);pen.imageSmoothingEnabled=false;
   // Source-over clusters near neighbouring occluders, but each stamp is
   // bounded and capped; no directional shadow or whole-frame wash.
   for(const f of g.items)drawStamp(pen,f.x-g.x,f.y-g.y,f.rx,f.ry,f.material,f.box,f.height);
   entry={canvas,signature};rebuilt++;
  }
  cache.delete(key);cache.set(key,entry);
  c.drawImage(entry.canvas,g.x,g.y);chunks++;
 }
 while(cache.size>MAX_CHUNKS)cache.delete(cache.keys().next().value);
 c.restore();return {stamps:count,chunks,rebuilt};
 });
}
// Geometry-driven seam bands. The inner floor rim is drawn only where a wall
// exists; no vignette or darkening across an open doorway.
export function paintAOSeam(c,x,y,length,side,{depth=8,material='interior',opacity=1}={}){
 const strength=ambientOcclusionStrength();if(!strength||!Number.isFinite(x+y+length+depth)||length<=0||depth<=0)return;
 return preserveDiagnosticLighting(c,()=>{
 c.save();c.fillStyle=colorFor(material);const a=c.globalAlpha*strength*clamp(opacity,0,1);
 // Longer graded bands respond to enclosure and visibly accumulate at corners.
 depth=clamp(Math.round(depth*2.1),12,40);
 for(const [from,to,alpha] of [[0,.12,.68],[.12,.28,.49],[.28,.48,.32],[.48,.72,.18],[.72,1,.07]]){
  const near=Math.round(depth*from),far=Math.round(depth*to),span=far-near;if(!span)continue;
  c.globalAlpha=a*alpha;
  if(side==='top')c.fillRect(Math.round(x),Math.round(y)+near,Math.round(length),span);
  if(side==='bottom')c.fillRect(Math.round(x),Math.round(y)-far,Math.round(length),span);
  if(side==='left')c.fillRect(Math.round(x)+near,Math.round(y),span,Math.round(length));
  if(side==='right')c.fillRect(Math.round(x)-far,Math.round(y),span,Math.round(length));
 }
 c.restore();
 });
}
export function paintAORoomRim(c,{left,top,right,bottom},options={}){
 if(!ambientOcclusionStrength())return;
 paintAOSeam(c,left,top,right-left,'top',options);
 paintAOSeam(c,left,bottom,right-left,'bottom',options);
 paintAOSeam(c,left,top,bottom-top,'left',options);
 paintAOSeam(c,right,top,bottom-top,'right',options);
}
export function paintAOWalls(c,walls,floors,{material='stone',depth=8,bounds}={}){
 if(!ambientOcclusionStrength()||!walls?.length||!floors?.length)return;
 c.save();c.beginPath();
 for(const f of floors){if(Number.isFinite(f.r)){c.moveTo(f.x+f.r,f.y);c.arc(f.x,f.y,f.r,0,Math.PI*2);}else if(f.w>0&&f.h>0)c.rect(f.x,f.y,f.w,f.h);}
 c.clip();
 for(const wall of walls){const {x,y,w,h}=wall;if(wall.destroyed||wall.sectionDamage||!(w>0&&h>0)||bounds&&(x+w+depth<bounds.left||x-depth>bounds.right||y+h+depth<bounds.top||y-depth>bounds.bottom))continue;
  paintAOSeam(c,x,y,w,'bottom',{material,depth});paintAOSeam(c,x,y+h,w,'top',{material,depth});
  paintAOSeam(c,x,y,h,'right',{material,depth});paintAOSeam(c,x+w,y,h,'left',{material,depth});
 }
 c.restore();
}
// Interior floor and solid wall geometry are shared by the native home,
// Brinebell, stations and other constructed rooms. Respect door gaps and
// destructive edits instead of blackening the room rectangle.
export function paintHouseAO(c,house,{bounds,visible=()=>true,material='wood'}={}){
 if(!ambientOcclusionStrength()||!house)return;
 paintAOWalls(c,(house.walls||[]).filter(w=>!w.destroyed&&!w.sectionDamage&&w.kind!=='fence'),house.floors,{material,bounds,depth:9});
 for(const f of house.furniture||[]){
  if(f.destroyed||f.sectionDamage||f.ground||['rug','wall_clock','painting','banner','sconce','lamp','garage_button','floo-hearth'].includes(f.kind)||!(f.w>0&&f.h>0))continue;
  const x=f.x+f.w/2,y=f.y+f.h*.7;
  if(!visible({x,y},Math.max(f.w,f.h)+15))continue;
  if(bounds&&(x+f.w/2+15<bounds.left||x-f.w/2-15>bounds.right||y+f.h+15<bounds.top||y-f.h-15>bounds.bottom))continue;
  paintAmbientContact(c,{x,y,rx:f.w*.5+6,ry:Math.min(30,f.h*.4+5),material,box:true,height:Math.min(110,Math.max(f.h,f.w*.45)),opacity:1});
 }
}
