import {supplyLoot,openWorldChest} from './world-chest.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {dropIceRecipe} from './ice-crafting.mjs';
import {drawStarterChest} from './starter-chest.mjs';
import {drawIceChest} from './ice-chest-art.mjs';
import {ensureChestCritter,drawChestCritter} from './supply-chest-critters.mjs';
import {supplyChestShape} from './terrain-support.mjs';
import {supplyChestOffPath,supplyShelterRank} from './wild-chest-placement.mjs';
// A small, seeded supply route, selected from ground reachable from the board.
export const LEVEL_SUPPLIES = {
 swamp:{item:'fern_pendant',name:'Bayou supplies',color:'#bac77f'},
 caverns:{item:'jade_pendant',name:'Cavern supplies',color:'#8fc6cc'},
 shadow:{item:'fern_pendant',name:'Veil supplies',color:'#bba0cd'},
 forest: {item:'fern_pendant',name:'Woodland supplies',color:'#8fb779'},
 desert: {item:'sunstone_pendant',name:'Dune supplies',color:'#d7b568'},
 ice: {item:'snowflake_pendant',name:'Winter supplies',color:'#b5e5ef'},
 house: {item:'hearth_pendant',name:'Homestead supplies',color:'#c99777'},
 temple: {item:'jade_pendant',name:'Temple supplies',color:'#83d4b9'},
 beach: {item:'fern_pendant',name:'Coastal supplies',color:'#84ded2'},
};
export function seedSupplyChests(g, force=false) {
 if(!force && Array.isArray(g.supplyChests))return;
 // Older winter caches are replaced by the shared, capped chest system.
 g.scenery=g.scenery.filter(s=>s.kind!=='winter_cache');
 const step=32, seen=new Set(), queue=[], candidates=[];
 const clear=(x,y,doors=false)=>!g.blocked(x,y,12,false,false,doors,g.house?0:14);
 // The four board approaches provide equivalent connected starting points.
 for(const [x,y] of [[800,688],[800,912],[656,800],[944,800]])if(clear(x,y)){queue.push({x,y});seen.add(x+','+y);}
 for(let head=0;head<queue.length;head++){
  const a=queue[head];
  if(Math.hypot(a.x-800,a.y-800)>180 && supplyChestOffPath(g,a.x,a.y) && [0,Math.PI/2,Math.PI,Math.PI*1.5].every(t=>clear(a.x+Math.cos(t)*20,a.y+Math.sin(t)*20)))candidates.push(a);
  for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const x=a.x+dx,y=a.y+dy,key=x+','+y;
   if(x<64||y<64||x>1536||y>1536||seen.has(key))continue;
   seen.add(key);
   if(clear(x,y,true)&&clear(a.x+dx/2,a.y+dy/2,true))queue.push({x,y});
  }
 }
 // Shuffle once at generation, never while rendering or resuming a saved run.
 for(let i=candidates.length-1;i>0;i--){const j=Math.min(i,Math.floor(g.random()*(i+1)));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
 // Stable shuffled order within each shelter tier; no extra random rolls.
 const shelter=new Map(candidates.map(a=>[a,supplyShelterRank(a,g.scenery)]));candidates.sort((a,b)=>shelter.get(b)-shelter.get(a));
 const count=1+Math.min(2,Math.floor(g.random()*3)),theme=LEVEL_SUPPLIES[g.generatedEnvironment]||LEVEL_SUPPLIES.forest;
 g.supplyChests=[];
 for(const a of candidates){
  if(g.supplyChests.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<220))continue;
  const chest={...a,id:'supply:'+g.seed+':'+g.supplyChests.length,biome:g.generatedEnvironment,opened:false,...theme,potions:1+Math.min(2,Math.floor(g.random()*3)),reward:g.random()<.12?theme.item:null};
  ensureChestCritter(chest,g.generatedEnvironment,g);g.supplyChests.push(chest);
  if(g.supplyChests.length>=count)break;
 }
}
export function openSupplyChest(g,p){
 if(p.room||p.hp<=0)return false;
 const chest=(g.supplyChests||[]).filter(c=>!c.broken&&Math.hypot(c.x-p.x,c.y-p.y)<60).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
 if(!chest)return false;
 const top=supplyChestShape(chest);
 if((p.groundHeight||0)>=top.height-1&&p.x>=top.x&&p.x<=top.x+top.w&&p.y>=top.y&&p.y<=top.y+top.h){
  const dx=Math.abs(p.faceX||0)>=Math.abs(p.faceY||0)?Math.sign(p.faceX||1):0,dy=dx?0:Math.sign(p.faceY||1);
  p.x+=dx*26;p.y+=dy*26;p.groundHeight=0;p.jumpHeight=0;p.jumpVelocity=0;
 }
 supplyLoot(chest);
 chest.opened=true;
 emitGameplayFx(g,'chest',chest);
 openWorldChest(g,p,{kind:'supply',index:g.supplyChests.indexOf(chest)},chest.name||'Supply chest');
 g.onSound('chestOpen',chest);g.persist();return true;
}
export function drawSupplyChest(c,g,a){
 if(a.broken){c.save();for(const p of a.debris||[]){c.fillStyle=p.color;c.fillRect(p.x,p.y,p.w,p.h);}c.restore();return;}
 c.save();c.translate(a.x,a.y);
 const biome=a.biome||g.generatedEnvironment;
 if(biome==='ice')drawIceChest(c,0,2,a.opened,7/11);
 else{
  c.fillStyle='#0005';c.beginPath();c.ellipse(0,5,15,4,0,0,7);c.fill();
  c.save();c.scale(.25,.25);drawStarterChest(c,{x:0,y:0},a.opened?1:0);
  if(biome==='desert'){
   const lid=-38-(a.opened?18:0);
   c.fillStyle='#b69259';c.fillRect(-44,lid+2,88,4);c.fillStyle='#ddc087';c.fillRect(-34,lid,68,4);c.fillRect(-12,lid-2,36,3);
  }c.restore();
 }
 if(!a.broken&&g.players.some(p=>!p.room&&p.hp>0&&Math.hypot(p.x-a.x,p.y-a.y)<70)){
  const text=(a.name||'Supplies')+' · '+(g.controlLabels?.interact||'E / Y');c.font='9px sans-serif';c.textAlign='center';const w=c.measureText(text).width;c.fillStyle='#102c25ed';c.fillRect(-w/2-5,-31,w+10,15);c.fillStyle='#fff0c9';c.fillText(text,0,-20);
 }c.restore();drawChestCritter(c,a,g.time||0);
}
