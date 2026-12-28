const plans = new WeakMap();
const motionStep = 19;
const margin = 65;

function drawPlan(contour) {
  const old = plans.get(contour);
  if (old) return old;
  let chain = 0;
  const plan = contour.map(([x, y], index) => {
    const [endX, endY] = contour[(index + 1) % contour.length];
    const dx = endX - x, dy = endY - y, length = Math.hypot(dx, dy);
    const segment = { x, y, endX, endY, dx, dy, length, chain,
      outwardX: dy / length, outwardY: -dx / length };
    chain += length;
    return segment;
  }).filter(segment => segment.length > .01);
  plans.set(contour, plan);
  return plan;
}

function visibleSpans(plan, bounds) {
  const left = bounds.left - margin, right = bounds.right + margin;
  const top = bounds.top - margin, bottom = bounds.bottom + margin;
  return plan.flatMap(segment => {
    const { x, y, dx, dy } = segment;
    if ((!dx && (x < left || x > right)) || (!dy && (y < top || y > bottom))) return [];
    const sx = dx > 0 ? (left - x) / dx : dx < 0 ? (right - x) / dx : 0;
    const ex = dx > 0 ? (right - x) / dx : dx < 0 ? (left - x) / dx : 1;
    const sy = dy > 0 ? (top - y) / dy : dy < 0 ? (bottom - y) / dy : 0;
    const ey = dy > 0 ? (bottom - y) / dy : dy < 0 ? (top - y) / dy : 1;
    const start = Math.max(0, sx, sy), end = Math.min(1, ex, ey);
    return end >= start ? [{ ...segment, start, end }] : [];
  });
}

function trace(ctx, spans) {
  ctx.beginPath();
  let previousX, previousY;
  for (const { x, y, dx, dy, start, end } of spans) {
    const fromX = x + dx * start, fromY = y + dy * start;
    if (Math.abs(fromX - previousX) > .01 || Math.abs(fromY - previousY) > .01 || previousX === undefined)
      ctx.moveTo(fromX, fromY);
    previousX = x + dx * end;
    previousY = y + dy * end;
    ctx.lineTo(previousX, previousY);
  }
}

function fogShred(ctx, x, y, width, height, skew) {
  const left = Math.round(x - width / 2), top = Math.round(y - height / 2);
  const step = Math.max(2, Math.floor(height / 4));
  ctx.fillRect(left + 6 + skew, top, Math.max(3, width - 13), step);
  ctx.fillRect(left + 2, top + step, width - 6, step);
  ctx.fillRect(left, top + step * 2, width, step);
  ctx.fillRect(left + 5 - skew, top + step * 3, width - 10, step);
}

export function drawTwilightVeil(ctx, bounds, time, contour) {
  const spans = visibleSpans(drawPlan(contour), bounds);
  if (!spans.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  trace(ctx, spans);
  for (const [width, color] of [[76, '#30245042'],[54,'#4f438d4b'],[31,'#7654b74c'],[13,'#9270d431']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  for (const { x, y, dx, dy, length, chain, outwardX, outwardY, start, end } of spans) {
    const first = Math.ceil((chain + length * start) / motionStep);
    const last = Math.floor((chain + length * end) / motionStep);
    for (let cell = first; cell <= last; cell++) {
      const along = (cell * motionStep - chain) / length;
      const startX = x + dx * along, startY = y + dy * along;
      const seed = ((Math.imul(cell, 15731) ^ Math.imul(cell, 789221)) >>> 0) % 251 / 251;
      const pulse = Math.sin(time * .81 + cell * .64), stream = Math.sin(time * .31 + cell * .25);
      const slip = Math.round(Math.sin(time * .48 + cell * .93) * 8);
      const out = 14 + stream * 16 + seed * 19;
      ctx.fillStyle = seed > .46 ? '#8c5dc971' : '#555ab264';
      fogShred(ctx, startX + outwardX * out + slip, startY + outwardY * out + pulse * 3,
        Math.round(29 + seed * 35), Math.round(9 + seed * 14), Math.round(seed * 4));

      const inner = -9 + pulse * 9;
      ctx.fillStyle = pulse > .1 ? '#b68ce27d' : '#7461b76a';
      fogShred(ctx, startX + outwardX * inner + slip, startY + outwardY * inner,
        Math.round(15 + seed * 22), Math.round(6 + seed * 8), 1);

      if (cell % 3 === 0) {
        const starX=Math.round(startX+outwardX*(out*.6)+slip),starY=Math.round(startY+outwardY*(out*.6));
        ctx.globalAlpha=.62+.32*Math.max(0,pulse);ctx.fillStyle=seed>.5?'#e8c9ff':'#a9dfff';ctx.fillRect(starX-1,starY,3,1);ctx.fillRect(starX,starY-1,1,3);
        if(seed>.65){ctx.fillStyle='#b49be866';ctx.fillRect(starX-2,starY-2,5,5);ctx.fillStyle='#f2e6ff';ctx.fillRect(starX,starY,1,1);}ctx.globalAlpha=1;
      }
    }
  }
  // This continuous contour marks the trigger. The softer wisps drift around it.
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#9372ce28';
  ctx.stroke();
  ctx.restore();
}
