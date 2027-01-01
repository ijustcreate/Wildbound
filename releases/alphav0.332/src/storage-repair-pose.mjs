import {solveTwoBone} from './ik.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const mix=(a,b,w)=>a.map((x,i)=>x+(b[i]-x)*w);

// Pure render pose: the existing hold timer is the only gameplay clock. The
// two feet stay at their authored idle anchors; knees and elbows solve using
// the actual rig's segment lengths (stock and fitted explorers alike).
export function storageRepairWeight({age,progress,duration}){
 return ease(age/.25)*ease((duration-progress)/.34);
}
export function applyStorageRepairPose(pose,repair){
 const w=storageRepairWeight(repair);
 if(!w||!pose.pelvis||!pose.head)return pose;
 const original=Object.fromEntries(Object.entries(pose).map(([k,p])=>[k,[...p]]));
 const hip=original.pelvis,legHeight=(original.hipL[2]+original.hipR[2]-original.footL[2]-original.footR[2])/2;
 const torsoHeight=Math.max(5,original.chest[2]-hip[2]);
 const reach=clamp((repair.distance-20)/15);
 const work=Math.sin(Math.PI*2*repair.progress/ .43),reachWork=Math.sin(Math.PI*2*repair.progress/.43+.9);
 const drop=legHeight*.60*w,back=legHeight*.085*w;
 for(const [name,v] of Object.entries(pose)){
  if(/^(knee|foot|ankle|toe)/.test(name))continue;
  // Sink the pelvis back into the squat; hinge the upper spine forward.
  const upper=clamp((original[name][2]-hip[2])/torsoHeight);
  v[1]+=-back+upper*(torsoHeight*.48+reach*.8)*w;
  v[2]-=drop+(upper*.3+Math.abs(work)*upper*.18)*w;
 }
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  const hip=pose['hip'+side],knee='knee'+side,foot='foot'+side;
  const f=original[foot],k=original[knee],h=original['hip'+side];
  const solution=solveTwoBone(hip,[k[0]+sign*.4*w,k[1]+legHeight*.45*w,k[2]],f,f,[length(h,k),length(k,f)]);
  pose[knee]=solution.mid;pose[foot]=[...f];
  // The support hand braces beside the chest; the working hand makes several
  // small alternating forward/down tool-less adjustments rather than punches.
  const shoulder=pose['shoulder'+side],e='elbow'+side,hand='hand'+side;
  const a=original['shoulder'+side],b=original[e],c=original[hand],arm=length(a,b)+length(b,c);
  const target=[shoulder[0]-sign*arm*(side==='L'?.28:.32),
    shoulder[1]+arm*(side==='L'?.67:.73+.15*reachWork)+reach*.55,
    shoulder[2]-arm*(side==='L'?.71:.65+.15*work)];
  const elbow=[shoulder[0]+sign*arm*.22,shoulder[1]+arm*.08,shoulder[2]-arm*.47];
  const result=solveTwoBone(shoulder,mix(pose[e],elbow,w),pose[hand],mix(pose[hand],target,w),[length(a,b),length(b,c)]);
  pose[e]=result.mid;pose[hand]=result.end;
 }
 return pose;
}
