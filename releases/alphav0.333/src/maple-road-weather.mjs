import {onCourt,unit,X,Y,poles} from './maple-court.mjs';
import {roads,trace,streetAt} from './maple-ground.mjs';
import {wildRainWindow,wildWeatherAt} from './wild-weather.mjs';
import {DAY_LENGTH} from './night-cycle.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {actorRenderSize} from './render-settings.mjs';
import {paintPole} from './maple-power-art.mjs';
import {drawHouseCar} from './house-render.mjs';
import {grove} from './maple-court-props.mjs';
import {drawForestTree} from './forest-tree-art.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{const f=clamp(v);return f*f*(3-2*f);};
// Sky clock and deterministic storm schedule are already saved. No new
// persistent wetness or renderer frame counters; rain leaves damp surfaces
// through the end fade, then they naturally dry over the next 90 seconds.
export function mapleRoadWetness(g){
 if(!onCourt(g.trainTest)||g.trainTest.finalGame.western)return 0;
 const now=g.sky?.elapsed||0,day=Math.floor(now/DAY_LENGTH);
 let w=0;
 for(let k=day-1;k<=day;k++)for(let phase=0;phase<2;phase++){
  const rain=wildRainWindow(g.seed,k,'forest',phase);
  if(!rain||now<rain.start||now>rain.end+90)continue;
  const value=now<=rain.end?ease((now-rain.start)/25):1-ease((now-rain.end)/90);
  w=Math.max(w,value);
 }
 return w;
}
const CELL=512,RASTER=256,tiles=new Map(),surfaces=new WeakMap();
let line=null;
function roadLine(){
 if(line)return line;
 line=new Path2D();const matrix=new DOMMatrix().translate(X(0),Y(0)).scale(unit);
 for(const route of roads)line.addPath(trace(route),matrix);
 return line;
}
function canvas(w,h){const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;}
function buildTile(x,y){
 const tint=canvas(RASTER,RASTER),mask=canvas(RASTER,RASTER),path=roadLine();
 for(const [cv,isMask] of [[tint,false],[mask,true]]){
  const c=cv.getContext('2d');c.setTransform(.5,0,0,.5,-x*.5,-y*.5);c.lineCap='round';c.lineJoin='round';
  if(isMask){c.strokeStyle='white';c.lineWidth=22.1*unit;c.stroke(path);}
  else for(const [alpha,color,width] of [[.16,'#345266',22.1],[.24,'#233340',13.7],[.07,'#a2c0c9',12.6]]){
   c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width*unit;c.stroke(path);
  }
 }
 return {x,y,tint,mask};
}
function visibleTiles(bounds){
 const left=Math.floor(bounds.left/CELL)*CELL,top=Math.floor(bounds.top/CELL)*CELL,cx=(bounds.left+bounds.right)*.5,cy=(bounds.top+bounds.bottom)*.5;
 const keys=[];
 for(let y=top;y<bounds.bottom;y+=CELL)for(let x=left;x<bounds.right;x+=CELL)keys.push({x,y,key:x+':'+y,d:(x+CELL*.5-cx)**2+(y+CELL*.5-cy)**2});
 keys.sort((a,b)=>a.d-b.d);
 let builds=0;const visible=[],cap=globalThis.wildboundHandheld?.enabled?16:28;
 for(const {x,y,key} of keys){
  let tile=tiles.get(key);if(tile){tiles.delete(key);tiles.set(key,tile);}
  else if(builds<2){tile=buildTile(x,y);tiles.set(key,tile);builds++;}
  if(tile)visible.push(tile);
 }
 while(tiles.size>cap)tiles.delete(tiles.keys().next().value);
 return visible;
}
function reflectionSurface(c,bounds){
 const ww=bounds.right-bounds.left,hh=bounds.bottom-bounds.top,scale=Math.min(.5,512/ww,384/hh),w=Math.ceil(ww*scale),h=Math.ceil(hh*scale);
 let r=surfaces.get(c);if(!r){r={ref:canvas(w,h),mask:canvas(w,h)};surfaces.set(c,r);}
 for(const cv of [r.ref,r.mask])if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
 const prepare=cv=>{const p=cv.getContext('2d');p.setTransform(1,0,0,1,0,0);p.globalCompositeOperation='source-over';p.globalAlpha=1;p.clearRect(0,0,w,h);p.imageSmoothingEnabled=false;p.setTransform(w/ww,0,0,h/hh,-bounds.left*w/ww,-bounds.top*h/hh);return p;};
 return {...r,ww,hh,w,h,pen:prepare(r.ref),mp:prepare(r.mask)};
}
export function drawMapleRoadWetness(c,g,bounds,animator){
 const wet=mapleRoadWetness(g);if(wet<.005)return {wet:0,donors:0};
 // Omit the wet temperate surface when the actual view is snowy.
 const center={x:(bounds.left+bounds.right)*.5,y:(bounds.top+bounds.bottom)*.5};
 const viewer=g.players?.filter(p=>!p.room&&p.hp>0).sort((a,b)=>Math.hypot(a.x-center.x,a.y-center.y)-Math.hypot(b.x-center.x,b.y-center.y))[0];
 if(viewer&&wildWeatherAt(g,viewer).snow>.1)return {wet:0,donors:0};
 const active=visibleTiles(bounds);c.save();
 c.beginPath();c.rect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);c.clip();
 c.imageSmoothingEnabled=false;c.globalAlpha=wet;
 for(const tile of active)c.drawImage(tile.tint,tile.x,tile.y,CELL,CELL);
 c.globalAlpha=1;let donors=0;
 const q=pixelLightQuality(g),visible=(x,y,r=72)=>x>=bounds.left-r&&x<=bounds.right+r&&y>=bounds.top-r&&y<=bounds.bottom+r,
  road=(x,y)=>streetAt((x-X(0))/unit,(y-Y(0))/unit);
 if(q.water){
  const r=reflectionSurface(c,bounds),pen=r.pen;
  // Shallow rough dielectric sheen: a short mirrored sprite, never water
  // depth, ripple geometry or a second full-screen reflection raster.
  const mirror=(x,y,half,height,draw)=>{
   if(!visible(x,y,half)||![0,-.75,.75].some(u=>road(x+u*half,y+height*.5)||road(x+u*half,y+6)))return false;
   pen.save();pen.beginPath();pen.rect(x-half,y,2*half,height);pen.clip();pen.translate(0,y*1.33);pen.scale(1,-.33);
   draw(pen);pen.restore();donors++;return true;
  };
  for(const p of g.players||[])if(!p.room&&p.hp>0&&!p.swimming&&!p.vehicleId&&!(p.groundHeight>0))mirror(p.x,p.y,30,22,ctx=>animator.draw(ctx,p,g.time,actorRenderSize(p)));
  // At most three visible real environmental donors, same native art.
  let props=0;
  for(const [i,[u,v]] of poles.entries()){
   if(props>=3)break;const x=X(u),y=Y(v);
   if(!visible(x,y,80)||!road(x,y+30))continue;
   if(mirror(x,y,45,52,ctx=>paintPole(ctx,g,i)))props++;
  }
  for(const car of g.trainTest.finalGame.courtCars||[]){
   if(props>=3)break;if(!visible(car.x,car.y,95)||!road(car.x,car.y+10))continue;
   if(mirror(car.x,car.y,85,26,ctx=>drawHouseCar(ctx,car,g)))props++;
  }
  for(const tree of grove.values()){
   if(props>=3)break;
   if(!visible(tree.x,tree.y,tree.size))continue;
   if(mirror(tree.x,tree.y,Math.min(90,tree.size*.64),Math.min(70,tree.size*.52),ctx=>drawForestTree(ctx,tree,g.time,g)))props++;
  }
  if(donors){
   // Compose the low-res local reflection texture once, using cached
   // road tiles as a true destination mask. No whole-town Path2D clip in
   // every reflected sprite, no scene readback, and no per-frame canvas.
   for(const tile of active)r.mp.drawImage(tile.mask,tile.x,tile.y,CELL,CELL);
   pen.setTransform(1,0,0,1,0,0);pen.globalCompositeOperation='destination-in';pen.drawImage(r.mask,0,0);pen.globalCompositeOperation='source-over';
   c.globalAlpha=wet*.19;c.drawImage(r.ref,bounds.left,bounds.top,r.ww,r.hh);c.globalAlpha=1;
  }
 }
 c.restore();return {wet,donors};
}
