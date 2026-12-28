import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {TWILIGHT_PYRAMID_CHAMBER as center,TWILIGHT_PYRAMID_ROOM} from './twilight-pyramid-layout.mjs';

// Turns per simulation second; positive is clockwise on the isometric floor.
export const PRISM_DEFAULT_SPEED=.19,PRISM_MAX_SPEED=.46;
const tau=Math.PI*2,inner=16,outer=40;
const rooms=new WeakMap(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=v=>(v%1+1)%1;
const inChamber=(g,p)=>g.trainTest&&p?.hp>0&&!p.room&&!p.nothingDesktop&&expeditionReality(g,p)&&expeditionRoom(g,p)===TWILIGHT_PYRAMID_ROOM;
const canPush=p=>!p.ui&&!p.wingHover&&!p.broomMount&&!p.trainRide&&!p.controlledFollowerId&&!(p.jumpHeight>44);
const preference=p=>p.field?.voidPrismSpin;
const speedOf=p=>Number.isFinite(preference(p)?.speed)?clamp(preference(p).speed,-PRISM_MAX_SPEED,PRISM_MAX_SPEED):PRISM_DEFAULT_SPEED;
const phaseAt=(s,time)=>wrap(s.phase+s.speed*Math.max(0,time-s.at));
function savePreference(p,s,time){
 (p.field??={}).voidPrismSpin={speed:s.speed,phase:phaseAt(s,time),at:time};
}
function fresh(p,time){
 const pref=preference(p),speed=speedOf(p);
 return {speed,phase:pref&&Number.isFinite(pref.phase)?wrap(pref.phase+speed*Math.max(0,time-(Number.isFinite(pref.at)?pref.at:time))):wrap(time*speed),at:time,occupants:new Set(),touched:!!pref,wispSpeed:speed,wispTwist:wrap(time*speed*.22)};
}
export function captureVoidPrismContacts(g){
 return (g.players||[]).filter(p=>inChamber(g,p)).map(p=>({p,x:p.x,y:p.y,canPush:canPush(p)}));
}
export function prismContactVelocity(before,after,dt){
 if(!before?.canPush||!canPush(after)||!(dt>0))return null;
 const ax=before.x-center.x,ay=before.y-center.y,bx=after.x-center.x,by=after.y-center.y;
 const a=Math.hypot(ax,ay),b=Math.hypot(bx,by),d=Math.hypot(bx-ax,by-ay);
 // The avatar's feet must be around the hanging crystal's body. Pure radial
 // passes, direct center crossings, teleports, and stationary bodies impart
 // no torque; the actual movement segment is used rather than raw input.
 if(a<inner||a>outer||b<inner||b>outer||d<.035||d>Math.max(4,dt*320))return null;
 const angular=Math.atan2(ax*by-ay*bx,ax*bx+ay*by)/(tau*dt);
 if(Math.abs(angular)<.035)return null;
 const edge=(a+b)*.5,weight=clamp(1-Math.abs(edge-27)/16,.2,1);
 return {speed:clamp(angular,-PRISM_MAX_SPEED,PRISM_MAX_SPEED),weight};
}
export function tickVoidPrismSpin(g,before,dt){
 if(!g.trainTest)return;
 const t=g.time||0,live=(g.players||[]).filter(p=>inChamber(g,p)),old=rooms.get(g.trainTest);
 if(!live.length){
  if(old?.occupants.size){
   if(old.touched)for(const p of old.occupants)savePreference(p,old,t);
   old.occupants.clear();
  }
  return;
 }
 // One shared physical crystal for split/coop. An existing occupant keeps
 // authority over the current spin; joining does not reset it. After the room
 // empties, the returning character's persisted speed/direction is restored.
 const s=old&&live.some(p=>old.occupants.has(p))?old:fresh(live[0],t);
 if(old?.touched)for(const p of old.occupants)if(!live.includes(p))savePreference(p,old,t);
 const elapsed=clamp(t-s.at,0,.05),phase=phaseAt(s,t);
 s.occupants=new Set(live);s.phase=phase;s.at=t;
 const forces=[];
 for(const sample of before||[]){
  if(!live.includes(sample.p))continue;
  const force=prismContactVelocity(sample,sample.p,dt);
  if(force)forces.push(force);
 }
 if(forces.length){
  const weight=forces.reduce((n,f)=>n+f.weight,0),target=forces.reduce((n,f)=>n+f.weight*f.speed,0)/weight;
  // Average competing contact efforts rather than summing player velocities.
  // Exponential approach is dt-independent and never damps the free spin.
  s.speed=clamp(s.speed+(target-s.speed)*(1-Math.exp(-dt*6.7*clamp(weight/forces.length,.2,1))),-PRISM_MAX_SPEED,PRISM_MAX_SPEED);
  s.touched=true;
  for(const p of live)savePreference(p,s,t);
 }
 // A joining explorer sees the already-moving shared prism and remembers the
 // last speed seen even when leaving without touching it personally.
 if(s.touched)for(const p of live)if(!preference(p)||preference(p).speed!==s.speed)savePreference(p,s,t);
 // The orbit planes carry their own inertia: accelerate more slowly than
 // the solid prism, drift freely, and never snap to a reversal.
 s.wispSpeed+=(s.speed-s.wispSpeed)*(1-Math.exp(-elapsed*2.9));
 s.wispTwist=wrap(s.wispTwist+s.wispSpeed*elapsed*.22);
 rooms.set(g.trainTest,s);
}
export function voidPrismMotion(g,party=g.players||[]){
 const t=g.time||0,previous=rooms.get(g.trainTest);
 const s=previous&&party.some(p=>previous.occupants.has(p))?previous:fresh(party.find(p=>inChamber(g,p))||{},t);
 return {turns:phaseAt(s,t),speed:s.speed,wispSpeed:s.wispSpeed,wispTwist:s.wispTwist,lag:s.speed-s.wispSpeed};
}
export const voidPrismTurns=(g,party)=>voidPrismMotion(g,party).turns;
