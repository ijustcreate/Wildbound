// Actual native skeletal weapon anchors. Uses the same model, equipment,
// hand joint, projected facing, cast frame, custom visual and wrist angle as
// drawSkeleton/drawPlayer. Only confirmed skeletal caster weapons opt in.
import {skeletonMotions} from './skeleton-motion.mjs';
import {ensureSkeletonEquipment} from './skeleton-equipment.mjs';
import {wandTipWorld,heldItemWorld,playerJointAngle,playerEquipmentAction,facingIndex} from './player-motion.mjs';
import {itemKind} from './items.mjs';
import {actorRenderSize} from './render-settings.mjs';
import {growthScale} from './strange-mushroom.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
import {attachProjectileMuzzle} from './projectile-muzzle-visual.mjs';
export function skeletalCasterMuzzle(e,time,poseTime=.62,size=actorRenderSize(e)){
 const kind=e.kind||e.sprite;if(!['skeleton_wizard','frost_skeleton_mage'].includes(kind))return null;
 const model=skeletonMotions[kind];if(!model)return null;
 const a=ensureSkeletonEquipment({...e,kind,equipment:{...e.equipment},inventory:e.inventory&&[...e.inventory]});
 if(kind==='frost_skeleton_mage'&&a.frostMageRole==='boss'&&(!a.equipment?.hand1||a.equipment.hand1==='ice_wand'))a.equipment.hand1='frost_archmage_staff';
 a.equipment??={};a.equipment.hand1??=kind==='skeleton_wizard'?'warlock_staff':'ice_wand';
 a.skeletonCostume=true;a.appearance={skin:'#d4a073',shirt:'#487663',pants:'#665479',shoes:'#493b2d',hair:'crop',hairColor:'#65472f',face:'classic',...e.appearance};
 // The release frame is a real authored cast frame, not a center estimate.
 a.animationAction='cast';a.playerFrame=undefined;a.poseTime=poseTime;a.animationProgress=undefined;
 size*=shrinkingScale(a)*growthScale(a);const weapon=itemKind(a.equipment.hand1);
 if(weapon==='wand')return wandTipWorld(a,'hand1',time,model,size);
 if(weapon!=='staff')return null;
 const d=facingIndex(a.faceX,a.faceY),hand=heldItemWorld(a,'hand1',time,model,size),visual=model.wearables?.[a.equipment.hand1]?.[d],equipmentPose=playerEquipmentAction(a,time,model),phase=Math.max(0,Math.min(1,equipmentPose.frame/(model.clips[equipmentPose.action]?.length-1||1)));
 // Same authored staff shaft pitch/23-unit head and wizard-specific offset
 // as drawPlayer's staff branch; transform through wearable and wrist.
 const pitch=-.6+Math.sin(phase*Math.PI)*.95,angle=pitch*(d<4?-1:1),x=Math.sin(angle)*23+(kind==='skeleton_wizard'?(d===2?-12:12):0),y=-Math.cos(angle)*23;
 const rotation=((visual?.rotation||0)+playerJointAngle(a,time,model,d,'handR'))*Math.PI/180,scale=(visual?.scale||1)*(model.gameplayScale??1)*size/48;
 return {x:hand.x+(x*Math.cos(rotation)-y*Math.sin(rotation))*scale,y:hand.y+(x*Math.sin(rotation)+y*Math.cos(rotation))*scale};
}
export function tagSkeletalWeaponProjectile(shot,e,time,poseTime=.62,size){return attachProjectileMuzzle(shot,skeletalCasterMuzzle(e,time,poseTime,size));}
