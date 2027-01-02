import {forestBossProfile} from './forest-boss-profile.mjs';
import {bossContact} from "./boss-hit-feedback.mjs";
import {GIANT_BITE,giantBiteStart,giantBiteTick,cancelGiantBite} from "./boss-strike-profiles.mjs";
import {webTouches} from './spider-colony-webs.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {mushroomActive} from './strange-mushroom.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {garageBenchBlocked} from './garage-bench-layout.mjs';
import {decision} from './simulation-cadence.mjs';
import {approachDelta} from './crowd-grid.mjs';
import {backyardBall} from './backyard-ball.mjs';
import {drawLobbyPlayBall} from './lobby-prop-art.mjs';
import {drawRoofFragments} from './house-roof-damage.mjs';
import {drawHouseLampLight} from './house-lights.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {drawHouseAppliances} from './house-living.mjs';
import {drawGroundWeb} from './spider-web-art.mjs';
export {drawTreeWeb} from './spider-tree-web-art.mjs';
import {nearbyScenery} from './performance.mjs';
import {drawFurniture,drawWindow} from './house-render.mjs';
import {surfaceAction,visibleSurfaceItems} from './house-surfaces.mjs';
import {paintHouseAO} from './ambient-occlusion.mjs';
import {drawHouseFloor,drawHouseWall,drawHouseDoor,isVerticalHouseFence} from './house-architecture-art.mjs';
import {houseDoorProgress,setHouseDoorOpen} from './house-door-motion.mjs';
import {drawHouseInteriorWalls} from './house-interior-art.mjs';
import {boardTableBlocked} from './board-table.mjs';
import {raisedSurfaceBlocked} from './terrain-support.mjs';
import {drawWaterSurface} from './water-surface.mjs';
import {activeHouse, contains, furnitureHeight} from './house-design.mjs';
import {fitGardenVilla} from './house-scale.mjs';
import {alignOverlookGate,removeOverlookBorderTrees} from './overlook-maze-layout.mjs';
import {houseSofaSurfaces,houseChairBack,indoorPlantBlocked} from './house-furniture-collision.mjs';
import {navigateEnemy,actorRadius} from './navigation.mjs';
import {spiderInterceptGoal} from './wild-pursuit-variation.mjs';
import {triggerEnemyTrap} from './enemy-traps.mjs';
import {creatures} from './definitions.mjs';
import {sectionBlocked,drawBreakable,breakDamagedWindow,drawStructureDebris} from './structure-destruction.mjs';
import {controlledFollower} from './follower-control.mjs';
import {overlookBlocked} from './overlook-maze.mjs';
export const ENVIRONMENTS=['forest','desert','ice','house','temple','beach','graveyard','swamp','caverns','shadow'];
export const resolveEnvironment=(choice,seed)=>choice==='random'?ENVIRONMENTS[Math.abs(seed)%ENVIRONMENTS.length]:choice;
export const insideHouse=(x,y,h=null)=>h?.floors?h.floors.some(r=>contains(r,x,y)):x>480&&x<1120&&y>480&&y<1120;
export const makeHouse=()=>{const house=fitGardenVilla(activeHouse());alignOverlookGate(house);removeOverlookBorderTrees(house);return house;};
const structureQueryScopes = new WeakMap();
const structureQuerySize = 128;
const structureQueryPadding = 48;
const structureLayouts=new WeakMap();

// Between combat ticks an editor can move a single wall in place without
// replacing its array. Validate the geometry once when a house first enters
// a query scope. Damage, door state, height and ownership are still read live.
function sameGeometry(list,prior){
 if((list?.length||0)!==prior.length)return false;
 for(let i=0;i<prior.length;i++){
  const a=list[i],b=prior[i];
  if(a!==b.object||a.x!==b.x||a.y!==b.y||a.w!==b.w||a.h!==b.h)return false;
 }
 return true;
}
const geometry=list=>(list||[]).map(object=>({object,x:object.x,y:object.y,w:object.w,h:object.h}));
function houseQuery(house){
 let slot=structureLayouts.get(house);
 if(slot&&sameGeometry(house.walls,slot.wallGeometry)&&sameGeometry(house.doors,slot.doorGeometry)&&
    sameGeometry(house.furniture,slot.furnitureGeometry))return slot;
 slot={wallGeometry:geometry(house.walls),doorGeometry:geometry(house.doors),
   furnitureGeometry:geometry(house.furniture),cells:new Map()};
 structureLayouts.set(house,slot);
 return slot;
}

// Reuse nearby geometry while combat rays and movement probe the same cells.
// Collision state such as open doors and damaged sections stays live.
export function withStructureCollisionQueries(game, update) {
  const previous = structureQueryScopes.get(game);
  structureQueryScopes.set(game, new WeakMap());
  try {
    return update();
  } finally {
    if (previous) structureQueryScopes.set(game, previous);
    else structureQueryScopes.delete(game);
  }
}

function structureCandidates(game, x, y, radius, house) {
  const scopes = structureQueryScopes.get(game);
  if (!house || !scopes || !(radius <= structureQueryPadding)) return house;
  let scope=scopes.get(house);
  if(!scope){scope=houseQuery(house);scopes.set(house,scope);}
  const {walls, doors, furniture, destructionRevision} = house;
  if (scope.house !== house || scope.walls !== walls || scope.doors !== doors ||
      scope.furniture !== furniture || scope.wallCount !== walls?.length ||
      scope.doorCount !== doors?.length || scope.furnitureCount !== furniture?.length ||
      scope.revision !== destructionRevision) {
    // A revision can also occur inside the scope. Don't carry cells built
    // after that mutation into a later tick under the previous snapshot.
    if(scope.house)structureLayouts.delete(house);
    scope.cells.clear();
    scope.last = null;
    Object.assign(scope, {house, walls, doors, furniture, revision: destructionRevision,
      wallCount: walls?.length, doorCount: doors?.length, furnitureCount: furniture?.length});
  }
  const cx = Math.floor(x / structureQuerySize), cy = Math.floor(y / structureQuerySize);
  if (scope.last && cx === scope.cx && cy === scope.cy) return scope.last;
  const key = cx + ':' + cy;
  let candidates = scope.cells.get(key);
  if (!candidates) {
    const left = cx * structureQuerySize - structureQueryPadding;
    const top = cy * structureQuerySize - structureQueryPadding;
    const right = (cx + 1) * structureQuerySize + structureQueryPadding;
    const bottom = (cy + 1) * structureQuerySize + structureQueryPadding;
    const overlaps = b => b.x <= right && b.y <= bottom &&
      Math.max(b.x, b.x + b.w) >= left && Math.max(b.y, b.y + b.h) >= top;
    candidates = {walls: walls?.filter(overlaps), doors: doors?.filter(overlaps), furniture: furniture?.filter(overlaps)};
    // A moving party can probe thousands of empty world cells. Keep just
    // the recent working set, including misses.
    if(scope.cells.size>=128)scope.cells.delete(scope.cells.keys().next().value);
    scope.cells.set(key, candidates);
  }
  scope.cx = cx;
  scope.cy = cy;
  scope.last = candidates;
  return candidates;
}

export function structureBlocked(g,x,y,r=8,canOpenDoors=false,footOffset=14,elevation=0,projectile=false,from=null,flying=false,house=g.house){
 r=from?.vehicleId?Math.max(r,34):r;
 if(!projectile&&boardTableBlocked(g,x,y,r,elevation,from))return true;
 y+=footOffset;
 if(!projectile&&elevation<16&&!(from?.mapleWest??g.trainTest?.finalGame?.western)&&garageBenchBlocked(house,x,y,r,from,footOffset))return true;
 if(overlookBlocked(g,x,y,r,elevation,projectile))return true;
 // Airborne jumping alone never clears a backyard fence. Actual wing or mounted flight must be above the rail.
 const mount=from?.broomMount;
 const mountedFlight=mount&&(mount.kind!=='astral-steed'||mount.longJump);
 const clearsFence=!projectile&&(flying||elevation>=32&&(from?.wingHover||mountedFlight));
 if(!projectile&&mushroomActive(from)&&house?.doors?.length&&insideHouse(x,y,house)&&
    !insideHouse(from.x,from.y+footOffset,house))return true;
 const candidates=structureCandidates(g,x,y,r,house);
 if(candidates?.walls?.some(w=>sectionBlocked(w,x,y,r)&&!(clearsFence&&w.kind==='fence')&&!(w.kind==='window'&&w.broken&&!w.sectionDamage&&(projectile||elevation>=10))))return true;
 if(!canOpenDoors&&candidates?.doors?.some(d=>!d.open&&sectionBlocked(d,x,y,r)&&!(clearsFence&&d.kind==='gate')))return true;
 return !!candidates?.furniture?.some(f=>{
  // Brinebell registers props for damage and editing. Its walkable decor
  // and Floo arch must use their specific footprints rather than a second rectangle.
  if(f.kind==='floo-hearth')return !f.destroyed&&hearthBlocks(house.hearth||{id:'homestead',x:f.x+24,y:f.y+36},x,y,r,from&&{x:from.x,y:from.y+footOffset});
  if(!sectionBlocked(f,x,y,r)||f.brinebellPart&&f.solid===false)return false;
  if(f.wallMounted||f.kind==='rug'||f.kind==='wall_clock')return false;
  if(f.kind==='plant')return indoorPlantBlocked(house,f,x,y,r);
  const height=furnitureHeight(f);
  if(height>0&&f.kind==='sofa'&&!f.lobbySurface)return houseSofaSurfaces(f).some(part=>
   elevation<part.height&&raisedSurfaceBlocked(part,x,y,r,projectile?null:from,footOffset));
  if(height>0&&f.kind==='chair'&&!f.lobbySurface&&elevation>=height){
   const back=houseChairBack(f);
   // Elevated foot contact is narrower than the standing body footprint, so the real seat stays accessible.
   return elevation<back.height&&raisedSurfaceBlocked(back,x,y,projectile?r:Math.min(r,3),projectile?null:from,footOffset);
  }
  if(height>0&&elevation>=height)return false;
  return raisedSurfaceBlocked(f,x,y,r,height>0&&!projectile?from:null,footOffset);
 });
}
export function breakWindow(g,x,y,r=1){
 if(breakDamagedWindow(g,x,y,r))return true;
 const pane=g.house?.walls.find(w=>w.kind==='window'&&w.destructible!==false&&!w.broken&&Math.hypot(x-Math.max(w.x,Math.min(x,w.x+w.w)),y-Math.max(w.y,Math.min(y,w.y+w.h)))<r);
 if(!pane)return false;pane.broken=true;g.onSound?.('glassBreak',{x,y});g.message?.('Glass shattered. Shoot or jump through the opening.');return true;
}
export function toggleDoor(g,p){
  const d=g.house?.doors.find(d=>!d.destroyed&&Math.hypot(p.x-d.x-d.w/2,p.y-d.y-d.h/2)<64);
  if(!d)return false;
  if(d.open&&[...g.players,...g.enemies].some(a=>a.hp>0&&Math.abs(a.x-d.x-d.w/2)<d.w/2+12&&Math.abs(a.y-d.y-d.h/2)<d.h/2+12)){g.message('Doorway occupied.');return true;}
  setHouseDoorOpen(d,!d.open,g.time||0);
  g.onSound(d.open?'doorOpen':'doorClose',p);g.message(d.kind==='gate'?(d.open?'Gate opened.':'Gate closed.'):(d.open?'Door opened.':'Door closed.'));return true;
}
export const isSpider=e=>['spider','tarantula','baby_spider'].includes(e?.kind);
const adultSpider=e=>e.kind==='spider'||e.kind==='tarantula';
const airborne=(a)=>!!(a?.flying||a?.flightHeight||a?.roostHeight||a?.impFlightHeight||a?.succubusFlightHeight||
  (a?.jumpHeight||0)>2||['bat','bee','wasp','tsetse','dragonfly','fairy','bird','pelican','raven','crow'].includes(a?.kind));
export const webSlow=(g,a)=>{
 const owner=(g.players||[]).find(p=>p===a),controlled=owner?.controlledFollowerId?controlledFollower(g,owner):null;
 return !isSpider(a)&&!isSpider(controlled)&&!airborne(a)&&g.webs?.some(w=>w.clearStartedAt==null&&webTouches(w,a.x,a.y));
};
const webMaintenance=new WeakMap();
const webAnchorKind=kind=>['tree','palm','snow_tree','mangrove','old_cypress','grave_forest_tree','leafless_tree','gravestone','mausoleum','cemetery_fence','cemetery_gate'].includes(kind);
export function maintainSpiderWebs(g, dt = 0) {
  let state=webMaintenance.get(g);if(!state||state.scenery!==g.scenery){state={scenery:g.scenery,marked:new Set(),cleared:false,clock:0};webMaintenance.set(g,state);}
  const adults = (g.enemies || []).filter(e => e.hp > 0 && adultSpider(e));
  if (!adults.length) {
    if(!state.cleared)for(const prop of g.scenery||[])if(prop.webbed)prop.webbed=false;
    state.marked.clear();state.cleared=true;
    g.webs = [];
    return;
  }
  state.cleared=false;state.clock-=dt;
  for (const w of g.webs || []) {
    const nearby = adults.some(e => Math.hypot(e.x - w.x, e.y - w.y) < w.radius + 80);
    if (nearby&&!w.wildForestColony&&!w.wildColonyLink) w.radius = Math.min(220, w.radius + dt * 0.8);
    if(state.clock<=0)for (const prop of nearbyScenery(g.scenery||[],w.x,w.y,w.radius+100))
      if (webAnchorKind(prop.kind) && webTouches(w,prop.x,prop.y,(prop.size||0)*.32)){prop.webbed=true;state.marked.add(prop);}
  }
  if(state.clock<=0)state.clock=.25;
}
function layWebEgg(g, adult, web) {
  const angle = Math.atan2(adult.y - web.y, adult.x - web.x) + Math.PI * 0.35;
  const x = web.x + Math.cos(angle) * (web.radius - 14), y = web.y + Math.sin(angle) * (web.radius - 14);
  g.enemies.push({id:g.nextId++,group:adult.group,kind:'spider_egg',hatchSprite:adult.kind,x,y,hp:24,maxHp:24,speed:0,damage:0,hatchIn:20,faceX:0,faceY:1,state:'idle',cooldown:0,eggPhase:adult.id*.71});
  adult.webEggCooldown = 45;
  g.message('A spider lays an egg at the web edge.');
}
export function spawnSpot(g,a,d,interior=false){
  if(interior && g.house?.floors?.length){
    const candidates=[];
    for(const room of g.house.floors)for(let y=room.y+24;y<room.y+room.h-24;y+=16)for(let x=room.x+24;x<room.x+room.w-24;x+=16){
      if(!g.blocked(x,y,16,false,false,false,0)&&!g.blocked(x,y,16))candidates.push({x,y});
    }
    const players=g.players.filter(p=>p.hp>0);
    const distance=p=>Math.min(...players.map(q=>Math.hypot(p.x-q.x,p.y-q.y)),240);
    candidates.sort((p,q)=>Math.abs(distance(p)-180)-Math.abs(distance(q)-180));
    if(candidates.length)return candidates[0];
  }
  const radius=g.generatedEnvironment==='house'?Math.max(475,d):d;
  let x=800+Math.cos(a)*radius,y=800+Math.sin(a)*radius;
  for(let n=0;n<100;n++){
    if(!g.blocked(x,y)&&!(g.generatedEnvironment==='house'&&insideHouse(x,y,g.house)))return {x,y};
    const angle=a+n*2.4,range=radius+(n%5)*24;x=Math.max(60,Math.min(1540,800+Math.cos(angle)*range));y=Math.max(60,Math.min(1540,800+Math.sin(angle)*range));
  }
  return {x:800,y:1250};
}
export function spiderNest(g,anchor,group){
  g.webs ||= [];g.webs.push({x:anchor.x,y:anchor.y,radius:145,group});
  for(const tree of g.scenery)if(['tree','palm','snow_tree'].includes(tree.kind)&&Math.hypot(tree.x-anchor.x,tree.y-anchor.y)<180)tree.webbed=true;
  for(let i=0;i<3;i++){
    let spot={x:anchor.x+Math.cos(i*2.1)*42,y:anchor.y+Math.sin(i*2.1)*42};
    if(g.blocked(spot.x,spot.y)||(g.house&&insideHouse(spot.x,spot.y,g.house)))spot={x:anchor.x,y:anchor.y};
    g.enemies.push({id:g.nextId++,group,kind:'spider_egg',hatchSprite:anchor.kind==='tarantula'?'tarantula':'spider',...spot,hp:24,maxHp:24,speed:0,damage:0,hatchIn:20,faceX:0,faceY:1,state:'idle',cooldown:0,eggPhase:i*1.73});
  }
}
const lineClear=(g,a,b)=>{const n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/12);for(let i=1;i<n;i++)if(structureBlocked(g,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,2))return false;return true;};
export function tickSpider(g,e,dt,visiblePlayers=g.players){
  if(e.kind==='spider_egg'){
    if(e.hp<=0||!g.players.some(p=>p.hp>0&&!p.room&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator&&!p.unavailable&&
      Math.hypot(p.x-(e.nestX??e.x),p.y-(e.nestY??e.y))<240))return true;
    e.eggPhase=(e.eggPhase||0)+dt;
    e.hatchIn-=dt;
    if(e.hatchIn<=0){const tar=e.hatchSprite==='tarantula';Object.assign(e,{kind:'baby_spider',sprite:tar?'tarantula':'spider',hp:tar?38:28,maxHp:tar?38:28,speed:tar?72:95,damage:tar?7:5,state:'hunt',timer:0,cooldown:.8,step:0});g.message('Spider eggs are hatching!');}
    return true;
  }
  const spider=isSpider(e),insect=['wasp','bee','beetle'].includes(e.kind);
  if(!spider&&!insect)return false;
  if(e.forestGiant&&e.giantBite&&(e.frozen>0||e.stun>0||e.sleeping>0||e.rooted>0))cancelGiantBite(e);
  if(e.frozen>0||e.stun>0){e.frozen=Math.max(0,(e.frozen||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);e.moving=false;return true;}
  // Only the closest visible rival is used. A farther candidate never
  // needs a ray test once a closer unobstructed rival has been found.
  const rival=e.forestBossSkin?null:decision(g,e,'rival',visiblePlayers.some(p=>(p.x-e.x)**2+(p.y-e.y)**2<=90000)?0:Infinity,()=>{
  let closest=null,best=300*300;
  for(const q of g.enemies){
    if(q===e||q.hp<=0||!(spider?['wasp','bee','beetle'].includes(q.kind):isSpider(q)))continue;
    const d2=(q.x-e.x)**2+(q.y-e.y)**2;
    if(d2<best&&lineClear(g,e,q)){best=d2;closest=q;}
  }
  return closest;
  },q=>!q||q.hp>0&&g.enemies.includes(q)&&(q.x-e.x)**2+(q.y-e.y)**2<90000);
  const detection=creatures[e.kind]?.stats?.detection??600;
  const targets=rival?[rival]:spider?visiblePlayers.filter(p=>p.hp>0&&!p.room&&(!adultSpider(e)||Math.hypot(p.x-e.x,p.y-e.y)<=detection)):[];
  if(!spider&&!targets.length)return false;
  const wasMoving=e.moving,forestProfile=forestBossProfile(e);
  if(forestProfile)e.forestBossLeapCooldown=Math.max(0,(e.forestBossLeapCooldown||0)-dt);
  e.cooldown=Math.max(0,(e.cooldown||0)-dt);e.flash=Math.max(0,(e.flash||0)-dt);e.attack=Math.max(0,(e.attack||0)-dt);e.moving=false;
  if(e.state==='snared'){delete e.giantBite;e.timer-=dt;if(e.timer<=0)e.hp=0;return true;}
  const trap=g.traps.find(t=>t.life>0&&Math.hypot(t.x-e.x,t.y-e.y)<30);
  if(trap&&trap.variant!=='slow'){triggerEnemyTrap(g,e,trap);return true;}
  if(e.state==='recover'&&e.timer>0){e.timer-=dt;return true;}
  let target=targets.sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];
  let pursuitLeash=null;
  if (adultSpider(e)&&!e.forestBossSkin) {
    const web = (g.webs || []).filter(w => !w.wildColonyLink&&(w.group === e.group || Math.hypot(e.x-w.x,e.y-w.y)<w.radius+30)).sort((a,b)=>Math.hypot(e.x-a.x,e.y-a.y)-Math.hypot(e.x-b.x,e.y-b.y))[0];
    if (web) {
      if(target){
        e.webEggCooldown = Math.max(0, (e.webEggCooldown ?? 45) - dt);
        const sameGroupEgg = g.enemies.some(q => q.hp > 0 && q.kind === 'spider_egg' && q.group === e.group);
        const lead = g.enemies.filter(q => q.hp > 0 && adultSpider(q) && q.group === e.group).sort((a,b)=>a.id-b.id)[0];
        if (lead === e && !web.wildNest && e.webEggCooldown <= 0 && !sameGroupEgg) layWebEgg(g,e,web);
      }
      // Pursuit and returning home are exclusive. Applying both movements in
      // one tick pinned adults to the inner edge of their web.
      const huntRadius=web.radius+Math.min(detection,240);
      pursuitLeash={x:web.x,y:web.y,r:huntRadius};
      if(Math.hypot(e.x-web.x,e.y-web.y)>huntRadius||target&&Math.hypot(target.x-web.x,target.y-web.y)>huntRadius)target=null;
      if(!target&&Math.hypot(e.x-web.x,e.y-web.y)>web.radius*.82){navigateEnemy(g,e,web,dt);return true;}
    }
  }
  if(e.forestGiant&&giantBiteTick(g,e,dt,target?targets:[],lineClear,bossContact))return true;
  if(!target)return true;
  e.state='hunt';
  const d=Math.hypot(target.x-e.x,target.y-e.y)||1;e.faceX=(target.x-e.x)/d;e.faceY=(target.y-e.y)/d;
  if(forestProfile&&d>forestProfile.range+18&&d<forestProfile.leapStart&&e.cooldown<=0&&e.forestBossLeapCooldown<=0&&lineClear(g,e,target)&&requestEnemyGroupTurn(g,e,target)){giantBiteStart(e,target,'leap');return true;}
  if(d>48){
    dt=approachDelta(g,e,dt);
    if(!dt){e.moving=wasMoving;return true;}
  }
  if(g.house&&!lineClear(g,e,target)){navigateEnemy(g,e,target,dt);return true;}
  if(d>(e.forestGiant?55:28)){
    let mx=e.faceX,my=e.faceY;
    if(spider&&d>110&&g.players.includes(target)&&!creatures[e.kind]?.edited){
      const goal=spiderInterceptGoal(e,target,d,pursuitLeash);
      if(goal!==target&&!g.blocked(goal.x,goal.y,actorRadius(e))&&(!g.house||lineClear(g,e,goal))){
        const n=Math.hypot(goal.x-e.x,goal.y-e.y)||1;mx=(goal.x-e.x)/n;my=(goal.y-e.y)/n;e.faceX=mx;e.faceY=my;
      }
    }
    const speed=forestProfile?(d>forestProfile.range+35?forestProfile.run:forestProfile.walk):e.speed;
    if(forestProfile){e.walking=speed===forestProfile.walk;e.locomotionSpeed=speed;}
    const moved=g.moveActor(e,mx*speed*dt,my*speed*dt,insect&&e.kind!=='beetle');
    if(moved<speed*dt*.2){if(spider){const old=e.speed;e.speed=speed;navigateEnemy(g,e,target,dt);e.speed=old;}else g.moveActor(e,-e.faceY*speed*dt,e.faceX*speed*dt);}
  }
  if(d<(forestProfile?.range??(e.forestGiant?68:42))&&e.cooldown<=0&&lineClear(g,e,target)&&requestEnemyGroupTurn(g,e,target)){
    if(e.forestGiant){giantBiteStart(e,target);return true;}
    if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,42,'Creature attack',e);
    if(g.players.includes(target))g.hurt(target,e.damage,e);else {target.hp-=e.damage;target.flash=.2;}
    e.cooldown=e.forestGiant?1.5:spider?.9:1.2;e.attack=.25;
  }
  return true;
}
export function drawHousePool(c,g,p){
 drawWaterSurface(c,g,p.x,p.y,p.w,p.h);
 c.strokeStyle='#bcece488';c.lineWidth=2;c.strokeRect(p.x+5,p.y+5,p.w-10,p.h-10);
 c.strokeStyle='#c1ccbc';c.lineWidth=8;c.strokeRect(p.x-4,p.y-4,p.w+8,p.h+8);
 c.strokeStyle='#416c75';c.lineWidth=2;c.strokeRect(p.x+3,p.y+3,p.w-6,p.h-6);
}

export function drawExpansion(c,g,visible=()=>true,{floorOnly=false,structuresOnly=false,lightPaint=null}={}){
 if(!structuresOnly){
  for(const w of g.webs||[])if(visible(w,w.radius+12))drawGroundWeb(c,w,g.time,g);
  if(!g.house)return;
  if(g.generatedEnvironment==='house'){
    drawHouseFloor(c,g.house);
    if(g.liveEditView?.shadows!==false)paintHouseAO(c,g.house,{visible});
    drawRoofFragments(c,g,false,visible);

  }else if(g.house.temple)drawHouseInteriorWalls(c,g.house,g.players,visible,{always:true});
  for(const p of g.house.pools||[])drawHousePool(c,g,p);
 }
 if(!g.house||floorOnly)return;
 const paint=(shape,draw,key)=>{const run=ctx=>drawBreakable(ctx,g,shape,draw,key);if(lightPaint)lightPaint(c,key.startsWith('furniture:')?{...shape,surfaceArtKey:key}:shape,run);else run(c);};
  const walls=g.house.temple?[]:g.house.walls;
  const subjects=[...walls,...(g.house.furniture||[])].sort((a,b)=>(a.kind==='rug'?-Infinity:a.y+a.h)-(b.kind==='rug'?-Infinity:b.y+b.h));
  for(const f of subjects){
    if(walls.includes(f)){
      if(!visible({x:f.x+f.w/2,y:f.y+f.h/2},Math.max(f.w,f.h)+64))continue;
      if(g.generatedEnvironment==='house')drawHouseInteriorWalls(c,g.house,g.players,visible,{wall:f});
      if(f.kind==='fence'){if(!isVerticalHouseFence(f))drawHouseWall(c,f);drawStructureDebris(c,g,f,{brokenCells:true});}
      else paint(f,f.kind==='window'?drawWindow:drawHouseWall,f.kind==='window'?'window':'wall');
      continue;
    }
    if(!visible({x:f.x+f.w/2,y:f.y+f.h/2},Math.max(f.w,f.h)+64))continue;
    if(f.kind==='wall_clock'){drawFurniture(c,f,g);continue;}
    const variant=[f.rugPattern,f.opened,f.artTurn,f.facing,f.chairFacing,f.faceX,f.faceY,visibleSurfaceItems(g,f)];
    paint(f,(pen,shape)=>drawFurniture(pen,shape,g),'furniture:'+JSON.stringify(variant));
    drawHouseLampLight(c,g,f);
  }
  const ball=backyardBall(g.house);if(ball)drawLobbyPlayBall(c,ball);
  drawHouseAppliances(c,g);
  const nearby=(g.players||[]).filter(p=>p.hp>0&&!p.room&&!p.vehicleId&&!p.ui).map(p=>surfaceAction(g,p)).filter(Boolean).sort((a,b)=>a.d-b.d)[0];
  if(nearby){const {f,prop}=nearby,label='Interact · '+({kettle:'Cook broth',recipe_book:'Read recipe',candle:prop.lit?'Extinguish candle':'Light candle'}[prop.kind]||'Inspect '+prop.kind.replaceAll('_',' '));
    c.save();c.font='8px sans-serif';c.textAlign='center';const width=c.measureText(label).width+12;c.fillStyle='#142c27ed';c.fillRect(f.x+f.w/2-width/2,f.y-28,width,14);c.fillStyle='#f0dfb7';c.fillText(label,f.x+f.w/2,f.y-18);c.restore();}
  for(const d of g.house.doors){
    if(!visible({x:d.x+d.w/2,y:d.y+d.h/2},Math.max(d.w,d.h)+64))continue;
    drawHouseDoor(c,d,{progress:houseDoorProgress(d,g.time||0)});
    drawStructureDebris(c,g,d,{brokenCells:true});
    if(g.players.some(p=>!p.room&&Math.hypot(p.x-d.x-d.w/2,p.y-d.y)<65)){c.fillStyle='#fff3c5';c.font='9px sans-serif';c.textAlign='center';c.fillText(d.open?'Interact: close':'Interact: open',d.x+d.w/2,d.y-(d.kind==='gate'?25:40));}}

}
