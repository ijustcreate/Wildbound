import {snapshotLeagueActors,snapshotLeagueRecovery} from './diagon-arena-league.mjs';
import {sanitizeBullywugCampFires} from './bullywug-camp-social.mjs';
import {sanitizeClawStock} from './felix-arcade-claw-stock.mjs';
import {retireLanternBoardState} from './wild-board-cards.mjs';
import {createTrainRuntime} from './train-test.mjs';
import {packTrainDesign, unpackTrainDesign, validateTrainDesign} from './train-design.mjs';
import {RAIL_BRIDGE_SPAN,railBridgeSpanKey,railwayBridgeState} from './railway-bridge-support.mjs';
import {EAST_WILDS_WIDTH} from './wild-mountain-layout.mjs';
import {snapshotWildHomestead,restoreWildHomestead} from './wild-homestead-layout.mjs';
import {ensureNorthernRailDesign,hasOriginalNorthernBends,MAIN_WILDS_ROUTE,NORTH_RAIL_ROUTE} from './northern-rail-layout.mjs';
import {ensureNorthernRailStops} from './wild-lands.mjs';
import {restoreRailwayServices,snapshotRailwayServices,withRailService} from './railway-dual-service.mjs';
import {buildTrainRoute,nearestTrainTrack,sampleTrainRoute} from './train-track.mjs';
import {trainRouteStations} from './train-autostop.mjs';
import {ASHEN_ROOM,ashenSnapshotActors} from './ashen-duel.mjs';
import {hogwartsDuelSnapshotActors} from './hogwarts-duelling-rules.mjs';
import {HOGWARTS_DUELLING_CLUB} from './hogwarts-duelling-club-layout.mjs';
import {sanitizeDesktopRips} from './wildbound-desktop-rifts.mjs';
import {migrateSavedChestAnchors} from './wild-chest-placement.mjs';

const TRAIN_PROGRESS=[
 'whaleStartedAt','whaleBarrelSearched','hearthLit','felixArcadeClaw','lobbyFlooReturns','gardenFlooReturns','guildChallengeReturns','guildEndlessRuns','gardenFlooSeeded','olthoiHiveSeeded','olthoiHiveLayoutVersion','olthoiEcology','moonblossomWallStalker','hiveBroodShells','hiveCreep','moonblossomHiveExpansion',
 'cove','digging','brinebell','cutHarborPlants','liveBrinebellRoutes','greyhavenHorses','reedwatch',
 'distance','speed','throttle','engine','time','driver','doors','roof','derailed','emergencyBrake','homeStart','finalGame',
 'autoStationStop','requestedStop','lastArrivalKey','lastStationStop','passengerRest','conductor','railwayTicket','conductorDestination','conductorWhistles',
 'conductorSpeech','studentConversations','studentSpeech','studentFrogs','alleyActors','alleyMerchants',
 'alleyOpened','alleyOpenedAt','alleyReturn','wildLandsReturn','hollowActors','hollowSurfaceActors','spiderDen','hollowEncounter','mountainEncounter','damagedBuildings','destructionRevision','overlookMaze','quidditch','quidditchReturn','alleyQuidditchResult','nocturneDarkWizards','nocturneDarkWizardDrops',
 'wildBiomeSpawns','libraryFlyingBooks','bullywugCampFires','lavenderHiveState','wildBiomeRoomActors','diagonCritterState','nativeGravestoneDamage','nativeCemeteryIronDamage','nativePlantCuts','pickedWildMushrooms','pickedPumpkins','pickedRoses','tomorrowGraves','silkBundles','silkfallFloorEggs','cemeteryStory','keeperHome','keeperAsleep','nocturneCemetery','hogsmeade','wrongTurnDoors',
 'pirateCrew','pirateWreckCrew','homesteadStockings',
 'arena','arenaSerial','arenaLeagueRecoveries','wildCoastalCaught','alleyGroundLoot','arenaGroundLoot','pitchGroundLoot','pitchEntranceLoot','nocturneBoss','homesteadBoard','homeChest','treasureHistory','tickTockDefeated','hollowStalactites',
 'borginMirrorFight','borginMirrorClaims','borginMirrorReturns','greyhavenBridgeRaised','vigilSlide','vigilStage','wildSlimeHollow','cavernSlimeBasin','moonveilSanctuary','voidMoonveilQuest','fossilCamp','observatoryMeteors',
 'wardrobeRoom','alienCave','expeditionRoomActors','activeTwilightReality','expeditionRealityProgress','holidaySeeded','twilightLighthouse','voidSkiff','pendingRoute',
];

export function snapshotWildLands(train) {
 if(train.railServiceState&&train.railService!=='A')return withRailService(train,'A',()=>snapshotWildLands(train));
 const bridge=railwayBridgeState(train.design);
 const progress=Object.fromEntries(TRAIN_PROGRESS.filter(key=>train[key]!==undefined).map(key=>[key,train[key]]));
 if(progress.arena){progress.arena={...progress.arena};delete progress.arena.leagueGate;}
 if(train.arenaLeagueRecoveries||train.arena?.leagueGate)progress.arenaLeagueRecoveries=snapshotLeagueRecovery(train);
 if(progress.expeditionRoomActors)for(const key of ['diagon-arena','twilight:diagon-arena']){
  const layer=progress.expeditionRoomActors[key];if(layer)progress.expeditionRoomActors={...progress.expeditionRoomActors,[key]:{...layer,...snapshotLeagueActors(layer)}};
 }

 if(train.desktopRips?.length)progress.desktopRips=sanitizeDesktopRips(train.desktopRips);
 const club=HOGWARTS_DUELLING_CLUB.room,match=train.hogwartsDuellingClub?.match,layer=progress.expeditionRoomActors?.[club];
 if(match&&layer)progress.expeditionRoomActors={...progress.expeditionRoomActors,
  [club]:{...layer,...hogwartsDuelSnapshotActors(layer,match)}};
 if(progress.expeditionRoomActors)for(const key of [ASHEN_ROOM,'twilight:'+ASHEN_ROOM]){const a=progress.expeditionRoomActors[key];if(a)progress.expeditionRoomActors={...progress.expeditionRoomActors,[key]:{...a,...ashenSnapshotActors(a,train)}};}
 return {
  version:1,
  design:packTrainDesign(train.design),
  progress,
  routeTrail:train.routeSegments?.map(({at,route,offset})=>({at:Number.isFinite(at)?at:null,id:route.id,offset})),
  railwayServices:snapshotRailwayServices(train),
  cocoaTaken:[...train.cocoaTaken],
  openOwlCages:[...(train.openOwlCages||[])],
  sites:{chests:structuredClone(train.wildExploration?.chests||{}),opened:[...(train.wildExploration?.opened||[])],discovered:[...(train.wildExploration?.discovered||[])]},
  bridges:{broken:[...bridge.broken],damage:[...bridge.damage]},
  homestead:snapshotWildHomestead(train.design),
 };
}

function oldSharedRailway(design,record){
 if(record.railwayServices)return null;
 const mainland=design.routes.find(route=>route.id===MAIN_WILDS_ROUTE);
 const north=design.routes.find(route=>route.id===NORTH_RAIL_ROUTE);
 if(!mainland||!north?.nodes.some(node=>mainland.nodes.includes(node)))return null;
 if(design.activeRoute!==NORTH_RAIL_ROUTE)return {head:null};
 const trail=record.routeTrail?.at(-1);
 const offset=trail?.id===NORTH_RAIL_ROUTE&&Number.isFinite(trail.offset)?trail.offset:0;
 return {head:sampleTrainRoute(buildTrainRoute(design,NORTH_RAIL_ROUTE),record.progress.distance+offset)};
}

function restoreSharedRailPosition(train,legacy){
 if(!legacy)return;
 if(!legacy.head){
  if(train.routeSegments.some(segment=>segment.route!==train.route))
   train.routeSegments=[{at:-Infinity,route:train.route,offset:train.routeSegments.at(-1).offset}];
  return;
 }
 const north=train.route,main=train.otherRoutes.find(route=>route.id===MAIN_WILDS_ROUTE);
 const point=nearestTrainTrack(north,legacy.head.x,legacy.head.y);
 const mainland=main&&nearestTrainTrack(main,legacy.head.x,legacy.head.y);
 // The old northern train borrowed the mainland track around much of its loop.
 // Keep a rider in the same part of the world when that old rail now belongs to A.
 const movingToMain=mainland?.distance<45&&point.distance>mainland.distance+95;
 const target=movingToMain?mainland:point,route=movingToMain?main:north;
 if(movingToMain){
  train.otherRoutes=train.otherRoutes.filter(other=>other!==main).concat(north);
  train.route=main;train.design.activeRoute=main.id;
 }
 restoreTrainRoutePosition(train,route,target);
}

function restoreTrainRoutePosition(train,route,target){
 const offset=target.s-train.distance;
 train.routeSegments=[{at:-Infinity,route,offset}];
 delete train.autoStationStop;delete train.lastStationStop;delete train.lastArrivalKey;
 if(train.railwayTicket)train.railwayTicket.routeId=null; // The native ticket cancellation refunds the invalid old approach.
 const order=train.conductorDestination,stop=order&&trainRouteStations(train).find(marker=>marker.id===order.stationId);
 if(stop){
  const ahead=Math.max(4,train.speed*train.speed/(2*train.design.brakePower)+1);
  const lap=Math.ceil((target.s+ahead-stop.s)/route.length);
  Object.assign(order,{routeId:route.id,offset,distance:stop.s+lap*route.length-offset});
 }else if(order){delete train.conductorDestination;delete train.requestedStop;}
}

export function restoreWildLands(record) {
 if(record?.version!==1||!record.design?.wildLands||!record.progress||
    !['distance','time','speed','throttle'].every(key=>Number.isFinite(record.progress[key])))
  throw Error('Invalid Wild Lands checkpoint');
 const restoredDesign=unpackTrainDesign(record.design);
 restoredDesign.width=Math.max(restoredDesign.width,EAST_WILDS_WIDTH);
 const legacyRailway=oldSharedRailway(restoredDesign,record);
 const widening=record.railwayServices?.B&&hasOriginalNorthernBends(restoredDesign);
 let design=ensureNorthernRailDesign(widening?structuredClone(restoredDesign):restoredDesign);
 let oldNorthernRoute=null;
 if(widening){
  try{
   buildTrainRoute(design,NORTH_RAIL_ROUTE);
   oldNorthernRoute=buildTrainRoute(restoredDesign,NORTH_RAIL_ROUTE);
  }catch{
   // An authored elevation or neighboring point may need the original run
   // to stay within the permitted grade and curve bounds.
   design=restoredDesign;
  }
 }
 design=validateTrainDesign(design);
 // Wilds stations are derived from its route, including after a saved world is loaded.
 design.station=null;
 const train=createTrainRuntime(design);
 ensureNorthernRailStops(train);
 restoreWildHomestead(design,record.homestead);
 for(const key of TRAIN_PROGRESS)if(record.progress[key]!==undefined)train[key]=record.progress[key];
 if(record.progress.bullywugCampFires!==undefined)train.bullywugCampFires=sanitizeBullywugCampFires(record.progress.bullywugCampFires);
 if(record.progress.felixArcadeClaw!==undefined)train.felixArcadeClaw=sanitizeClawStock(record.progress.felixArcadeClaw)??{version:1,runId:'claw-invalid',seed:1,entries:[]};
 retireLanternBoardState(train.homesteadBoard);
 if(record.progress.desktopRips)train.desktopRips=sanitizeDesktopRips(record.progress.desktopRips);
 const order=train.railwayTicket||train.conductorDestination;
 const routes=[train.route,...train.otherRoutes],trail=Array.isArray(record.routeTrail)?record.routeTrail.flatMap(segment=>{
  const route=routes.find(candidate=>candidate.id===segment?.id);
  return route&&Number.isFinite(segment.offset)&&(segment.at===null||Number.isFinite(segment.at))?[{at:segment.at??-Infinity,route,offset:segment.offset}]:[];
 }):[];
 if(trail.at(-1)?.route===train.route&&trail.every((segment,index)=>!index||segment.at>trail[index-1].at))train.routeSegments=trail;
 else if(order?.routeId===train.route.id)train.routeSegments[0].offset=order.offset||0;
 restoreSharedRailPosition(train,legacyRailway);
 train.persistent=true;
 train.preparing=typeof Worker!=='undefined';
 train.cocoaTaken=new Set(record.cocoaTaken||[]);
 train.openOwlCages=new Set(record.openOwlCages||[]);
 train.wildExploration={chests:migrateSavedChestAnchors(structuredClone(record.sites?.chests||{})),opened:new Set(record.sites?.opened||[]),discovered:new Set(record.sites?.discovered||[]),nextCheck:0};
 const bridge=railwayBridgeState(design);
 const north=[train.route,...train.otherRoutes].find(route=>route.id===NORTH_RAIL_ROUTE);
 const bridgeKey=key=>{
  if(!oldNorthernRoute||typeof key!=='string'||!key.startsWith(NORTH_RAIL_ROUTE+':'))return key;
  const index=Number(key.slice(NORTH_RAIL_ROUTE.length+1));
  if(!Number.isInteger(index)||index<0)return key;
  const point=sampleTrainRoute(oldNorthernRoute,Math.min(oldNorthernRoute.length-.001,(index+.5)*RAIL_BRIDGE_SPAN));
  return railBridgeSpanKey(north,nearestTrainTrack(north,point.x,point.y).s);
 };
 bridge.broken=new Set((record.bridges?.broken||[]).map(bridgeKey));
 for(const [key,damage] of record.bridges?.damage||[]){
  const migrated=bridgeKey(key);
  bridge.damage.set(migrated,Math.max(damage,bridge.damage.get(migrated)||0));
 }
 if(bridge.broken.size)bridge.revision++;
 restoreRailwayServices(train,record.railwayServices);
 if(oldNorthernRoute)withRailService(train,'B',()=>{
  const offset=train.routeSegments.at(-1)?.offset||0;
  const oldHead=sampleTrainRoute(oldNorthernRoute,train.distance+offset);
  restoreTrainRoutePosition(train,train.route,nearestTrainTrack(train.route,oldHead.x,oldHead.y));
 });
 return train;
}
