import {pixelLine, pixelPolygon} from './pixel-shapes.mjs';

const CHUNK = 128;
const CACHE_LIMIT = 96;
const GEOMETRY_LIMIT = 512;
const NORTH = 1, EAST = 2, SOUTH = 4, WEST = 8;
const LITTLE_ENDIAN = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;
const atlas = new Map();
const slabs = new Map();
const STONE = {
  limestone: {base: [64, 74, 79], light: [1, 1, .9], shadow: '16,25,34'},
  well: {width: 54, height: 36, base: [62, 56, 53], light: [1, .86, .67], shadow: '24,22,27'},
};

function stoneHash(seed, x, y) {
  let bits = (seed | 0) ^ Math.imul(x + 149, 374761393) ^ Math.imul(y + 67, 668265263);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return (bits ^ (bits >>> 16)) >>> 0;
}

function siteAt(seed, x, y, rock) {
  const grain = stoneHash(seed, x, y);
  return {
    x: (x + .23 + (grain & 255) / 475) * rock.width,
    y: (y + .21 + ((grain >>> 8) & 255) / 447) * rock.height,
    grain,
  };
}

function tone(rock, lift, bias = 0) {
  const [r, g, b] = rock.base;
  const red = Math.round(r + lift * rock.light[0] + bias);
  const green = Math.round(g + lift * rock.light[1]);
  const blue = Math.round(b + lift * rock.light[2] - bias);
  return LITTLE_ENDIAN ? red | green << 8 | blue << 16 | 255 << 24 : red << 24 | green << 16 | blue << 8 | 255;
}

function ambient(seed, x, y) {
  // Broad, stationary light follows strata well past gameplay tile and raster boundaries.
  return Math.sin(x * .009 + y * .006 + (seed & 63)) * 6 +
    Math.sin(y * .020 - x * .004 + ((seed >>> 6) & 63)) * 4;
}

function clipSlab(points, a, b) {
  const nx = b.x - a.x, ny = b.y - a.y;
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const plane = p => (p.x - mx) * nx + (p.y - my) * ny;
  const clipped = [];
  for (let i = 0; i < points.length; i++) {
    const from = points[i], to = points[(i + 1) % points.length];
    const d0 = plane(from), d1 = plane(to);
    if (d0 <= 0) clipped.push(from);
    if ((d0 <= 0) !== (d1 <= 0)) {
      const t = d0 / (d0 - d1);
      clipped.push({x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t});
    }
  }
  return clipped;
}

function insetSlab(points, site, amount) {
  return points.map(p => {
    const dx = site.x - p.x, dy = site.y - p.y;
    const t = amount / Math.max(1, Math.hypot(dx, dy));
    return {x: p.x + dx * t, y: p.y + dy * t};
  });
}

function stratum(c, x, y, size, direction, rock, face, bias) {
  const points = [[-8,0],[-5,-2],[-2,-2],[0,-3],[4,-2],[7,-2],[8,0],[4,1],[2,3],[-2,2],[-6,2]];
  const shape = points.map(([u,v]) => ({x: x + u * size * direction, y: y + v * size + u * .15}));
  pixelPolygon(c, shape, tone(rock, face + 4, bias));
  const lip = shape[0], step = shape[1], end = shape[4];
  pixelLine(c, lip, step, tone(rock, face + 7, bias));
  pixelLine(c, step, end, tone(rock, face + 6, bias));
  pixelLine(c, shape[7], shape[9], tone(rock, face - 5, bias));
}

function slabAt(seed, ix, iy, rock) {
  const key = `${seed}:${rock.width}:${rock.height}:${ix}:${iy}`;
  const cached = slabs.get(key);
  if (cached) return cached;
  const site = siteAt(seed, ix, iy, rock);
  let points = [{x: site.x - rock.width, y: site.y - rock.height},
    {x: site.x + rock.width, y: site.y - rock.height},
    {x: site.x + rock.width, y: site.y + rock.height},
    {x: site.x - rock.width, y: site.y + rock.height}];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (dx || dy) points = clipSlab(points, site, siteAt(seed, ix + dx, iy + dy, rock));
  }
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const slab = {site, points, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys)};
  if (slabs.size >= GEOMETRY_LIMIT) slabs.delete(slabs.keys().next().value);
  slabs.set(key, slab);
  return slab;
}

function paintSlab(c, seed, ox, oy, ix, iy, width, height, rock) {
  const {site, points, left, right, top, bottom} = slabAt(seed, ix, iy, rock);
  // Off-raster slabs need no paint. Leave space for the chipped rim and its flecks.
  const margin = 12;
  if (right < ox - margin || left >= ox + width + margin || bottom < oy - margin || top >= oy + height + margin) return;
  // Pull alternating edges inward to break the regular joint into chipped stone.
  const locals = points.map(p => ({x: p.x - ox, y: p.y - oy}));
  const center = {...site, x: site.x - ox, y: site.y - oy};
  const rough = [];
  const {grain} = site;
  for (let i = 0; i < locals.length; i++) {
    const a = locals[i], b = locals[(i + 1) % locals.length];
    rough.push(a);
    if (Math.hypot(b.x - a.x, b.y - a.y) < 18) continue;
    const t = .32 + ((grain >>> (i % 6 * 4)) & 15) / 53;
    rough.push(...insetSlab([{x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t}], center, 4));
  }

  const light = ambient(seed, site.x, site.y), bias = ((grain >>> 26) & 3) - 1;
  const face = light + ((grain >>> 16) & 7) - 2;
  pixelPolygon(c, locals, tone(rock, light - 5, bias));
  const rim = insetSlab(rough, center, 1);
  pixelPolygon(c, rim, tone(rock, face - 8, bias));
  const planes = insetSlab(rough, center, 2.4);
  pixelPolygon(c, planes, tone(rock, face, bias));

  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    if (-dx + dy >= -9 || Math.hypot(dx, dy) < 11 || ((grain >>> (i % 16)) & 3) === 0) continue;
    pixelLine(c, a, {x: a.x + dx * .70, y: a.y + dy * .70}, tone(rock, face + 8, bias));
  }

  // A low relief plane and a break in its rock bed, with compact mineral flecks.
  const i = (grain >>> 22) % planes.length;
  const a = planes[i], b = planes[(i + 1) % planes.length];
  const chip = {x: (center.x + a.x + b.x) / 3, y: (center.y + a.y + b.y) / 3};
  const brokenFace = {x: (b.x * 3 + a.x) / 4 - 2, y: (b.y * 3 + a.y) / 4 + 2};
  pixelPolygon(c, [a, b, brokenFace, chip], tone(rock, face + (grain & 1 ? 3 : -3), bias));
  if ((grain & 7) !== 1) {
    const end = {x: center.x + (a.x - center.x) * .21, y: center.y + (a.y - center.y) * .21};
    const bend = {x: (chip.x + end.x) / 2 - ((grain & 3) + 2), y: (chip.y + end.y) / 2 + 2};
    pixelLine(c, a, chip, tone(rock, face - 6, bias));
    pixelLine(c, chip, bend, tone(rock, face - 6, bias));
    pixelLine(c, bend, end, tone(rock, face - 9, bias));
  }
  const direction = grain & 4 ? 1 : -1, scale = rock.height / 48;
  stratum(c, Math.round((chip.x + center.x * 2) / 3), Math.round((chip.y + center.y * 2) / 3), scale, direction, rock, face, bias);
  if ((grain & 3) !== 0) {
    const other = planes[(i + Math.floor(planes.length / 2)) % planes.length];
    const x = Math.round((other.x + center.x * 2) / 3), y = Math.round((other.y + center.y * 2) / 3);
    stratum(c, x, y, scale * .65, direction, rock, face - 2, bias);
  }
  const flecks = 7 + ((grain >>> 24) & 7);
  for (let n = 0; n < flecks; n++) {
    const bits = stoneHash(seed ^ grain, n, n + 71);
    const point = planes[bits % planes.length];
    const t = .25 + ((bits >>> 10) & 31) / 72;
    const x = Math.round(center.x + (point.x - center.x) * t);
    const y = Math.round(center.y + (point.y - center.y) * t);
    c.fillStyle = tone(rock, face + (n % 3 ? 6 : -7), bias);
    c.fillRect(x, y, n % 5 ? 2 : 3, 1);
    if (n % 5 === 0) {
      c.fillStyle = tone(rock, face - 6, bias);
      c.fillRect(x + 1, y + 1, 2, 1);
    }
  }
}

const beddingProfiles = [
  [[-12,1],[-10,-2],[-6,-3],[-4,-5],[3,-5],[7,-4],[11,-3],[13,-1],[10,2],[6,3],[3,4],[-5,4],[-9,3]],
  [[-13,1],[-10,-3],[-4,-3],[0,-5],[7,-4],[10,-2],[14,-1],[12,1],[7,3],[4,3],[1,5],[-7,4],[-11,3]],
  [[-10,2],[-8,-2],[-5,-3],[0,-3],[3,-5],[7,-4],[11,-2],[13,1],[10,2],[5,3],[2,4],[-4,4],[-7,3]],
];

function paintBrokenBedding(c, bits, rock, light, width, height, strong) {
  const form = beddingProfiles[(bits >>> 7) % beddingProfiles.length];
  const mirror = bits & 1 ? 1 : -1, tilt = ((bits >>> 4) % 7 - 3) * .11;
  const points = form.map(([u,v]) => ({x:u*width*mirror,y:(v+u*tilt)*height}));
  const bias = ((bits >>> 21) & 3) - 1;
  const face = light + ((bits >>> 12)&7) - 2;
  if (strong) {
    const depth = bits & 256 ? 2 : 3;
    pixelPolygon(c, points.map(p=>({x:p.x+1,y:p.y+depth})), tone(rock, face-12, bias));
  }
  pixelPolygon(c, points, tone(rock, strong ? face : light+2, bias));
  const a = points[1], b = points[2], notch = points[3], crown = points[4];
  if (strong) {
    const foot = points[9], lip = points[10], tail = points[11];
    const shelf = {x:(foot.x+tail.x)/2,y:(foot.y+tail.y)/2-2*height};
    pixelPolygon(c, [foot,lip,tail,shelf], tone(rock, face-6, bias));
    const front = {x:(a.x+crown.x)/2,y:(a.y+crown.y)/2+1.5*height};
    pixelPolygon(c, [a,b,notch,crown,front], tone(rock, face+5, bias));
  }
  if (strong && (bits & 31) < 13) {
    // A calcite vein follows a short fracture, with a break halfway along it.
    const seam = tone(rock, face+9, 5);
    const hook = {x:b.x*.5,y:-1};
    const end = {x:3*mirror,y:1};
    pixelLine(c,b,hook,seam);
    pixelLine(c,{x:hook.x+2*mirror,y:hook.y+1},end,seam);
  } else if (strong) {
    pixelLine(c,a,b,tone(rock,face+6,bias));
    pixelLine(c,b,notch,tone(rock,face+4,bias));
  }
}

function paintLimestone(c, seed, ox, oy, width, height, rock) {
  c.fillStyle = tone(rock, -3);
  c.fillRect(0, 0, width, height);
  const left=Math.floor(ox/43)-2,right=Math.floor((ox+width)/43)+2;
  const top=Math.floor(oy/29)-2,bottom=Math.floor((oy+height)/29)+2;
  // Rasterize at the stone's own origin, so identical scanline edge ties are
  // resolved before offsetting into either a cached chunk or a direct crop.
  let localX=0,localY=0;
  const pen={
    set fillStyle(color){c.fillStyle=color;},
    fillRect(x,y,w,h){c.fillRect(localX+x,localY+y,w,h);},
  };
  function stamp(x,y,bits,light,w,h,strong){
    localX=x-ox;localY=y-oy;
    paintBrokenBedding(pen,bits,rock,light,w,h,strong);
  }

  // Worn sheets under the higher rubble have no outlined joints.
  for(let iy=top;iy<=bottom;iy++)for(let ix=left;ix<=right;ix++){
    const bits=stoneHash(seed^59147,ix,iy);
    const x=ix*43+(iy&1)*14+((bits&31)-15),y=iy*29+((bits>>>8)&15)-7;
    if(x<ox-51||x>ox+width+51||y<oy-31||y>oy+height+31)continue;
    const level=ambient(seed,x,y)*.62;
    stamp(x,y,bits,level,2.6+((bits>>>17)&7)*.16,2.2+((bits>>>24)&7)*.13,false);
  }

  for(let iy=top;iy<=bottom;iy++)for(let ix=left;ix<=right;ix++){
    const bits=stoneHash(seed,ix,iy);
    const x=ix*43+(iy&1)*11+(bits&31)-15,y=iy*29+((bits>>>9)&15)-7;
    if(x<ox-46||x>ox+width+46||y<oy-23||y>oy+height+23)continue;
    const level=ambient(seed,x,y),scale=.75+((bits>>>16)&15)*.072;
    stamp(x,y,bits,level,scale,.62+((bits>>>23)&7)*.12,true);

    if((bits&7)<4){
      const dx=7+((bits>>>14)&15),dy=6+((bits>>>18)&7),direction=bits&1?1:-1;
      stamp(x+dx*direction,y+dy,bits>>>3,level-3,.49,.57,true);
    }

    // Detached chips are limited to short runs near a break in the bedding.
    const flecks = 3+((bits>>>28)&3);
    for(let i=0;i<flecks;i++){
      const chip=stoneHash(seed^bits,i,41);
      const px=x-ox+(chip&31)-13,py=y-oy+4+((chip>>>7)&11);
      c.fillStyle=tone(rock,level+(chip&64?8:-8),(chip>>>16)&1);
      c.fillRect(px,py,1+((chip>>>12)&1),1);
      if((chip&56)===0)c.fillRect(px+1,py+1,2,1);
    }
  }
}

function paintGround(c, seed, ox, oy, width, height, rock) {
  if (rock === STONE.limestone) { paintLimestone(c, seed, ox, oy, width, height, rock); return; }
  c.fillStyle = tone(rock, -5);
  c.fillRect(0, 0, width, height);
  const left = Math.floor(ox / rock.width) - 1, right = Math.floor((ox + width) / rock.width) + 1;
  const top = Math.floor(oy / rock.height) - 1, bottom = Math.floor((oy + height) / rock.height) + 1;
  for (let iy = top; iy <= bottom; iy++) for (let ix = left; ix <= right; ix++) {
    paintSlab(c, seed, ox, oy, ix, iy, width, height, rock);
  }
}

function paintRaster(context, seed, ox, oy, rock) {
  const frame = context.createImageData(CHUNK, CHUNK);
  const pixels = new Uint32Array(frame.data.buffer);
  // The shared pixel shapes emit integer rectangles and scanline spans. Draw
  // them in memory so a cold raster does one canvas upload instead of many draws.
  const pen = {
    fillStyle: 0,
    fillRect(x, y, width, height) {
      const left = Math.max(0, x), right = Math.min(CHUNK, x + width);
      const top = Math.max(0, y), bottom = Math.min(CHUNK, y + height);
      if (left >= right) return;
      for (let row = top; row < bottom; row++) pixels.fill(this.fillStyle, row * CHUNK + left, row * CHUNK + right);
    },
  };
  paintGround(pen, seed, ox, oy, CHUNK, CHUNK, rock);
  context.putImageData(frame, 0, 0);
}

function paintDirect(context, seed, ox, oy, size, rock) {
  const pen = {
    set fillStyle(color) {
      const r = LITTLE_ENDIAN ? color & 255 : color >>> 24;
      const g = (color >>> (LITTLE_ENDIAN ? 8 : 16)) & 255;
      const b = (color >>> (LITTLE_ENDIAN ? 16 : 8)) & 255;
      context.fillStyle = `rgb(${r},${g},${b})`;
    },
    fillRect(x, y, width, height) { context.fillRect(x, y, width, height); },
  };
  paintGround(pen, seed, ox, oy, size, size, rock);
}

function raster(seed, cx, cy, material) {
  const key = `${material}:${seed}:${cx}:${cy}`;
  if (atlas.has(key)) return atlas.get(key);
  let image;
  if (typeof OffscreenCanvas !== 'undefined') image = new OffscreenCanvas(CHUNK, CHUNK);
  else if (typeof document !== 'undefined') {
    image = document.createElement('canvas');
    image.width = image.height = CHUNK;
  } else return null;
  paintRaster(image.getContext('2d'), seed, cx * CHUNK, cy * CHUNK, STONE[material]);
  if (atlas.size >= CACHE_LIMIT) atlas.delete(atlas.keys().next().value);
  atlas.set(key, image);
  return image;
}

export function caveFloorEdges(tx, ty, openAt) {
  const north = openAt(tx, ty - 1), east = openAt(tx + 1, ty);
  const south = openAt(tx, ty + 1), west = openAt(tx - 1, ty);
  const mask = (north ? 0 : NORTH) | (east ? 0 : EAST) | (south ? 0 : SOUTH) | (west ? 0 : WEST);
  const hallway = !north && (!south || !openAt(tx, ty + 2)) ||
    !south && !openAt(tx, ty - 2) || !east && (!west || !openAt(tx - 2, ty)) ||
    !west && !openAt(tx + 2, ty);
  return {mask, hallway};
}

// Preserve the order of every translucent fill. Caching a flattened
// bitmap here would round overlapping edge colors differently.
const shadePlans=new Map();
function limestonePlan(size,mask,hallway,rock,seed,wx,wy){
  const key=[size,mask,hallway,rock.shadow,seed,wx,wy].join(':');
  let plan=shadePlans.get(key);
  if(plan)return plan;
  plan=[];
  const x=0,y=0,rect=(left,top,w,h)=>plan.push({color,left,top,w,h});
  let color;
  const maxDepth = hallway ? Math.ceil(size*.28) : Math.ceil(size*.43);
  for(const side of [NORTH,EAST,SOUTH,WEST]){
    if(!(mask&side))continue;
    const vertical=side===EAST||side===WEST;
    const fixed=vertical?wx+(side===EAST?size:0):wy+(side===SOUTH?size:0);
    const origin=vertical?wy:wx;
    for(let start=0;start<size;){
      const along=origin+start,span=Math.min(size-start,5-((along%5)+5)%5);
      const bits=stoneHash(seed^side,Math.floor(along/5),fixed);
      const depth=Math.max(2,maxDepth-((bits>>>4)&7));
      for(const [reach,alpha] of [[depth,.10],[Math.ceil(depth*.69),.12],[Math.ceil(depth*.32),.21]]){
        color=`rgba(${rock.shadow},${alpha})`;
        if(vertical)rect(side===EAST?x+size-reach:x,y+start,reach,span);
        else rect(x+start,side===SOUTH?y+size-reach:y,span,reach);
      }
      if(span>=3&&!(bits&3)){
        color='#87938955';
        if(vertical)rect(side===EAST?x+size-3:x+2,y+start+1,1,span-2);
        else rect(x+start+1,side===SOUTH?y+size-3:y+2,span-2,1);
      }
      start+=span;
    }
  }
  if(shadePlans.size>=512)shadePlans.delete(shadePlans.keys().next().value);
  shadePlans.set(key,plan);
  return plan;
}
function contactShade(c, x, y, size, {mask, hallway}, rock, seed, wx, wy) {
  if(rock===STONE.limestone){
    for(const r of limestonePlan(size,mask,hallway,rock,seed,wx,wy)){
      c.fillStyle=r.color;
      c.fillRect(x+r.left,y+r.top,r.w,r.h);
    }
    return;
  }
  const depth = hallway ? Math.ceil(size / 11) : Math.ceil(size / 7);
  for (const [width, opacity] of [[depth, .10], [2, .16], [1, .14]]) {
    c.fillStyle = `rgba(${rock.shadow},${opacity})`;
    if (mask & NORTH) c.fillRect(x, y, size, width);
    if (mask & EAST) c.fillRect(x + size - width, y, width, size);
    if (mask & SOUTH) c.fillRect(x, y + size - width, size, width);
    if (mask & WEST) c.fillRect(x, y, width, size);
  }
}

export function drawCaveFloorCell(c, x, y, size, seed, tx, ty, edges = null, material = 'limestone') {
  const wx = tx * size, wy = ty * size, cx = Math.floor(wx / CHUNK), cy = Math.floor(wy / CHUNK);
  const rasterX = wx - cx * CHUNK, rasterY = wy - cy * CHUNK;
  const rock = STONE[material], image = raster(seed, cx, cy, material);
  if (image && rasterX + size <= CHUNK && rasterY + size <= CHUNK) {
    c.imageSmoothingEnabled = false;
    c.drawImage(image, rasterX, rasterY, size, size, x, y, size, size);
  } else {
    c.save(); c.beginPath(); c.rect(x, y, size, size); c.clip(); c.translate(x, y);
    paintDirect(c, seed, wx, wy, size, rock);
    c.restore();
  }
  if (edges?.mask) contactShade(c, x, y, size, edges, rock, seed, wx, wy);
}

export function caveFloorCacheStats() {
  return {surfaces: atlas.size, limit: CACHE_LIMIT};
}

const poolBanks = new Map();
const POOL_BANK_LIMIT = 192;
const wetCaveTile = kind => kind === 'water' || kind === 'shallow';
const smoothPair = t => t*t*(3-2*t);

function poolBankColor(px, py, wx, wy, wet, seed) {
  // Interpolate neighboring wet tile centers, then contract the bank inside
  // the real wet cells. The curved inset leaves wet-looking limestone showing.
  const sx=px<16?0:1,sy=py<16?0:1;
  const u=smoothPair((px+16)%32/32),v=smoothPair((py+16)%32/32);
  const i=sy*3+sx;
  const a=wet[i]*(1-u)+wet[i+1]*u,b=wet[i+3]*(1-u)+wet[i+4]*u;
  const narrow=(a*(1-v)+b*v)+Math.sin(wx*.14+wy*.092)*.039+Math.sin(wx*.31-wy*.28)*.024;
  if(narrow<.504)return '';
  if(narrow<.574)return '#263d4199';

  let distance=38;
  for(let j=0;j<9;j++){
    if(wet[j])continue;
    const x=(j%3-1)*32,y=(Math.floor(j/3)-1)*32;
    const dx=Math.max(x-px,0,px-x-32),dy=Math.max(y-py,0,py-y-32);
    distance=Math.min(distance,Math.hypot(dx,dy));
  }
  const depth=Math.min(1,Math.max(0,(distance-3)/29)),shore=1-depth;
  const ripple=wy+3*Math.sin(wx*.085),waveRow=Math.floor(ripple/14);
  const wave=ripple-waveRow*14<2&&Math.sin(wx*.25+waveRow*2.51)>.42?9:0;
  const mineral=Math.sin(wx*.141+wy*.167+(seed&31))*2.5+Math.sin(wx*.53-wy*.11)*1.6;
  const rim=narrow<.65?6:0;
  const lift=Math.round((wave+mineral+rim)/2)*2;
  return `rgb(${25+Math.floor(24*shore)+lift},${49+Math.floor(33*shore)+lift},${64+Math.floor(28*shore)+lift})`;
}

function paintPoolBank(c,seed,tx,ty,wet) {
  for(let py=0;py<32;py+=2){
    let start=0,prev='';
    for(let px=0;px<=32;px+=2){
      const color=px===32?'':poolBankColor(px+1,py+1,tx*32+px+1,ty*32+py+1,wet,seed);
      if(color===prev)continue;
      if(prev){c.fillStyle=prev;c.fillRect(start,py,px-start,2);}
      start=px;prev=color;
    }
  }
}

export function drawCavePoolCell(c,x,y,seed,tx,ty,terrainAt) {
  drawCaveFloorCell(c,x,y,32,seed,tx,ty);
  const wet=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)wet.push(Number(wetCaveTile(terrainAt(tx+dx,ty+dy))));
  const key=`${seed}:${tx}:${ty}:${wet.join('')}`;
  let image=poolBanks.get(key);
  if(!image){
    if(typeof OffscreenCanvas!=='undefined')image=new OffscreenCanvas(32,32);
    else if(typeof document!=='undefined'){
      image=document.createElement('canvas');image.width=image.height=32;
    }else{
      c.save();c.translate(x,y);paintPoolBank(c,seed,tx,ty,wet);c.restore();return;
    }
    paintPoolBank(image.getContext('2d'),seed,tx,ty,wet);
    if(poolBanks.size>=POOL_BANK_LIMIT)poolBanks.delete(poolBanks.keys().next().value);
    poolBanks.set(key,image);
  }
  c.imageSmoothingEnabled=false;
  c.drawImage(image,x,y);
}
