import {startWolfHowl,tickWolfHowl} from './wolf-howl-state.mjs';
import {applyTimedStatus} from './timed-status.mjs';
import {damageDebug,traceCone} from './damage-range-debug.mjs';
import {enemyPursuitGoal} from './enemy-systems.mjs';
import {approachDelta} from './crowd-grid.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {navigateEnemy, clearShot} from './navigation.mjs';
import {creatureCue} from './sound-bank.mjs';
import {triggerEnemyTrap} from './enemy-traps.mjs';

export function wolfPack(g,e) {
  const pack=g.enemies.filter(w=>w.kind==='wolf'&&w.hp>0&&w.group===e.group).sort((a,b)=>a.id-b.id);
  const alpha=pack.find(w=>w.wildAlphaWolf)||pack.find(w=>w.alpha)||pack[0];
  for(const w of pack){w.alpha=w===alpha;w.alphaId=alpha.id;}
  return {pack,alpha};
}
export function tickWolf(g,e,alive,dt) {
  if(e.fernGladeOpeningHold){tickWolfHowl(e,dt);e.moving=false;return;}
  const {pack,alpha}=wolfPack(g,e);
  const target=alive.find(p=>p.id===alpha.packTargetId)||alive.reduce((a,p)=>!a||Math.hypot(alpha.x-p.x,alpha.y-p.y)<Math.hypot(alpha.x-a.x,alpha.y-a.y)?p:a,null);
  if(!target)return;
  alpha.packTargetId=target.id;e.packTargetId=target.id;
  if(tickWolfHowl(e,dt))return;
  if(e===alpha){e.howlCooldown=(e.howlCooldown??0)-dt;if(e.howlCooldown<=0){g.onSound(creatureCue('wolf','spawn'),e);e.howlCooldown=12;if(startWolfHowl(e))return;}}
  if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.hp=0;return;}
  const trap=g.traps.find(t=>t.life>0&&Math.hypot(t.x-e.x,t.y-e.y)<30);
  if(trap){if(trap.variant==='slow')applyTimedStatus(e,'rooted',.5);else {triggerEnemyTrap(g,e,trap,2);return;}}
  const d=Math.hypot(target.x-e.x,target.y-e.y)||1;
  e.faceX=(target.x-e.x)/d;e.faceY=(target.y-e.y)/d;
  if(e.state==='windup'){
    if(e.wolfAim){e.faceX=e.wolfAim.x;e.faceY=e.wolfAim.y;}
    e.timer-=dt;
    if(e.timer<=0){if(damageDebug.enemy)traceCone(g,'enemy',e.x,e.y,57,e.faceX,e.faceY,.35,'Wolf bite',e);if(d<57&&((target.x-e.x)*e.faceX+(target.y-e.y)*e.faceY)/d>.35&&clearShot(g,e,target))g.hurt(target,e.damage,e);e.attack=.34;e.state='recover';e.timer=.75;e.cooldown=1.8;g.onSound(creatureCue('wolf','attack'),e);}
    return;
  }
  if(e.state==='recover'){e.timer-=dt;if(e.timer<=0)e.state='hunt';return;}
  // Only one wolf commits at a time; the others flank the same prey.
  const turn=Math.floor(g.time/1.5)%pack.length, attacker=pack[turn];
  if(e===attacker&&d<53&&e.cooldown<=0&&!pack.some(w=>w!==e&&w.state==='windup')&&clearShot(g,e,target)&&requestEnemyGroupTurn(g,e,target)) {e.wolfAim={x:e.faceX,y:e.faceY};e.state='windup';e.timer=.42;return;}
  if(d>80&&g.enemies.length>=24){
    dt=approachDelta(g,e,dt);
    if(!dt){e.moving=!!e.packMoving;return;}
  }
  const goal=enemyPursuitGoal(g,e,target);
  e.packRole=e.pursuitTactic?.role||(e===attacker?'attack':'flank');
  if(Math.hypot(goal.x-e.x,goal.y-e.y)>12)navigateEnemy(g,e,goal,dt);
  for(const other of pack)if(other!==e){const dx=e.x-other.x,dy=e.y-other.y,r=Math.hypot(dx,dy);if(r>0&&r<28)g.moveActor(e,dx/r*25*dt,dy/r*25*dt);}
  if(g.enemies.length>=24)e.packMoving=e.moving;
}
