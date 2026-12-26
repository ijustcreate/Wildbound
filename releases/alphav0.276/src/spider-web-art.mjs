import {pixelLine} from './pixel-shapes.mjs';
import {vegetationWind,vegetationWindStrength} from './vegetation-motion.mjs';

const cache=new Map();
const dissolving=new WeakMap();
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

function paint(c,x,y,radius){
 const phase=(radius%13)*.31;
 c.save();c.translate(Math.round(x),Math.round(y));
 const edge=steppedRing(0,0,radius,radius*.72,phase,36);

 // Broken outer threads fray into little square-ended silk tails.
 for(let i=0;i<18;i++){
  const a=i*Math.PI*2/18+phase*.13,pt=edge[i*2],length=Math.round(radius*(.045+(i%4)*.012));
  const end={x:Math.round(pt.x+Math.cos(a)*length),y:Math.round(pt.y+Math.sin(a)*length*.72)};
  pixelLine(c,pt,end,i%3?'#d6d0df62':'#ddd6e278',1);
  if(i%3===0)c.fillRect(end.x,end.y,2,1);
 }

 // Irregular spokes and stepped cross threads make visible web silk without a
 // smooth vector overlay. The mask stays transparent so the floor reads through.
 const spokes=16;
 for(let i=0;i<spokes;i++){
  const a=i*Math.PI*2/spokes+phase*.09,pt=edge[(i*2+36)%36];
  pixelLine(c,{x:0,y:0},pt,i%3===0?'#e1dce875':'#d0cbd95b',i%4===0?2:1);
 }
 for(let band=1;band<=7;band++){
  const t=band/7,ring=steppedRing(0,0,radius*t,radius*.72*t,phase+band*.39,36);
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   if(i%3!==1)pixelLine(c,a,b,band%3===0?'#e1dce86e':'#d5d0df55',1);
  }
 }
 c.restore();
}

export function groundWebMotion(w,time=0,g={}){
 const pulse=vegetationWind(w.x,w.y,time,vegetationWindStrength(g));
 return {x:Math.round(pulse*.8),y:Math.round(Math.sin(time*1.8+w.x*.013+w.y*.009)),s:1+Math.max(-.018,Math.min(.018,pulse*.007))};
}
export function drawGroundWeb(c,w,time=0,g={}){
 if(!Number.isFinite(w.x)||!Number.isFinite(w.y)||!Number.isFinite(w.radius)||w.radius<=0)return;
 if(w.clearProgress>=1)return;
 const radius=Math.min(220,Math.max(12,Math.round(w.radius/4)*4));
 if(typeof document==='undefined'){paint(c,w.x,w.y,radius);return;}
 let entry=cache.get(radius);
 if(!entry){
  const canvas=document.createElement('canvas');canvas.width=radius*2+32;canvas.height=Math.ceil(radius*1.44)+32;
  paint(canvas.getContext('2d'),canvas.width/2,canvas.height/2,radius);
  entry={canvas};if(cache.size>=WEB_RASTER_LIMIT)cache.delete(cache.keys().next().value);cache.set(radius,entry);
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
 // The existing cached silk image breathes around its fixed collision centre;
 // Canvas scale does not modify the web radius, dissolve mask or saved state.
 const flow=groundWebMotion(w,time,g),width=Math.round(canvas.width*flow.s),height=canvas.height;
 c.drawImage(canvas,Math.round(w.x-width/2+flow.x),Math.round(w.y-height/2+flow.y),width,height);
}
export const webRasterStats=()=>({entries:cache.size,limit:WEB_RASTER_LIMIT});
