// Room-local crystal illumination. Reuses the renderer's bounded point-light
// masks and real height-aware shadow projector, not a new full-room shader.
import {HIVE_CHAMBERS,HIVE_FIXTURES,OLTHOI_HIVE_BOUNDS as B,hiveFloorMargin,hiveSurface} from './olthoi-hive-layout.mjs';
import {WorldLightRenderer,localLightStrength,groundShadowPolygon} from './world-lighting.mjs';
import {carriedLight,carriedLanternEdge} from './night-cycle.mjs';
import {actorRadius,clearShot} from './navigation.mjs';
import {actorRenderSize,PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {reduceEffects} from './simulation-cadence.mjs';
import {classicOlthoiEyePoints} from './olthoi-classic-art.mjs';
import {hiveLarvaEyePoints} from './olthoi-hive-ecology-art.mjs';
import {hiveCareRenderPose} from './olthoi-hive-ecology.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const CELL=96,gridKey=(x,y)=>Math.floor(x/CELL)+':'+Math.floor(y/CELL);
const palettes={
 wet:{light:'#72adc3',edge:'#263d4d',shade:'#426779',base:'#6ea6b6',bright:'#aadddf',core:'#e1f4ea'},
 royal:{light:'#b28edc',edge:'#42324b',shade:'#69517d',base:'#a38bc6',bright:'#d4bdef',core:'#f4e7ff'},
 egg:{light:'#e0b17a',edge:'#4b362d',shade:'#876044',base:'#be935f',bright:'#f0d29b',core:'#fff1c7'},
 shell:{light:'#a2c8bc',edge:'#33443c',shade:'#56756a',base:'#82a999',bright:'#c0e1ce',core:'#edf8e3'},
 stone:{light:'#80b0b7',edge:'#344249',shade:'#50757c',base:'#82afba',bright:'#b5dade',core:'#e6efe3'}
};
let staticScene;
function makeScene(){
 const crystals=[],walls=[],buckets=new Map();
 const add=v=>{walls.push(v);const key=gridKey(v.x,v.y),list=buckets.get(key)||[];if(!buckets.has(key))buckets.set(key,list);list.push(v);};
 // Sample only the true rock bank, never floor or water. These boxes are
 // lighting volumes, not extra collision. Bucketed once per room revision.
 for(let y=10;y<B.h;y+=20)for(let x=10;x<B.w;x+=20){
  const m=hiveFloorMargin(x,y);if(m<-12&&m>-34)add({owner:'hive-wall:'+x+':'+y,x,y,rx:9,ry:9,minZ:0,maxZ:64,shape:'box',opacity:.96});
 }
 for(const q of HIVE_FIXTURES)add({owner:'hive-fixture:'+q.id,x:q.x,y:q.y,rx:q.rx*.76,ry:q.ry*.78,minZ:0,maxZ:q.kind==='royal'?52:q.kind==='pillar'?34:q.kind==='eggs'?14:19,shape:'ellipsoid',opacity:.88});
 for(const q of HIVE_CHAMBERS){
  const candidates=q.points.filter(([x,y])=>y<q.y-12&&hiveFloorMargin(x,y)<9&&hiveFloorMargin(x,y)>-14).sort((a,b)=>a[1]-b[1]);
  const count=['royal','nursery','brood'].includes(q.id)?2:1;
  const picked=[];
  for(const [wx,wy] of candidates){
   if(picked.length>=count||picked.some(a=>distance(a,{x:wx,y:wy})<64))continue;
   const dx=q.x-wx,dy=q.y-wy,len=Math.hypot(dx,dy)||1;let at=null;
   for(let step=5;step<65;step+=3){const x=wx+dx/len*step,y=wy+dy/len*step;if(hiveFloorMargin(x,y)>13){at={x:Math.round(x),y:Math.round(y)};break;}}
   if(!at)continue;
   const palette=palettes[q.tint]||palettes.stone,radius=q.id==='royal'?176:q.id==='nursery'||q.id==='brood'?145:q.id.includes('pocket')||q.id.includes('scrape')?92:136;
   const crystal={...at,wx,wy,owner:'hive-crystal:'+q.id+':'+picked.length,room:null,height:24,radius,intensity:q.tint==='royal'?1.08:1.01,color:palette.light,palette,seed:crystals.length};
   picked.push({x:wx,y:wy});crystals.push(crystal);
  }
 }
 return {crystals,walls,buckets,revision:32901};
}
export const underhiveLightingGeometry=()=>staticScene??=makeScene();
function candidates(scene,source){
 const r=source.radius+18,loX=Math.floor((source.x-r)/CELL),hiX=Math.floor((source.x+r)/CELL),loY=Math.floor((source.y-r)/CELL),hiY=Math.floor((source.y+r)/CELL),list=[];
 for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++)for(const v of scene.buckets.get(x+':'+y)||[])if(distance(v,source)<r)list.push(v);
 return list;
}
const lightFrames=new WeakMap();
export function underhiveLightingFrame(renderer,g,party,visible,actors){
 const scene=underhiveLightingGeometry(),cam=renderer.camera,portable=!!globalThis.wildboundHandheld?.enabled,pressure=reduceEffects(g),quality=pixelLightQuality(g);
 const visibleCrystals=scene.crystals.filter(s=>visible(s,s.radius+10));
 const crystalSources=visibleCrystals.slice().sort((a,b)=>distance(a,cam)-distance(b,cam)).slice(0,portable?9:13);
 const held=[];
 for(const p of party){if(p.hp<=0||p.room||p.hidden)continue;const light=carriedLight(p,.32);if(!light)continue;
  const lantern=['lantern','dreamember_lantern'].some(k=>[p.equipment?.hand1,p.equipment?.hand2].includes(k)),torch=[p.equipment?.hand1,p.equipment?.hand2].includes('torch'),equipped=lantern||torch||!!p.equipment?.hand1&&light.intensity>.45;
  const radius=Math.min(light.radius||150,equipped?Math.round((lantern?210:176)*Math.min(1.35,light.lanternGrowth||1)):132);
  held.push({...light,...carriedLanternEdge(p,g.time),x:p.x,y:p.y,owner:'actor:'+p.id,height:(torch?31:27)+(p.jumpHeight||0),radius,room:null});
 }
 const sources=crystalSources.concat(held);
 let memo=lightFrames.get(renderer);if(!memo){memo={stamp:-1,dynamic:[],scene,staticNear:new Map()};lightFrames.set(renderer,memo);}
 const rate=portable?(pressure?6:10):14,stamp=Math.floor((g.trainTest.time||g.time||0)*rate),dynamicEnabled=renderer.dynamicShadows!==false&&!pressure;
 if(memo.stamp!==stamp||memo.dynamicEnabled!==dynamicEnabled||memo.game!==g){
  memo.stamp=stamp;memo.game=g;memo.dynamicEnabled=dynamicEnabled;memo.dynamic=dynamicEnabled?actors.filter(a=>a.hp>0&&!a.room&&!a.swimming&&!a.hidden&&visible(a,250)).map(a=>{
   const r=actorRadius(a),size=party.includes(a)?PLAYER_RENDER_SIZE:actorRenderSize(a),height=a.hiveRole==='queen'?Math.min(76,size*1.2):a.hiveRole?size*.9:size*.72;
   const q=portable?6:4;
   return {owner:'actor:'+a.id,x:Math.round(a.x/q)*q,y:Math.round(a.y/q)*q,rx:Math.max(4,r*.85),ry:Math.max(3,r*.53),minZ:(a.jumpHeight||0),maxZ:(a.jumpHeight||0)+height,shape:'cylinder',opacity:.92};
  }):[];
 }
 const nearCache=new WeakMap(),field={staticRevision:scene.revision,revision:scene.revision+stamp,volumes:scene.walls,
  near(source){let found=nearCache.get(source);if(found)return found;const key=source.owner+':'+Math.round(source.x/12)+':'+Math.round(source.y/12)+':'+source.radius;
   let base=memo.staticNear.get(key);if(!base){base=candidates(scene,source);memo.staticNear.set(key,base);if(memo.staticNear.size>64)memo.staticNear.delete(memo.staticNear.keys().next().value);}
   const moving=memo.dynamic.filter(v=>v.owner!==source.owner&&distance(v,source)<source.radius+v.rx).sort((a,b)=>distance(a,source)-distance(b,source)).slice(0,portable?12:20);
   found=base.concat(moving);nearCache.set(source,found);return found;
  }};
 return {time:g.time||0,ambient:0,sun:0,room:null,sources,field,quality,crystals:visibleCrystals,carried:held,dynamicCount:memo.dynamic.length};
}
const p=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
const polygon=(c,color,coords)=>pixelPolygon(c,coords.map(([x,y])=>({x,y})),color);
function paintHiveCrystalArt(c,s,emissive=false){
 const {wx:x,wy:y,palette:q,seed}=s;
 // Irregular embedded chitin-sized mineral cluster, roots sunk into rock.
 // Its source coordinates are a dry foot just inside this exact wall.
 const count=4;
 for(let i=0;i<count;i++){
  const xx=x+(i-1.5)*5,yy=y+Math.abs(i-1.4)*2-5,h=12+(seed*7+i*11)%13,w=3+(i+seed)%3;
  if(!emissive){
   polygon(c,q.edge,[[xx-w-1,yy],[xx-w,yy-h*.65],[xx+1,yy-h],[xx+w,yy-h*.65],[xx+w+1,yy],[xx,yy+4]]);
   polygon(c,q.shade,[[xx-w,yy-1],[xx-w+1,yy-h*.65],[xx+1,yy-h+1],[xx+w-1,yy-h*.63],[xx+w,yy],[xx,yy+2]]);
   polygon(c,q.base,[[xx-w+1,yy-1],[xx-w+1,yy-h*.65],[xx+1,yy-h+1],[xx+2,yy-h*.55],[xx,yy+1]]);
   polygon(c,q.bright,[[xx-w+2,yy-h*.6],[xx+1,yy-h+1],[xx+2,yy-h*.55],[xx,yy-h*.35]]);
  }else{
   // Small emissive facets, not a drawn full-bright sticker or huge halo.
   polygon(c,q.base,[[xx-w+1,yy-1],[xx-w+1,yy-h*.65],[xx+1,yy-h+1],[xx+1,yy-h*.48],[xx,yy+1]]);polygon(c,q.bright,[[xx-w+2,yy-h*.6],[xx+1,yy-h+1],[xx+1,yy-h*.55],[xx,yy-h*.35]]);p(c,xx,yy-h+2,1,3,q.core);p(c,xx-1,yy-h*.55,1,4,q.bright);

  }
 }
}
// The authored crystal geometry is immutable. Each real wall source owns
// two tiny original-pixel stamps (base and emission); only a one-pixel
// glint changes with time. No reraster of mineral polygons per frame.
const crystalArtCache=new WeakMap();
export function drawHiveCrystalArt(c,s,time,emissive=false){
 let stamps=crystalArtCache.get(s);if(!stamps){stamps=[];crystalArtCache.set(s,stamps);}
 const layer=emissive?1:0;
 if(!stamps[layer]){const cv=document.createElement('canvas');cv.width=48;cv.height=40;paintHiveCrystalArt(cv.getContext('2d'),{...s,wx:24,wy:32},!!layer);stamps[layer]=cv;}
 c.save();c.imageSmoothingEnabled=false;c.drawImage(stamps[layer],s.wx-24,s.wy-32);c.restore();
 if(emissive)for(let i=0;i<4;i++)if(Math.sin(time*1.8+s.seed*.7+i*.9)>.55){const xx=s.wx+(i-1.5)*5,yy=s.wy+Math.abs(i-1.4)*2-5,h=12+(s.seed*7+i*11)%13;p(c,xx+1,yy-h*.72,1,2,s.palette.core);}
}
// Canvas2D's transformed destination-out paths are ignored by the NAPI
// native QA backend. Use the shared actual groundShadowPolygon projector
// but write its vertices directly into the low-resolution light texture.
// This is also valid on Chromium and avoids repeatedly translating paths.
function makeUnderhiveRenderer(){return new class UnderhiveLightRenderer extends WorldLightRenderer{
 drawGround(ctx,frame,visible){
  this.groundSlots??=new Map();this.groundBytes??=0;
  ctx.save();ctx.globalCompositeOperation='screen';ctx.imageSmoothingEnabled=true;
  for(const source of frame.sources){
   const radius=source.radius;if(!visible(source,radius))continue;
   const cells=Math.ceil(radius/4),width=cells*2,step=radius/cells,slot=source.owner;
   const casters=frame.field.near(source),moving=casters.filter(v=>String(v.owner).startsWith('actor:')).map(v=>[v.owner,v.x,v.y,v.minZ,v.maxZ].join(',')).join(';');
   const baseSignature=[Math.round(source.x/8),Math.round(source.y/8),Math.round((source.height||30)/4),source.color,source.intensity,radius,frame.field.staticRevision].join(':'),sig=baseSignature+':'+moving;
   let cached=this.groundSlots.get(slot);
   if(!cached||cached.signature!==sig){
    const cv=cached?.canvas||document.createElement('canvas'),base=cached?.baseCanvas||document.createElement('canvas');if(cv.width!==width||cv.height!==width){cv.width=width;cv.height=width;}if(base.width!==width||base.height!==width){base.width=width;base.height=width;}
    const cut=(c,v)=>{if(v.owner===source.owner)return;const poly=groundShadowPolygon(source,v,radius);if(!poly.length)return;
     c.globalAlpha=v.opacity??1;c.beginPath();for(let i=0;i<poly.length;i++){const x=cells+(poly[i][0]-source.x)/step,y=cells+(poly[i][1]-source.y)/step;if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();c.fill();};
    if(!cached||cached.baseSignature!==baseSignature){
     const c=base.getContext('2d'),rgb=source.color.match(/[0-9a-f]{2}/gi)?.map(v=>parseInt(v,16))||[255,199,111],a=clamp((source.intensity??1)*.9*(1-(source.height||30)/radius));
     c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,width,width);const grad=c.createRadialGradient(cells,cells,0,cells,cells,cells);
     for(const [stop,level] of [[0,1],[.28,.76],[.62,.30],[1,0]])grad.addColorStop(stop,'rgba('+rgb.join(',')+','+(a*level)+')');
     c.fillStyle=grad;c.fillRect(0,0,width,width);c.globalCompositeOperation='destination-out';c.fillStyle='#000';
     for(const v of casters)if(!String(v.owner).startsWith('actor:'))cut(c,v);
     c.globalAlpha=1;c.globalCompositeOperation='source-over';
    }
    // The immobile rock and fixture masks are reused. At most 12 portable
    // motion casters are projected on a small copy, at quantized cadence.
    const c=cv.getContext('2d');c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,width,width);c.drawImage(base,0,0);c.globalCompositeOperation='destination-out';c.fillStyle='#000';
    for(const v of casters)if(String(v.owner).startsWith('actor:'))cut(c,v);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';const bytes=width*width*8;this.groundBytes+=bytes-(cached?.bytes||0);cached={canvas:cv,baseCanvas:base,baseSignature,signature:sig,bytes};this.groundSlots.set(slot,cached);
   }
   ctx.globalAlpha=.22*(source.flicker??1);const r=radius*(source.radiusFlicker??1);ctx.drawImage(cached.canvas,source.x-r,source.y-r,r*2,r*2);this.groundSlots.delete(slot);this.groundSlots.set(slot,cached);
  }
  while(this.groundSlots.size>48||this.groundBytes>4*1024*1024){const k=this.groundSlots.keys().next().value;this.groundBytes-=this.groundSlots.get(k).bytes;this.groundSlots.delete(k);}
  ctx.restore();
 }
 drawNightVeil(ctx,frame,bounds,w,h,dark){
  const width=Math.max(1,Math.ceil(w/2)),height=Math.max(1,Math.ceil(h/2)),sx=width/(bounds.right-bounds.left),sy=height/(bounds.bottom-bounds.top);
  this.nightVeil??=document.createElement('canvas');const cv=this.nightVeil;if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height;}
  const c=cv.getContext('2d');c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,width,height);c.fillStyle='rgba(12,17,27,'+clamp(dark*.48)+')';c.fillRect(0,0,width,height);
  c.globalCompositeOperation='destination-out';c.imageSmoothingEnabled=true;
  for(const source of frame.sources){const mask=this.groundSlots.get(source.owner);if(!mask)continue;const r=source.radius*(source.radiusFlicker??1);c.globalAlpha=source.flicker??1;c.drawImage(mask.canvas,(source.x-r-bounds.left)*sx,(source.y-r-bounds.top)*sy,r*2*sx,r*2*sy);}
  c.globalCompositeOperation='source-over';c.globalAlpha=1;ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(cv,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);ctx.restore();
 }
}();}
export function drawUnderhiveGroundLighting(renderer,c,frame,visible){
 renderer.underhiveLights??=makeUnderhiveRenderer();
 renderer.underhiveLights.drawGround(c,frame,visible);
}
function blockedByForeground(point,actor,actors){
 for(const q of HIVE_FIXTURES){if(q.y+q.ry<actor.y)continue;const h=q.kind==='royal'?55:q.kind==='pillar'?40:q.kind==='eggs'?22:21;
  if(Math.abs(point.x-q.x)<q.rx*.8&&point.y>q.y-h&&point.y<q.y+q.ry)return true;
 }
 for(const a of actors){if(a===actor||a.hp<=0||a.hidden||a.y<=actor.y+2)continue;const r=actorRadius(a),h=a.hiveRole==='queen'?72:a.hiveRole?48:32;
  if(Math.abs(point.x-a.x)<r*.9&&point.y>a.y-h&&point.y<a.y+3)return true;
 }
 return false;
}
const eyeSightCache=new WeakMap();
export function drawUnderhiveIllumination(renderer,c,g,frame,w,h,party,actors,visible){
 const cam=renderer.camera,hx=w/2/cam.zoom,hy=h/2/cam.zoom,bounds={left:cam.x-hx,right:cam.x+hx,top:cam.y-hy,bottom:cam.y+hy};
 renderer.underhiveLights.drawNightVeil(c,frame,bounds,w,h,1.30);
 // Reuse the already-occluded native light textures as a restrained
 // post-veil color fill. This restores the actual warm/blue source hue
 // and makes the dark, projected actor and wall shadow silhouettes legible.
 c.save();c.globalCompositeOperation='screen';c.imageSmoothingEnabled=true;
 for(const source of frame.sources){const slot=renderer.underhiveLights.groundSlots?.get(source.owner);if(!slot)continue;const r=source.radius*(source.radiusFlicker??1);
  c.globalAlpha=(source.inventoryLight?.44:.36)*(source.flicker??1);
  c.drawImage(slot.canvas,source.x-r,source.y-r,r*2,r*2);
 }
 c.restore();
 // Emission drawn after shared darkness, but only for visible real eyes
 // with a player line of sight and no front-depth actor/fixture obstruction.
 for(const s of frame.crystals)if(visible(s,30))drawHiveCrystalArt(c,s,g.time,true);
 let eyeMemo=eyeSightCache.get(renderer);if(!eyeMemo||eyeMemo.game!==g){eyeMemo={game:g,records:new WeakMap()};eyeSightCache.set(renderer,eyeMemo);}
 const viewerKey=party.map(p=>[p.id,Math.round(p.x/8),Math.round(p.y/8),p.hp>0].join(',')).join(';'),eyeStamp=Math.floor((g.trainTest.time||g.time||0)*10);
 const canSee=a=>{const key=viewerKey+':'+Math.round(a.x/8)+':'+Math.round(a.y/8)+':'+eyeStamp,old=eyeMemo.records.get(a);if(old?.key===key)return old.visible;
  const visible=party.some(p=>p.hp>0&&!p.room&&distance(p,a)<420&&clearShot(g,p,a,2));eyeMemo.records.set(a,{key,visible});return visible;
 };
 for(const a of actors){if(!a.hiveRole||a.hp<=0||!visible(a,80)||!canSee(a))continue;
  const size=actorRenderSize(a),pose=hiveCareRenderPose(a),eyes=classicOlthoiEyePoints(pose,g.time,size),owner='actor:'+a.id;
  if(!eyes.length)continue;
  const lit=frame.sources.reduce((n,s)=>distance(s,a)>s.radius? n:Math.max(n,localLightStrength(frame.field,s,{x:a.x,y:a.y,z:Math.min(48,size*.73)},owner)),0);
  c.save();c.globalAlpha*=clamp(.85-lit*.6,.28,.85);
  for(const e of eyes){if(blockedByForeground(e,a,actors))continue;p(c,e.x-1,e.y-1,4,3,'#8d332e');p(c,e.x,e.y,2,1,a.hiveRole==='queen'?'#fbb3df':'#ff9b78');p(c,e.x,e.y,1,1,'#ffe1bc');}
  c.restore();
 }
 for(const b of g.trainTest.olthoiEcology?.brood||[])if((b.stage==='larva'||b.stage==='emerge')&&visible(b,12)&&canSee(b)){
  c.save();c.globalAlpha*=.65;for(const e of hiveLarvaEyePoints(b))p(c,e.x,e.y,1,1,'#ef9a6f');c.restore();
 }
}
