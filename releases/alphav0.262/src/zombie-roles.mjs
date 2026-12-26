// All roles remain zombies for bites, loot, factions, the rig editor and saves.
export const ZOMBIE_VARIANTS=Object.freeze(['shambler','one_arm','broken_jaw']);
export const BELLKEEPER_SIZE=64;
export const SLAM_RADIUS=88;
export function zombieRole(member,roll,graveyardLeader=false){
 if(roll<.1)return 'runner';
 if(graveyardLeader&&roll<.15)return 'gravebell';
 return ZOMBIE_VARIANTS[member%ZOMBIE_VARIANTS.length];
}
export function siegeRole(index,total){
 if(total>=25&&index===total-1)return 'gravebell';
 return index%10===4?'runner':ZOMBIE_VARIANTS[index%3];
}
// Apply once at creation, after creature overrides and before restoring saved HP.
export function equipBellkeeper(e){
 if(e.zombieVariant!=='gravebell')return;
 e.name='The Bellkeeper';
 e.hp=e.maxHp=Math.round(e.maxHp*5);
}
