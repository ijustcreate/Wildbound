import {pixelLightQuality} from './pixel-light-quality.mjs';
// Approximate air-water Fresnel reflectance using Schlick's angular term.
// The authored sprite reflection still supplies the reflected geometry.
export const SCHLICK_WATER_GLSL='float waterFresnel(float cosine){float x=1.-clamp(cosine,0.,1.);return .0204+.9796*x*x*x*x*x;}';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function waterFresnel(cosine){return .0204+.9796*(1-clamp(cosine))**5;}
export function opticalFogOpacity(density,layers=1){return 1-Math.exp(-Math.max(0,density)*Math.max(0,layers)*.55);}
const TAU=Math.PI*2,CAUSTIC_SIZE=64,BLOOM_SIZE=32;
const caustics=new Map(),patterns=new WeakMap(),blooms=new Map(),MAX_CAUSTIC=26,MAX_BLOOM=16;
const stats={causticBuilds:0,bloomBuilds:0,causticDraws:0,bloomDraws:0};
function canvas(n){
 const out=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):globalThis.document?.createElement('canvas');
 if(!out)return null;out.width=out.height=n;return out;
}
function causticTile(frame,count){
 const key=count+':'+frame;if(caustics.has(key))return caustics.get(key);
 const out=canvas(CAUSTIC_SIZE);if(!out)return null;const c=out.getContext('2d');if(!c)return null;
 const im=c.createImageData(CAUSTIC_SIZE,CAUSTIC_SIZE),phase=frame*TAU/count;
 // Periodic, warped surface-wave focusing network, rather than a full-frame
 // additive filter. Thin quantized ridges and brighter converging crossings.
 for(let y=0;y<CAUSTIC_SIZE;y++)for(let x=0;x<CAUSTIC_SIZE;x++){
  const u=x*TAU/CAUSTIC_SIZE,v=y*TAU/CAUSTIC_SIZE;
  const a=Math.abs(Math.sin(u*3+.58*Math.sin(2*v+phase)+.22*Math.cos(4*v-phase)));
  const b=Math.abs(Math.sin(v*3+.66*Math.sin(2*u-phase)+.17*Math.cos(4*u+phase)));
  const ridge=Math.max(0,1-Math.min(a,b))**7;
  const convergence=Math.max(0,1-Math.max(a,b))**4;
  const intensity=clamp(ridge*(.48+.24*Math.sin(u+v+phase))+.45*convergence);
  const alpha=Math.round(intensity*8)*15,i=(y*CAUSTIC_SIZE+x)*4;
  im.data[i]=225+Math.round(convergence*26);im.data[i+1]=237+Math.round(convergence*18);im.data[i+2]=192+Math.round(convergence*35);im.data[i+3]=alpha;
 }
 c.putImageData(im,0,0);if(caustics.size>=MAX_CAUSTIC)caustics.delete(caustics.keys().next().value);caustics.set(key,out);stats.causticBuilds++;return out;
}
// Caller clips to actual wet path and shallow depth mask. Tile origin stays
// in world coordinates when the camera or split-screen viewport moves.
export function paintPixelCaustics(c,area,time,{strength=.45,scale=3,offsetX=0,offsetY=0,path=null,quality=pixelLightQuality()}={}){
 if(!quality.water||!quality.foamFrames||!c?.createPattern||!(strength>0))return false;
 const count=quality.foamFrames,frame=((Math.floor(time*7)%count)+count)%count,key=count+':'+frame;
 const tile=causticTile(frame,count);if(!tile)return false;
 let cache=patterns.get(c);if(!cache){cache=new Map();patterns.set(c,cache);}
 let record=cache.get(key);if(!record||record.tile!==tile){const pattern=c.createPattern(tile,'repeat');if(!pattern)return false;if(cache.size>=MAX_CAUSTIC)cache.delete(cache.keys().next().value);record={pattern,tile};cache.set(key,record);}
 const {left,top,width,height}=area,period=CAUSTIC_SIZE*scale;
 if(!(width>0&&height>0))return false;
 const driftX=Math.floor(time*2.3)%period,driftY=Math.floor(time*1.6)%period;
 record.pattern.setTransform({a:scale,b:0,c:0,d:scale,e:offsetX+driftX,f:offsetY+driftY});
 c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=clamp(strength);c.fillStyle=record.pattern;if(path)c.fill(path);else c.fillRect(left,top,width,height);c.restore();stats.causticDraws++;return true;
}
function colorChannels(color){
 const raw=String(color||'');if(/^#[\da-f]{6}$/i.test(raw))return [1,3,5].map(i=>parseInt(raw.slice(i,i+2),16));
 const nums=raw.split(',').map(Number);return nums.length===3&&nums.every(Number.isFinite)?nums.map(v=>Math.round(clamp(v,0,255))):[255,215,150];
}
function bloomTile(color){
 const channels=colorChannels(color),key=channels.join(',');if(blooms.has(key))return blooms.get(key);
 const out=canvas(BLOOM_SIZE);if(!out)return null;const c=out.getContext('2d');if(!c)return null;
 const im=c.createImageData(BLOOM_SIZE,BLOOM_SIZE);
 for(let y=0;y<BLOOM_SIZE;y++)for(let x=0;x<BLOOM_SIZE;x++){
  const r=Math.hypot((x+.5-BLOOM_SIZE/2)/(BLOOM_SIZE/2),(y+.5-BLOOM_SIZE/2)/(BLOOM_SIZE/2));
  const tail=clamp(1-r),core=Math.exp(-r*r*20),halo=Math.exp(-r*r*5);
  const i=(y*BLOOM_SIZE+x)*4;
  for(let k=0;k<3;k++)im.data[i+k]=Math.round(channels[k]+(255-channels[k])*core*.20);
  im.data[i+3]=Math.round(clamp((.48*core+.52*halo)*tail*1.2)*180);
 }
 c.putImageData(im,0,0);if(blooms.size>=MAX_BLOOM)blooms.delete(blooms.keys().next().value);blooms.set(key,out);stats.bloomBuilds++;return out;
}
// A local emissive halo stamp, not a screen blur. Caller has already clipped
// the light through its real terrain/occlusion mask. Canvas remains native.
export function paintPixelEmission(c,{x=0,y=0,radius,color,strength},{quality=pixelLightQuality()}={}){
 if(!quality.atmosphere||!(radius>0)||!(strength>0))return false;
 const stamp=bloomTile(color);if(!stamp)return false;const spread=Math.max(8,Math.round(radius*(quality.atmosphere>1?.49:.41)));
 c.save();c.imageSmoothingEnabled=false;c.globalCompositeOperation='screen';c.globalAlpha*=clamp(strength*(quality.atmosphere>1?.95:.65),0,.38);
 c.drawImage(stamp,Math.round(x-spread),Math.round(y-spread),spread*2,spread*2);c.restore();stats.bloomDraws++;return true;
}
export const pixelWaterAtmosphereStats=()=>({...stats,causticTiles:caustics.size,bloomTiles:blooms.size,bytes:caustics.size*CAUSTIC_SIZE**2*4+blooms.size*BLOOM_SIZE**2*4,limits:{caustic:MAX_CAUSTIC,bloom:MAX_BLOOM}});
