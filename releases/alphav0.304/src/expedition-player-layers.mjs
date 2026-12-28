import {switchForestColonyWebLayer} from './spider-colony-webs.mjs';
const layerActors=['enemies','loot','pickups','baits','spells','arrows','traps','effects','xpOrbs','ghosts',
  'villageFollowers','bananas','boomerangs','rifleShots','poisonShots','fireballs','scenery','firePatches','arrowIcePatches','succubusKisses','impBombs','impFireCircles','barricades'];
const scopes=new WeakMap();
const stationAssets=new WeakMap();
const planeProgress=['wildBiomeSpawns','spiderDen','hollowEncounter','mountainEncounter'];
export const expeditionSceneKey=(room,twilight=false)=>(twilight?'twilight:':'')+(room||'surface');

export const currentExpeditionRoom=g=>g.trainTest?.design.activeRoom||null;
export const expeditionLayersActive=g=>Boolean(g.trainTest?.expeditionRoomActors);
export const expeditionRoom=(g,p)=>expeditionLayersActive(g)&&p?.wildLandsRoom!==undefined?p.wildLandsRoom:currentExpeditionRoom(g);
export const expeditionReality=(g,p)=>!!g.trainTest?.design.wildLands&&(p?p.twilightReality===true:g.trainTest.activeTwilightReality===true);
export const expeditionSceneFor=(g,p)=>expeditionSceneKey(expeditionRoom(g,p),expeditionReality(g,p));
export const expeditionPlayers=g=>scopes.get(g)||g.players;

export function enableExpeditionLayers(g){
  if(expeditionLayersActive(g))return;
  const t=g.trainTest, room=currentExpeditionRoom(g),layers={...t.wildBiomeRoomActors};
  if(t.alleyActors)layers.surface=t.alleyActors;
  if(t.alleyGroundLoot)layers.diagon={loot:t.alleyGroundLoot};
  if(t.hollowSurfaceActors)layers.surface=t.hollowSurfaceActors;
  if(t.hollowActors)layers['smugglers-hollow']=t.hollowActors;
  if(t.arenaGroundLoot)layers['diagon-arena']={loot:t.arenaGroundLoot};
  if(t.pitchGroundLoot)layers['quidditch-pitch']={loot:t.pitchGroundLoot};
  delete layers[expeditionSceneKey(room,expeditionReality(g))];
  for(const key of ['alleyActors','alleyGroundLoot','hollowActors','hollowSurfaceActors','wildBiomeRoomActors','arenaGroundLoot','pitchGroundLoot'])delete t[key];
  t.expeditionRoomActors=layers;
  for(const player of expeditionPlayers(g))player.wildLandsRoom=room;
}

function activateLayer(g,room,twilight=expeditionReality(g)){
  const t=g.trainTest,source=currentExpeditionRoom(g),previousReality=expeditionReality(g);
  const layers=t.expeditionRoomActors,from=expeditionSceneKey(source,previousReality),to=expeditionSceneKey(room,twilight);
  if(from===to)return;
  switchForestColonyWebLayer(g,t,from,to);
  layers[from]=Object.fromEntries(layerActors.map(key=>[key,g[key]||[]]));
  const next=layers[to]||{};
  if(twilight&&!layers[to]){
    const ordinary=layers[expeditionSceneKey(room)];
    if(ordinary?.scenery?.length)next.scenery=structuredClone(ordinary.scenery);
  }
  for(const key of layerActors)g[key]=next[key]||[];
  delete layers[to];
  if(!stationAssets.has(t))stationAssets.set(t,new Map());
  const cache=stationAssets.get(t);
  cache.set(from,{house:g.house,room:t.stationAssetRoom,worlds:t.stationAssetWorlds});
  const assets=cache.get(to);
  g.house=assets?.house||null;t.stationAssetRoom=assets?.room;t.stationAssetWorlds=assets?.worlds;
  if(previousReality!==twilight){
    const progress=t.expeditionRealityProgress??={};
    progress[previousReality?'twilight':'ordinary']=Object.fromEntries(planeProgress.map(key=>[key,t[key]]));
    const destination=progress[twilight?'twilight':'ordinary'];
    for(const key of planeProgress)t[key]=destination?.[key];
  }
  t.activeTwilightReality=twilight;
  t.design.activeRoom=room||undefined;
}

// Floo cross-realm travel is explicit and does not invoke the exhaustion/swim exit.
export function switchExpeditionFlooReality(g,twilight){
 enableExpeditionLayers(g);
 activateLayer(g,currentExpeditionRoom(g),!!twilight);
 for(const p of g.players){p.twilightReality=!!twilight;delete p.twilightConsumption;}
}

export function switchPartitionedExpeditionLayer(g,room){
  if(!expeditionLayersActive(g))return false;
  activateLayer(g,room||null);
  for(const p of g.players)p.wildLandsRoom=room||null;
  return true;
}

export function withExpeditionTravellers(g,travellers,callback){
  const previous=g.players,outer=scopes.has(g);
  if(!outer)scopes.set(g,previous);
  g.players=travellers;
  try{return callback();}
  finally{g.players=previous;if(!outer)scopes.delete(g);}
}

export function withExpeditionLayer(g,room,callback,twilight=expeditionReality(g)){
  if(!expeditionLayersActive(g))return callback();
  const previous=currentExpeditionRoom(g),previousReality=expeditionReality(g);
  const party=expeditionPlayers(g).filter(p=>expeditionRoom(g,p)===room&&expeditionReality(g,p)===twilight);
  activateLayer(g,room,twilight);
  try{return withExpeditionTravellers(g,party,callback);}
  finally{activateLayer(g,previous,previousReality);}
}

export function withExpeditionPlayer(g,p,callback){
  const room=expeditionRoom(g,p);
  const twilight=expeditionReality(g,p);
  return room===currentExpeditionRoom(g)&&twilight===expeditionReality(g)&&g.players.includes(p)
    ?callback():withExpeditionLayer(g,room,callback,twilight);
}

// Read the house snapshot for any current camera group without activating a
// different scene or swapping its world actors just to find a vehicle.
export function expeditionHouseFor(g,p){
  const room=expeditionRoom(g,p),twilight=expeditionReality(g,p);
  if(!expeditionLayersActive(g)||room===currentExpeditionRoom(g)&&twilight===expeditionReality(g))return g.house;
  return stationAssets.get(g.trainTest)?.get(expeditionSceneKey(room,twilight))?.house||null;
}

export function expeditionActorsFor(g,room){
  if(!expeditionLayersActive(g))return null;
  return room===currentExpeditionRoom(g)?g:g.trainTest.expeditionRoomActors[expeditionSceneKey(room,expeditionReality(g))]||{};
}

export function focusExpeditionLayer(g){
  const first=g.players[0];
  if(expeditionLayersActive(g)&&first)activateLayer(g,expeditionRoom(g,first),expeditionReality(g,first));
}
