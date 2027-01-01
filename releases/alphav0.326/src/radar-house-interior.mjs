// Blueprint/fog for the actual house footprint; never painted from outdoor
// terrain, and never used for collision, combat, or existing map placement.
import {onCourt,courtStructures,businesses} from './maple-court.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {sightRadius} from './night-cycle.mjs';
import {cols,rows,sectionRect} from './structure-sections.mjs';
export const HOUSE_RADAR_CELL=32,HOUSE_RADAR_RANGE=360;
const C=HOUSE_RADAR_CELL,scopes=new WeakMap(),memo=new WeakMap(),stamps=new WeakMap();
let nextStamp=0;
const contains=(f,p)=>p.x>=f.x&&p.x<f.x+f.w&&p.y>=f.y&&p.y<f.y+f.h;
const validRect=f=>f&&Number.isFinite(f.x+f.y+f.w+f.h)&&f.w>0&&f.h>0;
const keyOf=(x,y)=>Math.floor(x/C)+','+Math.floor(y/C);
const floorPoint=(scope,p)=>scope.floors.some(f=>contains(f,p));
export const insideRadarHouse=(scope,p)=>!!scope&&!!p&&Number.isFinite(p.x+p.y)&&floorPoint(scope,p);
function shapeScope(model,id,label,classic=false,cottage=false){
 let s=scopes.get(model);
 if(s&&s.id===id)return s;
 const floors=(cottage?[{x:model.left,y:model.top,w:model.right-model.left,h:model.front-model.top}]:model.floors||[]).filter(validRect);
 if(!floors.length)return null;
 const bounds={left:Math.min(...floors.map(f=>f.x)),top:Math.min(...floors.map(f=>f.y)),right:Math.max(...floors.map(f=>f.x+f.w)),bottom:Math.max(...floors.map(f=>f.y+f.h))};
 // The homestead renderer may aggregate railway stations and remote buildings.
 // Only walls/doors within the selected blueprint footprint belong to this scope.
 const near=f=>validRect(f)&&f.x<=bounds.right+12&&f.x+f.w>=bounds.left-12&&f.y<=bounds.bottom+12&&f.y+f.h>=bounds.top-12;
 s={id,label,classic,floors,bounds,wallRefs:(model.walls||[]).filter(near),doorRefs:(model.doors||[]).filter(near)};
 scopes.set(model,s);return s;
}
export function radarHouseScope(g,p){
 if(!p||p.room||p.hp<=0||!Number.isFinite(p.x+p.y))return null;
 const t=g.trainTest;
 if(!t){
  if(g.generatedEnvironment!=='house'||g.house?.temple||!g.house?.floors?.some(f=>contains(f,p)))return null;
  return shapeScope(g.house,'classic-house',g.house.name||'House',true);
 }
 if(!t.finalGame||!t.design?.wildLands||t.design.activeRoom)return null;
 if(g.house?.floors?.some(f=>contains(f,p))){
  const h=wildHomestead(t.design)||g.house;
  if(h?.floors?.some(f=>contains(f,p))){
   const s=shapeScope(h,'homestead:'+(t.finalGame.western?'west':'present'),h.name||'Homestead');
   if(s)return s;
  }
 }
 if(onCourt(t)){
  const west=!!t.finalGame.western,list=west?businesses:courtStructures(t.finalGame).cottages;
  const b=list.find(q=>p.x>q.left&&p.x<q.right&&p.y>q.top&&p.y<q.front);
  if(b)return shapeScope(b,'maple:'+b.index+':'+(west?'west':'present'),b.trade?.[0]||'Maple house',false,true);
 }
 return null;
}
function liveParts(b){
 if(b.destroyed||b.open||b.kind==='window'&&b.broken)return [];
 if(!b.sectionDamage)return [b];
 const out=[];
 for(let i=0;i<cols(b)*rows(b);i++)if(!b.sectionDamage[i]?.broken)out.push(sectionRect(b,i));
 return out;
}
function topology(scope){
 // Rebuild only when actual door/wall damage/geometry changes; no roof,
 // furniture or animated art involved. Layout remains in exact world coords.
 const key=[...scope.wallRefs,...scope.doorRefs].map(b=>[b.x,b.y,b.w,b.h,+!!b.destroyed,+!!b.open,+!!b.broken,Object.entries(b.sectionDamage||{}).filter(([,d])=>d?.broken).map(([k])=>k).join(',')].join(':')).join(';');
 if(scope.topology?.key!==key)scope.topology={key,blockers:[...scope.wallRefs,...scope.doorRefs].flatMap(liveParts)};
 return scope.topology;
}
// Exact segment-AABB slab interval; handles thin walls, diagonal rays and
// broken wall sections without guessing from distance/room names.
function segmentCuts(a,b,r){
 let lo=0,hi=1;
 for(const axis of ['x','y']){
  const origin=a[axis],delta=b[axis]-origin,min=r[axis],max=min+(axis==='x'?r.w:r.h);
  if(Math.abs(delta)<1e-9){if(origin<min||origin>max)return false;continue;}
  let t0=(min-origin)/delta,t1=(max-origin)/delta;if(t0>t1)[t0,t1]=[t1,t0];
  lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi)return false;
 }
 return hi>1e-5&&lo<1-1e-5;
}
function clear(scope,a,b,prepared=topology(scope)){
 return !prepared.blockers.some(w=>segmentCuts(a,b,w));
}
function memory(g,scope,create=false){
 if(scope.classic)return g.explored;
 const state=g.trainTest?.finalGame;if(!state)return null;
 if(create){state.houseRadarCells??={};state.houseRadarCells[scope.id]??={};}
 return state.houseRadarCells?.[scope.id]||null;
}
const empty=Object.freeze({id:0,revision:0});
function stamp(cells){if(!cells)return empty;let s=stamps.get(cells);if(!s){s={id:++nextStamp,revision:0};stamps.set(cells,s);}return s;}
export function houseRadarKnowledge(g,scope){
 const cells=memory(g,scope),s=stamp(cells);
 return {id:s.id,revision:scope.classic?cells?.size||0:s.revision,topology:topology(scope).key};
}
function knownCell(g,scope,cells,x,y){
 if(!cells)return false;
 return scope.classic?cells.has(g.mapMode==='boundless'?x+','+y:y*50+x):cells[x+','+y]===true;
}
export function houseRadarKnown(g,scope,p){
 return insideRadarHouse(scope,p)&&knownCell(g,scope,memory(g,scope),Math.floor(p.x/C),Math.floor(p.y/C));
}
// Called from authoritative final expedition update only. Retains per-building
// discovery in the already persisted finalGame, including across a return.
export function revealRadarInterior(g,p,scope=radarHouseScope(g,p)){
 if(!scope||scope.classic)return false;
 const cells=memory(g,scope,true),top=topology(scope),radius=Math.min(480,Math.max(0,Math.floor(sightRadius(g,p))));
 const id=stamp(cells).id,k=[scope.id,id,Math.floor(p.x/16),Math.floor(p.y/16),radius,top.key].join('|');
 if(memo.get(p)===k)return true;memo.set(p,k);
 let changed=false;
 for(let y=Math.floor((p.y-radius)/C);y<=Math.floor((p.y+radius)/C);y++)for(let x=Math.floor((p.x-radius)/C);x<=Math.floor((p.x+radius)/C);x++){
  const key=x+','+y;if(cells[key])continue;
  const at={x:x*C+C/2,y:y*C+C/2};
  if(!floorPoint(scope,at)||Math.hypot(at.x-p.x,at.y-p.y)>radius||!clear(scope,p,at,top))continue;
  cells[key]=true;changed=true;
 }
 // The exact owner's occupied cell is known even beside a thin wall or the
 // external edge of an irregular floor, never an entire adjacent room.
 const occupied=keyOf(p.x,p.y);if(!cells[occupied]){cells[occupied]=true;changed=true;}
 if(changed)stamp(cells).revision++;
 return true;
}
export function houseRadarSight(g,scope,owner){
 const top=topology(scope),radius=sightRadius(g,owner);
 return actor=>insideRadarHouse(scope,actor)&&insideRadarHouse(scope,owner)&&Math.hypot(owner.x-actor.x,owner.y-actor.y)<=radius&&clear(scope,owner,actor,top);
}
export function houseRadarVisibleActor(g,scope,owner,actor){return houseRadarSight(g,scope,owner)(actor);}
export function paintHouseRadarCapture(g,scope,canvas,pen){
 const b=scope.bounds,pad=16,world={left:b.left-pad,top:b.top-pad,width:b.right-b.left+pad*2,height:b.bottom-b.top+pad*2};
 const w=canvas.width,h=canvas.height,cells=memory(g,scope);
 pen.save();pen.scale(w/world.width,h/world.height);pen.translate(-world.left,-world.top);
 // Only explored floor/wall pixels; no grass, sea, roof or revealed
 // silhouettes from rooms beyond the discovery mask.
 pen.beginPath();
 for(let y=Math.floor(b.top/C);y<=Math.floor(b.bottom/C);y++)for(let x=Math.floor(b.left/C);x<=Math.floor(b.right/C);x++)
  if(knownCell(g,scope,cells,x,y))pen.rect(x*C,y*C,C,C);
 pen.clip();
 pen.beginPath();for(const f of scope.floors)pen.rect(f.x,f.y,f.w,f.h);pen.clip();
 for(const f of scope.floors){
  const color=f.material==='cement'?'#596063':'#455563';
  pen.fillStyle=color;pen.fillRect(f.x,f.y,f.w,f.h);
  pen.strokeStyle='#71868a';pen.lineWidth=3;pen.strokeRect(f.x+1.5,f.y+1.5,Math.max(0,f.w-3),Math.max(0,f.h-3));
 }
 // Walls mapped from current intact sections, doors distinguish actual open
 // and closed states in the explored region. Preserve door dimensions.
 for(const wall of scope.wallRefs)for(const part of liveParts(wall)){
  pen.fillStyle=wall.kind==='window'?'#7ea4b1':'#d0bf9e';pen.fillRect(part.x,part.y,part.w,part.h);
 }
 for(const door of scope.doorRefs){
  if(door.destroyed)continue;
  if(door.open){pen.strokeStyle='#83d5c2';pen.lineWidth=3;pen.strokeRect(door.x+1,door.y+1,Math.max(0,door.w-2),Math.max(0,door.h-2));}
  else for(const part of liveParts(door)){pen.fillStyle='#daa657';pen.fillRect(part.x,part.y,part.w,part.h);}
 }
 pen.restore();return {x:0,y:0,w,h,world};
}
