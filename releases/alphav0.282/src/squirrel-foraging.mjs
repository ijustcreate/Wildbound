// Small ambient natural squirrel episode. No item drop, inventory reward or
// extra pathfinding; the acorn is a cosmetic food prop attached to this actor.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=v=>{let h=2166136261;for(const c of String(v))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
const seedFor=a=>String(a.squirrelHomeKey??a.id??'squirrel');
const waitFor=(a,n,first=false)=>first?30+hash(seedFor(a)+':first')*42:48+hash(seedFor(a)+':wait:'+n)*48;
export function squirrelForageState(a){return a.squirrelForage??={phase:'idle',cooldown:waitFor(a,0,true),serial:0};}
function reset(a,interrupted=false){
 const s=a.squirrelForage;if(!s)return;
 const serial=(s.serial||0)+1;
 a.squirrelForage={phase:'idle',serial,cooldown:interrupted?14+hash(seedFor(a)+':interrupt:'+serial)*16:waitFor(a,serial)};
 if(a.animationAction?.startsWith('forage_')){a.animationAction=null;delete a.poseTime;a.moving=false;a.walking=false;}
}
export function cancelSquirrelForage(a){if(a.squirrelForage?.phase!=='idle'&&a.squirrelForage)reset(a,true);}
function phase(a,s,name,duration){if(name==='eat')s.fromCarry=s.phase==='carry';s.phase=name;s.elapsed=0;s.duration=duration;a.animationAction='forage_'+name;a.moving=name==='carry';a.walking=name==='carry';a.state=name==='carry'?'roam':'idle';a.attack=0;delete a.poseTime;}
function safeToForage(a){return a.hp>0&&!a.swimming&&!a.groundHeight&&!a.jumpHeight&&!a.jumpVelocity&&!a.attack&&!a.hit&&!a.flash&&!a.frozen&&!a.stun&&!a.rooted&&!a.startled&&['idle','roam','walk','wander',undefined,null].includes(a.state);}
function face(a,dx,dy){const dist=Math.hypot(dx,dy);if(dist>.01){a.faceX=dx/dist;a.faceY=dy/dist;}}
/** true owns this update; false lets native ground wildlife continue. The
 * host supplies woodland candidate and movement safety from its own geometry. */
export function tickSquirrelForage(g,a,dt,{threat=false,allowed=true,chooseTree=null,safePoint=()=>true,decrementTimers=()=>{}}={}){
 const s=squirrelForageState(a);dt=clamp(Number(dt)||0,0,.25);
 if(threat||!allowed||!safeToForage(a)){if(s.phase!=='idle')reset(a,true);return false;}
 if(s.phase==='idle'){
  s.cooldown=Math.max(0,(s.cooldown??waitFor(a,s.serial||0,true))-dt);
  if(s.cooldown>0)return false;
  const destination=chooseTree?.(a);
  if(!destination?.habitat||!safePoint(a.x,a.y)){s.cooldown=18+hash(seedFor(a)+':retry:'+s.serial)*17;return false;}
  s.carryTo=destination.point&&hash(seedFor(a)+':carry:'+s.serial)>.52?destination.point:null;
  // Face a tiny patch naturally; avoid a repetitive fixed direction.
  const angle=hash(seedFor(a)+':face:'+s.serial)*Math.PI*2;
  face(a,Math.cos(angle),Math.sin(angle));phase(a,s,'dig',.92+hash(seedFor(a)+':dig:'+s.serial)*.55);return true;
 }
 decrementTimers(a,dt);
 s.elapsed=(s.elapsed||0)+dt;a.attack=0;
 if(s.phase==='dig'){
  a.animationAction='forage_dig';a.moving=false;a.walking=false;a.state='idle';
  if(s.elapsed>=s.duration)phase(a,s,'pull',.46);
  return true;
 }
 if(s.phase==='pull'){
  a.animationAction='forage_pull';a.moving=false;a.state='idle';
  if(s.elapsed>=s.duration){if(s.carryTo&&safePoint(s.carryTo.x,s.carryTo.y))phase(a,s,'carry',3.4);else phase(a,s,'eat',1.8);}
  return true;
 }
 if(s.phase==='carry'){
  const point=s.carryTo,distance=point?Math.hypot(point.x-a.x,point.y-a.y):0;
  if(distance<4||s.elapsed>=s.duration||!point||!safePoint(point.x,point.y)){phase(a,s,'eat',1.75);return true;}
  const step=Math.min(distance,(a.speed||112)*.5*dt),dx=(point.x-a.x)/distance*step,dy=(point.y-a.y)/distance*step;
  if(!safePoint(a.x+dx,a.y+dy)){phase(a,s,'eat',1.75);return true;}
  const moved=g.moveActor?.(a,dx,dy)||0;face(a,dx,dy);
  a.animationAction='forage_carry';a.moving=moved>0;a.walking=true;a.state='roam';
  if(moved<step*.15){s.stuck=(s.stuck||0)+dt;if(s.stuck>.28)phase(a,s,'eat',1.75);}else s.stuck=0;
  return true;
 }
 if(s.phase==='eat'){
  a.animationAction='forage_eat';a.state='idle';a.moving=false;a.walking=false;
  if(s.elapsed>=s.duration){reset(a);return true;}
  return true;
 }
 reset(a,true);return false;
}
export function squirrelForageActive(a){const s=a?.squirrelForage;return !!(s&&['dig','pull','carry','eat'].includes(s.phase));}
export function squirrelForageCheckpoint(a){const s=a?.squirrelForage;return s?{phase:'idle',serial:s.serial||0,cooldown:s.phase==='idle'?Math.max(0,s.cooldown||0):waitFor(a,(s.serial||0)+1)}:null;}
