import {cemeteryCandleSources} from './cemetery-candle-sources.mjs';
import {COTTAGE} from './keeper-cottage.mjs';
import {yewVotive} from './regions/cemetery/cemetery-tree-art.mjs';
import {vaultIndex,vaultColors} from './cemetery-vaults.mjs';
import {runtimeSun} from './realtime-shadows.mjs';
import {lightOwner,localLightStrength} from './world-lighting.mjs';
import {mistOpacity} from './cemetery-night.mjs';

const tree=p=>p.kind==='leafless_tree'||p.kind==='grave_forest_tree';
const shrub=p=>p.kind==='grave_briar'||p.kind==='bush'||p.kind==='frost_shrub';
const live=p=>!p.falling&&!p.fallen&&!p.depleted&&!p.destroyed&&!p.burning;
export function cemeteryLights(props,mist,dark,time){
 const sources=mist?.lights.slice()||[];
 if(!dark)return sources;
 for(const p of props){
  if(!p.graveyard||!live(p))continue;
  if(p.votive){
   const lamp=yewVotive(p,time);
   sources.push({owner:'votive:'+p.id,x:lamp.x,y:p.rootY,height:p.rootY-lamp.y,
    radius:176,intensity:.88*dark,color:'#ffbd64',flicker:.94+.05*Math.sin(time*8)});
  }
  const scale=p.wildCemeteryScale||1;
  const flame=(dx,z,radius)=>sources.push({owner:lightOwner(p),x:p.x+dx*scale,y:p.rootY??p.y,
   height:z*scale,radius,intensity:(p.kind==='cemetery_gate'?.76:.54)*dark,color:'#ffb460',flicker:.94+.06*Math.sin(time*9+p.x+dx)});
  if(p.kind===COTTAGE){flame(-45,24,104);flame(45,24,104);}
  if(p.kind==='grave_candles')sources.push(...cemeteryCandleSources(p,time,dark));
  if(p.kind==='mausoleum'){
   flame(-34,19,96);flame(34,19,96);
   sources.push({owner:lightOwner(p),x:p.x,y:p.rootY??p.y,height:104*scale,
    radius:134,intensity:.57*dark,color:vaultColors[vaultIndex(p)][1]});
  }
  if(p.kind==='cemetery_gate'&&!p.small){flame(-101,73,128);flame(101,73,128);}
 }
 return sources;
}

// Four world units cover camera snapping even at the minimum cemetery
// zoom (.42). Use each pass's actual painted extents, never just its root.
function outside(view,left,top,w,h){
 return view&&(left>view.right+4||left+w<view.left-4||top>view.bottom+4||top+h<view.top-4);
}

// Small contact patches sit below the mist, even at noon when the cast
// silhouette is short. Keep the gap between gate posts completely clear.
export function drawCemeteryContacts(c,props,view){
 c.save();
 for(const p of props){
  if(!p.graveyard||!live(p))continue;
  const r=tree(p)?32:shrub(p)?19:p.kind==='gravestone'?16:p.kind===COTTAGE?87:p.kind==='mausoleum'?64:0;
  if(!r)continue;
  const y=p.rootY??p.y,ry=tree(p)?10:r>32?9:6;
  if(outside(view,p.x-r,y-ry,2*r,2*ry))continue;
  c.save();c.translate(p.x,y);c.scale(r,ry);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#081319b0');shade.addColorStop(.58,'#10222269');shade.addColorStop(1,'#10222200');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
 }
 c.restore();
}

export function cemeterySky(g,frame){
 const phase=((g.sky?.elapsed||0)%480+480)%480,moon=phase>=300&&phase<450;
 const angle=(runtimeSun(g,206,54).azimuth+(moon?180:0))*Math.PI/180;
 const strength=moon?.74*Math.sin(Math.PI*(phase-300)/150):frame.sun;
 return {x:Math.cos(angle),y:Math.sin(angle),strength,moon,dark:1-(frame.ambient??1)};
}

// Only the current prop is on this surface. Source-atop keeps light off the
// transparent spaces between twigs, iron bars, petals and individual leaves.
const smallPads=new Map(),largePads=new Map();
// Rewriting a just-submitted canvas forces a dependent copy in Chromium.
// Rotate small scratch pads, retaining the original single slot for large art.
let slot=0;
function surface(width,height,edge=false){
 const w=2**Math.ceil(Math.log2(width)),h=2**Math.ceil(Math.log2(height));
 if(!edge)slot=(slot+1)%4;
 const small=w*h<=65536,buffers=small?smallPads:largePads;
 const key=w+','+h+','+edge+','+(small?slot:0);
 if(!buffers.has(key)){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const pen=canvas.getContext('2d');pen.imageSmoothingEnabled=false;
  if(buffers.size>=(small?40:20))buffers.delete(buffers.keys().next().value);
  buffers.set(key,pen);
 }
 return buffers.get(key);
}
// Stationary scenery can retain its already-lit pixels. A local
// light, moving mist, damage or an editor pass always uses live compositing.
const litProps=new Map();
let retainedPixels=0;
function retainedProp(p,frame,sky,mist,time,x,y,half,warmTree){
 if(!Number.isFinite(time)||mist||p.hp<p.maxHp||p.harvest||p.chipped)return;
 if(tree(p)?!(p.size>0&&p.size<=180):!['gravestone','cemetery_fence','grave_fence','grave_briar'].includes(p.kind))return;
 for(const s of frame.sources){
  const r=s.radius||1;
  if(Math.abs(s.x-x)<=r+half&&Math.abs(s.y-y)<=r+14)return;
 }
 // Stagger the sky/shrub refresh across silhouettes. A tiny sun movement
 // should not invalidate every tree in the same display frame.
 const phase=((x*17+y*31)%101+101)%101/101;
 const briar=p.kind==='grave_briar';
 const key=[p.kind,p.x,p.y,p.rootY,p.size,p.seed,p.treeType,p.votive,p.wildCemeteryScale,p.variant,p.orientation,p.tilt,p.moss,
   p.rose,p.picked,p.roseBud,p.flowers,sky.moon,Math.floor(sky.strength*48+phase),
   Math.floor(sky.x*48+phase),Math.floor(sky.y*48+phase),briar?Math.floor(time*5+phase):tree(p)&&p.size>92&&!warmTree?Math.floor(time*5+phase)%25:0].join('/');
 let slot=litProps.get(p);
 if(slot?.key===key)return slot;
 if(!slot){
  while(litProps.size>=384||retainedPixels>6*1024*1024){
   const [oldest,item]=litProps.entries().next().value;
   retainedPixels-=item.pixels;litProps.delete(oldest);
  }
  slot={canvas:document.createElement('canvas'),pixels:0};
  litProps.set(p,slot);
 }
 slot.key=key;slot.ready=false;
 return slot;
}
export function paintCemeteryProp(ctx,p,frame,sky,mist,paint,view,warmTree,time){
 if(!sky||!p.graveyard||(!live(p)&&!(tree(p)&&(p.falling||p.fallen||p.depleted)&&!p.destroyed))||p.size>512)return paint(ctx);
 const tall=tree(p),low=shrub(p),wide=p.kind==='cemetery_gate',building=p.kind==='mausoleum'||p.kind===COTTAGE;
 const ghost=p.kind==='resident'&&typeof p.id==='number';
 const half=ghost?48:tall?Math.ceil(p.size*(p.falling?1.6:.95)+12):wide?120:building?Math.ceil(p.width/2+18):low?26:36;
 const up=ghost?74:tall?Math.ceil(p.size*1.4+16):building?Math.ceil(p.height+50):wide?88:low?42:64;
 const down=tall&&p.falling?Math.ceil(p.size*.9+24):wide?64:24,w=half*2,h=up+down;
 const x=Math.round(p.x),y=Math.round(p.rootY??p.y),left=x-half,top=y-up;
 // Keep tree pose requests warm even when only the next camera move
 // will reveal the canopy. Skip the lighting and rim passes offscreen.
 if(outside(view,left,top,w,h)){
  if(tall)warmTree?.();
  return;
 }
 const cached=live(p)?retainedProp(p,frame,sky,mist,time,x,y,half,warmTree):null;
 // Warming the stream on hits preserves its normal readiness and LRU
 // behavior. A new full-resolution tree invalidates its preview immediately.
 const source=cached&&tall?warmTree?.():null;
 const reuse=cached?.ready&&cached.source===source;
 if(frame.propStats){
  const key=p.kind+(reuse?'Hit':cached?'Miss':'Live');
  frame.propStats[key]=(frame.propStats[key]||0)+1;
 }
 if(reuse){ctx.drawImage(cached.canvas,left,top);return;}
 if(cached){cached.source=source;cached.ready=false;}
 if(cached&&(cached.canvas.width!==w||cached.canvas.height!==h)){
  retainedPixels+=w*h-cached.pixels;cached.pixels=w*h;
  cached.canvas.width=w;cached.canvas.height=h;
 }
 const c=cached?cached.canvas.getContext('2d'):surface(w,h);
 if(cached)c.imageSmoothingEnabled=false;
 c.clearRect(0,0,w,h);c.save();c.translate(-left,-top);
 paint(c);
 c.globalCompositeOperation='source-atop';
 const height=tall?p.size:building?p.height:low?21:36;
 const across=tall?height*.33:low?17:half*.7;
 const dx=sky.x*across,dy=(sky.y*.35-.65)*height*.55;
 const center=y-height*.39;
 const sun=c.createLinearGradient(x+dx,center+dy,x-dx,center-dy);
 sun.addColorStop(0,sky.moon?'#93cae6':'#ffdf96');
 sun.addColorStop(.58,sky.moon?'#54799350':'#b8be7940');
 sun.addColorStop(1,'#152828');
 c.globalAlpha=(tall?.17:.15)*sky.strength;c.fillStyle=sun;c.fillRect(left,top,w,h);
 // A one-pixel difference of the silhouette catches the light on the
 // outer edge of each branch, including the gaps inside a fork.
 if((tall||low)&&sky.strength>.03){
  const rim=surface(w,h,true);
  rim.save();rim.clearRect(0,0,w,h);
  rim.drawImage(c.canvas,0,0,w,h,0,0,w,h);
  rim.globalCompositeOperation='destination-out';
  rim.drawImage(c.canvas,0,0,w,h,-Math.round(sky.x),sky.y>.55?-1:1,w,h);
  rim.globalCompositeOperation='source-in';
  rim.fillStyle=sky.moon?'#86c7ed':'#f5d591';rim.fillRect(0,0,w,h);rim.restore();
  c.globalAlpha=sky.strength*(sky.moon?.37:.24);
  c.drawImage(rim.canvas,0,0,w,h,left,top,w,h);
 }
 for(const s of frame.sources){
  const r=s.radius||1,offset=s.x-x;
  if(Math.abs(offset)>r+half||Math.abs(s.y-y)>r+14)continue;
  const sample={x:x+Math.max(-across,Math.min(across,offset)),y,z:Math.min(height*.65,s.height??30)};
  const power=localLightStrength(frame.field,s,sample,lightOwner(p))*(s.flicker??1);
  if(power<.015)continue;
  const color=/^#[0-9a-f]{6}$/i.test(s.color)?s.color:'#ffd593';
  const cy=y-(s.height??30)+(s.y-y)*.32;
  const pool=c.createRadialGradient(s.x,cy,0,s.x,cy,r);
  pool.addColorStop(0,color);pool.addColorStop(.57,color+'80');pool.addColorStop(1,color+'00');
  c.globalAlpha=Math.min(building?.19:.39,Math.sqrt(power)*.46);c.fillStyle=pool;c.fillRect(left,top,w,h);
 }
 if(mist){
  // Sample just outside the excluded footprint so a passing bank wraps
  // over the near roots instead of disappearing at the trunk center.
  const extent=tall?41:low?15:building?28:13;
  const front=y+(tall?14:low?4:10);

  const veil=c.createLinearGradient(0,y-extent,0,y+4);
  veil.addColorStop(0,'#83bcca00');veil.addColorStop(.65,'#80bbcac0');veil.addColorStop(1,'#91c5ce');
  c.fillStyle=veil;
  const reach=tall?38:half;
  for(let u=-reach;u<reach;u+=4){
   const fog=mistOpacity(mist,{x:x+u+2,y:front});
   c.globalAlpha=Math.min(.7,fog*(low?1.45:1.19));
   c.fillRect(x+u,y-extent,Math.min(4,reach-u),extent+down);
  }
 }
 if(building&&sky.dark>0&&p.wildCemeteryScale){
  const color=vaultColors[vaultIndex(p)][1],cy=y-104*p.wildCemeteryScale;
  c.globalCompositeOperation='lighter';
  c.globalAlpha=.68*sky.dark;
  const glass=c.createRadialGradient(x,cy,2,x,cy,31);
  glass.addColorStop(0,color+'bf');glass.addColorStop(.48,color+'66');glass.addColorStop(1,color+'00');
  c.fillStyle=glass;c.fillRect(x-31,cy-31,62,62);
 }
 c.restore();
 if(cached)cached.ready=true;
 ctx.drawImage(c.canvas,0,0,w,h,left,top,w,h);
}

export function drawVotive(c,p,time,dark){
 if(!live(p))return;
 const {ax,ay,x,y}=yewVotive(p,time);
 c.save();
 for(let n=0;n<23;n++){
  c.fillStyle=n%3?'#23292d':'#a08b5f';
  c.fillRect(ax+Math.round((x-ax)*n/32),ay+n,2,2);
 }
 c.translate(x,y);
 const box=(u,v,w,h,color)=>{c.fillStyle=color;c.fillRect(u,v,w,h);};
 box(-2,-11,5,3,'#84643e');
 for(let n=0;n<4;n++)box(-2-n,-9+n,5+2*n,1,n===2?'#ba9151':'#332d2d');
 box(-5,-5,11,13,'#1b272b');box(-4,-5,9,10,dark>.2?'#d17437':'#776549');
 box(-3,-4,7,7,dark>.2?'#ffc45d':'#b3965c');
 box(-1,-3,3,6,dark>.2?'#fff8b2':'#ddbc74');
 box(-6,-6,13,1,'#cca261');box(-6,5,13,2,'#6a5138');box(-3,7,7,2,'#352c28');
 box(-1,9,3,3,'#be8e47');
 if(dark){
  c.globalCompositeOperation='lighter';c.globalAlpha*=dark*(.76+.08*Math.sin(time*8));
  const halo=c.createRadialGradient(0,0,1,0,0,36);
  halo.addColorStop(0,'#ffce78ca');halo.addColorStop(.34,'#ff953c52');halo.addColorStop(1,'#ff7b3100');
  box(-36,-36,72,72,halo);
 }
 c.restore();
}
