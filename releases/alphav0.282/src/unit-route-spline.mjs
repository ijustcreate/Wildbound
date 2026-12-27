const curves = new WeakMap();
const sameLevel = (a, b) => a.level === b.level && a.story === b.story && a.nest === b.nest;

// Generate a cubic between each pair of authored handles. End tangents stop at
// floor changes, where the native navigator owns the transfer.
export function sampledUnitRoute(nodes, loop = false) {
  if (!nodes.length) return [];
  const saved = curves.get(nodes);
  if (saved?.loop === loop) return saved.points;
  const points = [nodes[0]],
    count = nodes.length,
    segments = loop && count > 1 ? count : count - 1;
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % count,
      a = nodes[i],
      b = nodes[j];
    if (sameLevel(a, b)) {
      let prev = nodes[i - 1] || (loop ? nodes[count - 1] : a),
        next = nodes[j + 1] || (loop ? nodes[0] : b);
      if (!sameLevel(prev, a)) prev = a;
      if (!sameLevel(next, b)) next = b;
      const c1 = { x: a.x + (b.x - prev.x) / 6, y: a.y + (b.y - prev.y) / 6 };
      const c2 = { x: b.x - (next.x - a.x) / 6, y: b.y - (next.y - a.y) / 6 };
      const steps = Math.min(96, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5));
      for (let n = 1; n < steps; n++) {
        const t = n / steps,
          u = 1 - t;
        points.push({
          ...a,
          x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
          y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
          betweenNodes: true,
        });
      }
    }
    if (j !== 0) points.push(b);
  }
  curves.set(nodes, { loop, points });
  return points;
}
