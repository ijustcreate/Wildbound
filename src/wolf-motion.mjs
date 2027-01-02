import {canineGaitPose} from './native-canine-gait.mjs';
import {WOLF_HOWL_SECONDS} from './wolf-howl-state.mjs';
import {wildDrinkPose} from './wild-drink-pose.mjs';
import {paintWildEye} from './night-wildlife.mjs';
import {defaultLionMotion, lionAction, lionFrame} from './lion-motion.mjs';
import {withCompanionClips} from './companion-motion.mjs';
import {poseAt, projectPoint, facingIndex, limb, ellipse, validateMotion} from './player-motion.mjs';
import {pixelVolume,pixelLine} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {drawWolfTail} from './wolf-tail-art.mjs';

// Independent canine rig: long muzzle, upright ears, lean legs and a bushy low tail.
export function defaultWolfMotion() {
  const m = defaultLionMotion();
  m.name = 'Wolf';
  m.palette = {body:'#778793', shade:'#3d4b59', head:'#94a2aa', legs:'#52616d', tail:'#647682', cream:'#d9ded8', eyes:'#e6b95f'};
  delete m.boneSprites;
  m.shape = {};
  for (const [n,j] of Object.entries(m.joints)) {
    j.position[0] *= .78;
    if (/ear/.test(n)) j.position[2] += 3;
    if (['face','muzzle','nose','eyeL','eyeR'].includes(n)) j.position[1] += 4;
    if (n === 'tailMid') j.position = [1,-21,10];
    if (n === 'tailTip') j.position = [2,-29,5];
  }
  // A canine trot keeps diagonal paws paired, with a flatter back than a cat's bound.
  for(const name of ['walk','run'])for(const key of m.clips[name].keys){
    const phase=key.frame/8*Math.PI*2, stride=name==='run'?5:3;
    for(const [side,offset] of [['L',0],['R',Math.PI]])for(const front of [true,false]){
      const a=phase+offset+(front?0:Math.PI), swing=Math.sin(a),lift=Math.max(0,-swing)*3;
      key.joints[(front?'frontPaw':'rearPaw')+side]=[0,swing*stride,lift];
      key.joints[(front?'elbow':'hock')+side]=[0,swing*stride*.5,lift*.55];
    }
    key.joints.chest=[0,0,Math.abs(Math.sin(phase))* .45];
    key.joints.pelvis=[0,0,Math.abs(Math.sin(phase))* .45];
    key.joints.tailMid=[Math.sin(phase)*.8,0,0];
    key.joints.tailTip=[Math.sin(phase-.4)*1.5,0,0];
  }
  const howl=structuredClone(m.clips.idle);howl.loop=false;howl.length=9;howl.fps=12;howl.keys=Array.from({length:9},(_,frame)=>{const t=Math.sin(frame/8*Math.PI),joints=Object.fromEntries(Object.keys(m.joints).map(n=>[n,[0,0,0]]));for(const n of ['head','face','muzzle','nose','earL','earR','eyeL','eyeR']){const v=m.joints[n].position,root=m.joints.neck.position,dy=v[1]-root[1],dz=v[2]-root[2],a=t*.70;joints[n]=[0,dy*Math.cos(a)-dz*Math.sin(a)-dy,dy*Math.sin(a)+dz*Math.cos(a)-dz];}return {frame,joints};});m.clips.howl=howl;
  return m;
}
export const wolfMotion = defaultWolfMotion();
function upgradeWolf(m){const copy=withCompanionClips(structuredClone(m));copy.clips.howl??=structuredClone(defaultWolfMotion().clips.howl);return copy;}
export const validateWolfMotion = m => validateMotion(upgradeWolf(m), defaultWolfMotion());
export function replaceWolfMotion(m) {
  if (!validateWolfMotion(m)) throw Error('Invalid wolf rig');
  for (const key of Object.keys(wolfMotion)) delete wolfMotion[key];
  Object.assign(wolfMotion, upgradeWolf(m));
}
export function drawWolf(c, actor, time, model=wolfMotion, suppliedPose=null) {
  const d=facingIndex(actor.faceX,actor.faceY),howl=actor.wolfHowlTime>0||actor.animationAction==='howl',action=howl?'howl':lionAction(actor),howlFrame=Number.isFinite(actor.playerFrame)?actor.playerFrame:(1-Math.max(0,Math.min(1,(actor.wolfHowlTime??WOLF_HOWL_SECONDS)/WOLF_HOWL_SECONDS)))*8,base=suppliedPose||poseAt(model,action,howl?howlFrame:lionFrame(actor,time,model)),gait=actor.moving&&['walk','run'].includes(action)&&!actor.frozen&&!actor.wildDrink&&!suppliedPose,alpha=actor.wildWolfPackSize?actor.wildAlphaWolf:actor.alpha,scale=alpha?(actor.fernGladeAlpha?1.46:actor.wildAlphaWolf?1.3:1.18):1,pose=suppliedPose?base:wildDrinkPose(gait?canineGaitPose(model,base,actor,{scale:.9*scale,run:action==='run'}):base,actor);
  const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)]));
  const pal=actor.fernGladeAlpha?{...model.palette,body:'#4c5968',shade:'#252f3e',head:'#75838f',legs:'#394654',tail:'#4a5b6a',cream:'#c9d6d4',eyes:'#f3bc68'}:model.palette, q=[];
  const add=(bone,id,fn)=>q.push({bone,id,depth:p[bone].depth,fn});
  c.save();
 if(alpha){const size=actor.fernGladeAlpha?1.46:actor.wildAlphaWolf?1.3:1.18;c.scale(size,size);}
  add('tailBase','Bushy tail',()=>drawWolfTail(c,p,pal));
  for(const side of ['L','R'])for(const front of [true,false]) {
    const a=(front?'shoulder':'hip')+side,b=(front?'elbow':'knee')+side,end=(front?'frontPaw':'rearPaw')+side,h='hock'+side;
    add(a,(front?'Front':'Rear')+' leg '+side,()=>{limb(c,p[a],p[b],front?3.8:4.6,pal.shade);limb(c,p[a],p[b],front?2.5:3,pal.body);if(!front){limb(c,p[b],p[h],2.8,pal.shade);limb(c,p[b],p[h],1.7,pal.legs);}limb(c,p[front?b:h],p[end],2.3,pal.legs);ellipse(c,p[end].x,p[end].y,2.1,1.3,pal.cream);});
  }
  add('chest','Lean body',()=>{limb(c,p.pelvis,p.chest,8,pal.shade);limb(c,{x:p.pelvis.x,y:p.pelvis.y-2},{x:p.chest.x,y:p.chest.y-2},6,pal.body);limb(c,p.chest,p.neck,5,pal.head);});
  add('head','Canine head',()=>{
    for(const side of ['L','R']){const e=p['ear'+side];for(let row=0;row<6;row++){c.fillStyle=row<2?pal.shade:pal.head;c.fillRect(Math.round(e.x)-Math.floor(row/2),Math.round(e.y)+row,1+Math.floor(row/2)*2,1);}c.fillStyle='#746e79';c.fillRect(Math.round(e.x),Math.round(e.y)+3,1,2);}
    ellipse(c,p.head.x,p.head.y,3.6,4,pal.head);
    limb(c,p.head,p.muzzle,4,pal.cream);limb(c,p.muzzle,p.nose,2.5,pal.cream);
    ellipse(c,p.nose.x,p.nose.y,1.6,1.2,'#202d36');
    if(d<3||d>5)for(const side of ['L','R']){const e=p['eye'+side];c.fillStyle=pal.shade;c.fillRect(Math.round(e.x)-1,Math.round(e.y),3,2);paintWildEye(c,actor,e.x,e.y,pal.eyes);}
    if(alpha){limb(c,p.neck,p.chest,2,pal.cream);}
    if(howl){const tip=p.muzzle;pixelLine(c,{x:tip.x-1,y:tip.y+1},{x:p.nose.x,y:p.nose.y+2},'#2d333d',2);}else if(actor.attack>0){c.fillStyle='#eadfd2';c.fillRect(Math.round(p.muzzle.x)-1,Math.round(p.muzzle.y)+2,2,2);}
  });
  paintLayers(q,model,d,c,p);
  c.restore();
  return p;
}
