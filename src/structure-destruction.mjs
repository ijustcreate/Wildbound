import {damageDebug,traceCone,traceCircle,traceRect} from './damage-range-debug.mjs';
import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
import {giantSceneryScale} from './strange-mushroom.mjs';
import {parking,borrower} from './maple-yard-play.mjs';
import {caches} from './regional-caches.mjs';
import {siteChest,worldChestFor,mailboxLoot,supplyLoot} from './world-chest.mjs';
import {WILD_LANDS_SITES,wildSiteVisible} from './wild-lands-content.mjs';
import {damageRailwayBridge} from './train-bridges.mjs';
import {nearbyScenery} from './performance.mjs';
import {setTreeFallDirection} from './tree-fall.mjs';
import {propBase} from './environment.mjs';
import {damageOverlookProjectile,damageOverlookVehicle,damageOverlookVehicleContact} from './overlook-maze.mjs';
import {houseFurnitureKinds} from './house-furniture-model.mjs';
import {paintSofaDebris,sofaFragmentColors} from './house-sofa-debris.mjs';

// Geometry remains authored as whole assets. Only damaged cells are serialized;
// spatial indices, raster caches and cosmetic debris never enter a save/network snapshot.
import {WALL_SECTION_SIZE,sectionRect,clamp,cols,rows,rectDistance,cells} from './structure-sections.mjs';
export {WALL_SECTION_SIZE,sectionRect,sectionBlocked} from './structure-sections.mjs';
import {onCourt,courtStructures} from './maple-court.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
export const DESTRUCTION_PARTICLE_LIMIT=64;
const CELL=128, indices=new WeakMap(), visuals=new WeakMap(), rasters=new Map();
const RASTER_PIXEL_LIMIT=4*1024*1024;let rasterPixels=0;
export const wallBreakTimes=new WeakMap();
const plantHits=new WeakMap();
const pottedHouseplant=b=>b.kind==='plant'&&b.destructionGroup==='furniture'&&!b.fixture&&!b.wallMounted&&b.destructible!==false;
const PLANT_WIGGLE_TIME=.36;
export function houseplantHitWiggle(g,b){
 const hit=plantHits.get(b),age=hit?(g.time||0)-hit.at:Infinity;
 if(age<0||age>=PLANT_WIGGLE_TIME||b.destroyed)return 0;
 return Math.round(3*Math.sin(age*Math.PI*18)*(1-age/PLANT_WIGGLE_TIME)*hit.sign);
}
const at=sectionRect;
const material=(g,b)=>b.kind==='window'?'glass':b.kind==='fence'||b.destructionGroup==='doors'||b.destructionGroup==='furniture'?'wood':g.house?.temple?'stone':'plaster';
const toughness=(g,b)=>b.fixture?(b.kind==='pingpong'?80:b.kind==='utilityPole'?60:20):b.kind==='fence'&&onCourt(g.trainTest)?40:({glass:1,wood:100,plaster:200,stone:200})[material(g,b)];
const crackThreshold=(g,b)=>b.kind==='fence'&&onCourt(g.trainTest)?20:b.kind==='window'?Infinity:['fence','gate'].includes(b.kind)||['furniture','doors'].includes(b.destructionGroup)?40:60;
const debrisPalette=b=>b.kind==='window'?['#95c8ca','#c9e4d8','#759da2']:b.kind==='bed'?['#527b60','#7d9b69','#895f3c','#6b4a31']:b.kind==='plant'?['#3f8752','#78a354','#895f3c','#65462f']:b.kind==='bookcase'?['#d6b874','#8e5143','#617d71','#895f3c']:b.kind==='chest'?['#895d38','#bc8b53','#d6b36d','#68472e']:['#895f3c','#6b4a31','#a77d4d'];
function addDebris(b,r,n){b.debris||=[];const palette=debrisPalette(b);for(let i=0;i<5;i++){const seed=(Math.imul((n+1)*71+i*113,1103515245)+Math.round((b.x+b.y)*31))>>>0,a=(seed%628)/100,radius=4+(seed>>>8)%15;b.debris.push({x:r.x+r.w/2+Math.cos(a)*radius,y:r.y+r.h/2+Math.sin(a)*radius*.6,color:palette[(seed>>>16)%palette.length],w:1+seed%3,h:1+(seed>>>4)%2});}if(b.debris.length>80)b.debris.splice(0,b.debris.length-80);}
function dropContents(g,b,x,y){
 if(b.breakLootDropped)return;
 b.breakLootDropped=true;
 for(const player of g.players||[])if(player.ui?.worldChest&&worldChestFor(g,player.ui.worldChest)===b)player.ui=null;
 const contents=b.opened&&!b.containerOpened&&b.kind==='chest'?[]:b.loot||[];
 b.opened=true;b.loot=[];
 for(const [i,item] of contents.entries()){
  if(!item?.type)continue;
  const {type,qty=1,...metadata}=item;
  g.dropLoot?.(x+(i%3-1)*9,y+Math.floor(i/3)*7,type,qty,b.name||b.chestId||'Broken chest',true,metadata);
 }
 g.onSound?.('woodBreak',b);
}
function state(g){let s=visuals.get(g);if(!s||s.house!==g.house){s={house:g.house,particles:[],soundAt:-Infinity,shatterAt:-Infinity,saveAt:-Infinity};visuals.set(g,s);}return s;}
function index(h){
  if(!h)return null;
  let s=indices.get(h);
  const count=(h.walls?.length||0)+(h.doors?.length||0)+(h.furniture?.length||0);
  if(s&&s.walls===h.walls&&s.doors===h.doors&&s.furniture===h.furniture&&s.count===count)return s;
  s={walls:h.walls,doors:h.doors,furniture:h.furniture,count,buckets:new Map()};
  for(const group of ['walls','doors','furniture'])for(const b of h[group]||[]){
    if(b.destructible===false)continue;
    if(group==='furniture'&&(b.kind==='rug'||(b.wallMounted&&b.kind!=='wall_clock')))continue;
    // Keep editor libraries untouched: only the active level receives this metadata.
    b.destructionGroup=group;
    for(let y=Math.floor(b.y/CELL);y<=Math.floor((b.y+b.h)/CELL);y++)for(let x=Math.floor(b.x/CELL);x<=Math.floor((b.x+b.w)/CELL);x++){
      const key=x+':'+y;let list=s.buckets.get(key);if(!list)s.buckets.set(key,list=[]);list.push(b);
    }
  }
  indices.set(h,s);return s;
}
function query(g,x,y,r){
  const court=onCourt(g.trainTest)?index(courtStructures(g.trainTest.finalGame)):null;
  // The railway's combined house includes invisible station fixtures on Maple streets.
  const sources=[court,index(court?wildHomestead(g.trainTest.design):g.house)].filter(Boolean);
  const found=new Set();
  for(const source of sources)for(let cy=Math.floor((y-r)/CELL);cy<=Math.floor((y+r)/CELL);cy++)for(let cx=Math.floor((x-r)/CELL);cx<=Math.floor((x+r)/CELL);cx++)
    for(const b of source.buckets.get(cx+':'+cy)||[])if(!(b.destructionGroup==='doors'&&b.open)&&!b.destroyed&&rectDistance(b,x,y)<=r)found.add(b);
  // A borrowed ride has left its rack. Hit a parked ride at its current location.
  if(court){
   const parked=parking(g);
   for(const b of found)if(b.prop&&['bike','ball','scooter'].includes(b.kind)&&
     (borrower(g,b.prop)||parked.has(b.prop)))found.delete(b);
   for(const [prop,pos] of parked){
    const body={x:pos.x-15,y:pos.y-8,w:30,h:16};
    if(rectDistance(body,x,y)>r)continue;
    const asset=court.furniture.find(b=>b.prop===prop);
    if(asset&&!asset.destroyed)found.add({...body,leafOf:asset});
   }
  }
  // Open leaves swing away from the threshold and can cross index cells.
  for(const source of sources)for(const d of source.doors||[]){
   if(!d.open||d.destroyed||d.destructible===false||d.kind==='garage'||d.kind==='gate')continue;
   const horizontal=d.w>=d.h,length=Math.max(d.w,d.h)-10;
   const leaf=horizontal?{x:d.x+2,y:d.y+d.h-5,w:7+.31*length,h:length}
    :{x:d.x+d.w/2+(d.courtKey?0:-length),y:d.y+2,w:length,h:9};
   if(rectDistance(leaf,x,y)<=r)found.add({...leaf,leafOf:d});
  }
  return found;
}
function burst(g,r,b,dx,dy,broken){
  const s=state(g),leaves=pottedHouseplant(b)&&!broken,count=Math.min(broken?7:leaves?3:2,DESTRUCTION_PARTICLE_LIMIT-s.particles.length),m=material(g,b);
  const colors=leaves?['#296044','#4f9051','#90bd5d']:b.kind==='sofa'?sofaFragmentColors:
    {stone:['#9b997e','#6b7067','#ccc7a7'],wood:['#9e7448','#d4af73','#604632'],glass:['#99d2d7','#d9f4e5','#6c969f'],plaster:['#d8c8a1','#97856b','#6d4d36']}[m];
  for(let n=0;n<count;n++){
    const seed=(Math.imul(Math.round(r.x+r.y*13),1103515245)+n*977)>>>0,a=(seed%628)/100,speed=12+seed%24;
    s.particles.push({x:r.x+r.w/2,y:r.y+r.h/2,z:leaves?24+seed%8:2+seed%7,vx:Math.cos(a)*speed+clamp(dx,-1,1)*12,vy:Math.sin(a)*speed*.6+clamp(dy,-1,1)*8,vz:30+seed%26,
      age:0,life:.65+(seed%20)/100,size:leaves?2:1+seed%2,color:colors[n%3],dust:!leaves&&n%4===0});
  }
  // Native fragments use independent ground x/y and height z. A screen-space
  // explosion here duplicates the debris and lands it on an invented flat line.
  const now=g.time||0,shatter=broken&&m==='glass';
  if(now-(shatter?s.shatterAt:s.soundAt)>.09){g.onSound?.(shatter?'glassBreak':broken?'wallBreak':'hit',{x:r.x+r.w/2,y:r.y+r.h/2});if(shatter)s.shatterAt=now;else s.soundAt=now;}
}
function damageCell(g,b,n,damage,dx=0,dy=0){
  const impact=b.leafOf?b:null;
  b=b.leafOf||b;
  const whole=b.fixture||b.kind==='floo-hearth'||b.destructionGroup==='doors'&&Math.max(b.w,b.h)<80;
  if(whole)n=0;
  b.sectionDamage||={};const old=b.sectionDamage[n];if(old?.broken)return false;
  const max=toughness(g,b),firstPlant=pottedHouseplant(b)&&!(old?.damage>0);
  // Ordinary wood durability is unchanged. Even a strong first hit on the actual pot
  // leaves a moment to react; the next real impact can break it.
  const impactDamage=b.fixture&&b.kind==='pingpong'?Math.min(32,damage):firstPlant?Math.min(max-1,damage):damage;
  const value=Math.min(max,(old?.damage||0)+Math.max(0,impactDamage));if(value===(old?.damage||0))return false;
  const broken=value>=max;b.sectionDamage[n]={damage:value,broken};b.destructionRevision=(b.destructionRevision||0)+1;
  state(g).dirty=true;
  if(pottedHouseplant(b)&&!broken)plantHits.set(b,{at:g.time||0,sign:Math.sign(dx||dy||1)});
  if(broken){
    if(b.fixture)b.brokenAt=g.time;
    if(b.kind==='wall')wallBreakTimes.set(b.sectionDamage[n],g.time||0);
    g.house.destructionRevision=(g.house.destructionRevision||0)+1;
    if(whole||Object.values(b.sectionDamage).filter(s=>s.broken).length===cols(b)*rows(b))b.destroyed=true;
    if(b.kind!=='sofa')addDebris(b,impact||at(b,n),n);
    if(b.kind==='chest'&&b.destroyed)dropContents(g,b,b.x+b.w/2,b.y+b.h+12);
    if(b.kind==='window')b.broken=true;
    if(b.kind==='mailbox'&&!b.santaLetterDropped){
     mailboxLoot(b);b.santaLetterDropped=true;dropContents(g,b,b.x+b.w/2,b.y+b.h+10);
    }
  }
  if(b.courtKey){
    const damage=g.trainTest.finalGame.courtDamage??={};
    damage[b.courtKey]={sectionDamage:b.sectionDamage,destroyed:!!b.destroyed,destructionRevision:b.destructionRevision};
  }
  burst(g,impact||at(b,n),b,dx,dy,broken);return true;
}
// Only real windows of the active physical homestead can be breached by
// a giant tendril. The ordinary section damage system owns collision/debris.
export function breakPlantEventWindow(g,b){
 const home=wildHomestead(g.trainTest?.design);
 if(!home||g.trainTest.design.activeRoom||!g.house||!home.walls.includes(b)||b.kind!=='window'||b.destroyed||b.destructible===false||b.locked||b.lock||b.lockedBy||b.questId||b.progressionLocked||b.portal||b.portalId||b.floo||b.requiredItem||b.requiredKey||b.keyId||b.transition)return false;
 b.destructionGroup='walls';
 for(let n=0;n<cols(b)*rows(b);n++)damageCell(g,b,n,toughness(g,b));
 if(b.destroyed){if(g.house!==home)home.destructionRevision=(home.destructionRevision||0)+1;g.persist?.();return true;}
 return false;
}
// Authored home invasion can burst only an eligible real, active furnishing.
export function breakPlantEventFurniture(g,b){
 const home=wildHomestead(g.trainTest?.design);
 if(!home||!g.house||!home.furniture.includes(b)||b.destroyed||b.destructible===false||!['bed','desk','sofa','couch'].includes(b.kind))return false;
 b.destructionGroup='furniture';
 for(let n=0;n<cols(b)*rows(b);n++)damageCell(g,b,n,toughness(g,b));
 return !!b.destroyed;
}
// A sword strike only reaches the nearest exposed section; it cannot damage
// another room through an intact intervening wall.
export function damageStructureMelee(g,p,damage,range,spin=false,energyCut=false){
  if(!onCourt(g.trainTest)&&damageRailwayBridge(g,p,damage,range,spin))return true;
  if(!g.house||!(damage>0))return false;
  if(damageDebug.player){if(spin)traceCircle(g,'player',p.x,p.y,range,'Structure melee • cell surface',p);else traceCone(g,'player',p.x,p.y,range,p.faceX||0,p.faceY||0,.35,'Structure melee • cell surface',p);}
  let best=null;
  for(const b of query(g,p.x,p.y,range))for(const cell of cells(b,p.x,p.y,range)){
    if(b.sectionDamage?.[cell.n]?.broken)continue;
    const x=clamp(p.x,cell.rect.x,cell.rect.x+cell.rect.w),y=clamp(p.y,cell.rect.y,cell.rect.y+cell.rect.h),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
    if(!spin&&d>1&&(dx*(p.faceX||0)+dy*(p.faceY||0))/d<.35)continue;
    let clear=true;for(let n=1,steps=Math.ceil(d/5);n<steps;n++)if(g.projectileBlocked?.(p.x+dx*n/steps,p.y+dy*n/steps,.5)){clear=false;break;}
    if(clear&&(!best||d<best.d||Math.abs(d-best.d)<.01&&b.kind==='window'&&best.b.kind!=='window'))best={b,...cell,d};
  }
  if(best&&damageDebug.player)traceRect(g,'player',best.rect.x,best.rect.y,best.rect.w,best.rect.h,'Selected structural cell',p);
  return !!best&&damageCell(g,best.b,best.n,best.b.kind==='window'?toughness(g,best.b):energyCut?Math.max(20*giantSceneryScale(p),damage):20*giantSceneryScale(p),p.faceX||0,p.faceY||0);
}
function nearbyChests(g,x,y,reach){
 if(onCourt(g.trainTest))return [];
 const near=c=>!c.broken&&Math.abs(c.x-x)<=reach&&Math.abs(c.y-y)<=reach;
 const t=g.trainTest;
 if(!t?.design?.wildLands)return (g.supplyChests||[]).filter(near);
 return WILD_LANDS_SITES.filter(s=>s.item&&near(s)&&wildSiteVisible(t.design,s)&&!t.wildExploration?.opened.has('broken:'+s.id));
}
function smashChest(g,chest,damage){
 const t=g.trainTest;
 if(t?.design?.wildLands){
  const state=t.wildExploration??={opened:new Set(),discovered:new Set(),nextCheck:0};
  if(caches[chest.id]&&!state.opened.has(chest.id)){
   g.message?.('Interact to open this treasure chest.');return true;
  }
  const box=siteChest(state,chest);
  state.opened.add(chest.id);state.opened.add('broken:'+chest.id);state.discovered.add(chest.id);
  dropContents(g,box,chest.x,chest.y+16);
 }else{
  chest.breakDamage=Math.min(45,(chest.breakDamage||0)+damage);
  if(chest.breakDamage<45){g.onSound?.('hit',chest);return true;}
  supplyLoot(chest);chest.broken=true;
  dropContents(g,chest,chest.x,chest.y+18);
  addDebris(chest,{x:chest.x-14,y:chest.y-7,w:28,h:14},0);
 }
 g.onSound?.('wallBreak',chest);g.persist?.();return true;
}
export function damageSupplyChestMelee(g,p,damage,range,spin=false){
 if(!(damage>0)||p.room)return false;
 const distance=c=>Math.hypot(c.x-p.x,c.y-p.y);
 const chest=nearbyChests(g,p.x,p.y,range+22).filter(c=>{
  const d=distance(c);
  return d<range+22&&(spin||d<1||((c.x-p.x)*(p.faceX||0)+(c.y-p.y)*(p.faceY||0))/d>.35);
 }).sort((a,b)=>distance(a)-distance(b))[0];
 return !!chest&&smashChest(g,chest,damage);
}
// Preserve progression boundaries, locks and travel anchors in vehicle contact.
export function vehicleRamTarget(b){
 return !!b&&b.destructible!==false&&b.solid!==false&&!b.destroyed&&!b.locked&&!b.lock&&!b.lockedBy&&!b.questId&&!b.progressionLocked&&!b.portal&&!b.portalId&&!b.floo&&!b.requiredItem&&!b.requiredKey&&!b.keyId&&!b.transition&&b.kind!=='floo-hearth';
}
// Bounded kinetic damage: faster impacts can open a section of wall but
// still must pass the ordinary collision solver on the next movement step.
export function vehicleRamDamage(speed){const v=Math.max(0,Number.isFinite(speed)?Math.abs(speed):0);return Math.min(360,10+v*.8+v*v*.010);}
export const VEHICLE_PUSH_DAMAGE=156;
// A bumper damages only the exposed cells it actually spans. Kinetic damage
// scales with speed; sample each lane once so wide cars open a usable gap.
export function damageStructureVehicle(g,bumper,speed,halfWidth,pushDt=0){
 if(speed<14&&!pushDt)return false;
 const damage=pushDt?VEHICLE_PUSH_DAMAGE*pushDt:vehicleRamDamage(speed),hit=new Map(),side={x:-bumper.faceY,y:bumper.faceX};
 let crushed=false;
 for(const chest of nearbyChests(g,bumper.x,bumper.y,halfWidth+24)){
  const x=chest.x-bumper.x,y=chest.y-bumper.y;
  if(Math.abs(x*bumper.faceX+y*bumper.faceY)<=24&&Math.abs(x*side.x+y*side.y)<=halfWidth+12)
   crushed=smashChest(g,chest,pushDt?damage:Infinity);
 }
 if(crushed)return true;
 if(damageOverlookVehicle(g,bumper,damage,halfWidth))return true;
 if(!g.house)return false;
 for(let offset=-halfWidth;offset<=halfWidth;offset+=Math.max(8,halfWidth/3)){
  const p={x:bumper.x+side.x*offset,y:bumper.y+side.y*offset};let best=null;
  for(const b of query(g,p.x,p.y,18))for(const cell of cells(b,p.x,p.y,18)){
   if(!vehicleRamTarget(b.leafOf||b)||b.sectionDamage?.[cell.n]?.broken)continue;
   const x=clamp(p.x,cell.rect.x,cell.rect.x+cell.rect.w),y=clamp(p.y,cell.rect.y,cell.rect.y+cell.rect.h),d=Math.hypot(x-p.x,y-p.y);
   if(!best||d<best.d)best={b,...cell,d};
  }
  if(best){let cells=hit.get(best.b);if(!cells)hit.set(best.b,cells=new Set());cells.add(best.n);}
 }
 let changed=false;for(const [b,cells]of hit)for(const n of cells)changed=damageCell(g,b,n,damage,bumper.faceX,bumper.faceY)||changed;
 return changed;
}
// The movement solver supplies only circles that actually collided. Deduplicate
// section IDs across axles, limit each pulse to exposed intersected cells,
// and let sectionBlocked remain the sole authority for opening the breach.
export function damageStructureVehicleContact(g,contacts,bumper,damage,player){
 if(!(damage>0))return false;
 const hit=new Map(),chests=new Set();
 for(const probe of contacts){
  if(!probe)continue;
  const {x,y}=probe,r=Math.max(34,probe.r); // structureBlocked's real vehicle radius floor
  if(damageDebug.player)traceCircle(g,'player',x,y,onCourt(g.trainTest)?probe.r:r,'Vehicle structure contact',player);
  for(const chest of nearbyChests(g,x,y,r+24)){
   if(Math.abs(chest.x-x)<r+21&&Math.abs(chest.y-y)<r+12)chests.add(chest);
  }
  for(const b of query(g,x,y,r)){
   const asset=b.leafOf||b;
   if(!vehicleRamTarget(asset)||asset.wallMounted||asset.kind==='rug')continue;
   const radius=asset.courtKey?probe.r:r;
   for(const cell of cells(b,x,y,radius)){
    const n=asset.fixture||asset.kind==='floo-hearth'||asset.destructionGroup==='doors'&&Math.max(asset.w,asset.h)<80?0:cell.n;
    if(asset.sectionDamage?.[n]?.broken||rectDistance(cell.rect,x,y)>=radius)continue;
    let parts=hit.get(asset);if(!parts)hit.set(asset,parts=new Map());
    if(!parts.has(n))parts.set(n,{b,rect:cell.rect});
   }
  }
 }
 let changed=damageOverlookVehicleContact(g,contacts,bumper,damage);
 for(const chest of chests)changed=smashChest(g,chest,damage)||changed;
 for(const parts of hit.values())for(const [n,{b,rect}] of parts){
  if(damageDebug.player)traceRect(g,'player',rect.x,rect.y,rect.w,rect.h,'Vehicle damaged section',player);
  changed=damageCell(g,b,n,damage,bumper.faceX,bumper.faceY)||changed;
 }
 return changed;
}
export function damageStructureProjectile(g,bolt){
  if(!(bolt.structureCharge>=.5)||bolt.healing||bolt.friendship)return false;
  const radius=(bolt.size||6)/2;
  const chest=nearbyChests(g,bolt.x,bolt.y,radius+14).find(c=>Math.abs(c.y-bolt.y)<radius+9);
  if(chest&&bolt.damage>0)return smashChest(g,chest,bolt.damage);
  if(damageOverlookProjectile(g,bolt,radius))return true;
  for(const b of query(g,bolt.x,bolt.y,radius))for(const {n} of cells(b,bolt.x,bolt.y,radius))
    if(!b.sectionDamage?.[n]?.broken)return damageCell(g,b,n,bolt.damage,bolt.vx/260,bolt.vy/260);
  return false;
}
// Older glass panes retain their existing one-hit shatter behavior. Once a
// pane has structural cells, glass hits affect just the remaining local cell.
export function breakDamagedWindow(g,x,y,r){
  for(const b of query(g,x,y,r))if(b.kind==='window'&&b.sectionDamage)
    for(const {n,rect}of cells(b,x,y,r))if(!b.sectionDamage[n]?.broken&&rectDistance(rect,x,y)<r)return damageCell(g,b,n,toughness(g,b));
  return false;
}
const treeKinds=new Set(['tree','snow_tree','palm','leafless_tree','grave_forest_tree']);
const runnerRadii={elephant:38,rhino:34,zebra:18};
export function stampedeDestruction(g,e,from){
  // Airborne members of a mixed stampede don't smash ground structures.
  const radius=runnerRadii[e.kind];if(!radius)return;
  const dx=e.x-from.x,dy=e.y-from.y,len=Math.hypot(dx,dy),steps=Math.max(1,Math.ceil(len/20));let changed=false;
  for(let i=0;i<=steps;i++){
    const x=from.x+dx*i/steps,y=from.y+dy*i/steps;
    for(const b of query(g,x,y,radius))for(const {n} of cells(b,x,y,radius))if(!b.sectionDamage?.[n]?.broken)
      changed=damageCell(g,b,n,toughness(g,b),dx/(len||1),dy/(len||1))||changed;
    for(const p of nearbyScenery(g.scenery||[],x,y,radius+40)){
      if(p.depleted||p.falling||!treeKinds.has(p.kind))continue;
      const base=propBase(p);if(Math.hypot(x-base.x,y-base.y)>radius+12)continue;
      p.harvest=p.maxHarvest||Math.round(p.size*.85);p.falling=.001;setTreeFallDirection(p,dx,dy);p.logCount=Math.max(2,Math.round(p.size/32));p.hitAt=g.time;
      burst(g,{x:base.x-8,y:base.y-6,w:16,h:12},{kind:'fence'},dx/(len||1),dy/(len||1),true);changed=true;
    }
  }
  // Existing environment tick completes the fall and drops logs exactly once.
  if(changed)state(g).dirty=true;
}
export function tickDestruction(g,dt){
  if(!visuals.has(g))return;const s=state(g);
  for(const p of s.particles){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=240*dt;if(p.z<0){p.z=0;p.vz=0;p.vx*=.5;p.vy*=.5;}}
  s.particles=s.particles.filter(p=>p.age<p.life);
  if(s.dirty&&(g.time||0)-s.saveAt>=.35){s.dirty=false;s.saveAt=g.time||0;g.persist?.();}
}
export function destructionStats(g){return {particles:visuals.get(g)?.particles.length||0,particleLimit:DESTRUCTION_PARTICLE_LIMIT,rasterBytes:rasterPixels*8,rasterByteLimit:RASTER_PIXEL_LIMIT*8};}
function paintBrokenCellDebris(c,b,n,palette){
  const r=at(b,n);
  if(b.kind==='sofa'){paintSofaDebris(c,r,n);return;}
  for(let i=0;i<7;i++){c.fillStyle=palette[i%2];c.fillRect(r.x+((n*17+i*11)%Math.max(1,r.w-4)),r.y+((n*13+i*7)%Math.max(1,r.h-3)),3+i%4,2+i%3);}
}
function splinterPalette(g,b){
  const m=material(g,b);
  return m==='stone'?['#7b8070','#a7aa8a']:m==='glass'?['#82b5b7','#b6ded6']:['#7d6040','#ba986a'];
}
function paintDamage(c,g,b,n,record,debris){
  const r=at(b,n),m=material(g,b);
  if(!record.broken&&record.damage<crackThreshold(g,b))return;
  if(record.broken){
    const palette=splinterPalette(g,b);
    if(debris)paintBrokenCellDebris(c,b,n,palette);
    // Small attached splinters/stone teeth frame the breach without closing it.
    const nx=cols(b);c.fillStyle=palette[0];
    if(n%nx>0&&!b.sectionDamage?.[n-1]?.broken)c.fillRect(r.x,r.y+2,3,Math.max(2,r.h*.3));
    if(n%nx<nx-1&&!b.sectionDamage?.[n+1]?.broken)c.fillRect(r.x+r.w-3,r.y+r.h*.55,3,Math.max(2,r.h*.25));
  }else{
    const amount=record.damage/toughness(g,b);c.strokeStyle=m==='stone'?'#333e36':'#584534';c.lineWidth=1;c.beginPath();
    const x=r.x+r.w*.45,y=r.y+r.h*.2;c.moveTo(x,y);c.lineTo(x-4,y+r.h*.22);c.lineTo(x+3,y+r.h*.47);c.lineTo(x-2,y+r.h*.65);
    if(amount>.5){c.moveTo(x-4,y+r.h*.22);c.lineTo(x+9,y+r.h*.34);c.moveTo(x+3,y+r.h*.47);c.lineTo(x-9,y+r.h*.57);}c.stroke();
  }
}
// One raster per asset, patched only in cells that changed. No full-building
// redraw, framebuffer reads, physics bodies, canvas filters or particle lights.
const rasterTop=b=>b.artTopPad??(b.kind==='christmas_tree'?80:48);
const rasterSide=b=>b.artSidePad??8;
const oversizedRaster=(b,top,side)=>(b.w+side*2)*(b.h+top+16)>512*1024;

// Direct painters and debris can extend beyond the cached rectangle.
export function breakableInView(b,view){
 if(b.debris?.length||b.sectionDamage||typeof document==='undefined')return true;
 const top=rasterTop(b),side=rasterSide(b);
 if(oversizedRaster(b,top,side))return true;
 return !(b.x+b.w+side<view.left-2||b.x-side>view.right+2||
          b.y+b.h+16<view.top-2||b.y-top>view.bottom+2);
}
export function drawBreakable(c,g,b,painter,style='default',{debris=true}={}){
  const wiggle=houseplantHitWiggle(g,b);
  if(wiggle&&pottedHouseplant(b)&&!Object.values(b.sectionDamage||{}).some(part=>part.broken)){
    // Bypass only the short-lived static pot raster; the foliage variants are
    // still cached in the native furniture art. Anchored pot pixels do not move.
    painter(c,{...b,plantWiggle:wiggle});
    for(const [n,record] of Object.entries(b.sectionDamage||{}))paintDamage(c,g,b,Number(n),record,debris);
    if(debris)drawStructureDebris(c,g,b,{brokenCells:true});return;
  }
  // Raised rails extend above the collision strip. Repaint surviving spans
  // as a unit so a broken post never floats over a clear opening.
  if(b.kind==='fence'&&b.courtKey&&b.sectionDamage){
    painter(c,b);
    if(debris)drawStructureDebris(c,g,b,{brokenCells:true});
    return;
  }
  // Huge editor rectangles use one clipped draw instead of allocating giant
  // surfaces. Normal assets share a globally bounded LRU of paired rasters.
  const topPad=rasterTop(b),sidePad=rasterSide(b);
  const oversized=oversizedRaster(b,topPad,sidePad);
  const modelDamage=b.sectionDamage&&!oversized&&!b.locationKind&&houseFurnitureKinds.has(b.kind)
    ?Object.keys(b.sectionDamage).filter(n=>b.sectionDamage[n].broken):[];
  const clipModel=modelDamage.length>0;
  // Each surviving ground section retains its own raised model layers.
  const furnitureShape=()=>({...b,intactFurnitureSections:Array.from({length:cols(b)*rows(b)},(_,i)=>i)
    .filter(n=>!b.sectionDamage[n]?.broken).map(n=>at(b,n))});
  if(typeof document==='undefined'||oversized){
    if(clipModel){
      painter(c,furnitureShape());
      for(const [n,record] of Object.entries(b.sectionDamage))if(!record.broken)paintDamage(c,g,b,Number(n),record,false);
      if(debris)drawStructureDebris(c,g,b,{brokenCells:true});
      return;
    }
    if(!b.sectionDamage){painter(c,b);if(debris)drawStructureDebris(c,g,b);return;}c.save();c.beginPath();
    for(let n=0;n<cols(b)*rows(b);n++){const r=at(b,n);if(!b.sectionDamage[n]?.broken)c.rect(r.x,r.y,r.w,r.h);}
    c.clip();painter(c,b);c.restore();
    for(const [n,record]of Object.entries(b.sectionDamage))paintDamage(c,g,b,Number(n),record,debris);if(debris)drawStructureDebris(c,g,b);return;
  }
  let cache=rasters.get(b);
  const opened=b.kind==='wrapped_gift'||b.kind==='chest'?!!b.opened:'';
  const key=style+':'+b.w+':'+b.h+':'+(painter.artRevision||0)+':'+debris+':'+(b.kind==='window'&&!b.sectionDamage?!!b.broken:false)+':'+opened+':'+(b.artTurn??0)+':'+modelDamage.join(',');
  if(!cache||cache.style!==key||!railwayRasterReady(cache.source)||!railwayRasterReady(cache.canvas)){
    if(cache){rasterPixels-=cache.pixels;cache.source.width=cache.canvas.width=1;rasters.delete(b);}
    const pixels=(b.w+sidePad*2)*(b.h+topPad+16);
    while(rasterPixels+pixels>RASTER_PIXEL_LIMIT&&rasters.size){const oldest=rasters.keys().next().value,entry=rasters.get(oldest);rasterPixels-=entry.pixels;entry.source.width=entry.canvas.width=1;rasters.delete(oldest);}
    const {canvas:source,context:sc}=railwayRaster(b.w+sidePad*2,b.h+topPad+16,'breakable-source',undefined,{cpu:style.startsWith('railway-native:')});sc.translate(sidePad-b.x,topPad-b.y);
    painter(sc,clipModel?furnitureShape():b.kind==='window'&&b.sectionDamage?{...b,broken:false}:b);
    const {canvas,context:cc}=railwayRaster(source.width,source.height,'breakable-layer',undefined,{cpu:style.startsWith('railway-native:')});cc.drawImage(source,0,0);
    cache={source,canvas,style:key,revision:-1,seen:{},pixels,topPad,sidePad};rasters.set(b,cache);rasterPixels+=pixels;
  }
  else {rasters.delete(b);rasters.set(b,cache);}
  if(b.sectionDamage&&cache.revision!==b.destructionRevision){
    const cc=cache.canvas.getContext('2d');
    for(const [key,record] of Object.entries(b.sectionDamage)){
      if(clipModel&&record.broken)continue;
      if(cache.seen[key]===record.damage)continue;const n=Number(key),r=at(b,n),sx=r.x-b.x+cache.sidePad,sy=r.y-b.y+cache.topPad;
      const height=r.h+(r.y+r.h===b.y+b.h?8:0);
      cc.clearRect(sx,sy,r.w,height);
      if(!record.broken)cc.drawImage(cache.source,sx,sy,r.w,height,sx,sy,r.w,height);
      cc.save();cc.translate(cache.sidePad-b.x,cache.topPad-b.y);paintDamage(cc,g,b,n,record,debris);cc.restore();cache.seen[key]=record.damage;
    }
    cache.revision=b.destructionRevision;
  }
  c.drawImage(cache.canvas,b.x-cache.sidePad,b.y-cache.topPad);if(debris)drawStructureDebris(c,g,b,{brokenCells:clipModel});
}
export function drawStructureDebris(c,g,b,{brokenCells=false}={}){
 if(!b.debris?.length&&(!brokenCells||!b.sectionDamage))return;
 c.save();
 if(brokenCells&&b.sectionDamage){const palette=splinterPalette(g,b);for(const [n,record]of Object.entries(b.sectionDamage))if(record.broken)paintBrokenCellDebris(c,b,Number(n),palette);}
 if(b.kind!=='sofa')for(const p of b.debris||[]){c.fillStyle=p.color;c.fillRect(Math.round(p.x),Math.round(p.y),p.w,p.h);}
 c.restore();
}
export function airborneDestruction(g){return (visuals.get(g)?.particles||[]).filter(p=>p.z>0&&!p.dust);}
export function drawDestructionFragment(c,p){
 c.save();c.globalAlpha=Math.min(1,(p.life-p.age)*3);c.fillStyle=p.color;c.fillRect(Math.round(p.x),Math.round(p.y-p.z),p.size,Math.max(1,p.size-1));c.restore();
}
export function drawDestruction(c,g,visible=()=>true,{groundOnly=false,airOnly=false}={}){
  if(!visuals.has(g))return;const s=state(g);if(!s.particles.length)return;c.save();
  for(const p of s.particles){if(!visible(p)||airOnly&&(p.z<=0||p.dust))continue;const alpha=Math.min(1,(p.life-p.age)*3);if(!airOnly&&!p.dust&&p.z>1){c.globalAlpha=alpha*.2;c.fillStyle='#292b26';c.fillRect(Math.round(p.x),Math.round(p.y),p.size+1,1);}c.globalAlpha=alpha*(p.dust?.25:1);c.fillStyle=p.color;
    if(!groundOnly||p.z<=0||p.dust)c.fillRect(Math.round(p.x),Math.round(p.y-p.z),p.dust?p.size*2:p.size,p.dust?p.size*2:Math.max(1,p.size-1));}
  c.restore();
}
