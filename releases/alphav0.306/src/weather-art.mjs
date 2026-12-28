import {drawWorldRain} from './rain-contacts.mjs';
import { nearbyScenery } from "./performance.mjs";
import {rainActive,weatherIntensity} from './wet-weather.mjs';
import { sightRadius,daylight } from './night-cycle.mjs';
import {houseLightSources} from './house-lights.mjs';
import {maskHouseRoofFog} from './house-roof.mjs';
import { rules } from "./definitions.mjs";
import {overlookNorth} from './overlook-maze-layout.mjs';
let fogCanvas, memoryCanvas, memoryKey, memorySet;
export function drawFog(ctx, g, camera, w, h, roofs=[]) {
  if (g.phase !== "play") return;
  // Fog is deliberately soft. A half-resolution mask preserves its world-space
  // footprint while reducing blur/compositing pixels by three quarters.
  const outputW = w,
    outputH = h;
  w = Math.ceil(w / 2);
  h = Math.ceil(h / 2);
  camera = { ...camera, zoom: camera.zoom / 2 };
  fogCanvas ||= document.createElement("canvas");
  memoryCanvas ||= document.createElement("canvas");
  if (fogCanvas.width !== w || fogCanvas.height !== h) {
    fogCanvas.width = w;
    fogCanvas.height = h;
  }
  // Cache a softly edged exploration mask. The live vision cut-outs are continuous circles.
  const north = overlookNorth(g), rowOffset = north / 32;
  const key = g.seed + ":" + g.explored.size + ":" + north;
  if (memoryKey !== key || memorySet !== g.explored) {
    memorySet = g.explored;
    memoryKey = key;
    memoryCanvas.width = 400;
    memoryCanvas.height = 400 - rowOffset * 8;
    const m = memoryCanvas.getContext("2d");
    m.fillStyle = "#fff";
    for (const i of g.explored)
      m.fillRect((((i % 50) + 50) % 50) * 8, (Math.floor(i / 50) - rowOffset) * 8, 8, 8);
  }
  const c = fogCanvas.getContext("2d");
  c.clearRect(0, 0, w, h);
  c.globalCompositeOperation = "source-over";
  // The underworld's enormous stonework and spectral river remain faintly
  // visible in the distance. Actor sight/culling and discovery are unchanged.
  c.fillStyle = g.generatedEnvironment==='shadow' ? '#0715228c' : "#070f16";
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "destination-out";
  c.globalAlpha = g.generatedEnvironment==='house' ? .58+.34*daylight(g) : .58;
  c.imageSmoothingEnabled = true;
  // Feather roughly half a tile in world space while retaining the explored grid.
  c.filter = `blur(${Math.max(.75,16*camera.zoom)}px)`;
  c.drawImage(
    memoryCanvas,
    w / 2 - camera.x * camera.zoom,
    h / 2 - (camera.y - north) * camera.zoom,
    1600 * camera.zoom,
    (1600 - north) * camera.zoom,
  );
  c.filter = "none";
  c.globalAlpha = 1;
  for (const p of g.players) {
    if (p.room || p.hp <= 0) continue;
    const radius = sightRadius(g, p, rules.visionRadius) * camera.zoom;
    const x = w / 2 + (p.x - camera.x) * camera.zoom,
      y = h / 2 + (p.y - camera.y) * camera.zoom;
    const gradient = c.createRadialGradient(x, y, radius * 0.35, x, y, radius);
    gradient.addColorStop(0, "rgba(0,0,0,1)");
    gradient.addColorStop(0.25, "rgba(0,0,0,.92)");
    gradient.addColorStop(0.6, "rgba(0,0,0,.5)");
    gradient.addColorStop(0.82, "rgba(0,0,0,.15)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gradient;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fill();
  }
  for(const source of houseLightSources(g)){
    const radius=source.radius*camera.zoom,x=w/2+(source.x-camera.x)*camera.zoom,y=h/2+(source.y-camera.y)*camera.zoom;
    const glow=c.createRadialGradient(x,y,0,x,y,radius);glow.addColorStop(0,'#000');glow.addColorStop(.55,'#000c');glow.addColorStop(1,'#0000');c.fillStyle=glow;c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill();
  }
  if(roofs.length){
    c.save();c.translate(w/2,h/2);c.scale(camera.zoom,camera.zoom);c.translate(-camera.x,-camera.y);
    maskHouseRoofFog(c,roofs);c.restore();
  }
  c.globalCompositeOperation = "source-over";
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fogCanvas, 0, 0, outputW, outputH);
  ctx.restore();
}
export function drawRain(c,g,camera,w,h,roofOnly=false,layer='all'){
 if(!rainActive(g))return;
 const canopyAt=(x,y)=>{
  for(const p of nearbyScenery(g.scenery,x,y,0)){
   if(p.kind==='tree'&&!p.falling&&Math.abs(x-p.x)<p.size*.32&&Math.abs(y-(p.y-p.size*.23))<p.size*.2)return p.y-p.size*.37;
  }
  return null;
 };
 drawWorldRain(c,g,camera,w,h,weatherIntensity(g),{roofOnly,skipRoof:!roofOnly,canopyAt,layer});
}
