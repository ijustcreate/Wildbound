// Authoritative timings and world-space geometry, shared by simulation and art.
export const GIANT_BITE=Object.freeze({windup:.72,active:.25,contact:.10,recover:1.05,range:68,arc:.15});
export const STALKER_STRIKE=Object.freeze({clawReach:38,clawArc:-.05,lungeReach:34,lungeArc:.25,lungeSpeed:150,lungeDuration:.48,lungeMoveFraction:.85});
export const HIVE_STRIKES=Object.freeze({drone:Object.freeze({claw:Object.freeze([.55,.22,.78,34,1,.55]),tail:Object.freeze([.76,.26,.92,47,1.12,.36])}),queen:Object.freeze({claw:Object.freeze([.83,.28,1.08,48,1,.52]),tail:Object.freeze([1.05,.32,1.22,68,1.18,.18])})});
export const hiveStrikeProfile=e=>e.kind==='xeno_queen'?HIVE_STRIKES.queen:HIVE_STRIKES.drone;
export const combatConeContains=(e,p,range,arc,dx,dy)=>{const x=p.x-e.x,y=p.y-e.y,d=Math.hypot(x,y);return d<=range&&(x*dx+y*dy)/Math.max(1,d)>=arc;};
export const cancelGiantBite=e=>{delete e.giantBite;e.state='recover';e.timer=GIANT_BITE.recover;e.attack=0;e.moving=false;};
// Progress is simulation-owned, not wall-clock or animation cache time.
export function giantBiteStart(e,target){e.giantBite={phase:'windup',remaining:GIANT_BITE.windup,dx:e.faceX,dy:e.faceY,targetId:target.id,hit:false};e.state='windup';e.moving=false;}
export function giantBiteTick(g,e,dt,targets,lineClear,contact){
 const a=e.giantBite;if(!a)return false;
 e.moving=false;e.faceX=a.dx;e.faceY=a.dy;
 if(e.hp<=0||!targets.some(p=>p.id===a.targetId)||e.frozen>0||e.stun>0||e.sleeping>0||e.rooted>0){cancelGiantBite(e);return true;}
 a.remaining-=dt;
 if(a.phase==='windup'){
  e.state='windup';
  if(a.remaining<=0){a.phase='active';a.remaining=GIANT_BITE.active;e.state='attack';e.attack=GIANT_BITE.active;g.onSound?.('swing',e);}
  return true;
 }
 if(!a.hit&&a.remaining<=GIANT_BITE.active-GIANT_BITE.contact){
  a.hit=true;
  const p=targets.find(p=>p.id===a.targetId);
  if(p&&combatConeContains(e,p,GIANT_BITE.range,GIANT_BITE.arc,a.dx,a.dy)&&lineClear(g,e,p)){
   if(g.players.includes(p))contact(g,e,p,e.damage);else{p.hp-=e.damage;p.flash=.2;}
  }
 }
 if(a.remaining<=0){cancelGiantBite(e);e.cooldown=GIANT_BITE.recover;}
 return true;
}
