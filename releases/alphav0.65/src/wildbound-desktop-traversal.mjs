export const NOTHING_DROP_SECONDS = 3;

export function pointInsideNothingShape(points, x, y) {
  let inside = false;
  for (let i = 0, last = points.length - 1; i < points.length; last = i++) {
    const [x1, y1] = points[i], [x2, y2] = points[last];
    if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) inside = !inside;
  }
  return inside;
}

export function clipNothingShapeToPane(points, pane) {
  let kept = points;
  const area = pane.reduce((sum, a, i) => {
    const b = pane[(i + 1) % pane.length];
    return sum + a[0] * b[1] - a[1] * b[0];
  }, 0);
  const orientation = Math.sign(area) || 1;
  for (let edge = 0; edge < pane.length && kept.length; edge++) {
    const [ax, ay] = pane[edge], [bx, by] = pane[(edge + 1) % pane.length];
    const side = ([x, y]) => ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * orientation;
    const result = [];
    for (let i = 0; i < kept.length; i++) {
      const a = kept[i], b = kept[(i + 1) % kept.length];
      const da = side(a), db = side(b);
      if (da >= 0) result.push(a);
      if ((da >= 0) !== (db >= 0)) {
        const fraction = da / (da - db);
        result.push([a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction]);
      }
    }
    kept = result;
  }
  return kept;
}

export function desktopContainsPoint(displays, x, y) {
  return displays.some(display => x >= display.x && x < display.x + display.width && y >= display.y && y < display.y + display.height);
}

export function nearestDesktopPoint(displays, x, y) {
  if (desktopContainsPoint(displays, x, y)) return { x, y };
  let nearest = null, distance = Infinity;
  for (const { x: left, y: top, width, height } of displays) {
    const point = { x: Math.min(left + width - 1, Math.max(left, x)), y: Math.min(top + height - 1, Math.max(top, y)) };
    const square = (x - point.x) ** 2 + (y - point.y) ** 2;
    if (square < distance) {
      nearest = point;
      distance = square;
    }
  }
  return nearest;
}

// Sweep the monitor union rather than clamping each monitor's bounds separately.
// A connected edge can be crossed, and a diagonal cannot jump a gap.
export function moveOnNothingDesktop(displays, position, dx, dy, blocked=()=>false) {
  if (!displays.length) return position;
  const p = nearestDesktopPoint(displays, position.x, position.y);
  const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / .75));
  for (let step = 0; step < count; step++) {
    if (desktopContainsPoint(displays, p.x + dx / count, p.y) && !blocked(p.x + dx / count,p.y)) p.x += dx / count;
    if (desktopContainsPoint(displays, p.x, p.y + dy / count) && !blocked(p.x,p.y + dy / count)) p.y += dy / count;
  }
  return p;
}

export function nothingDesktopItemAt(item, time) {
  const age = time - item.arrivedAt;
  if (age >= NOTHING_DROP_SECONDS + .16) return null;
  return { ...item, age, dissolving: age >= NOTHING_DROP_SECONDS ? Math.max(.01, (age - NOTHING_DROP_SECONDS) / .16) : 0 };
}
