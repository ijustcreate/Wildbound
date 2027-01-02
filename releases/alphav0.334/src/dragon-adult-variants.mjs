// Stable native selectable adult variants, using the existing dragon actor kind.
// No event/spawn additions: the original regular red/blue/bone dragons are babies.
export const ADULT_DRAGON_VARIANTS=Object.freeze(Object.fromEntries(['red','blue','bone'].map(variant=>{
 const id='dragon_adult_'+variant;return [id,Object.freeze({id,variant,name:'Adult '+variant[0].toUpperCase()+variant.slice(1)+' Dragon'})];
})));
export const isAdultDragon=a=>a?.kind==='dragon'&&Object.hasOwn(ADULT_DRAGON_VARIANTS,a.dragonAdultId);
export const adultDragonScale=a=>isAdultDragon(a)?2:1;
export const adultDragonReach=a=>isAdultDragon(a)?1.8:1;
export function adultDragonStats(stats={}){return {...stats,hp:Math.round((stats.hp||260)*2),speed:Math.round((stats.speed||44)*.9),damage:Math.round((stats.damage||24)*1.5),flameRange:Math.round((stats.flameRange||190)*1.65),attackRange:Math.round((stats.attackRange||78)*1.8)};}
export function configureAdultDragon(a,stats,refresh=false){
 const spec=ADULT_DRAGON_VARIANTS[a.kind]||ADULT_DRAGON_VARIANTS[a.dragonAdultId];if(!spec)return false;
 const fresh=!isAdultDragon(a)||!Number.isFinite(a.maxHp);
 a.kind=a.sprite=a.skin='dragon';a.dragonAdultId=spec.id;a.dragonVariant=spec.variant;a.dragonAge='adult';a.name=spec.name;
 if(fresh){const s=adultDragonStats(stats);a.maxHp=s.hp;a.hp=s.hp;a.speed=s.speed;a.damage=s.damage;a.flameRange=s.flameRange;a.attackRange=s.attackRange;}
 return true;
}
