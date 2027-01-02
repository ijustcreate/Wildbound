import {canineGaitPose} from './native-canine-gait.mjs';
import {defaultForestFoxMotion} from './forest-fox-rig.mjs';
import {drawForestFoxPixels} from './forest-fox-pixels.mjs';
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
function legacyWolfMotion() {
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
// New wolf uses the verified articulated forest-fox skeleton and its
// full planted/bounding donor cycles, but a distinct wolf morphology.
// Legacy explicitly authored custom wolf rigs remain valid and use old art.
export function defaultWolfMotion(){
 const m=defaultForestFoxMotion(),scale=[.92,.93,.89];m.name='Wolf / forest canine';m.type='wolf';m.wolfFoxRevision=2;
 const tint={outline:'#30383f',shade:'#4e5d67',body:'#7d8c94',light:'#a6b2b7',cream:'#cfd4d0',creamShade:'#89969c',creamLight:'#e2e5dc',boots:'#434e58',bootLight:'#687780',eye:'#e7ba61',nose:'#243039'};
 m.palette={...tint,head:tint.light,legs:tint.boots,tail:tint.body,eyes:tint.eye};
 m.shape={bodyWidth:6.8,headRadius:6.1,limbWidth:3.6,tailWidth:3.7};
 for(const [name,j] of Object.entries(m.joints)){
  const p=j.position;p[0]*=scale[0];p[1]*=scale[1];p[2]*=scale[2];
  if(['nose','muzzle','jaw'].includes(name))p[1]+=name==='nose'?2.6:name==='muzzle'?1.9:.7;
  if(name==='spine'||name==='chest')p[2]+=1.1;if(name==='neck')p[2]+=2.1;
  if(['head','jaw','muzzle','nose','headTop','headSide','eyeL','eyeR','earL','earR','earTipL','earTipR'].includes(name))p[2]+=2.8;
  if(/^earTip/.test(name)){const base=m.joints[name.replace('Tip','')].position;p[0]=(p[0]+base[0])*.5;p[1]=base[1]+(p[1]-base[1])*.72;p[2]=base[2]+(p[2]-base[2])*.84;}
  if(name==='tailMid')p[2]-=4.8;if(name==='tailTip'){p[2]-=8.2;p[1]+=3.2;}
 }
 for(const clip of Object.values(m.clips))for(const k of clip.keys)for(const [n,v]of Object.entries(k.joints))k.joints[n]=v.map((q,i)=>q*scale[i]);
 m.clips.windup=structuredClone(m.clips.jump_start);m.clips.pounce=structuredClone(m.clips.jump);m.clips.recover=structuredClone(m.clips.jump_land);m.clips.snared=structuredClone(m.clips.idle);
 const howl=structuredClone(m.clips.idle);howl.loop=false;howl.length=17;howl.fps=12;
 howl.keys=Array.from({length:17},(_,frame)=>{const progress=frame/16,weight=progress<.26?Math.sin(progress/.26*Math.PI*.5):progress<.75?1:Math.cos((progress-.75)/.25*Math.PI*.5),joints=Object.fromEntries(Object.keys(m.joints).map(n=>[n,[0,0,0]])),root=m.joints.neck.position,angle=weight*.68;
  for(const n of ['head','jaw','face','muzzle','nose','headTop','headSide','earL','earR','earTipL','earTipR','eyeL','eyeR'])if(m.joints[n]){const v=m.joints[n].position,dy=v[1]-root[1],dz=v[2]-root[2];joints[n]=[0,dy*Math.cos(angle)-dz*Math.sin(angle)-dy,dy*Math.sin(angle)+dz*Math.cos(angle)-dz-(n==='jaw'?weight*2.2:0)];}
  return {frame,joints};});m.clips.howl=howl;return m;
}
export const wolfMotion=defaultWolfMotion();
function upgradeWolf(m){const copy=withCompanionClips(structuredClone(m));if(copy.wolfFoxRevision===2){copy.clips.howl??=structuredClone(defaultWolfMotion().clips.howl);return copy;}copy.clips.howl??=structuredClone(legacyWolfMotion().clips.howl);return copy;}
export const validateWolfMotion=m=>validateMotion(upgradeWolf(m),m?.wolfFoxRevision===2?defaultWolfMotion():legacyWolfMotion());
export function replaceWolfMotion(m){if(!validateWolfMotion(m))throw Error('Invalid wolf rig');for(const key of Object.keys(wolfMotion))delete wolfMotion[key];Object.assign(wolfMotion,upgradeWolf(m));}
const alphaScale=a=>(a.wildWolfPackSize?a.wildAlphaWolf:a.alpha)?(a.fernGladeAlpha?1.46:a.wildAlphaWolf?1.3:1.18):1;
export function wolfAction(a,model=wolfMotion){if(a.hp<=0||a.dead)return model.clips.death?'death':'idle';if(a.wolfHowlTime>0||a.animationAction==='howl')return 'howl';if(a.jumpHeight>0&&model.clips.jump)return 'jump';if(a.landTime>0&&model.clips.jump_land)return 'jump_land';const action=lionAction(a);return model.clips[action]?action:'idle';}
export function wolfFrame(a,time,model=wolfMotion){const action=wolfAction(a,model),clip=model.clips[action]||model.clips.idle;
 if(Number.isFinite(a.playerFrame))return a.playerFrame;
 if(action==='howl')return (1-Math.max(0,Math.min(1,(a.wolfHowlTime??WOLF_HOWL_SECONDS)/WOLF_HOWL_SECONDS)))*(clip.length-1);
 if(model.wolfFoxRevision===2&&a.moving&&['walk','run'].includes(action)&&Number.isFinite(a.step)){
  // Donor front planted paw travels 1.65 / 4.65 model units per key;
  // multiply cycle length by actual morphology and drawn world scale.
  const stride=(action==='walk'?39.6:74.4)*.93*47/48*alphaScale(a);return a.step/.13*clip.length/stride;
 }
 if(action==='jump')return Math.max(0,Math.min(clip.length-1,(a.jumpAge||0)/.7*(clip.length-1)));
 if(action==='jump_land')return (1-Math.max(0,Math.min(1,(a.landTime||0)/.18)))*(clip.length-1);
 if(action==='death')return Math.min(clip.length-1,(a.deathTimer||0)*clip.fps);
 return lionFrame({...a,animationAction:action},time,model);
}
export function drawWolf(c, actor, time, model=wolfMotion, suppliedPose=null) {
 if(model.wolfFoxRevision===2){const d=facingIndex(actor.faceX,actor.faceY),action=wolfAction(actor,model),frame=wolfFrame(actor,time,model),base=suppliedPose||poseAt(model,action,frame),pose=suppliedPose?base:wildDrinkPose(base,actor),alpha=alphaScale(actor),palette=actor.fernGladeAlpha?{...model.palette,body:'#596671',shade:'#35424e',light:'#8796a0',boots:'#394654',cream:'#bbc6c6',eye:'#f3bc68'}:model.palette;c.save();c.scale(alpha,alpha);const result=drawForestFoxPixels(c,palette===model.palette?model:{...model,palette},pose,d,{...actor,wolfNativeArt:true,wolfHowlPose:action==='howl'});c.restore();return result;}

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
