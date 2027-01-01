import {drawHouseWall} from './house-architecture-art.mjs';
import {drawChristmasTree} from './holiday-decor.mjs';
import {drawMountedClock,drawPostClock,houseClockMount} from './wall-clock.mjs';
import {drawTempleFixture} from './temple-fixtures.mjs';
import {timeOfDay} from './night-cycle.mjs';
import {drawRefinedFurniture,drawFurnitureContact,houseSurfaceLift,houseFurnitureTurn,furnitureArtSupportedAt} from './furniture-art.mjs';
import {visibleSurfaceItems,drawSurfaceProp} from './house-surfaces.mjs';
export {drawCar as drawHouseCar,drawCarWheels as drawVehicleWheels,drawCarHood as drawVehicleHood} from './car-art.mjs';
export function drawVehicleEffects(c,v){const e=v.effects;if(!e)return;c.save();for(const t of e.tracks||[]){c.save();c.globalAlpha*=Math.min(.44,Math.max(0,t.life)/6*.44);c.strokeStyle=c.fillStyle=t.skid?'#252922':'#3b392e';c.lineWidth=t.skid?4:3;c.lineCap='butt';if(Number.isFinite(t.x2)){c.beginPath();c.moveTo(t.x,t.y);c.lineTo(t.x2,t.y2);c.stroke();}else{c.translate(t.x,t.y);c.rotate(t.angle);c.fillRect(-2,-5,4,10);}c.restore();}for(const s of e.splashes||[]){c.globalAlpha=s.life/.6*.55;c.strokeStyle='#b7e7de';c.lineWidth=2;c.beginPath();c.arc(s.x,s.y,10+(1-s.life/.6)*18,0,Math.PI*2);c.stroke();}c.restore();}
export function drawWindow(c,w){
 const {x,y,w:width,h}=w,horizontal=width>=h;
 const r=(color,x,y,w,h)=>{if(w>0&&h>0){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}};
 if(horizontal){
  drawHouseWall(c,w);
  const sill=y+h-13, high=Math.min(sill-24,y-Math.min(24,Math.max(8,width*.31)));
  r('#473b32',x-2,high-2,width+4,sill-high+3);
  r('#927451',x,high,width,sill-high);
  r('#2d464b',x+4,high+4,width-8,sill-high-8);
  if(!w.broken){
   r('#567f80',x+6,high+6,width-12,sill-high-12);
   r('#95b9ac',x+6,high+6,width-12,3);
   r('#7da89f',x+7,high+11,(width-14)*.37,4);
   for(let i=0;i<5;i++)r('#c2d5b6',x+7+i*2,high+19-i*2,2,1);
  }else{
   for(let i=0;i<5;i++)r('#9ab7ac',x+6+i*2,sill-7-i%3,2,1+i%3);
  }
  r('#6b503d',x+width/2-2,high+3,4,sill-high-7);
  r('#bc9968',x+width/2-2,high+4,1,sill-high-8);
  r('#ad8a5d',x+2,high,width-4,2);
  r('#654d3b',x-2,sill-4,width+4,4);
  r('#d5b788',x-2,sill-5,width+3,2);
  return;
 }
 const cap=Math.min(5,width*.27), face=x+width-cap;
 r('#4a3e34',x-1,y-4,width+2,h+4);
 r('#ad8e64',x+1,y-4,width-2,h);
 r('#52777a',x+3,y,face-x-2,h-5);
 if(!w.broken){
  r('#9cbcaf',x+3,y+1,2,h-6);
  r('#c0d1b3',x+4,y+5,1,h*.27);
 }else r('#39464a',x+4,y+4,face-x-5,h-12);
 r('#55483a',face,y,cap,h);
 r('#77654b',x+2,y+h/2-1,width-4,3);
 r('#c3a776',x+2,y+h/2-1,width-5,1);
 r('#c3a776',x,y+h-2,width,2);
}
function paintFurniture(c,f){
 if(drawRefinedFurniture(c,f))return;
 const {x,y,w,h}=f;
 c.fillStyle='#342b26';c.fillRect(x,y,w,h);
 c.fillStyle='#74543a';c.fillRect(x+1,y+1,Math.max(1,w-2),Math.max(1,h-2));
 c.fillStyle='#bb925d';c.fillRect(x+2,y+1,Math.max(1,w-4),1);
}

export function drawFurniture(c,f,g={}){
 if(f.fluorescent||f.kind==='shovel_mount'){
  if(f.destroyed||f.opened)return;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(f.x+x,f.y+y,w,h);};
  if(f.fluorescent){
   box(0,-21,64,11,'#373d3e');box(1,-20,62,8,'#829193');
   for(const y of [-19,-15])box(4,y,56,2,f.lightMode==='off'?'#b9c2b9':'#efffff');
  }else{
   box(2,-14,16,4,'#493729');box(8,-20,4,23,'#382b25');box(9,-19,2,21,'#d69756');
   box(5,-24,10,7,'#273138');box(7,-22,6,3,'#b79b74');
   box(4,0,12,8,'#28343a');box(6,8,8,2,'#28343a');box(5,1,10,6,'#83979d');box(6,1,3,5,'#c3d3cb');box(7,7,6,2,'#76858b');
  }
  return;
 }
 if(f.kind==='christmas_tree'){drawChristmasTree(c,f);return;}
 if(f.kind==='wall_clock'){
  if(f.destroyed)return;
  const mount=houseClockMount(g.house,f);
  if(!mount)drawPostClock(c,f.x+f.w/2,f.y+f.h,Math.min(f.w,f.h));
  else if(!g.players)drawMountedClock(c,mount.x,mount.wall.y+mount.wall.h/2,Math.min(f.w,f.h));
  return;
 }
 if(drawTempleFixture(c,f,g))return;
 drawFurnitureContact(c,f);paintFurniture(c,f);
 for(const item of visibleSurfaceItems(g,f)){
  const x=f.x+f.w*(item.u??.5),y=f.y+f.h*(item.v??.5);
  if(furnitureArtSupportedAt(f,x,y))drawSurfaceProp(c,item,x,y-houseSurfaceLift(f),houseFurnitureTurn(f));
 }
}
