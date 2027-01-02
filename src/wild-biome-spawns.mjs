import {wakeIslandFauna,islandFaunaActor} from './island-fauna.mjs';
import {MUD_GOLEM_PLANS} from './golem-habitats.mjs';
import {tickForestJimothy} from './forest-jimothy.mjs';
import {boardDisplacementProtected} from './board-displacement-tutorial.mjs';
import {tickHabitatEcology,tickHabitatThreatRetreat,habitatDefenceTargets,restoreHabitatEcology,snapshotHabitatEcology,interruptHabitatEcology} from './wild-habitat-ecology.mjs';
import {olthoiHibernationMarker} from './olthoi-save-migration.mjs';
import {forestMainAt,forestMainMargin,forestMainTrailAt} from './hogwarts-forest-layout.mjs';
import {forestEncounterKey,forestEncounterTime,forestNocturnalEnemy,wakeForbiddenForest,forestGuardCanTarget} from './hogwarts-forest-events.mjs';
import {OLTHOI_COLONIES,OLTHOI_FIELDS,olthoiIslandAt,isOlthoiKind} from './olthoi-island-layout.mjs';
import {wakeTikiBeach,tikiBeachTargets} from './tiki-crab-encounter.mjs';
import {trainCombatSheltered,trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {WILD_PLANT_ROLES, WILD_PLANT_LAYOUT, isWildPlant, initializeWildPlant, woodlandPlantPack, woodlandPlantEdge, woodlandPlantViewClear, upgradeLegacyWildPlants} from './wild-plant-colonies.mjs';
import {tickHousePlantTendrils,plantSenseRange} from './house-plant-tendrils.mjs';
import {mawHomeOccupant} from './maw-openings.mjs';
import {wildNight,nightWildAggro,nightWildDamage} from './night-wildlife.mjs';
import {DEN_GATE} from './spider-den.mjs';
import {WEB_CLEAR_SECONDS} from './spider-web-art.mjs';
import {forestColonyMember,forestColonyRealm,syncForestColonyLinks} from './spider-colony-webs.mjs';
import {tickWildRoam,stopWildRoam} from './wild-roaming.mjs';
import {wakeReedSharks,reedSharkTargets} from './reed-shark-encounters.mjs';
import {retireReedSharks} from './reed-shark-data.mjs';
import {reedShark} from './reed-shark-data.mjs';
import {creatures} from './definitions.mjs';
import {sustainedFlight} from './enemy-flight-combat.mjs';
import {wildPursuitPace} from './wild-pursuit-variation.mjs';
import {actorRadius,clearShot,navigateEnemy} from './navigation.mjs';
import {monsterFaction,rival} from './monster-factions.mjs';
import {streamRegion} from './railway-stream.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {WILD_LANDS_EXIT,WILD_LANDS_GATES,WILD_LANDS_STOPS,wildHash,wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';
import {coastalSiteSurface} from './wild-coastal-sites.mjs';
import {brinebellClearing} from './brinebell-layout.mjs';
import {WILD_HOMESTEAD,WILDS_OVERLOOK,inOverlookGround} from './overlook-maze-layout.mjs';
import {PIRATE_SHIP_BERTH} from './pirate-ship.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';
import {wildDesertQuicksandAt} from './wild-desert-quicksand.mjs';
import {initializeImp} from './imps.mjs';
import {initializeZombie} from './zombies.mjs';
import {zombieRole,equipBellkeeper} from './zombie-roles.mjs';
import {tideglassIntersects,tideglassSafePoint} from './tideglass-layout.mjs';
import {coastalCrabArmor} from './crab-shell-defense.mjs';
import {stopCrabPincer} from './crab-pincer.mjs';
import {wildHomesteadAt,wildHomesteadBackyardAt} from './wild-homestead-layout.mjs';
import {inBayouGoblinHut} from './bayou-goblin-hut-layout.mjs';
import {reedwatchSafePoint,reedwatchArenaAt,reedwatchSpawnAlternates} from './reedwatch-layout.mjs';
import {MERLOCK_CAMP_AGGRO,MERLOCK_CAMP_WAKE,merlockCampGround,merlockCampOf,strollMerlockCamp,tickMerlockNightRest} from './wild-merlock-camps.mjs';
import {effectiveMerlockCamps} from './live-edit-spawns.mjs';
import {interruptShoreGoblin} from './shore-goblin-state.mjs';
import {mossbellSafePoint} from './wild-slime-hollow-site.mjs';
import {moonveilSafePoint} from './wild-runic-sanctuary-site.mjs';
import {hogwartsEstateAt,wildLandsTop,northeasternContinentAt} from './wild-north-geography.mjs';
import {initializeAnaconda} from './anaconda-body.mjs';
import {GREYHAVEN_FOX_PLANS,initializeVixenPresto} from './forest-fox-habitat.mjs';
import {FROSTMERE_FROZEN_LAKE,frostmereFrozenLakeDepthAt} from './frostmere-lake-layout.mjs';
import {tickLavenderHives} from './lavender-hives.mjs';
import {nativeWildTile,nativeWildIceCoverAt,nativeWildProps} from './wild-native-biomes.mjs';
import {WILD_CEMETERY_SITE} from './wild-cemetery-site.mjs';
import {awakenSkull} from './flame-skull.mjs';
import {FIELD_SHARK_WHEAT_HABITATS,wildTallCropFieldAt} from './wild-wheat-fields.mjs';
import {FIELD_SHARK_KIND,wakeFieldSharks,fieldSharkTargets,tickFieldShark} from './field-shark-ecology.mjs';
import {HOLLOWDEEP_POPULATIONS,hollowdeepHabitatAt,legacyCavernSpawn} from './hollowdeep-populations.mjs';

const biomeGroups={
 forest:[['wolf','wolf'],['boar'],['vine','snake'],['spider'],['forest_fox','forest_fox']],
 jungle:[['tiger'],['monkey','snake'],['carnivorous_flower'],['spider'],['tarantula']],
 // The north desert supports ordinary scorpions, mostly solitary with occasional pairs.
 desert:[['scorpion'],['scorpion'],['scorpion','scorpion'],['snake']],
 ice:[['frost_skeleton_mage','skeleton_unarmed'],['water_elemental'],['white_lion'],['wolf','wolf']],
 graveyard:[['skeleton','skeleton_unarmed'],['zombie','zombie'],['ghost'],['skeleton_wizard','skeleton_unarmed']],
 house:[['beetle'],['vine'],['imp'],['spider']],
 beach:[['crab','crab'],['shore_goblin','shore_goblin'],['skeleton_deckhand'],['water_elemental']],
 swamp:[['crocodile'],['spore','snake'],['zombie','water_elemental'],['tarantula']],
 tideglass:[['water_elemental'],['shore_goblin','shore_goblin'],['arcane_eye'],['crab','crab']],
 caverns:[['bat','bat'],['arcane_eye'],['evil_hand'],['crystal_golem','eye_tentacle']],
 shadow:[['watcher'],['evil_hand','enchanted_book'],['ghost','ghost'],['forest_golem']],
};
const slimeHabitats={forest:'forest',jungle:'forest',ice:'ice',graveyard:'graveyard',beach:'beach',swamp:'graveyard',tideglass:'beach',caverns:'temple'};
export const WILD_BIOME_GROUPS=Object.freeze(Object.fromEntries(Object.entries(biomeGroups).map(([biome,groups])=>[
 biome,[...groups.map(group=>group[0]==='spider'?['spider','baby_spider','baby_spider','baby_spider','spider_egg']:group.map(kind=>kind==='vine'?'carnivorous_flower':kind)),...(slimeHabitats[biome]?[['slime']]:[]),...(biome==='swamp'?[['anaconda']]:[]),...(biome==='forest'?[['skunk']]:[]),...(biome==='beach'?[['bullywug']]:[])],
])));

const CELL=512,WAKE_NEAR=490,WAKE_FAR=940,SLEEP_DISTANCE=1660;
// Streaming makes a habitat available well before a resident notices an explorer.
const NOTICE_RADIUS=128, PURSUIT_RADIUS=208, CHASE_RADIUS=365;
const MAX_LIVE=24,MAX_LOCAL=12,REGROW_TIME=480;
const ORDINARY_POPULATION=Object.freeze({multiplier:1,maxLive:MAX_LIVE,maxLocal:MAX_LOCAL,cavernLocal:7});
const VOID_POPULATION=Object.freeze({multiplier:4,maxLive:MAX_LIVE*4,maxLocal:MAX_LOCAL*4,cavernLocal:7*4});
// The active reality belongs to this simulation layer, not to an individual
// camera. Never multiply the ordinary world or authored one-off encounters.
export const wildBiomePopulationLimits=t=>t?.design?.wildLands&&t.activeTwilightReality===true?VOID_POPULATION:ORDINARY_POPULATION;
const extraVoidKey=(key,index)=>key+':void-'+index;
// More giant blooms, without changing the original seeded pack selection or
// other species' live/local limits. The Void scales the plant budget as well.
export const wildPlantPopulationLimits=limits=>({bodies:10*limits.multiplier,solo:2*limits.multiplier,spacing:520/Math.sqrt(limits.multiplier),soloSpacing:350/Math.sqrt(limits.multiplier)});
export const SKUNK_FOREST_CHANCE=.095, MAX_WILD_SKUNKS=2;
export function rareForestSkunkCell(d,cx,cy){
 const seed=Number(d.seed)||Number(d.forestSeed)||0;
 return !d.activeRoom&&wildLandsGround(d,cx*CELL+CELL/2,cy*CELL+CELL/2)==='forest'&&
  wildHash(cx*79+431*241+seed,cy*137-seed+431*197)<SKUNK_FOREST_CHANCE;
}
const BOARD_ENCOUNTER='homestead-board-encounter';
const SWAMP_ANACONDA='swamp-anaconda';
export const CEMETERY_SKULL_KEY='forgotten-cemetery-flame-skull';
const ANACONDA_INTERVAL=20*60;
const roomKey=d=>d.activeRoom||'surface';
const enabled=d=>d?.wildLands&&(!d.activeRoom||d.activeRoom==='caverns'||d.activeRoom==='shadow');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const surfaceExplorer=p=>p.hp>0&&!p.redwoodTier&&!p.brinebellBoat&&!p.room&&!p.trainRide&&!p.pirateRide&&
 !p.disconnected&&!p.lobbyDisconnected&&!p.unavailable&&!p.spectator;
const activeExplorer=p=>surfaceExplorer(p)&&!p.broomMount&&!p.wingHover;
const onFoot=p=>activeExplorer(p)&&!p.swimming;
const shoreTarget=p=>activeExplorer(p)&&!p.vehicleId&&!(p.diveDepth>.12);
// Only combat detection widens; spawn/encounter anchors retain onFoot.
const combatFlight=p=>surfaceExplorer(p)&&sustainedFlight(p)&&!p.vehicleId&&!p.swimming;
const collisionNeighbors=[[42,0],[-42,0],[0,42],[0,-42]];
const runtimes=new WeakMap();

// Shore residents use the authored lake polygon, not arbitrary snow
// coordinates. Outward samples leave room for trees, rail and footpaths;
// the normal fixed-placement checks settle each persistent home.
export const FROSTMERE_ELEMENTAL_PLANS=Object.freeze(
 Array.from({length:4},(_,sector)=>{
  const polygon=FROSTMERE_FROZEN_LAKE.outline,key='frostmere-bank-elemental:'+sector,positions=[];
  for(const offset of [0,1,-1,2,-2,3,-3]){
   const i=(sector*Math.floor(polygon.length/4)+4+offset+polygon.length)%polygon.length,[x,y]=polygon[i];
   const dx=x-FROSTMERE_FROZEN_LAKE.x,dy=y-FROSTMERE_FROZEN_LAKE.y,len=Math.hypot(dx,dy);
   for(const outward of [48,76,100]){
    const point={x:Math.round(x+dx/len*outward),y:Math.round(y+dy/len*outward)};
    const depth=frostmereFrozenLakeDepthAt(point.x,point.y);
    if(depth<=-24&&depth>=-128)positions.push(point);
   }
  }
  return {key,biome:'ice',members:[{kind:'water_elemental',key,positions,newArrival:true,iceBankOnly:true}]};
 }));
function frozenBank(t,x,y){
 const tile=nativeWildTile(t,x,y);
 if(tile!=='snow')return false;
 const depth=frostmereFrozenLakeDepthAt(x,y);
 if(depth<0&&depth>=-128)return true;
 // Smaller procedural frozen ponds use the native solid-cover query, not
 // the land mask. Probe neighbors only when a spawn candidate is due.
 return [32,64,96].some(radius=>[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].some(([dx,dy])=>
  nativeWildIceCoverAt(t,x+dx*radius,y+dy*radius)));
}

// The forest sentries share ordinary defeat, hibernation and population limits.
// Keep the doorway and return lane free of spawn points.
const sentries={
 key:'silkfall-sentries',biome:'forest',
 members:[[-113,55],[132,46],[91,159]].map(([dx,dy],i)=>({
  kind:'spider',key:'silkfall-sentry-'+i,newArrival:true,
  positions:[0,28,-28].map(offset=>({x:DEN_GATE.x+dx,y:DEN_GATE.y+dy+offset})),
 })),
};

export function wildBiomeSafe(t,x,y,spawnKey){
 const d=t.design,point={x,y};
 if(!d.activeRoom&&forestMainAt(x,y,65))return !forestEncounterKey(spawnKey)||forestMainMargin(x,y)<15||x<4600||forestMainTrailAt(x,y,28);
 if(!d.activeRoom&&olthoiIslandAt(x,y,12))return !String(spawnKey||'').startsWith('olthoi:');
 if(d.activeRoom)return (d.activeRoom==='caverns'&&Math.hypot(x-8000,y-4800)<300)||distance(point,WILD_LANDS_EXIT)<285||
  WILD_LANDS_SITES.some(s=>s.room===d.activeRoom&&distance(s,point)<145);
 return (spawnKey!==BOARD_ENCOUNTER&&wildHomesteadBackyardAt(d,x,y))||
  (d.wildStops||WILD_LANDS_STOPS).some(s=>Math.abs(x-s.x)<625&&Math.abs(y-(s.y-100))<420)||
  WILD_LANDS_GATES.some(s=>distance(s,point)<285&&
   !(s===DEN_GATE&&sentries.members.some(m=>m.key===spawnKey)))||
  WILD_LANDS_SITES.some(s=>!s.room&&distance(s,point)<(s.id==='hearth'?450:170))||
  brinebellClearing(x,y)||reedwatchSafePoint(x,y)||hogwartsEstateAt(x,y,300)||mossbellSafePoint(x,y)||moonveilSafePoint(x,y)||Boolean(coastalSiteSurface(x,y))||inOverlookGround(WILDS_OVERLOOK,x,y,100)||inBayouGoblinHut(x,y,235)||distance(PIRATE_SHIP_BERTH,point)<520||
  wildLandsGround(d,x,y)==='mountain'||tideglassIntersects(x-1,y-1,x+1,y+1)&&tideglassSafePoint(x,y);
}

export const wildSnakeVariantFor=(biome,roll)=>biome==='desert'?'rattlesnake':biome==='forest'&&roll<.62?'kingsnake':'green';
// Each forest cell also contributes a possible solitary maw. Prefer a
// walkable trail nearby, not a root on the trail itself.
export function forestMawPlan(d,cx,cy,key,slot=0){
 if(d.activeRoom||wildLandsGround(d,cx*CELL+CELL/2,cy*CELL+CELL/2)!=='forest')return null;
 const seed=(Number(d.seed)||Number(d.forestSeed)||0)+slot*7919+38321;
 const roll=i=>wildHash(cx*79+i*241+seed,cy*137-seed+i*197);
 const nearPath=point=>[0,1,2,3,4,5,6,7].some(i=>wildLandsPathAt(point.x+Math.round(Math.cos(i*Math.PI/4)*132),point.y+Math.round(Math.sin(i*Math.PI/4)*132)));
 const dens=Array.from({length:slot?28:18},(_,i)=>({x:Math.floor(cx*CELL+48+roll(i+231)*416),y:Math.floor(cy*CELL+48+roll(i+344)*416)}));
 const sorted=dens.map(point=>({point,rank:Number(nearPath(point))})).sort((a,b)=>b.rank-a.rank).map(a=>a.point);
 return {key,biome:'forest',pack:[{kind:'carnivorous_flower',key:key+':0',wildPlantRole:'giant',offset:{x:0,y:0}}],dens:sorted,members:[],plantColony:true,soloMaw:true};
}
export function forestGolemPlan(d,cx,cy,key){
 if(d.activeRoom||wildLandsGround(d,cx*CELL+CELL/2,cy*CELL+CELL/2)!=='forest')return null;
 const seed=Number(d.seed)||Number(d.forestSeed)||0,roll=i=>wildHash(cx*93+i*241+seed,cy*149-seed+i*197);
 if(roll(631)>.17)return null;
 const kind=roll(632)<.60?'golem':'forest_golem',positions=Array.from({length:12},(_,i)=>({x:Math.floor(cx*CELL+48+roll(i+640)*416),y:Math.floor(cy*CELL+48+roll(i+700)*416)}));
 return {key,biome:'forest',members:[{kind,key:key+':0',positions,newArrival:true}]};
}
function groupPlan(d,cx,cy,key,slot=0){
 // Slot zero keeps every original seed and save identity. Three additional
 // copies of the same native group per existing 512px cell use separate
 // deterministic home candidates; the candidate monster count is truly 4x.
 const seed=Number(d.seed)||Number(d.forestSeed)||0,placementSeed=seed+slot*7919;
 if(!d.activeRoom&&olthoiIslandAt(cx*CELL+CELL/2,cy*CELL+CELL/2,50))return null;
 const biome=wildLandsGround(d,cx*CELL+CELL/2,cy*CELL+CELL/2),group=biomeGroups[biome];
 if(!group)return null;
 const roll=i=>wildHash(cx*79+i*241+seed,cy*137-seed+i*197);
 const positionRoll=i=>wildHash(cx*79+i*241+placementSeed,cy*137-placementSeed+i*197);
 const kinds=group[Math.floor(roll(1)*group.length)];
 // Extra homes get more alternates to avoid crowding; actual collision
 // work remains limited by the existing per-tick probe budget.
 const positionsFor=(index,count=7)=>Array.from({length:count*(slot?2:1)},(_,i)=>{
   const offset=index*17+i+2;
   return {x:Math.floor(cx*CELL+48+positionRoll(offset)*416),y:Math.floor(cy*CELL+48+positionRoll(offset+113)*416)};
 });
 // Separate deterministic solitary skunk population, independent of combat group selection.
 const skunk=slot===0&&biome==='forest'&&rareForestSkunkCell(d,cx,cy)?
  {kind:'skunk',key:key+':skunk',positions:positionsFor(21),newArrival:true}:null;
 if(!d.activeRoom&&['forest','jungle'].includes(biome)&&['vine','carnivorous_flower'].includes(kinds[0])){
  const pack=woodlandPlantPack(key,positionRoll(217)*Math.PI*2,2+Number(roll(209)<.33));
  const members=kinds.slice(1).map((kind,index)=>({kind,key:key+':'+(index+1),positions:positionsFor(index+1),newArrival:true,...(kind==='snake'?{snakeVariant:wildSnakeVariantFor(biome,roll(249+index))}:{})}));
  return {key,biome,pack,plantColony:true,dens:positionsFor(0,14),members,skunk};
 }
 if(kinds[0]==='spider'){
  const brood=['spider','baby_spider','baby_spider','baby_spider','spider_egg'];
  if(roll(209)<.5)brood.push('spider_egg');
  const pack=brood.map((kind,i)=>{
   const angle=positionRoll(217)*Math.PI*2+(i-1)*Math.PI*2/5;
   return {kind,key:key+':nest:'+i,offset:{x:i?Math.round(74*Math.cos(angle)):0,y:i?Math.round(74*Math.sin(angle)):0}};
  });
  return {key,biome,pack,nest:true,dens:positionsFor(0),members:[],skunk};
 }
 const wolves=kinds[0]==='wolf'?Array.from({length:2+Math.floor(roll(209)*4)},(_,index)=>({
  kind:'wolf',key:`${key}:${index}`,
 })):null;
 if(wolves){
  const angle=positionRoll(217)*Math.PI*2;
  for(const [index,wolf] of wolves.entries()){
   const bearing=angle+index*Math.PI*2/wolves.length;
   wolf.offset={x:Math.round(67*Math.cos(bearing)),y:Math.round(67*Math.sin(bearing))};
   wolf.packSize=wolves.length;wolf.alpha=index===4;
  }
 }
 const members=wolves?[]:kinds.map((kind,index)=>{
  const occasional = biome === 'swamp' && kind === 'water_elemental';
  // A sleeping zombie keeps its role even if it wakes with a different actor ID.
  if(kind==='snake')return {kind,key:`${key}:${index}`,positions:positionsFor(index),newArrival:true,snakeVariant:wildSnakeVariantFor(biome,roll(248+index))};
  if(kind==='zombie'){
   const variant=zombieRole(Math.floor(roll(231+index)*3),roll(237+index),biome==='graveyard'&&index===0);
   return {kind,key:`${key}:${index}`,positions:positionsFor(index),newArrival:true,zombieVariant:variant,
    crawler:biome==='graveyard'&&index===1&&variant!=='gravebell'&&variant!=='runner'&&roll(258+index)<.32};
  }
  return {kind:kind==='vine'?'carnivorous_flower':kind,...(kind==='vine'?{wildPlantRole:'root'}:{}),key:`${key}:${index}`,positions:positionsFor(index),newArrival:!occasional||roll(181)<1/3,iceBankOnly:biome==='ice'&&kind==='water_elemental'};
 });
 const nightSpider=biome==='forest'&&kinds[0]!=='spider'&&roll(285)<.74?{kind:'spider',key:key+':night-spider',positions:positionsFor(15),newArrival:true,nocturnal:true}:null;
 const slime=slimeHabitats[biome]&&{kind:'slime',key:`${key}:slime`,positions:positionsFor(11),newArrival:roll(195)<.47,
  slimeBiome:slimeHabitats[biome],slimeVariant:Math.floor(roll(199)*3)};
 return {key,biome,members,slime,skunk,nightSpider,pack:wolves,dens:wolves?positionsFor(0):null};
}

export function blackSpiderSpawnCover(g,t,x,y){
 if(wildTallCropFieldAt(x,y,22,22,t.design.activeRoom||null))return true;
 const tall=p=>p.kind==='tall_grass'&&!p.depleted&&Math.hypot(p.x-x,(p.rootY??p.y)-y)<Math.max(18,(p.size||36)*.42);
 if((g.scenery||[]).some(tall))return true;
 for(let by=Math.floor((y-46)/256);by<=Math.floor((y+46)/256);by++)for(let bx=Math.floor((x-46)/256);bx<=Math.floor((x+46)/256);bx++)if(t.nativeCollision?.get(bx+':'+by)?.some(tall))return true;
 return false;
}
function fixedPlacement(g,t,plan,member,point,live,establishedHome=false){
 const {x,y}=point,d=t.design,r=member.wildPlantRole==='giant'?18:member.wildPlantRole==='sprout'?9:actorRadius(member.giant?{...member,forestGiant:true}:member);
 if(x<32||y<wildLandsTop(d)+32||x>d.width-32||y>d.height-32||wildLandsGround(d,x,y)!==plan.biome||
    wildLandsSurfaceAt(d,x,y)!=='grass'||wildBiomeSafe(t,x,y,member.key)||!d.activeRoom&&(wildLandsPathAt(x,y)||wildDesertQuicksandAt(x,y)))return false;
 if(!d.activeRoom&&[t.route,...(t.otherRoutes||[])].some(route=>route&&nearestTrainTrack(route,x,y).distance<105))return false;
 if(['spider','baby_spider','spider_egg'].includes(member.kind)&&blackSpiderSpawnCover(g,t,x,y))return false;
 if(live.some(e=>distance(e,point)<54))return false;
 if(!streamRegion(t,x,y,4))return null;
 if(d.activeRoom==='caverns'&&member.cavernChamber&&!hollowdeepHabitatAt(t,member,point,nativeWildTile))return false;
 if(member.iceBankOnly&&!establishedHome){
  // The four persistent homes replace incidental extra spawns on this lake.
  // Smaller frozen pools can still spawn their own residents.
  const signed=frostmereFrozenLakeDepthAt(x,y);
  if(!member.key.startsWith('frostmere-bank-elemental:')&&signed>=-144)return false;
  if(!frozenBank(t,x,y))return false;
 }
 if(g.blocked(x,y,r+6))return false;
 return collisionNeighbors.some(([dx,dy])=>!g.blocked(x+dx,y+dy,r));
}

function spawn(g,plan,member,point,record,healthScale=1){
 const {kind:requested,key}=member,{x,y}=point,kind=requested==='zombie'&&(record?.crawler||!record?.home&&member.crawler)?'crawling_zombie':requested==='shore_goblin'&&northeasternContinentAt(x,y)&&wildLandsGround(g.trainTest.design,x,y)==='beach'?'bullywug':requested,stats=creatures[kind]?.stats;
 if(!stats)return null;
 const enemy={
  id:g.nextId++,kind,skin:kind,group:kind==='slime'||kind==='skunk'?key:plan.key,x,y,homeX:x,homeY:y,
  wildSpawnKey:key,wildSpawnBiome:plan.biome,wildSpawnRoom:roomKey(g.trainTest.design),
  hp:Math.round(stats.hp*healthScale),maxHp:Math.round(stats.hp*healthScale),damage:stats.damage,speed:stats.speed,
  state:'hunt',faceX:0,faceY:1,step:0,attack:0,cooldown:1.05,flash:0,dx:0,dy:0,timer:1,tacticTime:1.6,
  orbit:1,temperament:'patient',
 };
 if(member.nocturnal)enemy.nocturnalForestSpider=true;
 if(member.role){
  enemy.name=kind==='bullywug'?'Bullywug':'Merlock';
  enemy.merlockCamp=plan.key;enemy.merlockPost=member.index;
  enemy.merlockCampCenter={x:plan.x,y:plan.y};
  if(member.layout)enemy.wildSpawnLayout=member.layout;
  enemy.shoreRole=member.role;enemy.shoreColor=member.role==='healer'?2:member.role==='spear'?1:0;
  enemy.animationAction='idle';
 }
 if(kind==='imp')initializeImp(enemy);
 if(kind==='snake'){enemy.snakeVariant=record?.snakeVariant||member.snakeVariant||'green';if(record?.snakeProvoked)enemy.snakeProvoked=true;if(enemy.snakeVariant!=='green')enemy.displayName=enemy.snakeVariant==='kingsnake'?'Kingsnake':'Brown rattlesnake';}
 if(kind==='zombie'||kind==='crawling_zombie'){
  enemy.zombieVariant=kind==='crawling_zombie'?'crawler':member.zombieVariant;
  initializeZombie(enemy,enemy.id,member.zombieVariant?1:g.random());
 }
 if(kind==='slime'){enemy.slimeBiome=member.slimeBiome;enemy.slimeVariant=member.slimeVariant;}
 g.configureCreature(enemy,false);
 if(kind==='crab'&&!enemy.rigOverride){
  const armor=coastalCrabArmor(key,plan.biome);
  // Keep stable home identity and normal crabs, not extra spawn slots.
  if(armor){enemy.crabArmor=armor;enemy.displayName=armor==='conch'?'Conchback crab':'Spiralback crab';}
 }
 if(enemy.faction!=='enemy'&&!(kind==='skunk'&&enemy.faction==='neutral')&&!member.bird)return null;
 if(kind==='skunk')Object.assign(enemy,{state:'idle',animationAction:'freeze',faction:'neutral',damage:0});
 if(member.wildPlantRole)initializeWildPlant(enemy,member.wildPlantRole);
 if(kind==='water_elemental'&&plan.biome==='ice')enemy.name='Ice Elemental';
 if(plan.nest){
  if(kind==='spider_egg'&&!record?.hatched)Object.assign(enemy,{hatchSprite:'spider',hp:24,maxHp:24,speed:0,damage:0,hatchIn:record?.hatchIn??20,eggPhase:enemy.id*.71,state:'idle'});
  else if(kind!=='spider')Object.assign(enemy,{kind:'baby_spider',sprite:'spider',hp:28,maxHp:28,speed:95,damage:5});
 }
 if(member.packSize){
  enemy.wildWolfPackSize=member.packSize;
  if(member.alpha){enemy.alpha=true;enemy.wildAlphaWolf=true;enemy.name='Alpha Wolf';}
 }
 if(healthScale!==1)enemy.hp=enemy.maxHp=Math.round(stats.hp*healthScale);
 if(member.vixenPresto)initializeVixenPresto(enemy);
 if(kind==='zombie')equipBellkeeper(enemy);
 if(Number.isFinite(record?.hp))enemy.hp=Math.min(enemy.hp,Math.max(1,record.hp));
 if(kind==='anaconda')initializeAnaconda(enemy,g);
 enemy.speed*=wildPursuitPace(enemy,creatures[enemy.kind]?.edited);
 restoreHabitatEcology(enemy,record);
 g.enemies.push(enemy);
 return enemy;
}

// The existing night-only event was never part of the streamed Wild Lands ecology.
// Give this boss one cemetery home, with ordinary persistent defeat cooldown.
export function wakeCemeterySkull(g,t,anchors,live,active){
 const d=t.design,site=WILD_CEMETERY_SITE,key=CEMETERY_SKULL_KEY,saved=t.wildBiomeSpawns??={},record=saved[key];
 if(!site||d.activeRoom||t.activeTwilightReality||!wildNight(g)||live.length>=MAX_LIVE||
    g.enemies.some(e=>e.kind==='flame_skull'&&e.hp>0)||active.has(key)||
    record?.defeatedAt!=null&&t.time-record.defeatedAt<REGROW_TIME||!anchors.some(p=>distance(p,site)<550))return false;
 const plan={key,biome:'graveyard'},member={key,kind:'flame_skull'};
 const positions=record?.home?[record.home]:[260,320,205].flatMap(r=>Array.from({length:12},(_,i)=>({x:Math.round(site.x+Math.cos(i*Math.PI/6)*r),y:Math.round(site.y+Math.sin(i*Math.PI/6)*r)})));
 for(const point of positions){
  if(!anchors.some(p=>distance(p,point)<WAKE_FAR)||g.players.some(p=>p.hp>0&&distance(p,point)<120)||
    live.filter(e=>distance(e,point)<WAKE_FAR).length>=MAX_LOCAL||!fixedPlacement(g,t,plan,member,point,live,Boolean(record?.home)))continue;
  const enemy=spawn(g,plan,member,point,record);
  if(!enemy)continue;
  awakenSkull(g,enemy);active.add(key);live.push(enemy);
  if(record?.defeatedAt!=null)delete saved[key];
  return true;
 }
 return false;
}

// One authored Oathless Captain patrol on the outskirts of Forgotten Burial Ground.
// Uses exactly the same streamed home/defeat lifecycle as other fixed residents.
export const OATHLESS_CAPTAIN_PATROL_KEY='forgotten-cemetery-oathless-captain';
function wakeOathlessCaptain(g,t,anchors,live,active){
 const d=t.design,site=WILD_CEMETERY_SITE,key=OATHLESS_CAPTAIN_PATROL_KEY;
 if(!site||d.activeRoom||t.activeTwilightReality||live.length>=MAX_LIVE||active.has(key)||
    g.enemies.some(e=>e.kind==='oathless_captain'&&e.hp>0&&e.faction==='enemy')||
    !anchors.some(p=>distance(p,site)<760))return;
 const saved=t.wildBiomeSpawns??={},record=saved[key];
 if(record?.defeatedAt!=null&&t.time-record.defeatedAt<REGROW_TIME)return;
 const plan={key,biome:'graveyard'},member={key,kind:'oathless_captain'};
 const positions=record?.home?[record.home]:[320,365].flatMap(radius=>[0,1,-1,2,-2,3,-3,4].map(i=>({x:Math.round(site.x+Math.cos(i*Math.PI/4)*radius),y:Math.round(site.y+Math.sin(i*Math.PI/4)*radius)})));
 for(const point of positions){
  if(!anchors.some(p=>distance(p,point)<WAKE_FAR)||g.players.some(p=>p.hp>0&&distance(p,point)<WAKE_NEAR)||
    live.filter(e=>distance(e,point)<WAKE_FAR).length>=MAX_LOCAL||!fixedPlacement(g,t,plan,member,point,live,Boolean(record?.home)))continue;
  const enemy=spawn(g,plan,member,point,record);if(!enemy)continue;
  // Native Captain AI initializes her sword/shield and attacks in place.
  active.add(key);live.push(enemy);if(record?.defeatedAt!=null)delete saved[key];return;
 }
}

function wakeSwampAnaconda(g,t,anchors,live,active){
 const d=t.design,saved=t.wildBiomeSpawns??={},record=saved[SWAMP_ANACONDA];
 if(d.activeRoom||t.activeTwilightReality||g.enemies.some(e=>e.kind==='anaconda'&&e.hp>0)||live.length>=MAX_LIVE)return;
 const last=Math.max(record?.spawnedAt??-Infinity,record?.defeatedAt??-Infinity);
 if(!record?.home&&t.time-last<ANACONDA_INTERVAL)return;
 const plan={key:SWAMP_ANACONDA,biome:'swamp'},member={kind:'anaconda',key:SWAMP_ANACONDA};
 const positions=record?.home?[record.home]:anchors
  .filter(p=>wildLandsGround(d,p.x,p.y)==='swamp')
  .flatMap(anchor=>[540,700].flatMap(radius=>Array.from({length:12},(_,index)=>{
   const angle=(index+wildHash(Math.round(anchor.x),Math.round(anchor.y)))*Math.PI/6;
   return {x:Math.round(anchor.x+Math.cos(angle)*radius),y:Math.round(anchor.y+Math.sin(angle)*radius)};
  })));
 for(const point of positions){
  if(!anchors.some(p=>distance(p,point)<WAKE_FAR)||g.players.some(p=>p.hp>0&&distance(p,point)<WAKE_NEAR)||
     live.filter(e=>distance(e,point)<WAKE_FAR).length>=MAX_LOCAL)continue;
  if(!fixedPlacement(g,t,plan,member,point,live))continue;
  const enemy=spawn(g,plan,member,point,record);
  if(!enemy)return;
  saved[SWAMP_ANACONDA]={spawnedAt:record?.home?(record.spawnedAt??t.time):t.time};
  active.add(SWAMP_ANACONDA);
  live.push(enemy);
  return;
 }
}

function wakeMerlockCamps(g,t,anchors,live,active,limits){
 const d=t.design;
 for(const camp of effectiveMerlockCamps(g)){
  if(!anchors.some(p=>distance(p,camp)<MERLOCK_CAMP_WAKE))continue;
  const nearby=live.filter(e=>distance(e,camp)<WAKE_FAR).length;
  const pending=camp.members.filter(member=>{
   const record=t.wildBiomeSpawns?.[member.key];
   return !active.has(member.key)&&(record?.defeatedAt==null||t.time-record.defeatedAt>=REGROW_TIME);
  });
  if(!pending.length||pending.length+nearby>limits.maxLocal||pending.length+live.length>limits.maxLive)continue;
  if(!merlockCampGround(d,camp)||!streamRegion(t,camp.x,camp.y,8))continue;
  if([t.route,...(t.otherRoutes||[])].some(route=>route&&nearestTrainTrack(route,camp.x,camp.y).distance<200))continue;
  const points=pending.map(member=>{
   const record=t.wildBiomeSpawns?.[member.key];
   return {member,record,point:record?.home&&record.layout===member.layout?record.home:member};
  });
  if(points.some(({point})=>{
   return wildBiomeSafe(t,point.x,point.y)||g.blocked(point.x,point.y,13)||
    anchors.some(p=>distance(p,point)<32)||live.some(e=>distance(e,point)<25);
  }))continue;
  for(const {member,record,point} of points){
   const enemy=spawn(g,camp,member,point,record);
   if(!enemy)continue;
   if(record?.defeatedAt!=null)delete t.wildBiomeSpawns[member.key];
   active.add(member.key);live.push(enemy);
  }
 }
}

export function spawnBoardCardActor(g,kind,point,group,index,zombieVariant){
 const enemy=spawn(g,{key:group,biome:wildLandsGround(g.trainTest.design,point.x,point.y)},{kind,key:group+'-'+index,zombieVariant},point);
 if(!enemy)return null;
 delete enemy.wildSpawnKey;
 if(['shore_goblin','bullywug'].includes(kind)){enemy.shoreRole=['melee','spear','healer'][index%3];enemy.shoreColor=index%3;}
 enemy.group=group;enemy.fromWildboundBoard=true;
 return enemy;
}

export function spawnHomesteadBoardEncounter(g,rollerId){
 const t=g.trainTest,d=t.design,board=t.homesteadBoard;
 if(!board||board.encounter||g.enemies.some(e=>e.wildSpawnKey===BOARD_ENCOUNTER&&e.hp>0))return null;
 const anchor=g.players.find(p=>p.id!==rollerId&&onFoot(p)&&distance(p,WILD_HOMESTEAD)<500);
 if(!anchor)return null;
 const kind=g.random()<.6?'wolf':'beetle',start=g.random()*Math.PI*2;
 for(const radius of [500,600,700,800])for(let i=0;i<12;i++){
  const angle=start+i*Math.PI/6,x=Math.round(WILD_HOMESTEAD.x+Math.cos(angle)*radius),y=Math.round(WILD_HOMESTEAD.y+Math.sin(angle)*radius);
  if(distance(anchor,{x,y})>760||wildHomesteadAt(d,x,y,115)||g.players.some(p=>p.hp>0&&distance(p,{x,y})<210))continue;
  const plan={key:BOARD_ENCOUNTER,biome:wildLandsGround(d,x,y)},member={kind,key:BOARD_ENCOUNTER};
  if(!fixedPlacement(g,t,plan,member,{x,y},g.enemies.filter(e=>e.hp>0)))continue;
  const enemy=spawn(g,plan,member,{x,y});
  if(enemy){if(t.wildBiomeSpawns)delete t.wildBiomeSpawns[BOARD_ENCOUNTER];board.encounter={x,y,kind,biome:plan.biome};return enemy;}
 }
 return null;
}

export function retireLegacyBackyardSpawns(g){
 const t=g.trainTest;
 if(!t?.design.wildLands)return;
 const surface={...t.design,activeRoom:null};
 const obsolete=(key,x,y)=>typeof key==='string'&&key.startsWith('surface:')&&wildHomesteadBackyardAt(surface,x,y);
 // The recorded birth anchor distinguishes these old population actors from
 // a board encounter, a hand-placed actor, and a wilderness enemy in motion.
 const layers=[t.design.activeRoom?null:g,t.expeditionRoomActors?.surface,
  t.wildBiomeRoomActors?.surface,t.alleyActors,t.hollowSurfaceActors];
 for(const layer of layers){
  if(!layer?.enemies?.some(retired))continue;
  layer.enemies=layer.enemies.filter(enemy=>!retired(enemy));
 }
 for(const [key,record] of Object.entries(t.wildBiomeSpawns||{})){
  if(record?.home&&obsolete(key,record.home.x,record.home.y))delete record.home;
 }
 function retired(enemy){
  return (enemy.faction==null||enemy.faction==='enemy')&&!enemy.allyOwner&&!enemy.ownerKey&&!enemy.controlledBy&&
   obsolete(enemy.wildSpawnKey,enemy.homeX??enemy.x,enemy.homeY??enemy.y);
 }
}

export function recordWildBiomeDefeat(g,enemy){
 const t=g.trainTest;
 if(!t||!enemy.wildSpawnKey)return;
 const saved=t.wildBiomeSpawns??={};
 const spawnedAt=enemy.wildSpawnKey===SWAMP_ANACONDA?saved[SWAMP_ANACONDA]?.spawnedAt:undefined;
 saved[enemy.wildSpawnKey]={defeatedAt:t.time,...(spawnedAt==null?{}:{spawnedAt})};
 if(enemy.wildSpawnKey===BOARD_ENCOUNTER&&t.homesteadBoard)delete t.homesteadBoard.encounter;
}

function hibernate(g,t,anchors){
 const live=[];
 let far=null;
 for(const e of g.enemies){
  if(!e.wildSpawnKey||e.hp<=0)continue;
  if(e.wildSpawnRoom!==roomKey(t.design)||!anchors.some(p=>distance(p,e)<SLEEP_DISTANCE)||e.nocturnalForestSpider&&!wildNight(g)&&!anchors.some(p=>distance(p,e)<420)||forestNocturnalEnemy(e)&&!forestEncounterTime(g,e.forestEncounterWhen)&&!anchors.some(p=>distance(p,e)<420)){
   (far??=new Set()).add(e);
   const progress=t.wildBiomeSpawns??={};
   const spawnedAt=e.wildSpawnKey===SWAMP_ANACONDA?progress[SWAMP_ANACONDA]?.spawnedAt:undefined;
   progress[e.wildSpawnKey]={home:{x:e.homeX,y:e.homeY},...(e.hp<e.maxHp?{hp:e.hp}:{}),...olthoiHibernationMarker(e.wildSpawnKey),
    ...(spawnedAt==null?{}:{spawnedAt}),
    ...(e.kind==='spider_egg'?{hatchIn:e.hatchIn}:e.kind==='baby_spider'?{hatched:true}:{}),
    ...(e.kind==='crawling_zombie'?{crawler:true}:{}),...(e.kind==='snake'?{snakeVariant:e.snakeVariant||'green',snakeProvoked:!!e.snakeProvoked}:{}),...(e.wildWolfPackSize?{wolfPackSize:e.wildWolfPackSize}:{}),...(e.wildSpawnLayout?{layout:e.wildSpawnLayout}:{}),...snapshotHabitatEcology(e)};
  }else live.push(e);
 }
 if(far)g.enemies=g.enemies.filter(e=>!far.has(e));
 return live;
}

function placePack(g,t,plan,live,active,anchors,probe,limits){
 const saved=t.wildBiomeSpawns||{},present=live.filter(e=>e.group===plan.key);
 const due=plan.pack.filter(w=>!active.has(w.key)&&!(saved[w.key]?.defeatedAt!=null&&t.time-saved[w.key].defeatedAt<REGROW_TIME));
 if(!due.length||live.length+due.length>limits.maxLive)return 0;
 const plantLimits=wildPlantPopulationLimits(limits);
 if(plan.plantColony&&live.filter(isWildPlant).length+due.length>(plan.biome==='forest'?plantLimits.bodies:8))return 0;
 if(plan.soloMaw&&live.filter(e=>isWildPlant(e)&&e.group?.includes(':solo-maw')).length>=plantLimits.solo)return 0;
 const savedMember=plan.pack.find(w=>saved[w.key]?.home&&(!plan.plantColony||saved[w.key].layout===WILD_PLANT_LAYOUT)||present.some(e=>e.wildSpawnKey===w.key));
 const home=savedMember&&(present.find(e=>e.wildSpawnKey===savedMember.key)||saved[savedMember.key].home);
 if(plan.plantColony&&!home&&!anchors.some(p=>wildLandsGround(t.design,p.x,p.y)===plan.biome))return 0;
 // Keep the den anchored across hibernation and reloads.
 let dens=plan.dens;
 if(home){
  const anchored={x:(home.homeX??home.x)-savedMember.offset.x,y:(home.homeY??home.y)-savedMember.offset.y};
  dens=plan.nest||plan.plantColony||present.length||saved[savedMember.key]?.wolfPackSize?[anchored]:[anchored,...plan.dens];
 }
 for(const den of dens){
  // Keep rooted blooms separated, but remove the former 1100px exclusion
  // that prevented Twilight's denser forest ecology from ever appearing.
  const plantSpacing=plan.soloMaw?plantLimits.soloSpacing:plan.biome==='forest'?plantLimits.spacing:1100;
  if(plan.plantColony&&!home&&live.some(e=>isWildPlant(e)&&e.group!==plan.key&&distance(e,den)<plantSpacing))continue;
  const points=due.map(member=>({x:den.x+member.offset.x,y:den.y+member.offset.y}));
  if(points.some(point=>!anchors.some(p=>distance(p,point)<WAKE_FAR)||g.players.some(p=>p.hp>0&&distance(p,point)<WAKE_NEAR)))continue;
  if(points.some(point=>live.filter(e=>distance(e,point)<WAKE_FAR).length+points.length>limits.maxLocal))continue;
  if(plan.plantColony&&!home){
   if(!probe()||!fixedPlacement(g,t,plan,plan.pack[0],den,live)||!woodlandPlantEdge(t,den)||!woodlandPlantViewClear(t,den,'giant'))continue;
   if(!due.every((member,index)=>member.wildPlantRole==='giant'||probe()&&fixedPlacement(g,t,plan,member,points[index],live)&&woodlandPlantViewClear(t,points[index],member.wildPlantRole)))continue;
  }else if(!due.every((member,index)=>probe()&&fixedPlacement(g,t,plan,member,points[index],live)))continue;
  if(!plan.nest&&!plan.plantColony)for(const e of present)e.wildWolfPackSize=plan.pack.length;
  let placed=0;
  for(const [index,member] of due.entries()){
   const record=saved[member.key],enemy=spawn(g,plan,member,points[index],record);
   if(plan.nest&&enemy){Object.assign(enemy,{nestX:den.x,nestY:den.y});restoreHabitatEcology(enemy,record);}
   if(!enemy)continue;
   if(record?.defeatedAt!=null)delete saved[member.key];
   active.add(member.key);live.push(enemy);placed++;
  }
  return placed;
 }
 return 0;
}

// The web belongs to the streamed brood. Reconstruct it from any survivor
// after a room change or reload. Sleeping broods unload immediately; defeated
// broods leave their silk in place for an inward dissolve.
export function syncWildWebs(g){
 const nests=new Map();
 for(const e of g.enemies){
  if(e.hp<=0||e.faction==='ally')continue;
  // The nocturnal roaming black spider has no brood, but it still owns a
  // small web-dressed territory around its original forest spawn.
  // Silkfall's permanent black sentries use this same actual web lifecycle;
  // unlike roaming forest spiders they do not become nocturnal.
  const sentry=e.kind==='spider'&&String(e.wildSpawnKey||'').startsWith('silkfall-sentry-')&&roomKey(g.trainTest?.design||{})==='surface';
  const roaming=(e.nocturnalForestSpider||sentry)&&e.kind==='spider'&&Number.isFinite(e.homeX)&&Number.isFinite(e.homeY);
  if(e.nestX!=null||roaming){const group=roaming?'roaming-web:'+(e.wildSpawnKey||e.id):e.group;
    if(!nests.has(group))nests.set(group,[]);nests.get(group).push(e);}

 }
 if(!nests.size&&!g.webs?.some(w=>w.wildNest))return;
 const room=roomKey(g.trainTest?.design||{}),now=g.trainTest?.time??g.time??0;
 const twilight=!!g.trainTest?.activeTwilightReality,realm=forestColonyRealm(twilight);
 const oldLinks=(g.webs||[]).filter(w=>w.wildColonyLink);
 const prior=new Map((g.webs||[]).filter(w=>w.wildNest&&!w.wildColonyLink).map(w=>[w.group,w]));
 const webs=(g.webs||[]).filter(w=>!w.wildNest);
 for(const [group,members] of nests){
  const e=members[0],old=prior.get(group),roaming=String(group).startsWith('roaming-web:');
  const radius=roaming?(String(e.wildSpawnKey||'').startsWith('silkfall-sentry-')?96:114):145;
  const colony=members.some(e=>forestColonyMember(e,room));
  const w=old?.room===room&&(!old.wildForestColony||old.colonyRealm===realm)?old:{x:roaming?e.homeX:e.nestX,y:roaming?e.homeY:e.nestY,radius,group,wildNest:true,room};
  if(colony){w.wildForestColony=true;w.colonyRealm=realm;w.colonyBaseRadius=radius;if(!Number.isFinite(w.radius))w.radius=radius;}
  w.members=[...new Set([...(w.members||[]),...members.map(e=>e.wildSpawnKey).filter(Boolean)])];
  delete w.clearStartedAt;delete w.clearProgress;webs.push(w);prior.delete(group);
 }
 for(const w of prior.values()){
  if(w.room!==room||w.wildForestColony&&w.colonyRealm!==realm)continue;
  // Missing actors can be asleep, not dead. Require actual defeat evidence.
  const defeated=w.members?.length&&w.members.every(key=>g.trainTest?.wildBiomeSpawns?.[key]?.defeatedAt!=null||g.enemies.some(e=>e.wildSpawnKey===key&&e.hp<=0));
  if(w.clearStartedAt==null&&!defeated)continue;
  w.clearStartedAt??=now;w.clearProgress=Math.max(0,(now-w.clearStartedAt)/WEB_CLEAR_SECONDS);
  if(w.clearProgress<1)webs.push(w);
 }
 const next=[...webs,...syncForestColonyLinks(g,webs,oldLinks,room,twilight,now,WEB_CLEAR_SECONDS)];
 // Stable colonies retain their array identity so AI spatial buckets remain
 // reusable between the existing quarter-second refreshes.
 if(!g.webs||g.webs.length!==next.length||next.some((w,i)=>g.webs[i]!==w))g.webs=next;
}

export function applyNortheastShoreSpecies(g,e){
 const d=g.trainTest?.design;if(!d?.wildLands||d.activeRoom||e.kind!=='shore_goblin'||e.ownerKey||e.allyOwner!=null||e.hunterPet||e.pet||e.controlledBy!=null||e.faction==='ally'||e.reedwatchFighter)return false;
 const x=e.homeX??e.x,y=e.homeY??e.y;if(!northeasternContinentAt(x,y)||wildLandsGround(d,x,y)!=='beach')return false;
 Object.assign(e,{kind:'bullywug',skin:'bullywug',sprite:'bullywug',name:'Bullywug',displayName:'Bullywug'});return true;
}
export function tickWildBiomeSpawns(g){
 const t=g.trainTest,d=t?.design;
 if(!enabled(d)||t.wildLandsOverview||d.activeRoom&&!t.expeditionRoomActors&&!t.wildBiomeRoomActors?.surface)return;
 if(!runtimes.has(t))runtimes.set(t,new Map());
 const scenes=runtimes.get(t),key=(t.activeTwilightReality?'twilight:':'')+roomKey(d);
 if(!scenes.has(key))scenes.set(key,{next:t.time+.45,plans:new Map(),invalid:new Map(),rotation:0});
 const runtime=scenes.get(key),limits=wildBiomePopulationLimits(t);
 if(t.time<runtime.next)return;
 runtime.next=t.time+.35;
 retireReedSharks(g);
 if(!d.activeRoom)for(const e of g.enemies)applyNortheastShoreSpecies(g,e);
 if(!d.activeRoom)upgradeLegacyWildPlants(g);
 const groundAnchors=g.players.filter(onFoot);
 // Flight should not erase the Twilight ecosystem. Keep ambient streaming
 // anchored to the explorer's real ground coordinates while airborne, but
 // retain onFoot for authored encounters and ordinary population activation. Never change
 // ordinary-world spawn behavior or wake monsters for passengers/spectators.
 const anchors=!d.activeRoom&&t.activeTwilightReality===true?g.players.filter(p=>onFoot(p)||
  surfaceExplorer(p)&&!p.swimming&&(p.broomMount||p.wingHover)):groundAnchors;
 if(!d.activeRoom)tickLavenderHives(g,t,groundAnchors,nativeWildProps,streamRegion);
 if(d.activeRoom==='caverns')g.enemies=g.enemies.filter(e=>!legacyCavernSpawn(e));
 const loaded=hibernate(g,t,g.players.filter(p=>p.hp>0&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator));
 wakeIslandFauna(g,t,groundAnchors,loaded);
 const live=loaded.filter(e=>!islandFaunaActor(e));
 if(!anchors.length||live.length>=limits.maxLive)return;
 const boardEncounter=!d.activeRoom&&t.homesteadBoard?.encounter;
 if(boardEncounter&&!live.some(e=>e.wildSpawnKey===BOARD_ENCOUNTER)&&groundAnchors.some(p=>distance(p,boardEncounter)<WAKE_FAR)){
  const {kind,biome}=boardEncounter,plan={key:BOARD_ENCOUNTER,biome},member={kind,key:BOARD_ENCOUNTER};
  const record=t.wildBiomeSpawns?.[BOARD_ENCOUNTER];
  if(fixedPlacement(g,t,plan,member,boardEncounter,live)){
   const foe=spawn(g,plan,member,boardEncounter,record);
   if(foe)live.push(foe);
  }
 }
 const active=new Set(live.map(e=>e.wildSpawnKey)),area=new Map(),room=roomKey(d);
 if(groundAnchors.length){
  wakeTikiBeach(g,t,groundAnchors,live,active,limits,fixedPlacement);
  wakeFieldSharks(g,t,groundAnchors,live,active,spawn,limits.maxLive,FIELD_SHARK_WHEAT_HABITATS,wildLandsSurfaceAt,streamRegion);
  wakeCemeterySkull(g,t,groundAnchors,live,active);
  wakeOathlessCaptain(g,t,groundAnchors,live,active);
  wakeSwampAnaconda(g,t,groundAnchors,live,active);
  wakeReedSharks(g,t,groundAnchors,live,active,spawn,limits.maxLive);
  if(!d.activeRoom){
   wakeMerlockCamps(g,t,groundAnchors,live,active,limits);
   wakeForbiddenForest(g,t,groundAnchors,live,active,limits,fixedPlacement,spawn);
   // Persist exact colony homes via the normal streamed enemy lifecycle.
   let spawned=0;
   for(const colony of OLTHOI_COLONIES)for(const member of colony.members){
    if(spawned>=3||active.has(member.key)||live.length>=limits.maxLive)continue;
    const record=t.wildBiomeSpawns?.[member.key];
    if(record?.defeatedAt!=null&&t.time-record.defeatedAt<REGROW_TIME)continue;
    for(const point of record?.home?[record.home]:member.positions){
     if(!groundAnchors.some(p=>distance(p,point)<WAKE_FAR)||groundAnchors.some(p=>distance(p,point)<52)||live.filter(e=>distance(e,point)<WAKE_FAR).length>=limits.maxLocal)continue;
     const plan={key:colony.key,biome:wildLandsGround(d,point.x,point.y)};
     if(!fixedPlacement(g,t,plan,member,point,live,!!record?.home))continue;
     const foe=spawn(g,plan,member,point,record);
     if(foe){if(record?.defeatedAt!=null)delete t.wildBiomeSpawns[member.key];active.add(member.key);live.push(foe);spawned++;}
     break;
    }
   }
  }
 }
 if(live.length>=limits.maxLive)return;
 for(const p of anchors){
  const cx=Math.floor(p.x/CELL),cy=Math.floor(p.y/CELL);
  for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++){
   const key=`${room}:${x}:${y}`,gap=Math.hypot((x+.5)*CELL-p.x,(y+.5)*CELL-p.y);
   if(gap<WAKE_FAR+CELL/2&&gap<(area.get(key)?.gap??Infinity))area.set(key,{x,y,key,gap});
  }
 }
 let placed=0,tries=0;
 const plans=!d.activeRoom&&groundAnchors.some(p=>distance(p,DEN_GATE)<WAKE_FAR)?[sentries]:[];
 if(!d.activeRoom&&!t.activeTwilightReality)plans.push(...FROSTMERE_ELEMENTAL_PLANS.filter(plan=>plan.members.some(member=>member.positions.some(at=>anchors.some(p=>distance(p,at)<WAKE_FAR)))));
 if(!d.activeRoom&&!t.activeTwilightReality)plans.push(...MUD_GOLEM_PLANS.filter(plan=>plan.members.some(member=>member.positions.some(at=>groundAnchors.some(p=>distance(p,at)<WAKE_FAR)))));
 if(!d.activeRoom)plans.push(...GREYHAVEN_FOX_PLANS.filter(plan=>plan.members.some(member=>groundAnchors.some(p=>distance(p,member.positions[0])<WAKE_FAR))));
 // Preserve the originally authored homes in every plane. Only the
 // Void's ambient resident plans receive three extra group slots. The
 // chamber residents use their original validated alternate floor points;
 // scripted camps, sentries and bosses are never duplicated.
 const procedural=[],soloMaws=[];
 if(d.activeRoom==='caverns'){
  const nearby=HOLLOWDEEP_POPULATIONS.filter(plan=>plan.members.some(member=>member.positions.some(at=>anchors.some(p=>distance(p,at)<WAKE_FAR))));
  procedural.push(...nearby);
  for(let slot=1;slot<limits.multiplier;slot++)for(const plan of nearby){
   const key=extraVoidKey(plan.key,slot);
   if(!runtime.plans.has(key))runtime.plans.set(key,{...plan,key,members:plan.members.map(member=>{
    const shift=(slot*5)%Math.max(1,member.positions.length);
    return {...member,key:extraVoidKey(member.key,slot),positions:[...member.positions.slice(shift),...member.positions.slice(0,shift)]};
   })});
   procedural.push(runtime.plans.get(key));
  }
 }else{
  const cells=[...area.values()].sort((a,b)=>a.gap-b.gap);
  for(let slot=0;slot<limits.multiplier;slot++)for(const cell of cells){
   const key=slot===0?cell.key:extraVoidKey(cell.key,slot);
   if(!runtime.plans.has(key))runtime.plans.set(key,groupPlan(d,cell.x,cell.y,key,slot));
   const plan=runtime.plans.get(key);
   if(plan)procedural.push(plan);
   if(slot===0&&plan?.biome==='forest'&&!d.activeRoom){
    const golemKey=key+':rare-golem';if(!runtime.plans.has(golemKey))runtime.plans.set(golemKey,forestGolemPlan(d,cell.x,cell.y,golemKey));const golem=runtime.plans.get(golemKey);if(golem)procedural.push(golem);
   }
   if(plan?.biome==='forest'&&!d.activeRoom){
    const mawKey=key+':solo-maw';
    if(!runtime.plans.has(mawKey))runtime.plans.set(mawKey,forestMawPlan(d,cell.x,cell.y,mawKey,slot));
    const maw=runtime.plans.get(mawKey);if(maw)soloMaws.push(maw);
   }
  }
 }
 // A crowded cell's failed probes must not permanently starve its
 // neighbours. Rotate the Void's procedural attempt order, retaining
 // fixed placement/streaming guards and the ordinary 18-probe budget.
 if(limits.multiplier>1&&procedural.length){
  const start=(runtime.rotation++)%procedural.length;
  plans.push(...procedural.slice(start),...procedural.slice(0,start));
 }else plans.push(...procedural);
 const placeMember=(plan,member)=>{
  const record=t.wildBiomeSpawns?.[member.key];
  if(active.has(member.key)||record?.defeatedAt!=null&&t.time-record.defeatedAt<REGROW_TIME)return false;
  if(!member.newArrival&&!record?.home)return false;
  const invalid=runtime.invalid.get(member.key)||new Set();
  runtime.invalid.set(member.key,invalid);
  const sourcePositions=record?.home?[record.home]:member.positions;
  const positions=d.activeRoom?sourcePositions:sourcePositions.flatMap(reedwatchSpawnAlternates);
  for(const [index,point] of positions.entries()){
   if(!record?.home&&invalid.has(index)||!anchors.some(p=>distance(p,point)<WAKE_FAR)||
      g.players.some(p=>p.hp>0&&distance(p,point)<(plan===sentries?84:WAKE_NEAR)))continue;
   if(live.filter(e=>distance(e,point)<WAKE_FAR).length>=(d.activeRoom==='caverns'?limits.cavernLocal:limits.maxLocal))continue;
   if(++tries>18)return true;
   const clear=fixedPlacement(g,t,plan,member,point,live,Boolean(record?.home));
   if(clear===null)continue;
   if(!clear){
    if(!record?.home&&!live.some(e=>distance(e,point)<54))invalid.add(index);
    continue;
   }
   const enemy=spawn(g,plan,member,point,record);
   if(enemy){
    if(record?.defeatedAt!=null)delete t.wildBiomeSpawns[member.key];
    active.add(member.key);live.push(enemy);
    return ++placed>=3||live.length>=limits.maxLive;
   }
  }
  return false;
 };
 // Rare solitary skunks still obey normal placement, wake budgets and population caps.
 if(!d.activeRoom&&!t.activeTwilightReality)for(const plan of plans){
  if(live.filter(e=>e.kind==='skunk').length>=MAX_WILD_SKUNKS)break;
  if(plan.skunk&&placeMember(plan,plan.skunk))return;
 }
 // Established roaming packs get their ordinary placement opportunity before
 // filling the clearing with static sprouts. Bounded separate probe budget.
 const explorerBiomes=new Set(anchors.map(p=>wildLandsGround(d,p.x,p.y)));
 if([...explorerBiomes].some(b=>b==='forest'||b==='jungle')&&plans.some(plan=>plan.plantColony)&&new Set(live.filter(e=>e.wildWolfPackSize&&anchors.some(p=>distance(p,e)<WAKE_FAR)).map(e=>e.group)).size<2){
  let wolfTries=0;
  for(const plan of plans){if(plan.pack?.[0]?.kind!=='wolf')continue;placed+=placePack(g,t,plan,live,active,anchors,()=>++wolfTries<=12,limits);if(placed>=3||live.length>=limits.maxLive)return;if(wolfTries>=12)break;}
 }
 // A colony is several bodies where a single vine once was. Reserve one
 // ordinary slime slot after the first few native residents have settled, so
 // the new sprouts cannot crowd the smaller wildlife out of the local ecology.
 if(live.length>=6&&live.length<limits.maxLive){
  const localSlimeBiomes=[...explorerBiomes].filter(b=>['forest','jungle','beach'].includes(b));
  for(const biome of localSlimeBiomes){
   if(live.some(e=>e.kind==='slime'&&e.wildSpawnBiome===biome&&anchors.some(p=>distance(p,e)<WAKE_FAR)))continue;
   for(const plan of plans){if(plan.biome!==biome||!plan.slime)continue;const before=placed;if(placeMember(plan,plan.slime))return;if(placed>before)break;}
  }
 }
 // A modest extra roaming spider from selected non-nest forest cells; existing local and global caps still own population.
 if(wildNight(g))for(const plan of plans){
  if(live.filter(e=>e.nocturnalForestSpider).length>=4)break;
  if(plan.nightSpider&&placeMember(plan,plan.nightSpider))return;
 }
 // Give existing full colonies their normal opportunity before a solitary
 // addition. Separate bounded probes prevent a blocked den starving others.
 if(explorerBiomes.has('forest')&&soloMaws.length){
  const plantLimits=wildPlantPopulationLimits(limits);
  let plantTries=0;
  if(!live.some(e=>e.wildPlantRole==='giant'&&e.wildSpawnBiome==='forest')){
   for(const plan of plans){if(!plan.plantColony||plan.biome!=='forest')continue;
    placed+=placePack(g,t,plan,live,active,anchors,()=>++plantTries<=12,limits);
    if(placed>=3||live.length>=limits.maxLive)return;if(plantTries>=12)break;}
  }
  const start=((runtime.mawRotation??0)%soloMaws.length);runtime.mawRotation=(runtime.mawRotation??0)+1;
  if(live.filter(e=>isWildPlant(e)&&e.group?.includes(':solo-maw')).length<plantLimits.solo){
   plantTries=0;
   for(let n=0;n<soloMaws.length;n++){
    const plan=soloMaws[(start+n)%soloMaws.length],count=placePack(g,t,plan,live,active,anchors,()=>++plantTries<=10,limits);
    placed+=count;if(count||plantTries>=10||live.length>=limits.maxLive)break;
   }
  }
 }
 for(const plan of plans){
  if(plan.pack){
   placed+=placePack(g,t,plan,live,active,anchors,()=>++tries<=18,limits);
   if(placed>=3||tries>=18||live.length>=limits.maxLive)return;
  }
  for(const member of plan.members)if(placeMember(plan,member))return;
 }
 for(const plan of plans)if(plan.slime&&placeMember(plan,plan.slime))return;
}

const combatGround=(g,p)=>p.hp>0&&!p.redwoodTier&&!p.brinebellBoat&&!p.room&&!p.pirateRide&&!trainCombatSheltered(g,p)&&!p.disconnected&&!p.lobbyDisconnected&&!p.unavailable&&!p.spectator&&!p.broomMount&&!p.wingHover&&!p.swimming;
export function wildBiomeTargets(g,enemy,targets){
 targets=targets.filter(p=>!trainOutsideCombatBlocked(g,enemy,p));
 if(isOlthoiKind(enemy.kind)&&enemy.wildSpawnKey){
  const isle=olthoiIslandAt(enemy.homeX,enemy.homeY,8),spec=OLTHOI_FIELDS[enemy.kind];
  const eligible=targets.filter(p=>combatGround(g,p)&&!p.vehicleId&&olthoiIslandAt(p.x,p.y,9)===isle&&Math.hypot(p.x-enemy.homeX,p.y-enemy.homeY)<365);
  const aware=eligible.filter(p=>distance(p,enemy)<spec.detection||enemy.wildAwareOf?.includes(p.id)&&distance(p,enemy)<spec.detection+76||
   g.enemies.some(e=>e!==enemy&&isOlthoiKind(e.kind)&&e.hp>0&&distance(e,enemy)<(e.kind==='olthoi_classic_scout'&&enemy.kind.startsWith('olthoi_classic_')?224:154)&&e.wildAwareOf?.includes(p.id)&&distance(p,enemy)<spec.detection+84));
  const retaliation=enemy.wildRetaliation,attacker=retaliation&&retaliation.until>g.time&&eligible.find(p=>p.id===retaliation.owner);
  const chosen=habitatDefenceTargets(g,enemy,eligible,attacker?[attacker]:aware,{unsafe:wildBiomeSafe});
  if(chosen.length)enemy.wildAwareOf=chosen.map(p=>p.id);else delete enemy.wildAwareOf;
  return chosen;
 }
 if(enemy.kind===FIELD_SHARK_KIND)return fieldSharkTargets(g,enemy,targets.filter(p=>combatGround(g,p)),FIELD_SHARK_WHEAT_HABITATS);
 if(reedShark(enemy.kind))return reedSharkTargets(g,enemy,targets.filter(p=>combatGround(g,p)));
 if(enemy.reedwatchFighter)return targets.filter(p=>combatGround(g,p)&&reedwatchArenaAt(p.x,p.y,16));
 const beachTargets=tikiBeachTargets(g,enemy,targets.filter(p=>combatGround(g,p)));
 if(beachTargets)return beachTargets;
 const tier=enemy.redwoodTier||0;
 if(tier||targets.some(p=>p.redwoodTier>0))targets=targets.filter(p=>(p.redwoodTier||0)===tier);
 if(!enemy.wildSpawnKey&&!enemy.wildMountain)return targets;
 const t=g.trainTest,camp=merlockCampOf(enemy);
 if(forestEncounterKey(enemy.wildSpawnKey)){
  const retaliation=enemy.wildRetaliation,possible=targets.filter(p=>combatGround(g,p)||combatFlight(p));
  const attacker=retaliation&&retaliation.until>g.time&&possible.find(p=>p.id===retaliation.owner&&forestGuardCanTarget(g,enemy,p,{retaliating:true}));
  if(retaliation&&!attacker)delete enemy.wildRetaliation;
  const visible=attacker?[attacker]:possible.filter(p=>forestGuardCanTarget(g,enemy,p));
  if(visible.length)enemy.wildAwareOf=visible.map(p=>p.id);else delete enemy.wildAwareOf;
  return visible;
 }
 const shore=['shore_goblin','bullywug'].includes(enemy.kind),eligible=p=>(combatGround(g,p)&&(!shore||!p.vehicleId&&!(p.diveDepth>.12)))||combatFlight(p),mult=nightWildAggro(g,enemy);
 const retaliation=enemy.wildRetaliation;
 if(retaliation){
  const attacker=targets.find(p=>p.id===retaliation.owner&&eligible(p)&&distance(p,enemy)<CHASE_RADIUS*mult);
  if(attacker&&retaliation.until>g.time&&(enemy.wildMountain||!wildBiomeSafe(t,attacker.x,attacker.y,enemy.wildSpawnKey)))return [attacker];
  delete enemy.wildRetaliation;
 }
 const x=camp?.x??enemy.homeX,y=camp?.y??enemy.homeY,territory=camp?MERLOCK_CAMP_AGGRO:CHASE_RADIUS*mult;
 const previous=enemy.wildAwareOf;
 const visible=targets.filter(p=>{
  const pursuing=shore&&previous?.includes(p.id);
  if(!eligible(p)||Math.hypot(p.x-x,p.y-y)>=(pursuing?CHASE_RADIUS:territory))return false;
  const radius=(previous?.includes(p.id)?PURSUIT_RADIUS:NOTICE_RADIUS)*mult;
  return (p.x-enemy.x)**2+(p.y-enemy.y)**2<radius*radius&&(enemy.wildMountain||!wildBiomeSafe(t,p.x,p.y,enemy.wildSpawnKey));
 });
 // A pet or follower crossing the path should not screen an eligible player.
 const players=visible.length>1&&monsterFaction(enemy)?visible.filter(p=>g.players.includes(p)):null;
 const preferred=habitatDefenceTargets(g,enemy,targets,players?.length?players:visible,{eligible,unsafe:wildBiomeSafe});
 if(preferred.length)enemy.wildAwareOf=preferred.map(p=>p.id);
 else if(previous)delete enemy.wildAwareOf;
 return preferred;
}

// Store only transient duels here. Never put an enemy in a player target list
// or serialize references between actors in a streamed region.
const duels=new WeakMap();
function nearbyRival(g,e,previous){
 const side=monsterFaction(e);
 if(!side||e.stun>0||e.frozen>0||e.sleeping>0||e.merlockSleeping||e.state==='snared'||e.shoreAction||
    e.returningToWildSpawn||e.tactics||e.speciesCombat||e.attack>0)return;
 if(!g.players.some(p=>p.hp>0&&!p.room&&!p.disconnected&&!p.lobbyDisconnected&&!p.unavailable&&!p.spectator&&
    (p.redwoodTier||0)===(e.redwoodTier||0)&&distance(p,e)<530))return;
 let best,limit=68;
 for(const other of g.enemies){
  if(Math.abs(other.x-e.x)>92||Math.abs(other.y-e.y)>92||!rival(e,other,side))continue;
  const d=distance(e,other);
  if(d>=(other===previous?92:limit)||!clearShot(g,e,other))continue;
  if(other===previous)return other;
  best=other;limit=d;
 }
 return best;
}

export function tickWildSkirmish(g,e,dt,targets,damageEnemy){
 if(islandFaunaActor(e))return false;
 if(e.kind===FIELD_SHARK_KIND||isWildPlant(e))return false;
 let duel=duels.get(e);
 const opponent=!targets.length&&nearbyRival(g,e,duel?.target);
 if(duel&&duel.target!==opponent){
  duels.delete(e);duel=null;
  delete e.animationAction;delete e.poseTime;e.moving=false;
  if(e.state==='idle')e.state='hunt';
 }
 if(!opponent)return false;
 if(!duel){
  stopWildRoam(e);
  duel={target:opponent,cooldown:0,windup:0};
  duels.set(e,duel);
 }
 e.flash=Math.max(0,(e.flash||0)-dt);
 e.rooted=Math.max(0,(e.rooted||0)-dt);
 e.shoreRecovery=Math.max(0,(e.shoreRecovery||0)-dt);
 e.moving=false;e.state='idle';
 const d=distance(e,opponent)||1;
 e.faceX=(opponent.x-e.x)/d;e.faceY=(opponent.y-e.y)/d;
 const stats=creatures[e.kind]?.stats,spear=e.shoreRole==='spear';
 const reach=spear?68:Math.min(52,stats?.attackRange||40);
 const duration=stats?.windup||.42;
 duel.cooldown=Math.max(0,duel.cooldown-dt);
 if(duel.cooldown>0){
  e.animationAction='idle';delete e.poseTime;
 }else if(d>reach){
  duel.windup=0;delete e.poseTime;
  const step=e.rooted?0:Math.min(d-reach+1,e.speed*dt);
  e.moving=step>0&&g.moveActor(e,e.faceX*step,e.faceY*step)>0;
  e.animationAction=e.moving?'walk':'idle';
 }else{
  duel.windup+=dt;
  e.animationAction=spear?'spear':'attack';
  e.poseTime=Math.min(1,duel.windup/duration);
  if(duel.windup>=duration){
   duel.windup=0;duel.cooldown=stats?.recovery||.95;
   damageEnemy(opponent,e.damage*nightWildDamage(g,e),'physical',{g,secondary:true});
   g.onSound?.('swing',e);
  }
 }
 return true;
}

export function tickWildBiomeLeash(g,e,dt,targets){
 // Ambient pigs and chickens use their established neutral fauna AI.
 if(islandFaunaActor(e))return false;
 if(tickForestJimothy(g,e,dt,(game,x,y)=>wildLandsSurfaceAt(game.trainTest.design,x,y)))return true;
 if(e.kind===FIELD_SHARK_KIND&&e.wildSpawnKey&&e.faction!=='ally'&&!e.controlledBy)return tickFieldShark(g,e,targets,dt,FIELD_SHARK_WHEAT_HABITATS,wildLandsSurfaceAt,clearShot);
 if(isWildPlant(e)&&e.hp>0&&e.faction==='enemy'&&!e.controlledBy){
  e.flash=Math.max(0,(e.flash||0)-dt);e.frozen=Math.max(0,(e.frozen||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);
  if(e.state==='snared'||e.sleeping>0){e.houseVines=undefined;e.moving=false;return true;}
  // Root vibration senses nearby living explorers even behind obstacles; actual
  // vine pathfinding and final contact still enforce solid geometry.
  const held=new Set(e.houseVines?.filter(v=>v.phase==='holding').map(v=>v.targetId));
  const sensed=(g.players||[]).filter(p=>!boardDisplacementProtected(p)&&p.hp>0&&!p.room&&!p.disconnected&&!p.lobbyDisconnected&&!p.unavailable&&!p.spectator&&combatGround(g,p)&&(p.redwoodTier||0)===(e.redwoodTier||0)&&Math.hypot(p.x-e.x,p.y-e.y)<plantSenseRange(e)+(held.has(p.id)&&e.wildPlantRole==='giant'?88:0)&&(!wildBiomeSafe(g.trainTest,p.x,p.y,e.wildSpawnKey)||mawHomeOccupant(g,p)));
  tickHousePlantTendrils(g,e,dt,sensed);return true;
 }
 if(!e.wildSpawnKey||e.hp<=0||e.stun>0||e.frozen>0||e.sleeping>0||e.state==='snared')return false;
 const x=e.homeX-e.x,y=e.homeY-e.y,homeDistance=Math.hypot(x,y);
 const camp=merlockCampOf(e);
 if(e.forestBossSkin&&!targets.length){
  if(e.giantBite)return false; // let the native warning/strike cancel deterministically
  e.moving=false;
  if(homeDistance>8){const beforeX=e.x,beforeY=e.y;navigateEnemy(g,e,{x:e.homeX,y:e.homeY},dt);e.moving=e.x!==beforeX||e.y!==beforeY;}
  else{e.state='idle';e.attack=0;delete e.animationAction;}
  return true;
 }
 if(camp&&wildNight(g))interruptHabitatEcology(e);
 if(camp&&tickMerlockNightRest(g,e,dt,targets))return true;
 const inRange=camp?Math.hypot(e.x-camp.x,e.y-camp.y)<(e.wildAwareOf?.length?CHASE_RADIUS:MERLOCK_CAMP_AGGRO):homeDistance<CHASE_RADIUS*nightWildAggro(g,e);
 if(targets.length&&inRange&&tickHabitatThreatRetreat(g,e,dt,targets,{unsafe:wildBiomeSafe,surfaceAt:(game,x,y)=>wildLandsSurfaceAt(game.trainTest.design,x,y),groundAt:(game,x,y)=>wildLandsGround(game.trainTest.design,x,y)}))return true;
 if(targets.length){stopWildRoam(e);interruptHabitatEcology(e,targets[0],g);}
 if(!targets.length&&!e.returningToWildSpawn&&inRange&&tickHabitatEcology(g,e,dt,targets,{unsafe:wildBiomeSafe,surfaceAt:(game,x,y)=>wildLandsSurfaceAt(game.trainTest.design,x,y),groundAt:(game,x,y)=>wildLandsGround(game.trainTest.design,x,y)}))return true;
 if(targets.length&&(inRange||e.wildRetaliation)&&!e.returningToWildSpawn)return false;
 if(camp&&!targets.length&&homeDistance<21&&!e.attack&&!e.shoreAction){
  delete e.returningToWildSpawn;
  if(creatures[e.kind]?.behaviors.roam===false){e.moving=false;e.animationAction='idle';}
  else strollMerlockCamp(g,e,dt);
  return true;
 }
 if(e.kind==='crab'&&e.wildlifeBehaviorPhase)stopCrabPincer(e);
 if(!camp&&!targets.length&&!e.returningToWildSpawn&&!e.attack&&!e.shoreAction&&
    (homeDistance<21||e.state==='idle'&&homeDistance<150||e.state==='drink'&&e.wildDrink)&&!e.speciesCombat&&!e.tactics){
  tickWildRoam(g,e,dt,creatures[e.kind],wildBiomeSafe,(game,x,y)=>wildLandsSurfaceAt(game.trainTest.design,x,y));return true;
 }
 stopWildRoam(e);
 if(!e.returningToWildSpawn){
  e.returningToWildSpawn=true;e.attack=0;
  if(camp&&e.shoreAction)interruptShoreGoblin(e);
  delete e.speciesCombat;delete e.tactics;delete e.groupTurn;delete e.enemyCombatRead;
  delete e.animationAction;delete e.poseTime;delete e.playerFrame;delete e.animationProgress;
  e.state='idle';
 }
 e.moving=false;
 if(homeDistance<21){delete e.returningToWildSpawn;return !targets.length;}
 if(e.speed<=0)return true;
 const step=Math.min(e.speed*.68*dt,homeDistance),dx=x/homeDistance,dy=y/homeDistance;
 e.faceX=dx;e.faceY=dy;
 if(['shore_goblin','bullywug'].includes(e.kind)){e.animationAction='walk';delete e.poseTime;}
 const moved=g.moveActor(e,dx*step,dy*step);

 if(!moved){
  const side=e.id%2?1:-1;
  if(!g.moveActor(e,(dx-dy*side*.85)*step,(dy+dx*side*.85)*step))
   g.moveActor(e,(dx+dy*side*.85)*step,(dy-dx*side*.85)*step);
 }
 return true;
}
