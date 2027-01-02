import {transportFrame,transportEnabled,transportDrama,penumbraRadius} from './pixel-light-transport.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {castArticulatedShadow} from './articulated-shadow-geometry.mjs';
import {groundLight} from './ground-contact-art.mjs';
import {DAY_LENGTH,daylight} from './night-cycle.mjs';
import {runtimeSun} from './realtime-shadows.mjs';
import {propLightGeometry,worldLightField} from './world-lighting.mjs';
import {treeType} from './forest-tree-art.mjs';
import {addPixelShadowPolygon} from './pixel-shadow.mjs';

import {drawTreeCaster} from './tree-cast-shadow.mjs';
import {paintShadowWithWater} from './water-shadow-composite.mjs';
import {drawCemeteryShadow} from './cemetery-shadow.mjs';

const RADIANS = Math.PI / 180;
const pixel = value => Math.round(value / 2) * 2;
const lightScenes=new WeakMap();
const sunMasks = new WeakMap();
const sunTint = 0xff2c1e0f; // rgba(15,30,44,255)
 // Distance bands approximate a smooth terminal falloff; a single bilinear
 // mask composite softens sub-cell edges without a convolution or actor blur.
 const falloff=Uint32Array.from([255,244,220,188,149,105,59,24],a=>(a<<24|0x2c1e0f)>>>0);
// Each lobe is positioned and scaled within the existing light blocker. The
// shadow can follow distinct leaf masses without adding point-light volumes.
const broadCrown = [
 [-.36,-.18,.58,.63,.08,.8], [.02,-.14,.68,.73,.17,1],
 [.43,.13,.55,.63,0,.84], [-.18,.34,.6,.53,.04,.72],
];
const coniferCrown = [
 [-.15,-.25,.41,.62,.41,1], [.23,.02,.56,.64,.15,.78],
 [-.3,.24,.63,.52,0,.59],
];
const shrubCrown = [
 [-.5,.15,.5,.68,0,.68], [-.09,-.13,.62,.79,0,1], [.46,.04,.52,.66,0,.82],
];

export function outdoorLightingFrame(game,{view,sources,scenery,actors,active=true,sun=daylight(game),groundAt}){
 let scene=lightScenes.get(view);
 if(!scene){scene={scenery:[]};lightScenes.set(view,scene);}
 if(scene.scenery.length!==scenery.length||scenery.some((p,i)=>p!==scene.scenery[i]))scene.scenery=scenery;
 scene.time=game.time;scene.players=actors;scene.playerIds=new Set(game.players?.map(p=>p.id));
 const quality=pixelLightQuality(game),field=active?worldLightField(scene,sources):null,ambient=daylight(game);
 const probe=transportFrame(view,game,{scenery:scene.scenery,sources,field,groundAt,sun,ambient,quality});
 return {time:game.time,ambient,sun,room:null,sources,quality,field,probe};
}

// Large silhouettes overlap in a shared low-resolution mask. Use one upload
// per view and apply opacity on composition so each shaded cell darkens once.
class SunShadowMask {
 constructor(width,height){
  this.canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(width,height):Object.assign(document.createElement('canvas'),{width,height});
  this.context=this.canvas.getContext('2d');
  this.image=this.context.createImageData(width,height);
  this.pixels=new Uint32Array(this.image.data.buffer);
  this.soft=null;
 }
 setDirection(dx,dy){
  const len=Math.hypot(dx,dy)||1;
  this.ux=dx/len;this.uy=dy/len;this.fade=false;
 }
 setCaster(x,y,extent){
  this.fade=!this.legacy&&Number.isFinite(x+y+extent)&&extent>26;
  if(!this.fade)return;
  this.origin=x*this.ux+y*this.uy;
  this.near=Math.max(8,extent*.54);
  this.band=Math.max(1,(extent-this.near)/7);
  this.invBand=1/this.band;
 }
 clearCaster(){this.fade=false;}
 shade(d){return d<this.near?0:Math.min(7,1+Math.floor((d-this.near)*this.invBand));}
 write(from,to,band){
  if(!band){this.pixels.fill(sunTint,from,to);return;}
  // Overlapping silhouettes form a MAX union, not additive or last-wins
  // darkening. Only distal fading spans need this bounded compare loop.
  const value=falloff[band],pixels=this.pixels;
  for(let i=from;i<to;i++)if(pixels[i]<value)pixels[i]=value;
 }
 writeBand(x,y,width,band){
  const start=(y/this.step-this.top)*this.image.width+x/this.step-this.left;
  this.write(start,start+width/this.step,this.legacy?0:band);
 }
 rect(x,y,width){
  const start=(y/this.step-this.top)*this.image.width+x/this.step-this.left,n=width/this.step;
  if(!this.fade){this.pixels.fill(sunTint,start,start+n);return;}
  const inc=this.step*this.ux;
  let d=(x+this.step*.5)*this.ux+(y+this.step*.5)*this.uy-this.origin;
  const end=d+(n-1)*inc,first=this.shade(d),last=this.shade(end);
  if(first===last||Math.abs(inc)<1e-8){this.write(start,start+n,first);return;}
  // Analytic segment boundaries. At most eight runs per scanline: no
  // per-pixel projection math and no extra raster allocation.
  let i=0;
  while(i<n){
   const k=this.shade(d),boundary=inc>0?this.near+k*this.band:this.near+(k-1)*this.band;
   const run=inc>0?(k===7?n-i:Math.max(1,Math.ceil((boundary-d)/inc-1e-7))):
    (k===0?n-i:Math.max(1,Math.floor((d-boundary)/-inc+1e-7)+1));
   const stop=Math.min(n,i+run);this.write(start+i,start+stop,k);d+=(stop-i)*inc;i=stop;
  }
 }
 softRaster(quality=pixelLightQuality(),radius=1){
  const tier=quality.softShadows,drama=radius>1&&transportDrama(quality);
  if(!tier||this.width*this.height>550000)return this.canvas;
  // One pixel-native penumbra convolution on a reusable low-res mask.
  // Linear additive premultiplied taps preserve the solid interior opacity
  // and are composed onto the world exactly once (including water clipping).
  this.soft??=new OffscreenCanvas(this.canvas.width,this.canvas.height);
  const pen=this.soft.getContext('2d');if(!pen)return this.canvas;
  const w=this.width,h=this.height;pen.save();pen.imageSmoothingEnabled=false;
  pen.clearRect(0,0,w,h);pen.globalCompositeOperation='lighter';
  const taps=drama?(tier===2?[[0,0,.42],[-1,0,.145],[1,0,.145],[0,-1,.145],[0,1,.145]]:[[0,0,.48],[-1,0,.26],[1,0,.26]]):tier===2?[[0,0,.60],[-1,0,.10],[1,0,.10],[0,-1,.10],[0,1,.10]]:[[0,0,.68],[-1,0,.16],[1,0,.16]];
  for(const [dx,dy,a]of taps){pen.globalAlpha=a;pen.drawImage(this.canvas,0,0,w,h,dx*radius,dy*radius,w,h);}
  pen.restore();return this.soft;
 }
 draw(c,strength,waterPaths,time,quality,elevation){
  this.context.putImageData(this.image,0,0,0,0,this.width,this.height);
  const drama=transportEnabled('penumbra',quality)&&transportDrama(quality);c.globalAlpha*=(drama?.62:.25)*strength;
  // Linear interpolation across the existing 2-world-pixel mask gives a
  // narrow, approximately 1px native edge transition. Zoomed-out 4px mask
  // cells project smaller; no full-frame filter passes or extra buffers.
  c.imageSmoothingEnabled=!this.legacy;if(!this.legacy)c.imageSmoothingQuality='low';
  const {step,left,top,width,height}=this;
  const b={left:left*step,top:top*step,right:(left+width)*step,bottom:(top+height)*step};
  const widening=transportEnabled('penumbra',quality);
  const source=this.legacy||widening?this.softRaster(quality,widening?penumbraRadius(elevation,quality.softShadows,drama):1):this.canvas;
  const paint=()=>c.drawImage(source,0,0,width,height,b.left,b.top,width*step,height*step);
  paintShadowWithWater(c,waterPaths,b,time,paint,{strip:16,stripPaint:(y0,y1)=>{const sy=(y0-b.top)/step,sh=(y1-y0)/step;c.drawImage(source,0,sy,width,sh,b.left,y0,width*step,y1-y0);}});
 }
}

function resetSunShadowMask(view,bounds){
 if(!bounds||(typeof OffscreenCanvas==='undefined'&&typeof document==='undefined'))return null;
 const {left,top,right,bottom}=bounds;
 const area=(right-left)*(bottom-top);
 const step=area>4_000_000?4:2;
 const x=Math.floor(left/step),y=Math.floor(top/step);
 const width=Math.ceil(right/step)-x,height=Math.ceil(bottom/step)-y;
 if(!(width>0&&height>0))return null;
 const paddedWidth=Math.ceil(width/64)*64,paddedHeight=Math.ceil(height/64)*64;
 let mask=sunMasks.get(view);
 if(!mask||mask.image.width!==paddedWidth||mask.image.height!==paddedHeight){
  mask=new SunShadowMask(paddedWidth,paddedHeight);
  sunMasks.set(view,mask);
 }
 Object.assign(mask,{left:x,top:y,width,height,step});
 mask.pixels.fill(0);
 return mask;
}

export function drawOutdoorSunShadows(c,game,props,actors,{strength=daylight(game),underCover=()=>false,bounds,view=c,moonlight=false,treesOnly=false,extraCasters,waterPaths=null}={}){
 const elapsed=((game.sky?.elapsed??0)%DAY_LENGTH+DAY_LENGTH)%DAY_LENGTH;
 const lunar=moonlight&&elapsed>=300&&elapsed<450;
 if(lunar)strength=.31*Math.sin(Math.PI*(elapsed-300)/150);
 if(strength<=.025)return;
 const sun=runtimeSun(game,206,54);
 const angle=(sun.azimuth+(lunar?180:0))*RADIANS;
 // High at the middle of the playable day, low at the two twilights.
 const elevation=lunar?24+22*Math.sin(Math.PI*(elapsed-300)/150):
  9+56*Math.max(0,Math.sin((elapsed+30)/300*Math.PI));
 const reach=Math.min(1.85,1/Math.tan(elevation*RADIANS));
 const dx=-Math.cos(angle)*reach,dy=-Math.sin(angle)*reach*.69;
 const mask=treesOnly&&typeof OffscreenCanvas==='undefined'?null:resetSunShadowMask(view,bounds),raster=mask||c,step=mask?.step??2;
 if(mask)mask.legacy=treesOnly;mask?.setDirection(dx,dy);const reachLength=Math.hypot(dx,dy);
 c.save();
 if(!mask)c.beginPath();
 extraCasters?.(raster,dx,dy,step,bounds);mask?.clearCaster();
 for(const prop of props){
  mask?.clearCaster();
  if(prop.graveyard&&drawCemeteryShadow(raster,prop,dx,dy,step,bounds,treesOnly))continue;
  if(drawTreeCaster(raster,prop,game,dx,dy,step,bounds)||treesOnly)continue;
  const geometry=propLightGeometry(prop);
  if(mask&&geometry.volumes.length){
   const x=prop.x,y=prop.rootY??prop.y;
   let extent=0;
   for(const v of geometry.volumes)extent=Math.max(extent,(v.x-x)*mask.ux+(v.y-y)*mask.uy+(v.maxZ||0)*reachLength+Math.abs(mask.ux)*(v.rx||0)+Math.abs(mask.uy)*(v.ry||0));
   mask.setCaster(x,y,extent);
  }
  if(prop.kind==='cactus'&&geometry.volumes.length){
   // Exact projected convex silhouette of each native upright stem. The
   // branch box is swept along the same world sunlight vector, not as the
   // generic oblique six-point box (which clips some cardinal-facing arms).
   const k=(prop.size||64)/64;
   const flower={x:prop.x,y:geometry.y,rx:5*k,ry:2*k,minZ:48*k,maxZ:54*k};
   for(const v of [...geometry.volumes,flower])addNativeCactusBox(raster,v,dx,dy,step,bounds);
   continue;
  }
  const crown=prop.lightGeometry?null:prop.kind==='tree'||prop.kind==='snow_tree'?
   (treeType(prop)==='pine'?coniferCrown:broadCrown):prop.kind==='bush'||prop.kind==='frost_shrub'?shrubCrown:null;
  for(const v of geometry.volumes){
   if(v.maxZ<=3)continue;
   if(crown===shrubCrown&&!prop.lightHeight&&!prop.height){
    // The low leaf clump occupies only the center of its padded sprite.
    addCrownSilhouette(raster,{...v,rx:v.rx*.68,ry:v.ry*.65,maxZ:v.maxZ*.45},crown,dx,dy,step,bounds);
   }else if(crown&&(geometry.bush||v.minZ>0))addCrownSilhouette(raster,v,crown,dx,dy,step,bounds);
   else addSilhouette(raster,v,dx,dy,step,bounds);
  }
 }
 const caps=new Map();
 for(const actor of actors){
  if(game.players?.some(p=>p.id===actor.id)||groundLight(actor)||actor.hp<=0||actor.room||actor.carriedBy||actor.swimming||actor.underBridge||actor.trainRide||actor.trainDeck||actor.pirateRide||actor.vehicleId||underCover(actor))continue;
  mask?.setCaster(actor.x,actor.y,(actor.height??(actor.kind==='scorpion_boss'?54:26))*reachLength+(actor.radius||7));
  if(castArticulatedShadow(raster,actor,game.time,dx,dy,step,bounds))continue;
  const lift=actor.jumpHeight||0,pet=actor.kind&&actor.kind!=='player';
  const radius=actor.radius??(pet?7:6);
  const body={x:actor.x,y:actor.y,rx:radius*.84,ry:radius*.53,minZ:lift+2,maxZ:lift+(actor.height??(pet?19:30))};
  mask?.setCaster(actor.x,actor.y,body.maxZ*reachLength+radius*.84);
  addSilhouette(raster,body,dx,dy,step,bounds,caps);
 }
 mask?.clearCaster();
 if(mask)mask.draw(c,strength,waterPaths,game.time,pixelLightQuality(game),elevation);
 else {c.fillStyle=`rgba(15,30,44,${.25*strength})`;c.fill();}
 c.restore();
}

function addNativeCactusBox(raster,v,dx,dy,step,bounds){
 const points=[];
 for(const z of [v.minZ,v.maxZ])for(const x of [-v.rx,v.rx])for(const y of [-v.ry,v.ry])points.push([v.x+x+z*dx,v.y+y+z*dy]);
 // Monotone-chain hull of just eight projected vertices.
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),lower=[],upper=[];
 for(const p of points){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(const p of points.slice().reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 addPixelShadowPolygon(raster,lower.slice(0,-1).concat(upper.slice(0,-1)),step,bounds);
}

function addCrownSilhouette(c,{x,y,rx,ry,minZ,maxZ},lobes,dx,dy,step,bounds){
 const height=maxZ-minZ;
 for(const [offsetX,offsetY,width,depth,bottom,top] of lobes){
  addSilhouette(c,{x:x+offsetX*rx,y:y+offsetY*ry,rx:width*rx,ry:depth*ry,
   minZ:minZ+bottom*height,maxZ:minZ+top*height},dx,dy,step,bounds);
 }
}

function addSilhouette(c,{x,y,rx,ry,minZ,maxZ,shape},dx,dy,step,bounds,caps){
 const a=pixel(x+minZ*dx),b=pixel(y+minZ*dy),u=pixel(x+maxZ*dx),v=pixel(y+maxZ*dy);
 if(shape==='box'){
  const sx=dx<0?-rx:rx,sy=dy<0?-ry:ry;
  const points=[[a-sx,b-sy],[a+sx,b-sy],[u+sx,v-sy],[u+sx,v+sy],[u-sx,v+sy],[a-sx,b+sy]];
  addPixelShadowPolygon(c,points,step,bounds);
  return;
 }
 const width=Math.max(2,pixel(rx)),depth=Math.max(2,pixel(ry));
 const key=width+':'+depth;
 const cached=caps?.get(key);
 if(cached){addPixelShadowPolygon(c,cached.map(([x,y],i)=>[(i<5?a:u)+x,(i<5?b:v)+y]),step,bounds);return;}
 const back=Math.atan2(dy/depth,dx/width)+Math.PI/2;
 const points=[];
 for(let cap=0;cap<2;cap++)for(let i=0;i<=4;i++){
  const angle=back+cap*Math.PI+i*Math.PI/4;
  const px=(cap?u:a)+pixel(Math.cos(angle)*width);
  const py=(cap?v:b)+pixel(Math.sin(angle)*depth);
  points.push([px,py]);
 }
 caps?.set(key,points.map(([x,y],i)=>[x-(i<5?a:u),y-(i<5?b:v)]));
 addPixelShadowPolygon(c,points,step,bounds);
}
