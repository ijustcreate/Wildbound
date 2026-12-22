import {brinebellPlacementClear} from './brinebell-layout.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {realmTree} from './realm-layout.mjs';
import {castleBeachCampClearing} from './wild-north-geography.mjs';
import {WILD_BRIDGES,wildLandsRiverDistance} from './wild-lands-geography.mjs';

export const isRailwayTree=prop=>/(^|_)(tree|palm)(_|$)/.test(prop.kind||'')||realmTree(prop);

export function railwayTreeClear(train,prop,destination=prop){
 const design=train.design;
 if(!design.wildLands||design.activeRoom||!isRailwayTree(prop))return true;
 const size=destination.size||prop.size||64;
 const rootOffset=Number.isFinite(prop.rootY)?prop.rootY-prop.y:(prop.size||64)*(prop.kind==='palm'?.19:.35);
 const rootY=destination.y+rootOffset;
 const rootMargin=Math.min(30,size*.2);
 if(castleBeachCampClearing(destination.x,rootY,rootMargin))return false;
 // Garden layouts can extend beyond the dry homestead bank.
 if(prop.id?.startsWith?.('homestead:')&&wildLandsRiverDistance(destination.x,rootY)<175+rootMargin)return false;
 if(!brinebellPlacementClear(destination.x,rootY,rootMargin,design))return false;
 // Leave a car-length of clear approach beyond the ends of each road bridge.
 if(WILD_BRIDGES.some(bridge=>{
  const horizontal=bridge.w>=bridge.h;
  return Math.abs(destination.x-bridge.x)<bridge.w/2+(horizontal?100:rootMargin)&&
   Math.abs(rootY-bridge.y)<bridge.h/2+(horizontal?rootMargin:100);
 }))return false;
 const clearance=Math.max(95,(design.gauge||52)/2+20+size*.52);
 return [train.route,...(train.otherRoutes||[])].every(route=>!route||
  nearestTrainTrack(route,destination.x,rootY).distance>=clearance);
}
