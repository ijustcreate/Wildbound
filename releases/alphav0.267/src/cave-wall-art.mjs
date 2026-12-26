import {pixelPolygon} from './pixel-shapes.mjs';

const NORTH = 1, EAST = 2, SOUTH = 4, WEST = 8;
const TILE = 32;
const STYLES = {
  limestone: {
    void: '#111923', seam: '#253037', foot: '#303a3c', dark: '#38464a',
    shade: '#455557', face: '#566664', pale: '#697770', cap: '#7e8677',
    mineral: '#8e8e77', damp: '#4c6965',
  },
  well: {
    void: '#101218', seam: '#211f24', foot: '#2d2a2a', dark: '#383435',
    shade: '#45403b', face: '#574b42', pale: '#685849', cap: '#7b6853',
    mineral: '#8b7459', damp: '#565c4e',
  },
};
const styles = Object.keys(STYLES);
const VARIANTS = 8;
const LIMESTONE_CACHE_LIMIT = 384;
const WALL_CACHE_LIMIT = 15 * VARIANTS + LIMESTONE_CACHE_LIMIT;
const atlas = new Map();
const limestoneCliffs = new Map();

// All edge polygons stay inside their original solid cell. Ground at the edge
// therefore remains readable, even in narrow passages and co-op closeups.
export function caveEdgeMask(x, y, openAt) {
  return (openAt(x, y - 1) ? NORTH : 0) |
    (openAt(x + 1, y) ? EAST : 0) |
    (openAt(x, y + 1) ? SOUTH : 0) |
    (openAt(x - 1, y) ? WEST : 0);
}

export function caveBackingMask(x, y, openAt) {
  return (!openAt(x, y - 1) && openAt(x, y - 2) ? NORTH : 0) |
    (!openAt(x + 1, y) && openAt(x + 2, y) ? EAST : 0) |
    (!openAt(x, y + 1) && openAt(x, y + 2) ? SOUTH : 0) |
    (!openAt(x - 1, y) && openAt(x - 2, y) ? WEST : 0);
}

function seedAt(seed, x, y) {
  let value = (seed | 0) ^ Math.imul(x + 61, 374761393) ^ Math.imul(y + 113, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return (value ^ (value >>> 16)) >>> 0;
}

function strata(seed, position, interval, layer) {
  const index = Math.floor(position / interval), t = position / interval - index;
  const a = seedAt(seed, index, layer) % 128, b = seedAt(seed, index + 1, layer) % 128;
  return (a + (b - a) * t) / 127;
}

function cliffSections(mask, backing, seed, tx, ty) {
  const sections = [];
  for (const side of [NORTH, EAST, SOUTH, WEST]) {
    if (!((mask | backing) & side)) continue;
    const far = !!(backing & side), horizontal = side === NORTH || side === SOUTH;
    const positive = side === SOUTH || side === EAST;
    const edge = (horizontal ? ty : tx) + (positive ? 1 : 0) + (far ? positive ? 1 : -1 : 0);
    const anchor = seedAt(seed, edge, side), start = (horizontal ? tx : ty) * TILE;
    const columns = [];
    for (let i = 0; i < TILE; i++) {
      const along = start + i, broad = strata(anchor, along, 67, 1), chip = strata(anchor, along, 9, 6);
      const bedding = strata(anchor, along, 29, 5), mineral = strata(anchor, along, 43, 4);
      const rise = side === SOUTH ? 42 : side === NORTH ? 11 : 26;
      const crest = Math.round(rise + broad * (side === NORTH ? 12 : 23) + chip * 4);
      const toe = 2 + Math.floor(chip * 4), lip = 9 + Math.floor(bedding * 8);
      const shelf = Math.round(crest * (.50 + bedding * .16));
      columns.push({along, crest, toe, lip, shelf, bedding, mineral});
    }
    sections.push({horizontal, positive, start:far ? TILE : 0, anchor, columns, side});
  }
  return sections;
}

function limestoneFace(section, col, depth, grain) {
  const {toe, lip, shelf, crest, bedding, mineral, along} = col;
  if (depth < toe) return depth < 1 || bedding > .65 ? '#202c31' : '#354349';
  if (depth >= crest - 2) return depth < crest - 1 ? '#2a3940' : '#1d2a33';

  // Fractures wander through the whole stone face and across tile boundaries.
  const drift = Math.floor(depth * (.10 + bedding * .42)) + Math.floor(strata(section.anchor, depth, 10, 9) * 5);
  const column = along - drift, joint = ((column % 44) + 44) % 44;
  const plane = seedAt(section.anchor, Math.floor(column / 44), 18) % 4;
  const lit = section.side !== EAST && plane > 0;
  if (joint < 2 && depth > toe + 2 && depth < crest - 4) return lit ? '#2c3b40' : '#253239';
  if (mineral > .74 && grain < 4 && depth > lip && depth < shelf + 5) return grain === 0 ? '#8d9380' : '#62796e';
  if (depth === shelf || depth === lip) {
    if (joint < 8 || grain < 8) return '#4a5b59';
    return lit ? depth === lip ? '#798778' : '#687e76' : '#596b65';
  }
  if (depth === shelf + 1 || depth === lip + 1) return '#313f45';
  if (depth < lip) return grain < 9 ? '#4e6664' : lit ? '#526462' : '#425458';
  if (depth < shelf) return grain < 10 ? '#475d5a' : lit ? '#5c7169' : '#435659';
  return grain < 9 ? '#3e5256' : lit ? '#425557' : '#36474d';
}

function paintLimestoneCliff(c, mask, backing, seed, tx, ty) {
  const sections = cliffSections(mask, backing, seed, tx, ty);
  const rock = STYLES.limestone;
  c.fillStyle = rock.void;
  c.fillRect(0, 0, TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    let last = rock.void, run = 0;
    for (let x = 0; x <= TILE; x++) {
      let color = rock.void;
      if (x < TILE) {
        let closest = 1.1;
        for (const section of sections) {
          const normal = section.horizontal ? y : x;
          const depth = (section.positive ? TILE - normal - 1 : normal) + section.start;
          const col = section.columns[section.horizontal ? x : y];
          const ratio = depth / col.crest;
          if (ratio >= closest || depth > col.crest) continue;
          closest = ratio;
          const grain = seedAt(seed, Math.floor((tx * TILE + x) / 2), Math.floor((ty * TILE + y) / 2)) % 128;
          color = limestoneFace(section, col, depth, grain);
        }
      }
      if (color === last) continue;
      if (last !== rock.void) {
        c.fillStyle = last;
        c.fillRect(run, y, x - run, 1);
      }
      last = color;
      run = x;
    }
  }
}

function tileCanvas() {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(TILE, TILE);
  if (typeof document === 'undefined') return null;
  const image = document.createElement('canvas');
  image.width = image.height = TILE;
  return image;
}

function wallPoint(side, across, depth) {
  switch (side) {
    case SOUTH: return {x: across, y: TILE - depth};
    case EAST: return {x: TILE - depth, y: across};
    case WEST: return {x: depth, y: across};
    default: return {x: across, y: depth};
  }
}

function paintFace(c, side, mask, variant, color) {
  const h = side === SOUTH ? (mask & NORTH ? 21 : 27) : side === NORTH ? 9 : 17;
  const seed = variant * 53 + side * 9;
  const jitter = (n, span) => seedAt(seed, n, 7) % span;
  const first=5+jitter(1,11),second=19+jitter(2,8);
  const poly = (points, shade) => pixelPolygon(c, points.map(([a, d]) => wallPoint(side, a, d)), shade);

  // A thick shoulder separates the exposed face from solid dark rock behind it.
  const rim=[[32,h-4],[27+jitter(3,4),h-2-jitter(4,5)],[22+jitter(4,4),h-jitter(5,6)],
    [17+jitter(6,3),h-3-jitter(7,4)],[12+jitter(8,4),h-jitter(9,5)],
    [8+jitter(10,4),h-1-jitter(11,5)],[4+jitter(12,3),h-2-jitter(13,4)],[0,h-4]];
  poly([[0,0],[32,0],...rim],color.dark);
  poly([[0,1],[32,1],...rim.map(([x,y])=>[x,y-3])],side===SOUTH?color.face:color.shade);

  // Three uneven connected stone planes. Their breaks stay coarse enough to
  // read at normal camera zoom, with strongest light on the upper-left lip.
  if (h > 10) {
    poly([[0,4],[first-2,3],[first+2,7],[first-1,h-7],
      [first-5,h-9],[0,h-9]], variant%3===1?color.face:color.pale);
    poly([[first,3],[second-4,4],[second,8],[second-4,h-7],
      [first+4,h-5],[first-1,8]], color.shade);
    poly([[second-2,1],[32,3],[32,h-9],[second+3,h-7],
      [second+2,8]],side===WEST||variant%4===0?color.face:color.pale);
    poly([[first-1,1],[first+1,1],[first+4,6],[first+2,10],
      [first+3,h-6],[first-1,h-9],[first+1,7]], color.seam);
    poly([[second-2,1],[second,1],[second+3,7],[second+1,11],
      [second+2,h-8],[second-2,h-10],[second+1,7]], color.dark);
    if (side === SOUTH) {
      const left = 3 + jitter(3, 5), right = 22 + jitter(4, 4);
      poly([[left,9],[left+8,10],[left+13,9],[left+17,12],[right+1,12],
        [right,14],[left+14,14],[left+9,12],[left,11]], color.damp);
      if (variant===3||variant===6) {
        poly([[left,h-10],[left+4,h-12],[left+11,h-12],[left+16,h-15],
          [left+23,h-15],[left+23,h-14],[left+17,h-14],[left+12,h-11],[left,h-9]], color.mineral);
      }
    }
  }

  // Walkable floor starts at depth zero. A continuous thin contact band and
  // broken bevel keep the stair-stepped silhouette legible at inside corners.
  poly([[0,0],[32,0],[32,2],[second,2],[second-2,3],[first,2],[0,3]], color.foot);
  poly([[0,3],[first-3,3],[first,4],[first-4,5],[0,5]], side === EAST ? color.shade : color.cap);
  poly([[second+2,2],[32,2],[32,4],[second+5,4]], color.pale);
}

function paintStone(c, mask, variant, color) {
  c.fillStyle = color.void;
  c.fillRect(0, 0, TILE, TILE);
  for (const side of [NORTH, WEST, EAST, SOUTH]) {
    if (mask & side) paintFace(c, side, mask, variant, color);
  }
}

function raster(mask, variant, style) {
  const key = (styles.indexOf(style) * 16 + mask) * VARIANTS + variant;
  let image = atlas.get(key);
  if (image) return image;
  image = tileCanvas();
  if (!image) return null;
  paintStone(image.getContext('2d'), mask, variant, STYLES[style]);
  atlas.set(key, image);
  return image;
}

export function drawCaveWallCell(c, x, y, size, mask, seed, tx, ty, style = 'limestone', backing = 0) {
  const color = STYLES[style];
  if (!mask && !backing) {
    c.fillStyle = color.void;
    c.fillRect(x, y, size, size);
    return;
  }
  const limestone = style === 'limestone';
  const variant = (seedAt(seed,tx,ty)>>>14)%VARIANTS;
  let image;
  if (limestone) {
    const key = [seed, tx, ty, mask, backing].join(':');
    image = limestoneCliffs.get(key);
    if (image) limestoneCliffs.delete(key);
    else {
      image = tileCanvas();
      if (image) paintLimestoneCliff(image.getContext('2d'), mask, backing, seed, tx, ty);
    }
    if (image) {
      if (limestoneCliffs.size >= LIMESTONE_CACHE_LIMIT) limestoneCliffs.delete(limestoneCliffs.keys().next().value);
      limestoneCliffs.set(key, image);
    }
  } else image = raster(mask, variant, style);
  if (image) {
    c.imageSmoothingEnabled = false;
    c.drawImage(image, x, y, size, size);
  } else {
    c.save();c.beginPath();c.rect(x,y,size,size);c.clip();
    c.translate(x,y);c.scale(size/TILE,size/TILE);
    if (limestone) paintLimestoneCliff(c, mask, backing, seed, tx, ty);
    else paintStone(c, mask, variant, color);
    c.restore();
  }
}

export function caveWallCacheStats() {
  return {surfaces: atlas.size + limestoneCliffs.size, limit: WALL_CACHE_LIMIT};
}

// The opt-in smooth-contour study paints the same bands from its distance
// field. Its authored wall sprites and pools still sit above this ground art.
export function cavernContourStone(x, y, distance, variation) {
  const tone = STYLES.limestone;
  if(distance>=57)return tone.void;
  const fault = Math.sin(x * .054 + y * .047) + Math.cos(x * .091 - y * .038);
  const bedding = Math.sin(x * .015 + y * .109) + variation * .64;
  if (distance < 3) return tone.foot;
  if (distance < 11 + fault * 2) return bedding > .62 ? tone.pale : tone.face;
  if (distance < 26 + fault * 3) return bedding > .56 ? tone.face : tone.shade;
  if (distance < 38 + fault * 5) return bedding > .45 ? tone.dark : tone.seam;
  if (distance < 51 + fault * 6) return tone.seam;
  return tone.void;
}
