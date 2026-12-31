// Scooter is a physical prop, not a second pair of painted legs. Model units
// are derived from the active explorer rig AND its fitted height, using the
// same projector and gameplay scale as its actual rendered body.
import {solveTwoBone} from './ik.mjs';
import {fitPlayerHeight} from './player-height.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const diff=(a,b)=>a.map((x,i)=>x-b[i]),len=(a,b)=>Math.hypot(...diff(a,b)),mix=(a,b,w)=>a.map((x,i)=>x+(b[i]-x)*w);
const average=(a,b)=>(a+b)*.5;
const armNames=s=>['shoulder'+s,'elbow'+s,'hand'+s],legNames=s=>['hip'+s,'knee'+s,'foot'+s];
export function scooterRigWidth(actor){
 const b=actor.appearance?.build;return b&&b!=='standard'?(actor.boneCarver?.78:b==='broad'?1.12:.9):1;
}
export function scooterRiderGeometry(model,actor={},ride={},direction=0){
 const rest=fitPlayerHeight(Object.fromEntries(Object.entries(model.joints).map(([n,j])=>[n,[...j.position]])),actor.appearance);
 if(!rest.hipL||!rest.hipR||!rest.footL||!rest.footR||!rest.shoulderL||!rest.handR)return null;
 const leg=average(...['L','R'].map(s=>{const [h,k,f]=legNames(s).map(n=>rest[n]);return len(h,k)+len(k,f);}));
 const arm=average(...['L','R'].map(s=>{const [h,k,f]=armNames(s).map(n=>rest[n]);return len(h,k)+len(k,f);}));
 const footZ=average(rest.footL[2],rest.footR[2]),shoulderZ=average(rest.shoulderL[2],rest.shoulderR[2]);
 const radius=leg*.30,axle=leg*.91,deckZ=radius+leg*.055,deckHalf=leg*.235;
 const gripWidth=Math.max(deckHalf,Math.abs(rest.shoulderL[0]-rest.shoulderR[0])*.48);
 const stemY=leg*.72,barZ=deckZ+shoulderZ-footZ-arm*.60-leg*.10;
 const spin=Number.isFinite(ride.spin)?ride.spin:0,speed=Math.max(0,Number(ride.speed??Math.hypot(ride.vx||0,ride.vy||0))||0);
 const jumpHeight=Math.max(0,actor.jumpHeight||0),air=jumpHeight>0;
 // Distance-based, not wall time: a parked or coasting rider doesn't kick air.
 const weight=air||!actor.moving?0:clamp(ride.kickBlend??ride.throttle??(speed>0?1:0));
 const phase=((spin*1.8/(Math.PI*2))%1+1)%1;
 const tuck=air?clamp(.45+jumpHeight/22):0;
 return {direction,leg,arm,footZ,radius,axle,deckZ,deckHalf,gripWidth,stemY,barZ,weight,phase,tuck,spin,
  width:scooterRigWidth(actor),grips:{L:[-gripWidth,stemY,barZ],R:[gripWidth,stemY,barZ]}};
}
function footTargets(g){
 const baseL=[-g.deckHalf*.43,g.leg*.13,g.deckZ+g.footZ];
 const baseR=[g.deckHalf*.43,-g.leg*.26,g.deckZ+g.footZ];
 if(g.weight<=1e-6)return {L:baseL,R:baseR,contact:0};
 const forward=[g.deckHalf+g.leg*.13,g.leg*.22,g.footZ];
 const back=[g.deckHalf+g.leg*.13,-g.leg*.52,g.footZ];
 let right,contact;
 if(g.phase<.20){const t=smooth(g.phase/.20);right=mix(baseR,forward,t);contact=t;right[2]+=Math.sin(t*Math.PI)*g.leg*.12;}
 else if(g.phase<.60){const t=smooth((g.phase-.20)/.40);right=mix(forward,back,t);contact=1;}
 else{const t=smooth((g.phase-.60)/.40);right=mix(back,baseR,t);contact=1-t;right[2]+=Math.sin(t*Math.PI)*g.leg*.13;}
 return {L:baseL,R:mix(baseR,right,g.weight),contact:contact*g.weight};
}
export function scooterFootTargets(geometry){return footTargets(geometry);}
function solve(p,names,target,pole,lengths){
 const [root,mid,end]=names,sol=solveTwoBone(p[root],pole,p[end],target,lengths);
 const change=diff(sol.end,p[end]);p[mid]=sol.mid;p[end]=sol.end;
 // Most stock hands/feet have no descendants; live rigs can contain
 // toes/fingers. Keep those features attached to their original end.
 const prefix=end.startsWith('foot')?/^(toe|ankle)/:/^(finger|thumb)/;
 for(const [name,point] of Object.entries(p))if(prefix.test(name)&&name.endsWith(end.at(-1)))p[name]=point.map((v,i)=>v+change[i]);
 return sol;
}
/** Applies an IK rider pose to actual player joints. All lengths are taken
 * from that fitted pose, no duplicated limbs or sprite substitution. */
export function applyScooterRiderPose(pose,g){
 if(!g||!pose.pelvis||!pose.footR||!pose.handL)return pose;
 const old=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,[...v]]));
 const feet=footTargets(g),lengths={};
 for(const s of ['L','R'])for(const names of [armNames(s),legNames(s)])lengths[names[2]]=[len(old[names[0]],old[names[1]]),len(old[names[1]],old[names[2]])];
 const hipZ=average(old.hipL[2],old.hipR[2]),shoulderZ=average(old.shoulderL[2],old.shoulderR[2]),torso=Math.max(1,shoulderZ-hipZ);
 const kick=feet.contact,lean=g.leg*(.28+.09*kick),baseShift=g.deckZ*(.84-.87*kick)-g.leg*.13*g.tuck;
 for(const [name,v] of Object.entries(pose)){
  if(/^(knee|foot|ankle|toe)/.test(name))continue;
  const upper=clamp((old[name][2]-hipZ)/torso);
  v[1]+=-g.leg*.11+upper*lean;
  v[2]+=baseShift-upper*g.leg*.075*g.tuck;
  v[0]-=g.leg*.035*kick;
 }
 // Ensure the far-reaching push leg can actually touch the ground. Sink the
 // entire torso and hip only as much as needed; both boots have real IK.
 let sink=0;
 for(const s of ['L','R']){
  const h=pose['hip'+s],f=feet[s],reach=lengths['foot'+s].reduce((a,b)=>a+b,0)*.985;
  const horizontal=(h[0]-f[0])**2+(h[1]-f[1])**2,maxZ=f[2]+Math.sqrt(Math.max(0,reach**2-horizontal));
  sink=Math.max(sink,h[2]-maxZ);
 }
 if(sink>0)for(const [name,p] of Object.entries(pose))if(!/^(knee|foot|ankle|toe)/.test(name))p[2]-=sink;
 for(const s of ['L','R']){
  const names=legNames(s),h=pose[names[0]],f=feet[s],pole=[average(h[0],f[0]),average(h[1],f[1])+g.leg*.26,average(h[2],f[2])];
  solve(pose,names,f,pole,lengths[names[2]]);
 }
 // The rigid bar is always the target: lean the upper body a little farther
 // when a fitted short/long rig needs it. Never extend its arm segment lengths.
 let forward=0;
 for(const s of ['L','R']){
  const h=pose['shoulder'+s],f=g.grips[s],reach=lengths['hand'+s].reduce((a,b)=>a+b,0)*.985;
  const yz=(f[2]-h[2])**2+(f[0]-h[0])**2;
  forward=Math.max(forward,f[1]-h[1]-Math.sqrt(Math.max(0,reach**2-yz)));
 }
 if(forward>0)for(const [name,v] of Object.entries(pose)){
  if(/^(pelvis|hip|knee|foot|ankle|toe)/.test(name))continue;
  const upper=clamp((old[name][2]-hipZ)/torso);v[1]+=forward*upper;
 }
 for(const s of ['L','R']){
  const names=armNames(s),h=pose[names[0]],f=g.grips[s],sign=s==='L'?-1:1;
  const pole=[average(h[0],f[0])+sign*g.arm*.14,average(h[1],f[1])-g.arm*.08,Math.min(h[2],f[2])-g.arm*.20];
  solve(pose,names,f,pole,lengths[names[2]]);
 }
 return pose;
}
