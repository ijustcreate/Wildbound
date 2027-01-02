import {dreamRealmSources,dreamClearAt,heldDreamember,dreamemberLanternSource} from './iri-dream.mjs';
import {ORIGINAL_TWILIGHT_HIGHLIGHTS,recolorTwilightFireHighlights,takeTwilightFireCoverage} from './twilight-fire-palette.mjs';
import {visibleDreamLights,restoreDreamScene,drawDreamRefraction} from './dreamember-render.mjs';
import {drawDreamemberLensFlare} from './dreamember-lens-flare.mjs';
import {VOID_SISTER_ROOM} from './void-maze-layout.mjs';
import {inTwilightReality, twilightRealityTransition} from './twilight-reality.mjs';
import {hasHeldTorch} from './torch-flame.mjs';
import {railwayRasterReady,railwayRaster} from './railway-raster-health.mjs';

const rippleSeconds = 1.28;
const shades = ['#ad86ff', '#78d5fa', '#7b6eee'];
const mistTiles = [], paleMistTiles = [];
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
const noise = value => { const n = Math.sin(value * 91.7 + 19.83) * 43758.545; return n - Math.floor(n); };

const viewers = (game, owners) => (game.players || []).filter(player => !owners?.length || owners.includes(player.id));

function activeRipple(game, owners) {
  let latest;
  for (const player of viewers(game, owners)) {
    const transition = twilightRealityTransition(player);
    if (Number.isFinite(transition?.at) && (!latest || transition.at > latest.at)) latest = transition;
  }
  const elapsed = game.time - (latest?.at ?? -Infinity);
  return elapsed >= 0 && elapsed < rippleSeconds ? {...latest, progress: elapsed / rippleSeconds} : null;
}

export function twilightRippleActive(game) {
  return !!activeRipple(game);
}

export function twilightActorView(renderer, game) {
  const party = viewers(game, renderer.cameraOwnerIds);
  if (!party.some(player => inTwilightReality(game, player))) return null;
  const monsters = new Set((game.enemies || []).filter(actor =>
    !actor.unattackable && actor.faction !== 'ally' && actor.faction !== 'neutral').map(actor => actor.id));
  return {canvas: renderer.ctx.canvas, monsters, players: new Set(party.map(player => player.id)),footLights:new Map(),prepaintedFootLights:new Set(),dreamemberEmitters:new Map(),dreamLights:dreamRealmSources(game,party)};
}

export function twilightActorRole(view, context, actor) {
  if (!view || view.canvas !== context.canvas || actor.id == null || actor.patronus) return '';
  if(actor.iriDreamResident||dreamClearAt(view.dreamLights,actor.x,actor.y))return '';
  if (view.players.has(actor.id)) return 'explorer';
  return view.monsters.has(actor.id) || actor.faction === 'enemy' ? 'monster' : 'resident';
}

function glint(c, x, y, color, size = 1) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), size, size);
}

function actorMotes(c, actor, time, size, monster) {
  const height = Math.max(15, Math.min(65, size * .72));
  const seed = Math.abs(actor.x * .018 + actor.y * .007);
  c.save();
  const alpha = c.globalAlpha;
  for (let i = 0; i < (monster ? 7 : 5); i++) {
    const phase = (noise(i * 41.7 + seed) + time * (monster ? .51 : .34)) % 1;
    const sway = Math.sin(phase * 5.2 + seed + i) * 3.1;
    const x = actor.x + (noise(i * 8.2 + seed) - .5) * size * .82 + sway;
    const y = actor.y - phase * height * 1.4 - 1;
    c.globalAlpha = alpha * Math.sin(phase * Math.PI) * (monster ? .76 : .55);
    glint(c, x, y, shades[i % shades.length], i % 3 === 0 ? 2 : 1);
    if (i % 4 === 0) glint(c, x + 2, y + 1, '#f1d8f6');
  }
  c.restore();
}

// One small cached native-foot-light texture, grounded and painted behind the living rig.
// It is never a caster, collider, or second full-screen lighting pass.
let twilightFootGlow;
function paintTwilightFootGlow(animator,c,actor,time,size,monster){
  if(actor.hp<=0||!Number.isFinite(actor.x+actor.y)||actor.patronus)return;
  if(!railwayRasterReady(twilightFootGlow)){
    twilightFootGlow=railwayRaster(64,32,'twilight-foot-glow').canvas;
    const p=twilightFootGlow.getContext('2d');p.save();p.scale(1,.5);
    const glow=p.createRadialGradient(32,32,1,32,32,32);
    glow.addColorStop(0,'#f1d3fbe8');glow.addColorStop(.24,'#d495e9c4');glow.addColorStop(.62,'#9454b84c');glow.addColorStop(1,'#6c2b9700');
    p.fillStyle=glow;p.fillRect(0,0,64,64);p.restore();
  }
  const lift=actor.jumpHeight||0,w=Math.max(18,Math.min(70,size*.94)),h=w*.40;
  const pulse=.91+Math.sin(time*2.1+actor.x*.011+actor.y*.007)*.09;
  const strength=pulse*(monster?.95:.75)*Math.max(.3,1-lift/80),baseAlpha=c.globalAlpha;
  const x=actor.x-w/2,y=actor.y+lift-h*.4;
  c.save();c.globalCompositeOperation='screen';c.globalAlpha*=strength;
  c.drawImage(twilightFootGlow,Math.round(x),Math.round(y),Math.round(w),Math.round(h));c.restore();
  const lights=animator.twilightReality?.footLights;
  if(lights&&lights.size<128)lights.set(actor.id,{x,y,w,h,strength:baseAlpha*strength});
}

// Paint the ordinary grounded monster pools before any depth-sorted rigs.
// Special posed/raised actors keep their own under-rig fallback.
export function paintTwilightGroundPool(animator,c,actor,time,size){
  const view=animator.twilightReality;
  if(!actor||actor.hp<=0||actor.swimming||actor.carriedBy||actor.groundHeight>0||actor.jumpHeight>0||
     actor.enemySand||actor.sandLost||actor.wildSlimeRole==='boss'||actor.tickTockCrocodile||actor.rainwright||
     actor.hunterPet||actor.reedwatchFighter||actor.kind==='imp'||actor.kind==='bat'||['succubus','succubus_humanoid'].includes(actor.kind)||
     twilightActorRole(view,c,actor)!=='monster'||view.prepaintedFootLights.has(actor.id))return;
  paintTwilightFootGlow(animator,c,actor,time,size,true);
  view.prepaintedFootLights.add(actor.id);
}
export function paintTwilightActor(animator, context, actor, time, size, role, paint) {
  const monster = role === 'monster';
  if(role&&role!=='explorer'&&!animator.twilightReality?.prepaintedFootLights?.has(actor.id))paintTwilightFootGlow(animator,context,actor,time,size,monster);
  if (role === 'resident' || !Number.isFinite(actor.x + actor.y)) {
    const result = paint(context);
    if (role && Number.isFinite(actor.x + actor.y)) actorMotes(context, actor, time, size, false);
    return result;
  }

  // Mask the original pose once to color the actual silhouette. Joints,
  // attack animation, and the actor's existing rendering path stay native.
  const span = Math.ceil(Math.max(104, size * 3.7) / 32) * 32;
  let buffer=animator.twilightActorBuffer;
  if(!railwayRasterReady(buffer)||buffer.width<span||buffer.height<span)buffer=animator.twilightActorBuffer=railwayRaster(span,span,'twilight-actor',undefined,{cpu:false}).canvas;
  const c = buffer.getContext('2d');
  const x = Math.floor(actor.x - span / 2), y = Math.floor(actor.y - span * .68);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, buffer.width, buffer.height);
  c.imageSmoothingEnabled = false;
  c.save();
  c.translate(-x, -y);
  const result = paint(c);
  c.restore();
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = monster ? '#27225880' : '#30265c48';
  c.fillRect(0, 0, span, span);
  const tint = c.createLinearGradient(0, span * .26, 0, span * .71);
  tint.addColorStop(0, monster ? '#b4b9f18e' : '#a9a0ef75');
  tint.addColorStop(.66, monster ? '#5987c640' : '#6a62aa2c');
  tint.addColorStop(1, monster ? '#76bfd27b' : '#91b5e34d');
  c.fillStyle = tint;
  c.fillRect(0, 0, span, span);
  c.restore();

  // A one-pixel directional rim follows the live rig, including held items.
  let rim=animator.twilightActorRim;
  if(!railwayRasterReady(rim)||rim.width<span||rim.height<span)rim=animator.twilightActorRim=railwayRaster(span,span,'twilight-actor-rim',undefined,{cpu:false}).canvas;
  const mask = rim.getContext('2d');
  mask.globalCompositeOperation = 'copy';
  mask.drawImage(buffer, 0, 0, span, span, 0, 0, span, span);
  mask.globalCompositeOperation = 'source-in';
  mask.fillStyle = monster ? '#a6ddff' : '#c5bcff';
  mask.fillRect(0, 0, span, span);

  context.save();
  context.imageSmoothingEnabled = false;
  const alpha = context.globalAlpha;
  context.globalAlpha = alpha * (monster ? .81 : .91);
  context.drawImage(rim, 0, 0, span, span, x - 1, y - 1, span, span);
  context.globalAlpha = alpha * (monster ? .91 : 1);
  context.drawImage(buffer, 0, 0, span, span, x, y, span, span);
  context.restore();
  if (monster) actorMotes(context, actor, time, size, true);
  return result;
}

export function paintTwilightConsumption(c, actor, time, size, front) {
  const elapsed = actor.twilightConsumption;
  if (!(elapsed > 0) || !Number.isFinite(actor.x + actor.y)) return;
  const spread = Math.min(1, .21 + elapsed / 2.7);
  const count = front ? 8 : 11;
  c.save();
  const alpha = c.globalAlpha;
  for (let i = 0; i < count; i++) {
    const phase = (noise(i * 11.9 + (front ? 14 : 1)) + time * (i % 3 ? .65 : .83)) % 1;
    const rise = size * (.35 + .93 * spread);
    const wave = Math.sin(time * 3.8 + i * .83 + phase * 5);
    const x = Math.round(actor.x + (noise(i * 16.1) - .5) * size * (.25 + .66 * phase) + wave * 4);
    const y = Math.round(actor.y + 2 - phase * rise);
    const width = (3 + Math.floor(size * .23 * phase)) * (.67 + spread * .33);
    const height = Math.max(2, Math.round(width * .52));
    c.globalAlpha = alpha * Math.sin(Math.PI * phase) * spread * (front ? .62 : .77);
    c.fillStyle = '#311948';
    c.fillRect(x - Math.round(width * .5), y, Math.round(width), height);
    c.fillRect(x - Math.round(width * .29), y - 2, Math.round(width * .71), height + 2);
    c.fillStyle = i % 3 ? '#825496' : '#a074c0';
    c.fillRect(x - Math.round(width * .33), y - 1, Math.max(2, Math.round(width * .57)), Math.max(1, height - 2));
    if (i % 4 === 0) glint(c,x + width * .5,y - 1,'#d4a2eb');
  }
  c.restore();
}

// The main scene receives the true purple source through night-cycle lighting.
// Preserve a restrained luminous core through the very strong final Void grade.
function paintVoidTorchCore(c,camera,w,h,grade,time,party,game){
  c.save();c.globalCompositeOperation='screen';
  for(const p of party){
    if(p.hp<=0||!inTwilightReality(game,p)||!hasHeldTorch(p))continue;
    const z=camera.zoom,x=w/2+(p.x-camera.x)*z,y=h/2+(p.y-19-(p.jumpHeight||0)-(p.groundHeight||0)-camera.y)*z;
    const r=106*z*(1+.025*Math.sin(time*8+p.x));if(x+r<0||y+r<0||x-r>w||y-r>h)continue;
    const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'#e6a9ff90');glow.addColorStop(.22,'#c46bf469');glow.addColorStop(.58,'#9a38de2a');glow.addColorStop(1,'#872fcf00');
    c.globalAlpha=grade*.85;c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
  }c.restore();
}

function paintVoidGrade(c, camera, w, h, grade) {
  c.save();
  c.globalAlpha = .9 * grade;
  c.globalCompositeOperation = 'color';
  const phase = Math.sin(camera.x * .0017 + camera.y * .0012) * .14;
  const moonlight = c.createLinearGradient(0, h * .16, w, h * .86);
  moonlight.addColorStop(0, '#343467');
  moonlight.addColorStop(.49 + phase, '#574186');
  moonlight.addColorStop(1, '#384577');
  c.fillStyle = moonlight;
  c.fillRect(0, 0, w, h);

  c.globalAlpha = .88 * grade;
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = '#565090';
  c.fillRect(0, 0, w, h);

  c.globalAlpha = .64 * grade;
  c.globalCompositeOperation = 'screen';
  c.fillStyle = '#08081d';
  c.fillRect(0, 0, w, h);
  c.restore();
}

function mistNoise(x, y, seed) {
  const xx = Math.floor(x), yy = Math.floor(y);
  const tx = smooth(x - xx), ty = smooth(y - yy);
  const id = seed + xx * 219.73 + yy * 51.85;
  const top = noise(id) * (1 - tx) + noise(id + 219.73) * tx;
  const bottom = noise(id + 51.85) * (1 - tx) + noise(id + 271.58) * tx;
  return top * (1 - ty) + bottom * ty;
}

function mistTile(index) {
  if (mistTiles[index]) return mistTiles[index];
  const canvas = document.createElement('canvas');
  canvas.width = 114;
  canvas.height = 28;
  const c = canvas.getContext('2d');
  const raster = c.createImageData(canvas.width, canvas.height);
  const seed = index * 14631.5;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const across = x / (canvas.width - 1), down = y / (canvas.height - 1);
      const curl = .48 + Math.sin(across * 6.3 + index * .9) * .105;
      const edge = smooth(Math.min(across, 1 - across) * 4.9);
      const ribbon = smooth(1 - Math.abs(down - curl) / .38);
      const clouds = mistNoise(x * .082, y * .16, seed) * .72 + mistNoise(x * .19, y * .27, seed + 29) * .28;
      const alpha = Math.round(Math.pow(clouds, 1.45) * edge * ribbon * 25) * 5;
      const pixel = (y * canvas.width + x) * 4;
      const tint = index % 3 === 2;
      raster.data[pixel] = tint ? 71 : 122;
      raster.data[pixel + 1] = tint ? 109 : 83;
      raster.data[pixel + 2] = tint ? 169 : 192;
      raster.data[pixel + 3] = alpha;
    }
  }
  c.putImageData(raster, 0, 0);
  mistTiles[index] = canvas;
  return canvas;
}

// Same world-anchored ribbon opacity, but moonlit rather than Void-purple.
function paleMistTile(index) {
  if (paleMistTiles[index]) return paleMistTiles[index];
  const violet = mistTile(index), canvas = document.createElement('canvas');
  canvas.width = violet.width;
  canvas.height = violet.height;
  const c = canvas.getContext('2d');
  c.drawImage(violet, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#e2e7ed';
  c.fillRect(0, 0, canvas.width, canvas.height);
  paleMistTiles[index] = canvas;
  return canvas;
}

function paintFloorMist(c, camera, time, w, h, grade, raw = null, lights = []) {
  // Paint an identical pale ribbon into the pre-grade scene snapshot, only
  // where the existing reality restoration mask might reveal it. This uses
  // its actual union/feather/tree guard, including elevated and growing lights,
  // and never overlays a second tint on the ordinary palette outside the mask.
  const pale = raw?.getContext('2d');
  if (pale) {
    pale.save();
    pale.setTransform(raw.width / w, 0, 0, raw.height / h, 0, 0);
    pale.globalCompositeOperation = 'screen';
    pale.imageSmoothingEnabled = false;
  }
  const zoom = Math.max(.02, camera.zoom);
  const gridX = Math.max(185, 98 / zoom), gridY = Math.max(94, 55 / zoom);
  const x0 = camera.x - w / zoom / 2, y0 = camera.y - h / zoom / 2;
  const driftX = time * 3.8, driftY = Math.sin(time * .19) * 12;
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalCompositeOperation = 'screen';
  for (let iy = Math.floor(y0 / gridY) - 1; iy <= Math.ceil((y0 + h / zoom) / gridY); iy++) {
    for (let ix = Math.floor((x0 - driftX) / gridX) - 2; ix <= Math.ceil((x0 - driftX + w / zoom) / gridX); ix++) {
      const seed = ix * 522.8 + iy * 813.1;
      const width = (1.14 + noise(seed + 2) * .94) * gridX * zoom;
      const height = (.42 + noise(seed + 3) * .65) * gridY * zoom;
      const x = ((ix + noise(seed + 4) * .7) * gridX + driftX - x0) * zoom;
      const y = ((iy + noise(seed + 5) * .9) * gridY + driftY - y0) * zoom;
      c.globalAlpha = grade * (.42 + noise(seed) * .56);
      const tile = Math.floor(noise(seed + 1) * 6);
      c.drawImage(mistTile(tile), Math.round(x), Math.round(y), Math.round(width), Math.round(height));
      if (pale && lights.some(light => x < light.x + light.radius && x + width > light.x - light.radius
        && y < light.y + light.radius && y + height > light.y - light.radius)) {
        pale.globalAlpha = c.globalAlpha;
        pale.drawImage(paleMistTile(tile), Math.round(x), Math.round(y), Math.round(width), Math.round(height));
      }
    }
  }
  c.restore();
  if (pale) pale.restore();
}

function paintMotes(c, camera, time, w, h, grade) {
  const zoom = Math.max(.02, camera.zoom), scale = Math.max(68, 56 / zoom);
  const x0 = camera.x * .82 - w / zoom / 2, y0 = camera.y * .82 - h / zoom / 2;
  c.save();
  for (let iy = Math.floor(y0 / scale) - 1; iy <= Math.ceil((y0 + h / zoom) / scale); iy++) {
    for (let ix = Math.floor(x0 / scale) - 1; ix <= Math.ceil((x0 + w / zoom) / scale); ix++) {
      const seed = ix * 487.2 + iy * 217.9;
      const phase = (noise(seed + 1) + time * .085) % 1;
      const x = (ix * scale + noise(seed + 2) * scale + Math.sin(time * .43 + seed) * 9 - x0) * zoom;
      const y = (iy * scale + noise(seed + 3) * scale - phase * 29 - y0) * zoom;
      c.globalAlpha = grade * Math.sin(phase * Math.PI) * (.27 + noise(seed + 4) * .53);
      const color = shades[Math.floor(noise(seed + 5) * shades.length)];
      if (noise(seed + 6) > .89) {
        glint(c, x - 1, y, '#4a448e', 4);
        glint(c, x, y - 1, '#4a448e', 3);
        glint(c, x, y, color, 2);
      } else glint(c, x, y, color);
    }
  }
  c.restore();
}

function copyScene(buffer, c, w, h, filter) {
  const matrix = c.getTransform(), scale = matrix.a;
  const x = Math.round(matrix.e), y = Math.round(matrix.f);
  const width = Math.min(Math.round(w * scale), c.canvas.width - x);
  const height = Math.min(Math.round(h * matrix.d), c.canvas.height - y);
  if (width <= 0 || height <= 0 || x < 0 || y < 0) return false;
  if (buffer.width !== width || buffer.height !== height) {
    buffer.width = width;
    buffer.height = height;
  }
  const frozen = buffer.getContext('2d');
  frozen.globalCompositeOperation = 'copy';
  frozen.filter = filter;
  frozen.drawImage(c.canvas, x, y, width, height, 0, 0, width, height);
  return true;
}

function ripple(refraction, c, w, h, t) {
  if (!copyScene(refraction, c, w, h, 'none')) return;
  const {width, height} = refraction;

  const pulse = Math.sin(Math.PI * smooth(t / .94));
  const disturbance = (1 - smooth(t / .46)) * 18 + pulse * 25;
  const step = Math.max(4, Math.round(h / 53));
  const center = .32 + t * .34;
  c.imageSmoothingEnabled = false;
  for (let top = 0; top < h; top += step) {
    const section = Math.min(step, h - top), relative = top / h - center;
    const wave = Math.sin(relative * 23 + t * 21) + Math.sin(relative * 41 - t * 19) * .28;
    const bend = Math.round(wave * disturbance * Math.exp(-Math.abs(relative) * 4));
    if (!bend) continue;
    const crop = Math.max(0, -bend), span = w - Math.abs(bend);
    c.drawImage(refraction, crop / w * width, top / h * height, span / w * width, section / h * height,
      Math.max(0, bend), top, span, section);
    if (Math.abs(bend) > 6 && (top / step) % 4 === 0) {
      c.fillStyle = `rgba(116,75,233,${pulse * .19})`;
      c.fillRect(Math.max(0, bend), top, span, 2);
    }
  }
}

function waveRings(c, w, h, progress) {
  const span = Math.max(w,h), cx = w / 2, cy = h * .53;
  const pulse = smooth(progress / .12) * (1 - smooth((progress - .22) / .63));
  if (pulse <= .003) return;
  const lens = (.085 + .73 * smooth(progress / .87)) * span;
  const shade = c.createRadialGradient(cx, cy, lens * .035, cx, cy, lens * .83);
  shade.addColorStop(0, '#040316d9');
  shade.addColorStop(.41, '#100427b9');
  shade.addColorStop(.67, '#2d0e7155');
  shade.addColorStop(1, '#3a13ce00');
  c.globalAlpha = pulse;
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'screen';
  const halos = ['#5134b8', '#6e49ed', '#713bd4', '#442e95'];
  const edges = ['#a564fa', '#d69bff', '#9b80ff', '#646fe6'];
  for (let i = 0; i < halos.length; i++) {
    const radius = lens * (1 - i * .105);
    const count = Math.round(radius * 1.88 + 80);
    for (let tick = 0; tick < count; tick++) {
      const angle = tick / count * Math.PI * 2;
      const section = Math.sin(angle * 3 + i * 1.62 - progress * 5.1);
      if (section < -.67 + i * .12) continue;
      const warped = radius * (1 + Math.sin(angle * 2.4 + i * .51 + progress * 7) * .034);
      const x = cx + Math.cos(angle) * warped;
      const y = cy + Math.sin(angle) * warped * (.54 - i * .028) + Math.sin(angle * 2 - .62) * radius * .042;
      if (x < -6 || x > w + 6 || y < -6 || y > h + 6) continue;
      const trace = .45 + .45 * Math.max(0, section);
      c.globalAlpha = pulse * trace * (i < 2 ? .40 : .24);
      glint(c, x - 2, y - 2, halos[i], i === 1 ? 7 : 5);
      c.globalAlpha = pulse * trace * (i < 2 ? .88 : .56);
      glint(c, x, y, edges[i], i === 1 ? 2 : 1);
      if (tick % 12 === 0 && section > .34) {
        const dust = noise(tick * 5.1 + i) * (7 + radius * .06);
        glint(c, x + Math.cos(angle) * dust, y + Math.sin(angle) * dust * .55, i === 1 ? '#e9b4e7' : '#989dff');
      }
    }
  }
}

export function drawTwilightWorld(renderer, game, w, h) {
  const coverage=takeTwilightFireCoverage(renderer.ctx);
  const party = viewers(game, renderer.cameraOwnerIds);
  const active = party.some(player => inTwilightReality(game, player));
  const transition = activeRipple(game, renderer.cameraOwnerIds);
  const ordinaryLights=party.filter(p=>!inTwilightReality(game,p)&&p.hp>0&&heldDreamember(p)).map(dreamemberLanternSource);
  if (!active && !transition) {drawDreamRefraction(renderer.ctx,visibleDreamLights(renderer.camera,w,h,ordinaryLights),game.time||0);return;}
  const c = renderer.ctx;
  const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const t = transition?.progress ?? 1;
  const dreamLights=active?visibleDreamLights(renderer.camera,w,h,dreamRealmSources(game,party)):[];
  // Only the optical shine follows the painted wick. Keep the existing
  // reveal/rim/mist/light sources and radius exactly as they were.
  const flare=()=>{
    if(!active||game.trainTest?.design?.activeRoom===VOID_SISTER_ROOM)return;
    const emitters=renderer.animator.twilightReality?.dreamemberEmitters;
    if(!emitters?.size)return;
    const sources=dreamRealmSources(game,party).flatMap(s=>s.kind==='lantern'
      ? [...(emitters.get(s.owner)?.values()||[])].map(p=>({...s,x:p.x,y:p.y})) : []);
    drawDreamemberLensFlare(c,visibleDreamLights(renderer.camera,w,h,sources),w,h,game.time||0,reduced);
  };
  const raw=dreamLights.length?(renderer.dreamRaw??=document.createElement('canvas')):null;
  const restore=raw&&copyScene(raw,c,w,h,'none');
  const grade = active ? transition?.entering ? .78 + smooth(t / .62) * .22 : 1 : (1 - smooth(t / .64)) * .75;
  if (grade > .004) {
    const time = reduced ? 0 : game.time;
    // Carry bright colored source lights through the grade without changing
    // their depth ordering or bringing back the ordinary terrain palette.
    const highlights = renderer.twilightHighlights ??= document.createElement('canvas');
    const keepLights = copyScene(highlights, c, w, h, ORIGINAL_TWILIGHT_HIGHLIGHTS);
    if(keepLights)recolorTwilightFireHighlights(renderer,game,w,h,highlights,coverage);
    paintVoidGrade(c, renderer.camera, w, h, grade);
    if (keepLights) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = .72 * grade;
      c.drawImage(highlights, 0, 0, w, h);
      c.restore();
    }
    // Foot pools are already part of the depth-ordered scene. Screening
    // them here would wash out rig silhouettes and unrelated foreground art.
    paintVoidTorchCore(c,renderer.camera,w,h,grade,time,party,game);
    paintFloorMist(c, renderer.camera, time, w, h, grade, restore ? raw : null, dreamLights);
    paintMotes(c, renderer.camera, time, w, h, grade);
  }
  if (!transition) {if(restore)restoreDreamScene(renderer,raw,dreamLights,w,h,game.time);drawDreamRefraction(c,dreamLights,game.time);flare();return;}

  c.save();
  if (!reduced) ripple(renderer.twilightRefraction ??= document.createElement('canvas'), c, w, h, t);
  c.fillStyle = `rgba(10,6,30,${(1 - smooth(t / .52)) * (reduced ? .28 : .59)})`;
  c.fillRect(0, 0, w, h);
  if (!reduced) waveRings(c,w,h,t);
  c.restore();
  if(restore)restoreDreamScene(renderer,raw,dreamLights,w,h,game.time);drawDreamRefraction(c,[...dreamLights,...visibleDreamLights(renderer.camera,w,h,ordinaryLights)],game.time);flare();
}
