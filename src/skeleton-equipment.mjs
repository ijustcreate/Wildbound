export const ARMORED_SKELETON_ARCHER='skeleton_armored_archer';
export const isSkeletalArcherKind=k=>k==='archer'||k===ARMORED_SKELETON_ARCHER;
export const SKELETON_COSTUME_KINDS=Object.freeze(['skeleton','archer',ARMORED_SKELETON_ARCHER,'skeleton_unarmed','skeleton_boss','frost_skeleton_mage','skeleton_wizard']);
export const SKELETON_EQUIPMENT=Object.freeze({head:'skeleton_skull',chest:'skeleton_ribcage',gloves:'skeleton_arms',pants:'skeleton_legs',feet:'skeleton_feet'});
export const SKELETON_ARMOR_ITEMS=Object.fromEntries(Object.entries(SKELETON_EQUIPMENT).map(([slot,id])=>[id,{name:{head:'Skeleton skull',chest:'Skeleton ribcage',gloves:'Skeleton arms',pants:'Skeleton legs',feet:'Skeleton feet'}[slot],slot,base:{head:'hat',chest:'armor',gloves:'gloves',pants:'pants',feet:'boots'}[slot],stack:1,armor:0,supplyOnly:true,boneArmor:true,color:'#e0dab9',artColor:'#e0dab9',description:'Skeleton costume armor fitted to the regular human rig. Remove or replace this piece to reveal the human underneath.'}]));
// Light, open-faced plate kit for the separate armored bowman. The
// existing archer's bone rig and ammunition/loot remain unchanged.
export const ARMORED_ARCHER_EQUIPMENT=Object.freeze({head:'armored_archer_cap',shoulders:'armored_archer_pauldrons',feet:'armored_archer_boots'});
Object.assign(SKELETON_ARMOR_ITEMS,{
 armored_archer_cap:{name:'Skeleton archer’s open helm',base:'hat',slot:'head',style:'cap',stack:1,armor:0,npcOnly:true,supplyOnly:true,boneArmor:true,color:'#737b80',artColor:'#737b80'},
 armored_archer_pauldrons:{name:'Skeleton archer’s iron pauldrons',base:'shoulder_armor',slot:'shoulders',style:'iron',stack:1,armor:0,npcOnly:true,supplyOnly:true,color:'#737b80',artColor:'#737b80'},
 armored_archer_boots:{name:'Skeleton archer’s iron boots',base:'boots',slot:'feet',style:'tall',stack:1,armor:0,npcOnly:true,supplyOnly:true,color:'#555d63',artColor:'#555d63'},
});
// Replace one of the original archer slots, never add a new spawn. Stable
// home/encounter key gives exactly one hash bucket of four, no RNG churn.
export function chooseArmoredArcherVariant(a,key){
 if(a?.kind!=='archer'||a.archerVariantResolved||key==null)return a;
 let n=2166136261;for(const ch of String(key)){n=Math.imul(n^ch.charCodeAt(0),16777619);}
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);n^=n>>>16;
 a.archerVariantResolved=true;if((n>>>0)%4===0){a.kind=ARMORED_SKELETON_ARCHER;a.skin=a.kind;a.sprite=a.kind;
  if(a.skeletonEquipmentVersion===1&&a.equipment)for(const [slot,id] of Object.entries(ARMORED_ARCHER_EQUIPMENT))if(a.equipment[slot]==null||a.equipment[slot]===SKELETON_EQUIPMENT[slot])a.equipment[slot]=id;
 }
 return a;
}
export const REGULAR_SKELETON_WEAPONS=Object.freeze(['sword','skeleton_long_axe','stick']);
export function regularSkeletonWeapon(a){const id=typeof a?.id==='number'?a.id:String(a?.id??'').split('').reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),0);return REGULAR_SKELETON_WEAPONS[((id%3)+3)%3];}
export function ensureSkeletonEquipment(a){
 if(!SKELETON_COSTUME_KINDS.includes(a.kind||a.sprite))return a;
 if(a.kind===ARMORED_SKELETON_ARCHER){a.sprite=ARMORED_SKELETON_ARCHER;a.skin=ARMORED_SKELETON_ARCHER;}
 if(a.kind==='skeleton_boss'&&[1,2].includes(a.skeletonEquipmentVersion)){
  // Existing Horned Kings already wearing the default skull/helm get the new regalia.
  a.equipment??={};if(['skeleton_skull','horned_helm',undefined].includes(a.equipment.head))a.equipment.head='horned_king_crown';
  if(a.equipment.cape==null||a.equipment.cape==='nightcourt_cloak')a.equipment.cape='skeleton_king_cloak';a.skeletonEquipmentVersion=3;return a;
 }
 if([1,2,3].includes(a.skeletonEquipmentVersion))return a;
 const defaults={...SKELETON_EQUIPMENT};
 if(isSkeletalArcherKind(a.kind))Object.assign(defaults,{hand1:'bow',hand2:'occupied'},a.kind===ARMORED_SKELETON_ARCHER?ARMORED_ARCHER_EQUIPMENT:{});
 else if(a.kind==='skeleton'){defaults.hand1=regularSkeletonWeapon(a);if(defaults.hand1==='skeleton_long_axe')defaults.hand2='occupied';}
 else if(a.kind==='skeleton_wizard')defaults.hand1='warlock_staff';
 else if(a.kind==='frost_skeleton_mage')defaults.hand1='ice_wand';
 else if(a.kind==='skeleton_boss')Object.assign(defaults,{hand1:'sun_blade',hand2:'sun_shield',head:'horned_king_crown',cape:'skeleton_king_cloak'});
 a.equipment={...defaults,...a.equipment};if(a.kind==='skeleton_boss'&&['skeleton_skull','horned_helm'].includes(a.equipment.head))a.equipment.head='horned_king_crown';a.skeletonEquipmentVersion=a.kind==='skeleton_boss'?3:1;
 if(isSkeletalArcherKind(a.kind)){
  a.inventory??=[];
  if(!a.controlArrowsInitialized){const arrows=Number.isFinite(a.arrowsLeft)?a.arrowsLeft:36;if(arrows>0&&!a.inventory.some(i=>i?.type==='arrow'))a.inventory.push({type:'arrow',qty:arrows});a.controlArrowsInitialized=true;}
 }
 return a;
}
export const BONE_PALETTE=Object.freeze({head:'#e0dab9',headShade:'#999d87',outline:'#344039'});
