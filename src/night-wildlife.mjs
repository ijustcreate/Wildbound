// Wilds wildlife gets a transient nocturnal edge, never stored in creature stats.
const animals=new Set('wolf murk_wolf night_stalker forest_fox fox arctic_fox boar snake anaconda spider baby_spider jumping_spider tarantula beetle beetle_amber beetle_amethyst bat tiger lion white_lion snow_leopard panther dreadmane_lion crocodile alligator monkey gorilla gorilla_modern rhino elephant scorpion scorpion_boss crab reed_shark_mako reed_shark_leopard reed_shark_white reed_shark_streamer redwood_bear wasp tsetse bee'.split(' '));
export const WILD_NIGHT_AGGRO=1.1;
export const WILD_NIGHT_DAMAGE=1.15;
// Match the existing 480-second cycle. Only the fully dark phase qualifies.
export function wildNight(g){
 const d=g?.trainTest?.design;
 const time=((g?.sky?.elapsed||0)%480+480)%480;
 return !!(d?.wildLands&&!d.activeRoom&&time>=300&&time<450);
}
export function nightWildAnimal(g,e){
 return wildNight(g)&&!!(e&&e.hp>0&&e.faction==='enemy'&&animals.has(e.kind)&&!e.practiceTarget&&!e.pet&&!e.hunterPet&&!e.ownerKey&&!e.allyOwner&&!e.controlledBy&&!e.owner&&!e.friendly);
}
export const nightWildAggro=(g,e)=>nightWildAnimal(g,e)?WILD_NIGHT_AGGRO:1;
export const nightWildDamage=(g,e)=>nightWildAnimal(g,e)?WILD_NIGHT_DAMAGE:1;
// Each rig calls this from its actual eye layer after projection/visibility.
export function paintWildEye(c,actor,x,y,normal='#f6d480',size=1){
 x=Math.round(x);y=Math.round(y);
 if(!actor.nightWildEyes){c.fillStyle=normal;c.fillRect(x,y,size,1);return;}
 c.fillStyle='#9a2038';c.fillRect(x-1,y-1,size+2,3);
 c.fillStyle='#ff263e';c.fillRect(x,y-1,size,3);c.fillRect(x-1,y,size+2,1);
 c.fillStyle='#ff9b89';c.fillRect(x,y,size,1);
}
