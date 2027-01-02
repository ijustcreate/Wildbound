import {solveTwoBone} from './ik.mjs';
import donor from './oathless-captain-data.mjs';

// A separate review rig: source animation directions, contacts and timing,
// with larger upper-body segments and native Explorer pixels.
export const WOW_EXPLORER_FIT=Object.freeze({torso:1.8,shoulders:1.45,arms:1.15,headArt:1.35,armArt:1.3,torsoDepth:1.35,headLift:5.3,stance:0.65,stagger:0.38,profileChest:0.78,legWidth:1.13});
export const WOW_EXPLORER_ACTIONS=Object.freeze({run:'run',walk:'walk',idle:'idle',jump_takeoff:'jump_start',land:'land',slash:'slash'});
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(p,s)=>p.map(v=>v*s);
const unit=p=>mul(p,1/(Math.hypot(...p)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const factor=id=>['spine','chest'].includes(id)?WOW_EXPLORER_FIT.torso:/^shoulder/.test(id)?WOW_EXPLORER_FIT.shoulders:/^(elbow|hand)/.test(id)?WOW_EXPLORER_FIT.arms:1;
const features=['eyeL','eyeR','earL','earR','nose','mouth'];

export function rebindWoWPose(source,art){
 const points={};
 const visit=id=>{
  if(points[id])return points[id];
  const parent=donor.joints[id].parent;
  return points[id]=parent?add(visit(parent),mul(sub(source[id],source[parent]),factor(id))):[...source[id]];
 };
 for(const id of Object.keys(donor.joints))visit(id);
 const up=unit(sub(source.headUp,source.head)),forward=unit(sub(source.headFront,source.head));
 const right=unit(cross(forward,up)),front=unit(cross(up,right));
 // Keep the skull and its handles together as the neck leans through a stride.
 const lift=mul(unit(sub(source.neck,source.chest)),WOW_EXPLORER_FIT.headLift);
 // Keep the head above the collar even when the torso pitches into the run.
 lift[1]=lift[1]*.14-.55;
 // Translate each intact chain from its socket, preserving the contact path.
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  const delta=[sign*WOW_EXPLORER_FIT.stance,-sign*WOW_EXPLORER_FIT.stagger,0];
  for(const part of ['hip','knee','foot','toe'])points[part+side]=add(points[part+side],delta);
 }
 for(const id of ['head','headUp','headFront','hair'])points[id]=add(points[id],lift);
 for(const id of features){
  const local=sub(art.joints[id].position,art.joints.head.position);
  points[id]=add(points.head,add(add(mul(right,local[0]),mul(front,local[1])),mul(up,local[2])));
 }
 return points;
}

// A deep donor lunge folds the short sprite into the rear shin. Keep the
// ankle contacts, but take some compression out of the hips and solve both
// knees toward the toes. Preserve the timing and the reach of the swing.
function fitExplorerSlash(p){
 const lift=Math.max(0,18-p.pelvis[2])*.68;
 for(const [id,v] of Object.entries(p))if(!/^(knee|foot|toe)/.test(id))v[2]+=lift;
 for(const side of ['L','R']){
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side];
  const pole=add(hip,[side==='L'?-.24:.24,1,0]);
  const lengths=[Math.hypot(...sub(sub(hip,[0,0,lift]),knee)),Math.hypot(...sub(knee,foot))];
  p['knee'+side]=solveTwoBone(hip,pole,foot,foot,lengths).mid;
 }
}

export function createWoWExplorerRebind(art){
 const model=structuredClone(art),restSource=Object.fromEntries(Object.entries(donor.joints).map(([id,j])=>[id,j.position]));
 const rest=rebindWoWPose(restSource,art);
 model.name='Explorer / direct WoW rebind';model.wowRebound={...WOW_EXPLORER_FIT};
 model.explorerTurnaround=true;model.ik={};model.jointAngles={};model.boneSprites={};model.renderOrder={};
 model.joints=Object.fromEntries(Object.entries(donor.joints).map(([id,j])=>[id,{...structuredClone(j),position:rest[id]}]));
 model.joints.head.editor={...art.joints.head.editor,baseScale:WOW_EXPLORER_FIT.headArt};
 model.wowRebound.faceAnchors=Object.fromEntries(features.map(id=>[id,sub(art.joints[id].position,art.joints.head.position)]));
 model.clips={};
 for(const [action,sourceAction]of Object.entries(WOW_EXPLORER_ACTIONS)){
  const sourceClip=donor.clips[sourceAction];
  const keys=sourceClip.keys.map(key=>{
   const source=Object.fromEntries(Object.entries(donor.joints).map(([id,j])=>[id,add(j.position,key.joints[id]||[0,0,0])]));
   const p=rebindWoWPose(source,art);
   if(action==='slash')fitExplorerSlash(p);
   if(action==='run'){
    // Bring the belt and both hip sockets under the forward-leaning rib
    // cage. Taper to zero at the ankles so planted feet never slide.
    for(const id of ['pelvis','hipL','hipR'])p[id][1]+=1.2;
    for(const id of ['spine','kneeL','kneeR'])p[id][1]+=.6;
    p.chest[1]+=.3;
   }
   return {frame:key.frame,joints:Object.fromEntries(Object.keys(rest).map(id=>[id,sub(p[id],rest[id])]))};
  });
  const bootRoll=keys.map(key=>Object.fromEntries(['L','R'].map(side=>{
   const ankle=add(rest['foot'+side],key.joints['foot'+side]),toe=add(rest['toe'+side],key.joints['toe'+side]),v=sub(toe,ankle);
   const neutral=sub(rest['toe'+side],rest['foot'+side]);
   return ['foot'+side,(Math.atan2(v[2],v[1])-Math.atan2(neutral[2],neutral[1]))*180/Math.PI];
  })));
  model.clips[action]={length:sourceClip.length,fps:sourceClip.fps,loop:sourceClip.loop,keys,bootRoll};
 }
 model.wowRebound.provenance={model:1000764,skeleton:2137789,sourceSha256:donor.provenance.sourceSha256,method:'Parent-relative donor vectors; wider hip sockets with rigid leg offsets and original root motion; two-bone slash stance; no gait rewrite, arm lowering, stride shortening, or added squash/stretch.'};
 return model;
}
