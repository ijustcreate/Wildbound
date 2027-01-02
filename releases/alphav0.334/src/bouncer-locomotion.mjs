import {startJump} from './jumping.mjs';
import {actorRadius} from './navigation.mjs';
// Real short ballistic launches, triggered by actual ground distance rather
// than wall clock or rendering. Fixed thresholds vary by actor and hop count.
export function startBouncerHop(a,attack=false){
 if(a.kind!=='jumping_spider'||a.swimming||a.rooted>0||a.frozen>0||a.stun>0||a.jumpHeight>0||a.groundHeight>0)return false;
 const impulse=a.jumpImpulse,gravity=a.jumpGravity,held=a.jumpHeld;
 a.jumpImpulse=attack?100:69;a.jumpGravity=attack?430:490;a.jumpHeld=false;
 const ok=startJump(a);
 // Gravity is only overridden while this particular hop is airborne.
 if(ok){a.bouncerPreviousGravity=gravity??null;a.bouncerHopActive=true;a.bouncerHopDistance=0;a.bouncerHopCount=(a.bouncerHopCount||0)+1;}
 else if(gravity==null)delete a.jumpGravity;else a.jumpGravity=gravity;
 if(impulse==null)delete a.jumpImpulse;else a.jumpImpulse=impulse;a.jumpHeld=held;
 return ok;
}
export function trackBouncerTravel(a,moved){
 if(a.kind!=='jumping_spider')return;
 if(a.bouncerHopActive&&!(a.jumpHeight>0)){if(a.bouncerPreviousGravity==null)delete a.jumpGravity;else a.jumpGravity=a.bouncerPreviousGravity;delete a.bouncerPreviousGravity;a.bouncerHopActive=false;}
 if(a.jumpHeight>0||a.controlledAttack||['windup','charge','attack','recover','snared','pounce','pounce-windup'].includes(a.state)||a.frozen>0||a.rooted>0||a.stun>0)return;
 a.bouncerHopDistance=(a.bouncerHopDistance||0)+moved;
 const threshold=12+((Math.abs(Number(a.id)||0)*7+(a.bouncerHopCount||0)*11)%9);
 if(a.bouncerHopDistance>=threshold)startBouncerHop(a);
}
export const bouncerContactRadius=(a,b,width)=>Math.max(width,actorRadius(a)+actorRadius(b)+3);
