// Gold is wallet currency, not a backpack item. Only plausible carriers roll it.
const CARRIERS=new Set(['archer','skeleton_armored_archer','hunter','necromancer','oathless_captain','shore_goblin','bullywug','murloc','bandit','pirate','goblin','knight','dark_wizard','frost_skeleton_mage']);
export function enemyGoldEligible(e){
 return !!e&&!e.pet&&!e.controlledBy&&!e.practiceTarget&&!e.unattackable&&
  (!e.faction||e.faction==='enemy')&&(e.pirateHostile===true||CARRIERS.has(e.kind)||/^skeleton(?:_|$)/.test(e.kind)||/^pirate(?:_|$)/.test(e.kind));
}
export function rollEnemyGold(e,random,boss=false){
 if(!enemyGoldEligible(e)||random()>=.10)return 0;
 return (boss?9:3)+Math.floor(Math.min(.999999,Math.max(0,random()))*(boss?8:3));
}
export function validGoldQty(q){return Number.isSafeInteger(q)&&q>0;}
export function goldPileTier(q){return q<=3?0:q<=8?1:2;}
export function creditGroundGold(p,q){
 if(!validGoldQty(q))return false;
 const balance=Number.isSafeInteger(p.coins)&&p.coins>=0?p.coins:0;
 if(!Number.isSafeInteger(balance+q))return false;
 p.coins=balance+q;return true;
}
