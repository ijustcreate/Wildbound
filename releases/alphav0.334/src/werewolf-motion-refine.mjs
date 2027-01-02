import {poseAt} from './player-motion.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const blend=(a,b,t)=>Object.fromEntries(Object.entries(a).map(([k,v])=>[k,b[k]?mix(v,b[k],t):v.slice()]));
const sample=(model,action,u)=>poseAt(model,action,clamp(u)*((model.clips[action]||model.clips.idle).length-1));
export function werewolfLeapProgress(actor){
 if(actor.night?.phase==='pounce')return clamp(1-(actor.night.timer||0)/.42);
 if(actor.jumpHeight>0){
  const launch=Math.max(1,actor.jumpLaunchVelocity||actor.jumpImpulse||125),velocity=Number(actor.jumpVelocity);
  return Number.isFinite(velocity)?clamp(.5-velocity/(launch*2)):clamp((actor.jumpAge||0)/.7);
 }
 return null;
}
function crouched(model){
 const a=sample(model,'idle',0),b=sample(model,'run',.30),p=blend(a,b,.68);
 // Forward hands begin to bear weight, legs coil over their ground contacts.
 for(const side of ['L','R']){p['hand'+side][2]=Math.min(4,p['hand'+side][2]);p['foot'+side][2]=Math.min(3,p['foot'+side][2]);}
 return p;
}
function airborne(model,t){
 const crouch=crouched(model),stretch=sample(model,'run',0),gather=sample(model,'run',.52),idle=sample(model,'idle',0);
 let p;
 if(t<.27)p=blend(crouch,stretch,t/.27);
 else if(t<.68)p=blend(stretch,gather,(t-.27)/.41);
 else p=blend(gather,crouch,(t-.68)/.32);
 // Pitch actual body about pelvis. Ground-space jump translation remains
 // exclusively in the physics/render pipeline: no second artificial lift.
 const pitch=(Math.sin(t*Math.PI*2)*.19)-.025,pivot=p.pelvis;
 for(const k of ['chest','neck','head','jaw','muzzle','eyeL','eyeR','earL','earR','shoulderL','shoulderR','elbowL','elbowR','handL','handR']){
  const v=p[k],y=v[1]-pivot[1],z=v[2]-pivot[2];v[1]=pivot[1]+Math.cos(pitch)*y-Math.sin(pitch)*z;v[2]=Math.max(.3,pivot[2]+Math.sin(pitch)*y+Math.cos(pitch)*z);
 }
 return p;
}
export function werewolfTransformPose(model,t){
 // Authored progression using existing native donor idle/howl/crouch, not a
 // claimed imported transformation sequence.
 const u=clamp(t);
 return u<.47?blend(crouched(model),sample(model,'howl',.44),u/.47):blend(sample(model,'howl',.44),sample(model,'idle',0),(u-.47)/.53);
}
export function werewolfRenderPose(model,base,actor,action,frame){
 let p=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v.slice()]));
 const leap=werewolfLeapProgress(actor);
 if(Number.isFinite(actor.lupinWolfMorph))p=werewolfTransformPose(model,actor.lupinWolfMorph);
 else if(actor.night?.phase==='windup'){
  const t=clamp(1-(actor.night.timer||0)/Math.max(.05,actor.night.duration||.8));
  p=blend(sample(model,'idle',0),crouched(model),t);
 }else if(leap!==null&&actor.hp>0)p=airborne(model,leap);
 // The original motion donor already has hand-down bounding contacts in run.
 // Lean head slightly forward and raise its muzzle without moving the paws.
 if(action==='run'&&leap===null&&!actor.lupinWolfMorph)for(const k of ['head','jaw','muzzle','eyeL','eyeR','earL','earR'])p[k][1]+=2.2;
 p.muzzle[2]+=1.5;p.jaw[2]+=1.35;
 const b=p.pelvis,clip=model.clips[action]||model.clips.idle,phase=(frame||0)*Math.PI*2/Math.max(1,clip.length-1),wag=action==='run'?2.4:action==='walk'?1.65:.8;
 // Always root below the back of the pelvis, including raised leap poses.
 p.tailBase=[b[0],b[1]-4,b[2]-5];p.tailMid=[b[0]+Math.sin(phase)*wag,b[1]-12,Math.max(2,b[2]-10)];
 p.tailTip=[b[0]+Math.sin(phase-.75)*wag*1.9,b[1]-21,Math.max(1.2,b[2]-12.5)];
 return p;
}
