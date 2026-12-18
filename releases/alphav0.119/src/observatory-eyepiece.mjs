import {drawAtlasLayer} from './observatory-atlas.mjs';
import {drawMeteor} from './observatory-meteors.mjs';
import {pixelLine} from './pixel-shapes.mjs';
import {paintObservatoryHorizon} from './observatory-horizon-art.mjs';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const INK = '#10141c';
const buffers = new WeakMap();
const scenes = new WeakMap();
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const lerp = (from, to, amount) => from + (to - from) * amount;
const smoothstep = (min, max, value) => {
  const t = clamp((value - min) / (max - min));
  return t * t * (3 - 2 * t);
};
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const rgb = (a, b, amount) => a.map((v, i) => Math.round(lerp(v, b[i], amount)));
const color = v => `rgb(${v.join(',')})`;

function direction(az, alt) {
  const a = az * DEG, h = alt * DEG, c = Math.cos(h);
  return {x: Math.sin(a) * c, y: Math.cos(a) * c, z: Math.sin(h)};
}

export function makeEyepieceProjection(az, alt, fov) {
  alt = clamp(alt, 0, 90);
  const bearing = az * DEG, height = alt * DEG;
  const forward = direction(az, alt);
  const right = {x: Math.cos(bearing), y: -Math.sin(bearing), z: 0};
  const up = {x: -Math.sin(bearing) * Math.sin(height), y: -Math.cos(bearing) * Math.sin(height), z: Math.cos(height)};
  const tangent = Math.tan(clamp(fov, 4, 125) * DEG / 2);
  function point(vector) {
    const depth = dot(vector, forward);
    if (depth <= .0001) return null;
    const scale = depth * tangent;
    return {x: dot(vector, right) / scale, y: -dot(vector, up) / scale};
  }
  function unproject(x, y) {
    const lateral = x * tangent, vertical = y * tangent;
    const east = forward.x + lateral * right.x - vertical * up.x;
    const north = forward.y + lateral * right.y - vertical * up.y;
    const zenith = forward.z - vertical * up.z;
    return {az: (Math.atan2(east, north) / DEG + 360) % 360, alt: Math.atan2(zenith, Math.hypot(east, north)) / DEG};
  }
  return {
    point, unproject, az, alt,
    project: ({az, alt}) => point(direction(az, alt)),
    depth: vector => dot(vector, forward),
    // The fixed horizontal circle meets the eye's plane at tan(pitch).
    horizon: Math.tan(height) / tangent,
    bearingAtHorizon: x => az + Math.atan(x * tangent * Math.cos(height)) / DEG,
    altitudeAt: y => unproject(0, y).alt,
  };
}

function random(seed) {
  let value = Math.imul(seed + 392, 0x45d9f3b);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return ((value ^ value >>> 16) >>> 0) / 4294967296;
}

function celestialGeometry(sky) {
  if (scenes.has(sky)) return scenes.get(sky);
  const stars = sky.stars || [];
  const byId = sky.starById || new Map(stars.map(star => [star.id, star]));
  const chartStars = new Map();
  const chartStar = id => {
    if (chartStars.has(id)) return chartStars.get(id);
    const star = byId.get(id);
    if (!star) return null;
    const point = {...star, v: star.direction || direction(star.az, star.alt)};
    chartStars.set(id, point);
    return point;
  };
  const constellations = (sky.constellations || []).map(constellation => {
    const pairs = constellation.segments.map(([a, b]) => [chartStar(a), chartStar(b)]).filter(([a, b]) => a && b);
    const members = [...new Set(pairs.flat())];
    const aboveHorizon = members.filter(star => star.alt >= 0);
    const mean = (aboveHorizon.length ? aboveHorizon : members).reduce((sum, {v}) => ({
      x: sum.x + v.x, y: sum.y + v.y, z: sum.z + v.z,
    }), {x: 0, y: 0, z: 0});
    return {constellation, pairs, members, mean};
  });
  const bodies = new Map((sky.bodies || []).map(body => [body.id, body]));
  for (const body of [sky.sun, sky.moon]) if (body) bodies.set(body.id, body);
  const scene = {stars, constellations, bodies: [...bodies.values()]};
  scenes.set(sky, scene);
  return scene;
}

function buffer(canvas, size) {
  let frame = buffers.get(canvas);
  if (frame?.size === size) return frame;
  const raster = canvas.ownerDocument ? canvas.ownerDocument.createElement('canvas') : new OffscreenCanvas(size, size);
  raster.width = raster.height = size;
  frame = {raster, size, ctx: raster.getContext('2d')};
  buffers.set(canvas, frame);
  return frame;
}

function px(c, x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function circle(c, m, r, style, width) {
  c.beginPath();
  c.arc(m, m, r, 0, TAU);
  c.lineWidth = width;
  c.strokeStyle = style;
  c.stroke();
}

function atmosphere(c, m, rad, camera, sunAlt, sunAz, viewAz) {
  const day = smoothstep(-8, 4, sunAlt);
  const twilight = smoothstep(-17, -5, sunAlt) * (1 - smoothstep(-5, 15, sunAlt));
  const lower = rgb([21, 30, 52], [155, 201, 206], day);
  const upper = rgb([11, 13, 36], [34, 85, 136], day);
  const warmth = (.52 + .48 * Math.cos((viewAz - sunAz) * DEG)) * twilight;
  const peach = [168, 84, 62];
  for (let y = 0; y < m * 2; y += 2) {
    const height = camera.altitudeAt((y + 1 - m) / rad);
    const altitude = smoothstep(-2, 68, height);
    const haze = warmth * (1 - smoothstep(-1, 33, height));
    px(c, 0, y, m * 2, 2, color(rgb(rgb(lower, upper, altitude), peach, haze)));
  }
  const edge = c.createRadialGradient(m, m, rad * .64, m, m, rad);
  edge.addColorStop(0, 'rgba(6,11,25,0)');
  edge.addColorStop(1, `rgba(6,11,25,${lerp(.43, .19, day)})`);
  c.fillStyle = edge;
  c.fillRect(0, 0, m * 2, m * 2);
  return {day, night: 1 - smoothstep(-14, 0, sunAlt)};
}

function clipSkyPlane(a, b, aDistance, bDistance) {
  if (aDistance >= 0 && bDistance >= 0) return [a, b];
  if (aDistance < 0 && bDistance < 0) return null;
  const t = aDistance / (aDistance - bDistance);
  const edge = {x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t)};
  return aDistance < 0 ? [edge, b] : [a, edge];
}

export function clipEyepieceSegment(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const span = dx * dx + dy * dy;
  if (span < 1e-12) return null;
  const at = -(a.x * dx + a.y * dy) / span;
  const radialGap = 1 - (a.x + at * dx) ** 2 - (a.y + at * dy) ** 2;
  if (radialGap < 0) return null;
  const reach = Math.sqrt(radialGap / span);
  const lo = Math.max(0, at - reach), hi = Math.min(1, at + reach);
  return lo < hi ? [{x: a.x + lo * dx, y: a.y + lo * dy}, {x: a.x + hi * dx, y: a.y + hi * dy}] : null;
}

function drawConstellations(c, scene, camera, m, rad, night, showLines) {
  if (night <= .035) return null;
  let nearest = null, nearestDistance = .53;
  c.lineCap = 'round';
  for (const {constellation, pairs, members, mean} of scene.constellations) {
    const center = camera.point(mean);
    const gap = center ? Math.hypot(center.x, center.y) : Infinity;
    const centered = 1 - smoothstep(.04, .91, gap);
    let rendered = 0;
    if (!showLines && gap >= nearestDistance) continue;
    for (const [starA, starB] of pairs) {
      const aboveHorizon = clipSkyPlane(starA.v, starB.v, starA.v.z, starB.v.z);
      if (!aboveHorizon) continue;
      const [a3, b3] = aboveHorizon;
      const viewable = clipSkyPlane(a3, b3, camera.depth(a3) - .001, camera.depth(b3) - .001);
      if (!viewable) continue;
      const [from, to] = viewable.map(camera.point);
      if (!from || !to) continue;
      const clipped = clipEyepieceSegment(from, to);
      if (!clipped) continue;
      rendered++;
      if (!showLines) continue;
      const [a, b] = clipped.map(p => ({x: m + p.x * rad, y: m + p.y * rad}));
      c.beginPath();c.moveTo(Math.round(a.x) + .5, Math.round(a.y) + .5);
      c.lineTo(Math.round(b.x) + .5, Math.round(b.y) + .5);
      c.lineWidth = 3.6;c.strokeStyle = constellation.zodiac ? '#e0a961' : '#5fadd5';
      c.globalAlpha = night * (.035 + centered * .15);c.stroke();
      c.lineWidth = 1.1;c.strokeStyle = constellation.zodiac ? '#f4c67b' : '#9fdaea';
      c.globalAlpha = night * (.095 + centered * .71);c.stroke();
    }
    if (showLines && rendered && centered > .27) {
      c.globalAlpha = night * centered * .40;
      for (const star of members) {
        if (star.alt < 0) continue;
        const p = camera.point(star.v);
        if (!p || p.x * p.x + p.y * p.y >= 1) continue;
        px(c, m + p.x * rad - 1, m + p.y * rad - 1, 3, 3, star.color);
      }
    }
    if (rendered > 0 && gap < nearestDistance) {
      nearest = constellation;
      nearestDistance = gap;
    }
  }
  c.globalAlpha = 1;
  return nearest;
}

function drawMeasuredStars(c, stars, camera, m, rad, night, fov, time, reducedMotion) {
  if (night <= .02) return null;
  const gain = clamp((84 - fov) / 70);
  const magnitudeLimit = lerp(5.85, 8.2, gain) - (1 - night) * 4.5;
  let target = null, nearest = 2.4 / rad;
  for (const star of stars) {
    if (star.alt < 0 || star.mag > magnitudeLimit) continue;
    const vector = star.direction || direction(star.az, star.alt);
    const screen = camera.point(vector);
    if (!screen) continue;
    const radial = screen.x * screen.x + screen.y * screen.y;
    if (radial >= 1) continue;
    // Kasten & Young (1989) optical air mass, with a clear-site V extinction
    // estimate of .18 mag per air mass beyond the zenith.
    const airMass = 1 / (vector.z + .50572 * (star.alt + 6.07995) ** -1.6364);
    const magnitude = star.mag + Math.max(0, airMass - 1) * .18;
    if (magnitude > magnitudeLimit) continue;
    if (radial < nearest * nearest) {
      nearest = Math.sqrt(radial);
      target = {...star, name: star.name || `HIP ${star.id}`, screen};
    }
    const x = m + screen.x * rad, y = m + screen.y * rad;
    const shade = star.color || '#e4efff';
    const visualFlux = 10 ** (-.4 * magnitude);
    const flicker = reducedMotion ? 1 : 1 + .04 * (1 - vector.z) * Math.sin(star.id * 2.399 + time * 3.2);
    const intensity = night * clamp((1.17 + .54 * gain) * visualFlux ** .43) * flicker;
    c.globalAlpha = clamp(intensity);
    if (magnitude < .75) {
      c.globalAlpha = intensity * .34;
      px(c, x - 2, y, 5, 1, shade);
      px(c, x, y - 2, 1, 5, shade);
      c.globalAlpha = clamp(intensity);
    }
    const size = magnitude < 2.18 ? 2 : 1;
    px(c, x - (size - 1) / 2, y - (size - 1) / 2, size, size, shade);
  }
  c.globalAlpha = 1;
  return target;
}

function drawMoon(c, x, y, radius, phase, angle) {
  const side = Math.cos(angle), rise = Math.sin(angle), limit = 2 * (phase ?? 1) - 1;
  for (let py = -radius; py <= radius; py++) for (let pxl = -radius; pxl <= radius; pxl++) {
    const qx = pxl / radius, qy = py / radius, squared = qx * qx + qy * qy;
    if (squared > 1) continue;
    const towardSun = qx * side + qy * rise;
    const lit = towardSun * Math.sqrt(1 - limit * limit) + Math.sqrt(1 - squared) * limit >= 0;
    const gravel = random((pxl + 21) * 35 + py + 6);
    px(c, x + pxl, y + py, 1, 1, lit ? gravel < .3 ? '#b9c6cb' : '#f0efe2' : '#445572');
  }
}

function drawBodies(c, bodies, sun, camera, m, rad, skyTone, fov, starTarget) {
  const solar = sun && camera.project(sun);
  let target = starTarget, nearest = starTarget ? Math.hypot(starTarget.screen.x, starTarget.screen.y) : 2.4 / rad;
  for (const body of bodies) {
    if (body.alt < 0) continue;
    const screen = camera.project(body);
    if (!screen) continue;
    const gap = Math.hypot(screen.x, screen.y);
    if (gap > 1.03) continue;
    const {id} = body, x = m + rad * screen.x, y = m + rad * screen.y;
    const sunOrMoon = id === 'sun' || id === 'moon';
    const visibility = sunOrMoon ? 1 : Math.max(id === 'venus' ? .28 : 0, skyTone.night);
    if (visibility <= .035) continue;
    if (gap < nearest) {
      target = {...body, screen};
      nearest = gap;
    }
    const zoom = 1 - smoothstep(12, 55, fov);
    const measured = Math.tan((body.angularDiameter || .52) * DEG / 2) * rad / Math.tan(fov * DEG / 2);
    const size = Math.round(sunOrMoon ? clamp(measured, 3, 18) : lerp(1, 4, zoom));
    c.globalAlpha = visibility;
    if (id === 'moon') {
      const angle = solar ? Math.atan2(solar.y - screen.y, solar.x - screen.x) :
        Math.atan2(body.alt - (sun?.alt ?? 0), Math.sin(((sun?.az ?? 0) - body.az) * DEG));
      drawMoon(c, x, y, size, body.phase, angle);
      continue;
    }
    const tone = body.color || '#f5e1ad';
    c.globalAlpha = visibility * .23;
    px(c, x - size * 2, y, size * 4 + 1, 1, tone);
    px(c, x, y - size * 2, 1, size * 4 + 1, tone);
    c.globalAlpha = visibility;
    for (let row = -size; row <= size; row++) {
      const width = Math.round(Math.sqrt(size * size - row * row));
      const fill = id === 'jupiter' && size > 2 && row % 3 === 1 ? '#bc9069' : tone;
      px(c, x - width, y + row, width * 2 + 1, 1, fill);
    }
    if (id === 'saturn' && size > 2) {
      c.globalAlpha = visibility * .61;
      pixelLine(c, {x: x - size * 2, y: y + 2}, {x: x + size * 2, y: y - 2}, '#e8ce95', 1);
    }
  }
  c.globalAlpha = 1;
  return target;
}

const dialRims=new Map();
function dialRim(m,r) {
  if (dialRims.has(m)) return dialRims.get(m);
  const rim=document.createElement('canvas');rim.width=rim.height=m*2;
  const c=rim.getContext('2d'),metal=c.createImageData(m*2,m*2);
  const shadow=[89,54,37],polish=[223,170,99],inside=[30,53,58],outer=[23,21,29];
  for(let y=0;y<m*2;y++) for(let x=0;x<m*2;x++){
    const distance=Math.hypot(x-m+.5,y-m+.5),band=distance-r;
    if(band<0||distance>=m-.5)continue;
    const lamp=clamp(.68-(x-m)/m*.17-(y-m)/m*.24,0,1);
    const grain=(random(x+y*431+790)-.55)*.23;
    const tone=band>=m-r-1.65?outer:band<2?inside:
      rgb(shadow,polish,clamp(lamp+grain+(band>6?.19:band<3?-.17:0),0,1));
    const i=(x+y*m*2)*4;
    metal.data.set([...tone,255],i);
  }
  c.putImageData(metal,0,0);
  for(let i=0;i<4;i++){
    const angle=(i+.5)*TAU/4,x=Math.round(m+Math.cos(angle)*(r+4)),y=Math.round(m+Math.sin(angle)*(r+4));
    px(c,x-3,y-2,6,5,'#2d2325');px(c,x-2,y-3,4,6,'#2d2325');
    px(c,x-2,y-2,4,4,'#ae754c');px(c,x-1,y-2,2,1,'#ecc58b');
    px(c,x-1,y,3,1,'#563a32');
  }
  dialRims.set(m,rim);
  return rim;
}

function dial(c, m, r, bearing, illustratedBezel) {
  if(!illustratedBezel)c.drawImage(dialRim(m,r),0,0);
  for (let index = 0; !illustratedBezel && index < 24; index++) {
    const angle = index * TAU / 24 - Math.PI / 2;
    const reach = index % 6 === 0 ? 6 : index % 2 === 0 ? 4 : 1;
    const inner = {x: m + Math.cos(angle) * (r - reach), y: m + Math.sin(angle) * (r - reach)};
    const outer = {x: m + Math.cos(angle) * (r - 1), y: m + Math.sin(angle) * (r - 1)};
    pixelLine(c, inner, outer, index % 6 === 0 ? '#d2aa74' : '#8c745f');
  }
  const north = (-bearing - 90) * DEG;
  px(c, m + Math.cos(north) * (r - 6) - 1, m + Math.sin(north) * (r - 6) - 1, 3, 3, '#8ed2d7');
  for (const sign of [-1, 1]) {
    px(c, m + (sign > 0 ? 7 : -12), m, 5, 1, '#bad9d9');
    px(c, m, m + (sign > 0 ? 7 : -12), 1, 5, '#bad9d9');
  }
  px(c, m, m, 1, 1, '#e2c699');
}

export function renderObservatoryEyepiece(canvas, sky, {
  az = 180, alt = 32, fov = 76, time = 0, showLines = true, reducedMotion = false, illustratedBezel = false, atlasOpacity = 0, meteor = null,
} = {}) {
  const targetContext = canvas.getContext('2d');
  const diameter = Math.min(canvas.width, canvas.height);
  if (!targetContext || diameter < 2) return {target: null, constellation: null};
  const size = Math.min(376, Math.max(108, Math.floor(diameter / 1.18)));
  const {ctx: c, raster} = buffer(canvas, size);
  const m = size / 2, rad = illustratedBezel ? Math.round(size*.426) : m - 9;
  c.clearRect(0, 0, size, size);
  c.imageSmoothingEnabled = false;
  const camera = makeEyepieceProjection(az, alt, fov);
  const scene = sky && celestialGeometry(sky);
  c.save();
  c.beginPath();
  c.arc(m, m, rad + 1, 0, TAU);
  c.clip();
  const tone = atmosphere(c, m, rad, camera, sky?.sun?.alt ?? -27, sky?.sun?.az ?? az, az);
  let target = null, constellation = null;
  let impact=false;
  const region=sky?.regionAt?.(az,alt);
  if (scene) {
    if(atlasOpacity>0)drawAtlasLayer(c,sky,scene,region?.symbol,camera,m,rad,atlasOpacity);
    constellation = drawConstellations(c, scene, camera, m, rad, tone.night, showLines);
    const starTarget = drawMeasuredStars(c, scene.stars, camera, m, rad, tone.night, fov, time, reducedMotion);
    target = drawBodies(c, scene.bodies, sky.sun, camera, m, rad, tone, fov, starTarget);
  }
  impact=drawMeteor(c,meteor,camera,m,rad);
  paintObservatoryHorizon(c, camera, m, rad, tone.day, sky);
  // Count the finale only when its flash survives the painted foreground.
  if(impact){
    const hit=camera.project(meteor);
    const pixels=c.getImageData(Math.round(m+rad*hit.x)-3,Math.round(m+rad*hit.y)-3,7,7).data;
    impact=false;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===232&&pixels[i+2]===177){impact=true;break;}
  }
  if (!scene) px(c, m, m, 1, 1, INK);
  c.restore();
  dial(c, m, rad, az, illustratedBezel);
  targetContext.save();
  targetContext.setTransform(1, 0, 0, 1, 0, 0);
  targetContext.clearRect(0, 0, canvas.width, canvas.height);
  targetContext.imageSmoothingEnabled = false;
  targetContext.drawImage(raster, Math.floor((canvas.width - diameter) / 2), Math.floor((canvas.height - diameter) / 2), diameter, diameter);
  targetContext.restore();
  const targetRegion=target&&sky?.regionAt?.(target.az,target.alt);
  return {target,constellation:targetRegion||region||constellation,impact};
}
