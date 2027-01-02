import {solveTwoBone} from './ik.mjs';
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),clip=(x,a,b)=>Math.max(a,Math.min(b,x));
// Anatomical, distance-clocked canine stride. Real accepted movement, not
// wall time, controls stance. A slight reach limit keeps paws on the floor.
export function canineGaitPose(model,base,actor,{scale=.90,run=false,sweep:requestedSweep}={}){
 const rest=Object.fromEntries(Object.entries(model.joints).map(([k,v])=>[k,v.position])),pose=Object.fromEntries(Object.entries(base).map(([n,v])=>[n,v.slice()]));
 const stance=run?.58:.72,sweep=requestedSweep??(run?7.2:5.2),worldStride=sweep*scale/stance,cycle=(actor.step||0)/.13/worldStride,phase=((cycle%1)+1)%1,bob=Math.abs(Math.sin(phase*Math.PI*2))*(run?.6:.3);
 for(const n of ['pelvis','chest','neck','head','face','muzzle','nose','eyeL','eyeR','earL','earR','tailBase','tailMid','tailTip'])if(rest[n]&&pose[n]){pose[n][2]=rest[n][2]+bob-.6;if(n==='tailMid'||n==='tailTip')pose[n][0]=rest[n][0]+Math.sin((phase-(n==='tailTip'?.12:0))*Math.PI*2)*(n==='tailTip'?1.3:.65);}
 for(const side of ['L','R'])for(const front of [true,false]){
  const a=(front?'shoulder':'hip')+side,b=(front?'elbow':'knee')+side,z=(front?'frontPaw':'rearPaw')+side,h='hock'+side;if(!rest[a]||!rest[b]||!rest[z])continue;
  const offset=run?(front===(side==='L')?0:.5):(front?(side==='L'?0:.5):(side==='L'?.74:.24));
  const u=((phase+offset)%1+1)%1,v=u<stance?0:(u-stance)/(1-stance),dy=u<stance?sweep*(.5-u/stance):sweep*(-.5+v*v*(3-2*v)),lift=u<stance?0:Math.sin(v*Math.PI)*(run?3.3:2);
  const root=pose[a]=[rest[a][0],rest[a][1],rest[a][2]+bob-.9],foot=[rest[z][0],rest[z][1]+dy,rest[z][2]+lift],mid=rest[b];
  if(!front&&rest[h]){const offset=rest[h].map((x,i)=>x-rest[z][i]),hock=foot.map((x,i)=>x+offset[i]),lengths=[dist(rest[a],mid)*1.08,dist(mid,rest[h])*1.08],sol=solveTwoBone(root,[root[0],root[1]+3,root[2]-4],hock,hock,lengths);
   pose[b]=sol.mid;pose[h]=sol.end;pose[z]=foot;
  }else{const lengths=[dist(rest[a],mid)*1.12,dist(mid,rest[z])*1.12],sol=solveTwoBone(root,[root[0],root[1]+(front?-2:3),root[2]-4],foot,foot,lengths);pose[b]=sol.mid;pose[z]=foot;}
 }
 return pose;
}
