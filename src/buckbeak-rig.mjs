import {facingIndex} from './actor-projection.mjs';
import {defaultPintoHorseMotion,pintoHorsePose,validatePintoHorseMotion} from './pinto-horse-rig.mjs';
import {drawPintoHorse} from './pinto-horse-art.mjs';
export function defaultBuckbeakMotion(){
 const m=defaultPintoHorseMotion();m.name='Buckbeak / feathered Hippogriff';m.shape={...m.shape,bodyWidth:8,bodyHeight:7.6,headWidth:4.2,wingCoverts:13};
 Object.assign(m.palette,{outline:'#34353a',body:'#898782',shade:'#5b5d62',light:'#b8b6aa',mane:'#68666a',maneLight:'#b7b2a2',hoof:'#423f42',eye:'#d99b4c',white:'#c1bbae',whiteShade:'#878985',whiteLight:'#eee7d3',feather:'#9fa49d',featherShade:'#777b7a',featherLight:'#d3d0bd',featherTip:'#4f5559',flightShade:'#66686d',flightBody:'#8c8b85',flightLight:'#b2b0a2'});
 return m;
}
export const buckbeakMotion=defaultBuckbeakMotion();
export function replaceBuckbeakMotion(m){if(!validatePintoHorseMotion(m))throw Error('Invalid Buckbeak rig');Object.assign(buckbeakMotion,structuredClone(m));visitorFrames.clear();}
export function buckbeakPose(a,time,m=buckbeakMotion,supplied=null){
 const moving=!!a.moving,action=m.clips[a.animationAction]?a.animationAction:moving?'walk':'idle',clip=m.clips[action],flight=['fly','glide','takeoff','land'].includes(action);
 const frame=a.playerFrame??(Number.isFinite(a.poseTime)?a.poseTime*(clip.length-1):moving&&!flight&&Number.isFinite(a.step)?a.step/(.13*29)*clip.length:time*clip.fps);
 const raw=supplied||pintoHorsePose({...a,winged:true,animationAction:action,playerFrame:frame,flightBlend:flight?1:0,flightHeight:flight?Math.max(1,a.flightHeight||0):0},time,m),pose=Object.fromEntries(Object.entries(raw).map(([n,p])=>[n,[...p]]));
 // Keep actual horse foot contacts. Eagle head is shorter and upright
 // relative to the horse skull; wider wings retain the exact flap timing.
 for(const n of ['muzzle','jaw'])pose[n]=pose.head.map((v,i)=>v+(raw[n][i]-raw.head[i])*.55);
 for(const side of ['L','R']){const root=pose['wingRoot'+side];for(const n of ['wingElbow','wingWrist','wingTip'])pose[n+side]=pose[n+side].map((v,i)=>root[i]+(v-root[i])*(flight?1.19:1.02));}
 return pose;
}
export function drawBuckbeakNative(c,a,time,m=buckbeakMotion,supplied=null){
 const pose=buckbeakPose(a,time,m,supplied),flight=['fly','glide','takeoff','land'].includes(a.animationAction);
 drawPintoHorse(c,{...a,coat:'buckbeak',winged:true,tacked:false,noHorseShadow:!!a.portrait||a.noHorseShadow,flightHeight:flight?(a.flightHeight||0):0},time,m,pose);
}

const visitorFrames=new Map();
export const BUCKBEAK_VISITOR_CACHE_LIMIT=96;
export function drawBuckbeakVisitor(c,a,time){
 if(a.portrait||(!globalThis.OffscreenCanvas&&!globalThis.document)){drawBuckbeakNative(c,a,time);return true;}
 const d=facingIndex(a.faceX,a.faceY),action=a.moving?'walk':'idle',clip=buckbeakMotion.clips[action],raw=a.moving?(a.step||0)/(.13*29)*clip.length:time*clip.fps;
 const frame=Math.floor(((raw%clip.length+clip.length)%clip.length)/clip.length*12)/12*clip.length;
 const key=[d,action,frame].join(':');let surface=visitorFrames.get(key);
 if(!surface){
  surface=globalThis.OffscreenCanvas?new OffscreenCanvas(112,80):document.createElement('canvas');surface.width=112;surface.height=80;
  const pen=surface.getContext('2d');pen.translate(56,68);
  drawBuckbeakNative(pen,{...a,x:0,y:0,animationAction:action,playerFrame:frame,noHorseShadow:true},time);
  if(visitorFrames.size>=BUCKBEAK_VISITOR_CACHE_LIMIT)visitorFrames.delete(visitorFrames.keys().next().value);
  visitorFrames.set(key,surface);
 }
 c.save();c.imageSmoothingEnabled=false;const x=Math.round(a.x),y=Math.round(a.y);
 c.fillStyle='#25263441';c.fillRect(x-14,y,28,2);c.fillRect(x-11,y+2,22,1);
 c.drawImage(surface,x-56,y-68);c.restore();return true;
}
