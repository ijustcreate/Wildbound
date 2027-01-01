// Native ground infestation: small deterministic, room-local cellular membrane.
// Surface infestation uses the same persisted mask; cached native fixtures. Only live hive actors
// maintain and extend it. Player and monster contact sample the same tile mask.
import {hiveRemainsPixel} from './hive-remains-art.mjs';
import {createHiveSurfaceIndex,prepareHiveSurfaces} from './hive-creep-surfaces.mjs';
import {MOONBLOSSOM_ROOM,MOONBLOSSOM_BOUNDS,MOONBLOSSOM_HEARTH,insideSanctum,moonblossomBlocked} from './moonblossom-sanctum-layout.mjs';
export const HIVE_CREEP_CELL=12,HIVE_CREEP_LIMIT=760;
const CELL=HIVE_CREEP_CELL,W=Math.floor(MOONBLOSSOM_BOUNDS.w/CELL),H=Math.floor(MOONBLOSSOM_BOUNDS.h/CELL);
const CREEP_VERSION=3, CREEP_DRAG=.45, INITIAL_RADIUS=62, QUEEN_RADIUS=78;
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
 if(s.version!==CREEP_VERSION){s.cells=s.cells.filter(k=>Number.isInteger(k)&&k>=0&&k<46*43).map(k=>key(k%46,Math.floor(k/46)));if(s.version!==2)s.seeded=[];s.version=CREEP_VERSION;}
 let index=sets.get(s);if(index?.cells===s.cells)return index.set;
 const set=new Set(s.cells.filter(k=>Number.isInteger(k)&&legal.has(k)).slice(0,HIVE_CREEP_LIMIT));
 sets.set(s,{cells:s.cells,set});return set;
}
const setCells=(s,set)=>{s.cells=[...set].sort((a,b)=>a-b);sets.set(s,{cells:s.cells,set});};
const nearby=(k,points,r)=>{const c=center(k);return points.some(a=>Math.hypot(c.x-a.x,c.y-a.y)<=r);};
// Seed a whole grounded nest footprint (web-equivalent territory, scaled
// to the compact room). Flood only legal connected ground, never walls.
function addSeed(set,a,radius=INITIAL_RADIUS){
 const i=Math.floor(a.x/CELL),j=Math.floor(a.y/CELL),candidates=[];
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
  const k=key(i+dx,j+dy);if(!legal.has(k))continue;
  const p=center(k);candidates.push([k,Math.hypot(p.x-a.x,p.y-a.y)]);
 }
 candidates.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 const first=candidates[0];if(!first||first[1]>23)return;
 const seen=new Set([first[0]]),queue=[first[0]];
 for(let i=0;i<queue.length&&set.size<HIVE_CREEP_LIMIT;i++){
  const k=queue[i];set.add(k);
  for(const n of neighbors(k)){
   if(seen.has(n)||!legal.has(n))continue;
   seen.add(n);const p=center(n);
   // Slightly irregular perimeter; connected flood supplies solid coverage.
   if(Math.hypot(p.x-a.x,p.y-a.y)<=radius+noise(n,17)*10-5)queue.push(n);
  }
 }
}
export function tickHiveCreep(g,dt){
 if(!room(g))return;
 const t=g.trainTest,roots=t.hiveCreep??={},id=layer(g);
 const living=(g.enemies||[]).filter(a=>a.hp>0&&!a.room&&isHiveCreepCreature(a)&&Number.isFinite(a.x+a.y));
 let s=roots[id];
 if(!s){if(!living.length)return;s=roots[id]={cells:[],clock:0,turn:0,seeded:[],version:CREEP_VERSION};}
 let cells=indexed(s)||new Set();
 // Migrate untrusted/old checkpoint debris into a bounded legal array.
 if(!Array.isArray(s.cells)||cells.size!==s.cells.length)setCells(s,cells);
 // Expand a pre-pass save's undersized live nests once, without resurrecting
 // dead identities or erasing any valid existing ground cells.
 if(s.version!==CREEP_VERSION){s.seeded=[];s.version=CREEP_VERSION;}
 s.seeded=Array.isArray(s.seeded)?s.seeded.filter(x=>typeof x==='string').slice(0,32):[];
 if(s.seeded.length<32&&cells.size<HIVE_CREEP_LIMIT){
  const newCells=new Set(cells);let changed=false;
  for(const a of living){
   // One durable seed per spawn identity; existing checkpoint gets a seed
   // around authored home, as does a newly hatched, independently spawned unit.
   const identity=String(a.xenoSpawnId??a.id);
   if(s.seeded.includes(identity)||s.seeded.length>=32||newCells.size>=HIVE_CREEP_LIMIT)continue;
   s.seeded.push(identity);addSeed(newCells,{x:Number.isFinite(a.homeX)?a.homeX:a.x,y:Number.isFinite(a.homeY)?a.homeY:a.y},a.kind==='xeno_queen'?QUEEN_RADIUS:a.kind==='hive_brood_egg'||a.kind==='hive_skitterling'?32:INITIAL_RADIUS);changed=true;
  }
  if(changed){cells=newCells;setCells(s,cells);}
 }
 s.clock=clamp(Number(s.clock)||0,0,1)+clamp(Number(dt)||0,0,.05);
 if(s.clock<1)return;s.clock-=1;s.turn=(Math.max(0,Math.floor(Number(s.turn)||0))+1)%1000000;
 const next=new Set(cells);
 // Maintain only locally occupied hive neighborhoods. Unattended patches
 // slowly dry out as the live hive retreats or dies; leave no invisible drag.
 const sources=living.flatMap(a=>[{x:a.x,y:a.y},...(Number.isFinite(a.homeX+a.homeY)?[{x:a.homeX,y:a.homeY}]:[])]);
 const stale=[...cells].filter(k=>!nearby(k,sources,137));
 stale.sort((a,b)=>neighbors(a).filter(n=>cells.has(n)).length-neighbors(b).filter(n=>cells.has(n)).length||noise(a,s.turn)-noise(b,s.turn));
 for(const k of stale.slice(0,living.length?8:35))next.delete(k);
 const candidates=new Set();
 for(const k of next)for(const n of neighbors(k))if(!next.has(n)&&legal.has(n)&&nearby(n,sources,124))candidates.add(n);
 // Growth remains attached to a previous tile, bounded in quantity and
 // distance from current live / authored nest sources; no diagonal wall jumps.
 const ordered=[...candidates].sort((a,b)=>{
  const score=k=>neighbors(k).filter(n=>next.has(n)).length*.21+noise(k,s.turn)*.9;
  return score(b)-score(a)||a-b;
 });
 for(const k of ordered.slice(0,Math.min(18,living.length*3))){if(next.size>=HIVE_CREEP_LIMIT)break;next.add(k);}
 if(next.size!==cells.size||[...next].some(k=>!cells.has(k)))setCells(s,next);
}
export function hiveCreepAt(g,x,y){return !!indexed(stateFor(g))?.has(keyAt(x,y));}
export function hiveCreepMovementScale(g,a){
 if(!room(g)||a?.room||isHiveCreepCreature(a)||a?.kind==='moonblossom_stalker'&&a.stalkerPhase==='lunge')return 1;
 return hiveCreepAt(g,a.x,a.y)?CREEP_DRAG:1;
}
function softCost(set,x,y,r){
 if(set.has(keyAt(x,y)))return 6;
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
// Cache a small raster only when the tile mask changes. Organic fleshy lobes
// and meandering nutrient veins, not a web or individual circular decals.
// Reuse immutable interior texture values and only repaint changed tiles plus
// their immediate edge neighbors. A growth tick does not rebuild the full mat.
const palette=[[43,24,49],[55,31,59],[68,39,69],[79,46,77],[96,58,85],[53,57,45],[78,89,55],[123,140,79],[148,159,97]];
const texture=new Map();
function tileTexture(k){
 let t=texture.get(k);if(t)return t;
 t=new Uint8Array(36*2);const ix=k%W,iy=Math.floor(k/W);
 for(let j=0;j<6;j++)for(let i=0;i<6;i++){
  const x=ix*6+i,y=iy*6+j,n=noise(x+y*280,19);
  const warpX=x+7*Math.sin(y*.13)+3*Math.sin((x+y)*.23);
  const warpY=y+6*Math.sin(x*.12)+3*Math.sin((y-x)*.21);
  const swell=Math.sin(warpX*.24+Math.sin(warpY*.19)*1.8)+Math.sin(warpY*.28+Math.sin(warpX*.14)*1.6);
  const fine=Math.sin(warpX*.53+Math.sin(warpY*.52)*1.2)+Math.sin(warpY*.62-warpX*.17);
  const channels=Math.sin(warpY*.18+warpX*.11+Math.sin(warpX*.24)*2.9);
  const branches=Math.sin(warpX*.31-warpY*.19+Math.sin(warpY*.27)*2.2);
  const vein=(Math.abs(channels)<.18&&swell<.42)||(Math.abs(branches)<.12&&Math.abs(channels)<.64&&swell<.7);
  let color=swell+fine*.25>1.14?4:swell+fine*.2>.20?3:swell<-.9?1:2;
  if(vein)color=Math.abs(channels)<.07||n>.90?7:6;
  else if(Math.abs(channels)<.30&&swell<.35)color=5;
  else if(swell>1.3&&n>.92)color=4;
  if(color===7&&n>.94)color=8;
  const q=(j*6+i)*2;t[q]=color;t[q+1]=(Math.sin(x*.43+y*.15)+Math.sin(y*.39-x*.19)<-.7&&n<.55)?1:0;
 }
 texture.set(k,t);return t;
}
function paint(entry,set){
 if(!entry){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(MOONBLOSSOM_BOUNDS.w/2);canvas.height=Math.ceil(MOONBLOSSOM_BOUNDS.h/2);
  const c=canvas.getContext('2d');
  const pulseCanvas=document.createElement('canvas');pulseCanvas.width=canvas.width;pulseCanvas.height=canvas.height;
  const pulseContext=pulseCanvas.getContext('2d');
  entry={canvas,c,img:c.createImageData(canvas.width,canvas.height),pulseCanvas,pulseContext,pulse:pulseContext.createImageData(canvas.width,canvas.height),set:new Set()};
 }
 const {canvas,c,img,pulse,pulseContext}=entry,data=img.data,veins=pulse.data,w=canvas.width,dirty=new Set();
 const mark=k=>{const x=k%W,y=Math.floor(k/W);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const n=key(x+dx,y+dy);if(n>=0)dirty.add(n);}};
 for(const k of set)if(!entry.set.has(k))mark(k);
 for(const k of entry.set)if(!set.has(k))mark(k);
 // Neighbor occupancy is shared for every pixel in a tile. Interior pixels
 // need no edge-distance loop; narrow outer rim samples use only local mask.
 let minX=w,minY=canvas.height,maxX=0,maxY=0;
 for(const k of dirty){
  const ix=k%W,iy=Math.floor(k/W),on=set.has(k);
  minX=Math.min(minX,ix*6);minY=Math.min(minY,iy*6);maxX=Math.max(maxX,ix*6+6);maxY=Math.max(maxY,iy*6+6);
  const t=tileTexture(k),mask=new Uint8Array(9);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)mask[(dy+1)*3+dx+1]=set.has(key(ix+dx,iy+dy))?1:0;
  const interior=on&&mask.every(Boolean),near=mask.some(Boolean);
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
   const p=((iy*6+j)*w+ix*6+i)*4;
   veins[p+3]=0;
   if(!near){data[p+3]=0;continue;}
   let edge=6;
   if(!interior){
    // Smooth the binary cell centres into a membrane: bilinear contours
    // round corners, then world-stable warped lobes break up the grid edge.
    const u=(i-2.5)/6,v=(j-2.5)/6,dx=u<0?-1:0,dy=v<0?-1:0,fx=u-dx,fy=v-dy;
    const off=(dy+1)*3+dx+1;
    const a=mask[off]*(1-fx)+mask[off+1]*fx;
    const b=mask[off+3]*(1-fx)+mask[off+4]*fx;
    const gx=ix*6+i,gy=iy*6+j;
    const wobble=.17*Math.sin(gx*.69+Math.sin(gy*.51)*1.4)+.095*Math.sin(gy*.72-gx*.41);
    const field=a*(1-fy)+b*fy+wobble;
    if(field<.46){data[p+3]=0;continue;}
    // Thin translucent fringes can reach a physical fixture's footprint,
    // never the outer woodland or the protected Floo entry.
    if(!on&&!legal.has(k)){
     const x=gx*2+1,y=gy*2+1;
     if(!insideSanctum(x,y,1)||Math.hypot(x-MOONBLOSSOM_HEARTH.landing.x,y-MOONBLOSSOM_HEARTH.landing.y)<82){data[p+3]=0;continue;}
    }
    edge=field<.56?1:field<.72?2:field<.86?3:6;
   }
   const q=(j*6+i)*2;
   if(edge===1&&t[q+1]&&on&&noise(ix*6+i+(iy*6+j)*280,8)>.65){data[p+3]=0;continue;}
   // Adjacent cell edges use the membrane's own midtone, not a
   // dark border. Only the real exterior has a soft alpha falloff.
   const core=t[q],color=edge===1?(core>=6?6:2):edge===2?(core===1?2:core):core,rgb=palette[color];
   data[p]=rgb[0];data[p+1]=rgb[1];data[p+2]=rgb[2];data[p+3]=on?(edge===1?187:edge===2?224:241):(edge===1?126:170);
   if(on){const bone=hiveRemainsPixel(ix*6+i,iy*6+j);if(bone){const a=bone.a*(edge===1?.45:edge===2?.72:1);for(let k=0;k<3;k++)data[p+k]=Math.round(data[p+k]*(1-a)+bone.rgb[k]*a);}}
   // Sparse living highlight film only in the membrane's interior.
   // The old dirty-tile update also writes its alpha; no per-frame raster.
   if(on&&edge>=3&&core>=6){
    const gx=ix*6+i,gy=iy*6+j,flow=.5+.5*Math.sin(gx*.08+gy*.065+Math.sin(gx*.035)*1.4);
    veins[p]=177;veins[p+1]=187;veins[p+2]=108;veins[p+3]=Math.round(56+flow*108);
   }
  }
 }
 if(dirty.size){c.putImageData(img,0,0,minX,minY,maxX-minX,maxY-minY);pulseContext.putImageData(pulse,0,0,minX,minY,maxX-minX,maxY-minY);}
 entry.set=new Set(set);return entry;
}
let surfaceIndex;
export function drawHiveCreep(c,g){
 const s=stateFor(g),set=indexed(s);if(!set?.size)return;
 let entry=art.get(s);
 if(entry?.cells!==s.cells){entry=paint(entry,set);surfaceIndex??=createHiveSurfaceIndex(CELL,W,H,legal);entry.surface=prepareHiveSurfaces(entry.surface,surfaceIndex,set,entry.canvas);entry.cells=s.cells;art.set(s,entry);}
 c.save();c.imageSmoothingEnabled=false;
 // Breath the membrane very slightly; a second cached sparse vein film
 // slowly creeps by at most a world pixel. No new simulation state and no
 // mutation of the contact mask, fixture silhouettes or cached texture.
 const time=Number(g.trainTest?.time??g.time)||0,alpha=c.globalAlpha,phase=time*1.1;
 c.globalAlpha=alpha*(.988+.012*Math.sin(phase));
 c.drawImage(entry.surface.layer?.image||entry.canvas,0,0,MOONBLOSSOM_BOUNDS.w,MOONBLOSSOM_BOUNDS.h);
 // A narrow, slowly travelling pressure front across the veins, not a
 // second full-room image on every animation frame. The soft brightness
 // is deliberately understated and the base membrane still breathes.
 const pw=entry.pulseCanvas.width,ph=entry.pulseCanvas.height;
 const sw=Math.min(pw,96),sh=Math.min(ph,144),sx=Math.round((pw-sw)*(.5+.5*Math.sin(time*.34))),sy=Math.round((ph-sh)*(.5+.5*Math.sin(time*.27+.8)));
 c.globalAlpha=alpha*(.14+.09*Math.sin(phase+.9));
 c.drawImage(entry.pulseCanvas,sx,sy,sw,sh,sx*2+Math.round(Math.sin(time*.83+.3)),sy*2+Math.round(Math.sin(time*.61+1.1)),sw*2,sh*2);
 c.restore();return entry.surface;
}
