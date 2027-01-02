import { clipNothingShapeToPane, pointInsideNothingShape } from './wildbound-desktop-traversal.mjs';
import { NOTHING_OUTER_WORLD, NOTHING_SHORE } from './wildbound-nothing-layout.mjs';
import { PLAYER_RENDER_SIZE } from './render-settings.mjs';
import { advanceDesktopEntryFall, DESKTOP_ENTRY_FALL_SECONDS } from './wildbound-desktop-platforms.mjs';

export const BELOW_SIZE = PLAYER_RENDER_SIZE;
export const BELOW_FALL_SECONDS = DESKTOP_ENTRY_FALL_SECONDS;

function nearestEdge(polygon, x, y) {
  let nearest, best = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, ay] = polygon[i], [bx, by] = polygon[(i + 1) % polygon.length];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const px = ax + dx * t, py = ay + dy * t;
    const distance = (x - px) ** 2 + (y - py) ** 2;
    if (distance < best) {
      nearest = { x: px, y: py };
      best = distance;
    }
  }
  return nearest;
}

export function belowEntry(game, player) {
  // Park the surface player at the nearest bank so the camera and the saved
  // checkpoint stay on dry ground near the jump. The lower position is transient.
  const bank = nearestEdge(NOTHING_OUTER_WORLD, player.x, player.y);
  const home = game.blocked?.(bank.x, bank.y, 8, false, false, false, 0) ? NOTHING_SHORE : bank;
  return { mode: 'below', x: player.x, y: player.y, home, fallTime: 0, items: [] };
}

export function belowWalkablePane(view) {
  const pane = view.paneOutline.map(([x, y]) => view.unproject(x, y));
  // Each corner of the small sprite must stay inside the owner's pane,
  // including when a diagonal co-op divider moves or the browser resizes.
  let area = pane;
  for (const dx of [-BELOW_SIZE / 2, BELOW_SIZE / 2]) {
    for (const dy of [-BELOW_SIZE, 4]) {
      const shifted = pane.map(([x, y]) => [x - dx, y - dy]);
      area = clipNothingShapeToPane(area, shifted);
    }
  }
  return area.length >= 3 ? area : pane;
}

export function tickBelowNothing(state, input, dt) {
  const drop = advanceDesktopEntryFall(state,dt,14);
  const mx = input.x || 0, my = input.y || 0;
  const strength = Math.max(1, Math.hypot(mx, my));
  const stride = dt * 84 / strength;
  const x = state.x + mx * stride, y = state.y + my * stride + drop;
  const area = state.walkablePane || NOTHING_OUTER_WORLD;
  const point = pointInsideNothingShape(area, x, y) ? { x, y } : nearestEdge(area, x, y);
  const travel = Math.hypot(point.x - state.x, point.y - state.y);
  state.x = point.x;
  state.y = point.y;
  state.moving = travel > .02 && !!(mx || my);
  if (state.moving) state.step += travel * .17;
  if (mx || my) {
    state.faceX = mx / strength;
    state.faceY = my / strength;
  }
}
