import { recordPlayHud, portraitTouchHudBottom } from './play-hud-bounds.mjs';

const lineHeight = 11;
const paddingX = 9;
const paddingY = 5;

function toastLines(ctx, words, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of words) {
    const combined = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(combined).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = combined;
  }
  lines.push(line);
  return lines;
}

function horizontalSpan(pane, y) {
  const poly = pane.poly;
  if (!poly) return [pane.x, pane.x + pane.w];
  let left = Infinity, right = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if ((a.y > y) === (b.y > y)) continue;
    const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
    left = Math.min(left, x);
    right = Math.max(right, x);
  }
  return [left, right];
}

function overlapsMap(rect, map) {
  return rect.x < map.x + map.width + 5 && rect.x + rect.width > map.x - 5 &&
    rect.y < map.y + map.height + 5 && rect.y + rect.height > map.y - 5;
}

export function drawTrainToast(renderer, w, h, message, pane = { x:0, y:0, w, h }) {
  if (!message?.trim()) return;
  const maxWidth = Math.min(288, pane.w - 14);
  if (maxWidth < 40) return;
  const ctx = renderer.ctx;
  const words = message.trim().split(/\s+/);
  const maps = renderer.playHudBounds?.filter(rect => rect.kind === 'map') || [];
  const invitations = (renderer.flooPanelBounds || []).map(box => ({
    x:box.x*w, y:box.y*h, width:box.width*w, height:box.height*h
  }));
  ctx.save();
  ctx.font = '600 9px system-ui';
  const widths = [...new Set([maxWidth, Math.min(maxWidth, 164), Math.min(maxWidth, 112)])];
  const sizes = widths.map(limit => {
    const lines = toastLines(ctx, words, limit - paddingX * 2);
    const textWidth = Math.ceil(Math.max(...lines.map(line => ctx.measureText(line).width)));
    return { lines, width:Math.min(limit, textWidth + paddingX * 2), height:lines.length * lineHeight + paddingY * 2 };
  });
  const paneBottom = pane.y + pane.h;
  const bottomInset = paneBottom >= h - 2 ? 29 : 12;
  let placed;
  const portraitTop = pane.x === 0 && pane.y === 0 && pane.w === w && pane.h === h
    ? portraitTouchHudBottom(renderer, h) : null;
  const start = portraitTop === null ? Math.floor(paneBottom - bottomInset) : portraitTop;
  for (let cursor = start; !placed && (portraitTop === null ? cursor > pane.y + 20 : cursor < paneBottom - bottomInset); cursor += portraitTop === null ? -8 : 8) {
    for (const size of sizes) {
      const y = portraitTop === null ? cursor - size.height : cursor;
      const bottom = y + size.height;
      if (bottom > paneBottom - bottomInset) continue;
      if (y < pane.y + 7) continue;
      const topSpan = horizontalSpan(pane, y), bottomSpan = horizontalSpan(pane, bottom);
      const left = Math.max(topSpan[0], bottomSpan[0]), right = Math.min(topSpan[1], bottomSpan[1]);
      if (right - left < size.width + 14) continue;
      const positions = [(left + right - size.width) / 2];
      for (const box of invitations) positions.push(box.x-size.width-6, box.x+box.width+6);
      for (const position of positions) {
        const rect = { ...size, x:Math.round(position), y };
        if (rect.x < left+5 || rect.x+size.width > right-5) continue;
        if (maps.some(map => overlapsMap(rect,map)) || invitations.some(box => overlapsMap(rect,box))) continue;
        placed = rect;
        break;
      }
      if (placed) break;
    }
  }
  if (placed) {
    const { x, y, width, height, lines } = placed;
    recordPlayHud(renderer, x, y, width, height, 'train-toast');
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 3);
    ctx.fillStyle = '#172b2cf2';
    ctx.fill();
    ctx.strokeStyle = '#748878';
    ctx.lineWidth = .6;
    ctx.stroke();
    ctx.fillStyle = '#f1deb4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [row, line] of lines.entries()) {
      ctx.fillText(line, x + width / 2, y + paddingY + (row + .5) * lineHeight, width - 2 * paddingX);
    }
  }
  ctx.restore();
}
