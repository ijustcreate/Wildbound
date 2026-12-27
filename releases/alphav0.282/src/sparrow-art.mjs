import {observeBabblefishCritter} from './babblefish-emotes.mjs';
import {characterLightingAt,shadeCharacterSurface} from './character-lighting.mjs';

export function sparrowLighting(frame,x,y,lift){
 return characterLightingAt(frame,{x,y},{lift,bodyHeight:9*SPARROW_SCALE});
}
import {feedingPeck} from './sparrow-foraging.mjs';
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {drawRavenWing,ravenPose} from './raven-art.mjs';

export const SPARROW_SCALE=.625;
const ink='#281e21';
const chestnut={outline:ink,shade:'#58372c',body:'#915335',light:'#c8814a'};
const buff={outline:ink,shade:'#977157',body:'#dcc09a',light:'#fff0cc'};
const mask={outline:ink,shade:ink,body:'#38282a',light:'#614033'};
const feathers={ink,black:'#67402e',shade:'#39272a',sheen:'#aa7146',glint:'#f5d59e'};
const breast={key:'sparrow-breast',material:(x,y,z)=>y>.52&&z>.06&&Math.abs(x)<.49?mask:z<.15||y>.36?buff:chestnut};
const cap={key:'sparrow-cap',material:(x,y,z)=>{
 if(z>.39||y<-.49)return chestnut;
 if(z>-.08&&z<.19&&y>-.33||z<-.18&&y>.7)return mask;
 return buff;
}};

// Native foot pivot at (0,0). Keep the raven's folded wing and dawn stretch.
// Flight uses a short, rounded fan with a bent wrist on the recovery stroke.
export const sparrowSpan=pose=>9+pose.spread*(pose.phase==='stretch'?13:6);
function flightWing(c,p,side,pose,near){
 const tip=sparrowSpan(pose),lift=pose.lift*.59;
 const bend=pose.bend||0;
 const point=(x,y,z)=>p([side*x,y,8+z]);
 const root=point(3,2,0),elbow=point(7,2,lift*.45+1+bend),wrist=point(tip-2,0,lift);
 const edge=point(tip,-3-bend,lift-.5),end=point(tip-2,-7-bend,lift*.8-1);
 const back=point(6,-8,lift*.24-1),base=point(3,-5,0);
 pixelPolygon(c,[root,elbow,wrist,edge,end,back,base],ink);
 pixelPolygon(c,[root,elbow,wrist,point(tip-1,-3,lift-.5),end,back],near?feathers.black:feathers.shade);
 for(let j=0;j<3;j++){
  const a=point(6+j*2,0,lift*(.3+j*.24));
  const b=point(tip-6+j*2,-7+j,lift*(.46+j*.2)-1);
  pixelLine(c,a,b,j===1?feathers.sheen:feathers.shade);
 }
 pixelLine(c,root,elbow,near?buff.body:feathers.sheen);
 pixelLine(c,elbow,wrist,feathers.sheen);
}
function paint(c,d,pose,peck,gripping,sleeping,inhale){
 const p=v=>projectPoint(v,d),near=d<4?1:-1;
 const line=(a,b,color,width)=>pixelLine(c,p(a),p(b),color,width);
 const poly=(points,color)=>pixelPolygon(c,points.map(p),color);
 const wingPoint=([x,y,z])=>p([x*(pose.spread ? .61 : .72),y*.72,8+(z-13)*.7]);
 const wing=side=>{
  if(pose.spread>=.05&&pose.phase!=='stretch')return flightWing(c,p,side,pose,side===near);
  drawRavenWing(c,wingPoint,side,pose,side===near,feathers);
  if(pose.spread<.05){
   line([side*4,1,9],[side*4,-5,7],ink,2);
   line([side*4,1,9],[side*4,-2,8],buff.light);
   line([side*4,-3,7],[side*3,-8,5],feathers.sheen);
  }
 };
 const tail=(pose.flight?7:9+peck*2)+pose.tail;
 poly([[-3,-4,7],[-2,-12,tail],[0,-11,tail],[2,-12,tail],[3,-4,7]],feathers.shade);
 for(const side of [-1,1]){
  const tip=[side*1.5,-12,tail];
  line([side,-3,7],tip,ink,3);
  line([side,-4,8],tip,feathers.black,2);
  line([side,-5,9],[side,-10,tail+1],feathers.sheen);
  if(gripping){
   // The toes wrap the cable at the foot pivot instead of standing on a plane.
   const hip=p([side*2,0,5]),toe={x:side*2,y:0};
   pixelLine(c,hip,toe,feathers.shade);
   c.fillStyle='#b27750';c.fillRect(toe.x-1,0,2,1);
  }else if(!pose.flight){
   line([side*2,0,5],[side*2,1,0],feathers.shade);
   line([side*2,0,0],[side*3,3,0],'#aa6545');
  }
 }
 const back=d>=3&&d<=5;
 const head=()=>{
  const y=sleeping?2:pose.flight?7:4+peck*4,z=sleeping?10:pose.flight?10:13+Math.round(pose.headTilt*.55)-peck*8;
  pixelVolume(c,[0,y,z],4.3,4.5,4.3,d,chestnut,cap);
  if(d===4)return;
  if(!back){
   const tip=[0,y+(sleeping?5:7),z-1-peck*2];
   poly([[-2,y+3,z+1],[2,y+3,z+1],tip,[0,y+4,z-2]],ink);
   line([0,y+3,z+1],tip,'#59372a',2);
   line([0,y+3,z+1],[0,y+5,z],'#e6ac68');
  }
  for(const side of d===0?[-1,1]:[near]){
   const eye=p([side*3,y+(back?1:2),z+1]);
   if(d!==0&&!back){
    line([side*4,y-1,z],[side*4,y+2,z-1],buff.light,2);
    line([side*4,y-2,z+1],[side*4,y+2,z+1],ink);
   }
   const x=Math.round(eye.x)-1,v=Math.round(eye.y);
   if(sleeping){c.fillStyle=ink;c.fillRect(x-1,v+1,3,1);continue;}
   c.fillStyle='#160f16';c.fillRect(x,v,2,2);
   c.fillStyle='#fff4cc';c.fillRect(x,v,1,1);
  }
 };
 if(back)head();
 wing(-near);
 // Only the breast expands. The folded wings, tucked head and toes stay still.
 pixelVolume(c,[0,0,7],4.5+inhale*.45,6+inhale*.8,4.5+inhale*.45,d,chestnut,breast);
 wing(near);
 if(!back)head();
}

// Bake only requested directions and poses. The cache contains no game state.
const frames=new Map();
export function sparrowPose(phase,age,id,time){
 const tick=Math.floor((phase==='perch'?time+id*.81:age)*30);
 if(phase==='stretch'){
  // Lift, hold, then fold without the flight beat or a change in footing.
  const t=tick/30,u=Math.max(0,Math.min(1,t/.36,(1.02-t)/.43));
  const reach=u*u*(3-2*u);
  return {phase,flight:false,spread:.46*reach,lift:15*reach,tail:-1.5*reach,headTilt:2*reach};
 }
 const pose=ravenPose({hp:1,raven:{phase,phaseTime:phase==='wing_open'?tick/30*2.2:age}},(tick+.01)/12);
 if(phase==='fly'){
  // Raise the elbow and draw the wrist inward on recovery, then fan out.
  const beat=tick%6;
  pose.lift=[3,15,10,-2,-14,-9][beat];
  pose.spread=[.54,.72,.94,.96,.8,.49][beat];
  pose.bend=[2,1,0,0,0,2][beat];
 }
 return pose;
}
let litFrame;
function sparrowFrame(d,phase,age,id,time,onWire,mealTime,sleeping,inhale){
 const feeding=phase==='perch';
 const tick=Math.floor((feeding?time+id*.81:age)*30);
 const peck=feedingPeck(mealTime,id)??(feeding&&!onWire?[0,.5,1,1,.5,0][Math.floor(tick/3)%21]||0:0);
 const pose=sleeping?sparrowPose('perch',0,0,0):sparrowPose(phase,age,id,time);
 const gripping=(feeding||phase==='stretch')&&onWire;
 const key=[d,phase,gripping,sleeping,inhale,feeding?Math.round(pose.headTilt*.55):phase==='landing'||phase==='stretch'?tick:tick%6,peck,Math.round(pose.tail)].join('/');
 let sprite=frames.get(key);
 if(!sprite){
  sprite=document.createElement('canvas');sprite.width=64;sprite.height=56;
  const pen=sprite.getContext('2d');pen.translate(32,36);
  paint(pen,d,pose,peck,gripping,sleeping,inhale);
  // One pixel of dark feather edge keeps the lit flank readable over grass.
  const edge=document.createElement('canvas');
  edge.width=sprite.width;edge.height=sprite.height;
  const border=edge.getContext('2d');
  for(const [x,y] of [[0,1],[1,0],[-1,0],[0,-1]])border.drawImage(sprite,x,y);
  border.globalCompositeOperation='source-in';
  border.fillStyle='#362229';border.fillRect(0,0,edge.width,edge.height);
  border.globalCompositeOperation='source-over';
  border.drawImage(sprite,0,0);
  sprite=edge;
  frames.set(key,sprite);
 }
 return sprite;
}

export function drawSparrow(c,d,phase,age,id,time,onWire=false,mealTime,lighting,sleeping=false,breath=0){
 let sprite=sparrowFrame(d,phase,age,id,time,onWire,mealTime,sleeping,0);
 // Keep the cached pose unlit. Pad to center the foot pivot for character shading.
 if(breath||lighting&&(lighting.sun||lighting.lights.length)){
  if(!litFrame){
   litFrame=document.createElement('canvas');
   litFrame.width=sprite.width;litFrame.height=72;
  }
  const pen=litFrame.getContext('2d');
  pen.clearRect(0,0,litFrame.width,litFrame.height);
  if(breath){
   // Blend two pixel poses in premultiplied alpha, keeping shared pixels opaque.
   const full=sparrowFrame(d,phase,age,id,time,onWire,mealTime,sleeping,1);
   pen.save();
   pen.globalAlpha=1-breath;pen.drawImage(sprite,0,0);
   pen.globalCompositeOperation='lighter';
   pen.globalAlpha=breath;pen.drawImage(full,0,0);
   pen.restore();
  }else pen.drawImage(sprite,0,0);
  shadeCharacterSurface(litFrame,lighting,{pixelsPerWorld:1/SPARROW_SCALE});
  sprite=litFrame;
 }
 // Scale about the foot pivot so cable contact stays fixed.
 c.drawImage(sprite,-32*SPARROW_SCALE,-36*SPARROW_SCALE,sprite.width*SPARROW_SCALE,sprite.height*SPARROW_SCALE);
}

const feedingDirections=[2,7,6,1,5,3,0];
export function drawFlockBird(c,f,dx,dy,i,time,frame){
 const t=Math.max(0,(f.age||0)-i*.052);
 if(t>=1.8)return;
 const angle=(f.angle||0)+dy*.018+dx*.009;
 const flight=Math.max(0,t-.1);
 const phase=!t?'perch':!flight?'wing_open':flight<.2?'takeoff':'fly';
 const direction=t?facingIndex(Math.cos(angle),Math.sin(angle)):
  f.fruit?facingIndex(f.fruit.x-f.x-dx,f.fruit.y-f.y-dy):feedingDirections[i];
 const run=flight*flight/(flight+.09);
 const x=f.x+dx+Math.cos(angle)*run*166,y=f.y+dy+Math.sin(angle)*run*103;
 const height=f.hop?Math.sin(f.hop.t*Math.PI)*4:flight*103+Math.sin(flight*13)*2;
 observeBabblefishCritter(c,{x,y,kind:"sparrow"},{id:(f.id??f.x+":"+f.y)+":"+i,offset:height+8});
 c.save();c.imageSmoothingEnabled=false;
 c.globalAlpha*=Math.min(1,(1.8-t)*2);
 c.translate(Math.round(x),Math.round(y));
 if(height<75){
  c.save();c.globalAlpha*=.32*(1-height/75);c.fillStyle='#241d29';
  c.scale(SPARROW_SCALE,SPARROW_SCALE);
  c.fillRect(-6,-1,12,2);c.fillRect(-4,-2,8,4);c.restore();
 }
 c.translate(0,-Math.round(height));
 drawSparrow(c,direction,phase,t,i,time,false,f.mealTime,sparrowLighting(frame,x,y,height));
 c.restore();
}
