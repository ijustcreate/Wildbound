// Bicycle geometry and the real explorer's fitted two-bone chains share
// one physical frame. All coordinates are native rig units, +Y forward,
// +Z up. A wheel rolls forward with decreasing angle in the Y/Z plane.
import {solveTwoBone} from './ik.mjs';
import {fitPlayerHeight,heightStep} from './player-height.mjs';
import {scooterRigWidth} from './scooter-rider-pose.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mid=(a,b)=>(a+b)*.5;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),len=(a,b)=>Math.hypot(...sub(a,b));
const legs=s=>['hip'+s,'knee'+s,'foot'+s],arms=s=>['shoulder'+s,'elbow'+s,'hand'+s];
function chainLength(rest,n){return len(rest[n[0]],rest[n[1]])+len(rest[n[1]],rest[n[2]]);}
const fittedMeasures=new WeakMap();
function measurements(model,actor){
 const key=model.joints,level=heightStep(actor.appearance);
 let values=fittedMeasures.get(key);if(!values){values=new Map();fittedMeasures.set(key,values);}
 const names=['hipL','hipR','kneeL','kneeR','footL','footR','shoulderL','shoulderR','elbowL','elbowR','handL','handR','head'];
 // A live art edit may mutate joints without replacing the entire model.
 // Small explicit coordinate signature keeps that valid; other joints do
 // not affect the physical bike.
 const signature=names.map(n=>key[n]?.position?.join(',')||'').join(';');
 const cached=values.get(level);if(cached?.signature===signature)return cached.rest;
 const rest=fitPlayerHeight(Object.fromEntries(names.filter(n=>key[n]).map(n=>[n,[...key[n].position]])),actor.appearance);
 values.set(level,{signature,rest});return rest;
}
export function bicycleRiderGeometry(model,actor={},ride={},direction=0,scale=1){
 const rest=measurements(model,actor);
 if(!rest.hipL||!rest.hipR||!rest.footL||!rest.footR||!rest.shoulderL||!rest.handR)return null;
 const leg=mid(chainLength(rest,legs('L')),chainLength(rest,legs('R'))),arm=mid(chainLength(rest,arms('L')),chainLength(rest,arms('R')));
 const footZ=mid(rest.footL[2],rest.footR[2]),hipZ=mid(rest.hipL[2],rest.hipR[2]);
 const torso=Math.max(1,mid(rest.shoulderL[2],rest.shoulderR[2])-hipZ);
 const radius=leg*.55,axle=leg*1.0,crank=[0,leg*.035,radius*.92],pedalRadius=leg*.18;
 const hipY=-leg*.43,hipTargetZ=crank[2]+footZ+leg*.60,saddle=[0,hipY,hipTargetZ-leg*.09];
 const gripWidth=Math.max(leg*.25,Math.abs(rest.shoulderR[0]-rest.shoulderL[0])*.47);
 const barY=leg*.59,barZ=hipTargetZ+torso*.49,headset=[0,barY,saddle[2]+leg*.10];
 const distance=Number.isFinite(ride.distance)?ride.distance:(Number(ride.spin)||0)*10;
 // Wheels and crank keep contact at rest. A distinct gear ratio makes
 // pedals slower than the wheels, with a real 180-degree opposed crank.
 const wheelAngle=-distance/Math.max(.01,radius*scale);
 const pedalAngle=wheelAngle/2.0;
 return {direction,leg,arm,footZ,torso,radius,axle,crank,pedalRadius,hipY,hipTargetZ,saddle,headset,barY,barZ,
  width:scooterRigWidth(actor),gripWidth,scale,distance,wheelAngle,pedalAngle,color:ride.f?.kind==='repair'?'#367974':'#b84738',
  grips:{L:[-gripWidth,barY,barZ],R:[gripWidth,barY,barZ]}};
}
export function bicyclePedalTargets(g){
 const x=Math.max(g.leg*.23,2);
 return Object.fromEntries(['L','R'].map((s,i)=>{
  const angle=g.pedalAngle+i*Math.PI;
  const plane=[i?x:-x,g.crank[1]+g.pedalRadius*Math.cos(angle),g.crank[2]+g.pedalRadius*Math.sin(angle)];
  return [s,{pedal:plane,foot:[plane[0],plane[1],plane[2]+g.footZ*.80]}];
 }));
}
function solve(p,n,target,pole,lengths){
 const [root,mid,end]=n,sol=solveTwoBone(p[root],pole,p[end],target,lengths),delta=sub(sol.end,p[end]);p[mid]=sol.mid;p[end]=sol.end;
 const prefix=end.startsWith('foot')?/^(toe|ankle)/:/^(finger|thumb)/;
 for(const [name,point] of Object.entries(p))if(prefix.test(name)&&name.endsWith(end.at(-1)))p[name]=point.map((v,i)=>v+delta[i]);
}
export function applyBicycleRiderPose(pose,g){
 if(!g||!pose.pelvis||!pose.footR||!pose.handL)return pose;
 const old=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,[...v]])),pedals=bicyclePedalTargets(g),lengths={};
 for(const side of ['L','R'])for(const n of [legs(side),arms(side)])lengths[n[2]]=[len(old[n[0]],old[n[1]]),len(old[n[1]],old[n[2]])];
 const hipZ=mid(old.hipL[2],old.hipR[2]),hipY=mid(old.hipL[1],old.hipR[1]),shoulderZ=mid(old.shoulderL[2],old.shoulderR[2]),torso=Math.max(1,shoulderZ-hipZ);
 const shiftY=g.hipY-hipY,shiftZ=g.hipTargetZ-hipZ,lean=g.leg*.46;
 // Sit the real pelvis on the saddle, lean the torso rather than
 // translating one standing sprite upward. Legs and arms are then IK'd.
 for(const [name,v] of Object.entries(pose)){
  if(/^(knee|foot|ankle|toe|elbow|hand|finger|thumb)/.test(name))continue;
  const upper=clamp((old[name][2]-hipZ)/torso,0,1.18);
  v[1]+=shiftY+upper*lean;v[2]+=shiftZ-upper*g.leg*.08;
 }
 // Leave the saddle fixed; the fit is scaled from chain lengths so the
 // crank is reachable. Short/tall or edited rig endpoints never stretch.
 for(const s of ['L','R']){
  const n=legs(s),h=pose[n[0]],f=pedals[s].foot,pole=[mid(h[0],f[0]),mid(h[1],f[1])+g.leg*.45,mid(h[2],f[2])+g.leg*.10];
  solve(pose,n,f,pole,lengths[n[2]]);
 }
 for(const s of ['L','R']){
  const n=arms(s),h=pose[n[0]],f=g.grips[s],sign=s==='L'?-1:1,pole=[mid(h[0],f[0])+sign*g.arm*.15,mid(h[1],f[1])-g.arm*.20,Math.min(h[2],f[2])-g.arm*.23];
  solve(pose,n,f,pole,lengths[n[2]]);
 }
 return pose;
}
export function bicycleWheelContact(actor,g,project,side=-1){
 const p=project([0,side*g.axle,0],g.direction);
 return {x:actor.x+p.x*g.scale,y:actor.y+p.y*g.scale};
}
