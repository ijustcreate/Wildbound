import {damageEnemy} from './enemy-damage.mjs';
import {applyTimedStatus} from './timed-status.mjs';
import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
// Beholder combat is an original Wildbound adaptation of the classic
// eye-ray idea: one visible telegraph, one distinct control/damage effect.
import { clearShot } from './navigation.mjs';

// Palette swaps keep one rig/art pass useful for classic, fire, swamp, and
// arcane encounters without duplicating the animation set.
export const BEHOLDER_PALETTES = Object.freeze({
  classic: Object.freeze({ body: '#667b9b', shade: '#3b3155', light: '#8da6c2', face: '#ffb94e', detail: '#f7d878', eye: '#fff1b0', outline: '#241c36' }),
  fire: Object.freeze({ body: '#a8493b', shade: '#5f2e3c', light: '#d76b49', face: '#ffb13b', detail: '#ffe27b', eye: '#fff3bd', outline: '#321e2c' }),
  swamp: Object.freeze({ body: '#597a58', shade: '#304637', light: '#84a66a', face: '#d8b34f', detail: '#f1df78', eye: '#fff0ac', outline: '#23332d' }),
  arcane: Object.freeze({ body: '#76508e', shade: '#3b2457', light: '#a77ad0', face: '#e39cff', detail: '#f7c6ff', eye: '#fff0ff', outline: '#241733' }),
});

export function beholderPaletteFor(variant = 'classic') {
  return { ...(BEHOLDER_PALETTES[variant] || BEHOLDER_PALETTES.classic) };
}

export const BEHOLDER_EVENT = Object.freeze({
  name: 'The many-eyed watcher',
  kind: 'beholder',
  count: 1,
  hp: 520,
  speed: 34,
  damage: 34,
  weight: 1,
  rangedRange: 230,
  paletteVariant: 'classic',
  verse: 'A hundred pupils open in the dark.\nThe watcher has chosen you.',
  tip: 'Keep moving, interrupt the eye beam, and do not let the watcher corner the party.',
});

export const LESSER_BEHOLDER_EVENT = Object.freeze({
  name: 'A lesser watcher',
  kind: 'lesser_beholder',
  count: 2,
  hp: 145,
  speed: 42,
  damage: 16,
  weight: 4,
  rangedRange: 210,
  paletteVariant: 'swamp',
  verse: 'Small eyes blink between the stones.\nThe lesser watchers drift closer.',
  tip: 'The eyestalks charge one ray at a time. Split them up and keep your distance.',
});

export const BEHOLDER_RAY_TYPES=Object.freeze(['disintegrate','fear','sleep','petrify','slow','death']);
const RAYS=BEHOLDER_RAY_TYPES;

export function tickBeholder(g, e, p, dt, stats = {}) {
  if (e.hp <= 0 || e.frozen > 0 || e.stun > 0) return;
  e.beholderRayFlash=Math.max(0,(e.beholderRayFlash||0)-dt);
  e.recovery = Math.max(0, (e.recovery || 0) - dt);
  if (e.recovery > 0) { e.moving = false; return; }
  if(e.state==='recover')e.state='hunt';
  const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
  if(e.beholderRayTime>0){e.faceX=e.beholderAimX??e.faceX;e.faceY=e.beholderAimY??e.faceY;}
  else {e.faceX = (p.x - e.x) / d;e.faceY = (p.y - e.y) / d;}
  e.beholderCooldown = Math.max(0, (e.beholderCooldown ?? .8) - dt);
  const rayWasActive = e.beholderRayTime > 0;
  e.beholderRayTime = Math.max(0, (e.beholderRayTime || 0) - dt);
  if (rayWasActive) {
    e.moving = false;
    if (e.beholderRayTime <= 0 && !e.beholderRayResolved) {
      e.beholderRayResolved = true;e.beholderRayFlash=.16;
      applyRay(g, e, p, e.beholderRayType, stats);
      e.state = 'recover';
      e.recovery = .7;
    }
    return;
  }
  e.beholderRayResolved = false;
  if (d > (stats.rangedRange || 230)) {
    e.moving = true;
    g.moveActor(e, e.faceX * e.speed * dt, e.faceY * e.speed * dt);
    return;
  }
  if (d < 145) {
    e.moving = true;
    g.moveActor(e, -e.faceX * e.speed * dt, -e.faceY * e.speed * dt);
    return;
  }
  e.moving = false;
  if (e.beholderCooldown <= 0 && clearShot(g, e, p) && requestEnemyGroupTurn(g,e,p,{flightSpeed:220})) {
    e.beholderRayType = RAYS[(e.beholderRayIndex || 0) % RAYS.length];
    e.beholderRayIndex = (e.beholderRayIndex || 0) + 1;
    e.beholderAimX=e.faceX;e.beholderAimY=e.faceY;
    e.beholderRayTime = e.beholderRayDuration = stats.rayWindup || .78;
    e.attack = e.beholderRayTime;
    e.beholderCooldown = stats.rangedCooldown || 2.8;
  }
}

// Explicit controlled-native ray, never invokes autonomous movement/room AI.
// The caller advances this once per simulation tick (including recovery).
export function beginControlledBeholderRay(e,target,{ray,stats={}}={}){
 if(!['beholder','lesser_beholder'].includes(e?.kind)||e.controlledBy==null||e.hp<=0||
  !target||target.hp<=0||target===e||e.beholderRayTime>0||e.recovery>0||e.beholderCooldown>0)return false;
 const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1;if(d>(stats.rangedRange||230))return false;
 e.faceX=dx/d;e.faceY=dy/d;e.beholderAimX=e.faceX;e.beholderAimY=e.faceY;
 e.beholderRayType=RAYS.includes(ray)?ray:RAYS[(e.beholderRayIndex||0)%RAYS.length];
 e.beholderRayIndex=RAYS.indexOf(e.beholderRayType)+1;e.beholderRayTargetId=target.id;e.beholderRayResolved=false;
 e.beholderRayTime=e.beholderRayDuration=stats.rayWindup||.78;e.attack=e.beholderRayTime;
 e.beholderCooldown=stats.rangedCooldown||2.8;e.state='windup';e.moving=false;e.controlledBeholderRay=true;return true;
}
export function tickControlledBeholderRay(g,e,dt,targets=[],stats={}){
 if(!['beholder','lesser_beholder'].includes(e?.kind)||e.controlledBy==null)return false;
 e.beholderCooldown=Math.max(0,(e.beholderCooldown||0)-dt);e.beholderRayFlash=Math.max(0,(e.beholderRayFlash||0)-dt);
 if(!e.controlledBeholderRay)return false;
 if(e.hp<=0||e.stun>0||e.frozen>0||e.sleeping>0){e.beholderRayTime=e.attack=0;e.beholderRayResolved=true;e.recovery=.7;}
 if(e.beholderRayTime>0){
  e.faceX=e.beholderAimX;e.faceY=e.beholderAimY;e.moving=false;
  e.beholderRayTime=Math.max(0,e.beholderRayTime-dt);e.attack=e.beholderRayTime;
  if(e.beholderRayTime<=0&&!e.beholderRayResolved){
   e.beholderRayResolved=true;e.beholderRayFlash=.16;const p=targets.find(q=>q.id===e.beholderRayTargetId&&q.hp>0);
   if(p){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<=(stats.rangedRange||230)&&
     (dx*e.faceX+dy*e.faceY)/d>.72&&clearShot(g,e,p))applyRay(g,e,p,e.beholderRayType,stats);}
   e.state='recover';e.recovery=.7;
  }
  return true;
 }
 e.recovery=Math.max(0,(e.recovery||0)-dt);e.moving=false;e.state='recover';e.attack=0;
 if(e.recovery<=0){e.state='idle';delete e.controlledBeholderRay;delete e.beholderRayTargetId;return false;}
 return true;
}
function applyRay(g, e, p, ray, stats) {
  const damage = stats.damage || e.damage || 16;
  if (ray === 'fear') { applyTimedStatus(p,'stun',1.1); p.stunMax = p.stun; return; }
  if (ray === 'sleep') { applyTimedStatus(p,'sleeping',2.2); return; }
  if (ray === 'petrify') { applyTimedStatus(p,'rooted',1.5); return; }
  if (ray === 'slow') { p.slowUntil = Math.max(p.slowUntil || 0, g.time + 2.8); return; }
  const power=ray==='death'?damage*1.5:damage;
  if(e.controlledBy!=null&&!g.players?.includes(p))damageEnemy(p,power,'magic',{g,p:g.players?.find(q=>q.id===e.controlledBy),secondary:true});
  else g.hurt(p,power,e);
  if (ray === 'disintegrate') {applyTimedStatus(p,'burning',1.5);p.burnEnemyDamageScene=hostileDamageScene(g,e);}
}
