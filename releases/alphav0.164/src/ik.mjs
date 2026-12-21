const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const len=a=>Math.hypot(...a);
const unit=(a,magnitude)=>a.map(v=>v/(magnitude||1));
const add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s);
export function ikChain(model,end){
 const mid=model.joints[end]?.parent,root=model.joints[mid]?.parent;
 return model.joints[root]?{root,mid,end,bend:1,enabled:true}:null;
}
export function solveTwoBone(root,mid,end,target,lengths,bend=1){
 const a=lengths?.[0]??len(sub(mid,root)),b=lengths?.[1]??len(sub(end,mid));
 if(a<1e-6||b<1e-6)return {mid:[...mid],end:[...end]};
 let axis=sub(target,root);
 const reach=len(axis);
 let magnitude=reach;
 if(magnitude<1e-6){axis=sub(end,root);magnitude=len(axis);}
 axis=magnitude<1e-6?[0,0,-1]:unit(axis,magnitude);
 const distance=Math.max(Math.abs(a-b)+1e-6,Math.min(a+b-1e-6,reach));
 let pole=sub(mid,root);pole=add(pole,axis,-dot(pole,axis));
 let poleLength=len(pole);
 if(poleLength<1e-6){
  pole=Math.abs(axis[1])<.9?[0,1,0]:[1,0,0];
  pole=add(pole,axis,-dot(pole,axis));
  poleLength=len(pole);
 }
 pole=unit(pole,poleLength);
 const along=(a*a-b*b+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,a*a-along*along));
 return {mid:add(add(root,axis,along),pole,height*(bend<0?-1:1)),end:add(root,axis,distance)};
}
export function applyIK(model,pose,disabled=[],{walkingPlane=true}={}){
 let parents;
 for(const chain of Object.values(model.ik||{})){
  if(!chain||chain.enabled===false||disabled.includes(chain.end))continue;
  const {root,mid,end}=chain;if(!pose[root]||!pose[mid]||!pose[end]||model.joints[mid]?.parent!==root||model.joints[end]?.parent!==mid)continue;
  const rest=model.joints, lengths=[len(sub(rest[mid].position,rest[root].position)),len(sub(rest[end].position,rest[mid].position))];
  // Authored middle-joint keys provide the pole. End-joint keys are targets.
  // Sculpted humanoid legs bend through the walking plane. Lateral knee keys
  // were making the work poses bow outward when viewed from the side.
  const pole=walkingPlane&&!model.explorerTurnaround&&model.artGeneration===3&&mid.startsWith('knee')
   ? [(pose[root][0]+pose[end][0])/2,pose[mid][1],pose[mid][2]]
   : pose[mid];
  const result=solveTwoBone(pose[root],pole,pose[end],pose[end],lengths,chain.bend);
  const oldEnd=pose[end];
  pose[mid]=result.mid;
  pose[end]=result.end;
  // Hands and feet usually have no children. Check the full skeleton once
  // per solve, including joints omitted from partial poses and live edits.
  if(!parents){
   parents=new Set();
   for(const name in rest)parents.add(rest[name]?.parent);
  }
  if(!parents.has(end))continue;
  const delta=sub(result.end,oldEnd);
  for(const name of Object.keys(pose)){
    let parent=model.joints[name]?.parent,seen=new Set();
    while(parent&&!seen.has(parent)){if(parent===end){pose[name]=add(pose[name],delta);break;}seen.add(parent);parent=model.joints[parent]?.parent;}
  }
 }
 return pose;
}
