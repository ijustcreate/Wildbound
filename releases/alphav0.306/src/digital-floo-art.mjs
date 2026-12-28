import {digitalFlooScanProgress} from './digital-floo.mjs';
import {cameraSettings} from './multiplayer-camera.mjs';
export const digitalFlooReducedMotion=()=>cameraSettings().reducedMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const px=(c,color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};

export function drawDigitalFlooFlash(c,w,h,progress,reduced=false){
 const fade=(1-progress)**2;
 c.save();
 // Single low-luminance blue pulse (not a repetitive strobe). A translating
 // scan raster replaces the ordinary circular emerald portal rays.
 c.fillStyle='rgba(9,34,76,'+(fade*(reduced?.17:.48))+')';c.fillRect(0,0,w,h);
 if(!reduced){
  const line=Math.round(-h*.12+progress*h*1.42);
  c.globalAlpha=fade*.6;px(c,'#2588ce',0,line-3,w,7);
  c.globalAlpha=fade*.8;px(c,'#96eaff',0,line,w,1);
  c.globalAlpha=fade*.14;
  for(let y=(Math.floor(progress*14)%6);y<h;y+=6)px(c,'#6fc1e6',0,y,w);
  c.globalAlpha=fade*.5;
  const span=Math.min(w,h),step=Math.max(6,Math.floor(span/42));
  for(let i=0;i<18;i++){
   const x=Math.round(w*.5+(i-8.5)*step*3),y=Math.round(line+(i%4-1.5)*step);
   px(c,i%3?'#64b5ef':'#d4f5ff',x,y,step-2,1+(i%2));
  }
 }
 c.restore();
}

// Render the actor exactly once into the normal destination camera, clipping
// the actual equipped sprite from head to feet. A short segmented blue raster
// follows the reveal edge, not an opaque rectangle over the character.
export function drawDigitalFlooActor(c,g,p,size,paint){
 const u=digitalFlooScanProgress(g,p);
 if(u>=1||digitalFlooReducedMotion()){paint();return;}
 const x=Math.round(p.x),y=Math.round(p.y),top=Math.round(y-size*1.18),bottom=Math.round(y+size*.12),edge=Math.floor(top+(bottom-top)*u);
 c.save();c.beginPath();c.rect(x-100,top,200,Math.max(0,edge-top+1));c.clip();paint();c.restore();
 c.save();
 const glow=Math.min(1,u*8,(1-u)*8);
 if(glow>0){
  c.globalAlpha=glow*.28;px(c,'#286add',x-21,edge-2,42,5);
  c.globalAlpha=glow*.86;px(c,'#a2edff',x-17,edge,34,1);
  px(c,'#63bdf2',x-23,edge-3,4,1);px(c,'#63bdf2',x+19,edge+2,4,1);
  c.globalAlpha=glow*.56;px(c,'#77d7fd',x-14,edge-3,8,1);px(c,'#77d7fd',x+5,edge-4,8,1);
 }
 c.restore();
}
