import { MOONWALKER_SHOES } from './wildbound-desktop-items.mjs';
import { pointInsideNothingShape } from './wildbound-desktop-traversal.mjs';
import { drawTwilightWaterfall, drawTwilightWaterfallMist, twilightWaterfallDrop } from './wildbound-twilight-waterfall-art.mjs';
import { drawTwilightVeil } from './wildbound-twilight-veil-art.mjs';
import { drawTwilightMinimapRim } from './twilight-minimap-style.mjs';
import { isAstralSteed } from './broom-mount.mjs';

const bayTip = [6840, -6940];
const coastControl = [[480, -1900], [390, -4580], [690, -6300], [1750, -7150], [3580, -7620], [5320, -7450],
  bayTip, [7470, -7440], [8440, -7890], [9600, -7840], [10590, -8200], [12200, -8300], [14200, -8450],
  [15950, -8060], [16950, -7200], [17830, -5900], [17950, -3120], [18600, -1630], [18960, 1090], [18850, 3250],
  [19120, 5050], [19145, 8550], [18420, 9230], [16100, 9380], [14300, 9250], [11500, 9490],
  [9600, 9300], [7210, 9440], [5200, 9370], [2800, 9405], [1060, 8870], [260, 7560], [205, 5660], [86, 3780], [140, 1850]];

function offsetContour(points, distance) {
  return points.map(([x, y], i) => {
    const [px, py] = points[(i + points.length - 1) % points.length];
    const [nx, ny] = points[(i + 1) % points.length];
    const before = Math.hypot(x - px, y - py), after = Math.hypot(nx - x, ny - y);
    const outwardX = (y - py) / before + (ny - y) / after;
    const outwardY = (px - x) / before + (x - nx) / after;
    const scale = distance / Math.hypot(outwardX, outwardY);
    return [x + outwardX * scale, y + outwardY * scale];
  });
}

// Leave a full band of blue sea beyond each shore without moving the dry land or railway.
const seaControl = offsetContour(coastControl, 560);
const rim = seaControl.flatMap(([x, y], i) => {
  const [nx, ny] = seaControl[(i + 1) % seaControl.length];
  return [[x + (nx - x) * .18, y + (ny - y) * .18], [x + (nx - x) * .82, y + (ny - y) * .82]];
});
// Ease the north bay between the two straight runs. The waterfall and
// traversal boundary must follow the same curve as the foam.
const northBay = coastControl.indexOf(bayTip)*2-1;
const [west,a,b,east] = rim.slice(northBay-1,northBay+3);
const bayCurve = Array.from({length:21}, (_,i) => {
  const t=i/20, u=1-t;
  return a.map((v,k) => {
    const start=v+.32*(west[k]-v), end=b[k]+.8*(east[k]-b[k]);
    return u**3*start+3*u*u*t*v+3*u*t*t*b[k]+t**3*end;
  });
});
export const TWILIGHT_EDGE = [...rim.slice(0,northBay),...bayCurve,...rim.slice(northBay+2)];
const voidMargin = 440;
export const TWILIGHT_MAP_BOUNDS = Object.freeze({
  left: Math.floor(Math.min(...TWILIGHT_EDGE.map(([x]) => x)) - voidMargin),
  right: Math.ceil(Math.max(...TWILIGHT_EDGE.map(([x]) => x)) + voidMargin),
  top: Math.floor(Math.min(...TWILIGHT_EDGE.map(([, y]) => y)) - voidMargin),
  bottom: Math.ceil(Math.max(...TWILIGHT_EDGE.map(([, y]) => y)) + voidMargin),
});
const fogBands = [[48, '#374153'], [94, '#32374b'], [156, '#2b2f47'], [237, '#23283d'],
  [325, '#1b2137'], [440, '#151a30'], [560, '#10162a']].map(([distance, color]) => ({
  color, points: offsetContour(TWILIGHT_EDGE, distance),
})).reverse();
export const TWILIGHT_LIGHTHOUSE = { x: 9530, y: -7740 };
export const TWILIGHT_WING_BEACON_DISTANCE = 105;
export const TWILIGHT_MOONWALKER_RETURN_DISTANCE = 130;
export const TWILIGHT_MOONWALKER_SOFT_START=105,TWILIGHT_MOONWALKER_SOFT_LIMIT=155;
const HAZE_RETURN_DEPTH=137,HAZE_RETURN_AT=.46,HAZE_FADE_IN=.52;
const swimming = new WeakMap();
const falling = new WeakMap();
const ripples = new WeakMap();
const swimSettle = .42, dropTime = .48, returnTime = .66, fadeInTime = .38;
const segments = TWILIGHT_EDGE.map(([x, y], i) => {
  const [endX, endY] = TWILIGHT_EDGE[(i + 1) % TWILIGHT_EDGE.length];
  const dx = endX - x, dy = endY - y, length = Math.hypot(dx, dy);
  return { x, y, dx, dy, length, endX, endY, inwardX: -dy / length, inwardY: dx / length };
});
const vertexDrops = segments.map((line, i) => twilightWaterfallDrop(
  (line.inwardY + segments[(i - 1 + segments.length) % segments.length].inwardY) / 2,
));
for (const [i, line] of segments.entries()) {
  line.startDrop = vertexDrops[i];
  line.endDrop = vertexDrops[(i + 1) % vertexDrops.length];
}

function outerContour(distance) {
  return segments.flatMap((after, index) => {
    const before = segments[(index - 1 + segments.length) % segments.length];
    const bx = -before.inwardX, by = -before.inwardY;
    const ax = -after.inwardX, ay = -after.inwardY;
    const dot = bx * ax + by * ay;
    const turn = Math.atan2(bx * ay - by * ax, dot);
    if (turn <= 0) {
      // The two offset sides meet at concave corners. Convex corners follow
      // the rounded level set of distance to the intervening vertex.
      return [[after.x + (bx + ax) * distance / (1 + dot), after.y + (by + ay) * distance / (1 + dot)]];
    }
    const steps = Math.ceil(turn * distance / 7), start = Math.atan2(by, bx);
    return Array.from({ length: steps + 1 }, (_, step) => {
      const angle = start + turn * step / steps;
      return [after.x + Math.cos(angle) * distance, after.y + Math.sin(angle) * distance];
    });
  });
}

const flyingVeil = outerContour(TWILIGHT_WING_BEACON_DISTANCE);
const swimmingVeil = outerContour(TWILIGHT_MOONWALKER_RETURN_DISTANCE);

export function twilightVeilContour(viewer) {
  return !viewer?.broomMount && !viewer?.wingHover && (viewer?.equipment?.feet === MOONWALKER_SHOES || swimming.has(viewer))
    ? swimmingVeil : flyingVeil;
}

export function twilightEdgeSample(x, y) {
  let nearest = null, distance2 = Infinity;
  for (const line of segments) {
    const relativeX = x - line.x, relativeY = y - line.y;
    const t = Math.min(1, Math.max(0, (line.dx * relativeX + line.dy * relativeY) / line.length ** 2));
    const sampleX = line.x + line.dx * t, sampleY = line.y + line.dy * t;
    const next = (x - sampleX) ** 2 + (y - sampleY) ** 2;
    if (next < distance2) {
      distance2 = next;
      nearest = { x: sampleX, y: sampleY, inwardX: line.inwardX, inwardY: line.inwardY,
        drop: line.startDrop + (line.endDrop - line.startDrop) * t };
    }
  }
  return { ...nearest, signed: Math.sqrt(distance2) * (pointInsideNothingShape(TWILIGHT_EDGE, x, y) ? 1 : -1) };
}

export const TWILIGHT_WATERFALL = twilightEdgeSample(10970, 9700);
export function drawTwilightForeground(ctx, bounds, time) {
  drawTwilightWaterfallMist(ctx, bounds, time, segments);
}

export const twilightRipples = game => (ripples.get(game) || []).filter(ripple => game.time - ripple.at < .95);
export function twilightSwimRenderOffset(player) {
  const swim = swimming.get(player);
  return swim ? swim.edge.drop * Math.min(1, swim.age / swimSettle)**2 : 0;
}

export function twilightSwimPresentation(player) {
  const fall = falling.get(player);
  if (!fall) {const swim=swimming.get(player);return { offset: twilightSwimRenderOffset(player), alpha: 1-(swim?.haze||0)*.48, falling: !!swim&&swim.age<swimSettle };}
  if(fall.kind==='haze'){const returned=fall.elapsed>=HAZE_RETURN_AT;return {offset:returned?0:fall.offset,alpha:returned?Math.min(1,(fall.elapsed-HAZE_RETURN_AT)/HAZE_FADE_IN):fall.alpha*Math.max(0,1-fall.elapsed/.33),falling:false};}
  if (fall.elapsed >= returnTime) return { offset: 0, alpha: Math.min(1, (fall.elapsed - returnTime) / fadeInTime), falling: false };
  const progress = Math.min(1, fall.elapsed / dropTime);
  return { offset: fall.drop * progress ** 2 - fall.height * (1 - progress),
    alpha: Math.min(1, (1 - progress) * 2), falling: true };
}

function twilightOpenSea(game, player) {
  const design = game.trainTest?.design;
  return design?.wildLands && !design.activeRoom && !player.room && !player.nothingDesktop &&
    !player.trainRide && !player.vehicleId && !player.pirateRide && player.hp > 0;
}

export function twilightVoidSwimmer(game, player) {
  return swimming.has(player) && player.equipment?.feet === MOONWALKER_SHOES && player.swimming &&
    !player.broomMount && !player.wingHover && twilightOpenSea(game, player) && twilightEdgeSample(player.x, player.y).signed < 0;
}

export function clearTwilightVoidSwim(player) {
  swimming.delete(player);
  falling.delete(player);
}

export function twilightSafeSwimSpot(x, y) {
  const edge = twilightEdgeSample(x, y);
  for (const distance of [28, 40, 60, 86]) {
    const safe = { x: edge.x + edge.inwardX * distance, y: edge.y + edge.inwardY * distance };
    if (twilightEdgeSample(safe.x, safe.y).signed > 12) return safe;
  }
  return { x: edge.x + edge.inwardX * 100, y: edge.y + edge.inwardY * 100 };
}

function ripple(game, at) {
  const queue = twilightRipples(game);
  queue.push({ x: at.x, y: at.y, at: game.time, impact: !!at.impact });
  ripples.set(game, queue.slice(-10));
}

function landing(game, player, drop) {
  const at = { x: player.x, y: player.y + drop, impact: true };
  ripple(game, at);
  game.onSound?.('splash', at);
}

function stopAtWater(player) {
  Object.assign(player, { swimming: true, wingHover: false, jumpVelocity: 0, jumpHeight: 0, diveDepth: 0,
    underBridge: false, trainDeck: false, groundHeight: 0, trainGround: 0, trainVisualLift: 0,
    moving: false, walking: false, moveSpeed: 0, dashTime: 0, dashRecovery: 0, charge: 0, attack: 0 });
}

function returnToBlue(game, player, safe) {
  Object.assign(player, safe);
  stopAtWater(player);
  if (player.broomMount) player.broomMount.time = 0;
  ripple(game, player);
  game.onSound?.('portal', player);
}

export function tickTwilightFall(game, player, dt) {
  const fall = falling.get(player);
  if (!fall) return false;
  if (!twilightOpenSea(game, player)) { falling.delete(player); return false; }
  fall.elapsed += dt;
  if(fall.kind==='haze'){
    if(fall.elapsed>=HAZE_RETURN_AT&&!fall.returned){swimming.delete(player);returnToBlue(game,player,fall.safe);fall.returned=true;}
    if(fall.elapsed>=HAZE_RETURN_AT+HAZE_FADE_IN)falling.delete(player);
    return true;
  }
  if (fall.elapsed >= dropTime && !fall.splashed) {
    landing(game, player, fall.drop);
    fall.splashed = true;
  }
  if (fall.elapsed >= returnTime && !fall.returned) {
    returnToBlue(game, player, fall.safe);
    fall.returned = true;
  }
  if (fall.elapsed >= returnTime + fadeInTime) falling.delete(player);
  return true;
}

export function tickTwilightCrossing(game, p, previous, dt) {
  if (!twilightOpenSea(game, p)) return false;
  if (falling.has(p)) return true;
  const edge = twilightEdgeSample(p.x, p.y);
  if (edge.signed >= 0) {
    const swim=swimming.get(p);
    // Once over the drop, the blue surface is vertically above the swimmer.
    // Tangential movement is free, but cannot swim upstream through the lip.
    if(swim&&p.equipment?.feet===MOONWALKER_SHOES&&!p.wingHover&&!p.broomMount){p.x=edge.x-edge.inwardX*7;p.y=edge.y-edge.inwardY*7;p.swimming=true;p.jumpHeight=p.jumpVelocity=0;swim.edge=edge;return true;}
    swimming.delete(p);return false;
  }
  const flying = p.wingHover || p.broomMount && (!isAstralSteed(p) || p.jumpHeight > 0);
  if (flying) {
    swimming.delete(p);
    if (edge.signed > -TWILIGHT_WING_BEACON_DISTANCE) return false;
    returnToBlue(game, p, twilightSafeSwimSpot(p.x, p.y));
    return true;
  }
  if (p.equipment?.feet === MOONWALKER_SHOES) {
    const depth=-edge.signed;
    // The violet veil is a soft pressure field. The swimmer can enter it,
    // but inward resistance overtakes full swim speed near its far edge.
    // Only an impossible saved/teleported coordinate uses original rescue.
    if(depth>220){swimming.delete(p);returnToBlue(game,p,twilightSafeSwimSpot(p.x,p.y));return true;}
    if(depth>TWILIGHT_MOONWALKER_SOFT_START){
      const u=Math.max(0,Math.min(1,(depth-TWILIGHT_MOONWALKER_SOFT_START)/(TWILIGHT_MOONWALKER_SOFT_LIMIT-TWILIGHT_MOONWALKER_SOFT_START)));
      const speed=8*u+150*u*u,push=Math.max(Math.max(0,depth-TWILIGHT_MOONWALKER_SOFT_LIMIT),Math.min(depth-TWILIGHT_MOONWALKER_SOFT_START,speed*Math.min(.12,dt)));
      p.x+=edge.inwardX*push;p.y+=edge.inwardY*push;
    }
    let swim = swimming.get(p);
    if (!swim) {
      swim = { age: 0, edge };
      swimming.set(p, swim);
    }
    swim.haze=Math.max(0,Math.min(1,(depth-TWILIGHT_MOONWALKER_SOFT_START)/(HAZE_RETURN_DEPTH-TWILIGHT_MOONWALKER_SOFT_START)));
    if(depth>=HAZE_RETURN_DEPTH){falling.set(p,{kind:'haze',safe:twilightSafeSwimSpot(p.x,p.y),elapsed:0,alpha:1-swim.haze*.48,offset:twilightSwimRenderOffset(p)});stopAtWater(p);return true;}
    const before=swim.age;swim.age = Math.min(swimSettle, swim.age + dt);
    if(before<swimSettle&&swim.age>=swimSettle&&!swim.splashed){swim.splashed=true;landing(game,p,edge.drop);}
    swim.edge = edge;
    p.swimming = true;
    p.jumpHeight = p.jumpVelocity = 0;
    return false;
  }

  swimming.delete(p);
  const safe = twilightSafeSwimSpot(p.x, p.y);
  const height = Math.max(p.jumpHeight || 0, previous?.jumpHeight || 0, p.trainVisualLift || 0);
  falling.set(p, { safe, height, drop: Math.max(42, edge.drop + 32), elapsed: 0 });
  stopAtWater(p);
  return true;
}

function outline(ctx, points = TWILIGHT_EDGE) {
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

// A camera-relative gradient changes direction at every atlas tile. Use
// contours anchored to the same coastline across the entire capture.
let atlasFog;
function localVoidFog(ctx, bounds, nearest, time, atlas) {
 if(atlas){
  atlasFog??=Array.from({length:58},(_,i)=>{
   const d=570-i*10,t=d/570;
   const color=`rgb(${Math.round(52-39*t)},${Math.round(62-45*t)},${Math.round(85-49*t)})`;
   return {color,points:offsetContour(TWILIGHT_EDGE,d)};
  });
  ctx.fillStyle='#0d1124';
  ctx.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
  for(const {points,color} of atlasFog){
   ctx.beginPath();outline(ctx,points);ctx.fillStyle=color;ctx.fill();
  }
 }else{
  const glow = ctx.createLinearGradient(nearest.x, nearest.y,
    nearest.x - nearest.inwardX * 570, nearest.y - nearest.inwardY * 570);
  glow.addColorStop(0, '#343e55');
  glow.addColorStop(.24, '#2a304b');
  glow.addColorStop(.52, '#20243d');
  glow.addColorStop(.81, '#151a30');
  glow.addColorStop(1, '#0d1124');
  ctx.fillStyle = glow;
  ctx.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
 }
  const step = 196;
  for (let y = Math.floor((bounds.top - 100) / step) * step; y < bounds.bottom + 120; y += step) {
    for (let x = Math.floor((bounds.left - 190) / step) * step; x < bounds.right + 190; x += step) {
      const seed = Math.abs(Math.sin(x * .0187 + y * .0173) * 21582.31) % 1;
      if (seed < .35) continue;
      const radii = 92 + seed * 54;
      const drift = Math.sin(time * .16 + seed * 31) * 14;
      ctx.save();
      ctx.translate(x + seed * step + drift, y + seed * step * .7);
      ctx.rotate(-.28 + seed * .16);
      ctx.scale(1.7, .34);
      const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, radii);
      cloud.addColorStop(0, seed > .72 ? '#7778ac2b' : '#4d619734');
      cloud.addColorStop(.55, '#58609618');
      cloud.addColorStop(1, '#58609600');
      ctx.fillStyle = cloud;
      ctx.fillRect(-radii, -radii, radii * 2, radii * 2);
      ctx.restore();
    }
  }
}

export function drawTwilightBoundary(ctx, bounds, time, game, overview = false, viewer) {
  const middleX = (bounds.left + bounds.right) / 2, middleY = (bounds.top + bounds.bottom) / 2;
  const radius = Math.hypot(bounds.right - middleX, bounds.bottom - middleY);
  const nearest = twilightEdgeSample(middleX, middleY);
  if (nearest.signed > radius + 75) return;
  ctx.save();
  const ferry=game?.trainTest?.voidSkiff;
  if(!overview&&ferry?.claimed&&ferry.twilight===!!game.trainTest.activeTwilightReality&&!ferry.fading){
    const a=ferry.heading-Math.PI/2;
    ctx.beginPath();
    ctx.rect(bounds.left-2,bounds.top-2,bounds.right-bounds.left+4,bounds.bottom-bounds.top+4);
    ctx.ellipse(ferry.x+Math.cos(a)*62,ferry.y+Math.sin(a)*62,133,49,a,0,Math.PI*2);
    ctx.clip('evenodd');
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  outline(ctx);
  ctx.clip('evenodd');
  if (overview) {
    ctx.fillStyle = '#0d1124';
    ctx.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    for (const { color, points } of fogBands) {
      ctx.beginPath(); outline(ctx, points);
      ctx.fillStyle = color;
      ctx.fill();
    }
  } else {
    localVoidFog(ctx, bounds, nearest, time, game?.trainTest?.atlasCapture);
    const vivid=viewer&&twilightVoidSwimmer(game,viewer)?Math.max(0,Math.min(1,1-(viewer.breath??20)/20))**1.35:0;
    if(vivid>0){ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=vivid*.75;const color=ctx.createLinearGradient(nearest.x,nearest.y,nearest.x-nearest.inwardX*420,nearest.y-nearest.inwardY*420);color.addColorStop(0,'#225c9b');color.addColorStop(.42,'#61429a');color.addColorStop(1,'#321955');ctx.fillStyle=color;ctx.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);ctx.restore();}
  }
  {
    const step = overview ? 520 : 46;
    const starSize = overview ? 18 : 1;
    for (let y = Math.floor(bounds.top / step) * step; y < bounds.bottom; y += step) {
      for (let x = Math.floor(bounds.left / step) * step; x < bounds.right; x += step) {
        const value = Math.abs(Math.sin(x * .0153 + y * .0029) * 73417.398);
        const px = x + Math.floor(value % 1 * step * .8), py = y + Math.floor(value * 43 % 1 * step * .8);
        const band = Math.sin((x - y * 1.8) * .002 + Math.sin(y * .0029));
        ctx.globalAlpha = .27 + .28 * Math.max(0, band) + .29 * Math.max(0, Math.sin(time * .72 + value));
        ctx.fillStyle = value % 13 > 9 ? '#bde8ff' : '#e8ccff';
        ctx.fillRect(px, py, (value % 13 > 9 ? 1 : 2) * starSize, starSize);
        if (value % 13 < 2) ctx.fillRect(px + starSize, py - starSize, starSize, 3 * starSize);
        if(!overview&&value%11<2.8){const phase=(time*.32+value%1)%1,r=4+phase*12;ctx.globalAlpha=.15*(1-phase);ctx.fillStyle='#b7c8eb';ctx.fillRect(Math.round(px-r),Math.round(py+3+phase*3),Math.max(1,Math.round(r*.65)),1);ctx.fillRect(Math.round(px+r*.38),Math.round(py+3+phase*3),Math.max(1,Math.round(r*.65)),1);}
      }
    }
  }
  ctx.restore();
  if (overview) {
    ctx.beginPath();
    outline(ctx);
    ctx.lineWidth = 21;
    ctx.strokeStyle = '#93bec4';
    ctx.globalAlpha = .38 + Math.sin(time * 1.45) * .09;
    ctx.stroke();
  }
  if (!overview) {
    ctx.globalAlpha = 1;
    drawTwilightWaterfall(ctx, bounds, time, segments);
    drawTwilightVeil(ctx, bounds, time, twilightVeilContour(viewer));
    for(const p of game?.players||[]){const fall=falling.get(p);if(fall?.kind!=='haze'||!fall.returned)continue;const a=Math.max(0,1-(fall.elapsed-HAZE_RETURN_AT)/HAZE_FADE_IN),r=20+a*12;ctx.save();ctx.globalAlpha=a*.78;const glow=ctx.createRadialGradient(p.x,p.y-10,0,p.x,p.y-10,r);glow.addColorStop(0,'#baa0efb0');glow.addColorStop(.48,'#9568cd55');glow.addColorStop(1,'#744fa700');ctx.fillStyle=glow;ctx.fillRect(p.x-r,p.y-10-r,r*2,r*2);ctx.restore();}
    for (const point of twilightRipples(game)) {
      const age = game.time - point.at;
      const fade = 1 - age / .95, spread = point.impact ? 41 : 29;
      ctx.strokeStyle = '#c9dce4';
      for (let ring = 0; ring < (point.impact ? 3 : 1); ring++) {
        const progress = age - ring * .087;
        if (progress < 0) continue;
        ctx.globalAlpha = fade * (.78 - ring * .19);
        ctx.lineWidth = ring === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.ellipse(point.x, point.y + 1, 5 + progress * spread, 2 + progress * spread * .35, 0, .32 + ring, Math.PI * 2 - .24 + ring);
        ctx.stroke();
      }
      if (!point.impact || age > .56) continue;
      ctx.fillStyle = '#c9e9e9';
      ctx.globalAlpha = .8 * (1 - age / .56);
      for (let i = 0; i < 10; i++) {
        const angle = i * 2.39996, radius = 4 + age * (27 + i % 3 * 14);
        const rise = age * (.56 - age) * (125 + i % 3 * 119);
        const x = Math.round(point.x + Math.cos(angle) * radius), y = Math.round(point.y + Math.sin(angle) * radius * .35 - rise);
        ctx.fillRect(x, y, 1 + (i % 3 === 0 ? 1 : 0), 1);
      }
    }
    for (const player of game.players || []) {
      const drop = twilightSwimRenderOffset(player);
      if (drop < 8) continue;
      const waterY = player.y + drop, wave = (time * 1.7) % 1;
      ctx.globalAlpha = .54 * (1 - wave);
      ctx.strokeStyle = '#b2c8d9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(player.x, waterY + 2, 7 + wave * 15, 2 + wave * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function traceTwilightMapBorder(ctx, mapX, mapY) {
  ctx.beginPath();
  TWILIGHT_EDGE.forEach(([x, y], i) => i ? ctx.lineTo(mapX(x), mapY(y)) : ctx.moveTo(mapX(x), mapY(y)));
  ctx.closePath();
}

export function drawTwilightMapBorder(ctx, mapX, mapY, time, twilight = false) {
  ctx.save();
  traceTwilightMapBorder(ctx, mapX, mapY);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = twilight ? '#100d24' : '#11192c';
  ctx.globalAlpha = .9;
  ctx.stroke();
  ctx.lineWidth = .65;
  ctx.strokeStyle = twilight ? '#aa88f1' : '#b2d2de';
  ctx.globalAlpha = (twilight ? .78 : .49) + Math.sin(time * 1.45) * .1;
  traceTwilightMapBorder(ctx, mapX, mapY);
  ctx.stroke();
  ctx.globalAlpha = twilight ? .55 : .32;
  ctx.strokeStyle = twilight ? '#e9c1ff' : '#d2e2e8';
  ctx.lineWidth = .95;
  for (let i = 0; i < segments.length; i += 7) {
    const s = segments[i];
    const ripple = (time * .54 + i * .139) % 1;
    const to = Math.min(1, ripple + .19);
    ctx.beginPath();
    ctx.moveTo(mapX(s.x + s.dx * ripple), mapY(s.y + s.dy * ripple));
    ctx.lineTo(mapX(s.x + s.dx * to), mapY(s.y + s.dy * to));
    ctx.stroke();
  }
  ctx.restore();
  if(twilight)drawTwilightMinimapRim(ctx,TWILIGHT_EDGE.map(([x,y])=>[mapX(x),mapY(y)]),time);
}
