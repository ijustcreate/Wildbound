import {damageDebug,traceCircle,traceCone} from './damage-range-debug.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
import {ZOMBIE_VARIANTS,zombieRole,SLAM_RADIUS} from './zombie-roles.mjs';
export {ZOMBIE_VARIANTS};
export const ZOMBIE_EVENT=Object.freeze({name:'Footsteps without a heartbeat',kind:'zombie',count:3,hp:80,speed:32,damage:14,weight:6,verse:'Three ragged shadows drag their feet.\nThey follow footsteps, not a beat.',tip:'Footsteps draw zombies from every direction. Walkers turn slowly. Runners spin and charge. Dodge sideways when the claws rise.'});
import {siegeWaypoint} from './horde-navigation.mjs';
import {openRaidDoor,raidDoorWaypoint} from './zombie-house-raid.mjs';
import {underLoad} from './simulation-cadence.mjs';
const decisions=new WeakMap(),strides=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const distRaidTarget=(e,p)=>!e.raidBoard||distance(e.raidBoard,p)<185||distance(e,p)<100;
export function initializeZombie(e,member=0,roll=1){e.zombieVariant??=zombieRole(member,roll);e.equipment??={};}
export function zombieCanSee(g,e,p,stats={}){
 if(!g.players.includes(p)||p.hp<=0||p.room)return false;
 const dx=p.x-e.x,dy=p.y-e.y,d2=dx*dx+dy*dy;
 const memory=e.zombieLastSeen,tracking=memory?.remaining>0&&memory.observed&&memory.id===p.id;
 const moving=p.moving||p.walking||tracking,runner=e.zombieVariant==='runner';
 const range=moving?stats.detection||360:Math.min(runner?240:180,stats.detection||360);
 if(d2>range*range)return false;
 // Outside the forward cone, nearby bodies and footsteps still draw attention.
 const fx=e.faceX??0,fy=e.faceY??1,dot=dx*fx+dy*fy;
 if(dot<=0||4*dot*dot<d2*(fx*fx+fy*fy)){
  const peripheral=moving?(runner?range:220):(runner?160:100);
  if(d2>peripheral*peripheral)return false;
 }
 if(e.houseSiege&&d2>92*92){
  // Probe several of the very same ray samples out of order. A wall near
  // the middle of a long line can reject the ray before a full traversal.
  const n=Math.ceil(Math.sqrt(d2)/4);
  for(const f of [.5,.25,.75,.125,.375,.625,.875]){
   const i=Math.round(n*f);
   if(g.projectileBlocked(e.x+(p.x-e.x)*i/n,e.y+(p.y-e.y)*i/n,2,false,e))return false;
  }
 }
 return clearShot(g,e,p);
}
function cancel(e){e.zombieWindup=0;e.zombieAim=null;e.zombieTarget=null;}
const clawCos=e=>e.zombieVariant==='runner'?.8:.55;
function ringBell(g,e,targets){
 if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,SLAM_RADIUS,'Bellkeeper slam • center/height test',e);
 for(const q of targets){
  if(!g.players.includes(q)||q.hp<=0||q.room||(q.jumpHeight||0)>=22||
     Math.abs((q.groundHeight||q.trainGround||0)-(e.groundHeight||e.trainGround||0))>=16)continue;
  if(distance(e,q)<=SLAM_RADIUS&&clearShot(g,e,q))g.hurt(q,Math.round(e.damage*1.6),e);
 }
}
export function tickZombie(g,e,targets,dt,stats={},behaviors={}){
 // Existing stock crawler checkpoints used exactly40; update only that legacy native default, not customized speeds or ordinary zombies.
 if(e.kind==='crawling_zombie'&&e.speed===40&&stats.speed===46)e.speed=46;
 if(e.hp<=0||e.faction==='ally'){cancel(e);return;}if(e.frozen>0){e.moving=false;return;}
 if(e.state==='snared'){cancel(e);e.timer-=dt;if(e.timer<=0)e.hp=0;return;}
 if(e.flash>0){cancel(e);e.cooldown=Math.max(e.cooldown,.5);return;}
 const boss=e.zombieVariant==='gravebell',runner=e.zombieVariant==='runner';
 const enraged=boss&&e.hp<=e.maxHp/2;
 const now=g.time||0,prior=decisions.get(e);
 const crowd=e.houseSiege||g.enemies?.length>=24;
 const nearest=crowd?targets.reduce((v,p)=>Math.min(v,distance(e,p)),Infinity):0;
 const period=nearest<Math.max(90,(stats.attackRange||54)+32)||e.zombieWindup>0?0:
  nearest>300?(underLoad(g)?.25:.2):(underLoad(g)?.1:1/15);
 // Between visibility samples pursue only the last observed point. Never
 // reuse an admission decision for a claw strike or a windup cancellation.
 const scan=!period||!prior||now>=prior.until||now<prior.at;
 if(period&&scan)decisions.set(e,{at:now,until:now+period*(prior?1:(1+e.id%13)/13)});
 let seen=null,best=Infinity,bestScore=Infinity;
 const visible=e.zombieWindup>0&&!boss?[]:null;
 if(scan)for(const q of targets)if((!e.houseRaid||distRaidTarget(e,q))&&zombieCanSee(g,e,q,stats)){
  visible?.push(q);
  const d2=(q.x-e.x)**2+(q.y-e.y)**2;
  // Finish turning when two players trade places at nearly equal range.
  const score=e.zombieLastSeen?.turning&&q.id===e.zombieLastSeen.id?d2*.81:d2;
  if(score<bestScore){seen=q;best=d2;bestScore=score;}
 }
 if(e.zombieLastSeen)e.zombieLastSeen.remaining=Math.max(0,e.zombieLastSeen.remaining-dt);
 if(seen){
  if(!e.zombieAggroNotified){e.zombieAggroNotified=true;g.onSound?.('zombieGroan',e);}
  const m=e.zombieLastSeen??={};
  m.id=seen.id;m.x=seen.x;m.y=seen.y;m.observed=true;
  // Give slow walkers enough time to reach a distant last sighting.
  m.remaining=runner||boss?6:Math.max(6,Math.sqrt(best)/Math.max(1,e.speed)+1);
  m.searchAngle=null;m.searchTime=0;
 }
 if(e.houseRaid&&!seen&&e.raidGoal){const m=e.zombieLastSeen??={};if(!m.observed||m.remaining<=0||distance(m,e.raidBoard)>185)Object.assign(m,e.raidGoal,{remaining:45,observed:false,searchAngle:null,searchTime:0});}
 const memory=e.zombieLastSeen,remembered=memory?.remaining>0&&targets.find(q=>q.id===memory.id&&q.hp>0&&!q.room);
 const p=seen||(remembered?memory:e.houseRaid?e.raidGoal:null);
 if(e.zombieWindup>0){
  e.zombieWindup=Math.max(0,e.zombieWindup-dt);e.moving=false;
  if(!boss&&!visible.some(p=>p.id===e.zombieTarget)){cancel(e);e.cooldown=.5;return;}
  if(e.zombieWindup>0)return;
  const aim=e.zombieAim;cancel(e);e.attack=.4;
  e.cooldown=boss?(enraged?1.4:2.1):runner?1.55:stats.recovery||1.25;
  if(behaviors.melee===false||e.damage<=0)return;
  if(boss){ringBell(g,e,targets);return;}
  if(damageDebug.enemy)traceCone(g,'enemy',e.x,e.y,aim.radius??(stats.attackRange||54)+6,aim.x,aim.y,clawCos(e),'Zombie claw • center test',e);
  for(const q of visible){
   const d=distance(e,q)||1;
   if(d<=(aim.radius??(stats.attackRange||54)+6)&&((q.x-e.x)*aim.x+(q.y-e.y)*aim.y)/d>clawCos(e)&&(q.jumpHeight||0)<22)g.hurt(q,e.damage,e);
  }
  return;
 }
 if(!p){e.zombieLastSeen=null;delete e.zombieAggroNotified;e.state='idle';e.moving=false;return;}
 if((runner||boss)&&e.attack>0){e.moving=false;return;}
 const d=distance(e,p)||1;
 if(!seen&&d<=8){
  // Search around the last sighting. Never turn toward a hidden player's live position.
  memory.searchAngle??=Math.atan2(e.faceY,e.faceX);
  memory.searchTime=(memory.searchTime||0)+dt;
  const angle=memory.searchAngle+1.35*Math.sin(memory.searchTime*2.8);
  e.faceX=Math.cos(angle);e.faceY=Math.sin(angle);e.moving=false;return;
 }
 e.state='hunt';
 const tx=(p.x-e.x)/d,ty=(p.y-e.y)/d;
 // Finish a pivot between staggered scans, but leave indirect routes to navigation.
 if(!boss&&d>1&&(seen||memory.turning)){
  const fx=e.faceX??0,fy=e.faceY??1;
  const dot=fx*tx+fy*ty;
  if(dot<.98){
   const turn=Math.atan2(fx*ty-fy*tx,dot);
   const limit=(runner?18:4.5)*dt;
   if(Math.abs(turn)>limit){
    const angle=Math.atan2(fy,fx)+Math.sign(turn)*limit;
    e.faceX=Math.cos(angle);e.faceY=Math.sin(angle);e.moving=false;memory.turning=true;return;
   }
  }
  memory.turning=false;
 }
 e.faceX=tx;e.faceY=ty;
 const reach=boss?SLAM_RADIUS-12:stats.attackRange||54;
 if(seen&&behaviors.melee!==false&&d<=reach&&e.cooldown<=0&&requestEnemyGroupTurn(g,e,p)){
  e.zombieWindup=e.zombieWindupDuration=boss?(enraged?.85:1.15):runner?.42:Math.max(.5,stats.windup||.65);
  e.zombieAim={x:e.faceX,y:e.faceY,radius:boss?SLAM_RADIUS:reach+6};e.zombieTarget=p.id;e.moving=false;return;
 }
 const stop=seen?38:8;
 if(behaviors.hunt!==false&&d>stop){
  const pace=runner?3.25:enraged?1.65:boss?1.18:1;
  let step=Math.min(d-stop,e.speed*pace*(e.rooted>0?.45:1)*dt);
  if(e.houseRaid&&!seen){
   const doorway=raidDoorWaypoint(g,e,p);
   if(doorway){
    const x=doorway.x-e.x,y=doorway.y-e.y,len=Math.hypot(x,y);
    if(len>.5){const stride=Math.min(step,len);e.faceX=x/len;e.faceY=y/len;
     if(g.moveActor(e,e.faceX*stride,e.faceY*stride)<stride*.25)navigateEnemy(g,e,doorway,dt);
    }else e.moving=false;
    return;
   }
  }
  if(e.houseSiege&&nearest>105&&dt>0&&dt<=.05){
   // A shambler advances about half a pixel per tick. Accumulate at most
   // one native collision substep, with staggered phases and no lost travel.
   let stride=strides.get(e);
   if(!stride||Math.abs(now-stride.last-dt)>.001)stride={pending:0,ticks:e.id%2,moving:false};
   strides.set(e,stride);stride.last=now;
   // Stop probing the same wall twice per stride while a lane is full.
   // Close combat bypasses this branch entirely.
   if(stride.retry>now&&e.x===stride.x&&e.y===stride.y){e.moving=false;return;}
   stride.pending+=step;
   if(++stride.ticks<2&&stride.pending+step<=3){e.moving=stride.moving;return;}
   step=Math.min(d-stop,stride.pending);stride.ticks=0;stride.pending=0;
   const point=siegeWaypoint(g,e,e.houseRaid?e.raidBoard||p:p);
   if(point){
    const x=point.x-e.x,y=point.y-e.y,m=Math.hypot(x,y)||1;
    e.faceX=x/m;e.faceY=y/m;
   }
   const moved=g.moveActor(e,e.faceX*step,e.faceY*step);
   stride.stuck=moved<step*.3;
   if(stride.stuck){
    if(e.houseRaid&&(openRaidDoor(g,e)||navigateEnemy(g,e,p,dt*2))){stride.moving=e.moving;return;}
    const sign=e.id%2?1:-1;
    const slid=g.moveActor(e,-e.faceY*step*sign,e.faceX*step*sign);
    if(moved+slid<.01){
     stride.retry=now+.12+(e.id%5)*.015;stride.x=e.x;stride.y=e.y;
    }
   }
   stride.moving=e.moving;return;
  }
  const travel=g.moveActor(e,e.faceX*step,e.faceY*step);if(travel<step*.3){
   if(!e.houseSiege){navigateEnemy(g,e,p,dt);return;}
   if(e.houseRaid&&(openRaidDoor(g,e)||navigateEnemy(g,e,p,dt)))return;
   const point=siegeWaypoint(g,e,e.houseRaid?e.raidBoard||p:p);
   if(point){
    const x=point.x-e.x,y=point.y-e.y,m=Math.hypot(x,y)||1;
    if(g.moveActor(e,x*step/m,y*step/m)>step*.2)return;
   }
   // Avoid a separate full-world A* search by every zombie against
   // the same closed wall. Slide until the common route becomes usable.
   const sign=e.id%2?1:-1;
   g.moveActor(e,-e.faceY*step*sign,e.faceX*step*sign);
  }}
}
export function drawZombieTells(c,g,visible){
 for(const e of g.enemies||[]){
  if(e.kind!=='zombie'||!(e.hp>0)||!(e.zombieWindup>0)||!e.zombieAim)continue;
  const boss=e.zombieVariant==='gravebell',runner=e.zombieVariant==='runner';
  const r=boss?SLAM_RADIUS:e.zombieAim.radius??60;
  if(visible&&!visible(e,r+4))continue;
  const angle=boss?Math.PI:Math.acos(clawCos(e)),progress=1-e.zombieWindup/(e.zombieWindupDuration||.65);
  c.save();c.translate(e.x,e.y);c.rotate(Math.atan2(e.zombieAim.y,e.zombieAim.x));
  c.fillStyle=boss?'#21858260':runner?'#ef6c3655':'#b5ce7950';
  c.strokeStyle=e.frozen>0?'#b0e8f8':boss?'#98ffeb':runner?'#ffb06a':'#d0d994';
  c.beginPath();if(!boss)c.moveTo(0,0);c.arc(0,0,r,-angle,angle);c.closePath();c.fill();c.stroke();
  c.lineWidth=boss?3:2;c.beginPath();c.arc(0,0,r*Math.max(.01,progress),-angle,angle);c.stroke();
  c.restore();
 }
}
