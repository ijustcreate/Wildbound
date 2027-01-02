// Airborne travelers remain visible targets; contact remains limited to the
// vertical reach of the actual actor/weapon. Ordinary jumps are unchanged.
export const sustainedFlight=p=>!!(p?.wingHover||p?.broomMount&&(p.broomMount.kind!=='astral-steed'||p.broomMount.longJump));
const feet=a=>Math.max(0,(a?.jumpHeight||0)+(a?.groundHeight||0));
const flyers=new Set(['bat','wasp','bee','tsetse','raven','crow','bird','dragonfly','fairy','grave_moth','butterfly']);
const tall=new Set(['golem','gorilla','gorilla_modern','rhino','elephant','dragon','ogre','forest_golem','skeleton_boss','grim_reaper','anaconda']);
const armed=new Set(['skeleton','skeleton_unarmed','archer','skeleton_caster','skeleton_wizard','necromancer','hunter','oathless_captain','shore_goblin','bullywug','zombie','succubus','imp']);
export function enemyAirContactCanReach(enemy,target){
 if(!sustainedFlight(target))return true;
 const projectedLift=Math.max(enemy.impFlightHeight||0,enemy.succubusFlightHeight||0,enemy.flightHeight||0,enemy.roostHeight||0);
 const airborne=flyers.has(enemy.kind)||enemy.kind==='dragon'&&feet(enemy)>2||enemy.kind!=='dragon'&&enemy.flying===true||projectedLift>0;
 const highReach=enemy.shoreRole==='spear'?49:tall.has(enemy.kind)?64:armed.has(enemy.kind)?44:30;
 // Flight-capable enemies can close ordinary hover altitude; the existing
 // horizontal hit test and wall geometry still own whether the swing lands.
 const reach=airborne?Math.max(highReach,58):highReach;
 const delta=feet(target)-feet(enemy)-projectedLift;
 return delta<=reach&&delta>=-52;
}
export function shoreStrikeCanReach(enemy,target){
 return sustainedFlight(target)?enemyAirContactCanReach(enemy,target):(target.jumpHeight||0)<22;
}
// A bounded, non-homing in-game arrow arc intercepts ordinary hover at its
// current height. Preserve the legacy launch velocity for on-foot targets.
export function enemyArrowFlightVz(target,distance,speed=270,base=45,gravity=180,z=20){
 if(!sustainedFlight(target))return base;
 const travel=Math.max(.14,distance/speed);
 const aim=feet(target)+10;
 return Math.max(base,Math.min(180,(aim-z)/travel+.5*gravity*travel));
}
export function hostileArrowCanHitFlight(arrow,target){
 if(!sustainedFlight(target))return true;
 const z=arrow.z||0,h=feet(target);
 return z>=h-5&&z<=h+32;
}
