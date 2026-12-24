import {drawPlayer,poseAt,validateMotion,defaultNativePlayerMotion,gameplayExplorer,playerPose} from './player-motion.mjs';
import {createExplorerTurnaround} from './explorer-turnaround-rig.mjs';
import {createExplorerV1} from './explorer-v1.mjs';
import {retargetHumanoidClip} from './native-humanoid-base.mjs';
import {solveTwoBone} from './ik.mjs';
import {legacySafariHunterMotion} from './safari-hunter-legacy.mjs';
import {SAFARI_HUNTER_EQUIPMENT} from './items.mjs';

const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let template,legacy;

// Match the player's shipping V1 skeleton and fitted clothing, independently
// of the active player's saved rig or appearance.
export function normalHunterBase(){
 const base=defaultNativePlayerMotion();
 return createExplorerV1(gameplayExplorer(base,createExplorerTurnaround(base,{stockClips:base.clips,preserveArt:true}),base));
}
function solveLimb(m,p,root,mid,end,target,pole){
 const lengths=[Math.hypot(...sub(m.joints[mid].position,m.joints[root].position)),Math.hypot(...sub(m.joints[end].position,m.joints[mid].position))];
 const solved=solveTwoBone(p[root],pole,p[end],target,lengths),offset=sub(solved.end,p[end]);
 p[mid]=solved.mid;p[end]=solved.end;
 for(const [id,j]of Object.entries(m.joints))if(j.parent===end)p[id]=add(p[id],offset);
}
function fitArms(m,p,aim=false,recoil=0,load=0){
 for(const side of ['L','R']){
  const sign=side==='R'?1:-1;
  const target=add(p.chest,aim?[2,side==='R'?6-recoil:14-recoil,5]:[sign*6+(side==='L'?load*5:0),(side==='R'?5:9)-load*2,-2+load*3]);
  solveLimb(m,p,'shoulder'+side,'elbow'+side,'hand'+side,target,add(p['shoulder'+side],[sign*5,2,-5]));
 }
}
function kneel(m){
 const p=poseAt(m,'idle',0);
 for(const id of Object.keys(p))p[id]=add(p[id],[0,1.5,-9]);
 for(const side of ['L','R']){
  const hip=p['hip'+side],z=m.joints['foot'+side].position[2];
  solveLimb(m,p,'hip'+side,'knee'+side,'foot'+side,[hip[0],side==='L'?8:-8,z],[hip[0],hip[1]+10,side==='L'?hip[2]:1]);
 }
 return p;
}
function buildHunter(){
 const m=normalHunterBase();m.name='Safari Hunter / normal humanoid';m.safariHunterRevision=1;
 const make=(name,source,length,fps,loop,paint)=>{
  const donor=m.clips[source];
  m.clips[name]={length,fps,loop,...(donor?.stride?{stride:donor.stride}:{}),keys:Array.from({length},(_,frame)=>{
   const phase=frame/Math.max(1,length-1);
   // Reload has a planted stance; do not compress the entire long idle's
   // weight shifts into a one-second hand gesture.
   const p=source?poseAt(m,source,name==='hunter_reload'?0:frame*donor.length/length):kneel(m);
   paint(p,phase);
   return {frame,joints:Object.fromEntries(Object.keys(m.joints).map(id=>[id,sub(p[id],m.joints[id].position)]))};
  })};
 };
 make('hunter_rifle_idle','idle',m.clips.idle.length,m.clips.idle.fps,true,p=>fitArms(m,p));
 make('hunter_rifle_walk','walk',m.clips.walk.length,m.clips.walk.fps,true,p=>fitArms(m,p));
 make('hunter_kneel_aim',null,18,12,true,p=>fitArms(m,p,true));
 make('hunter_shoot',null,10,24,false,(p,t)=>fitArms(m,p,true,Math.max(0,1-Math.abs(t-.3)/.3)*1.5));
 make('hunter_reload','idle',16,12,false,(p,t)=>fitArms(m,p,false,0,Math.sin(Math.PI*t)));
 make('hunter_retreat','dash',12,24,false,p=>fitArms(m,p));
 return m;
}
export function defaultSafariHunterMotion(){return structuredClone(template??=buildHunter());}
export const safariHunterMotion=defaultSafariHunterMotion();
export function validateSafariHunterMotion(m){
 if(m?.safariHunterRevision===1)return validateMotion(m,template);
 return m?.type==='safari_hunter'&&validateMotion(m,legacy??=legacySafariHunterMotion());
}
export function upgradeSafariHunterMotion(input){
 if(input.safariHunterRevision===1)return structuredClone(input);
 const old=legacy??=legacySafariHunterMotion(),next=defaultSafariHunterMotion();
 // Only changed clips are retargeted; stock keys upgrade to the normal rig.
 for(const [id,clip]of Object.entries(input.clips))if(!same(clip,old.clips[id])){
  next.clips[id]=retargetHumanoidClip(input,next,clip);
  next.clips[id].keys.forEach((key,i)=>{if(clip.keys[i].angles)key.angles=structuredClone(clip.keys[i].angles);});
 }
 const ratio=next.joints.head.position[2]/old.joints.head.position[2];
 for(const [id,joint]of Object.entries(input.joints))if(next.joints[id]){
  if(!same(joint.position,old.joints[id].position))next.joints[id].position=add(next.joints[id].position,sub(joint.position,old.joints[id].position).map(n=>n*ratio));
  if(joint.editor&&!same(joint.editor,old.joints[id].editor))next.joints[id].editor=structuredClone(joint.editor);
 }
 for(const field of ['boneSprites','wearables','renderOrder','jointAngles','visibility','animationLayers'])if(input[field]&&!same(input[field],old[field]))next[field]=structuredClone(input[field]);
 for(const [id,color]of Object.entries(input.palette))if(color!==old.palette[id])next.palette[id]=color;
 if(input.ik&&Object.keys(input.ik).length)next.ik=structuredClone(input.ik);
 return next;
}
export function replaceSafariHunterMotion(m){
 if(!validateSafariHunterMotion(m))throw Error('Invalid Safari Hunter humanoid rig');
 const next=upgradeSafariHunterMotion(m);
 for(const key of Object.keys(safariHunterMotion))delete safariHunterMotion[key];
 Object.assign(safariHunterMotion,next);
}
export function safariHunterVisualActor(actor){
 const visual={...actor,sprite:'safari_hunter',equipment:{...SAFARI_HUNTER_EQUIPMENT,hand1:'rifle',hand2:'occupied',...actor.equipment},appearance:{skin:'#c38d68',shirt:'#b67b43',pants:'#71604a',shoes:'#49372d',hair:'crop',hairColor:'#675348',face:'classic',facialHair:'goatee',facialHairColor:'#a39d8a',...actor.appearance}};
 const phase=actor.night?.phase;
 visual.animationAction=actor.animationAction||(actor.hp<=0?'death':actor.hit>0?'hurt':phase==='aim'?'hunter_kneel_aim':phase==='fire'?'hunter_shoot':phase==='recover'?'hunter_reload':phase==='dash'?'hunter_retreat':actor.moving?'hunter_rifle_walk':'hunter_rifle_idle');
 if(!actor.animationAction){
  if(actor.hp<=0)visual.poseTime=Math.min(1,(actor.deathTimer||0)/.5);
  else if(phase==='fire')visual.poseTime=1-Math.max(0,actor.night?.fire||0)/.2;
  else if(phase==='recover')visual.poseTime=actor.night?.timer>0?Math.max(0,1-actor.night.timer/1.4):1;
  else if(phase==='dash')visual.poseTime=Math.max(0,1-(actor.night?.timer||0)/.35);
 }
 return visual;
}
export function safariHunterPose(actor,time,model=safariHunterMotion){
 const visual=safariHunterVisualActor(actor),p=playerPose(visual,time,model);
 if(visual.animationAction.startsWith('hunter_'))for(const side of ['L','R'])
  solveLimb(model,p,'shoulder'+side,'elbow'+side,'hand'+side,p['hand'+side],p['elbow'+side]);
 return p;
}
export function drawSafariHunter(c,actor,time,model=safariHunterMotion,pose=null){
 const visual=safariHunterVisualActor(actor);
 return drawPlayer(c,visual,time,model,pose||(visual.animationAction.startsWith('hunter_')?safariHunterPose(actor,time,model):null));
}
