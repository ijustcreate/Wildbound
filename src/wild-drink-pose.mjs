// Head-local pitch and lowered neck, with grounded paws and native proportions.
export function wildDrinkPose(pose,actor){
 const amount=Math.max(0,Math.min(1,actor?.wildDrinkPose||actor?.habitatForageLean||0));if(!amount||!pose?.head||!pose?.neck)return pose;
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,[...v]])),head=pose.head,nose=pose.nose||pose.muzzle||pose.face||pose.jaw||head;
 const ground=Math.min(...Object.entries(pose).filter(([n])=>/^frontPaw|^foot/.test(n)).map(([,v])=>v[2]),1);
 const phase=amount*.58,cs=Math.cos(phase),sn=Math.sin(phase),relative=nose[1]-head[1],height=nose[2]-head[2];
 const noseZ=head[2]-relative*sn+height*cs,drop=Math.max(0,noseZ-ground-2)*amount;
 const forward=amount*3.8;
 for(const [name,v]of Object.entries(pose))if(/^(head|eye|ear|muzzle|face|nose|jaw|brow|tongue)/.test(name)){
  const dy=v[1]-head[1],dz=v[2]-head[2];p[name]=[v[0],head[1]+dy*cs+dz*sn+forward,head[2]-dy*sn+dz*cs-drop];
 }
 p.neck[1]+=forward*.45;p.neck[2]-=drop*.42;
 if(p.chest)p.chest[2]-=amount*.8;
 for(const side of ['L','R'])if(p['shoulder'+side])p['shoulder'+side][2]-=amount*.6;
 return p;
}
