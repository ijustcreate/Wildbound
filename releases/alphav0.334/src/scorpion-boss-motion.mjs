import {scorpionGroundContactPose} from './scorpion-ground-gait.mjs';
// Boss-only planted contact IK. World-space contact endpoints come from
// actual swept ground displacement; outward arch solves the two-bone knees.
const clamp=x=>Math.max(0,Math.min(1,x));
const len=v=>Math.hypot(...v);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const delta=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function scorpionBossRenderPose(model,pose,actor={}){
 const out=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,[...v]]));
 if(actor.hp<=0||actor.dead)return out;
 const n=actor.night,physical=actor.jumpHeight>0,groundLand=!physical&&actor.landTime>0,phase=physical?'jump':groundLand?'land':n?.phase;
 const elapsed=physical?(actor.jumpAge||0)/Math.max(.1,2*(actor.jumpLaunchVelocity||125)/(actor.jumpGravity||360)):groundLand?1-(actor.landTime||0)/.18:1-(n?.timer||0)/Math.max(.001,n?.duration||1),t=clamp(elapsed);
 const fly=phase==='jump'?Math.sin(Math.PI*t):0,land=phase==='land'?Math.sin(Math.PI*t):0;
 const contacts=!fly&&!land?scorpionGroundContactPose(actor,pose):null;if(contacts)for(const [name,v] of Object.entries(contacts))out[name]=v;
 for(const side of ['L','R'])for(let i=0;i<4;i++){
  const r='leg'+i+side,k='knee'+i+side,f='foot'+i+side,A=out[r],B=out[f],K=out[k];if(!A||!B||!K)continue;
  const line=sub(B,A),distance=Math.max(.001,len(line)),u=line.map(v=>v/distance);
  // Rest anatomy defines bone lengths rather than the old donor's moving
  // knee. A tiny proportional extension handles extreme safe stance reach.
  const jr=model.joints[r]?.position||A,jk=model.joints[k]?.position||K,jf=model.joints[f]?.position||B;
  let first=Math.max(12,len(sub(jk,jr))*1.34),second=Math.max(16,len(sub(jf,jk))*1.17);const stretch=Math.max(1,distance/(first+second-.02));first*=stretch;second*=stretch;
  const along=Math.max(0,Math.min(distance,(first*first-second*second+distance*distance)/(2*distance))),h=Math.sqrt(Math.max(0,first*first-along*along));
  const outward=side==='L'?-1:1,up=[outward*.82,0,1],dot=up.reduce((v,q,j)=>v+q*u[j],0),normal=up.map((q,j)=>q-u[j]*dot),norm=len(normal)||1;
  out[k]=A.map((v,j)=>v+u[j]*along+normal[j]/norm*h);
  if(fly){out[k][0]-=outward*fly*2.5;out[f][0]-=outward*fly*4;out[f][2]+=fly*5;}
  if(land)out[k][2]-=land*2.5;
 }
 if(fly||land)for(const [k,v] of Object.entries(out)){if(fly&&!physical)v[2]+=fly*12;if(land&&!k.startsWith('foot'))v[2]-=land*2.5;}
 // Individual left/right pincer commitment uses original animation; the
 // opposite claw stays visibly guarded through the first two chain hits.
 if(n?.strike==='pincer'&&(phase==='windup'||phase==='strike_hold')&&n.chainStep<3){
  const idle=actor.scorpionIdlePose;if(idle){const side=n.chainStep===1?'R':'L';for(const k of ['clawRoot','clawElbow','claw','clawTip','clawFixed'])if(idle[k+side])out[k+side]=delta(out[k+side],idle[k+side],.72);}
 }
 return out;
}

export function scorpionStingerPoint(pose){const a=pose.tailTip,b=pose.tailCurve;if(!a||!b)return null;const dx=a[0]-b[0],dy=a[1]-b[1],n=Math.hypot(dx,dy)||1;return [a[0]+dx/n*5.5,a[1]+dy/n*5.5,a[2]-5.2];}
