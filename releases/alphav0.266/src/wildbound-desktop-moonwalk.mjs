import { MOONWALKER_SHOES } from './wildbound-desktop-items.mjs';

export const MOONWALK_STEPS = 8;
const STEP_LENGTH = 11;
const STEP_TIME = .105;
const DURATION = MOONWALK_STEPS * STEP_TIME;

export function moonwalkUnavailable(game, player) {
  if (player.equipment?.feet !== MOONWALKER_SHOES) return 'Equip the Moonwalker Shoes first.';
  if (!['play', 'won'].includes(game.phase) || player.hp <= 0 || player.room ||
      player.swimming || player.underBridge || player.wingHover || player.broomMount || player.trainRide ||
      player.pirateRide || player.vehicleId || player.nothingDesktop || player.controlledFollowerId ||
      player.jumpHeight > (player.groundHeight || 0) || player.rooted || player.stun || player.frozen) {
    return 'Moonwalk while standing on solid ground.';
  }
  if (player.nothingMoonwalk) return 'Moonwalk in progress.';
  return '';
}

export function startMoonwalk(game, player) {
  const reason = moonwalkUnavailable(game, player);
  if (reason) {
    if (player.ui) player.ui.notice = reason;
    return false;
  }
  const faceX = player.faceX || 0;
  const faceY = player.faceY || (faceX ? 0 : 1);
  const length = Math.hypot(faceX, faceY);
  player.nothingMoonwalk = {
    x: player.x, y: player.y, faceX: faceX / length, faceY: faceY / length,
    age: 0, startedIn: game.trainTest?.design.activeRoom || null,
  };
  Object.assign(player, { ui: null, attack: 0, charge: 0, bowAiming: false, dashTime: 0, dashRecovery: 0 });
  return true;
}

function moonwalkPosition(walk, travel) {
  return { x: walk.x - walk.faceX * travel, y: walk.y - walk.faceY * travel };
}

export function moonwalkSafeEnd(walk, blocked) {
  // Sweep back from the intended destination. Allow entry on the far side of a
  // wall while preferring the closest point on the route if the end overlaps it.
  for (let travel = MOONWALK_STEPS * STEP_LENGTH; travel >= 0; travel--) {
    const point = moonwalkPosition(walk, travel);
    if (!blocked(point.x, point.y)) return point;
  }
  return { x: walk.x, y: walk.y };
}

export function tickMoonwalk(game, player, dt) {
  const walk = player.nothingMoonwalk;
  if (!walk) return false;
  if (player.hp <= 0 || (game.trainTest?.design.activeRoom || null) !== walk.startedIn) {
    delete player.nothingMoonwalk;
    delete player.animationAction;
    return false;
  }
  walk.age += dt;
  if (walk.age >= DURATION) {
    const origin = { ...player, x: walk.x, y: walk.y, jumpHeight: 0 };
    const end = moonwalkSafeEnd(walk, (x, y) => game.blocked(x, y, 7, false, false, false, 0, 0, false, origin));
    Object.assign(player, end, { moving: false, walking: false, movementGait: 'idle', moveSpeed: 0 });
    delete player.animationAction;
    delete player.nothingMoonwalk;
    game.persist?.();
    return true;
  }
  const step = walk.age / STEP_TIME;
  const fraction = step % 1;
  const glide = fraction * fraction * (3 - 2 * fraction);
  Object.assign(player, moonwalkPosition(walk, STEP_LENGTH * (Math.floor(step) + glide)), {
    faceX: walk.faceX, faceY: walk.faceY, moving: true, walking: true, movementGait: 'walk',
    moveSpeed: STEP_LENGTH / STEP_TIME, animationAction: 'walk', step: step * Math.PI,
  });
  return true;
}

export function drawMoonwalkShards(ctx, player) {
  const walk = player.nothingMoonwalk;
  if (!walk) return;
  ctx.save();
  for (let i = 0; i < 11; i++) {
    const age = walk.age - i * .060;
    if (age < 0 || age > .26) continue;
    const origin = moonwalkPosition(walk, STEP_LENGTH * Math.min(MOONWALK_STEPS, i * .060 / STEP_TIME));
    const angle = i * 2.3999632;
    const x = Math.round(origin.x + Math.cos(angle) * (14 + i % 4 * 6));
    const ground = Math.round(origin.y + Math.sin(angle) * 15);
    const lift = Math.max(0, 27 - 31 * (age / .155) ** 2);
    const y = ground - Math.round(lift);
    ctx.globalAlpha = Math.min(1, age * 18, (.26 - age) * 10);
    ctx.fillStyle = '#4b385b';
    ctx.fillRect(x - 4, ground + 1, 8, 1);
    ctx.fillStyle = '#b9a5d8';
    if (lift > 0) {
      ctx.fillRect(x, y, 2, 6);
      ctx.fillRect(x - 1, y + 2, 4, 2);
      ctx.fillStyle = '#e2d4ee';
      ctx.fillRect(x, y + 1, 1, 3);
    } else {
      ctx.fillRect(x - 4, y, 2, 1);
      ctx.fillRect(x + 3, y - 1, 2, 1);
    }
  }
  ctx.restore();
}
