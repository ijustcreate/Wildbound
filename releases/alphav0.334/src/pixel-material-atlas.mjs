import {pixelLightQuality,filmicLight,transmittedLight} from './pixel-light-quality.mjs';
import {ambientOcclusionStrength} from './ambient-occlusion.mjs';
import {diagnosticLightingViewEnabled} from './ao-lighting-view.mjs';
// Materials use one native-pixel periodic height field. Finite differences
// yield a true tangent-space normal field; roughness is separately sampled.
// It is a baked directional response for a 2D canvas, not live 3D PBR.
// Surface probes are source-level diagnostic isolates, not runtime settings.
// Bit 1 height-field relief, 2 specular F0, 4 anisotropy, 8 wear/cavity.
export const MATERIAL_SURFACE_MASK=15;
const SIZE={wood:[188,72],panel:[80,144],masonry:[132,100],cement:[144,108],metal:[112,92],checker:[96,96],carpet:[96,96]};
const configs={
 wood:[.72,.65,.48],panel:[.72,.60,.48],plaster:[.35,.88,.65],
 masonry:[.90,.84,.58],cement:[.65,.83,.64],metal:[.68,.27,.27],
 checker:[.83,.38,.44],carpet:[.34,.97,.72],foliage:[.40,.78,.30],
 wax:[.28,.45,.27],skin:[.21,.62,.36],
};
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const mod=(a,b)=>((a%b)+b)%b;
const hash=(x,y,seed)=>{let z=Math.imul(x+97,0x27d4eb2d)^Math.imul(y+37,0x165667b1)^Math.imul(seed+7,0x9e3779b1);z=Math.imul(z^(z>>>15),0x85ebca6b);return ((z^(z>>>13))>>>0)/4294967295;};
function noise(x,y,period,seed,w,h){const cols=Math.max(1,Math.round(w/period)),rows=Math.max(1,Math.round(h/period)),a=x*cols/w,b=y*rows/h,ix=Math.floor(a),iy=Math.floor(b);let tx=a-ix,ty=b-iy;tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
 const sample=(i,j)=>hash(mod(i,cols),mod(j,rows),seed);
 const u=sample(ix,iy)*(1-tx)+sample(ix+1,iy)*tx,v=sample(ix,iy+1)*(1-tx)+sample(ix+1,iy+1)*tx;return u*(1-ty)+v*ty;
}
function field(material,x,y,seed,w,h){
 const coarse=noise(x,y,12,seed,w,h),fine=noise(x,y,3,seed+1,w,h),grain=noise(x,y,2,seed+2,w,h);
 // Align the baked geometry to the authored plank/brick courses. Repetition
 // periods include the staggered rows, so bevels do not drift across seams.
 const bevel=(a,b,cellW,cellH,shift=0)=>{const u=mod(a-shift,cellW),v=mod(b,cellH),d=Math.min(u,cellW-1-u,v,cellH-1-v);return clamp(d/2.25);};
 let height=.48+(coarse-.5)*.27+(fine-.5)*.14,rough=configs[material]?.[1]??.8;
 if(material==='wood'||material==='panel'){
  const u=material==='panel'?y:x,v=material==='panel'?x:y;
  const row=Math.floor(y/(material==='panel'?36:9)),b=bevel(x,y,material==='panel'?10:47,material==='panel'?36:9,material==='panel'?0:row%2*22);
  height=.19+.55*b+.075*Math.sin((v+coarse*1.8)*Math.PI/2+(fine-.5)*4)+.055*(grain-.5);
  rough+=.09*(fine-.5);
 }else if(material==='metal'||material==='checker'){
  const h=material==='metal'?23:16,w=material==='metal'?28:16,shift=material==='metal'?Math.floor(y/h)%2*9:0;
  height=.18+.57*bevel(x,y,w,h,shift)+(fine-.5)*.06;rough+=.14*(grain-.5);
 }else if(material==='masonry'||material==='cement'){
  const cellH=material==='masonry'?10:27,cellW=material==='masonry'?22:36,shift=Math.floor(y/cellH)%2*(material==='masonry'?11:9);
  height=.16+.57*bevel(x,y,cellW,cellH,shift)+.10*(coarse-.5)+.05*(grain-.5);rough+=.19*(fine-.5);
 }else if(material==='carpet'){
  height=.47+.13*(grain-.5)+.12*Math.sin(x*Math.PI/2)*Math.sin(y*Math.PI/2);rough+=.08*(fine-.5);
 }else if(material==='foliage'||material==='wax'||material==='skin'){
  height=.52+.15*coarse+.06*(fine-.5);rough+=.11*(coarse-.5);
 }
 return [clamp(height),clamp(rough,.14,.98),coarse,fine,grain];
}
const maps=new Map(),lit=new Map(),rects=new Map(),seen=new Map();
let patterns=new WeakMap();
let rectPixels=0,stats={maps:0,atlases:0,rectHits:0,rectBuilds:0,rectFallbacks:0};
const MAX_RECT_PIXELS=2*1024*1024,MAX_RECT_AREA=160*1024,MAX_RECTS=96,MAX_ATLASES=32;
function makeCanvas(w,h){if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);const c=globalThis.document?.createElement?.('canvas');if(c){c.width=w;c.height=h;return c;}return null;}
function getMaps(material,features=0){const existing=maps.get(material);if(existing?.features===features)return existing;const cfg=configs[material]??configs.plaster,seed=Object.keys(configs).indexOf(material)+3;
 const [w,h]=SIZE[material]||[96,96],count=w*h;
 const height=new Float32Array(count),roughness=new Float32Array(count),normal=new Float32Array(count*3),ao=new Float32Array(count);
 const relief=features&1?new Float32Array(count):null,specular=features&2?new Float32Array(count):null,wear=features&8?new Float32Array(count):null,cavity=features&8?new Float32Array(count):null,grainAxis=features&4?new Float32Array(count):null;
 const f0={wood:.10,panel:.13,masonry:.045,cement:.038,metal:.54,checker:.24,carpet:.014,plaster:.035,foliage:.055,wax:.16,skin:.07}[material]??.05;
 const ix=(x,y)=>mod(y,h)*w+mod(x,w);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=ix(x,y),v=field(material,x,y,seed,w,h);height[i]=v[0];roughness[i]=v[1];if(features&2)specular[i]=v[2];if(features&4)grainAxis[i]=v[3];if(features&8)wear[i]=v[2]*.45+v[3]*.55;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=ix(x,y),heightValue=height[i],dx=(height[ix(x+1,y)]-height[ix(x-1,y)])*cfg[0]*3.8,dy=(height[ix(x,y+1)]-height[ix(x,y-1)])*cfg[0]*3.8,len=Math.hypot(dx,dy,1);
  normal[3*i]=-dx/len;normal[3*i+1]=-dy/len;normal[3*i+2]=1/len;
  let pit=0;for(const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]])pit+=Math.max(0,height[ix(x+a,y+b)]-heightValue);
  ao[i]=clamp(pit*.7);
  // Fixed camera: trace three samples into the height field toward the
  // incident light and view, then bake the horizon relief. No sprite UV or
  // world-space collision changes, no per-frame raymarch.
  if(features&1){
   let blocker=0;
   for(let step=1;step<=3;step++)blocker=Math.max(blocker,height[ix(x-step,y-step)]-heightValue-step*.105);
   const viewShift=heightValue<.46?1:0,vis=height[ix(x,y+viewShift)];
   const lip=clamp(heightValue-height[ix(x+1,y+1)],0,.5);
   relief[i]=clamp(blocker*.9,0,.45)+(vis-heightValue)*.18-lip*.34;
  }
  if(features&2){
   const wet=specular[i],polished=clamp((wet-.45)*1.9,0,1);
   // Low, rough mortar cannot shine like polished plate. Shallow coherent
   // wet patches only alter the same light response, not a second overlay.
   const smooth=1-roughness[i];
   specular[i]=clamp(f0*(.42+smooth*.9)+polished*(material==='metal'||material==='checker'?.20:material==='wood'||material==='panel'?.045:.028)*clamp((heightValue-.12)*1.8));
  }
  if(features&4){
   const aligned=material==='panel'?x:y,span=material==='panel'?w:h;
   // Long grain stays directional and periodic with plank/plate tile dimensions.
   const axisNoise=grainAxis[i];
   grainAxis[i]=clamp(.55+Math.sin(aligned*Math.PI*2*Math.max(2,Math.round(span/3))/span+axisNoise*2)*.22+(axisNoise-.5)*.44);
  }
  if(features&8){
   const convex=Math.max(0,heightValue-Math.min(height[ix(x-1,y)],height[ix(x+1,y)],height[ix(x,y-1)],height[ix(x,y+1)]));
   const grainWear=wear[i];
   wear[i]=clamp(convex*2.1)*clamp((grainWear-.24)*1.45)*clamp((heightValue-.26)*2.6);
   cavity[i]=clamp(pit*.85)*clamp((.61-heightValue)*2.2);
  }
 }
 const m={features,width:w,height:h,heights:height,normal,roughness,occlusion:ao,relief,specular,wear,cavity,grainAxis,thickness:cfg[2]};maps.set(material,m);stats.maps++;return m;
}
export function pixelMaterialMaps(material){const m=getMaps(configs[material]?material:'plaster');return {width:m.width,height:m.height,heights:m.heights.slice(),normal:m.normal.slice(),roughness:m.roughness.slice(),occlusion:m.occlusion.slice()};}
const rgb=(s,fallback)=>/^#[\da-f]{6}$/i.test(s||'')?[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)]:fallback;
function overlayAtlas(material,palette,tier,aoAmount){const features=tier===2?MATERIAL_SURFACE_MASK:0;const hi=rgb(palette?.[4],[245,224,177]),lo=rgb(palette?.[0],[50,52,46]);const key=[material,hi.join(','),lo.join(','),tier,aoAmount].join(':');
 let entry=lit.get(key);if(entry){lit.delete(key);lit.set(key,entry);return entry;}
 const m=getMaps(material,features),surface=makeCanvas(m.width,m.height),pen=surface?.getContext('2d');if(!pen)return null;
 const im=pen.createImageData(m.width,m.height),data=im.data;
 // The top-down camera's light/view vectors are fixed for the baked texture.
 // Scene lamps and day/night continue to illuminate the actual geometry.
 const lx=-.50,ly=-.44,lz=.746,half=[-.27,-.24,.933];
 const rest=filmicLight(.86*lz+.21);
 for(let i=0;i<m.width*m.height;i++){
  const nx=m.normal[i*3],ny=m.normal[i*3+1],nz=m.normal[i*3+2],rough=m.roughness[i],nd=Math.max(0,nx*lx+ny*ly+nz*lz);
  const nh=Math.max(0,nx*half[0]+ny*half[1]+nz*half[2]);
  let sheenAccent=0,anisotropicAccent=0;
  let spec=(1-rough)*Math.pow(nh,4+Math.pow(1-rough,2)*36)*(.30+.25*(material==='metal'));
  if(features&2){
   const f0=m.specular[i],gloss=1-rough;
   spec=f0*Math.pow(nh,5+gloss*gloss*34)*(.22+gloss*.94);
   sheenAccent=spec*(material==='metal'?.23:material==='checker'?.15:.055);
  }
  if((features&4)&&['metal','wood','panel','carpet'].includes(material)){
   const axial=material==='panel'?ny:nx,cross=material==='panel'?nx:ny;
   const directional=Math.exp(-(axial*axial*1.2+cross*cross*14)/(Math.max(.18,rough)*1.4));
   const amount=material==='metal'?.15:material==='carpet'?.026:.078;
   spec+=amount*directional*m.grainAxis[i]*Math.pow(nh,5);
   anisotropicAccent=(m.grainAxis[i]-.5)*directional*amount*.75;
  }
  const trans=['foliage','wax','skin'].includes(material)?transmittedLight(nx*lx+ny*ly+nz*lz,m.thickness):0;
  let microAO=m.occlusion[i]*aoAmount*.14,edge=0,shadowRelief=0;
  if(features&1)shadowRelief=m.relief[i]*.43;
  if(features&8){
   // Cavity shading replaces, rather than stacks over, the existing micro AO.
   microAO=Math.max(microAO,m.cavity[i]*aoAmount*.28);
   edge=m.wear[i]*(material==='metal'?.24:material==='checker'?.15:.12)*(.6+.4*nd);
  }
  const response=(filmicLight(.86*nd+.21+spec+trans)-rest)*1.35+(nd-lz)*.15-microAO-shadowRelief+edge+sheenAccent+anisotropicAccent;
  const alpha=clamp(Math.abs(response)*(tier===2?1.48:1.08)+(Math.abs(m.heights[i]-.5)*.025),0,tier===2?.32:.23);
  const positive=response>=0,col=positive?hi:lo;
  // Quantized alpha and palette ramps keep pixel clusters, avoid RGB noise.
  const p=i*4;data[p]=col[0];data[p+1]=col[1];data[p+2]=col[2];data[p+3]=Math.round(alpha*48)*255/48;
 }
 pen.putImageData(im,0,0);entry={canvas:surface,key};lit.set(key,entry);stats.atlases++;
 while(lit.size>MAX_ATLASES){lit.delete(lit.keys().next().value);patterns=new WeakMap();}return entry;
}
function drawMaterialResponse(c,r,material,palette){const q=pixelLightQuality();if(!q.materials||!configs[material]||diagnosticLightingViewEnabled())return;
 const ao=Math.round(ambientOcclusionStrength()*8)/8,entry=overlayAtlas(material,palette,q.materials,ao);if(!entry)return;
 let cache=patterns.get(c);if(!cache){cache=new Map();patterns.set(c,cache);}let pattern=cache.get(entry.key);if(!pattern){try{pattern=c.createPattern(entry.canvas,'repeat')}catch{return}if(!pattern)return;cache.set(entry.key,pattern);while(cache.size>8)cache.delete(cache.keys().next().value);}
 c.save();c.fillStyle=pattern;c.imageSmoothingEnabled=false;c.fillRect(r.x,r.y,r.w,r.h);c.restore();
}
export {drawMaterialResponse as paintPixelMaterialResponse};
// Exact authored rectangle cache. Only opaque, integer, unfiltered,
// source-over native art; transformed geometry is clipped by its caller.
// First encounter paints direct; second caches; recurring draws are 1 blit.
export function paintCachedInterior(c,r,material,palette,raw){
 // Thin trim, arch scanlines and tiny accents already cost fewer commands
 // than a cached image, and are not material surfaces. Leave them authored.
 if(r.w<6||r.h<6||r.w*r.h<100){raw(c,r,material,palette);return;}
 const t=c.getTransform?.();
 const rasterSafe=!t||t.b===0&&t.c===0&&t.a>0&&t.d>0&&[t.a,t.d,t.e,t.f].every(Number.isInteger);
 const opaque=c.globalAlpha===1&&c.globalCompositeOperation==='source-over'&&(!c.filter||c.filter==='none')&&!diagnosticLightingViewEnabled();
 const safe=rasterSafe&&r.w>=1&&r.h>=1&&r.w*r.h<=MAX_RECT_AREA&&[r.x,r.y,r.w,r.h].every(Number.isInteger)&&opaque&&typeof palette?.[0]==='string'&&/^#[\da-f]{6}$/i.test(palette[0]);
 if(!safe){stats.rectFallbacks++;raw(c,r,material,palette);if(opaque)drawMaterialResponse(c,r,material,palette);return;}
 const q=pixelLightQuality(),ao=q.materials?Math.round(ambientOcclusionStrength()*8)/8:0;
 const key=[material,r.x,r.y,r.w,r.h,palette.join(','),q.materials,ao].join(':');let entry=rects.get(key);
 if(entry){rects.delete(key);rects.set(key,entry);stats.rectHits++;c.drawImage(entry.canvas,r.x,r.y);return;}
 if((seen.get(key)||0)<1){seen.set(key,1);while(seen.size>256)seen.delete(seen.keys().next().value);raw(c,r,material,palette);drawMaterialResponse(c,r,material,palette);return;}
 const surface=makeCanvas(r.w,r.h),pen=surface?.getContext('2d');if(!pen){raw(c,r,material,palette);return;}
 pen.imageSmoothingEnabled=false;pen.translate(-r.x,-r.y);raw(pen,r,material,palette);drawMaterialResponse(pen,r,material,palette);
 entry={canvas:surface,pixels:r.w*r.h};rects.set(key,entry);rectPixels+=entry.pixels;stats.rectBuilds++;
 while(rects.size>MAX_RECTS||rectPixels>MAX_RECT_PIXELS){const k=rects.keys().next().value,old=rects.get(k);rectPixels-=old.pixels;rects.delete(k);}
 c.drawImage(surface,r.x,r.y);
}
export function pixelMaterialCacheStats(){return {...stats,rectEntries:rects.size,rectPixels,atlasEntries:lit.size,mapEntries:maps.size};}
export function resetPixelMaterialCache(){rects.clear();seen.clear();lit.clear();patterns=new WeakMap();rectPixels=0;stats={maps:0,atlases:0,rectHits:0,rectBuilds:0,rectFallbacks:0};}
