// Shared contextual tool presentation, exactly as mining and woodcutting
// borrow their own held work props rather than changing saved equipment.
export const WATER_PLANT_SECONDS=2.4;
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
export function waterPlantPhase(age){
 const t=Math.max(0,Math.min(WATER_PLANT_SECONDS,Number.isFinite(age)?age:0));
 const lift=smooth(t/.35)*smooth((WATER_PLANT_SECONDS-t)/.34);
 const pour=smooth((t-.34)/.36)*smooth((2.10-t)/.40);
 return {lift,pour,time:t};
}
export function waterPlantActor(actor,age,target=null){
 const {lift,pour,time}=waterPlantPhase(age);
 const dx=(target?.x??actor.x)-actor.x,dy=(target?.y??actor.y)-actor.y,dist=Math.hypot(dx,dy);
 return {...actor,faceX:dist>1?dx/dist:actor.faceX,faceY:dist>1?dy/dist:actor.faceY,
  equipment:{...actor.equipment,hand1:null,hand2:null},carryingItem:'watering_can',interactionArt:'wateringCan',
  animationAction:'carry',waterPlantLift:lift,waterPlantPour:pour,waterPlantTime:time,poseTime:.25+.6*pour,
  moving:false,walking:false,moveSpeed:0,attack:0,charge:0,bowAiming:false,blocking:false,
  locomotionTransition:null,locomotionTurning:false};
}
