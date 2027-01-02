import {adultDragonReach} from './dragon-adult-variants.mjs';
// Shared native geometry/state timings for ordinary red, blue and bone dragons.
export const DRAGON_ATTACKS=Object.freeze({
 swipe:Object.freeze({windup:.34,active:.27,contact:.105,recover:.58,range:78,arc:.16,damage:.88}),
 bite:Object.freeze({windup:.43,active:.30,contact:.12,recover:.65,range:71,arc:.55,damage:1.08}),
 tail:Object.freeze({windup:.46,active:.32,contact:.12,recover:.75,range:86,arc:-.44,damage:1}),
 beam:Object.freeze({windup:.76,active:.67,recover:.88,range:190,width:15,damage:1}),
 sweep:Object.freeze({windup:.82,active:.83,recover:.92,range:190,width:15,sweep:.60,damage:1}),
 aerialBreath:Object.freeze({windup:.62,active:.76,recover:.88,range:190,width:15,sweep:.38,damage:1})
});
export const dragonBreathMove=move=>['beam','sweep','aerialBreath'].includes(move);
export function dragonAttackTell(e){const a=e.dragonAttack,p=DRAGON_ATTACKS[a?.move];if(!p||a.phase!=='windup')return null;const base={x:e.x,y:e.y,angle:a.angle,range:a.range||p.range};if(dragonBreathMove(a.move))return p.sweep?{...base,shape:'cone',arc:p.sweep+.13}:{...base,shape:'lane',width:p.width*2*adultDragonReach(e),start:0};return {...base,shape:'cone',angle:a.angle+(a.move==='tail'?Math.PI:0),arc:Math.acos(p.arc)};}
