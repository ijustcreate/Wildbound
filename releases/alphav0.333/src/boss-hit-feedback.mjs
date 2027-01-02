// A genuine health loss only: misses, blocks, invulnerability and remote
// party members never emit a heavy impact. Existing accessibility settings
// control camera motion and hitstop; use the original game's impact particles.
import {showCombatImpact} from './combat-impact.mjs';
export function bossContact(g,e,p,power){
 const hp=p.hp;const result=g.hurt(p,power,e);
 if(p.hp<hp)showCombatImpact(g,e,p,{kind:'heavy'});
 return result;
}
