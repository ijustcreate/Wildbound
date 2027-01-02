// A shared sparse thermal field. Generated ice never changes; holes and fatigue
// are disposable surface state. Only the small set of touched cells is sampled.
export const ICE_CELL=16,ICE_MELT_SECONDS=2.1,ICE_SAMPLE_SECONDS=.12;
export const ICE_BREAK_HITS=10,ICE_REFREEZE_SECONDS=28;
const START_FREEZE_SECONDS=16,REPAIR_GRACE=6,REPAIR_STEP=3;
// Thermal cells are 16 units; immutable authored terrain remains 32. The field
// is transient (WeakMap-backed), and no persisted save format changes.
// Bounds scale with cell area but still cap sparse live work.
const MAX_OPEN=8192,MAX_WARM=4096,MAX_CRACKS=768;
const TERRAIN_TILE=32,CLASSIC_CELLS=1600/ICE_CELL;
const classicBaseIce=(g,x,y)=>x>=0&&y>=0&&x<1600&&y<1600&&g.terrain[Math.floor(y/TERRAIN_TILE)*50+Math.floor(x/TERRAIN_TILE)]==='ice';
const key=(x,y)=>x+':'+y,neighbors=[[0,-1],[1,0],[0,1],[-1,0]];
export function makeIceField(source){return {source,tiles:new Map(),warming:new Map(),cracks:new Map(),props:new Map(),propWarm:new Map(),next:-Infinity,last:null,sample:0,dt:0,time:0};}
export const thermalIceAt=(f,x,y)=>f?.tiles.size?f.tiles.get(key(Math.floor(x/ICE_CELL),Math.floor(y/ICE_CELL))):undefined;
export function beginIceSample(f,now){
 if(now+1e-8<f.next)return false;
 f.dt=f.last===null?0:Math.max(0,now-f.last);f.last=now;f.next=now+ICE_SAMPLE_SECONDS;f.sample++;return true;
}
export function openIce(f,tx,ty,now,depth='water'){
 const k=key(tx,ty),v=f.tiles.get(k);
 if(v){v.lastHeat=now;v.freezeProgress=0;v.freezeMask=0;}
 else if(f.tiles.size<MAX_OPEN)f.tiles.set(k,{x:tx*ICE_CELL,y:ty*ICE_CELL,tx,ty,depth,born:now,lastHeat:now,freezeProgress:0,freezeMask:0});
 else return false;
 f.cracks.delete(k);f.warming.delete(k);return true;
}
function warmRecord(f,map,k,create){
 let v=map.get(k);
 if(v?.sample===f.sample)return v;
 if(!v){if(map.size>=MAX_WARM)return null;v=create();v.progress=0;map.set(k,v);}
 // Account only consecutive nearby observations. Long simulation gaps cannot
 // count as unobserved continuous heat.
 if(v.sample===f.sample-1&&f.dt<=ICE_SAMPLE_SECONDS+.085)v.progress=Math.min(1,v.progress+f.dt/ICE_MELT_SECONDS);
 v.sample=f.sample;return v;
}
export function heatIceCell(f,tx,ty,now,depth,thin=0){
 const k=key(tx,ty);
 if(f.tiles.has(k)){openIce(f,tx,ty,now,depth);return false;}
 const v=warmRecord(f,f.warming,k,()=>({x:tx*ICE_CELL,y:ty*ICE_CELL,depth}));
 if(v&&thin>0){v.thinSample=f.sample;v.thinning=Math.max(v.thinning||0,thin);}
 return !!v&&v.progress>=1-1e-8&&openIce(f,tx,ty,now,depth);
}
export function heatIceProp(f,id,prop,now){
 const existing=f.props.get(id);
 if(existing){existing.until=now+ICE_REFREEZE_SECONDS;return false;}
 const v=warmRecord(f,f.propWarm,id,()=>({prop}));
 if(!v||v.progress<1-1e-8)return false;
 f.propWarm.delete(id);f.props.set(id,{prop,until:now+ICE_REFREEZE_SECONDS});return true;
}
function repairedHits(v,now){return Math.max(0,v.hits-Math.max(0,Math.floor((now-v.repairAt)/REPAIR_STEP)+1));}
// A heavy stationary load makes the existing fatigue art visible without counting
// several synthetic jump strikes. Preserve stronger existing fatigue.
export function markIceStress(f,tx,ty,now,depth,hits){
 const k=key(tx,ty);if(f.tiles.has(k)||hits<=0)return;
 const old=f.cracks.get(k),prior=old?repairedHits(old,now):0;
 if(prior>=hits)return;
 if(!old&&f.cracks.size>=MAX_CRACKS)f.cracks.delete(f.cracks.keys().next().value);
 f.cracks.set(k,{x:tx*ICE_CELL,y:ty*ICE_CELL,hits:Math.min(ICE_BREAK_HITS-1,Math.max(prior,hits)),repairAt:now+REPAIR_GRACE,depth});
}
export function iceStrikeCue(f,x,y,now,broken=false,below=false){
 if(broken)return 'iceShatter';
 const v=f?.cracks.get(key(Math.floor(x/ICE_CELL),Math.floor(y/ICE_CELL)));
 const hits=Math.max(1,Math.min(ICE_BREAK_HITS-1,v?repairedHits(v,now):1));
 return (below?'iceBelow':'iceCrack')+hits;
}
export function strikeIce(f,x,y,now,depth){
 const tx=Math.floor(x/ICE_CELL),ty=Math.floor(y/ICE_CELL),k=key(tx,ty);
 if(f.tiles.has(k))return false;
 const old=f.cracks.get(k),hits=(old?repairedHits(old,now):0)+1;
 if(hits>=ICE_BREAK_HITS&&openIce(f,tx,ty,now,depth))return true;
 if(!old&&f.cracks.size>=MAX_CRACKS)f.cracks.delete(f.cracks.keys().next().value);
 f.cracks.delete(k);f.cracks.set(k,{x:tx*ICE_CELL,y:ty*ICE_CELL,hits:Math.min(ICE_BREAK_HITS-1,hits),repairAt:now+REPAIR_GRACE,depth});
 return false;
}
// A deliberate jump fracture has the same body-sized footprint on both
// sides of the cover. Choose a connected 2x2 stamp closest to the impact;
// at a rocky shore or protected railway use only legal, connected cells.
// Existing water is never re-heated by a neighboring impact.
function fractureHash(x,y){
 let h=Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca6b);h^=h>>>16;h=Math.imul(h,0x7feb352d);return (h^(h>>>15))>>>0;
}
export function strikeIceOpening(f,x,y,now,depth,depthAt){
 if(!strikeIce(f,x,y,now,depth))return false;
 if(typeof depthAt!=='function')return true;
 const tx=Math.floor(x/ICE_CELL),ty=Math.floor(y/ICE_CELL),opened=[[tx,ty]],
  depthFor=(a,b)=>depthAt((a+.5)*ICE_CELL,(b+.5)*ICE_CELL),
  valid=v=>v==='water'||v==='shallow',options=[];
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const east=depthFor(tx+dx,ty),south=depthFor(tx,ty+dy),corner=depthFor(tx+dx,ty+dy),cells=[];
  if(valid(east))cells.push([tx+dx,ty,east]);
  if(valid(south))cells.push([tx,ty+dy,south]);
  if(cells.length&&valid(corner))cells.push([tx+dx,ty+dy,corner]);
  const distance=(x-(tx+.5+.5*dx)*ICE_CELL)**2+(y-(ty+.5+.5*dy)*ICE_CELL)**2;
  options.push({cells,distance,hash:fractureHash(tx+dx,ty+dy)});
 }
 options.sort((a,b)=>b.cells.length-a.cells.length||a.distance-b.distance||a.hash-b.hash);
 for(const [a,b,z] of options[0].cells){
  if(f.tiles.has(key(a,b))||openIce(f,a,b,now,z))opened.push([a,b]);
 }
 // Irregular radial fractures originate just outside the open bank. Each
 // side gets at least one ray; extra rays and lengths depend on location, not
 // elapsed frames. Stress remains sparse and uses ordinary crack repair.
 const rim=new Map();
 for(const [a,b] of opened)for(let d=0;d<neighbors.length;d++){
  const [dx,dy]=neighbors[d],cx=a+dx,cy=b+dy,k=key(cx,cy),z=depthFor(cx,cy);
  if(f.tiles.has(k)||!valid(z))continue;
  const item=rim.get(k)||{x:cx,y:cy,depth:z,side:d,hash:fractureHash(cx,cy)};
  rim.set(k,item);
 }
 const sides=new Set();const ordered=[...rim.values()].sort((a,b)=>a.hash-b.hash);
 for(const v of ordered){
  // At most two to four additional little fractures around a four-cell hole.
  if(sides.has(v.side)&&v.hash%3===0)continue;
  sides.add(v.side);markIceStress(f,v.x,v.y,now,v.depth,3+v.hash%4);
 }
 return true;
}
export function finishIceSample(f,now,occupied){
 // All cells observe the same opening set; a closing edge seeds the next
 // inward front only on the following sample. No entire-lake flood fill.
 const closed=[];
 for(const [k,v] of f.tiles){
  if(now-v.lastHeat<START_FREEZE_SECONDS){v.freezeProgress=0;v.freezeMask=0;continue;}
  let exposed=0,mask=0;
  for(let i=0;i<neighbors.length;i++){const [dx,dy]=neighbors[i];if(!f.tiles.has(key(v.tx+dx,v.ty+dy))){exposed++;mask|=1<<i;}}
  v.freezeMask=mask;
  if(!exposed)continue;
  const duration=exposed===1?10:exposed===2?6:exposed===3?4.5:3.5;
  const cold=Math.max(0,Math.min(f.dt,now-v.lastHeat-START_FREEZE_SECONDS));
  v.freezeProgress=Math.min(1,v.freezeProgress+cold/duration);
  if(v.freezeProgress>=1){if(occupied?.(v))v.freezeProgress=.94;else closed.push(k);}
 }
 for(const k of closed)f.tiles.delete(k);
 for(const map of [f.warming,f.propWarm])for(const [k,v] of map){
  if(map===f.warming&&v.thinSample!==f.sample)v.thinning=Math.max(0,(v.thinning||0)-f.dt*1.5);
  if(v.sample===f.sample)continue;
  v.progress=Math.max(0,v.progress-f.dt*.8);
  if(v.progress<=0)map.delete(k);
 }
 for(const [k,v] of f.cracks)if(!repairedHits(v,now))f.cracks.delete(k);
 return closed.length;
}
export function iceRenderPatches(f,now,bounds){
 if(!f)return [];
 const out=[],visible=v=>!bounds||v.x+ICE_CELL>=bounds.left&&v.x<=bounds.right&&v.y+ICE_CELL>=bounds.top&&v.y<=bounds.bottom;
 for(const v of f.tiles.values())if(visible(v))out.push({x:v.x,y:v.y,size:ICE_CELL,open:true,progress:1,remaining:Math.max(0,START_FREEZE_SECONDS-(now-v.lastHeat))+10*(1-v.freezeProgress),depth:v.depth,freezeProgress:v.freezeProgress,freezeMask:v.freezeMask});
 for(const v of f.cracks.values())if(visible(v)){const hits=repairedHits(v,now);if(hits)out.push({x:v.x,y:v.y,size:ICE_CELL,open:false,heat:false,progress:hits/ICE_BREAK_HITS,depth:v.depth});}
 // Fatigue is the stronger visual cue; don't obscure it with a heated-cell stamp.
 for(const [k,v] of f.warming)if(v.progress>0&&!f.cracks.has(k)&&visible(v))out.push({x:v.x,y:v.y,size:ICE_CELL,open:false,heat:true,progress:v.progress,thinning:v.thinning||0,depth:v.depth});
 return out;
}
export const iceHeatEligible=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!(p.jumpHeight>12);
const classicFields=new WeakMap();
function classicField(g,create=false){
 if(!g||g.trainTest||!g.terrain||g.generatedEnvironment&&g.generatedEnvironment!=='ice')return null;
 let f=classicFields.get(g);
 if(f&&f.source!==g.terrain){classicFields.delete(g);f=null;}
 if(!f&&create){f=makeIceField(g.terrain);classicFields.set(g,f);}
 return f;
}
export function classicIceMeltDepthAt(g,x,y){return thermalIceAt(classicField(g),x,y)?.depth??null;}
export function classicIceRenderPatches(g,bounds){const f=classicField(g);return iceRenderPatches(f,f?.time||0,bounds);}
export function hitClassicIce(g,x,y,actor={x,y}){
 const tx=Math.floor(x/ICE_CELL),ty=Math.floor(y/ICE_CELL);
 if(!classicField(g,true)||!classicBaseIce(g,x,y))return false;
 const f=classicField(g);if(thermalIceAt(f,x,y))return false;const broken=strikeIceOpening(f,x,y,f.time,'shallow',(cx,cy)=>classicBaseIce(g,cx,cy)?'shallow':null);g.onSound?.(iceStrikeCue(f,x,y,f.time,broken),actor);return broken;
}
export function classicLoadIce(g,cells,hits=null){
 const f=classicField(g,true);if(!f)return 0;let count=0;
 for(const cell of cells){const {tx,ty}=cell,x=(tx+.5)*ICE_CELL,y=(ty+.5)*ICE_CELL;
  if(!classicBaseIce(g,x,y))continue;
  if(hits!=null)markIceStress(f,tx,ty,f.time,'shallow',hits);
  else if(openIce(f,tx,ty,f.time,'shallow'))count++;
 }return count;
}
export const classicLoadDepthAt=(g,x,y)=>!g?.trainTest&&g?.generatedEnvironment==='ice'&&g.terrain&&classicBaseIce(g,x,y)?'shallow':null;
// Caller supplies the same equipment, eligibility and sight policies as Wilds.
export function tickClassicIceThermal(g,dt,warm,clearSight,propBase,isMeltable){
 let f=classicField(g,!!warm.length);if(!f)return false;f.time+=dt;const now=f.time;
 if(!beginIceSample(f,now))return false;
 let changed=false;
 for(const [p,r] of warm){
  for(let ty=Math.max(0,Math.floor((p.y-r)/ICE_CELL));ty<=Math.min(CLASSIC_CELLS-1,Math.floor((p.y+r)/ICE_CELL));ty++)for(let tx=Math.max(0,Math.floor((p.x-r)/ICE_CELL));tx<=Math.min(CLASSIC_CELLS-1,Math.floor((p.x+r)/ICE_CELL));tx++){
   const x=(tx+.5)*ICE_CELL,y=(ty+.5)*ICE_CELL;
   if(!classicBaseIce(g,x,y))continue;
   if(Math.hypot(x-p.x,y-p.y)>r||!thermalIceAt(f,x,y)&&!clearSight(p,{x,y}))continue;
   heatIceCell(f,tx,ty,now,'shallow',Math.max(0,Math.min(1,(22-Math.hypot(x-p.x,y-p.y))/12)));
  }
  for(const prop of g.scenery||[]){
   if(prop.depleted||!isMeltable(prop))continue;
   const b=propBase(prop),dist=Math.hypot(p.x-b.x,p.y-b.y);if(dist>r)continue;
   const n=Math.max(0,dist-Math.min(18,(prop.size||32)*.35))/Math.max(1,dist);
   if(!clearSight(p,{x:p.x+(b.x-p.x)*n,y:p.y+(b.y-p.y)*n}))continue;
   if(heatIceProp(f,prop.id??prop,prop,now)){prop.depleted=true;prop.melted=true;changed=true;}
  }
 }
 // Classic ice scenery historically melts permanently; preserve that save
 // behavior. Only the cover itself is now reversible, without terrain writes.
 if(f.props.size){g.scenery=(g.scenery||[]).filter(s=>!s.melted);f.props.clear();}
 finishIceSample(f,now,v=>(g.enemies||[]).some(a=>a.hp>0&&a.iceEnemyWater?.mode==="swim"&&a.x>=v.x&&a.x<v.x+ICE_CELL&&a.y>=v.y&&a.y<v.y+ICE_CELL));return changed;
}
