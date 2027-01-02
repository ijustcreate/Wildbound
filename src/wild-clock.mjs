import {DAY_LENGTH, timeOfDay} from './day-clock-phase.mjs';
import {handheldMapHud,HANDHELD_CLOCK_WIDTH} from './handheld-map-hud.mjs';
import {recordPlayHud} from './play-hud-bounds.mjs';
import {portraitTouchCanvas} from './touch-controls.mjs';

const MINUTES_PER_DAY = 24 * 60;
const SUNRISE_MINUTE = 6 * 60;
const PHASES = {
  day: {label: 'Day', color: '#efdb9e'},
  dusk: {label: 'Dusk', color: '#ffc097'},
  night: {label: 'Night', color: '#bbd6ff'},
  dawn: {label: 'Dawn', color: '#f9c7ba'},
};
// The canvas uses two CSS pixels per logical pixel. Match the 34px action buttons.
const FINAL_CLOCK_HEIGHT = 17;
export const FINAL_CLOCK_SPACE = FINAL_CLOCK_HEIGHT + 5;
const sun = ['...#...', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '...#...'];
const moon = ['..##...', '.##....', '###....', '###...#', '#######', '.#####.', '..###..'];

export function wildClockHour(g){
  return (SUNRISE_MINUTE/60+((g.sky?.elapsed||0)%DAY_LENGTH+DAY_LENGTH)%DAY_LENGTH*24/DAY_LENGTH)%24;
}
export function wildClockReading(g) {
  const elapsed = g.sky?.elapsed || 0;
  const cycleTime = ((elapsed % DAY_LENGTH) + DAY_LENGTH) % DAY_LENGTH;
  // The simulation starts at sunrise and completes one in-world day per cycle.
  const minutes = Math.floor(wildClockHour(g)*60+1e-9) % MINUTES_PER_DAY;
  const hour = String(Math.floor(minutes / 60)).padStart(2, '0');
  const minute = String(minutes % 60).padStart(2, '0');
  return {time: `${hour}:${minute}`, phase: timeOfDay(g), progress: cycleTime / DAY_LENGTH};
}

export function drawWildClock(ctx, g, right, bottom, mapWidth, compact = false, handheld = false) {
  const {time, phase, progress} = wildClockReading(g);
  const twilight = g.trainTest?.activeTwilightReality === true;
  const {label, color} = twilight ? {label: 'Twilight', color: '#cdb4f9'} : PHASES[phase];
  const width = handheld ? HANDHELD_CLOCK_WIDTH : Math.max(compact ? 50 : 84, Math.round(mapWidth));
  const height = compact ? FINAL_CLOCK_HEIGHT : 22;
  const left = Math.round(right) - width;
  const top = Math.round(bottom) - height;
  const barY = top + (compact ? 12 : 16);
  const textY = top + (compact ? 7 : 8);

  ctx.save();
  ctx.fillStyle = twilight ? '#242037f2' : '#162b27f2';
  ctx.fillRect(left, top, width, height);
  ctx.fillStyle = twilight ? '#675687' : '#726b4d';
  ctx.fillRect(left, top, width, 1);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = twilight ? '#ede3ff' : '#f8efd7';
  ctx.fillText(time, left + (compact ? 17 : 6), textY);
  ctx.fillStyle = color;
  if (compact) {
    const icon = twilight || phase === 'night' ? moon : sun;
    for (const [y, row] of icon.entries()) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '#') ctx.fillRect(left + 6 + x, top + 3 + y, 1, 1);
      }
    }
  }
  if (handheld) {
    ctx.font = '8px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, left + 47, textY);
  } else if (!compact || width >= 86) {
    ctx.font = '8px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(label, left + width - 6, textY);
  }
  ctx.fillStyle = twilight ? '#48415c' : '#465450';
  ctx.fillRect(left + 6, barY, width - 12, 2);
  ctx.fillStyle = color;
  ctx.fillRect(left + 6, barY, 1 + Math.floor(progress * (width - 13)), 2);
  ctx.restore();
  return { x:left, y:top, width, height };
}

function portraitClockDock(renderer) {
  if (renderer.splitChild || !portraitTouchCanvas(renderer.canvas)) return null;
  const doc = renderer.canvas.ownerDocument;
  const badge = (doc.body.classList.contains('portrait-web-game')&&doc.body.classList.contains('touch-input-playing')?doc.querySelector('.touch-controls [data-touch-action="inventory"]'):doc.getElementById('pvp-safe-indicator'))?.getBoundingClientRect();
  const view = renderer.canvas.getBoundingClientRect();
  if (!badge?.width || !view.width || !view.height) return null;
  const viewport = renderer.viewport;
  return {
    right: (badge.right - view.left) * viewport.w / view.width,
    bottom: (badge.bottom + 6 - view.top) * viewport.h / view.height + FINAL_CLOCK_HEIGHT,
  };
}

export function drawWildHudClock(renderer, g, right, bottom, width, compact = false) {
  const dock = portraitClockDock(renderer);
  const clock = dock
    ? drawWildClock(renderer.ctx, g, dock.right, dock.bottom, 50, true)
    : drawWildClock(renderer.ctx, g, right, bottom, width, compact, compact&&handheldMapHud(renderer));
  recordPlayHud(renderer, clock.x, clock.y, clock.width, clock.height, 'clock');
  if (compact && !dock && !renderer.hudAnchor && !renderer.splitChild) {
    const map = renderer.playHudMap;
    renderer.playHudMap = {
      ...map,
      left: Math.min(clock.x, map?.left ?? clock.x),
      right: clock.x + clock.width,
      top: map?.top ?? clock.y,
    };
  }
}
