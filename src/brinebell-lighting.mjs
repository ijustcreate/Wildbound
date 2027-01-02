import {brinebellBuildings} from './brinebell-layout.mjs';
import {daylight} from './night-cycle.mjs';

const clamp=v=>Math.max(0,Math.min(1,v));
const occupied=(h,g)=>g.players.some(p=>!p.room&&h.floors.some(f=>p.x>f.x&&p.x<f.x+f.w&&p.y>f.y&&p.y<f.y+f.h));
const lampCache=new WeakMap(),blockCache=new WeakMap();
export function brinebellLampStrength(g){
 const t=g.trainTest,d=t?.design;
 if(!d?.wildLands||d.activeRoom||t.wildLandsOverview||t.activeTwilightReality)return 0;
 const x=clamp((1-daylight(g)-.10)/.75);
 return x*x*(3-2*x);
}
// The fixture is the painted lantern on the right of each door. Use its
// actual ground projection and height, not a generic glow at the house center.
export function brinebellDoorLamps(h){
 let lamps=lampCache.get(h);
 if(lamps)return lamps;
 if(h.key==='beacon'){
  lamps=[-25.6,25.6].map((dx,i)=>({x:h.base.x+h.base.w/2+dx,y:h.base.y+h.base.h+3,height:29,radius:132,intensity:.83,color:'#ffc47b',owner:'brinebell-lamp:'+h.id+':'+i}));
 }else{
  lamps=h.floors.filter((f,i)=>!(h.key==='inn'&&i===0)&&h.x>=f.x&&h.x<=f.x+f.w).map((f,i)=>({
   x:h.x+26,y:f.y+f.h+3,height:32,radius:178,intensity:1.15,color:'#ffc77e',owner:'brinebell-lamp:'+h.id+':'+i
  }));
 }
 lampCache.set(h,lamps);return lamps;
}
function blocksFor(h){
 let blockers=blockCache.get(h);
 if(!blockers){
  blockers=h.floors.map((f,i)=>({id:'brinebell-light-block:'+h.id+':'+i,kind:'building',x:f.x+f.w/2,y:f.y+f.h/2,rootY:f.y+f.h/2,width:f.w,depth:f.h,height:100,lightOpacity:1,lightBlocker:true,lightGeometry:{owner:'brinebell-light-block:'+h.id+':'+i,volumes:[{owner:'brinebell-light-block:'+h.id+':'+i,x:f.x+f.w/2,y:f.y+f.h/2,rx:f.w/2,ry:f.h/2,minZ:0,maxZ:100,shape:'box',opacity:1}]}}));
  blockCache.set(h,blockers);
 }
 return blockers;
}
export function brinebellLampFrame(g,visible){
 const strength=brinebellLampStrength(g);
 if(!strength)return {sources:[],blockers:[]};
 const houses=brinebellBuildings(g.trainTest.design).filter(h=>visible({x:h.base.x+h.base.w/2,y:h.base.y+h.base.h/2},Math.max(h.base.w,h.base.h)/2+180)&&!occupied(h,g));
 const sources=houses.flatMap(h=>brinebellDoorLamps(h).filter(p=>visible(p,p.radius)).map(p=>({...p,flicker:strength*(.985+.015*Math.sin((g.time||0)*1.2+p.x))})));
 // Street lanterns belong to the town hall's furniture list, even when the
 // hall itself is offscreen. Use the actual fixture coordinate and height.
 const hall=brinebellBuildings(g.trainTest.design).find(h=>h.key==='hall');
 for(const f of hall?.furniture||[]){
  if(f.brinebellPart!=='tideLamp'||f.destroyed||f.lightMode==='off')continue;
  const p={x:f.x+f.w/2,y:f.y+f.h-2,height:f.lightHeight||57,radius:235,intensity:1.24,color:'#ffcb83',owner:'brinebell-lamp:'+f.id};
  if(visible(p,p.radius))sources.push({...p,flicker:strength*(.985+.015*Math.sin((g.time||0)*1.2+p.x))});
 }
 // Shade the rear of closed buildings with their existing surveyed floors; do
 // not add opaque blockers for occupied cutaways. With no visible bulbs the
 // rest of the world retains its unmodified lighting field and cache.
 return {sources,blockers:sources.length?houses.flatMap(blocksFor):[]};
}
export const isBrinebellLamp=source=>String(source.owner||'').startsWith('brinebell-lamp:');
// Warm reflected color directly on the door surround. The floor pool remains
// geometry-occluded; the painted facade is a separate upright lit surface.
export function drawBrinebellFacadeLight(c,h,strength){
 if(!strength)return;
 for(const p of brinebellDoorLamps(h)){
  const y=p.y-p.height,r=55;
  c.save();c.globalCompositeOperation='screen';c.globalAlpha*=strength*.72;
  const grad=c.createRadialGradient(p.x,y,1,p.x,y,r);
  grad.addColorStop(0,'#ffc276b5');grad.addColorStop(.35,'#e8a85d82');grad.addColorStop(1,'#d58e3c00');
  c.fillStyle=grad;c.fillRect(Math.max(h.base.x+1,p.x-r),p.y-43,Math.min(h.base.x+h.base.w-1,p.x+r)-Math.max(h.base.x+1,p.x-r),40);c.restore();
 }
}

// Keep the glass at the actual elevated fixture; a restrained core remains
// visible after the scene's night veil. This is independent of the much
// broader ground/reflected pools and does not substitute for them.
export function drawBrinebellLampCores(c,sources){
 c.save();c.globalCompositeOperation='screen';
 for(const light of sources){
  const y=light.y-light.height,r=light.radius>200?23:14;
  c.globalAlpha=light.flicker;
  const halo=c.createRadialGradient(light.x,y,0,light.x,y,r);
  halo.addColorStop(0,'#ffe2a9a0');halo.addColorStop(.26,'#ffcd7750');halo.addColorStop(1,'#ffba5400');
  c.fillStyle=halo;c.fillRect(light.x-r,y-r,r*2,r*2);
 }
 c.restore();
}
