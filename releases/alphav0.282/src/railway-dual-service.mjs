import {MAIN_WILDS_ROUTE,NORTH_RAIL_ROUTE,WILDS_JUNCTION_STOPS} from './northern-rail-layout.mjs';
import {nearestTrainTrack,trainCars} from './train-track.mjs';

export const RAILWAY_SERVICES=Object.freeze(['A','B']);
const SERVICE_FIELDS=[
 'route','otherRoutes','routeSegments','pendingRoute','distance','speed','throttle','engine','driver','doors','roof',
 'derailed','emergencyBrake','autoStationStop','requestedStop','lastArrivalKey','lastStationStop','passengerRest',
 'conductor','railwayTicket','conductorDestination','conductorWhistles','conductorSpeech','stationStopCache',
 'studentConversations','studentSpeech','studentFrogs','cocoaTaken','particles','stationCallout','arrivalBellCount',
 'audioEngine','nextChuff','nextClack','nextBrakeFx','nextSmoke','nextSteam','nextSpark','whistleUntil','bellStartedAt','bellUntil','impactCooldown','nextSceneryImpact',
 'serviceDepartAt',
];
const SAVE_FIELDS=SERVICE_FIELDS.filter(key=>!['route','otherRoutes','routeSegments','pendingRoute','stationStopCache','autoStationStop',
 'audioEngine','nextChuff','nextClack','nextBrakeFx','nextSmoke','nextSteam','nextSpark','whistleUntil','bellStartedAt','bellUntil','impactCooldown','nextSceneryImpact','particles','cocoaTaken'].includes(key));
const cachedCars=new WeakMap();
// Service letters and vehicle indices are geographic and never change.
// Release 270+ swaps their train identities only. Old speech/conversation
// anchors refer to the previous cast; rewards, rider positions and all
// physical operating state remain intact.
const CONSIST_REVISION=2;
function clearOldCastChatter(state){
 delete state.studentSpeech;delete state.studentConversations;delete state.conductorSpeech;
}

export function railServiceForRoute(route){
 const id=typeof route==='string'?route:route?.id;
 return id===MAIN_WILDS_ROUTE?'A':id===NORTH_RAIL_ROUTE?'B':null;
}

export function railServiceOfRide(t,ride){
 if(!ride)return null;
 if(!t?.railServiceState)return t?.railService??railServiceForRoute(t?.route)??'A';
 return ride.service==='A'||ride.service==='B'?ride.service:t.legacyRailService??'A';
}

export const onCurrentRailService=(t,ride)=>!!ride&&(!t.railServiceState||railServiceOfRide(t,ride)===t.railService);

export function railStateFor(t,service){
 if(!t?.railServiceState||t.railService===service)return t;
 const state=t.railServiceState[service];
 if(!state)return t;
 state.design=t.design;state.time=t.time;
 return state;
}

function writeFields(from,to){
 for(const key of SERVICE_FIELDS){
  if(from[key]===undefined)delete to[key];
  else to[key]=from[key];
 }
}

export function withRailService(t,id,fn){
 const services=t?.railServiceState,previous=t?.railService;
 if(!services?.[id]||previous===id)return fn(t);
 writeFields(t,services[previous]);
 writeFields(services[id],t);
 t.railService=id;
 try{return fn(t);}
 finally{
  writeFields(t,services[id]);
  writeFields(services[previous],t);
  t.railService=previous;
 }
}

export function railwayServiceSpawnDistance(t,service,route=railStateFor(t,service).route){
 const platform=WILDS_JUNCTION_STOPS.find(stop=>stop.platform===service);
 return service==='B'?nearestTrainTrack(route,platform.x,platform.y).s:t.design.spawnDistance;
}

function freshService(t,service,route,routes){
 return {route,otherRoutes:routes.filter(other=>other!==route),distance:railwayServiceSpawnDistance(t,service,route),
  routeSegments:[{at:-Infinity,route,offset:0}],speed:0,throttle:0,engine:false,driver:null,
  doors:{},roof:{},cocoaTaken:new Set(),particles:[],serviceDepartAt:t.time+(service==='A'?12:18)};
}

export function initializeRailwayServices(t,{legacy=false}={}){
 if(!t?.design.wildLands||t.railServiceState)return t?.railServiceState??null;
 const routes=[t.route,...t.otherRoutes],main=routes.find(route=>route.id===MAIN_WILDS_ROUTE),north=routes.find(route=>route.id===NORTH_RAIL_ROUTE);
 if(!main||!north)return null;
 const active=railServiceForRoute(t.route)??'A';
 const services={A:freshService(t,'A',main,routes),B:freshService(t,'B',north,routes)};
 const departure=services[active].serviceDepartAt;
 writeFields(t,services[active]);
 if(legacy)clearOldCastChatter(services[active]);
 delete services[active].pendingRoute;
 if(!t.engine&&!t.derailed&&!t.emergencyBrake)services[active].serviceDepartAt=departure;
 t.railServiceState=services;
 t.railService='A';
 t.legacyRailService=legacy?active:'A';
 t.design.activeRoute=MAIN_WILDS_ROUTE;
 writeFields(services.A,t);
 return services;
}

export function trainCarsForService(t,service=t.railService){
 const state=railStateFor(t,service);
 if(!t.railServiceState)return trainCars(t);
 let caches=cachedCars.get(t);
 if(!caches){caches={};cachedCars.set(t,caches);}
 const old=caches[service];
 if(old&&old.time===t.time&&old.design===t.design&&old.distance===state.distance&&old.route===state.route&&
  old.trail===state.routeSegments&&old.wreck===state.derailed&&old.wreckAge===state.derailed?.age)return old.cars;
 const design=t.design.activeRoom?{...t.design,activeRoom:undefined}:t.design;
 const cars=trainCars({design,route:state.route,distance:state.distance,routeSegments:state.routeSegments,derailed:state.derailed}).map(car=>({...car,service}));
 caches[service]={time:t.time,design:t.design,distance:state.distance,route:state.route,trail:state.routeSegments,wreck:state.derailed,wreckAge:state.derailed?.age,cars};
 return cars;
}

export function railwayServiceCars(t){
 return t.railServiceState?{A:trainCarsForService(t,'A'),B:trainCarsForService(t,'B')}:null;
}

export function railServiceForPlayer(t,p,groups){
 if(!t.railServiceState)return t.railService??'A';
 const riding=railServiceOfRide(t,p.trainRide);
 if(riding)return riding;
 if(p.northernAquarium||p.northernSquidLift||p.northernTunnel)return 'B';
 if(p.ui?.railService==='B'||p.ui?.railService==='A')return p.ui.railService;
 if(t.design.activeRoom)return 'A';
 groups??=railwayServiceCars(t);
 let service='A',nearest=210**2;
 for(const id of RAILWAY_SERVICES){
  if(railStateFor(t,id).derailed)continue;
  for(const car of groups[id]){
   const distance=(car.x-p.x)**2+(car.y-p.y)**2;
   if(distance>=nearest)continue;
   service=id;nearest=distance;
  }
 }
 return service;
}

export function markRailwayRide(t,ride,service=t.railService){
 if(t.railServiceState&&ride&&!ride.service)ride.service=service??t.legacyRailService??'A';
 return ride;
}

export function snapshotRailwayServices(t){
 if(!t.railServiceState)return undefined;
 return Object.fromEntries(RAILWAY_SERVICES.map(id=>{
  const state=railStateFor(t,id);
  const progress=Object.fromEntries(SAVE_FIELDS.filter(key=>state[key]!==undefined).map(key=>[key,state[key]]));
  const trail=state.routeSegments.map(({at,route,offset})=>({at:Number.isFinite(at)?at:null,id:route.id,offset}));
  return [id,{consistRevision:CONSIST_REVISION,progress,trail,cocoaTaken:[...state.cocoaTaken]}];
 }));
}

export function restoreRailwayServices(t,record){
 const services=initializeRailwayServices(t,{legacy:!record});
 if(!services||!record)return services;
 for(const id of RAILWAY_SERVICES)withRailService(t,id,()=>{
  const saved=record[id];
  if(!saved?.progress||!['distance','speed','throttle'].every(key=>Number.isFinite(saved.progress[key])))return;
  for(const key of SAVE_FIELDS){
   if(saved.progress[key]===undefined)delete t[key];
   else t[key]=saved.progress[key];
  }
  const routes=[t.route,...t.otherRoutes];
  const trail=Array.isArray(saved.trail)?saved.trail.flatMap(segment=>{
   const route=routes.find(candidate=>candidate.id===segment?.id);
   return route&&Number.isFinite(segment.offset)&&(segment.at===null||Number.isFinite(segment.at))?
    [{at:segment.at??-Infinity,route,offset:segment.offset}]:[];
  }):[];
  if(trail.at(-1)?.route===t.route&&trail.every((segment,index)=>!index||segment.at>trail[index-1].at))t.routeSegments=trail;
  t.cocoaTaken=new Set(saved.cocoaTaken||[]);
  if(saved.consistRevision!==CONSIST_REVISION)clearOldCastChatter(t);
 });
 return services;
}
