import { GREYHAVEN } from './wild-castle-site.mjs';
import { HOGWARTS_APPROACH } from './wild-north-geography.mjs';
import { SKULL_ROCK } from './wild-skull-rock.mjs';
import { NOTHING_PORTAL } from './wildbound-nothing-layout.mjs';
import { NORTH_PYRAMID } from './wildbound-north-desert.mjs';
import { FOSSIL_HOLLOW } from './fossil-hollow-art.mjs';
import { REEDWATCH_CAMP } from './reedwatch-layout.mjs';

const glyphs = {
  rainwheel: { color:'#759683',light:'#e2bf75',rows:[
    '...k...', '..khk..', '.kchck.', '.kckck.', 'kchhhck', 'kcckcck', 'kkkkkkk',
  ] },
  hogwarts: { color:'#a9a7eb', light:'#ece4ff', rows:[
    '...k...', '.k.k.k.', 'khkhkhk', 'kccccck', 'khchchk', 'kcckcck', 'kkkkkkk',
  ] },
  nothing: { color:'#c6b5d4', light:'#a3d5a1', rows:[
    '.kkkkk.', 'kccccck', 'kckkkck', 'kckhkck', 'kckkkck', 'kccccck', '.kkkkk.',
  ] },
  pyramid: { color:'#c6944d', light:'#f5d38b', rows:[
    '...k...', '..khk..', '..khck.', '.khhck.', '.khccck', 'khhcccc', 'kkkkkkk',
  ] },
  greyhaven: { color:'#839f9e', light:'#d7dfc2', rows:[
    'kk.k.kk', 'khkhkhk', 'kccccck', 'kckkkck', 'kckhkck', 'kchhhck', 'kkkkkkk',
  ] },
  skull: { color:'#bfaf91', light:'#f5e5c7', rows:[
    '.kkkkk.', 'khhhhhk', 'khkhkhk', 'khhkhhk', '.kccck.', '.khkhk.', '..kkk..',
  ] },
  fossil: { color:'#c4b79f', light:'#74c9cf', rows:[
    'kk...kk', 'kck.kck', 'kccccck', 'kckkkck', 'kkckckk', 'kckkkck', '..kkk..',
  ] },
  reedwatch: { color:'#95847a',light:'#a7eaa1',rows:[
    '..kkk..','.kchck.','kkchckk','kckhkck','kckhkck','kccccck','kkkkkkk',
  ] },
  station: { light:'#e5e0d2', rows:[
    '..kkk..', '.kccck.', '.khkhk.', '.kccck.', 'kkkkkkk',
  ] },
};

const landmarks = [
  { point:HOGWARTS_APPROACH, kind:'hogwarts' },
  { point:NOTHING_PORTAL, kind:'nothing' },
  { point:NORTH_PYRAMID, kind:'pyramid' },
  { point:FOSSIL_HOLLOW, kind:'fossil' },
  { point:REEDWATCH_CAMP, kind:'reedwatch' },
  { point:GREYHAVEN, kind:'greyhaven' },
  { point:SKULL_ROCK, kind:'skull' },
];

const stamps = new WeakMap();
const stationOffsets = [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5],
  [3, 3], [-3, 3], [3, -3], [-3, -3]];

function glyphStamp(ctx, kind, accent, twilight) {
  const document = ctx.canvas.ownerDocument;
  if (!stamps.has(document)) stamps.set(document, new Map());
  const cache = stamps.get(document);
  const glyph = glyphs[kind];
  const color = accent || glyph.color;
  const key = `${kind}:${color}:${twilight}`;
  if (cache.has(key)) return cache.get(key);
  const palette = { k:twilight?'#22183d':'#20262a', c:color, h:glyph.light };
  const stamp = document.createElement('canvas');
  stamp.width = 7;
  stamp.height = glyph.rows.length;
  const pen = stamp.getContext('2d');
  for (const [y, row] of glyph.rows.entries()) for (const [x, pixel] of [...row].entries()) {
    if (pixel === '.') continue;
    pen.fillStyle = palette[pixel];
    pen.fillRect(x, y, 1, 1);
  }
  cache.set(key, stamp);
  return stamp;
}

function drawGlyph(ctx, { x, y, kind, scale, color }, twilight) {
  const stamp = glyphStamp(ctx, kind, color, twilight);
  const w = stamp.width * scale;
  const h = stamp.height * scale;
  ctx.drawImage(stamp, x - w / 2, y - h / 2, w, h);
}

export function drawWildLandsMinimapIcons(ctx, { width, mapX, mapY, transitions, stations, stationColor, twilight, rainwheel, discovered = () => true }) {
  const scale = Math.max(.68, Math.min(1, width / 85));
  const stationScale = .62 * scale;
  const project = p => ({ x:mapX(p.x), y:mapY(p.y) });
  const points = landmarks.filter(({point, kind}) => (!twilight || !['nothing','reedwatch'].includes(kind)) && discovered(point))
    .map(({ point, kind }) => ({ ...project(point), kind, scale:.9 * scale }));
  if(rainwheel&&!twilight&&discovered(rainwheel))points.push({...project(rainwheel),kind:'rainwheel',scale:.9*scale});
  const occupied = [...points.map(p => ({ ...p, radius:3.15 * scale })),
    ...transitions.map(({ point, kind }) => ({ ...project(point), radius:kind === 'door' ? 2.7 : 3.4 }))];
  const junctions = new Set();
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (const stop of stations) {
    if (!discovered(stop)) continue;
    if (stop.junction && junctions.has(stop.name)) continue;
    if (stop.junction) junctions.add(stop.name);
    const { x, y } = project(stop);
    const radius = 2.17 * scale;
    const point = stationOffsets.map(([dx, dy]) => ({ x:x + dx * scale, y:y + dy * scale }))
      .find(p => occupied.every(other => Math.abs(p.x - other.x) >= radius + other.radius ||
        Math.abs(p.y - other.y) >= 1.55 * scale + other.radius)) || { x, y };
    occupied.push({ ...point, radius });
    drawGlyph(ctx, { ...point, kind:'station', scale:stationScale,
      color:stop.junction?'#dad0a8':stationColor(stop) }, twilight);
  }
  for (const point of points) drawGlyph(ctx, point, twilight);
  ctx.restore();
}
