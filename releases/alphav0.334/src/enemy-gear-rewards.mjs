import {ITEMS} from './items.mjs';

function ownsGear(player, type) {
 const contains=items=>(items||[]).some(item=>item&&(item.type===type&&item.qty>0||contains(item.contents)));
 return Object.values(player.equipment||{}).includes(type)||contains(player.inventory);
}

export function rollEnemySetGear(players, types, random=Math.random, chance=1) {
 const gear=[...new Set(types)].filter(type=>ITEMS[type]?.slot&&!ITEMS[type].npcOnly&&!ITEMS[type].devOnly);
 if(!gear.length)return [];
 const drops=[];
 for(const player of players){
  if(chance<1&&random()>=chance)continue;
  const missing=gear.filter(type=>!ownsGear(player,type));
  const owned=gear.filter(type=>!missing.includes(type));
  const chosen=missing.length&&owned.length?(random()<.7?missing:owned):gear;
  const fresh=chosen.filter(type=>!drops.includes(type));
  const pool=fresh.length?fresh:chosen;
  drops.push(pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]);
 }
 return drops;
}

export function enemyThreat(enemy, stats={}) {
 const hp=Number(enemy.maxHp||stats.hp)||20, damage=Number(enemy.damage||stats.damage)||0;
 const threat=Math.round(hp+Math.max(0,damage-8)*2);
 const boss=!!enemy.boss||['skeleton_boss','banshee_queen','grim_reaper','hunter','necromancer','dreadmane_lion','scorpion_boss'].includes(enemy.kind);
 return {threat,boss,rank:boss?'Boss':threat>=260?'Elite':threat>=105?'Veteran':'Common'};
}
