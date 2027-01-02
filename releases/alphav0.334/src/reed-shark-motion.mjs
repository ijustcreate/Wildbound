import {paintWildEye} from './night-wildlife.mjs';
import { facingIndex, limb, poseAt, projectPoint, validateMotion } from './player-motion.mjs';
import { pixelPolygon } from './pixel-shapes.mjs';
import { paintLayers } from './render-order.mjs';
import { warpStalkerStride } from './reed-shark-stride.mjs';
import { REED_SHARKS, reedShark } from './reed-shark-data.mjs';

const palettes = {
 mako:{outline:'#28323a',shade:'#374b59',body:'#4a6576',light:'#7290a0',belly:'#c0b99a',accent:'#abbdbb',eye:'#e7ad49'},
 leopard:{outline:'#49392c',shade:'#775135',body:'#aa774a',light:'#ce9e64',belly:'#dab78c',accent:'#573b2d',eye:'#f0b95f'},
 white:{outline:'#292b34',shade:'#454654',body:'#5c5e6e',light:'#858696',belly:'#dfd8c2',accent:'#f4ead4',eye:'#e2ab45'},
 streamer:{outline:'#292630',shade:'#393542',body:'#565062',light:'#756e77',belly:'#eee1bf',accent:'#dbaf39',eye:'#f9c74c'},
};
const axes = {
 pelvis:[null,0,-14,25],chest:['pelvis',0,10,29],head:['chest',0,21,29],snout:['head',0,32,25],
 jaw:['head',0,25,20],eyeL:['head',-8,23,30],eyeR:['head',8,23,30],
 fin:['chest',0,3,41],finTip:['fin',0,-12,57],ribbon:['finTip',0,-57,55],
 hip:['pelvis',0,-21,25],knee:['hip',0,-11,13],rearPaw:['knee',0,-26,2],
 shoulderL:['chest',-9,11,24],elbowL:['shoulderL',-14,4,12],frontPawL:['elbowL',-15,16,2],
 shoulderR:['chest',9,11,24],elbowR:['shoulderR',14,4,12],frontPawR:['elbowR',15,16,2],
};
const resting = Object.fromEntries(Object.entries(axes).map(([name,[parent,...position]])=>[name,{parent,position}]));
const shape = { bodyWidth:11, headWidth:9, claws:6, finWidth:2, legWidth:6.5 };

function makeClip(name,{duration,loop,values}){
 const length=values.length,fps=(loop?length:length-1)/(duration/1000);
 const keys=values.map(([rise,reach,nod,leftStride,leftLift,rightStride,rightLift,backStride,backLift],frame)=>{
  const travel=name==='walk'||name==='run', bite=name==='bite', death=name==='death';
  const swim=name==='swim', afloat=swim||name==='swim_idle', hurt=name==='hurt';
  const sink=death?frame/(length-1)*16:0, bob=(rise/100-.5)*(travel?4:1.5)-sink;
  const pitch=(nod/100-.5)*(bite?10:afloat?4:2.6), thrust=(reach/100-.5)*(bite?10:hurt?6:1.7);
  const sway=afloat?Math.sin(frame/length*Math.PI*2)*(swim?2.5:1):0;
  const stride=name==='run'?13:8;
  const swing=(x,z,reverse=false)=>travel?[(x/100-.5)*(reverse?stride*.76:stride),Math.max(0,z/100-.22)*(name==='run'?9:6)]:[0,0];
  const joints={};
  for(const name of ['pelvis','chest','fin','finTip','hip','shoulderL','shoulderR'])joints[name]=[sway,0,bob];
  for(const name of ['head','snout','eyeL','eyeR','jaw'])joints[name]=[sway*.72,thrust,bob+pitch];
  if(bite)joints.jaw[2]-=Math.max(0,(1-Math.abs(frame/6-1))*6);
  joints.ribbon=[Math.sin(frame/length*Math.PI*2)*(afloat?5:2),0,bob+(rise/100-.5)*3];
  for(const [suffix,x,z] of [['L',leftStride,leftLift],['R',rightStride,rightLift],['',backStride,backLift]]){
   const [y,lift]=swing(x,z,!suffix);
   const foot=suffix?'frontPaw'+suffix:'rearPaw',mid=suffix?'elbow'+suffix:'knee';
   const stroke=afloat?(x/100-.5)*(swim?14:4):y;
   const paddle=afloat?4+z/100*(swim?7:2):lift;
   joints[foot]=[death?(suffix==='L'?-4:4)*frame/length:sway*.4,stroke,paddle];
   joints[mid]=[sway*.65,stroke*.36,bob*.45+paddle*.36];
  }
  return {frame,joints};
 });
 return {length,fps,loop,keys};
}
function leapKey(frame, { body=0, pitch=0, reach=0, lift=0, front=0, tuck=0, jaw=0 }={}) {
 const joints={};
 for(const joint of ['pelvis','chest','hip','fin','finTip','ribbon','shoulderL','shoulderR'])joints[joint]=[0,reach*.3,body+lift];
 for(const joint of ['head','snout','eyeL','eyeR'])joints[joint]=[0,reach,body+pitch+lift];
 joints.jaw=[0,reach,body+pitch+lift-jaw];
 for(const side of ['L','R']){
  joints['elbow'+side]=[0,front*.5,body*.4+tuck*.45+lift];
  joints['frontPaw'+side]=[0,front,tuck+lift];
 }
 joints.knee=[0,-front*.35,body*.4+tuck*.4+lift];
 joints.rearPaw=[0,-front*.75,tuck*.8+lift];
 return {frame,joints};
}

const crouch={body:-6,pitch:-3,reach:-4,front:-2};
const launch={body:1,pitch:4,reach:6,front:9,tuck:5,jaw:3};
const strike={body:1,pitch:-2,reach:8,front:12,tuck:8,jaw:8};
const land={body:-4,pitch:-3,reach:3,front:4,jaw:3};
const leapClips={
 windup:{length:9,fps:16,loop:false,keys:[leapKey(0),leapKey(4,{pitch:2,reach:-2,jaw:2}),leapKey(8,crouch)]},
 pounce:{length:9,fps:20,loop:false,keys:[leapKey(0,crouch),leapKey(2,launch),leapKey(4,strike),leapKey(6,{...strike,tuck:4,pitch:-5}),leapKey(8,land)]},
 recover:{length:11,fps:16,loop:false,keys:[leapKey(0,land),leapKey(4,{body:-3,reach:1,front:2}),leapKey(10)]},
 jump:{length:13,fps:20,loop:false,keys:[leapKey(0),leapKey(2,crouch),leapKey(5,{...launch,jaw:0,lift:10}),leapKey(7,{body:2,tuck:7,lift:15}),leapKey(10,{pitch:-4,tuck:3,lift:7}),leapKey(11,land),leapKey(12)]},
};
const clips = {...Object.fromEntries(Object.entries(warpStalkerStride).map(([key,clip])=>[key,makeClip(key,clip)])),...leapClips};
export const reedSharkMotions = Object.fromEntries(Object.entries(REED_SHARKS).map(([kind,info])=>[kind,{
 version:1,joints:structuredClone(resting),shape:{...shape},palette:{...palettes[info.style]},clips:structuredClone(clips),
}]));
const templates = structuredClone(reedSharkMotions);
export const defaultReedSharkMotion = kind => structuredClone(templates[kind]);
const addedClips=['swim_idle','swim','hurt',...Object.keys(leapClips)];
function withReedSharkClips(model){
 if(!model?.clips)return model;
 const missing=addedClips.filter(action=>!Object.hasOwn(model.clips,action));
 if(!missing.length)return model;
 return {...model,clips:{...model.clips,...Object.fromEntries(missing.map(action=>[action,clips[action]]))}};
}
export const validateReedSharkMotion = (kind,model) => !!templates[kind]&&validateMotion(withReedSharkClips(model),templates[kind]);
export function replaceReedSharkMotion(kind,model){
 if(!validateReedSharkMotion(kind,model))throw Error('Invalid Reed Shark rig: '+kind);
 const next=structuredClone(withReedSharkClips(model));
 const live=reedSharkMotions[kind];
 for(const key of Object.keys(live))delete live[key];
 Object.assign(live,next);
}

export function reedSharkAction(actor){
 if(actor.hp<=0)return 'death';
 if(actor.animationAction)return actor.animationAction==='attack'?'pounce':actor.animationAction;
 if(actor.reedPounce){
  if(actor.state==='windup')return 'windup';
  if(actor.state==='charge')return 'pounce';
  if(actor.state==='recover')return 'recover';
 }
 if(actor.state==='windup'||actor.attack>0)return 'bite';
 if(actor.jumpHeight>0)return 'jump';
 if(actor.flash>0)return 'hurt';
 if(actor.swimming)return actor.moving?'swim':'swim_idle';
 return actor.moving?(actor.walking?'walk':'run'):'idle';
}

function sample(actor,time,model,supplied){
 const action=reedSharkAction(actor);
 const clip=model.clips[action]||model.clips.idle;
 const offset=(actor.id||0)*.17;
 let frame=actor.playerFrame;
 if(frame==null){
  if(actor.hp<=0)frame=(actor.deathTime||0)*clip.fps;
  else if(Number.isFinite(actor.poseTime))frame=actor.poseTime*(clip.length-1);
  else if(action==='hurt')frame=(1-Math.min(1,actor.flash/.2))*(clip.length-1);
  else frame=(time+offset)*clip.fps*(actor.kind==='reed_shark_white'&&['walk','run','swim'].includes(action)?1.40:1);
 }
 return supplied||poseAt(model,action,frame);
}
const point=(center,x=0,y=0,z=0)=>[center[0]+x,center[1]+y,center[2]+z];
const shift=(p,dy)=>({...p,y:p.y+dy});

function finContour(p,style){
 const low=point(p.head,0,10,0),front=point(p.fin,0,9,1),rear=point(p.pelvis,0,-12,6);
 if(style==='streamer')return [low,front,point(p.finTip,0,17,-1),point(p.finTip,0,3,2),
  point(p.ribbon,0,12,-4),point(p.ribbon,0,2,-3),p.ribbon,point(p.ribbon,0,9,-7),
  point(p.ribbon,0,22,-8),point(p.finTip,0,-9,-3),point(p.finTip,0,-5,-10),rear];
 const tip=point(p.finTip,0,style==='white'?-3:style==='leopard'?2:0,style==='leopard'?-3:0);
 const heel=point(tip,0,-1,-10);
 return style==='white'?[low,front,point(tip,0,9,-3),tip,heel,point(heel,0,-4,0),point(heel,0,-4,-6),rear]:
  [low,front,point(tip,0,8,-3),tip,point(tip,0,2,-11),point(tip,0,-2,-18),rear];
}
function finTop(edge,d,pose,style){
 if(d===0&&style==='streamer')return Math.floor(projectPoint(pose.finTip,d).y)-5;
 // The tilted game camera puts the skull in front of the rear-view crest.
 // Lift the edge-on painted tip enough to clear that overlap.
 return Math.floor(Math.min(...edge.map(v=>projectPoint(v,d).y)))-(d===4?10:0);
}
// The side panels overlap edge-on. Draw the tapered leading or trailing
// face explicitly so a shark still has a dorsal silhouette facing either way.
function paintEndOnFin(c,pose,d,model,style,edge){
 const rear=d===4,p=model.palette;
 const root=projectPoint(point(pose.fin,0,0,-10),d);
 const x=Math.round(root.x),bottom=Math.round(root.y);
 const top=finTop(edge,d,pose,style);
 const width=Math.max(3,Math.round(model.shape.finWidth*(style==='white'?2.9:2.45)));
 const lean=rear?1:-1;
 const peak=x+lean;
 const xy=([u,v])=>({x:u,y:v});
 pixelPolygon(c,[[peak-1,top],[peak+2,top+1],[x+width,top+7],[x+width,bottom-4],
  [x+width-1,bottom],[x-width,bottom],[x-width+1,bottom-6],[peak-3,top+6]].map(xy),p.outline);
 pixelPolygon(c,[[peak,top+1],[peak+1,top+2],[x+width-1,top+8],[x+width-1,bottom-3],
  [x+1,bottom-1],[x-width+1,bottom-2],[x-width+2,bottom-7],[peak-1,top+5]].map(xy),rear?p.shade:p.body);
 pixelPolygon(c,[[peak,top+1],[peak+1,top+2],[x+1,bottom-2],[x-2,bottom-2],[x-1,top+9]].map(xy),
  style==='streamer'?p.accent:rear?p.body:p.light);
 if(style==='white'||style==='streamer'){
  c.fillStyle=style==='streamer'?p.belly:p.light;
  c.fillRect(peak,top+2,1,style==='streamer'?5:3);
 }
 if(style==='leopard'){
  c.fillStyle=p.accent;
  c.fillRect(x+1,top+7,2,2);
  c.fillRect(x-2,top+13,2,2);
 }
}
function paintFin(c,pose,d,model,style){
 const p=model.palette;
 const edge=finContour(pose,style);
 if(d===0||d===4){paintEndOnFin(c,pose,d,model,style,edge);return;}
 const r=model.shape.finWidth*.47;
 const side=edge.map(v=>point(v,r,0,0)).map(v=>projectPoint(v,d));
 const other=edge.map(v=>point(v,-r,0,0)).map(v=>projectPoint(v,d));
 const near=d>=1&&d<=3?side:other;
 pixelPolygon(c,d>=1&&d<=3?other:side,p.outline);
 pixelPolygon(c,near,p.body);
 pixelPolygon(c,[near[0],near[1],near[2],near[3],...((style==='streamer')?near.slice(4,7):[]),
   shift(near[3],3),shift(near[2],5),shift(near[1],4)],style==='streamer'?p.accent:p.light);
 if(style==='leopard')for(const [v,w] of [[near[2],2],[near[3],1],[near[4],3],[near[1],2]]){
  c.fillStyle=p.accent;c.fillRect(Math.round(v.x)-w,Math.round(v.y)+2,w+1,2);
 }
}
function ring(center,w,up,down){
 return [[0,up],[w*.73,up*.65],[w,0],[w*.72,-down],[0,-down],[-w*.72,-down],[-w,0],[-w*.73,up*.65]]
  .map(([x,z])=>point(center,x,0,z));
}
function paintVolume(c,rings,d,p,style){
 const q=[];
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8,face=[rings[i][j],rings[i+1][j],rings[i+1][k],rings[i][k]].map(v=>projectPoint(v,d));
  const depth=face.reduce((sum,v)=>sum+v.depth,0)/4;
  const top=j===0||j===7, under=j>=2&&j<=5;
  const stripe=style==='streamer'&&i%2===1&&!under;
  q.push({face,depth,color:under?p.belly:stripe?p.accent:top?p.light:j<=2?p.body:p.shade});
 }
 for(const r of [rings[0],rings.at(-1)]){
  const face=r.map(v=>projectPoint(v,d));
  q.push({face,depth:face.reduce((sum,v)=>sum+v.depth,0)/8,color:p.shade});
 }
 q.sort((a,b)=>a.depth-b.depth);
 for(const face of q)pixelPolygon(c,face.face,face.color);
}
export function drawReedShark(c,a,t,model=reedSharkMotions[a.kind||a.sprite],supplied=null,kind=a.kind||a.sprite){
 const info=reedShark(kind);
 if(!info||!model)return;
 const {style}=info,p=model.palette,d=facingIndex(a.faceX,a.faceY),raw=sample(a,t,model,supplied),refined=style!=='white';
 // The single hind leg is centrally rooted under the pelvis. Preserve the
 // authored gait as a narrower planted stroke rather than an off-axis third arm.
 const pose=refined?{...raw,hip:[0,raw.pelvis[1]-2,raw.hip[2]-2],
 knee:[0,raw.pelvis[1]+(raw.knee[1]-raw.pelvis[1])*.52,raw.knee[2]],
 rearPaw:[0,raw.pelvis[1]+(raw.rearPaw[1]-raw.pelvis[1])*.56,raw.rearPaw[2]]}:raw;
 const q=[],screen=Object.fromEntries(Object.entries(pose).map(([key,v])=>[key,projectPoint(v,d)]));
 const part=(bone,id,fn,depth=screen[bone].depth,bones=[bone])=>{
  if(model.visibility?.[bone]?.[d]!==false)q.push({bone,id,fn,depth,bones});
 };
 const w=model.shape.bodyWidth*(style==='white'?1.2:style==='streamer'?.81:1);
 for(const [side,names] of [['left',['shoulderL','elbowL','frontPawL']],['right',['shoulderR','elbowR','frontPawR']],['rear',['hip','knee','rearPaw']]]){
  const [root,mid,foot]=names,[rp,mp,fp]=names.map(k=>screen[k]);
  const leg=model.shape.legWidth*(style==='white'?1.15:side==='rear'?.60:1);
  part(root,'Reed Shark '+side+' leg',()=>{
   limb(c,rp,mp,leg+2,p.outline);limb(c,mp,fp,leg+1,p.outline);
   limb(c,rp,mp,leg,p.body);limb(c,mp,fp,leg*.7,p.shade);
   limb(c,shift(rp,-1),shift(mp,-1),leg*.47,p.light);
  },(refined?(rp.depth+mp.depth)*.5:rp.depth)-.6,names.slice(0,2));
  part(foot,'Reed Shark '+side+' claws',()=>{
   const z=model.shape.claws;
   if(refined){
    const rear=side==='rear',width=rear?3.3:6.3,length=z*(rear?.60:.92),heel=pose[foot];
    const coords=[point(heel,-width*.55,-2),point(heel,width*.55,-2),point(heel,width*.62,1),point(heel,-width*.62,1)].map(v=>projectPoint(v,d));
    pixelPolygon(c,coords,p.outline);limb(c,projectPoint(point(heel,-width*.4,-.5,.5),d),projectPoint(point(heel,width*.4,-.5,.5),d),2,p.shade);
    for(const toe of rear?[-1,1]:[-2.9,0,2.9]){
     const root=point(heel,toe,0,.7),hook=point(root,toe*.22,length*.63,.5),tip=point(hook,-toe*.13,length*.37,-1.8);
     const P=v=>projectPoint(v,d);limb(c,P(root),P(hook),rear?2.0:2.8,p.outline);limb(c,P(hook),P(tip),rear?1.2:1.6,p.outline);
     limb(c,P(point(root,0,0,.6)),P(point(hook,0,0,.6)),.9,p.light);limb(c,P(hook),P(tip),.7,p.accent);
    }return;
   }
   for(const toe of side==='rear'?[0]:[-2,2]){
    const heel=point(pose[foot],toe,-1,0),tip=point(heel,0,z+2,-1);
    const sole=[point(heel,-2.2,0),point(heel,2.2,0),point(tip,1,0),tip,point(heel,-1.6,2)].map(v=>projectPoint(v,d));
    pixelPolygon(c,sole,p.outline);limb(c,projectPoint(point(heel,0,0,1),d),projectPoint(point(tip,0,-2,1),d),1,p.light);
   }
  },fp.depth,names.slice(2));
 }
 part('chest','Reed Shark body',()=>{
  paintVolume(c,[ring(point(pose.pelvis,0,-13),w*.63,4,4),ring(pose.pelvis,w,10,8),
   ring(pose.chest,w*.94,10,9),ring(point(pose.head,0,-4),w*.78,8,7)],d,p,style);
  if(style==='leopard')for(const side of [-1,1])if(!(d>=1&&d<=3&&side===-1||d>=5&&d<=7&&side===1)){
   for(const [joint,y,z,r] of [['pelvis',-5,4,2],['pelvis',1,7,3],['chest',-4,5,3],['chest',2,2,2],['chest',5,6,2]]){
    const mark=projectPoint(point(pose[joint],side*w*.91,y,z),d);
    c.fillStyle=p.accent;c.fillRect(Math.round(mark.x)-r,Math.round(mark.y),r+2,2);
    c.fillRect(Math.round(mark.x)-r+1,Math.round(mark.y)-1,r,1);
   }
  }
 },(screen.chest.depth+screen.pelvis.depth)/2,['chest','pelvis']);
 part('fin','Reed Shark dorsal fin',()=>paintFin(c,pose,d,model,style),screen.fin.depth-.1,['fin','finTip','ribbon']);
 part('head','Reed Shark head',()=>{
  const width=model.shape.headWidth*(style==='white'?1.2:style==='streamer'?.80:1);
  const snout=point(pose.snout,0,style==='mako'?3:style==='white'?-2:0,0);
  paintVolume(c,[ring(point(pose.head,0,-7),width*.93,7,6),ring(pose.head,width,7,7),
   ring(snout,width*(style==='white'?.76:.32),style==='white'?4:2,style==='white'?4:2)],d,p,style);
 },screen.head.depth+.3,['head','snout']);
 if(d!==4){
  part('jaw','Reed Shark jaw',()=>{
   const tip=projectPoint(point(pose.jaw,0,8,1),d);
   limb(c,screen.jaw,tip,3,p.outline);limb(c,shift(screen.jaw,1),shift(tip,1),2,p.belly);
   if(style==='white')for(const n of [-1,0,1]){
    const root=projectPoint(point(pose.jaw,n*4,7,3),d);
    pixelPolygon(c,[{x:root.x-1,y:root.y},{x:root.x+2,y:root.y},{x:root.x,y:root.y+3}],p.accent);
   }
  },screen.snout.depth+.5);
  for(const side of ['L','R']){
   if((d>=1&&d<=3&&side==='L')||(d>=5&&d<=7&&side==='R'))continue;
   const eye='eye'+side;
   part(eye,'Reed Shark eye '+side,()=>{
    const {x,y}=screen[eye],lx=Math.round(x),ly=Math.round(y);
    c.fillStyle=p.outline;c.fillRect(lx-2,ly-2,5,4);
    c.fillStyle=p.eye;c.fillRect(lx-1,ly-1,3,2);c.fillStyle=p.outline;c.fillRect(lx,ly-1,1,2);if(a.nightWildEyes)paintWildEye(c,a,lx,ly,p.eye);
   },Math.max(screen.snout.depth,screen[eye].depth)+1);
  }
 }
 paintLayers(q,model,d,c,screen,refined);
 return screen;
}
