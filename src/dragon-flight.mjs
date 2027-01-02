import {supportHeight} from './jumping.mjs';
import {actorRadius,collisionOffset} from './navigation.mjs';
export const DRAGON_HOVER_HEIGHT=54,DRAGON_LIFT_SPEED=88,DRAGON_DESCENT_SPEED=62;
export const dragonAirborne=e=>e?.kind==='dragon'&&(e.jumpHeight||0)>2;
const clamp=x=>Math.max(0,Math.min(1,x));
export function dragonFlightState(e){return e.dragonFlight??={phase:(e.jumpHeight||0)>2?'flight':'grounded',age:0,aiAirTime:0,landTime:0};}
function setPhase(f,phase){if(f.phase!==phase){f.phase=phase;f.age=0;}}
export function dragonCanLand(g,e,x=e.x,y=e.y){
 const probe=x===e.x&&y===e.y?e:{...e,x,y};const offset=collisionOffset(g,e),support=supportHeight(g,probe,offset);
 return !g.blocked(x,y,actorRadius(e),false,false,false,offset,support,false,e);
}
// Exactly the native altitude convention used by wing flight/mount support:
// ground x/y stay authoritative, no always-flying wall bypass. A blocked
// landing (water, wall, closed roof) cannot force a dragon into geometry.
export function tickDragonFlight(g,e,wantsFlight,dt){
 if(e?.kind!=='dragon')return false;
 const f=dragonFlightState(e);if(!(dt>0)||g.paused)return dragonAirborne(e);
 dt=Math.min(.08,dt);f.age=(f.age||0)+dt;e.flying=false;
 if(e.hp<=0){e.jumpHeight=e.jumpVelocity=e.groundHeight=0;setPhase(f,'grounded');return false;}
 if(e.room||e.trainRide||e.state==='snared'||e.stun>0||e.frozen>0||e.rooted>0||e.sleeping>0)wantsFlight=false;
 const offset=collisionOffset(g,e),support=supportHeight(g,e,offset),previous=Math.max(0,e.jumpHeight||0);
 if(wantsFlight){
  if(!previous){e.jumpHeight=Math.max(.01,e.groundHeight||0);e.groundHeight=0;e.jumpAge=0;setPhase(f,'takeoff');}
  const height=Math.max(e.jumpHeight||0,previous),target=support+DRAGON_HOVER_HEIGHT;
  e.jumpHeight=height+Math.max(-DRAGON_LIFT_SPEED*dt,Math.min(DRAGON_LIFT_SPEED*dt,target-height));e.jumpVelocity=(e.jumpHeight-previous)/dt;e.jumpAge=(e.jumpAge||0)+dt;e.groundHeight=0;e.landTime=0;e.swimming=false;e.diveDepth=0;
  if(e.jumpHeight>=target-.01)setPhase(f,'flight');else setPhase(f,'takeoff');
  return true;
 }
 if(previous>0){
  setPhase(f,'descend');const safe=dragonCanLand(g,e),minimum=safe?support:Math.max(support+18,18);
  e.jumpHeight=Math.max(minimum,previous-DRAGON_DESCENT_SPEED*dt);e.jumpVelocity=(e.jumpHeight-previous)/dt;e.jumpAge=(e.jumpAge||0)+dt;
  if(safe&&e.jumpHeight<=support+.01){e.jumpHeight=0;e.groundHeight=support;e.jumpVelocity=0;e.landTime=f.landTime=.26;setPhase(f,'land');return false;}
  e.swimming=false;e.diveDepth=0;return true;
 }
 if(f.phase==='land'){f.landTime=Math.max(0,(f.landTime||0)-dt);e.landTime=f.landTime;if(!f.landTime)setPhase(f,'grounded');}else setPhase(f,'grounded');
 return false;
}
export function tickDragonPilotFlight(g,e,input={},dt){const a=e.dragonAttack,want=a?.move==='aerialBreath'&&a.phase==='windup'?true:a?.move==='aerialBreath'&&a.phase==='active'?false:!!input.jump;return tickDragonFlight(g,e,want,dt);}
export function dragonFlightBlend(e){return clamp((e.jumpHeight||0)/DRAGON_HOVER_HEIGHT);}
