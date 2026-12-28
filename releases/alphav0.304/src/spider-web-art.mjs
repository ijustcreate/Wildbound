import {pixelLine} from './pixel-shapes.mjs';
import {webSilkColor} from './spider-silk-palette.mjs';
import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';

const cache=new Map();
const dissolving=new WeakMap(),colonySilk=new WeakMap();
export const WEB_RASTER_LIMIT=12;
export const WEB_CLEAR_SECONDS=8;
// A feathered front travels inward without shrinking or sliding the silk.
export function webSilkOpacity(progress,distance){
 if(!(progress>0))return 1;
 if(progress>=1)return 0;
 // The longest frayed tails define the outer edge. Start fading them at once,
 // leaving the center untouched until the final quarter of the dissolve.
 const t=Math.max(0,Math.min(1,(1-progress-Math.min(1,distance/1.16)*.76)/.24));
 return t*t*(3-2*t);
}
const steppedRing=(cx,cy,rx,ry,seed=0,n=28)=>Array.from({length:n},(_,i)=>{
 const a=i*Math.PI*2/n,jitter=1+.055*Math.sin(a*3+seed)+.028*Math.sin(a*7-seed*1.7);
 return {x:Math.round(cx+Math.cos(a)*rx*jitter),y:Math.round(cy+Math.sin(a)*ry*jitter)};
});

function paint(c,x,y,radius,twilight=false){
 const phase=(radius%13)*.31;
 c.save();c.translate(Math.round(x),Math.round(y));
 const edge=steppedRing(0,0,radius,radius*.72,phase,36);

 // Broken outer threads fray into little square-ended silk tails.
 for(let i=0;i<18;i++){
  const a=i*Math.PI*2/18+phase*.13,pt=edge[i*2],length=Math.round(radius*(.045+(i%4)*.012));
  const end={x:Math.round(pt.x+Math.cos(a)*length),y:Math.round(pt.y+Math.sin(a)*length*.72)};
  pixelLine(c,pt,end,i%3?webSilkColor('#d6d0df62',twilight):webSilkColor('#ddd6e278',twilight),1);
  if(i%3===0)c.fillRect(end.x,end.y,2,1);
 }

 // Irregular spokes and stepped cross threads make visible web silk without a
 // smooth vector overlay. The mask stays transparent so the floor reads through.
 const spokes=16;
 for(let i=0;i<spokes;i++){
  const a=i*Math.PI*2/spokes+phase*.09,pt=edge[(i*2+36)%36];
  pixelLine(c,{x:0,y:0},pt,i%3===0?webSilkColor('#e1dce875',twilight):webSilkColor('#d0cbd95b',twilight),i%4===0?2:1);
 }
 for(let band=1;band<=7;band++){
  const t=band/7,ring=steppedRing(0,0,radius*t,radius*.72*t,phase+band*.39,36);
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   if(i%3!==1)pixelLine(c,a,b,band%3===0?webSilkColor('#e1dce86e',twilight):webSilkColor('#d5d0df55',twilight),1);
  }
 }
 c.restore();
}

// Every ground nest and joining strand is anchored to roots/earth. Only
// upper tree silk follows foliage; the material may still shimmer itself.
export function groundWebMotion(){return {x:0,y:0,s:1};}
// Links are distinct woven bridges, not enlarged circles. Longitudinal silk
// bows in/out from both rosettes; short cross-stitches join those strands
// into a continuous tapestry. At the endpoints they taper inside the homes.
const rows=Object.freeze([-1,-.66,-.33,0,.33,.66,1]);
export function colonySilkPoint(w,t,row){
 const length=Math.hypot(w.bx-w.ax,w.by-w.ay)||1,dx=(w.bx-w.ax)/length,dy=(w.by-w.ay)/length;
 const taper=.54+.46*Math.sin(Math.PI*t);
 const warp=Math.sin(t*Math.PI*2+row*1.15)*2.6*Math.sin(Math.PI*t);
 const v=row*w.halfWidth*taper+warp;
 return {x:w.ax+(w.bx-w.ax)*t-dy*v,y:w.ay+(w.by-w.ay)*t+dx*v};
}
function paintColonySilk(c,w,twilight=false){
 const length=Math.hypot(w.bx-w.ax,w.by-w.ay),steps=Math.max(5,Math.min(28,Math.ceil(length/13)));
 for(const [i,row] of rows.entries()){
  let a=colonySilkPoint(w,0,row);
  for(let n=1;n<=steps;n++){
   const b=colonySilkPoint(w,n/steps,row);
   pixelLine(c,a,b,i===3?webSilkColor('#dedbe679',twilight):i%3===0?webSilkColor('#d8d5e370',twilight):webSilkColor('#cac7d75b',twilight),i===3?2:1);a=b;
  }
 }
 // Varied sag and node spacing gives the silk a handmade shape rather than a
 // grid, while staying near the physical link's capsule edge.
 const bands=Math.max(3,Math.min(18,Math.floor(length/14)));
 for(let n=1;n<=bands;n++){
  const t=n/(bands+1),bend=(n%2?1:-1)*Math.min(.035,3/Math.max(1,length));
  let a=colonySilkPoint(w,t+bend,rows[0]);
  for(let i=1;i<rows.length;i++){
   const b=colonySilkPoint(w,Math.max(0,Math.min(1,t+bend*rows[i]*rows[i])),rows[i]);
   pixelLine(c,a,b,n%3===0?webSilkColor('#ddd7e176',twilight):webSilkColor('#ccc8d761',twilight),1);a=b;
  }
 }
 for(let i=0;i<4;i++){
  const t=.18+i*.21,row=i%2?1:-1,a=colonySilkPoint(w,t,row);
  const b=colonySilkPoint(w,Math.min(1,t+.026),row*1.12);
  pixelLine(c,a,b,webSilkColor('#dbd3e272',twilight),1);
 }
}
function twilightSilk(g){return g?.trainTest?.activeTwilightReality===true;}
function circleShimmer(c,w,time,radius,flow){
 const phase=(radius%13)*.31,edge=steppedRing(0,0,radius,radius*.72,phase,36);
 c.save();const baseAlpha=c.globalAlpha;
 for(let i=0;i<6;i++){
  // Vary direction and speed per nest without random flicker. Each compact
  // glint advances along the same original spoke as the visible silk.
  const spoke=(i*5+Math.abs(Math.floor(w.x+w.y))%16)%16,a=edge[spoke*2];
  const t=(time*.24+i*.183+((Math.abs(w.x+w.y*2)%71)/71))%1;
  const light=Math.sin(t*Math.PI);if(light<.08)continue;
  const alpha=webSilkOpacity(w.clearProgress,t)*(.12+.29*light);
  const point=q=>({x:w.x+flow.x+a.x*q*flow.s,y:w.y+flow.y+a.y*q});
  if(alpha<=0)continue;
  c.globalAlpha=baseAlpha*alpha;
  pixelLine(c,point(Math.max(.02,t-.019)),point(Math.min(.99,t+.019)),i%2?'#b5dcff':'#8bc5fb',1);
 }
 c.restore();
}
function linkShimmer(c,w,time,offset){
 c.save();const baseAlpha=c.globalAlpha,opacity=Math.max(0,1-(w.clearProgress||0));if(opacity<=0){c.restore();return;}
 for(let i=0;i<5;i++){
  const lane=rows[(i*3+Math.abs(Math.floor(w.x+w.y))%rows.length)%rows.length];
  const t=(time*.23+i*.211+((Math.abs(w.x+w.y)%73)/73))%1,light=Math.sin(t*Math.PI),a=colonySilkPoint(w,Math.max(0,t-.025),lane),b=colonySilkPoint(w,Math.min(1,t+.025),lane);
  const alpha=opacity*(.13+light*.29);c.globalAlpha=baseAlpha*alpha;
  pixelLine(c,{x:a.x+offset.x,y:a.y+offset.y},{x:b.x+offset.x,y:b.y+offset.y},i%2?'#b5dcff':'#8bc5fb',1);
 }
 c.restore();
}
function linkRaster(w,twilight){
 if(typeof document==='undefined')return null;
 let entry=colonySilk.get(w),now=globalThis.performance?.now?.()??Date.now();
 if(entry&&entry.twilight!==twilight){colonySilk.delete(w);entry=null;}
 if(entry&&(!railwayRasterReady(entry.canvas)||now>=entry.nextCheck)){
  let healthy=false;
  try{healthy=railwayRasterReady(entry.canvas)&&entry.pen.getImageData(entry.checkX,entry.checkY,1,1).data[3]>0;}catch{}
  if(!healthy){colonySilk.delete(w);entry=null;}else entry.nextCheck=now+1500;
 }
 if(!entry){
  const margin=Math.ceil(w.halfWidth*1.18)+10,left=Math.floor(Math.min(w.ax,w.bx)-margin),top=Math.floor(Math.min(w.ay,w.by)-margin);
  const {canvas,context:pen}=railwayRaster(Math.ceil(Math.abs(w.bx-w.ax)+margin*2+2),Math.ceil(Math.abs(w.by-w.ay)+margin*2+2),'forest-colony-silk');
  if(!pen)return null;pen.translate(-left,-top);paintColonySilk(pen,w,twilight);pen.setTransform(1,0,0,1,0,0);
  const middle=colonySilkPoint(w,.5,0),checkX=Math.round(middle.x-.5)-left,checkY=Math.round(middle.y-.5)-top;
  entry={canvas,pen,left,top,checkX,checkY,nextCheck:now+1500,twilight};
  try{if(pen.getImageData(checkX,checkY,1,1).data[3]>0)colonySilk.set(w,entry);}catch{}
 }
 return entry;
}
export function drawColonyGroundWeb(c,w,time=0,g={}){
 if(w.clearProgress>=1||![w.ax,w.ay,w.bx,w.by,w.halfWidth].every(Number.isFinite)||!(w.halfWidth>0))return;
 const opacity=Math.max(0,1-(w.clearProgress||0)),twilight=twilightSilk(g);
 const offset=groundWebMotion(w,time,g),raster=linkRaster(w,twilight);
 c.save();c.globalAlpha*=opacity;
 const paint=()=>{if(raster)c.drawImage(raster.canvas,raster.left+offset.x,raster.top+offset.y);else{c.save();c.translate(offset.x,offset.y);paintColonySilk(c,w,twilight);c.restore();}};
 paint();
 // Twilight receives modest extra light even without a moving glint; no
 // colored wash or haze in the daylight material.
 if(twilight){c.globalAlpha*=.17;paint();}
 c.restore();
 if(twilight)linkShimmer(c,w,time,offset);
}

export function drawGroundWeb(c,w,time=0,g={}){
 if(w.wildColonyLink)return drawColonyGroundWeb(c,w,time,g);
 if(!Number.isFinite(w.x)||!Number.isFinite(w.y)||!Number.isFinite(w.radius)||w.radius<=0)return;
 if(w.clearProgress>=1)return;
 const radius=Math.min(220,Math.max(12,Math.round(w.radius/4)*4));
 const twilight=twilightSilk(g);
 if(typeof document==='undefined'){
  paint(c,w.x,w.y,radius,twilight);
  if(twilight){c.save();c.globalAlpha*=.17;paint(c,w.x,w.y,radius,twilight);c.restore();circleShimmer(c,w,time,radius,{x:0,y:0,s:1});}
  return;
 }
 const key=radius+":"+Number(twilight);
 let entry=cache.get(key);
 if(!entry){
  const canvas=document.createElement('canvas');canvas.width=radius*2+32;canvas.height=Math.ceil(radius*1.44)+32;
  paint(canvas.getContext('2d'),canvas.width/2,canvas.height/2,radius,twilight);
  entry={canvas};if(cache.size>=WEB_RASTER_LIMIT)cache.delete(cache.keys().next().value);cache.set(key,entry);
 }
 let canvas=entry.canvas;
 if(w.clearProgress>0){
  if(!entry.pixels){
   entry.image=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);entry.pixels=[];
   for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const i=(y*canvas.width+x)*4+3,alpha=entry.image.data[i];
    if(alpha)entry.pixels.push({i,alpha,distance:Math.hypot((x-canvas.width/2)/radius,(y-canvas.height/2)/(radius*.72))});
   }
  }
  let frame=dissolving.get(w);
  if(!frame||frame.entry!==entry){
   const surface=document.createElement('canvas');surface.width=canvas.width;surface.height=canvas.height;
   frame={entry,canvas:surface,image:new ImageData(new Uint8ClampedArray(entry.image.data),canvas.width,canvas.height)};dissolving.set(w,frame);
  }
  const step=Math.floor(w.clearProgress*240);
  if(frame.step!==step){
   for(const p of entry.pixels)frame.image.data[p.i]=Math.round(p.alpha*webSilkOpacity(step/240,p.distance));
   frame.canvas.getContext('2d').putImageData(frame.image,0,0);frame.step=step;
  }
  canvas=frame.canvas;
 }
 // Fixed earth anchors do not slide with wind. Shimmer and clearing remain material-only.
 const flow=groundWebMotion(w,time,g),width=Math.round(canvas.width*flow.s),height=canvas.height;
 const x=Math.round(w.x-width/2+flow.x),y=Math.round(w.y-height/2+flow.y);
 c.drawImage(canvas,x,y,width,height);
 if(twilight){
  c.save();c.globalAlpha*=.17;c.drawImage(canvas,x,y,width,height);c.restore();
  circleShimmer(c,w,time,radius,flow);
 }
}
export const webRasterStats=()=>({entries:cache.size,limit:WEB_RASTER_LIMIT});
