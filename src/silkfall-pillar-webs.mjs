import {weave} from './silkfall-webs.mjs';
import {webSilkOpacity} from './spider-web-art.mjs';

// The grounds beside Silkfall's arch have two tall ruined pillars. Webs may
// climb their faces only if an ordinary living (or dissolving) spider web's
// actual ground radius reaches the foot. No freestanding collision/terrain.
export function silkfallWebAnchorStrength(webs=[],x,y){
 let left=0,right=0;
 for(const w of webs||[]){
  if(!w.wildNest||w.wildColonyLink||w.room!=='surface'||!(w.radius>0)||w.clearProgress>=1)continue;
  for(const side of [-1,1]){
   const distance=Math.hypot(w.x-(x+side*104),w.y-y),reach=w.radius+15;
   if(distance>=reach)continue;
   const opacity=webSilkOpacity(w.clearProgress,distance/reach);
   if(side<0)left=Math.max(left,opacity);else right=Math.max(right,opacity);
  }
 }
 return {left,right,cross:Math.min(left,right)};
}
const surfaces=new Map();
function paint(c,x,y,kind){
 const side=kind==='left'?-1:1,p=(u,v)=>({x:x+u*side,y:y+v});
 // Each fan is stretched between the masonry face, arch rib and foot.
 // The upper connection leaves the central opening largely unobstructed.
 if(kind==='cross'){
  const at=(u,v)=>({x:x+u,y:y+v});
  weave(c,at(-3,-87),[at(-95,-82),at(-75,-103),at(-38,-108),at(16,-110),at(55,-100),at(95,-82),at(75,-66),at(35,-70),at(-35,-70),at(-75,-66)],194,5,false);
 }else{
  weave(c,p(87,-29),[p(56,-64),p(85,-83),p(106,-92),p(115,-52),p(112,-12),p(105,1),p(78,5),p(66,-22)],side===1?171:179,6,false);
 }
}
function raster(kind){
 if(typeof document==='undefined')return null;
 let canvas=surfaces.get(kind);
 if(!canvas){canvas=document.createElement('canvas');canvas.width=260;canvas.height=142;paint(canvas.getContext('2d'),130,120,kind);surfaces.set(kind,canvas);}
 return canvas;
}
export function drawSilkfallPillarWebs(c,x,y,state){
 for(const kind of ['left','right','cross']){
  const opacity=state[kind];if(!(opacity>0))continue;
  c.save();c.globalAlpha*=opacity*(kind==='cross'?.62:.9);
  const canvas=raster(kind);if(canvas)c.drawImage(canvas,Math.round(x-130),Math.round(y-120));else paint(c,x,y,kind);
  c.restore();
 }
}
