export const SKELETON_COSTUME_KINDS=Object.freeze(['skeleton','archer','skeleton_unarmed','skeleton_boss','frost_skeleton_mage','skeleton_wizard']);
export const SKELETON_EQUIPMENT=Object.freeze({head:'skeleton_skull',chest:'skeleton_ribcage',gloves:'skeleton_arms',pants:'skeleton_legs',feet:'skeleton_feet'});
export const SKELETON_ARMOR_ITEMS=Object.fromEntries(Object.entries(SKELETON_EQUIPMENT).map(([slot,id])=>[id,{name:{head:'Skeleton skull',chest:'Skeleton ribcage',gloves:'Skeleton arms',pants:'Skeleton legs',feet:'Skeleton feet'}[slot],slot,base:{head:'hat',chest:'armor',gloves:'gloves',pants:'pants',feet:'boots'}[slot],stack:1,armor:0,supplyOnly:true,boneArmor:true,color:'#e0dab9',artColor:'#e0dab9',description:'Skeleton costume armor fitted to the regular human rig. Remove or replace this piece to reveal the human underneath.'}]));
export const REGULAR_SKELETON_WEAPONS=Object.freeze(['sword','skeleton_long_axe','stick']);
export function regularSkeletonWeapon(a){const id=typeof a?.id==='number'?a.id:String(a?.id??'').split('').reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),0);return REGULAR_SKELETON_WEAPONS[((id%3)+3)%3];}
export function ensureSkeletonEquipment(a){
 if(!SKELETON_COSTUME_KINDS.includes(a.kind||a.sprite))return a;
 if(a.kind==='skeleton_boss'&&a.skeletonEquipmentVersion===1){
  // Existing Horned Kings already wearing the default skull/helm get the new regalia.
  a.equipment??={};if(['skeleton_skull','horned_helm',undefined].includes(a.equipment.head))a.equipment.head='horned_king_crown';
  a.equipment.cape??='nightcourt_cloak';a.skeletonEquipmentVersion=2;return a;
 }
 if(a.skeletonEquipmentVersion===1||a.skeletonEquipmentVersion===2)return a;
 const defaults={...SKELETON_EQUIPMENT};
 if(a.kind==='archer')Object.assign(defaults,{hand1:'bow',hand2:'occupied'});
 else if(a.kind==='skeleton'){defaults.hand1=regularSkeletonWeapon(a);if(defaults.hand1==='skeleton_long_axe')defaults.hand2='occupied';}
 else if(a.kind==='skeleton_wizard')defaults.hand1='warlock_staff';
 else if(a.kind==='frost_skeleton_mage')defaults.hand1='ice_wand';
 else if(a.kind==='skeleton_boss')Object.assign(defaults,{hand1:'sun_blade',hand2:'sun_shield',head:'horned_king_crown',cape:'nightcourt_cloak'});
 a.equipment={...defaults,...a.equipment};if(a.kind==='skeleton_boss'&&['skeleton_skull','horned_helm'].includes(a.equipment.head))a.equipment.head='horned_king_crown';a.skeletonEquipmentVersion=a.kind==='skeleton_boss'?2:1;
 if(a.kind==='archer'){
  a.inventory??=[];
  if(!a.controlArrowsInitialized){const arrows=Number.isFinite(a.arrowsLeft)?a.arrowsLeft:36;if(arrows>0&&!a.inventory.some(i=>i?.type==='arrow'))a.inventory.push({type:'arrow',qty:arrows});a.controlArrowsInitialized=true;}
 }
 return a;
}
export const BONE_PALETTE=Object.freeze({head:'#e0dab9',headShade:'#999d87',outline:'#344039'});
