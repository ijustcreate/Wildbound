import {forestHash,forestNoise} from './forest-landscape.mjs';
import {wildTrailCover} from './wild-terrain-transitions.mjs';
import {wildLandsGround,wildLandsSurfaceAt,overlookEastSnowAt} from './wild-lands-world.mjs';

const span=224,step=4,pixel=2,survey=12,reach=292;
const frost=['#a9bfc0','#bbcfcf','#c9d9d6','#d5e2dd','#e0e9df'];
const sod=['#4b6538','#53713d','#5d7943','#687f49','#748850'];
const debris=['#798168','#8d9071','#775f46','#927955'];
const thawMasks=new WeakMap();
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const u=clamp(n);return u*u*(3-2*u);};

function surveySide(design,wall,top,rows,side){
 return Array.from({length:rows},(_,row)=>{
  const y=top+row*survey;
  let snow=Infinity;
  for(let distance=48;distance<=reach;distance+=survey){
   const x=wall+side*distance;
   if(wildLandsGround(design,x,y,false)==='ice'){snow=distance;break;}
  }
  return snow;
 });
}

function grassDetail(c,x,y,grain,cluster,edge,base){
 if(grain>.93&&cluster>.48){
  c.fillStyle='#415d37';c.fillRect(x,y+1,2,1);
  c.fillStyle=edge>.16?'#acb9a1':'#8a9a5f';c.fillRect(x+1,y-1,1,2);
  if(grain>.97){c.fillStyle='#738951';c.fillRect(x-1,y,1,2);}
 }else if(grain>.80&&edge>.04){
  c.fillStyle=debris[Math.min(debris.length-1,Math.floor(cluster*debris.length))];
  c.fillRect(x+1,y+1,1,1);
  if(grain>.88)c.fillRect(x+2,y,1,1);
 }else if(grain<.065){
  c.fillStyle=sod[Math.max(0,base-1)];c.fillRect(x,y+1,2,1);
 }
}

function snowDetail(c,x,y,grain,edge,index){
 if(grain>.85&&edge<.76){
  c.fillStyle='#e8eee6';c.fillRect(x,y+1,2,1);
  if(grain>.965)c.fillRect(x+1,y,1,1);
 }else if(grain<.14){
  c.fillStyle=frost[Math.max(0,index-1)];c.fillRect(x,y,grain<.04?2:1,1);
 }
}

function buildThaw(design,maze,side){
 const wall=side<0?maze.x:maze.x+maze.w,top=maze.y-64;
 const height=Math.ceil((maze.h+110)/step)*step;
 const rows=surveySide(design,wall,top,Math.ceil(height/survey)+1,side);
 const canvas=document.createElement('canvas');canvas.width=span/pixel;canvas.height=height/pixel;
 const c=canvas.getContext('2d'),origin=side>0?wall:wall-span;
 const nativeWater=new Map();
 for(let row=0;row<height/step;row++){
  const wy=top+row*step+2,r=Math.min(rows.length-2,Math.floor((row*step+2)/survey));
  const neighbours=rows.slice(Math.max(0,r-3),r+5).filter(Number.isFinite);
  if(!neighbours.length)continue;
  const start=neighbours.reduce((a,b)=>a+b,0)/neighbours.length;
  const rowWeight=smooth(neighbours.length/5);
  const bend=Math.sin(wy*.038)*12+Math.cos(wy*.018+.7)*20+Math.sin(wy*.089)*7;
  const cy=Math.floor(wy/16),topFade=smooth((wy-top)/75),bottomFade=smooth((top+height-wy)/82);
  for(let col=0;col<span/step;col++){
   const wx=origin+col*step+2,distance=(wx-wall)*side,cx=Math.floor(wx/16),key=cx+cy*2048;
   let dry=nativeWater.get(key);
   if(dry===undefined){dry=wildLandsSurfaceAt(design,cx*16+8,cy*16+8)==='grass';nativeWater.set(key,dry);}
   if(!dry||side>0&&overlookEastSnowAt(design,wx,wy))continue;
   const ramp=forestNoise(wx/34,wy/34,117),grain=forestHash(wx,wy),macro=forestNoise(wx/115,wy/115,42);
   const line=start+Math.min(24,start*.2)+bend+(ramp-.45)*34;
   const frozen=smooth((distance-line+26)/68)*rowWeight;
   const inner=smooth(distance/27),outer=smooth((span-distance)/66);
   // The transition grows/shrinks in individual turf clusters before the blend ends.
   // Keep the thaw from painting over the trail on the east approach.
   c.globalAlpha=inner*outer*topFade*bottomFade*rowWeight*(1-wildTrailCover(wx,wy));
   if(c.globalAlpha<.015)continue;
   const grassIndex=Math.min(4,Math.floor((macro*.7+ramp*.3)*5));
   const snowIndex=Math.min(4,Math.floor((ramp*.84+grain*.16)*5));
   const ragged=frozen+(ramp-.5)*.57+(grain-.5)*.32;
   const snow=ragged>.39,index=ragged>.62?snowIndex:Math.max(0,snowIndex-2);
   const x=col*step/pixel,y=row*step/pixel;
   c.fillStyle=snow?frost[index]:sod[grassIndex];c.fillRect(x,y,2,2);
   if(snow)snowDetail(c,x,y,grain,ragged,index);
   else grassDetail(c,x,y,grain,ramp,ragged,grassIndex);
  }
 }
 c.globalAlpha=1;
 return {canvas,origin,top,height};
}

export function drawOverlookThaw(c,design,maze,visible){
 let sides=thawMasks.get(design);
 if(!sides){sides=new Map();thawMasks.set(design,sides);}
 for(const side of [-1,1]){
  const wall=side<0?maze.x:maze.x+maze.w;
  // Test each narrow strip separately so the opposite side needn't build at first view.
  const first=maze.y-50,last=maze.y+maze.h+45;
  let seen=false;
  for(let y=first;y<last&&!seen;y+=192)seen=visible({x:wall+side*span/2,y},140);
  if(!seen)continue;
  if(!sides.has(side))sides.set(side,buildThaw(design,maze,side));
  const {canvas,origin,top,height}=sides.get(side);
  c.save();c.imageSmoothingEnabled=false;c.drawImage(canvas,origin,top,span,height);c.restore();
 }
}
