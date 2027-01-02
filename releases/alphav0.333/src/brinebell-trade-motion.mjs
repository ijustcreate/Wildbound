// All coordinates are grip targets on the same skeleton used by the explorer.
const actions={
 rowan_native:['watch_tide',[-7,0,14],[7,0,14]],
 rowan:['watch_tide',[-7,0,14],[7,0,14]],
 fenna:['carry_basket',[-4,4,20],[4,4,20]],siv:['carry_basket',[-4,4,20],[4,4,20]],
 pell:['balance_tray',[-5,5,20],[5,5,20]],iri:['sort_lavender',[-3,5,21],[3,5,23]],
 orra:['walk_with_cane',[-5,0,17],[6,4,18]],jory:['cradle_violin',[-4,6,22],[5,4,19]],
 dessa:['turn_barrel_hoop',[-4,1,17],[5,3,19]],nella:['mend_net',[-3,5,22],[4,5,23]],
 bram:['shoulder_hammer',[-5,0,17],[6,2,25]],ada:['plane_timber',[-3,6,18],[3,6,19]],
 veska:['string_catch',[-5,1,17],[5,4,20]],tavin:['read_tide_book',[-4,4,22],[4,4,22]],
 ena:['carry_lantern',[-5,0,17],[6,3,18]],tam:['hold_oar',[-5,1,17],[5,3,23]],
 pip:['carry_crook',[-5,0,17],[5,3,21]]
};
export const tradeAction=key=>actions[key]?.[0];
export function fitTradeClips(model,key){
 const [name,left,right]=actions[key];
 function clip(id,grips,amplitude=1){
  if(model.clips[id])return;
  model.clips[id]={fps:8,length:16,loop:true,keys:[0,4,8,12].map((frame,i)=>{
   const s=[0,1,0,-1][i],joints={};
   for(const [side,base] of [['L',grips[0]],['R',grips[1]]]){
    const f=side==='L'?-1:1,reach=id==='scull_oar'?s*(side==='L'?4.3:1.7):Math.abs(s)*.6;
    const hand=[base[0]+(id==='scull_oar'?s*1.4:0),base[1]+reach*amplitude,base[2]+s*(id==='scull_oar'?f*2.1:.55)*amplitude];
    const shoulder=model.joints['shoulder'+side].position;
    const elbow=[(shoulder[0]+hand[0])/2+f*2,(shoulder[1]+hand[1])/2-1.1,(shoulder[2]+hand[2])/2-2.4];
    for(const [joint,pt] of [['elbow',elbow],['hand',hand]]){
     const bind=model.joints[joint+side].position;
     joints[joint+side]=pt.map((n,j)=>n-bind[j]);
    }
   }return {frame,joints};
  })};
 }
 // Rebuild only the exact original stock violin pose, including older
 // saved rigs. User-authored grip keys are never replaced.
 if(key==='jory'&&model.clips[name]){
  const previous=model.clips[name];delete model.clips[name];
  clip(name,[[-3,5,25],[5,3,20]]);
  const stock=JSON.stringify(model.clips[name])===JSON.stringify(previous);
  if(!stock)model.clips[name]=previous;else delete model.clips[name];
 }
 clip(name,[left,right]);
 if(key==='tam')clip('scull_oar',[[-3,6,21],[5,2,24]],1);
 return model;
}
export function tradePose(actor,key,time,model,pose,poseAt,frameAt){
 const action=actor.animationAction||'idle';
 if(key==='jory'&&action==='play_violin'){
  const fit={...pose};
  for(const n of ['handL','handR','elbowL','elbowR'])fit[n]=pose[n].map((v,i)=>v+(i===2?(n.startsWith('hand')?-3.0:-1.5):i===1?.8:0));
  return fit;
 }
 if(!['walk','run','idle'].includes(action))return pose;
 const hold=tradeAction(key),grip=poseAt(model,hold,frameAt(actor,time,model,hold));
 const fitted={...pose},rest=model.joints.chest.position;
 for(const side of ['L','R'])for(const joint of ['elbow','hand']){
  const bone=joint+side;
  fitted[bone]=grip[bone].map((n,i)=>n+pose.chest[i]-rest[i]);
 }
 return fitted;
}

