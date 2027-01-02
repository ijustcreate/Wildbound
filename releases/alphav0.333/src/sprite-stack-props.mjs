import {STATION_LANTERN_EXTEND,STATION_LANTERN_PITCH,stationLanternPalette} from './station-lantern-style.mjs';

// Source PNGs contain equally sized, bottom-first tiles from the approved prop trial.
// Fit each projected sprite to the current prop's game-space art bounds and anchor.
const definitions = {
  crypt_crate: {source: '../assets/greyhaven-stacks/crate.png', width: 19, depth: 15, count: 16, box: [-9, -19, 19, 22]},
  crypt_barrel: {source: '../assets/greyhaven-stacks/barrel.png', width: 15, depth: 15, count: 18, box: [-6, -18, 13, 20]},
  crypt_obelisk: {source: '../assets/sprite-stacks/obelisk.png', width: 17, depth: 15, count: 23, box: [-8, -25, 17, 28]},
  lantern: {source: '../assets/sprite-stacks/lantern.png', width: 26, depth: 14, count: 44, box: [-7, -49, 26, 49], pivot: [7.5, 7]},
  old_well: {source: '../assets/sprite-stacks/well.png', width: 62, depth: 52, count: 54, box: [-31, -54, 62, 74], rope: {first: 29, last: 42, left: 29, width: 4}},
};
const images = new Map();
const sprites = new Map();
const tintedLanterns = new Map();
export const studioStackProps=Object.keys(definitions);
export function applyStudioStack(kind,strip,width,depth,count){
 if(!studioStackProps.includes(kind)||!strip.startsWith('data:image/png;base64,')||
  ![width,depth,count].every(v=>Number.isInteger(v)&&v>0&&v<=128))throw Error('Invalid sprite stack.');
 const stored=JSON.parse(localStorage.getItem('wildbound-prop-stacks')||'{}');
 stored[kind]={source:strip,width,depth,count};
 localStorage.setItem('wildbound-prop-stacks',JSON.stringify(stored));
 installStack(kind,stored[kind]);
}
function installStack(kind,stack){
 const def=definitions[kind];
 images.delete(def.source);
 Object.assign(def,stack,{pivot:[stack.width/2,stack.depth/2],rope:null});
 sprites.clear();tintedLanterns.clear();
}
if(typeof localStorage!=='undefined'){
 try{const stored=JSON.parse(localStorage.getItem('wildbound-prop-stacks')||'{}');
 for(const kind of studioStackProps)if(stored[kind]?.source?.startsWith('data:image/png;base64,'))installStack(kind,stored[kind]);
 }catch(error){console.warn('Unable to load Studio prop stacks.',error);}
}

function loadStrip(path) {
  if (!images.has(path)) {
    const image = new Image();
    image.src = new URL(path, import.meta.url).href;
    images.set(path, image);
  }
  return images.get(path);
}

export function spriteStackPropReady(kind){
  const definition=definitions[kind];
  if(!definition||typeof Image==='undefined')return false;
  const image=loadStrip(definition.source);
  return image.naturalWidth===definition.width*definition.count&&image.naturalHeight===definition.depth;
}

function opaqueBounds(canvas, ctx) {
  const {width, height} = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let left = width, top = height, right = 0, bottom = 0;
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    if (!data[(y * width + x) * 4 + 3]) continue;
    left = Math.min(left, x);
    right = Math.max(right, x + 1);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y + 1);
  }
  return [left, top, right - left, bottom - top];
}

function tintedLantern(image,color) {
  if (tintedLanterns.has(color)) return tintedLanterns.get(color);
  const {width,depth,count}=definitions.lantern;
  const {glass,pale,metal,polished}=stationLanternPalette(color), strip=document.createElement('canvas');
  strip.width=image.naturalWidth;strip.height=depth;
  const c=strip.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
  const pixels=c.getImageData(0,0,strip.width,depth), data=pixels.data;
  for (let layer=0;layer<count;layer++) for (let y=0;y<depth;y++) for (let x=0;x<width;x++) {
    const i=(y*strip.width+layer*width+x)*4;
    if (!data[i+3]) continue;
    const [red,green,blue]=[data[i],data[i+1],data[i+2]];
    if (layer>=21&&layer<31&&x>=15&&red>=173&&green>=119&&blue<=55) {
      const value=Math.min(1,Math.max(0,(green-125)/58));
      for (let channel=0;channel<3;channel++) data[i+channel]=glass[channel]+(pale[channel]-glass[channel])*value;
    } else if (green>=red&&green>blue+5) {
      const value=Math.round(Math.min(1,Math.max(0,(green-30)/90))*4)/4;
      for (let channel=0;channel<3;channel++) data[i+channel]=metal[channel]+(polished[channel]-metal[channel])*value;
    } else if(red>green*1.2&&blue<green*.6){
      // Weathered brass hardware keeps the luminous panes as the brightest material.
      const tone=red>155?[159,137,89]:red>105?[112,99,67]:[72,67,50];
      for(let channel=0;channel<3;channel++)data[i+channel]=tone[channel];
    }
  }
  c.putImageData(pixels,0,0);tintedLanterns.set(color,strip);
  return strip;
}

function bake(definition, image, sway, lantern) {
  const {width, depth, count, box, rope} = definition;
  const [anchorX, anchorY] = definition.pivot ?? [width / 2, depth / 2];
  const margin = Math.ceil(Math.hypot(width, depth)) + 2;
  const extra = lantern ? STATION_LANTERN_EXTEND : 0;
  const centerY = margin + count + extra;
  const projection = document.createElement('canvas');
  projection.width = margin * 2;
  projection.height = centerY + margin;
  const ctx = projection.getContext('2d', {willReadFrequently: true});
  ctx.imageSmoothingEnabled = false;
  const angle = lantern?.heading ?? 24 * Math.PI / 180;
  const pitch = STATION_LANTERN_PITCH;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  for (let layer = 0; layer < count + extra; layer += 1) {
    const y = centerY - layer;
    ctx.setTransform(cos, sin * pitch, -sin, cos * pitch, margin, y);
    // Repeat the straight shaft slices below the lantern, preserving the glass and hook proportions.
    const sourceLayer = !lantern || layer < 10 ? layer : layer < 10 + extra ? 10 + (layer - 10) % 7 : layer - extra;
    const column = sourceLayer * width;
    if (sway && rope && layer >= rope.first && layer <= rope.last) {
      // These rows hold the unsupported rope in its own narrow columns.
      // Preserve the pier columns, and keep the top of the rope pin stationary.
      const {left, width: ropeWidth, first, last} = rope;
      const right = left + ropeWidth;
      ctx.drawImage(image, column, 0, left, depth, -anchorX, -anchorY, left, depth);
      ctx.drawImage(image, column + right, 0, width - right, depth, right - anchorX, -anchorY, width - right, depth);
      ctx.setTransform(cos, sin * pitch, -sin, cos * pitch, margin + Math.round(sway * (last - layer) / (last - first)), y);
      ctx.drawImage(image, column + left, 0, ropeWidth, depth, left - anchorX, -anchorY, ropeWidth, depth);
    } else {
      ctx.drawImage(image, column, 0, width, depth, -anchorX, -anchorY, width, depth);
    }
  }
  const [left, top, w, h] = opaqueBounds(projection, ctx);
  if (w <= 0 || h <= 0) return null;
  const sprite = document.createElement('canvas');
  sprite.width = lantern ? w : box[2];
  sprite.height = lantern ? h : box[3];
  const pixels = sprite.getContext('2d');
  pixels.imageSmoothingEnabled = false;
  pixels.drawImage(projection, left, top, w, h, 0, 0, sprite.width, sprite.height);
  return {sprite, x:lantern?left-margin:box[0], y:lantern?top-centerY:box[1]};
}

export function drawSpriteStackProp(c, kind, x, y, time = 0, lanternStyle) {
  const definition = Object.hasOwn(definitions, kind) && definitions[kind];
  if (!definition || typeof Image === 'undefined' || typeof document === 'undefined' || !c.drawImage) return false;
  const sway = definition.rope ? Math.round(Math.sin(time * .8)) : 0;
  const lantern = kind === 'lantern' ? lanternStyle : null;
  const key = lantern ? `${kind}:${lantern.heading}:${lantern.color}` : `${kind}:${sway}`;
  if (!sprites.has(key)) {
    const image = loadStrip(definition.source);
    if (image.naturalWidth !== definition.width * definition.count || image.naturalHeight !== definition.depth) return false;
    sprites.set(key, bake(definition, lantern ? tintedLantern(image,lantern.color) : image, sway, lantern));
  }
  const cached = sprites.get(key);
  if (!cached) return false;
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(cached.sprite, Math.round(x) + cached.x, Math.round(y) + cached.y);
  c.restore();
  return true;
}
