import {hitSilkfallEggProjectile} from './silkfall-floor-eggs.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {tickHedgeFire} from './overlook-maze.mjs';
import {fireproofTree} from './bush-fire.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
import {setTreeFallDirection} from './tree-fall.mjs';
import {weaponHitContext} from './dark-essence.mjs';
import { ITEMS, take } from "./items.mjs";
import {isCharmed,charmShot,playerCombatTargets} from './succubus-charm.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import { equipmentAttack } from "./equipment-runtime.mjs";
import { ignite, firePatch } from "./hazards.mjs";
import { clearShot } from "./navigation.mjs";
import { propBase,waterAt } from "./environment.mjs";
import {growthScale,giantDamageScale} from './strange-mushroom.mjs';
import {submergedEquipment} from './swim-equipment.mjs';
import { emitNoise } from "./night-cycle.mjs";
import {drawTreeFire} from './tree-fire-art.mjs';
import {wagonForRider} from './maple-wagon.mjs';
import {shotLift} from './ranged-launch.mjs';
import {holdWildIceProp} from './wild-ice-heat.mjs';
import {equipmentIceHeatRadius} from './equipment-ice-heat.mjs';
import {iceHeatEligible,tickClassicIceThermal} from './ice-thermal.mjs';

// Parent hooks: attack BEFORE default combat; tick once per simulation step;
// draw in world coordinates after actors; applyTorchHit after confirmed melee
// or harvest contact. Enemy burning is ticked by the existing hazard system.
// Hunters equip a rifle and carry cartridges in inventory just like players.
// charge is the existing hold duration in seconds (>=0.6); facing supplies aim.
// State lives on g.rifleShots and actor.rifleReload (seconds), both serializable.
export function tryEquipmentAttack(g, p, charge = 0) {
  const attack = equipmentAttack(p);
  if (!["utility", "rifle"].includes(attack.kind)) return false;
  if (!["play", "won"].includes(g.phase) || p.hp <= 0 || p.room || p.ui || p.attack > 0) return true;
  if (attack.kind === "utility") return true;
  if (p.rifleReload > 0) return true;
  const def = ITEMS[attack.type], cfg = def.shot;
  if (!Number.isFinite(charge) || charge < cfg.aimTime) return true;
  const length = Math.hypot(p.faceX, p.faceY);
  if (!Number.isFinite(length) || length === 0) return true;
  if (!take(p.inventory || [], def.ammo, 1)) {
    if (g.players?.includes(p)) g.message?.("Rifle needs a cartridge.");
    return true;
  }
  const x = p.faceX / length, y = p.faceY / length;
  p.rifleReload = cfg.cooldown;
  p.attack = p.attackDuration = 0.25;
  p.attackClip = "draw";
  const wagon=wagonForRider(g,p),deckShot=wagon?{launchVehicle:wagon.id,launchX:p.x,launchY:p.y,launchHeight:p.groundHeight}:{};
  (g.rifleShots ||= []).push({ x: p.x, y: p.y, prevX: p.x, prevY: p.y,
    ...deckShot,...charmShot(p),...weaponHitContext(p),
    vx: x * cfg.speed, vy: y * cfg.speed, remaining: cfg.range*growthScale(p),
    owner: p.id, playerOwned: !!g.players?.includes(p), damage: def.damage*shrinkingScale(p)*giantDamageScale(p),
    aimed: Number.isFinite(charge) && charge >= cfg.aimTime });
  emitGameplayFx(g,'muzzle',{x:p.x+x*25,y:p.y+y*15-20-(deckShot.launchHeight||0)},{angle:Math.atan2(y,x),life:.25});
  emitNoise(g, p, "rifle", 700);
  g.onSound?.("rifle", p);
  g.persist?.();
  return true;
}

const trees = new Set(["tree", "palm", "snow_tree", "frozen_log"]);
const iceProps = new Set(["ice_rock", "ice_spire", "snow_drift"]);
export function meltEquipmentIce(g,point,radius=48){
  // An instantaneous contact no longer melts a tile; sustained nearby
  // equipment is sampled once per shared thermal tick below.
  return false;
}
export function applyTorchHit(g, p, target) {
  const id = [p.equipment?.hand1, p.equipment?.hand2].find(id => ITEMS[id]?.fire?.meltRadius);
  const radius=equipmentIceHeatRadius(p);
  if (!radius || !target || p.hp <= 0 || target.depleted || submergedEquipment(p)) return false;
  // Energy blades have their own native contact/burn behavior; their heat
  // can melt ice without treating the boolean fire flag as torch stats.
  const cfg = id && ITEMS[id].fire;
  if (g.scenery?.includes(target)) {
    if (cfg && trees.has(target.kind) && !fireproofTree(target) && !target.falling) {
      target.torchBurn = Math.max(target.torchBurn || 0, cfg.duration);setTreeFallDirection(target,p.faceX,p.faceY);
      target.torchSource = p.id;
      return true;
    }
    if (iceProps.has(target.kind)) {
      if(g.trainTest?.design.wildLands)return holdWildIceProp(g.trainTest,target);
      // A direct hit is handled by the same one-second nearby heat field.
      return true;
    }
    return false;
  }
  if (cfg && target.hp > 0) { ignite(target, cfg.duration, cfg.damage); return true; }
  return false;
}

export function lightTorchFire(g,p) {
  if(g.phase!=='play'||p.hp<=0||p.room||p.ui||submergedEquipment(p)||![p.equipment?.hand1,p.equipment?.hand2].includes('torch'))return false;
  const length=Math.hypot(p.faceX,p.faceY)||1;
  const x=p.x+p.faceX/length*56,y=p.y+p.faceY/length*56;
  if(g.projectileBlocked(x,y,3)||!clearShot(g,p,{x,y}))return false;
  const kind=g.trainTest?waterAt(g,x,y):g.terrain?.[Math.floor(y/32)*50+Math.floor(x/32)];
  if(['water','shallow','floodbridge'].includes(kind))return false;
  const fire=firePatch(g,x,y,7,2,false);
  fire.playerLit=true;fire.ownerId=p.id;
  emitNoise(g,p,'fire',90);
  g.message?.('Torch fire lit. Keep clear of the flames.');g.persist?.();
  return true;
}

export function tickNightEquipment(g, dt) {
  tickHedgeFire(g,dt);
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError("dt must be finite nonnegative seconds");
  if (dt === 0 || !["play", "won"].includes(g.phase)) return;
  const players = g.players || [], enemies = g.enemies || [];
  let changed = false;
  const warm=[];
  for (const p of [...players, ...enemies]) {
    p.rifleReload = Math.max(0, (p.rifleReload || 0) - dt);
    if(g.trainTest||!iceHeatEligible(p)||submergedEquipment(p))continue;
    const radius=equipmentIceHeatRadius(p);if(radius>0)warm.push([p,radius]);
  }
  changed=tickClassicIceThermal(g,dt,warm,(p,b)=>clearShot(g,p,b),propBase,s=>iceProps.has(s.kind))||changed;
  for (const s of g.scenery || []) {
    if(trees.has(s.kind)&&!fireproofTree(s)&&!s.depleted&&!s.falling) {
      const base=propBase(s);
      if(g.firePatches?.some(f=>f.life>0&&Math.hypot(f.x+16-base.x,f.y+16-base.y)<32))s.torchBurn=Math.max(s.torchBurn||0,2);
    }
    if (!(s.torchBurn > 0) || s.depleted || s.falling) continue;
    const elapsed = Math.min(dt, s.torchBurn);
    s.torchBurn = Math.max(0, s.torchBurn - dt);
    s.harvest = (s.harvest || 0) + elapsed * 24;
    if (s.harvest >= (s.maxHarvest || Math.round(s.size * 0.85))) {
      changed = true;
      s.falling = 0.001; s.fallDirection = 1;
      s.logCount = Math.max(2, Math.round(s.size / 32)); s.torchBurn = 0;
    }
  }
  for (const b of g.rifleShots || []) {
    b.prevX = b.x; b.prevY = b.y;
    const speed = Math.hypot(b.vx, b.vy), travel = Math.min(b.remaining, speed * dt);
    const steps = Math.max(1, Math.ceil(travel / 4)), step = travel / steps;
    const targets = b.playerOwned ? playerCombatTargets(g,b) : players.filter(p=>!isCharmed(p));
    for (let i = 0; i < steps && b.remaining > 0; i++) {
      const next = { x: b.x + b.vx / speed * step, y: b.y + b.vy / speed * step };
      if (g.projectileBlocked(next.x, next.y, 2, true,b)) { emitGameplayFx(g,'bullet',{x:next.x,y:next.y-16-shotLift(b,next.x,next.y)});b.remaining = 0; break; }
      const previous = { x: b.x, y: b.y,launchVehicle:b.launchVehicle };
      b.x = next.x; b.y = next.y; b.remaining -= step;
      if(b.playerOwned&&hitSilkfallEggProjectile(g,b,2)){b.remaining=0;break;}
      if(damageDebug[b.playerOwned?'player':'enemy'])traceCircle(g,b.playerOwned?'player':'enemy',b.x,b.y,14,'Rifle • standard target radius',b,'sample');
      const hit = targets.filter(t => t.hp > 0 && !t.room && Math.hypot(t.x - b.x, t.y - b.y) < (t.radius || t.r || 12) + 2 && clearShot(g, previous, t))
        .sort((a, z) => Math.hypot(a.x - previous.x, a.y - previous.y) - Math.hypot(z.x - previous.x, z.y - previous.y))[0];
      if (hit) {
        if(damageDebug[b.playerOwned?'player':'enemy'])traceCircle(g,b.playerOwned?'player':'enemy',b.x,b.y,(hit.radius||hit.r||12)+2,'Rifle • resolved target radius',b,'sample');
        if (players.includes(hit)) g.hurt(hit, b.damage, b);
        else { damageEnemy(hit,b.damage,'physical',{g,p:g.players?.find(p=>p.id===b.owner),shot:b}); hit.killedBy = b.owner; hit.ritualKill = false; hit.aggro = true; hit.flash = 0.2; }
        b.remaining = 0; break;
      }
    }
  }
  g.rifleShots = (g.rifleShots || []).filter(b => b.remaining > 0);
  if (changed) g.persist?.();
}

export function drawNightEquipment(c, g) {
  c.save();
  c.strokeStyle = "#ffe7a0"; c.lineWidth = 2;
  for (const b of g.rifleShots || []) {
    c.beginPath(); c.moveTo(b.prevX, b.prevY-shotLift(b,b.prevX,b.prevY)); c.lineTo(b.x, b.y-shotLift(b)); c.stroke();
  }
  for (const s of g.scenery || []) {
    if (s.torchBurn > 0 || s.cryptBurn > 0) drawTreeFire(c,s,propBase(s),g.time||0);
  }
  c.restore();
}
