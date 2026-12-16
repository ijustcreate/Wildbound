import { pointInsideNothingShape } from './wildbound-desktop-traversal.mjs';
import { desertSandColor } from './desert-art.mjs';

const shoreline = [[7620, 790], [7490, -240], [7780, -955], [7920, -1540], [8430, -1990], [8910, -2340], [9300, -2420],
  [9680, -2190], [10070, -1940], [10420, -1730], [10560, -1180], [10910, -890], [10780, -330], [10440, 280],
  [9980, 660], [9370, 830], [8540, 920]];
// The two hand-marked woodland shoulders meet the existing mainland. Their
// northern tips taper into the desert instead of crossing its whole interior.
const woodlandShoulders = [
 [[5380,1070],[5760,790],[6480,754],[7080,724],[7410,458],[7740,25],[7970,-103],
  [8175,106],[8270,434],[8490,790],[8730,1007],[8560,1260],[8080,1490],[7480,1470],[6860,1320],[6140,1260]],
 [[9200,1380],[9390,1050],[9610,738],[9830,458],[10090,102],[10420,-465],
  [10660,-342],[10850,32],[10930,435],[11005,839],[10710,1140],[10120,1290],[9660,1390]],
];

export const NORTH_DESERT_BOUNDS = Object.freeze({ left: 7350, top: -2510, right: 11040, bottom: 1060 });
export const NORTH_DESERT_JOIN_BOUNDS = Object.freeze({ left: 5280, top: -545, right: 11100, bottom: 1590 });
export const NORTH_PYRAMID = Object.freeze({ x: 9070, y: -1700, halfWidth: 79, halfDepth: 42 });
export const NORTH_DESERT_ART_SEED = 42;

function roundedShape(points) {
  const shape = points.flatMap(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    return [[.82 * x + .18 * nextX, .82 * y + .18 * nextY], [.18 * x + .82 * nextX, .18 * y + .82 * nextY]];
  });
  const segments = shape.map(([x, y], i) => {
    const [nx, ny] = shape[(i + 1) % shape.length], dx = nx - x, dy = ny - y;
    return { x, y, dx, dy, reciprocal: 1 / (dx * dx + dy * dy) };
  });
  return { shape, segments };
}
const desertCoast = roundedShape(shoreline);
const forestShoulders = woodlandShoulders.map(roundedShape);
const outside = ({ left, top, right, bottom }, x, y, pad) => x < left - pad || x > right + pad || y < top - pad || y > bottom + pad;

function shapeMargin({ shape, segments }, x, y) {
  let nearest = Infinity;
  for (const { x: ax, y: ay, dx, dy, reciprocal } of segments) {
    const px = x - ax, py = y - ay, t = Math.max(0, Math.min(1, (px * dx + py * dy) * reciprocal));
    nearest = Math.min(nearest, (px - t * dx) ** 2 + (py - t * dy) ** 2);
  }
  return (pointInsideNothingShape(shape, x, y) ? 1 : -1) * Math.sqrt(nearest);
}

export function northDesertMargin(x, y, pad = 0) {
  if (outside(NORTH_DESERT_BOUNDS,x,y,pad)) return -Infinity;
  return shapeMargin(desertCoast,x,y)+11*Math.sin(x*.019+y*.013)+5*Math.sin(x*.035-y*.063);
}

export function northDesertWoodlandMargin(x,y,pad=0) {
  if(outside(NORTH_DESERT_JOIN_BOUNDS,x,y,pad))return -Infinity;
  const distance=Math.max(...forestShoulders.map(shape=>shapeMargin(shape,x,y)));
  return distance+17*Math.sin(x*.021+y*.015)+8*Math.sin(x*.043-y*.029);
}

export function northDesertLandMargin(x,y,pad=0) {
  return Math.max(northDesertMargin(x,y,pad),northDesertWoodlandMargin(x,y,pad));
}

export function northDesertBeachWidth(x,y) {
  return 147+19*Math.sin(x*.013-y*.022)+12*Math.sin(x*.033+y*.041);
}

export function northDesertBiome(x,y,desert=northDesertMargin(x,y),woodland=northDesertWoodlandMargin(x,y)) {
  if(woodland>=0)return 'forest';
  if(desert<0)return null;
  const shoreApron=660+117*Math.cos((x-8610)*.0017);
  return y<shoreApron&&woodland<-32&&desert<northDesertBeachWidth(x,y)?'beach':'desert';
}

export function northDesertPyramidBlocked(x, y, radius = 0) {
  const mark = NORTH_PYRAMID;
  return Math.abs(x - mark.x) / (mark.halfWidth + radius) + Math.abs(y - mark.y) / (mark.halfDepth + radius) < 1;
}

export function desertSandTone(x, y) {
  return desertSandColor(x, y, NORTH_DESERT_ART_SEED);
}

const polygon = (ctx, points, color) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
};

export function drawNorthDesertPyramid(ctx) {
  const { x, y, halfWidth: w, halfDepth: d } = NORTH_PYRAMID;
  ctx.save();
  ctx.translate(x, y);
  polygon(ctx, [[-w, 0], [-16, -d], [53, -18], [113, 9], [74, 33], [-16, 54]], '#92704b');
  polygon(ctx, [[-78, 0], [-30, -22], [0, -71], [35, -42], [77, 0], [0, 42]], '#735a47');
  polygon(ctx, [[0, -74], [-76, 0], [-39, 25], [0, 39]], '#c9a578');
  polygon(ctx, [[0, -74], [76, 0], [54, 15], [0, 39]], '#946e52');
  polygon(ctx, [[0, -74], [13, -57], [0, -52], [-14, -59]], '#e9c78e');
  polygon(ctx, [[-72, -3], [-45, -21], [-30, -32], [-24, -31], [-34, -17], [-16, -13], [-24, 3], [-33, 6],
    [-40, 16], [-33, 25], [-8, 34], [-2, 41], [-39, 29], [-58, 15]], '#af8a61');
  polygon(ctx, [[21, -16], [28, -15], [47, -2], [72, -1], [82, 5], [63, 17], [38, 28], [20, 29], [18, 25], [34, 15]], '#aa8056');
  const stepped = [16, 28, 42, 57, 69];
  for (let i = 0; i < stepped.length; i++) {
    const y = -67 + stepped[i];
    const left = -Math.round(stepped[i] * .83), right = Math.round(stepped[i] * .79);
    polygon(ctx, [[left, y], [-2, y + 23 + i], [right, y], [right, y + 2], [-2, y + 25 + i], [left, y + 2]], i % 2 ? '#85674c' : '#a8835c');
    ctx.fillStyle = '#d7b17c';
    ctx.fillRect(left + 7, y + 5, 3 + i, 1);
    ctx.fillStyle = '#795943';
    ctx.fillRect(right - 10, y + 7, 4, 1);
  }
  // Wind has rounded the sand against the lowest exposed masonry instead of
  // revealing a door or an intact foundation at the surface.
  polygon(ctx, [[-93, -5], [-72, 2], [-64, 9], [-37, 20], [-23, 30], [4, 37], [12, 42], [4, 51], [-35, 49], [-60, 29],
    [-81, 18], [-105, 13]], '#b49162');
  polygon(ctx, [[7, 38], [31, 28], [47, 26], [73, 7], [88, 3], [107, 16], [94, 28], [66, 38], [31, 47]], '#a98255');
  for (let i = 0; i < 26; i++) {
    const x = (i * 43 % 198) - 99, y = 24 + (i * 37 % 19);
    ctx.fillStyle = i % 4 ? '#b98f60' : '#deb77d';
    ctx.fillRect(x, y, 2 + i % 4, 1);
  }
  ctx.restore();
}
