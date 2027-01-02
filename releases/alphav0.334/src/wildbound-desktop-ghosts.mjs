import { give } from './items.mjs';
import { REAL_WORLD_PIXEL } from './wildbound-desktop-items.mjs';
import { desktopContainsPoint, moveOnNothingDesktop } from './wildbound-desktop-traversal.mjs';
import { DESKTOP_ENTRY_FALL_SECONDS } from './wildbound-desktop-platforms.mjs';

export const DESKTOP_GHOST_MATERIALIZE = .9;
export const DESKTOP_GHOST_DISPERSE = .46;
const BODY_RADIUS = 13, GHOST_HP = 23, GHOST_CAP = 3, DROP_CAP = 12, DROP_TTL = 36;
export const DESKTOP_GHOST_CONTACT=26;
// Ghost art is centered on its floating body; its planar footpoint is the
// trailing tail's base. Use that same reference for contact and paint order.
export const desktopGhostFootY=ghost=>ghost.y+20;
const solidGhost=ghost=>ghost.hp>0&&ghost.age>=DESKTOP_GHOST_MATERIALIZE;
const tooClose=(before,after,radius)=>after<radius-1e-6&&after<=before+1e-6;
export function desktopGhostBlocks(state,x,y){
  return (state.desktopGhosts||[]).some(ghost=>{
    if(!solidGhost(ghost))return false;
    const baseY=desktopGhostFootY(ghost);
    return tooClose(Math.hypot(state.x-ghost.x,state.y-baseY),Math.hypot(x-ghost.x,y-baseY),DESKTOP_GHOST_CONTACT);
  });
}

function spawnPoint(state, geometry, seed) {
  const facing = Math.atan2(state.faceY || 0, state.faceX || 0) + (seed % 2 ? -.38 : .38);
  for (let i = 0; i < 10; i++) {
    const angle = facing + i * Math.PI * .48;
    const distance = i < 5 ? 108 + seed % 3 * 11 : 78;
    const x = Math.round(state.x + Math.cos(angle) * distance);
    const y = Math.round(state.y + Math.sin(angle) * distance);
    if (![[0, 0], [-22, -25], [22, -25], [-22, 25], [22, 25]].every(([dx, dy]) =>
      desktopContainsPoint(geometry.displays, x + dx, y + dy))) continue;
    if (geometry.icons?.some(icon => x + 16 >= icon.x && x - 16 < icon.x + icon.width &&
      y + 18 >= icon.y && y - 18 < icon.y + icon.height)) continue;
    if (state.desktopGhosts.some(ghost => Math.hypot(x - ghost.x, y - ghost.y) < 46)) continue;
    return { x, y };
  }
  return null;
}

export function desktopGhostAt(state, x, y, radius = 0) {
  return (state.desktopGhosts || []).find(ghost => ghost.hp > 0 && ghost.age >= DESKTOP_GHOST_MATERIALIZE &&
    Math.hypot(x - ghost.x, y - ghost.y) <= BODY_RADIUS + Math.max(0, radius)) || null;
}

export function hitDesktopGhost(game, player, state, ghost, damage) {
  if (!Number.isFinite(damage) || damage <= 0 || !state.desktopGhosts?.includes(ghost) ||
    ghost.hp <= 0 || ghost.age < DESKTOP_GHOST_MATERIALIZE) return false;
  ghost.hp = Math.max(0, ghost.hp - damage);
  ghost.hit = .18;
  if (ghost.hp > 0) return true;

  ghost.dying = 0;
  const loot = state.desktopGhostLoot ??= [];
  loot.push({ x: ghost.x, y: ghost.y, age: 0, amount: 2, seed: ghost.seed });
  if (loot.length > DROP_CAP) loot.shift();
  game.onSound?.('hit', player);
  return true;
}

export function tickDesktopGhosts(game, player, state, geometry, dt) {
  if (!geometry?.displays?.length || !(dt > 0) || player.hp <= 0) return;
  const ghosts = state.desktopGhosts ??= [];
  const loot = state.desktopGhostLoot ??= [];
  const grounded = !state.platformId && !state.groundHeight && !state.jumpHeight && !state.drag && (state.fallTime==null||state.fallTime>=DESKTOP_ENTRY_FALL_SECONDS);
  if (grounded) state.desktopGhostSpawn = (state.desktopGhostSpawn ?? .8) - dt;
  if (grounded && state.desktopGhostSpawn <= 0 && ghosts.filter(ghost => ghost.hp > 0).length < GHOST_CAP) {
    const seed = (state.desktopGhostSerial || 0) + 1;
    const where = spawnPoint(state, geometry, seed);
    state.desktopGhostSpawn = where ? 5 + seed % 3 : .6;
    if (where) {
      state.desktopGhostSerial = seed;
      ghosts.push({ ...where, seed, hp: GHOST_HP, age: 0, hit: 0, lunge: 0, cooldown: .8, faceX: -1 });
    }
  }

  for (const ghost of ghosts) {
    ghost.age += dt;
    if (ghost.hp <= 0) { ghost.dying += dt; continue; }
    if (ghost.age < DESKTOP_GHOST_MATERIALIZE) continue;

    ghost.hit = Math.max(0, ghost.hit - dt);
    if (!grounded) {
      ghost.lunge = 0;
      continue;
    }
    ghost.cooldown -= dt;
    ghost.lunge = Math.max(0, ghost.lunge - dt);
    const dx = state.x - ghost.x, dy = state.y - desktopGhostFootY(ghost), distance = Math.hypot(dx, dy);
    if (Math.abs(dx) > 1) ghost.faceX = Math.sign(dx);
    if (distance < DESKTOP_GHOST_CONTACT+5 && ghost.cooldown <= 0) {
      ghost.cooldown = 1.5;
      ghost.lunge = .22;
      game.hurt?.(player, 6);
    }
    const gap=distance-DESKTOP_GHOST_CONTACT;
    // An explorer can land inside a ghost; separate smoothly, including
    // exact coincidence, but never let a pursuing ghost cross the body.
    if(gap<-.05 || gap>.05&&ghost.hit<=0){
      const travel=Math.sign(gap)*Math.min(Math.abs(gap),(gap<0?120:ghost.lunge?53:31)*dt);
      const nx=distance>1e-6?dx/distance:(ghost.seed%2?1:-1),ny=distance>1e-6?dy/distance:0;
      Object.assign(ghost,moveOnNothingDesktop(geometry.displays,ghost,nx*travel,ny*travel,(x,y)=>{
        const after=Math.hypot(state.x-x,state.y-(y+20));
        if(tooClose(distance,after,DESKTOP_GHOST_CONTACT))return true;
        return ghosts.some(other=>other!==ghost&&solidGhost(other)&&tooClose(
          Math.hypot(ghost.x-other.x,ghost.y-other.y),Math.hypot(x-other.x,y-other.y),BODY_RADIUS*2));
      }));
    }
  }
  state.desktopGhosts = ghosts.filter(ghost => ghost.dying === undefined || ghost.dying < DESKTOP_GHOST_DISPERSE);

  let collected = false;
  state.desktopGhostLoot = loot.filter(drop => {
    drop.age += dt;
    if (drop.age >= DROP_TTL) return false;
    const lift = state.jumpHeight || state.groundHeight || 0;
    if (drop.age < .3 || player.hp <= 0 || lift > 14 || !player.inventory ||
      Math.hypot(state.x - drop.x, state.y - drop.y) > 26 || !give(player.inventory, REAL_WORLD_PIXEL, drop.amount)) return true;
    collected = true;
    return false;
  });
  if (collected) {
    game.uiRevision = (game.uiRevision || 0) + 1;
    game.onSound?.('loot', player);
    game.persist?.();
  }
}

export function desktopGhostFrame(state) {
  return { ghosts: state.desktopGhosts || [], ghostLoot: state.desktopGhostLoot || [] };
}
