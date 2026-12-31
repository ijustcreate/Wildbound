// Native ground infestation: small deterministic, room-local cellular membrane.
// No web nodes, actor clones or per-frame canvas effects. Only live hive actors
// maintain and extend it. Player and monster contact sample the same tile mask.
import {MOONBLOSSOM_ROOM,MOONBLOSSOM_BOUNDS,MOONBLOSSOM_HEARTH,moonblossomBlocked} from './moonblossom-sanctum-layout.mjs';
export const HIVE_CREEP_CELL=12,HIVE_CREEP_LIMIT=265;
const CELL=HIVE_CREEP_CELL,W=Math.floor(MOONBLOSSOM_BOUNDS.w/CELL),H=Math.floor(MOONBLOSSOM_BOUNDS.h/CELL);
const kinds=new Set(['xeno_stalker','xeno_queen','hive_skitterling','hive_brood_egg']);
export const isHiveCreepCreature=a=>kinds.has(a?.kind);
const room=g=>g.trainTest?.design.activeRoom===MOONBLOSSOM_ROOM;
const layer=g=>g.trainTest?.activeTwilightReality?'twilight:moonblossom-sanctum':MOONBLOSSOM_ROOM;
const stateFor=g=>room(g)?g.trainTest.hiveCreep?.[layer(g)]:null;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const key=(i,j)=>i<0||i>=W||j<0||j>=H?-1:j*W+i;
const keyAt=(x,y)=>key(Math.floor(x/CELL),Math.floor(y/CELL));
const center=k=>({x:(k%W+.5)*CELL,y:(Math.floor(k/W)+.5)*CELL});
const neighbors=k=>{const i=k%W,j=Math.floor(k/W);return [key(i-1,j),key(i+1,j),key(i,j-1),key(i,j+1)].filter(n=>n>=0);};
const noise=(a,b=0)=>{let n=Math.imul((a+9473)^(b+71),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
const legal=new Set(),sets=new WeakMap(),art=new WeakMap();
for(let k=0;k<W*H;k++){
 const {x,y}=center(k);
 // Full tile is clear, not merely its midpoint. Always protect the hearth
 // and egress from the same collision footprint used by native movement.
 if(!moonblossomBlocked(x,y,Math.ceil(CELL*Math.SQRT2/2)+1)&&Math.hypot(x-MOONBLOSSOM_HEARTH.landing.x,y-MOONBLOSSOM_HEARTH.landing.y)>=82)legal.add(k);
}
export const hiveCreepCellAllowed=k=>legal.has(k);
function indexed(s){
 if(!s||!Array.isArray(s.cells))return null;
 let index=sets.get(s);if(index?.cells===s.cells)return index.set;
 const set=new Set(s.cells.filter(k=>Number.isInteger(k)&&legal.has(k)).slice(0,HIVE_CREEP_LIMIT));
 sets.set(s,{cells:s.cells,set});return set;
}
const setCells=(s,set)=>{s.cells=[...set].sort((a,b)=>a-b);sets.set(s,{cells:s.cells,set});};
const nearby=(k,points,r)=>{const c=center(k);return points.some(a=>Math.hypot(c.x-a.x,c.y-a.y)<=r);};
function addSeed(set,a){
 const i=Math.floor(a.x/CELL),j=Math.floor(a.y/CELL);
 const candidates=[];
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
  const k=key(i+dx,j+dy);if(!legal.has(k))continue;
  const p=center(k);candidates.push([k,Math.hypot(p.x-a.x,p.y-a.y)]);
 }
 candidates.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 const first=candidates[0];if(!first||first[1]>23)return;
 // Small connected starts, one at each authored spawn, rather than six
 // circular decals or disconnected distant growth.
 const start=first[0];set.add(start);
 for(const k of neighbors(start).filter(k=>legal.has(k)).sort((a,b)=>noise(a,start)-noise(b,start)).slice(0,3))if(set.size<HIVE_CREEP_LIMIT)set.add(k);
}
export function tickHiveCreep(g,dt){
 if(!room(g))return;
 const t=g.trainTest,roots=t.hiveCreep??={},id=layer(g);
 const living=(g.enemies||[]).filter(a=>a.hp>0&&!a.room&&isHiveCreepCreature(a)&&Number.isFinite(a.x+a.y));
 let s=roots[id];
 if(!s){if(!living.length)return;s=roots[id]={cells:[],clock:0,turn:0,seeded:[]};}
 let cells=indexed(s)||new Set();
 // Migrate untrusted/old checkpoint debris into a bounded legal array.
 if(!Array.isArray(s.cells)||cells.size!==s.cells.length)setCells(s,cells);
 s.seeded=Array.isArray(s.seeded)?s.seeded.filter(x=>typeof x==='string').slice(0,32):[];
 if(s.seeded.length<32&&cells.size<HIVE_CREEP_LIMIT){
  const newCells=new Set(cells);let changed=false;
  for(const a of living){
   // One durable seed per spawn identity; existing checkpoint gets a seed
   // around authored home, as does a newly hatched, independently spawned unit.
   const identity=String(a.xenoSpawnId??a.id);
   if(s.seeded.includes(identity)||s.seeded.length>=32||newCells.size>=HIVE_CREEP_LIMIT)continue;
   s.seeded.push(identity);addSeed(newCells,{x:Number.isFinite(a.homeX)?a.homeX:a.x,y:Number.isFinite(a.homeY)?a.homeY:a.y});changed=true;
  }
  if(changed){cells=newCells;setCells(s,cells);}
 }
 s.clock=clamp(Number(s.clock)||0,0,2)+clamp(Number(dt)||0,0,.05);
 if(s.clock<2)return;s.clock-=2;s.turn=(Math.max(0,Math.floor(Number(s.turn)||0))+1)%1000000;
 const next=new Set(cells);
 // Maintain only locally occupied hive neighborhoods. Unattended patches
 // slowly dry out as the live hive retreats or dies; leave no invisible drag.
 const sources=living.flatMap(a=>[{x:a.x,y:a.y},...(Number.isFinite(a.homeX+a.homeY)?[{x:a.homeX,y:a.homeY}]:[])]);
 const stale=[...cells].filter(k=>!nearby(k,sources,110));
 stale.sort((a,b)=>neighbors(a).filter(n=>cells.has(n)).length-neighbors(b).filter(n=>cells.has(n)).length||noise(a,s.turn)-noise(b,s.turn));
 for(const k of stale.slice(0,living.length?4:12))next.delete(k);
 const candidates=new Set();
 for(const k of next)for(const n of neighbors(k))if(!next.has(n)&&legal.has(n)&&nearby(n,sources,90))candidates.add(n);
 // Growth remains attached to a previous tile, bounded in quantity and
 // distance from current live / authored nest sources; no diagonal wall jumps.
 const ordered=[...candidates].sort((a,b)=>{
  const score=k=>neighbors(k).filter(n=>next.has(n)).length*.21+noise(k,s.turn)*.9;
  return score(b)-score(a)||a-b;
 });
 for(const k of ordered.slice(0,Math.min(5,living.length))){if(next.size>=HIVE_CREEP_LIMIT)break;next.add(k);}
 if(next.size!==cells.size||[...next].some(k=>!cells.has(k)))setCells(s,next);
}
export function hiveCreepAt(g,x,y){return !!indexed(stateFor(g))?.has(keyAt(x,y));}
export function hiveCreepMovementScale(g,a){
 if(!room(g)||a?.room||isHiveCreepCreature(a))return 1;
 return hiveCreepAt(g,a.x,a.y)?.78:1;
}
function softCost(set,x,y,r){
 if(set.has(keyAt(x,y)))return 3;
 const pad=Math.min(11,r*.6);if(pad<=0)return 0;
 return [[pad,0],[-pad,0],[0,pad],[0,-pad]].reduce((v,[dx,dy])=>v+(set.has(keyAt(x+dx,y+dy))?1:0),0)*.22;
}
export function steerAroundHiveCreep(g,a,dx,dy,radius=8,clear=()=>true){
 if(!room(g)||a?.room||!a?.kind||g.players.includes(a)||isHiveCreepCreature(a)||a.hp<=0||
    a.state==='attack'||a.state==='charge'||a.state==='dash'||a.state==='snared'||a.flying||a.flightHeight||a.jumpHeight>2)return null;
 const set=indexed(stateFor(g)),length=Math.hypot(dx,dy);
 if(!set?.size||!length||length>40)return null;
 const ang=Math.atan2(dy,dx),look=Math.max(20,length+16),current=softCost(set,a.x,a.y,radius);
 const evaluate=angle=>{
  const x=Math.cos(angle),y=Math.sin(angle);let cost=0;
  for(const step of [Math.min(7,look),Math.min(13,look),look]){
   const px=a.x+x*step,py=a.y+y*step;
   if(!clear(px,py))return null;
   cost+=softCost(set,px,py,radius);
  }
  return {x,y,cost};
 };
 const straight=evaluate(ang);
 if(!current&&(!straight||straight.cost<.6))return null;
 // When already in creep, try immediate local escape in any direction;
 // when outside, prefer a small sidestep that retains desired progress.
 const angles=current?[0,.48,-.48,.95,-.95,1.57,-1.57,2.35,-2.35,Math.PI]:[.46,-.46,.85,-.85,1.28,-1.28,1.57,-1.57];
 let best=straight?{...straight,score:straight.cost}:null;
 for(const offset of angles){
  const option=evaluate(ang+offset);if(!option)continue;
  const score=option.cost+Math.abs(offset)*(current?.12:.55);
  if(!best||score<best.score)best={...option,score};
 }
 if(!best||(straight&&best.score>=straight.cost-.1))return null;
 // No viable preference? native navigation still moves; never make the
 // floor into impassable terrain or trap a creature in a ring of creep.
 return {dx:best.x*length,dy:best.y*length};
}
// A single small raster only regenerated when the bounded tile set changes.
// Organic lobed edges, bruise-purple membrane and muted green wet ridges.
// Pixel art uses 2 world-pixel blocks, never strands, blur or alpha shaders.
function paint(s,set){
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(MOONBLOSSOM_BOUNDS.w/2);canvas.height=Math.ceil(MOONBLOSSOM_BOUNDS.h/2);
 const c=canvas.getContext('2d'),img=c.createImageData(canvas.width,canvas.height),data=img.data;
 const palette=[[28,20,43],[38,25,53],[49,30,63],[65,39,72],[79,50,76],[49,61,58],[73,79,65],[104,106,82]];
 for(const k of set){
  const ix=k%W,iy=Math.floor(k/W),l=set.has(key(ix-1,iy)),r=set.has(key(ix+1,iy)),t=set.has(key(ix,iy-1)),b=set.has(key(ix,iy+1));
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
   const x=ix*6+i,y=iy*6+j,n=noise(x+y*canvas.width,k);
   // Broken scalloped contour only at *outside* edges. Neighboring occupied
   // tiles fully join, without square dark seams or a regular checkerboard.
   const edge=Math.min(l?6:i+.5,r?6:5.5-i,t?6:j+.5,b?6:5.5-j);
   const corner=(!l&&!t&&i+j<2)||(!r&&!t&&5-i+j<2)||(!l&&!b&&i+5-j<2)||(!r&&!b&&10-i-j<2);
   if(corner||edge<1&&n<.48)continue;
   const wave=Math.sin(x*.33+Math.sin(y*.43)*2.7)+Math.sin(y*.28+Math.sin(x*.21)*1.8);
   const wet=wave>1.15&&n>.30, ridge=wave>.97&&wave<1.24;
   let color=edge<1.4?0:wet?5+Math.min(2,Math.floor(n*2.9)):ridge?4:n>.84?3:n>.44?2:1;
   const p=(y*canvas.width+x)*4;data[p]=palette[color][0];data[p+1]=palette[color][1];data[p+2]=palette[color][2];data[p+3]=edge<1.2?190:color===7?205:226;
  }
 }
 c.putImageData(img,0,0);return canvas;
}
export function drawHiveCreep(c,g){
 const s=stateFor(g),set=indexed(s);if(!set?.size)return;
 let entry=art.get(s);
 if(entry?.cells!==s.cells){entry={cells:s.cells,canvas:paint(s,set)};art.set(s,entry);}
 c.save();c.imageSmoothingEnabled=false;c.drawImage(entry.canvas,0,0,MOONBLOSSOM_BOUNDS.w,MOONBLOSSOM_BOUNDS.h);c.restore();
}
