import {forestBossProfile} from './forest-boss-profile.mjs';
// Authoritative timings and world-space geometry, shared by simulation and art.
export const GIANT_BITE=Object.freeze({windup:.72,active:.25,contact:.10,recover:1.05,range:68,arc:.15});
export const STALKER_STRIKE=Object.freeze({clawReach:38,clawArc:-.05,lungeReach:34,lungeArc:.25,lungeSpeed:150,lungeDuration:.48,lungeMoveFraction:.85});
export const HIVE_STRIKES=Object.freeze({drone:Object.freeze({claw:Object.freeze([.55,.22,.78,34,1,.55]),tail:Object.freeze([.76,.26,.92,47,1.12,.36]),leap:Object.freeze([.76,.48,1.04,34,1,.55])}),queen:Object.freeze({claw:Object.freeze([.83,.28,1.08,48,1,.52]),tail:Object.freeze([1.05,.32,1.22,68,1.18,.18]),leap:Object.freeze([1.05,.52,1.28,48,1,.52])})});
export const hiveLeapProfile=e=>e.kind==='xeno_queen'?{start:68,travel:38}:{start:47,travel:30};
export const hiveStrikeProfile=e=>e.kind==='xeno_queen'?HIVE_STRIKES.queen:HIVE_STRIKES.drone;
export const combatConeContains=(e,p,range,arc,dx,dy)=>{const x=p.x-e.x,y=p.y-e.y,d=Math.hypot(x,y);return d<=range&&(x*dx+y*dy)/Math.max(1,d)>=arc;};
export const cancelGiantBite=e=>{delete e.giantBite;e.state='recover';e.timer=(forestBossProfile(e)||GIANT_BITE).recover;e.attack=0;e.moving=false;};
// Progress is simulation-owned, not wall-clock or animation cache time.
export function giantBiteStart(e,target,move='bite'){
 const p=forestBossProfile(e)||GIANT_BITE,leap=move==='leap'&&!!forestBossProfile(e),distance=Math.hypot(target.x-e.x,target.y-e.y)||1;
 const dx=leap?(target.x-e.x)/distance:e.faceX,dy=leap?(target.y-e.y)/distance:e.faceY;
 e.giantBite={phase:'windup',move:leap?'leap':'bite',remaining:leap?p.leapWindup:p.windup,dx,dy,targetId:target.id,hit:false,travel:leap?Math.max(0,Math.min(distance-36,p.leapSpeed*p.leapDuration)):0};e.state='windup';e.moving=false;
 if(leap)e.forestBossLeapCooldown=p.leapCooldown;return true;
}
export function giantBiteTick(g,e,dt,targets,lineClear,contact){
 const a=e.giantBite;if(!a)return false;
 const profile=forestBossProfile(e),p=profile||GIANT_BITE;
 e.moving=false;e.faceX=a.dx;e.faceY=a.dy;
 if(e.hp<=0||!targets.some(p=>p.id===a.targetId)||e.frozen>0||e.stun>0||e.sleeping>0||e.rooted>0){cancelGiantBite(e);return true;}
 const victim=targets.find(p=>p.id===a.targetId),hit=range=>{
  if(a.hit)return;a.hit=true;
  if(victim&&(!profile||(victim.jumpHeight||0)<=16)&&combatConeContains(e,victim,range,p.arc,a.dx,a.dy)&&lineClear(g,e,victim)){
   const damage=profile?Math.round(e.damage*p.damage):e.damage;
   if(g.players.includes(victim))contact(g,e,victim,damage);else{victim.hp-=damage;victim.flash=.2;}
  }
 };
 a.remaining-=dt;
 if(a.phase==='windup'){
  e.state='windup';
  if(a.remaining<=0){if(a.move==='leap'&&profile){a.phase='leap';a.remaining=p.leapDuration;e.state='jump';}else{a.phase='active';a.remaining=p.active;e.state='attack';e.attack=p.active;}g.onSound?.('swing',e);}
  return true;
 }
 if(a.phase==='leap'&&profile){
  e.state='jump';let remaining=Math.min(a.travel||0,p.leapSpeed*dt);
  // The animated leap never crosses a wall, water bank or sanctuary: the
  // actual ground-space actor takes bounded native collision steps.
  while(remaining>0){const step=Math.min(6,remaining),moved=g.moveActor(e,a.dx*step,a.dy*step);remaining-=step;a.travel-=step;if(moved<step*.55){a.travel=0;break;}}
  if(a.remaining<=0){a.phase='land';a.remaining=p.land;e.state='land';hit(p.leapReach);g.onSound?.('land',e);}
  return true;
 }
 if(a.phase==='land'){e.state='land';if(a.remaining<=0){cancelGiantBite(e);e.cooldown=p.recover;}return true;}
 e.state='attack';e.attack=Math.max(0,a.remaining);
 if(!a.hit&&a.remaining<=p.active-p.contact)hit(p.range);
 if(a.remaining<=0){cancelGiantBite(e);e.cooldown=p.recover;}
 return true;
}
