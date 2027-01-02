import {TUNNEL_LIBRARY_SHELVES,tunnelShelfFootprint} from './tunnel-library-layout.mjs';
import { drawHogwartsTunnelArtwork, drawTunnelSubjects } from './hogwarts-tunnel-art.mjs';
import {TUNNEL_LIBRARY_HEARTH} from './tunnel-library-hearth.mjs';

const LEFT = 144;
const RIGHT = 2160;
const BOTTOM = 720;
const SCALE = 1.5;
const STEP = 2;
const FLOOR = 1;
const WATER = 2;
const BRIDGE = 3;
const BLOCKED = 4;
const SHALLOWS = 5;

const toWorld = (x, y) => Object.freeze({x: (x - LEFT) * SCALE, y: y * SCALE});
const entrance = (x, y, sx, sy) => Object.freeze({...toWorld(x, y), spawn: toWorld(sx, sy)});

export const HOGWARTS_TUNNEL = Object.freeze({
  width: (RIGHT - LEFT) * SCALE,
  height: BOTTOM * SCALE,
  hearths: Object.freeze([TUNNEL_LIBRARY_HEARTH]),
  entrances: Object.freeze({
    shack: entrance(279, 232, 301, 272),
    castle: entrance(2076, 309, 2038, 370),
  }),
});

// Coordinates follow the supplied tunnel plan from the Shack on the west to the castle on the east.
const routes = [
  [[279,232,39],[268,267,43],[305,273,34],[339,294,35],[375,354,35],[420,373,36],
    [474,355,34],[508,361,32],[546,392,38],[602,409,37],[651,392,40],[681,366,37],
    [716,315,37],[761,274,33],[818,257,38],[876,249,38],[917,228,33],[945,180,29]],
  [[547,402,36],[529,456,30],[493,512,30],[491,552,34],[518,595,36],[558,614,36],
    [593,602,34],[638,557,35],[690,525,36],[731,500,35],[779,493,34]],
  [[1141,481,37],[1187,434,35],[1241,422,34],[1284,421,35],[1332,387,34],[1363,347,34],
    [1374,310,38],[1354,274,34],[1307,234,39],[1262,211,35],[1222,168,36],[1175,143,34],
    [1124,133,29],[1074,121,30],[1026,132,33],[983,150,33],[945,180,31]],
  [[1370,316,38],[1417,326,36],[1470,317,31],[1511,288,33],[1541,240,33]],
  [[1149,459,51],[1147,503,45],[1144,542,39],[1184,591,39],[1234,615,36],
    [1271,618,37],[1317,584,37],[1358,560,34],[1414,545,38],[1466,553,37],
    [1512,581,34],[1579,608,34],[1626,615,40],[1673,603,36],[1709,576,36],
    [1732,529,39],[1776,481,41],[1833,452,36],[1901,429,40],[1963,414,39],
    [2008,396,35],[2038,370,34],[2064,345,36],[2076,309,44]],
  [[632,388,29],[625,345,25],[622,289,26],[608,253,32]],
  [[1456,551,38],[1477,507,42],[1525,485,43],[1576,506,40],[1614,546,38],[1657,593,36]],
];

const rooms = [
  [280,254,75,62], [609,209,134,108], [1088,195,166,117],
  [1546,193,131,122], [1517,515,126,63], [2046,350,89,57],
];

const pools = [
  [887,548,122,152], [972,574,131,132], [1015,616,85,68], [1072,575,50,83],
];

const rootPools = [
  [1083,235,109,70], [1122,268,86,61], [1173,214,53,41],
];

const bridge = [
  [756,494,26],[795,499,24],[837,513,22],[878,520,22],[923,518,23],
  [968,509,23],[1010,491,24],[1055,481,26],[1103,474,30],[1150,465,29],
];

// Footprints of the standing fixtures that intrude into the floor silhouette.
const blockers = [
  [1187,431,19,4], // Falls bell on the east landing
  [581,383,17,6],
  [533,183,9,9],[573,147,10,9],[643,146,10,9],[685,179,10,8],
  [1201,173,14,13],
  [1588,548,23,15],[1692,477,13,10],[1751,436,12,10],[1815,398,12,10],
  [1880,372,12,10],[1944,361,12,10],[2007,348,12,10],
];

const gridWidth = (RIGHT - LEFT) / STEP;
const gridHeight = BOTTOM / STEP;
let terrain;

function paintShape(cells, kind, left, top, right, bottom, contains) {
  const startX = Math.max(0, Math.floor((left - LEFT) / STEP));
  const startY = Math.max(0, Math.floor(top / STEP));
  const endX = Math.min(gridWidth, Math.ceil((right - LEFT) / STEP));
  const endY = Math.min(gridHeight, Math.ceil(bottom / STEP));
  for (let row = startY; row < endY; row++) {
    for (let col = startX; col < endX; col++) {
      const x = LEFT + (col + .5) * STEP, y = (row + .5) * STEP;
      if (contains(x, y)) cells[row * gridWidth + col] = kind;
    }
  }
}

function paintEllipse(cells, kind, [cx, cy, rx, ry]) {
  paintShape(cells, kind, cx-rx, cy-ry, cx+rx, cy+ry,
    (x, y) => ((x-cx)/rx)**2 + ((y-cy)/ry)**2 <= 1);
}

function paintRoute(cells, kind, route) {
  for (let i = 1; i < route.length; i++) {
    const [x1, y1, r1] = route[i-1], [x2, y2, r2] = route[i];
    const dx = x2-x1, dy = y2-y1, lengthSquared = dx*dx + dy*dy;
    paintShape(cells, kind, Math.min(x1-r1,x2-r2), Math.min(y1-r1,y2-r2),
      Math.max(x1+r1,x2+r2), Math.max(y1+r1,y2+r2), (x, y) => {
        const t = Math.max(0, Math.min(1, ((x-x1)*dx + (y-y1)*dy) / lengthSquared));
        return (x-x1-t*dx)**2 + (y-y1-t*dy)**2 <= (r1+(r2-r1)*t)**2;
      });
  }
}

function map() {
  if (terrain) return terrain;
  const cells = new Uint8Array(gridWidth * gridHeight);
  for (const room of rooms) paintEllipse(cells, FLOOR, room);
  for (const route of routes) paintRoute(cells, FLOOR, route);
  for (const pool of pools) paintEllipse(cells, WATER, pool);
  for (const pool of rootPools) paintEllipse(cells, SHALLOWS, pool);
  paintRoute(cells, BRIDGE, bridge);
  for (const blocker of blockers) paintEllipse(cells, BLOCKED, blocker);
  for(const s of TUNNEL_LIBRARY_SHELVES){
    const a=s.y,b=s.y+s.slope*s.w;
    paintShape(cells,BLOCKED,s.x-2,Math.min(a,b)-9,s.x+s.w+3,Math.max(a,b)+3,(x,y)=>{
      const col=Math.floor((x-LEFT)/STEP),row=Math.floor(y/STEP);
      return cells[row*gridWidth+col]===FLOOR&&tunnelShelfFootprint(s,x,y);
    });
  }
  terrain = cells;
  return cells;
}

function at(cells, col, row) {
  if (col < 0 || row < 0 || col >= gridWidth || row >= gridHeight) return 0;
  return cells[row * gridWidth + col];
}

function terrainAt(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
  const cellSize = STEP*SCALE;
  return at(map(), Math.floor(x/cellSize), Math.floor(y/cellSize));
}

export const hogwartsTunnelOnBridge = (x,y) => terrainAt(x,y) === BRIDGE;

export function hogwartsTunnelSurface(x,y){
  const kind=terrainAt(x,y);
  return kind===SHALLOWS?'shallow':kind===WATER?'water':'grass';
}

export function hogwartsTunnelAcousticBlocked(x1,y1,x2,y2) {
  const dx=x2-x1,dy=y2-y1,segments=Math.ceil(Math.hypot(dx,dy)/(STEP*SCALE));
  for (let i=1;i<segments;i++) if (!terrainAt(x1+dx*i/segments,y1+dy*i/segments)) return true;
  return false;
}

export function hogwartsTunnelWalkable(x, y, radius = 0) {
  const walkableAt = (wx, wy) => {
    const kind = terrainAt(wx,wy);
    return kind === FLOOR || kind === BRIDGE || kind === SHALLOWS;
  };
  if (!walkableAt(x, y)) return false;
  if (radius <= 0) return true;
  const diagonal = radius * Math.SQRT1_2;
  return walkableAt(x-radius,y) && walkableAt(x+radius,y) && walkableAt(x,y-radius) && walkableAt(x,y+radius) &&
    walkableAt(x-diagonal,y-diagonal) && walkableAt(x+diagonal,y-diagonal) &&
    walkableAt(x-diagonal,y+diagonal) && walkableAt(x+diagonal,y+diagonal);
}

export function drawHogwartsTunnelGround(ctx, time = 0, bounds, pawState) {
  drawHogwartsTunnelArtwork(ctx, {
    gridWidth, gridHeight, step: STEP, left: LEFT, scale: SCALE, cells: map(), routes, bridge, time, bounds,pawState,
    floor: FLOOR, water: WATER, shallows: SHALLOWS, blocked: BLOCKED,
  });
}

export function hogwartsTunnelSubjects(time = 0, bounds) {
  return drawTunnelSubjects(time, LEFT, SCALE, bridge, bounds);
}

let minimap;
export function drawHogwartsTunnelMinimap(ctx) {
  if (!minimap) {
    minimap = document.createElement('canvas');
    minimap.width = gridWidth;
    minimap.height = gridHeight;
    const pen = minimap.getContext('2d'), image = pen.createImageData(gridWidth, gridHeight);
    const palette = [[15,17,27],[139,120,102],[25,101,110],[205,155,94],[139,120,102],[43,123,124]];
    const cells = map();
    for (let i = 0; i < cells.length; i++) {
      const [r,g,b] = palette[cells[i]];
      image.data.set([r,g,b,255], i*4);
    }
    pen.putImageData(image, 0, 0);
  }
  ctx.drawImage(minimap, 0, 0, HOGWARTS_TUNNEL.width, HOGWARTS_TUNNEL.height);
}
