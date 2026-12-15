import {chirp,flutter} from './sparrow-sound.mjs';
import {activeHostile} from './adaptive-music-threat.mjs';
import {groundThreat,forage,stopFeeding} from './sparrow-foraging.mjs';
import {tickWireFlocks,wireFeedingAt,clearWireFlocks} from './wire-sparrows.mjs';
import {drawFlockBird} from './sparrow-art.mjs';
import {encounterRole} from './expedition-trials.mjs';

import {expeditionSceneFor,expeditionSceneKey,expeditionReality} from './expedition-player-layers.mjs';

export function nearbyActors(g,p){
 const t=g.trainTest,key=expeditionSceneFor(g,p);
 if(!t?.expeditionRoomActors||key===expeditionSceneKey(t.design.activeRoom,expeditionReality(g)))return g.enemies;
 return t.expeditionRoomActors[key]?.enemies||[];
}
const scenes=new WeakMap();
const offsets=[[-27,2],[1,-13],[20,9],[-7,17],[33,-9]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const outside=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.vehicleId;
const clamp=x=>Math.max(0,Math.min(1,x));
export const bossActor=e=>!!(e.boss||e.cryptBoss||e.denQueen||e.wildSlimeRole==='boss'||e.trialRole==='boss'||e.kind==='scorpion_boss'||encounterRole(e)==='boss');
export const titleOf=key=>String(key||'Unknown').replace(/[_-]/g,' ').replace(/\b\w/g,s=>s.toUpperCase());
export const actorName=e=>e.denQueen?'Silk Queen':e.wildSlimeRole==='boss'?'Mireheart':e.name||titleOf(e.kind);
export const sceneFor=g=>scenes.get(g);
function scatter(s,g,dt){
 const d=g.trainTest?.design;
 if(d ? !d.wildLands||d.activeRoom : !['forest','grassland','plains'].includes(g.generatedEnvironment)){
  s.flocks.forEach(stopFeeding);clearWireFlocks(g);
  s.flocks=[];return;
 }
 const party=g.players.filter(p=>outside(p)&&(!d||expeditionSceneFor(g,p)==='surface'));
 const threats=party.slice();
 const monsters=party.length?nearbyActors(g,party[0]):[];
 for(const e of monsters||[]){
  // Include the furthest retained cable and its possible feeding sites.
  if(!party.some(p=>Math.abs(e.x-p.x)<1700&&Math.abs(e.y-p.y)<1700))continue;
  if(!activeHostile(e)||e.room||e.hunterPet||e.wildlife||e.controlledBy||e.ownerKey||e.spawnReadyAt>g.time||e.wildSlimeReadyAt>g.time)continue;
  threats.push({x:e.x,y:e.y,monster:true});
 }
 for(const f of s.flocks){
  if(f.age!=null){f.age+=dt;continue;}
  const threat=groundThreat(threats,f.x,f.y,f.offsets||offsets);
  if(threat){stopFeeding(f);f.angle=Math.atan2(f.y-threat.y,f.x-threat.x);f.age=0;f.hop=null;f.fruit=null;}
  else forage(g,f,threats,offsets,dt,wireFeedingAt);
  if(f.age===0)flutter(g,f,f);
  else if(!f.hop&&f.mealTime==null)chirp(g,f,f,dt);
 }
 tickWireFlocks(g,party,s.flocks,offsets,dt,threats);
 if((s.check-=dt)>0)return;
 s.check=.65;
 s.flocks=s.flocks.filter(f=>{
  const keep=party.some(p=>distance(f,p)<950)&&!(f.age>18&&party.every(p=>distance(f,p)>340));
  if(!keep)stopFeeding(f);
  return keep;
 });
 for(const p of party){
  if(s.flocks.length>=8||s.flocks.some(f=>distance(p,f)<390))continue;
  for(let i=0;i<8;i++){
   const a=(s.serial++*2.4)-.45;
   const f={x:Math.round(p.x+Math.cos(a)*253),y:Math.round(p.y+Math.sin(a)*205)};
   if(party.some(q=>distance(q,f)<148)||groundThreat(threats,f.x,f.y,offsets)||offsets.some(([x,y])=>g.blocked?.(f.x+x,f.y+y,6)))continue;
   s.flocks.push(f);break;
  }
 }
}
export function advanceScenes(g,dt,reduced=false){
 let s=scenes.get(g);
 if(!s||s.seed!==g.seed){
  s={seed:g.seed,flocks:[],check:0,serial:0,seen:new WeakSet()};
  scenes.set(g,s);
 }
 if(s.intro){
  const i=s.intro;
  if((i.time+=dt)<i.duration&&i.boss.hp>0&&g.players.includes(i.hero)&&nearbyActors(g,i.hero).includes(i.boss))return true;
  s.intro=null;
 }
 if(!['play','won'].includes(g.phase)||g.roll||g.openingBoard||g.worldTravel||g.trainTest?.wildLandsOverview||g.trainTest?.preparing)return false;
 scatter(s,g,dt);
 const party=g.players.filter(outside);
 if(g.players.some(p=>p.ui))return false;
 for(const hero of party)for(const e of nearbyActors(g,hero)){
  if(e.hp<=0||e.room||e.faction==='ally'||e.faction==='neutral'||e.practiceTarget||e.wildlife||e.spawnReadyAt>g.time||e.wildSlimeReadyAt>g.time||s.seen.has(e)||!bossActor(e))continue;
  if(!(distance(e,hero)<340))continue;
  s.seen.add(e);
  if(s.cooldown>g.time)continue;
  s.cooldown=g.time+5;
  g.onSound?.('bossPhase',e);
  s.intro={boss:e,hero,cameras:new WeakMap(),owner:hero.id,time:0,duration:reduced?1:2.15,reduced};
  return true;
 }
 return false;
}

export function drawFlocks(c,g,air=false){
 const list=scenes.get(g)?.flocks;
 if(!list?.length||g.trainTest?.design.activeRoom||g.trainTest?.activeTwilightReality)return;
 for(const f of list){
  if((f.age!=null)!==air||f.age>2.1)continue;
  (f.offsets||offsets).forEach(([dx,dy],i)=>drawFlockBird(c,f,dx,dy,i,g.time));
 }
}

export function focusBoss(renderer,g){
 const i=scenes.get(g)?.intro;
 if(!i||i.reduced||renderer.cameraOwnerIds?.length&&!renderer.cameraOwnerIds.includes(i.owner))return;
 const k=clamp(Math.min(i.time/.62,(i.duration-i.time)/.68)),mix=k*k*(3-2*k);
 const cam=renderer.camera;
 if(!i.cameras.has(renderer))i.cameras.set(renderer,{x:cam.x,y:cam.y,zoom:cam.zoom});
 const base=i.cameras.get(renderer);
 cam.x=base.x+(i.boss.x-base.x)*mix;
 cam.y=base.y+(i.boss.y-24-base.y)*mix;
 cam.zoom=base.zoom+(Math.max(base.zoom,Math.min(3.5,base.zoom*1.7))-base.zoom)*mix;
}
export function drawBossTitle(renderer,g){
 const i=scenes.get(g)?.intro;
 if(!i)return;
 const c=renderer.ctx,{w,h}=renderer.viewport;
 const fade=i.reduced?1:clamp(Math.min(i.time*3,(i.duration-i.time)*3));
 const bar=Math.round(h*.115*fade),color=i.boss.encounterLightColor|| (i.boss.denQueen?'#c9b8fa':'#f6ca79');
 c.save();c.globalAlpha*=fade;
 c.fillStyle='#100e1bef';c.fillRect(0,0,w,bar);c.fillRect(0,h-bar,w,bar);
 c.fillStyle=color;c.fillRect(0,h-bar,w,2);c.fillRect(0,bar,w,1);
 c.textAlign='center';c.textBaseline='middle';
 c.font='bold '+Math.max(13,Math.round(h*.044))+'px Georgia';
 c.fillText(actorName(i.boss).toUpperCase(),w/2,h-bar/2,w*.84);
 c.font='bold '+Math.max(10,Math.round(h*.022))+'px monospace';
 c.fillText('◆   B O S S   E N C O U N T E R   ◆',w/2,bar/2,w*.72);
 c.restore();
}
