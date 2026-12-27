// Fox attack geometry is authored in native rig space, not a rotated sprite.
// Paw offsets preserve planted hind limbs and draw through all eight projections.
export const FOX_KINDS=new Set(['fox','forest_fox','fox_kit','arctic_fox']);
export const FOX_BITE_COOLDOWN=5;
export const FOX_HOLD_SECONDS=.36;
export const foxAttackKind=charge=>charge>=FOX_HOLD_SECONDS?'bite':'swipe';
export const FOX_ATTACKS=Object.freeze({
 swipe:Object.freeze({duration:.66,contact:.48,settle:.18,multiplier:1}),
 bite:Object.freeze({duration:1.5,contact:.4,settle:.28,multiplier:1.35}),
});
export const isFox=actor=>FOX_KINDS.has(actor?.kind);
export function ensureFoxSwipe(model){
 if(!model?.joints||!model?.clips||model.clips.swipe)return model;
 // A raised right forepaw sweeps across the muzzle's forward arc. The other
 // paw and hindquarters stay planted; the tail counterbalances the shift.
 const key=(frame,paw,elbow,shoulder,body,head,tail)=>{
  const joints=Object.fromEntries(Object.keys(model.joints).map(n=>[n,[0,0,0]]));
  for(const name of ['chest','spine','neck','head','muzzle','nose','headTop','headSide','jaw','eyeL','eyeR','earL','earR','earTipL','earTipR'])if(joints[name])joints[name]=name==='chest'||name==='spine'?body.slice():head.slice();
  if(joints.shoulderR)joints.shoulderR=shoulder.slice();
  if(joints.elbowR)joints.elbowR=elbow.slice();
  if(joints.frontPawR)joints.frontPawR=paw.slice();
  if(joints.shoulderL)joints.shoulderL=body.slice();
  if(joints.tailMid)joints.tailMid=tail.slice();
  if(joints.tailTip)joints.tailTip=tail.map(v=>v*1.35);
  return {frame,joints};
 };
 const z=[0,0,0];
 model.clips.swipe={length:16,fps:24,loop:false,keys:[
 key(0,z,z,z,z,z,z),
 key(3,[5,-2,10],[3,-2,4],[1,-1,1],[0,-1,1],[-1,-2,1],[-2,0,1]),
 key(5,[7,6,11],[3,2,5],[1,1,0],[.5,1,-1],[-.5,2,-1],[-3,0,1]),
 key(7,[-6,13,6],[-2,6,3],[0,2,-1],[0,2,-1],[-2,3,-2],[3,0,1]),
 key(10,[-4,5,3],[-1,3,1],[0,1,-1],[0,1,-1],[-1,1,-1],[2,0,0]),
 key(13,[0,1,0],[0,0,0],z,z,z,z),
 key(15,z,z,z,z,z,z),
 ]};
 return model;
}

