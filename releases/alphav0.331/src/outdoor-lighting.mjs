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
const sunTint = 0xff2c1e0f; // ImageData bytes for rgba(15,30,44,255)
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

export function outdoorLightingFrame(game,{view,sources,scenery,actors,active=true,sun=daylight(game)}){
 let scene=lightScenes.get(view);
 if(!scene){scene={scenery:[]};lightScenes.set(view,scene);}
 if(scene.scenery.length!==scenery.length||scenery.some((p,i)=>p!==scene.scenery[i]))scene.scenery=scenery;
 scene.time=game.time;scene.players=actors;scene.playerIds=new Set(game.players?.map(p=>p.id));
 return {time:game.time,ambient:daylight(game),sun,room:null,sources,quality:pixelLightQuality(game),
  field:active?worldLightField(scene,sources):null};
}

// Large silhouettes overlap in a shared low-resolution mask. Use one upload
// per view and apply opacity on composition so each shaded cell darkens once.
class SunShadowMask {
 constructor(width,height){
  this.canvas=new OffscreenCanvas(width,height);
  this.context=this.canvas.getContext('2d');
  this.image=this.context.createImageData(width,height);
  this.pixels=new Uint32Array(this.image.data.buffer);
  this.soft=null;
 }
 rect(x,y,width){
  const start=(y/this.step-this.top)*this.image.width+x/this.step-this.left;
  this.pixels.fill(sunTint,start,start+width/this.step);
 }
 softRaster(quality=pixelLightQuality()){
  const tier=quality.softShadows;
  if(!tier||this.width*this.height>550000)return this.canvas;
  // One pixel-native penumbra convolution on a reusable low-res mask.
  // Linear additive premultiplied taps preserve the solid interior opacity
  // and are composed onto the world exactly once (including water clipping).
  this.soft??=new OffscreenCanvas(this.canvas.width,this.canvas.height);
  const pen=this.soft.getContext('2d');if(!pen)return this.canvas;
  const w=this.width,h=this.height;pen.save();pen.imageSmoothingEnabled=false;
  pen.clearRect(0,0,w,h);pen.globalCompositeOperation='lighter';
  const taps=tier===2?[[0,0,.60],[-1,0,.10],[1,0,.10],[0,-1,.10],[0,1,.10]]:[[0,0,.68],[-1,0,.16],[1,0,.16]];
  for(const [dx,dy,a]of taps){pen.globalAlpha=a;pen.drawImage(this.canvas,0,0,w,h,dx,dy,w,h);}
  pen.restore();return this.soft;
 }
 draw(c,strength,waterPaths,time,quality){
  this.context.putImageData(this.image,0,0,0,0,this.width,this.height);
  c.globalAlpha*=.25*strength;
  c.imageSmoothingEnabled=false;
  const {step,left,top,width,height}=this;
  const b={left:left*step,top:top*step,right:(left+width)*step,bottom:(top+height)*step};
  const source=this.softRaster(quality);
  const paint=()=>c.drawImage(source,0,0,width,height,b.left,b.top,width*step,height*step);
  paintShadowWithWater(c,waterPaths,b,time,paint,{strip:16,stripPaint:(y0,y1)=>{const sy=(y0-b.top)/step,sh=(y1-y0)/step;c.drawImage(source,0,sy,width,sh,b.left,y0,width*step,y1-y0);}});
 }
}

function resetSunShadowMask(view,bounds){
 if(!bounds||typeof OffscreenCanvas==='undefined')return null;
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
 const mask=resetSunShadowMask(view,bounds),raster=mask||c,step=mask?.step??2;
 c.save();
 if(!mask)c.beginPath();
 extraCasters?.(raster,dx,dy,step,bounds);
 for(const prop of props){
  if(prop.graveyard&&drawCemeteryShadow(raster,prop,dx,dy,step,bounds,treesOnly))continue;
  if(drawTreeCaster(raster,prop,game,dx,dy,step,bounds)||treesOnly)continue;
  const geometry=propLightGeometry(prop);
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
  if(castArticulatedShadow(raster,actor,game.time,dx,dy,step,bounds))continue;
  const lift=actor.jumpHeight||0,pet=actor.kind&&actor.kind!=='player';
  const radius=actor.radius??(pet?7:6);
  const body={x:actor.x,y:actor.y,rx:radius*.84,ry:radius*.53,minZ:lift+2,maxZ:lift+(actor.height??(pet?19:30))};
  addSilhouette(raster,body,dx,dy,step,bounds,caps);
 }
 if(mask)mask.draw(c,strength,waterPaths,game.time,pixelLightQuality(game));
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
