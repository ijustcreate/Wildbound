import {onCourt} from './maple-court.mjs';
import {mapleYardMushroomCandidates} from './maple-yard-mushrooms.mjs';
import {give} from './items.mjs';
import {expeditionReality} from './expedition-player-layers.mjs';
import {STRANGE_MUSHROOM} from './strange-mushroom.mjs';
export const PLANT_SLASH_HP=Object.freeze({cactus:52,bush:34});
export function slashableWildPlant(p){return !!p&&!p.realm&&!p.rose&&!p.votive&&p.destructible!==false&&(p.kind==='cactus'||p.kind==='bush'||String(p.kind).startsWith('forest_round_shrub_'));}
const mushroomAsset=p=>String(p?.forestAsset||p?.kind||'');
export function mushroomYield(p,twilight=false){
 if(p?.mapleYardMushroom)return {type:'yard_mushroom',qty:2};
 const k=mushroomAsset(p);if(/^forest_(porcini|fly_agaric)_/.test(k)){const type=twilight?STRANGE_MUSHROOM:k.includes('fly_agaric')?'red_mushroom':'foraged_mushroom',qty=/trio|patch/.test(k)?3:/pair/.test(k)?2:1;return {type,qty};}
 if(k==='cave_mushroom'||k==='echo_fungus')return {type:twilight?STRANGE_MUSHROOM:'cave_fungus',qty:1};
 return null;
}
const wild=g=>!!g?.trainTest?.design?.wildLands;
const feet=(g,p)=>p.y+(wild(g)?0:14);
const root=o=>Number.isFinite(o.rootY)?o.rootY:o.y+(o.size||32)*.19;
function candidates(g,p,range){
 const t=g.trainTest,list=[],seen=new Set();
 const add=o=>{if(o?.id!=null&&!seen.has(o.id)){seen.add(o.id);list.push(o);}};
 if(wild(g)){
  for(let cy=Math.floor((p.y-range-40)/256);cy<=Math.floor((p.y+range+40)/256);cy++)for(let cx=Math.floor((p.x-range-40)/256);cx<=Math.floor((p.x+range+40)/256);cx++)
   for(const o of t.nativeCollision?.get(cx+':'+cy)||[])add(o);
  // Understory records are the exact visible planted species, not decorative
  // texture pixels. They already have stable region IDs and a bounded seed grid.
  for(const o of t.visibleForest||[])if(Math.abs(o.x-p.x)<range+45&&Math.abs(root(o)-p.y)<range+45)add(o);
 }else for(const o of g.scenery||[])add(o);
 return list;
}
export function applyWildPlantProgress(t,p){
 const saved=t.nativePlantCuts?.[p.id];if(slashableWildPlant(p)&&Number.isFinite(saved)){const max=p.kind==='cactus'?PLANT_SLASH_HP.cactus:PLANT_SLASH_HP.bush;p.plantCutDamage=Math.min(max,Math.max(0,saved));if(p.plantCutDamage>=max)p.depleted=true;}
 if(mushroomYield(p)&&t.pickedWildMushrooms?.[p.id])p.depleted=true;
 return p;
}
export function slashWildPlant(g,p,damage,range){
 if(!g||g.phase!=='play'||g.paused||!p||p.hp<=0||p.room||p.ui||!Number.isFinite(damage)||damage<=0)return false;
 const dir=Math.hypot(p.faceX||0,p.faceY||0)||1;let best=null,distance=range;
 for(const o of candidates(g,p,range)){if(!slashableWildPlant(o)||o.depleted||o.destroyed)continue;
  const dx=o.x-p.x,dy=root(o)-feet(g,p),d=Math.hypot(dx,dy);if(d>distance||d&&((dx*(p.faceX||0)+dy*(p.faceY||0))/d/dir)<.55)continue;best=o;distance=d;}
 if(!best)return false;const max=best.kind==='cactus'?PLANT_SLASH_HP.cactus:PLANT_SLASH_HP.bush;
 best.plantCutDamage=Math.min(max,(best.plantCutDamage||0)+damage);best.hitAt=g.time||g.trainTest?.time||0;
 const broken=best.plantCutDamage>=max;if(broken)best.depleted=true;
 if(wild(g))(g.trainTest.nativePlantCuts??={})[best.id]=best.plantCutDamage;
 (g.effects??=[]).push({x:best.x,y:root(best)-12,particle:'leaf-burst',duration:broken?.65:.34,life:broken?.65:.34,seed:Math.round(best.x*17+root(best))});
 g.onSound?.('harvest',p);if(broken)g.message?.(best.kind==='cactus'?'Cactus cut down.':'Bush cleared.');
 g.uiRevision=(g.uiRevision||0)+1;g.persist?.();return true;
}
export function nearestWildMushroom(g,p){
 if(!g||!p||p.hp<=0||p.room||p.ui||p.trainRide||p.jumpHeight>5)return null;let best=null,distance=34;
 for(const o of onCourt(g.trainTest)?mapleYardMushroomCandidates(g,p,35):candidates(g,p,35)){if(!mushroomYield(o)||o.depleted||o.picked||wild(g)&&g.trainTest.pickedWildMushrooms?.[o.id])continue;const d=Math.hypot(o.x-p.x,root(o)-feet(g,p));if(d<distance){best=o;distance=d;}}
 return best;
}
export function pickWildMushroom(g,p){
 if(g?.phase!=='play'||g.paused)return false;const o=nearestWildMushroom(g,p);if(!o)return false;const reward=mushroomYield(o,expeditionReality(g,p)),inv=structuredClone(p.inventory||[]);
 if(!give(inv,reward.type,reward.qty)){g.message?.('Backpack full. The mushrooms stay here.');return true;}
 p.inventory.splice(0,p.inventory.length,...inv);o.picked=true;o.depleted=true;if(wild(g))(g.trainTest.pickedWildMushrooms??={})[o.id]=true;
 g.uiRevision=(g.uiRevision||0)+1;g.onSound?.('harvest',p);g.message?.(reward.type===STRANGE_MUSHROOM?'Strange mushrooms collected.':'Mushrooms collected.');g.persist?.();return true;
}
export function drawWildPlantScars(c,p){
 if(!slashableWildPlant(p)||!p.plantCutDamage)return;
 const size=p.size||48,x=Math.round(p.x),y=Math.round(root(p)-size*(p.kind==='cactus'?.35:.16)),count=Math.min(3,Math.ceil(p.plantCutDamage/18)),scale=Math.max(1,Math.round(size/38));
 for(let i=0;i<count;i++)for(let j=0;j<5;j++){c.fillStyle=j===0?'#e0ba82':'#a48759';c.fillRect(x+(j-3+i)*scale,y+(j-i*3)*scale,scale,scale);}
}
export function drawMushroomPickPrompt(c,g,p){
 if(!mushroomYield(p)||p.depleted||!(g?.players||[]).some(a=>nearestWildMushroom(g,a)?.id===p.id))return;
 c.save();c.fillStyle='#f3dda5';c.font='bold 8px sans-serif';c.textAlign='center';c.fillText((g.players||[]).some(a=>expeditionReality(g,a)&&nearestWildMushroom(g,a)?.id===p.id)?'Pick Strange Mushrooms':'Pick Mushrooms',Math.round(p.x),Math.round(root(p)-28));c.restore();
}
