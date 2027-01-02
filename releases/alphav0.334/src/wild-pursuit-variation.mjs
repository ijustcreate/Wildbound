/** Stable, inexpensive variations for native Wilds pursuit only.
 * No actor lists, navigation calls, random state, or new serialized state. */
function hash(value){let h=2166136261;for(const c of String(value??'')){h=Math.imul(h^c.charCodeAt(0),16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;return h>>>0;}
const PACED=new Set(['ghost','spider','tarantula','baby_spider','skeleton','skeleton_unarmed','archer','bat']);
export function wildPursuitPace(actor,edited=false){
 if(edited||!PACED.has(actor.kind)||!actor.wildSpawnKey||actor.faction!=='enemy'||actor.speed<=0||actor.combatRole||actor.boss||actor.cryptBoss||actor.ownerKey!=null||actor.allyOwner!=null)return 1;
 return .92+(hash(actor.wildSpawnKey+'|'+actor.kind)%1601)/10000;
}
// Only distant moving targets invite a short cut-off. Half keep direct pursuit,
// one quarter leads, one quarter angles sideways; near combat always aims live.
export function spiderInterceptGoal(actor,target,distance,leash=null){
 if(distance<=110||!target.moving||actor.attack>0||actor.ownerKey!=null||actor.allyOwner!=null||actor.controlledBy||actor.pet||actor.hunterPet||['ally','neutral'].includes(actor.faction))return target;
 const role=hash(actor.wildSpawnKey??actor.id)%4;if(role<2)return target;
 const dx=Number(target.faceX)||0,dy=Number(target.faceY)||0,len=Math.hypot(dx,dy);if(len<.1)return target;
 const taper=Math.min(1,(distance-110)/70),lead=(role===2?45:24)*taper,side=(role===3?(hash((actor.wildSpawnKey??actor.id)+'|side')%2?1:-1)*33:0)*taper;
 const goal={x:target.x+(dx*lead-dy*side)/len,y:target.y+(dy*lead+dx*side)/len};
 if(leash&&Math.hypot(goal.x-leash.x,goal.y-leash.y)>leash.r)return target;
 return goal;
}