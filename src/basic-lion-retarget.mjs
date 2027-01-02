// Retarget the latest native Dreadmane clips onto the original small yellow
// lion's bone lengths and hand-painted art. No donor palette or sprite is used.
import {dreadmaneLionMotion,dreadmaneRenderPose} from './dreadmane-lion-motion.mjs';
const donor=dreadmaneLionMotion,clamp=v=>Math.max(0,Math.min(1,v));
export function isBasicLion(a,m){return a.kind==='lion'&&(!a.skin||a.skin==='lion')&&!a.rigOverride&&m?.type==='quadruped';}
export function basicLionAction(a){
 if(a.hp<=0)return 'death';
 if(a.jumpHeight>0)return 'jump';
 if(a.controlledAttack&&['windup','recover'].includes(a.controlledAttack.phase))return 'claw_left';
 if(a.animationAction){
  const k={attack:'claw_left',bite:'claw_left',windup:'jump_start',recover:'jump_land'}[a.animationAction]||a.animationAction;
  if(donor.clips[k])return k;
 }
 if(a.flash>0||a.hit>0||a.tactics?.phase==='stagger')return 'hurt';
 if(a.state==='windup')return 'jump_start';
 if(a.state==='charge')return 'pounce';
 if(a.state==='recover'||a.landTime>0)return 'jump_land';
 if(a.attack>0)return 'claw_left';
 if(a.moving)return a.movementGait==='walk'||a.walking||Number.isFinite(a.locomotionSpeed)&&a.locomotionSpeed>0&&a.locomotionSpeed<=65?'walk':'run';
 return 'idle';
}
export function basicLionFrame(a,t,action=basicLionAction(a)){
 const clip=donor.clips[action]||donor.clips.idle,n=clip.length-1,q=a.controlledAttack;
 if(Number.isFinite(a.playerFrame))return a.playerFrame;
 if(q&&action==='claw_left'){
  return n*(q.phase==='windup'?.43*clamp(1-q.timer/Math.max(.001,q.windup)):.43+.57*clamp(1-q.timer/Math.max(.001,q.recovery||.24)));
 }
 if(a.jumpHeight>0)return Math.min(n,(a.jumpAge||0)/.7*n);
 if(Number.isFinite(a.poseTime))return clamp(a.poseTime)*n;
 if(action==='walk'||action==='run'){
  const dx=a.faceX||0,dy=a.faceY||0,r=dx*dx+dy*dy||1,projection=Math.max(.5,(dx*dx+.5*dy*dy)/r);
  const stride=(action==='walk'?2.3028:5.9536)*.61*47/48*projection;
  return Number.isFinite(a.step)?a.step/(.13*stride):t*clip.fps;
 }
 if(action==='death')return clamp((a.deathTime||0)/2)*n;
 if(action==='hurt')return clamp(1-(a.flash||a.hit||0)/.2)*n;
 if(action==='claw_left')return n*(.43+.57*clamp(1-(a.attack||0)/.34));
 if(a.landTime>0&&action==='jump_land')return 4+clamp(1-a.landTime/.22)*(clip.length-5);
 if(['jump_start','pounce','jump_land'].includes(action))return clamp(1-(a.timer||0)/(a.motionDuration||({jump_start:.65,pounce:.46,jump_land:.9})[action]))*n;
 return t*clip.fps;
}
export const basicLionClip=a=>donor.clips[basicLionAction(a)]||donor.clips.idle;
export function basicLionPose(a,t,model){
 const action=basicLionAction(a),frame=basicLionFrame(a,t,action),clip=donor.clips[action]||donor.clips.idle;
 const pose=dreadmaneRenderPose({...a,animationAction:action,playerFrame:clip.loop?frame:Math.min(clip.length-1,frame)},t,donor),out={};
 const scale=[-.85,.61,.54];
 for(const [name,j] of Object.entries(model.joints)){
  const d=pose[name],r=donor.joints[name]?.position;
  out[name]=j.position.map((v,i)=>v+(d&&r?(d[i]-r[i])*scale[i]:0));
 }
 // Keep all little face parts attached to the original head, rotating their
 // relative vectors with the donor's head pitch rather than stretching them.
 const restHead=model.joints.head.position,head=out.head;
 const angle=(p,q)=>Math.atan2(q[2]-p[2],q[1]-p[1]);
 const restNose=donor.joints.nose?.position||donor.joints.muzzle.position,nowNose=pose.nose||pose.muzzle;
 const pitch=angle(pose.head,nowNose)-angle(donor.joints.head.position,restNose),co=Math.cos(pitch),si=Math.sin(pitch);
 for(const name of ['earL','earR','face','eyeL','eyeR','muzzle','nose']){
  const v=model.joints[name].position.map((p,i)=>p-restHead[i]);
  out[name]=[head[0]+v[0],head[1]+v[1]*co-v[2]*si,head[2]+v[1]*si+v[2]*co];
 }
 // Prevent a tail root from pulling outside the little native haunch.
 const p=out.pelvis,base=out.tailBase,d=base.map((v,i)=>v-p[i]),len=Math.hypot(...d)||1;
 out.tailBase=p.map((v,i)=>v+d[i]*Math.min(1,7/len));
 for(const name of ['frontPawL','frontPawR','rearPawL','rearPawR'])if(!a.jumpHeight&&action!=='jump'&&action!=='pounce')out[name][2]=Math.max(1,out[name][2]);
 return out;
}
