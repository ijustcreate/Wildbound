export const PLAYER_HEIGHTS=[['1','Short'],['2','Slightly short'],['3','Standard'],['4','Slightly tall'],['5','Tall']];
export function heightStep(appearance){
 const level=Number(appearance?.heightLevel??3);
 return Number.isInteger(level)&&level>=1&&level<=5?level-3:0;
}
// Move the attachment points. Faces, hats, boots and hand-held artwork retain their dimensions.
export function fitPlayerHeight(pose,look){
 const step=heightStep(look);
 if(!step||!pose.head)return pose;
 const sz=1+step*.055,reach=1+step*.0275,head=pose.head;
 const raised=head[2]*(sz-1);
 return Object.fromEntries(Object.entries(pose).map(([joint,[x,y,z]])=>{
  if(/^(head|eye|ear|nose|mouth)/.test(joint))return [joint,[x,y,z+raised]];
  const arm=/^(hand|elbow)/.test(joint);
  return [joint,[arm?x*reach:x,arm?y*reach:y,z*sz]];
 }));
}
export function heightReach(look){return heightStep(look)*1.45;}
