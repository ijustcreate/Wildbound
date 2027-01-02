import {supportHeight} from './jumping.mjs';
import {actorRadius,collisionOffset} from './navigation.mjs';
import {spacingRadius} from './enemy-separation.mjs';
export const scoutRushContactRadius=(a,b,width)=>Math.max(width,spacingRadius(a)+spacingRadius(b)+3.2);
export const CLASSIC_SCOUT_HOVER_HEIGHT=28;
export const isClassicScout=a=>a?.kind==='olthoi_classic_scout';
// Pilot-only flight: actual elevation integrates gently while x/y remains
// the native collision anchor. Never use the wall-bypassing flying flag.
export function tickClassicScoutPilotFlight(g,a,input={},dt){
 if(!isClassicScout(a))return false;
 if(g.paused||!(dt>0))return (a.jumpHeight||0)>0;
 dt=Math.min(.08,dt);
 if(a.hp<=0){a.jumpHeight=a.groundHeight=a.jumpVelocity=0;a.wingHover=false;return false;}
 const offset=collisionOffset(g,a),support=supportHeight(g,a,offset),old=Math.max(0,a.jumpHeight||0);
 const allowed=!a.room&&!a.trainRide&&!a.stun&&!a.frozen&&!a.rooted&&!a.sleeping&&a.state!=='snared';
 const rush=a.controlledAttack?.nativeUnit==='olthoiScout'&&a.controlledAttack.phase==='active';
 const wants=allowed&&!!input.jump&&!rush;
 if(wants){const start=Math.max(.01,old||a.groundHeight||0),target=support+CLASSIC_SCOUT_HOVER_HEIGHT;a.jumpHeight=start+Math.max(-84*dt,Math.min(84*dt,target-start));a.jumpVelocity=(a.jumpHeight-old)/dt;a.groundHeight=0;a.jumpAge=(a.jumpAge||0)+dt;a.wingHover=true;a.landTime=0;a.swimming=false;a.diveDepth=0;return true;}
 if(old>0){const safe=!g.blocked(a.x,a.y,actorRadius(a),false,false,false,offset,support,false,a),minimum=safe?support:Math.max(12,support+12);a.jumpHeight=Math.max(minimum,old-104*dt);a.jumpVelocity=(a.jumpHeight-old)/dt;a.wingHover=true;a.jumpAge=(a.jumpAge||0)+dt;
  if(safe&&a.jumpHeight<=support+.01){a.jumpHeight=0;a.groundHeight=support;a.jumpVelocity=0;a.wingHover=false;a.landTime=.18;return false;}
  return true;}
 a.wingHover=false;a.landTime=Math.max(0,(a.landTime||0)-dt);return false;
}
