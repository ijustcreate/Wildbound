import {DIRECTIONAL_FX_PRESETS,drawDirectionalFx,directionalFxMeta,validDirectionalFx} from './directional-fx.mjs';
export {DIRECTIONAL_FX_PRESETS};
import {resetTwilightFireCoverage,noteTwilightFireCoverage,isOrdinaryFireParticle} from './twilight-fire-coverage.mjs';
import {beats,beatTime} from './pixel-beats.mjs';
import {CARTOON_EFFECTS,FX_STYLES} from './cartoon-fx-presets.mjs';
import {drawCartoonFX} from './cartoon-fx-render.mjs';
import {PIXEL_EFFECTS} from './pixel-fx-presets.mjs';
import {drawPixelFX} from './pixel-fx-render.mjs';
import {PIXELFX_EFFECTS,validPixelEffect,drawPixelFx,pixelFxExtent} from './pixelfx-runtime.mjs';
import {GAMEPLAY_FX_PRESETS,GAMEPLAY_FX_ALIASES} from './gameplay-fx-presets.mjs';
export {loadParticleSprites,particleSpriteStatus} from './particle-sprites.mjs';
// Seeded, time-sampled particles: bounded cost, no simulation state in saved games.
export const PARTICLE_KEY='wildbound-particles-v1';
const baseEffects={
  'blade-spark':{name:'Energy blade contact sparks',count:8,life:.38,speedX:0,speedY:-22,spread:13,gravity:67,size:2,orbit:1,shape:'streak',blend:'lighter',start:'#fff1cd',end:'#ec8144'},
  'blade-trail-red':{name:'Red energy blade movement trail',count:9,life:.38,speedX:0,speedY:-2,spread:8,gravity:0,size:2,orbit:5,shape:'square',blend:'lighter',start:'#fff1ed',end:'#ff263f'},
  'blade-trail-blue':{name:'Blue energy blade movement trail',count:9,life:.38,speedX:0,speedY:-2,spread:8,gravity:0,size:2,orbit:5,shape:'square',blend:'lighter',start:'#e9fbff',end:'#238dff'},
  'blade-trail-green':{name:'Green energy blade movement trail',count:9,life:.38,speedX:0,speedY:-2,spread:8,gravity:0,size:2,orbit:5,shape:'square',blend:'lighter',start:'#f1ffed',end:'#31dc58'},
  'cinder-trail':{name:'Cinder · ground fire trail',count:7,life:1.4,speedX:0,speedY:-14,spread:6,gravity:-3,size:2,orbit:2,shape:'square',blend:'lighter',start:'#ffe69b',end:'#e34d22'},
  'portal-runes':{name:'Storage portal · flowing energy',description:'Short wisps curl around the aperture and fade into its dark center.',count:28,life:2.8,speedX:0,speedY:-5,spread:4,gravity:0,size:1,orbit:20,shape:'square',motion:'portal',blend:'lighter',start:'#b5f3dc',end:'#386a79',loop:true},
  ...CARTOON_EFFECTS,
  ...PIXEL_EFFECTS,
  ...PIXELFX_EFFECTS,
  'storage-portal':{...PIXELFX_EFFECTS['pfx-arcane-portal'],name:'Storage portal · PixelFX',pxScale:1.2},
  'arrow-splash':{name:'Arrow water impact',count:7,life:.4,speedX:0,speedY:-22,spread:12,gravity:95,size:2,orbit:3,shape:'square',blend:'source-over',start:'#e3fffa',end:'#4da8c1'},
  'vine-sap-cut':{name:'Vine cut green sap',count:7,life:.36,speedX:0,speedY:-20,spread:12,gravity:90,size:2,orbit:1,shape:'square',blend:'source-over',start:'#c8f77b',end:'#4d8d42'},
  'vine-sap-hit':{name:'Plant wound sap',count:6,life:.42,speedX:0,speedY:-25,spread:17,gravity:100,size:2,orbit:1,shape:'square',blend:'source-over',start:'#dbff93',end:'#518943'},
  'vine-sap-death':{name:'Plant defeat sap',count:15,life:.64,speedX:0,speedY:-35,spread:27,gravity:95,size:3,orbit:2,shape:'square',blend:'source-over',start:'#c3f47d',end:'#395f33'},
  'slime-hit-forest':{name:'Forest slime hit splatter',count:6,life:.38,speedX:0,speedY:-25,spread:20,gravity:105,size:3,orbit:2,shape:'square',blend:'source-over',start:'#b7e84b',end:'#2d7136'},
  'slime-hit-desert':{name:'Desert slime hit splatter',count:6,life:.38,speedX:0,speedY:-25,spread:20,gravity:105,size:3,orbit:2,shape:'square',blend:'source-over',start:'#f2c54c',end:'#985033'},
  'slime-hit-ice':{name:'Ice slime hit splatter',count:6,life:.38,speedX:0,speedY:-25,spread:20,gravity:105,size:3,orbit:2,shape:'square',blend:'source-over',start:'#70d9e7',end:'#274c89'},
  'slime-hit-temple':{name:'Temple slime hit splatter',count:6,life:.38,speedX:0,speedY:-25,spread:20,gravity:105,size:3,orbit:2,shape:'square',blend:'source-over',start:'#91d16a',end:'#285849'},
  'slime-hit-beach':{name:'Beach slime hit splatter',count:6,life:.38,speedX:0,speedY:-25,spread:20,gravity:105,size:3,orbit:2,shape:'square',blend:'source-over',start:'#75e0cf',end:'#286e78'},
  'slime-hit-graveyard':{name:'Graveyard slime hit splatter',count:6,life:.38,speedX:0,speedY:-25,spread:20,gravity:105,size:3,orbit:2,shape:'square',blend:'source-over',start:'#a79bdb',end:'#3d376e'},
  'slime-hit-house':{name:'House slime hit splatter',count:6,life:.38,speedX:0,speedY:-25,spread:20,gravity:105,size:3,orbit:2,shape:'square',blend:'source-over',start:'#e28ba6',end:'#623d67'},
  'rock-fragments':{name:'Rock projectile fragments',count:12,life:.42,speedX:0,speedY:-38,spread:32,gravity:110,size:3,orbit:3,shape:'square',blend:'source-over',start:'#b6b3a5',end:'#47544c'},
  'salvage-hands':{name:'Salvage hand sparks',count:6,life:.45,speedX:0,speedY:-5,spread:4,gravity:2,size:1,orbit:2,shape:'square',blend:'lighter',start:'#e7f8de',end:'#7dcdd8'},
  'salvage-burst':{name:'Salvage completion burst',count:12,life:.3,speedX:0,speedY:-9,spread:12,gravity:22,size:1,orbit:3,shape:'star',blend:'lighter',start:'#fff0be',end:'#cbb17e'},
  'scooby-snack-sparkle':{name:'Scooby Snack sparkles',count:4,life:.72,speedX:0,speedY:-12,spread:20,gravity:-4,size:1,orbit:4,shape:'star',blend:'lighter',start:'#fff7cf',end:'#e2a944'},
  'purple-aura':{name:'Necromancer purple aura',count:28,life:1.2,speedX:0,speedY:-8,spread:38,gravity:-4,size:3,orbit:14,shape:'star',blend:'lighter',start:'#f2b4ff',end:'#6e2eaa'},
  'purple-eyes':{name:'Warlock eyes',count:8,life:.7,speedX:0,speedY:-2,spread:12,gravity:0,size:2,orbit:5,shape:'star',blend:'lighter',start:'#fff0ff',end:'#a936e8'},
  'pink-sparkle':{name:'GM item sparkle',count:10,life:1,speedX:0,speedY:-9,spread:18,gravity:0,size:2,orbit:9,shape:'star',blend:'lighter',start:'#fff0ff',end:'#ff63bb'},
  splash:{name:'Water entry splash',count:24,life:.8,speedX:0,speedY:-32,spread:28,gravity:95,size:3,orbit:7,shape:'square',blend:'source-over',start:'#e3fffa',end:'#4da8c1'},
  'jump-splash':{name:'Jump water impact',count:42,life:1,speedX:0,speedY:-55,spread:62,gravity:110,size:5,orbit:16,shape:'square',blend:'source-over',start:'#e3fffa',end:'#4da8c1'},
  bubbles:{name:'Diving bubbles',count:7,life:.65,speedX:0,speedY:-12,spread:12,gravity:0,size:2,orbit:3,shape:'square',blend:'source-over',start:'#dbfff9',end:'#6ab8ce'},
  'swim-wake':{name:'Swimming wake',count:10,life:.65,speedX:0,speedY:2,spread:20,gravity:0,size:2,orbit:8,shape:'square',blend:'source-over',start:'#b5f4e9',end:'#3c91a7'},
  torch:{name:'Temple torch fire',count:44,life:1.1,speedX:0,speedY:-25,spread:7,gravity:-9,size:4,orbit:0,shape:'square',blend:'lighter',start:'#fff0a3',end:'#e74c21'},
  'campfire-flame':{name:'Campfire flame',count:20,life:1.2,speedX:0,speedY:-28,spread:12,gravity:-10,size:5,orbit:2,shape:'square',blend:'lighter',start:'#fff1a2',end:'#e24a20',loop:true},
  'campfire-smoke':{name:'Campfire smoke',count:7,life:3.2,speedX:2,speedY:-14,spread:9,gravity:-2,size:5,orbit:3,shape:'square',blend:'source-over',start:'#d4d0b7',end:'#58645c',loop:true},
  'campfire-embers':{name:'Campfire embers',count:7,life:.8,speedX:0,speedY:-34,spread:20,gravity:-4,size:2,orbit:4,shape:'square',blend:'lighter',start:'#ffe58b',end:'#e34d20',loop:true},
  rain:{name:'Rain study (preview only)',count:160,life:.8,speedX:-28,speedY:230,spread:500,gravity:0,size:1,orbit:0,shape:'streak',blend:'source-over',start:'#abcbd8',end:'#608fa8'},
  knockout:{name:'Knocked-out stars',count:7,life:2,speedX:0,speedY:-12,spread:3,gravity:0,size:3,orbit:15,shape:'star',blend:'source-over',start:'#fff5ba',end:'#d6ad5b'},
};
const replacements={'torch':'torch','campfire-flame':'campfire','splash':'splash','jump-splash':'splash','swim-wake':'wake','bubbles':'bubbles','salvage-burst':'salvage'};
export const DEFAULT_EFFECTS={...baseEffects,...GAMEPLAY_FX_PRESETS,...DIRECTIONAL_FX_PRESETS,...Object.fromEntries(Object.entries(replacements).map(([slot,id])=>[slot,{...GAMEPLAY_FX_PRESETS['game-'+id],...(slot==='jump-splash'?{pxScale:1.35}:{}),loop:['torch','campfire-flame','swim-wake'].includes(slot)}]))};
// Older editor saves included every stock preset. Upgrade untouched stock copies, preserving authored changes.
function oldStockCopy(id,value){const base=baseEffects[id];return !!replacements[id]&&base&&Object.keys(base).length===Object.keys(value).length&&Object.keys(base).every(k=>JSON.stringify(base[k])===JSON.stringify(value[k]));}
export const LIMITS={count:[1,400,1],life:[.1,30,.1],speedX:[-300,300,1],speedY:[-300,300,1],spread:[0,600,1],gravity:[-150,150,1],size:[1,16,.5],orbit:[0,100,1],pxScale:[.1,4,.05],pxAngle:[-360,360,1]};
export function validEffect(v){return !!v&&typeof v.name==='string'&&v.name.trim().length>0&&v.name.length<=60&&Object.entries(LIMITS).filter(([k])=>!k.startsWith('px')).every(([k,[a,b]])=>Number.isFinite(v[k])&&v[k]>=a&&v[k]<=b)&&(!v.pixelfx||validPixelEffect(v))&&(!v.directionalFx||validDirectionalFx(v))&&(v.count%1===0)&&['square','star','streak','sprite'].includes(v.shape)&&(!v.fx||FX_STYLES.includes(v.fx))&&(v.shape!=='sprite'||FX_STYLES.includes(v.fx))&&(v.loop===undefined||typeof v.loop==='boolean')&&(!v.description||(typeof v.description==='string'&&v.description.length<=400))&&['source-over','lighter'].includes(v.blend)&&/^#[0-9a-f]{6}$/i.test(v.start)&&/^#[0-9a-f]{6}$/i.test(v.end);}
export const effects=structuredClone(DEFAULT_EFFECTS);
try{const data=JSON.parse(globalThis.localStorage?.getItem(PARTICLE_KEY)||'{}');for(const [id,v]of Object.entries(data))if(/^[a-z0-9_-]{1,60}$/.test(id)&&validEffect(v)&&!oldStockCopy(id,v))effects[id]=v;for(const [alias,slot]of Object.entries(GAMEPLAY_FX_ALIASES)){if(data[slot]&&validEffect(data[slot]))effects[alias]=effects[slot];else if(data[alias]&&validEffect(data[alias])&&!oldStockCopy(alias,data[alias]))effects[slot]=effects[alias];}}catch{}
export function saveEffect(id,value){if(!/^[a-z0-9_-]{1,60}$/.test(id)||!validEffect(value))throw Error('Invalid effect settings');const slot=GAMEPLAY_FX_ALIASES[id]||id,updates={[id]:structuredClone(value),[slot]:structuredClone(value)};for(const [alias,target]of Object.entries(GAMEPLAY_FX_ALIASES))if(target===slot)updates[alias]=structuredClone(value);const next={...effects,...updates};globalThis.localStorage?.setItem(PARTICLE_KEY,JSON.stringify(next));Object.assign(effects,updates);}
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
export function particleSamples(effect,time,seed=0){
 if(effect.motion==='portal')return portalParticleSamples(effect,time,seed);
 const points=[];
 for(let i=0;i<effect.count;i++){
  const phase=time/effect.life+i/effect.count,cycle=Math.floor(phase),u=phase-cycle,t=u*effect.life,n=i+cycle*719+seed;
  const angle=time*2+i*6.283/effect.count;
  points.push({x:(noise(n)-.5)*effect.spread+effect.speedX*t+Math.cos(angle)*effect.orbit,y:effect.speedY*t+.5*effect.gravity*t*t+Math.sin(angle)*effect.orbit*.28,u,size:effect.size*(1-u*.7),alpha:Math.min(1,u*12)*(1-u)});
 }return points;
}
export function portalParticleSamples(effect,time,seed=0){
 const t=Number.isFinite(time)?time:0;
 return Array.from({length:effect.count},(_,i)=>{
  const phase=t/effect.life+i/effect.count,u=phase-Math.floor(phase),n=i+seed;
  const position=v=>{
   const a=n*2.399963+v*2.4+t*.3,r=(1.2-v*.55)*(effect.orbit/20)+(noise(n)-.5)*effect.spread*.025;
   return {x:Math.cos(a)*19*r+effect.speedX*v*.15,y:-29+Math.sin(a)*39*r+effect.speedY*v*.3};
  };
  const p=position(u),tail=position(Math.max(0,u-.026));
  return {...p,tailX:tail.x,tailY:tail.y,u,size:effect.size,alpha:Math.sin(u*Math.PI)**1.5*.65};
 });
}
const frames=new WeakMap(),palettes=new WeakMap();
export function beginParticleFrame(c,{budget=768,maxEmitters=48,maxPixelFx=12,quality=1,reducedMotion=false}={}){
 resetTwilightFireCoverage(c);
 const state={budget:Math.max(0,Math.min(2000,budget|0)),maxEmitters:Math.max(0,Math.min(100,maxEmitters|0)),quality:Math.max(.2,Math.min(1,quality)),reducedMotion:!!reducedMotion,maxPixelFx:Math.max(0,Math.min(24,maxPixelFx|0)),pixelFxEmitters:0,draws:0,emitters:0,culled:0};frames.set(c,state);return state;
}
export const particleFrameStats=c=>({...frames.get(c)});
// Sprite-sheet effects share the existing native particle raster allowance.
export function reserveDirectionalParticleFrame(c,drawCount=1){
 const frame=frames.get(c);if(!frame)return true;
 if(frame.emitters>=frame.maxEmitters||frame.pixelFxEmitters>=frame.maxPixelFx||frame.draws+drawCount>frame.budget)return false;
 frame.emitters++;frame.pixelFxEmitters++;frame.draws+=drawCount;return frame;
}
export function drawParticleEffect(c,id,x,y,time,seed=0,context){
 let effect=typeof id==='string'?effects[id]:id;if(!effect)return;
 if(effect.directionalFx){
  const m=directionalFxMeta(effect.directionalFx);if(!m)return;
  if(!effect.loop&&time>effect.life)return;
  const angle=(effect.pxAngle||0)*Math.PI/180;
  const faceX=(context?.directionalFaceX??context?.actor?.faceX??Math.sin(angle))*(effect.pxFlip?-1:1),faceY=context?.directionalFaceY??context?.actor?.faceY??Math.cos(angle);
  const sample=effect.loop?Math.max(0,time)%effect.life*(m.frames/m.fps)/effect.life:time;
  if(drawDirectionalFx(c,effect.directionalFx,x,y,sample,{size:Math.min(384,m.cell*effect.pxScale),faceX,faceY,loop:effect.loop,duration:effect.life,seed,layer:context?.layer||'both',permit:reserveDirectionalParticleFrame}))return;
  // Explicitly bound sheet is still loading: use the original slot effect,
  // when it exists, rather than blocking gameplay on image decoding.
  const fallback=context?.fallbackSlot||(typeof id==='string'?id:null);effect=DEFAULT_EFFECTS[fallback];if(!effect||effect.directionalFx)return;
 }

 if(effect.loop&&(id==='torch'||id==='fire'||id==='campfire-flame'||id==='campfire-embers'||effect.pixelfx?.startsWith('fire/')))time=beatTime(time,beats.fire);
 if(effect.loop&&Number.isFinite(time)&&time>=0)time%=effect.life;
 const frame=context?.heldTorch?undefined:frames.get(c);if(frame&&(frame.emitters>=frame.maxEmitters||frame.draws>=frame.budget))return;
 // World-to-screen culling before allocating, preparing colors or transforming.
 if(c.getTransform&&c.canvas){const m=c.getTransform(),sx=m.a*x+m.c*y+m.e,sy=m.b*x+m.d*y+m.f,extent=(effect.pixelfx?pixelFxExtent(effect):effect.spread+effect.orbit+Math.abs(effect.speedY)*effect.life+Math.abs(effect.gravity)*effect.life**2+180)*Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d));if(sx+extent<0||sy+extent<0||sx-extent>c.canvas.width||sy-extent>c.canvas.height){if(frame)frame.culled++;return;}}
 if(effect.pixelfx&&frame&&frame.pixelFxEmitters>=frame.maxPixelFx)return;
 if(frame)frame.emitters++;
 // These are the actual accepted visible fire particle draws, including
 // authored torch/campfire presets from any scene, rather than a global
 // recolor of unrelated gold sparkles.
 if(isOrdinaryFireParticle(id,effect)){
  const extent=effect.pixelfx?pixelFxExtent(effect):effect.spread+effect.orbit+Math.abs(effect.speedY)*effect.life+Math.abs(effect.gravity)*effect.life**2+effect.size*4;
  noteTwilightFireCoverage(c,x,y,Math.max(8,extent*.75),Math.max(12,extent));
 }
 if(effect.pixelfx){if(frame){frame.draws++;frame.pixelFxEmitters++;}c.save();c.translate(x,y);c.globalCompositeOperation=effect.blend;if(frame?.reducedMotion){c.globalAlpha*=.55;time=effect.life*.45;}drawPixelFx(c,effect,time,seed,frame?.quality??1,context);c.restore();return;}
 const alpha=c.globalAlpha??1;c.save();c.translate(x,y);c.globalCompositeOperation=frame?.reducedMotion?'source-over':effect.blend;
 const spend=()=>{if(frame){if(frame.draws>=frame.budget)return false;frame.draws++;}return true;};
 if(effect.fx&&effect.shape==='sprite'){
  const stamp=(sprite,px,py,w,h,angle,opacity)=>{if(!spend())return;if(frame?.reducedMotion){angle=0;opacity*=.55;}c.globalAlpha=alpha*opacity;c.save();c.translate(px,py);if(angle)c.rotate(angle);if(sprite)c.drawImage(sprite,-w/2,-h/2,w,h);else{c.fillStyle=effect.start;c.fillRect(-2,-2,4,4);}c.restore();};
  if(frame?.reducedMotion&&effect.fx==='pixel-black-hole')time=effect.life*.5;
  const quality=frame?.quality??1;const draw=effect.fx.startsWith('pixel-')?drawPixelFX:drawCartoonFX;draw(c,effect,time,seed,stamp,Math.max(1,Math.floor(effect.count*quality)));c.restore();return;
 }
 let palette=palettes.get(effect);if(!palette||palette.start!==effect.start||palette.end!==effect.end){const a=rgb(effect.start),b=rgb(effect.end);palette={start:effect.start,end:effect.end,colors:Array.from({length:16},(_,n)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*n/15)).join(',')})`)};palettes.set(effect,palette);}
 const count=Math.min(effect.count,Math.floor(effect.count*(frame?.quality??1))||1);
 if(effect.motion==='portal'){
  // Draw-time portal sampling is scalar and budget-aware. The public sample
  // API remains available to editors, but no cloned effect, output array,
  // point objects or position closures are allocated by the live renderer.
  const t=Number.isFinite(time)?time:0,s=Math.max(1,Math.round(effect.size));
  for(let i=0;i<count;i++){
   if(!spend())break;
   const phase=t/effect.life+i/count,u=phase-Math.floor(phase),n=i+seed;
   const v=Math.max(0,u-.026),offset=(noise(n)-.5)*effect.spread*.025;
   const a=n*2.399963+u*2.4+t*.3,r=(1.2-u*.55)*(effect.orbit/20)+offset;
   const ta=n*2.399963+v*2.4+t*.3,tr=(1.2-v*.55)*(effect.orbit/20)+offset;
   const px=Math.cos(a)*19*r+effect.speedX*u*.15,py=-29+Math.sin(a)*39*r+effect.speedY*u*.3;
   const tx=Math.cos(ta)*19*tr+effect.speedX*v*.15,ty=-29+Math.sin(ta)*39*tr+effect.speedY*v*.3;
   const opacity=Math.sin(u*Math.PI)**1.5*.65;
   c.fillStyle=palette.colors[Math.min(15,Math.floor(u*16))];
   c.globalAlpha=alpha*opacity*.25;c.fillRect(Math.round(tx),Math.round(ty),s,s);
   c.globalAlpha=alpha*opacity;c.fillRect(Math.round(px),Math.round(py),s,s);
  }
  c.restore();return;
 }
 for(let i=0;i<count;i++){
  if(!spend())break;
  const phase=time/effect.life+i/count,cycle=Math.floor(phase),u=phase-cycle,t=u*effect.life,n=i+cycle*719+seed,angle=time*2+i*6.283/count;
  const x=Math.round((noise(n)-.5)*effect.spread+effect.speedX*t+Math.cos(angle)*effect.orbit),y=Math.round(effect.speedY*t+.5*effect.gravity*t*t+Math.sin(angle)*effect.orbit*.28),s=Math.max(1,Math.round(effect.size*(1-u*.7)));
  c.globalAlpha=alpha*Math.min(1,u*12)*(1-u);c.fillStyle=palette.colors[Math.min(15,Math.floor(u*16))];
  if(effect.shape==='star'){c.fillRect(x-s,y,s*2+1,1);c.fillRect(x,y-s,1,s*2+1);}
  else if(effect.shape==='streak'){for(let k=0;k<7;k++)c.fillRect(x+Math.round(k*effect.speedX/Math.max(1,Math.abs(effect.speedY))),y+k*2,s,2);}
  else c.fillRect(x-s/2,y-s/2,s,s);
 }c.restore();
}
const pool=[],owned=new WeakSet();
export function expireEffects(effects,dt){
 let n=0;
 for(const f of effects){
  f.life-=dt;
  if(f.life>0)effects[n++]=f;
  else if(owned.has(f)&&pool.length<48){
   owned.delete(f);
   for(const key of Object.keys(f))delete f[key];
   pool.push(f);
  }
 }
 effects.length=n;
 return effects;
}
export function spawnParticleEffect(game,id,x,y,seed=0){
 const effect=effects[id];if(!effect)return false;
 game.effects||=[];
 let n=0;for(const f of game.effects)if(f.particle&&++n>=48)return false;
 const slot=pool.pop()||{};
 owned.add(slot);game.effects.push(Object.assign(slot,{particle:id,x,y,life:effect.life,duration:effect.life,seed}));return true;
}
