// Seated lobby cat attention is independent of its locomotion heading.
// Native art turns in half-directions (22.5 degrees), with a hard 67.5 degree
// neck limit. A target behind the cat releases the gaze rather than spinning
// its planted torso. Nothing here affects interaction, routing or save state.
import {facingIndex} from './actor-projection.mjs';
export const FRODO_HEAD_TURN_LIMIT=1.5;
const stepRadians=Math.PI/4,acquireLimit=1.65,releaseLimit=1.85;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const valid=p=>p&&p.id!=null&&p.spawned!==false&&!p.disconnected&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const seated=s=>!s.moving&&['active','following','visit-wait'].includes(s.stage)&&!s.perchPose&&!s.friendPose&&!Number.isFinite(s.ballPaw);
export function clearFrodoGaze(s){
 s.gazeTarget=null;s.gazeYaw=0;s.gazeTurn=0;s.gazeLift=0;s.gazeLiftBlend=0;
}
export function frodoSeatedHead(s){
 return seated(s)?{turn:clamp(s.gazeTurn||0,-FRODO_HEAD_TURN_LIMIT,FRODO_HEAD_TURN_LIMIT),lift:s.gazeLift||0}:{turn:0,lift:0};
}
function targetFor(s,p,body,prior=false){
 if(!valid(p))return null;
 const dx=p.x-s.x,dy=p.y-s.y,dist=Math.hypot(dx,dy);
 if(dist<2||dist>(prior?132:120))return null;
 const relative=wrap(Math.atan2(-dx,dy)-body*stepRadians)/stepRadians;
 if(Math.abs(relative)>(prior?releaseLimit:acquireLimit))return null;
 return {p,dist,relative};
}
/** Update only gaze state. Prefer actual talker, then keep a valid current
 * target (multiplayer hysteresis); otherwise nearest eligible attention target.
 * If the talker is behind Frodo, don't steal focus with another player. */
export function tickFrodoGaze(s,dt,party=[],preferred=null){
 if(!seated(s)){clearFrodoGaze(s);return frodoSeatedHead(s);}
 if(!(dt>0)||!Number.isFinite(dt))return frodoSeatedHead(s);
 const body=facingIndex(s.faceX,s.faceY),previous=party.find(p=>p.id===s.gazeTarget);
 let target;
 if(preferred)target=targetFor(s,preferred,body,preferred.id===s.gazeTarget);
 else{
  const incumbent=targetFor(s,previous,body,true);
  const best=party.map(p=>targetFor(s,p,body,p.id===s.gazeTarget)).filter(Boolean)
   .sort((a,b)=>a.dist-b.dist||String(a.p.id).localeCompare(String(b.p.id)))[0];
  target=incumbent&&(!best||incumbent.dist<=best.dist+16)?incumbent:best;
 }
 s.gazeTarget=target?.p.id??null;
 const goal=target?clamp(target.relative,-FRODO_HEAD_TURN_LIMIT,FRODO_HEAD_TURN_LIMIT):0;
 const lift=target?clamp((68-target.dist)/44,0,1)*.5:0;
 // Smooth envelope, quantized raster states; deadband avoids flickering
 // between adjacent neck poses if a player pauses on an angular boundary.
 const gain=1-Math.exp(-Math.min(dt,.125)*10);
 s.gazeYaw=(s.gazeYaw||0)+(goal-(s.gazeYaw||0))*gain;
 s.gazeLiftBlend=(s.gazeLiftBlend||0)+(lift-(s.gazeLiftBlend||0))*gain;
 if(Math.abs(s.gazeYaw-goal)<.035)s.gazeYaw=goal;
 if(Math.abs(s.gazeLiftBlend-lift)<.035)s.gazeLiftBlend=lift;
 const quant=clamp(Math.round(s.gazeYaw*2)/2,-FRODO_HEAD_TURN_LIMIT,FRODO_HEAD_TURN_LIMIT);
 if(Math.abs(s.gazeYaw-(s.gazeTurn||0))>.31||Math.abs(goal-s.gazeYaw)<.035)s.gazeTurn=quant;
 const quantLift=Math.round(s.gazeLiftBlend*2)/2;
 if(Math.abs(s.gazeLiftBlend-(s.gazeLift||0))>.3||Math.abs(lift-s.gazeLiftBlend)<.035)s.gazeLift=quantLift;
 return frodoSeatedHead(s);
}
