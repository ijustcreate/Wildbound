import {drawOrientedPixelVolume} from './murk-wolf-pixels.mjs';
import {projectPoint} from './player-motion.mjs';
import {gearPalette} from './gear-art.mjs';
import {HUMANOID_PIXEL,pixelPolygon} from './pixel-shapes.mjs';
import {ellipse} from './player-motion.mjs';
import {humanoidArmFrames,humanoidBand as band,humanoidChestFrame} from './default-explorer-art.mjs';

const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const unit=v=>{const len=Math.hypot(...v)||1;return v.map(n=>n/len);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t);
const cache=new Map();
function basis(up,right=[1,0,0]){
  const z=unit(up),y=unit(cross(z,right));return [unit(cross(y,z)),y,z];
}
function material(color,join=false){
  const p=gearPalette(null,color);
  return {body:p.base,shade:p.dark,light:p.light,outline:join?p.dark:p.ink};
}
function volume(c,origin,axes,radii,d,palette,project){
  // Each local piece is cached on its own orientation, palette and geometry;
  // translation never invalidates it. Bound the cache during long play sessions.
  const step=c.__humanoidDetail?HUMANOID_PIXEL:1;
  if(typeof document==='undefined'||!c.drawImage){
    const offset=project(origin,d).y-projectPoint(origin,d).y;
    if(!offset||!c.translate)return drawOrientedPixelVolume(c,origin,axes,radii,d,palette,step);
    c.save();c.translate(0,offset);
    try{return drawOrientedPixelVolume(c,origin,axes,radii,d,palette,step);}
    finally{c.restore();}
  }
  const rounded=axes.map(v=>v.map(n=>Math.round(n*32)/32));
  const key=JSON.stringify([rounded,radii.map(n=>Math.round(n*8)/8),d,palette,step]);
  let image=cache.get(key);
  if(!image){
    image=document.createElement('canvas');image.width=image.height=48/step;
    const pen=image.getContext('2d');pen.scale(1/step,1/step);pen.translate(24,24);
    drawOrientedPixelVolume(pen,[0,0,0],rounded,radii,d,palette,step);
    if(cache.size>=384)cache.delete(cache.keys().next().value);
    cache.set(key,image);
  }
  const p=project(origin,d);c.save();c.imageSmoothingEnabled=false;
  c.drawImage(image,Math.round(p.x/step)*step-24,Math.round(p.y/step)*step-24,48,48);c.restore();
}
function segment(c,a,b,width,d,color,project){
  const p=project(a,d),q=project(b,d),mat=material(color,true);
  const length=Math.hypot(q.x-p.x,q.y-p.y)||1,nx=-(q.y-p.y)/length,ny=(q.x-p.x)/length;
  const shape=(radius,taper=1)=>[{x:p.x+nx*radius,y:p.y+ny*radius},{x:q.x+nx*radius*taper,y:q.y+ny*radius*taper},{x:q.x-nx*radius*taper,y:q.y-ny*radius*taper},{x:p.x-nx*radius,y:p.y-ny*radius}];
  pixelPolygon(c,shape(width/2+.4,.8),mat.outline);
  ellipse(c,p.x,p.y,width/2,width/2,mat.outline);ellipse(c,q.x,q.y,width*.4,width*.4,mat.outline);
  pixelPolygon(c,shape(Math.max(.6,width/2-.3),.8),mat.body);
  const offset=width*.22;
  pixelPolygon(c,[{x:p.x-nx*offset-.5,y:p.y-ny*offset},{x:q.x-nx*offset-.5,y:q.y-ny*offset},{x:q.x-nx*offset+.3,y:q.y-ny*offset},{x:p.x-nx*offset+.3,y:p.y-ny*offset}],mat.light);
}
export function drawNativeArm(c,points,side,d,shirt,skin,part='all',longSleeve=false,hook=false,cuffColor='#cb9e63',project=projectPoint){
  const shoulder=points['shoulder'+side],elbow=points['elbow'+side],hand=points['hand'+side];
  const right=unit(sub(points.shoulderR,points.shoulderL));
  const [s,e,h]=[shoulder,elbow,hand].map(point=>project(point,d));
  const {upper,lower}=humanoidArmFrames(s,e,h);
  const tones=material(skin),sleeve=material(shirt);
  const joint=longSleeve?sleeve:tones;
  const cuff=upper.length*(longSleeve?1:.56);
  if(part!=='lower'){
    band(c,upper,-1.25,upper.length,2.3,1.72,tones.outline);
    band(c,upper,-.8,upper.length,1.82,1.24,joint.body);
    band(c,upper,-1.25,cuff,2.38,longSleeve?1.72:2.06,sleeve.outline);
    band(c,upper,-.89,cuff,1.86,longSleeve?1.24:1.55,sleeve.body);
    band(c,upper,-.55,cuff*.7,.66,.5,sleeve.light,-.65);
  }
  if(part!=='upper'){
    band(c,lower,0,lower.length+.35,1.72,1.37,tones.outline);
    band(c,lower,0,lower.length+.18,1.24,.91,joint.body);
    if(longSleeve){
      band(c,lower,0,lower.length*.86,1.72,1.72,sleeve.outline);
      band(c,lower,0,lower.length*.78,1.24,1.23,sleeve.body);
      band(c,lower,lower.length*.7,lower.length*.84,1.44,1.42,cuffColor);
      band(c,lower,lower.length*.86,lower.length+.18,1.07,.91,tones.body);
    }
    if(hook)return true;
    volume(c,hand,basis(sub(hand,elbow),right),[1.65,1.25,1.8],d,material(skin),project);
    const thumb=project(hand.map((v,i)=>v+right[i]*(side==='L'?1:-1)*1.1),d),p=material(skin);
    c.fillStyle=p.light;c.fillRect(Math.round(thumb.x),Math.round(thumb.y),1,1);
  }
  return true;
}
export function drawNativeLeg(c,points,side,d,color,project=projectPoint){
  const hip=points['hip'+side],knee=points['knee'+side],foot=points['foot'+side];
  segment(c,hip,knee,4.8,d,color,project);
  segment(c,knee,foot,3.9,d,color,project);
  return true;
}
export function drawNativeTorso(c,points,d,color,skin,stripe,project=projectPoint,minHalfWidth=0){
  const view=(Math.round(d)%8+8)%8;
  // Let the collar support the jaw instead of exposing a narrow skin post.
  segment(c,points.chest,mix(points.chest,points.head,.64),3.8,d,skin,project);
  const projected=Object.fromEntries(['chest','pelvis','shoulderL','shoulderR'].map(key=>[key,project(points[key],d)]));
  const frame=humanoidChestFrame(projected,d),half=Math.max(minHalfWidth,frame.width),at=frame.point;
  const mat=material(color),end=Math.max(4,frame.length),waist=half*.74;
  const poly=(pairs,fill)=>pixelPolygon(c,pairs.map(([along,cross])=>{const [x,y]=at(along,cross);return {x,y};}),fill);
  poly([[-1.65,-half+.9],[-1.65,half-.9],[.2,half],[2.5,half-.25],[end+1,waist],[end+1,-waist],[2.5,-half+.25],[.2,-half]],mat.shade);
  poly([[-1.1,-half+1.05],[-1.1,half-1.05],[.5,half-.5],[2.3,half-.67],[end+.25,waist-.55],[end+.25,-waist+.55],[2.3,-half+.67],[.5,-half+.5]],mat.body);
  poly([[.1,-half+.65],[.65,-.35],[end-2,-1.05],[end-.7,-waist+.7],[2,-half+.72]],mat.light);
  poly([[.6,half-.55],[2.25,half-.73],[end+.25,waist-.55],[end+.25,waist*.22],[end-1,waist*.46]],mat.shade);
  if(stripe){
    for(const t of [.31,.68]){
      const y=end*t,w=half*(.83-t*.16);
      band(c,frame,y-.9,y+.8,w,w-.18,stripe);
    }
  }
  if(view>=3&&view<=5)poly([[-1.08,-half*.7],[-1.08,half*.7],[.35,half*.62],[1.22,0],[.35,-half*.62]],mat.shade);
  else{
    const center=-Math.sin(d*Math.PI/4)*half*.48;
    const collarWidth=(view===2||view===6)?1.1:1.7;
    poly([[-1.1,center-collarWidth],[-1.1,center+collarWidth],[1.65,center]],mat.shade);
    band(c,frame,1.1,end*.65,.36,.28,mat.shade,center);
  }
  return true;
}
export function drawNativePelvis(c,points,d,color,plain=false,project=projectPoint){
  const right=unit(sub(points.hipR,points.hipL)),axes=basis(sub(points.chest,points.pelvis),right);
  const center=mix(points.hipL,points.hipR);center[2]+=.7;
  volume(c,center,axes,[Math.hypot(...sub(points.hipR,points.hipL))/2+1.6,2.4,2.4],d,material(color),project);
  const waist=points.pelvis.map((v,i)=>v+axes[1][i]*2.5),p=project(waist,d);
  if(!plain&&(d<3||d>5)){c.fillStyle='#624735';c.fillRect(Math.round(p.x)-3,Math.round(p.y)-1,7,1);c.fillStyle='#bda16c';c.fillRect(Math.round(p.x)-1,Math.round(p.y)-1,2,1);}
  return true;
}
