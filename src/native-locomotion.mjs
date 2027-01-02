import {applyIK} from './ik.mjs';
const copy=v=>structuredClone(v);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
export const NATIVE_STRIDE={walk:28,run:56};
const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a.localeCompare(b))):item);

export function clipFingerprint(clip){
 if(!clip)return '';
 let hash=2166136261;
 for(const char of canonical(clip))hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return (hash>>>0).toString(16);
}

// These are ordinary editable keys on the current Captain-derived rig.
// Only recognized shipping clips on recognized rest geometry are replaced.
export function refineNativeLocomotion(model,shipping,importGait){
 if(model.nativeHumanoidRevision!==1||!same(model.joints,shipping.joints))return model;
 let target=model;
 if(model.locomotionRevision!==2){
  const legacy=model.locomotionRevision===1?authorLocomotion(shipping,shipping,1):null;
  target=authorLocomotion(model,legacy||shipping,2);
 }
 const clips={...target.clips};
 for(const action of ['walk','run']){
  const current=target.clips[action];
  const generated=target.locomotionSource?.[action]&&same(current,locomotionClip(shipping,action,2));
  const lastWalk=action==='walk'&&target.locomotionSource?.walk&&same(current,locomotionClip(shipping,'walk',2,{polishWalk:true}));
  // The shared generation-4 run was retained as an authored clip by the first
  // retarget. Match both that archived original and its exact fitted runtime
  // version, so an editor change made before or after retargeting stays intact.
  const sharedRun=action==='run'&&clipFingerprint(target.nativeHumanoidSource?.preservedClips?.run)==='713d796f'&&clipFingerprint(current)==='2d65367';
  const replaceStock=generated||lastWalk||sharedRun;
  if(replaceStock||Number.isFinite(current?.stride))clips[action]=importGait(target,action,replaceStock?undefined:current);
 }
 if(clips.walk!==target.clips.walk||clips.run!==target.clips.run)target={...target,locomotionRevision:2,clips};
 return fitExplorerIdle(target,shipping);
}
function fitExplorerIdle(model,stock){
 const idle=model.clips.idle;
 if(!model.locomotionSource?.idle||!same(idle,locomotionClip(stock,'idle',2)))return model;
 return {...model,clips:{...model.clips,idle:locomotionClip(stock,'idle',2,{relaxedIdle:true})}};
}

function authorLocomotion(model,shipping,revision){
 const target=copy(model),source={};
 for(const action of ['idle','walk','run']){
  if(!same(model.clips[action],shipping.clips[action]))continue;
  source[action]=copy(model.clips[action]);
  target.clips[action]=locomotionClip(model,action,revision);
 }
 if(!Object.keys(source).length)return model;
 target.locomotionRevision=revision;target.locomotionSource=source;return target;
}

function relaxStandingLimb(model,pose,side,sign){
 const size=(a,b)=>Math.hypot(...model.joints[a].position.map((v,i)=>v-model.joints[b].position[i]));
 const extend=(start,vector,length)=>add(start,vector.map(v=>v*length/Math.hypot(...vector)));
 const shoulder='shoulder'+side,elbow='elbow'+side,hand='hand'+side;
 pose[shoulder]=add(pose[shoulder],[sign*.75,0,-.6]);
 pose[elbow]=extend(pose[shoulder],[sign*.38,.04,-1],size(shoulder,elbow));
 pose[hand]=extend(pose[elbow],[sign*.24,.12,-1],size(elbow,hand));

 const hip='hip'+side,knee='knee'+side,foot='foot'+side;
 const reach=size(hip,knee)+size(knee,foot);
 const span=Math.hypot(...pose[hip].map((v,i)=>v-pose[foot][i]));
 // Keep the ankle contact and leave a small amount of knee flex.
 pose[hip][2]+=Math.max(0,(reach-span-.035)*.97);
}

function locomotionClip(model,action,revision,{polishWalk=false,relaxedIdle=false}={}){
 const count=24,run=action==='run',moving=action!=='idle';
 const stance=revision===1?(run?.38:.6):(run?.30:.52);
 const stride=(revision===1?{walk:24,run:44}:NATIVE_STRIDE)[action]||0;
 const span=stride*stance/(43/48),half=span/2;
 const lift=polishWalk?2.35:revision===1?(run?4.4:2.4):(run?3:1.3);
 // The toe is still down at the next whole key, so interpolation cannot
 // lift it early during the final part of support.
 const liftStart=polishWalk?Math.ceil(stance*count)/count:stance;
 const keys=Array.from({length:count},(_,frame)=>{
   const phase=frame/count,a=phase*Math.PI*2;
   const pose=Object.fromEntries(Object.entries(model.joints).map(([n,j])=>[n,[...j.position]]));
   // Receive the step just after contact, with less rise through the next passing pose.
   const compression=polishWalk?2.04+.44*Math.cos(2*(a-Math.PI/12)):
    moving?(revision===1?(run?3.3:2.35)+(1-Math.cos(a*2))*.45:run?3.5+(1-Math.cos(a*2))*.18:1.6+Math.cos(a*2)*.8):.65;
   const weightShift=polishWalk?-.58*Math.sin(a):0;
   for(const [n,p]of Object.entries(pose))if(!/^(knee|foot)/.test(n)){
    p[2]-=compression;
    p[0]+=weightShift;
   }
   if(!moving){
    for(const n of ['chest','shoulderL','shoulderR'])pose[n][2]+=Math.sin(a)*.16;
    for(const n of ['head','eyeL','eyeR','earL','earR','nose','mouth'])pose[n][1]-=.3;
   }
   const twist=polishWalk?Math.cos(a-Math.PI/12)*.07:moving?Math.sin(a)*.07:0;
   for(const n of ['chest','head','eyeL','eyeR','earL','earR','nose','mouth','shoulderL','shoulderR']){
    const p=pose[n],x=p[0],y=p[1];p[0]=x*Math.cos(twist)-y*Math.sin(twist);p[1]=x*Math.sin(twist)+y*Math.cos(twist);
   }
   for(const n of ['hipL','hipR']){const p=pose[n],x=p[0],y=p[1];p[0]=x*Math.cos(-twist*.5)-y*Math.sin(-twist*.5);p[1]=x*Math.sin(-twist*.5)+y*Math.cos(-twist*.5);}
   for(const n of ['shoulderL','shoulderR'])pose[n][2]-=.25;
   for(const side of ['L','R']){
    const sign=side==='L'?-1:1,u=(phase+(side==='R'?.5:0))%1;
    const swing=Math.max(0,(u-stance)/(1-stance)),smooth=swing*swing*(3-2*swing);
    const foot=pose['foot'+side];
    if(moving){
     foot[1]=u<stance?half-span*u/stance:-half+span*smooth;
     const liftPhase=Math.max(0,(u-liftStart)/(1-liftStart));
     foot[2]+=Math.sin(liftPhase*Math.PI)*lift;
    }
    const hip=pose['hip'+side];pose['knee'+side]=[hip[0],hip[1]+(moving?2.5:1),hip[2]-6];
    const shoulder=pose['shoulder'+side],swingArm=polishWalk?-Math.cos(u*Math.PI*2-Math.PI/12)*2.6:
     moving?-Math.sin((phase+(side==='R'?.5:0))*Math.PI*2)*(run?3.2:2):.3;
    pose['elbow'+side]=add(shoulder,[sign*1.1,swingArm*.45,-4.1]);
    pose['hand'+side]=add(shoulder,[sign*1.6,swingArm,-7.8+(moving?.8:0)]);
    if(relaxedIdle)relaxStandingLimb(model,pose,side,sign);
   }
   // Resolve the walking-plane pole before authoring the sole compensation.
   for(let i=0;i<(revision===1||polishWalk?4:1);i++)applyIK(model,pose);
   const angles={};
   for(let d=0;d<8;d++){
    const angle=d*Math.PI/4,project=p=>[p[0]*Math.cos(angle)-p[1]*Math.sin(angle),(p[0]*Math.sin(angle)+p[1]*Math.cos(angle))*.5-p[2]];
    angles[d]={};
    for(const side of ['L','R']){
     const n='foot'+side;if(Object.hasOwn(model.jointAngles?.[d]||{},n))continue;
     const ankle=project(pose[n]),knee=project(pose['knee'+side]),lift=Math.max(0,pose[n][2]-model.joints[n].position[2]),weight=Math.max(0,1-lift/1.8);
     angles[d][n]=-Math.atan2(knee[0]-ankle[0],ankle[1]-knee[1])*180/Math.PI*(revision===1?weight:1);
    }
   }
   return {frame,angles,joints:Object.fromEntries(Object.entries(pose).map(([n,p])=>[n,p.map((v,i)=>v-model.joints[n].position[i])]))};
 });
 return {...model.clips[action],length:count,fps:action==='idle'?6:run?30:24,loop:true,keys};
}

// Render history is bounded, never saved and never changes collision/input.
export class LocomotionHistory{
 constructor(random=Math.random){this.samples=new Map();this.random=random;}
 sample(actor,time,action,frame){
  if(actor.id==null||actor.animationAction||actor.poseTime!==undefined||actor.rigOverride||actor.playerFrame!==undefined)return {};
  const key=actor.id,old=this.samples.get(key),dt=old?time-old.time:0;
  if(old&&dt<=0&&dt>-.25&&!actor.iceGlide)return old.presentation;
  const target=((Math.atan2(-(actor.faceX||0),actor.faceY??1)*4/Math.PI)%8+8)%8;
  const approach=(value,rate)=>{const delta=((target-value+12)%8)-4;return value+delta*(1-Math.exp(-Math.max(0,dt)*rate));};
  const valid=old&&dt>0&&dt<.25&&Math.hypot(actor.x-old.x,actor.y-old.y)<100;
  const direction=valid&&!actor.iceGlide?approach(old.direction,16):target,head=valid&&!actor.iceGlide?approach(old.head,27):target;
  const locomotion=!actor.iceGlide&&['idle','walk','run'].includes(action);
  let transition=valid?old.transition:null;
  if(!locomotion)transition=null;
  if(valid&&old.action!==action&&locomotion&&['idle','walk','run'].includes(old.action))transition={action:old.action,frame:old.frame,started:time};
  if(transition&&time-transition.started>=.11)transition=null;
  const resting=action==='idle'&&!actor.iceGlide&&!actor.moving&&!actor.swordChargeAim&&!(actor.charge>0)&&!(actor.attack>0)&&!actor.blocking&&!actor.bowAiming&&!actor.tvCrouch&&!(actor.hit>0)&&!actor.swordPolish&&!actor.tradeGesture&&!actor.shoulderBroom;
  const idleSince=resting&&valid&&old.idleSince!=null&&old.target===target&&Math.hypot(actor.x-old.x,actor.y-old.y)<.01?old.idleSince:resting?time:null;
  // Roll once per uninterrupted 30 seconds, independent of render rate.
  const idleSeconds=resting?time-idleSince:null;
  const continuing=resting&&valid&&idleSince===old.idleSince;
  let nextLook=continuing?old.nextLook:30;
  let lookStart=continuing?old.lookStart:null;
  if(idleSeconds>nextLook){
   nextLook=idleSeconds+30;
   lookStart=this.random()<.5?idleSeconds:null;
  }
  const lookAge=lookStart==null?null:idleSeconds-lookStart;
  const presentation={idleSeconds,lookAge:lookAge!=null&&lookAge+1e-7<3.2?lookAge:null,locomotionVisualDirection:direction,locomotionHeadDirection:head,
   locomotionTurning:Math.abs(((target-direction+12)%8)-4)>.025,
   locomotionTransition:transition?{...transition,weight:Math.min(1,(time-transition.started)/.11)}:null};
  if(this.samples.size>=256&&!this.samples.has(key))this.samples.delete(this.samples.keys().next().value);
  this.samples.set(key,{x:actor.x,y:actor.y,time,action,frame,direction,head,target,idleSince,nextLook,lookStart,transition,presentation});return presentation;
 }
}
