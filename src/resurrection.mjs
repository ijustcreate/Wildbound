import {clearPoison,clearBurn} from './timed-status.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {hostileEnemy} from './enemy-systems.mjs';
import {record} from './field-systems.mjs';
import {resolveHardcoreDeath} from './hardcore-characters.mjs';
import {clearShot} from './navigation.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {samePirateCombatFloor} from './pirate-combat-floor.mjs';
import {expeditionSceneFor} from './expedition-player-layers.mjs';
import {railServiceOfRide} from './railway-dual-service.mjs';
import {stationaryCreature} from './stationary-creatures.mjs';
import {startResurrectionLight} from './level-up.mjs';
import {skillRank} from './field-skills.mjs';

export const RESURRECTION_SECONDS = 3;
export const RESURRECTION_RADIUS = 75;
const SHOCKWAVE_DAMAGE = 20;
const helpers = new WeakMap();
const releaseRequired = new WeakSet();
const point = actor => actor.room ? {x:actor.roomX,y:actor.roomY} : actor;

function sameFloor(game, a, b) {
  if ((a.room ?? null) !== (b.room ?? null) || expeditionSceneFor(game,a) !== expeditionSceneFor(game,b)) return false;
  if (!samePirateCombatFloor(a,b)) return false;
  const left = a.trainRide, right = b.trainRide;
  return left && right ? left.car === right.car &&
    railServiceOfRide(game.trainTest,left) === railServiceOfRide(game.trainTest,right) : !left && !right;
}

function gap(a,b) {
  const from = point(a), to = point(b);
  return Math.hypot(from.x-to.x,from.y-to.y);
}

function eligibleBody(body) {
  return body.hp <= 0 && !body.hardcore && body.fate !== 'ghost' && !body.spectator && !body.cryptPitFall;
}

export function resurrectionTarget(game, helper) {
  if (game.players.length < 2 || !helper || helper.hp <= 0 || helper.spectator || helper.disconnected ||
      helper.ui || helper.stun > 0 || helper.frozen > 0 || helper.sleeping > 0 || helper.cryptPitFall ||
      helper.broomMount || helper.wingHover || helper.jumpHeight > 16 || isCharmed(helper)) return null;
  let best = null, reach = 65+20*skillRank(helper,'quick_revive');
  for (const body of game.players) {
    if (!eligibleBody(body) || !sameFloor(game,helper,body)) continue;
    const distance = gap(helper,body);
    if (distance < reach && (helper.room || clearShot(game,helper,body))) {
      best = body;
      reach = distance;
    }
  }
  return best;
}

export function reservesResurrectionButton(game, helper) {
  return helper && (releaseRequired.has(helper) || !!resurrectionTarget(game,helper));
}

function shockwave(game, body, helper) {
  const source = point(body);
  for (const enemy of game.enemies) {
    if (!hostileEnemy(enemy) || enemy.friendly || enemy.owner != null || enemy.invulnerable || enemy.invincible ||
        enemy.invuln > 0 || enemy.unattackable || !sameFloor(game,body,enemy) ||
        gap(body,enemy) >= RESURRECTION_RADIUS || (!body.room && !clearShot(game,body,enemy))) continue;
    const dx = enemy.x-source.x, dy = enemy.y-source.y;
    const distance = Math.hypot(dx,dy);
    if (!(damageEnemy(enemy,SHOCKWAVE_DAMAGE,'magic',{g:game,p:helper,secondary:true}) > 0)) continue;
    enemy.killedBy = helper.id;
    enemy.ritualKill = false;
    enemy.aggro = true;
    if (enemy.hp > 0 && !stationaryCreature(enemy) && !body.room) {
      const force = 42 - distance * .32;
      game.moveActor(enemy,distance ? dx/distance*force : force,distance ? dy/distance*force : 0);
    }
  }
}

export function tickPartyResurrections(game, dt, inputs) {
  if (game.phase !== 'play' && game.phase !== 'won') return inputs;
  const bodies = game.players.filter(p => p.hp <= 0 && !(p.nativeCryptActive && p.room));
  for (const body of bodies) if (body.hardcore) resolveHardcoreDeath(game,body);
  const candidates = new Map();
  let result = inputs;
  for (const helper of game.players) {
    if (helper.nativeCryptActive && helper.room) continue;
    const input = inputs[helper.device];
    if (!input?.resurrect) {
      releaseRequired.delete(helper);
      continue;
    }
    const body = bodies.length && resurrectionTarget(game,helper);
    if (!body && !releaseRequired.has(helper)) continue;
    if (result === inputs) result = {...inputs};
    result[helper.device] = {...input,interact:false,use:false};
    if (!body || releaseRequired.has(helper)) continue;
    if (!candidates.has(body)) candidates.set(body,[]);
    candidates.get(body).push(helper);
  }

  for (const body of bodies) {
    const previous = helpers.get(body);
    const choices = candidates.get(body) || [];
    const helper = choices.includes(previous) ? previous : choices[0];
    if (!helper) {
      body.revive = 0;
      helpers.delete(body);
      continue;
    }
    helper.reviveAnimation = .15;
    helpers.set(body,helper);
    body.revive = (helper === previous ? body.revive : 0) + dt;
    if (body.revive + 1e-8 < RESURRECTION_SECONDS) continue;
    helpers.delete(body);
    for (const participant of choices) releaseRequired.add(participant);
    record(helper,'rescues');
    Object.assign(body,{hp:body.maxHp,revive:0,deathTime:0,getUpTime:.4,hit:0,stun:0,frozen:0,sleeping:0,ui:null,
      invuln:RESURRECTION_SECONDS+dt});
    clearPoison(body);clearBurn(body);body.bansheeIce=0;body.jumanjiVines=0;body.rooted=0;delete body.stunMax;
    startResurrectionLight(game,body);
    shockwave(game,body,helper);
    game.onSound('heal',body);
    game.message(body.name + ' is back on their feet.');
    game.persist?.();
  }
  return result;
}
