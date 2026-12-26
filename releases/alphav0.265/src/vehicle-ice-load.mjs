import {ICE_CELL,classicLoadIce,classicLoadDepthAt,classicIceMeltDepthAt} from './ice-thermal.mjs';
import {loadWildIce,wildIceMeltDepthAt} from './wild-ice-heat.mjs';
import {nativeWildIceDepthAt} from './wild-native-biomes.mjs';
import {wildIceSurfaceProtectedAt} from './wild-ice-rail-cover.mjs';
import {groundVehicleDeckHeight} from './vehicle-water.mjs';
import {onCourt} from './maple-court.mjs';
import {carForeshortening} from './car-projection.mjs';

export const ICE_VEHICLE_LOAD_SECONDS=1;
export const ICE_VEHICLE_FAST_SPEED=64;
const loads=new WeakMap(),restoredWater=new WeakSet();
const excluded=new Set(['boat','hovercar','void-skiff','train','railcar','toy_train','bike','scooter','mount','horse','wagon']);
function heavy(v){
 return v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&(v.w||0)>=40&&(v.h||0)>=70&&
  !v.hover&&!v.voidSkiff&&!v.flying&&!v.floating&&!v.watercraft&&!v.trainRide&&!v.airborne&&!excluded.has(v.kind);
}
function scene(g,v){
 const t=g.trainTest;
 if(t){
  if(!t.design?.wildLands||t.design.activeRoom||t.activeTwilightReality||onCourt(t))return null;
  const depth=(x,y)=>nativeWildIceDepthAt(t,x,y);
  const opened=(x,y)=>wildIceMeltDepthAt(t,x,y);
  const protectedAt=(x,y)=>wildIceSurfaceProtectedAt(t,x,y)||groundVehicleDeckHeight(g,x,y)>0;
  return {depth,opened,protectedAt,open:(cells,hits)=>loadWildIce(t,cells,nativeWildIceDepthAt,hits)};
 }
 if(g.generatedEnvironment==='ice')return {depth:(x,y)=>classicLoadDepthAt(g,x,y),opened:(x,y)=>classicIceMeltDepthAt(g,x,y),protectedAt:()=>false,open:(cells,hits)=>classicLoadIce(g,cells,hits)};
 return null;
}
function geometry(v){
 const a=v.heading||0,c=Math.cos(a),s=Math.sin(a),scale=carForeshortening(v,s);
 const world=(x,y)=>({x:v.x+c*x-s*y,y:v.y+(s*x+c*y)*scale});
 const local=(x,y)=>({x:(x-v.x)*c+(y-v.y)/scale*s,y:-(x-v.x)*s+(y-v.y)/scale*c});
 return {world,local};
}
function footprint(v){
 const {local}=geometry(v),rx=v.w*.5+18,ry=v.h*.5+18,r=Math.ceil(Math.hypot(rx,ry)+ICE_CELL);
 const cells=[];
 for(let ty=Math.floor((v.y-r)/ICE_CELL);ty<=Math.floor((v.y+r)/ICE_CELL);ty++)for(let tx=Math.floor((v.x-r)/ICE_CELL);tx<=Math.floor((v.x+r)/ICE_CELL);tx++){
  const q=local((tx+.5)*ICE_CELL,(ty+.5)*ICE_CELL);
  // Rounded rectangular footprint: a broken bow and chipped corners,
  // not the enormous axis-aligned rectangle used for open ocean entry.
  if((Math.abs(q.x)/rx)**4+(Math.abs(q.y)/ry)**4<=1)cells.push({tx,ty});
 }
 return cells;
}
function pressurePoints(v){
 const {world}=geometry(v),out=[{x:v.x,y:v.y}];
 for(const x of [-v.w*.36,v.w*.36])for(const y of [-v.h*.33,v.h*.33])out.push(world(x,y));
 return out;
}
const asCell=p=>({tx:Math.floor(p.x/ICE_CELL),ty:Math.floor(p.y/ICE_CELL)});
export function tickVehicleIceLoad(g,v,dt){
 if(!heavy(v)){loads.delete(v);return null;}
 const t=g.trainTest;
 // Cheap world guard before any native terrain queries.
 if(t&&(!t.design?.wildLands||t.design.activeRoom||t.activeTwilightReality||onCourt(t))||!t&&g.generatedEnvironment!=='ice'){loads.delete(v);return null;}
 // Restore only active sinking state if a save reinstates a vehicle while
 // temporary ice cells are absent. Sunk vehicles must not reopen holes.
 if(v.submerging){
  if(v.waterEntry?.ice&&!v.ridersEjected&&!restoredWater.has(v)){
   const ice=scene(g,v);if(ice&&!ice.protectedAt(v.x,v.y))ice.open(footprint(v));
   restoredWater.add(v);
  }loads.delete(v);return null;
 }
 if(v.occupiable===false||v.sink>0){loads.delete(v);return null;}
 const old=loads.get(v),observed=old&&dt>0?Math.hypot(v.x-old.x,v.y-old.y)/dt:Math.abs(v.speed||0);
 if(observed>=ICE_VEHICLE_FAST_SPEED||Math.abs(v.speed||0)>=ICE_VEHICLE_FAST_SPEED&&!old){
  loads.set(v,{x:v.x,y:v.y,time:0,step:0,source:t?.design||g.terrain});return null;
 }
 const source=t?.design||g.terrain;
 if(old?.source===source&&old.checkAfter>(g.time||0)&&Math.hypot(v.x-old.checkX,v.y-old.checkY)<6){old.x=v.x;old.y=v.y;return null;}
 const ice=scene(g,v);if(!ice)return null;
 const depth=ice.depth(v.x,v.y);
 if(!depth||ice.opened(v.x,v.y)){loads.set(v,{x:v.x,y:v.y,source,time:0,step:0,checkX:v.x,checkY:v.y,checkAfter:(g.time||0)+.25});return null;}
 const points=pressurePoints(v);
 if(points.some(p=>ice.protectedAt(p.x,p.y))){loads.delete(v);return null;}
 const previous=old?.source===source?old:null;
 const time=(previous?.time||0)+Math.min(.1,Math.max(0,dt||0)),step=Math.min(3,Math.floor(time*4+1e-8));
 loads.set(v,{x:v.x,y:v.y,time,step,source});
 if(time<ICE_VEHICLE_LOAD_SECONDS-1e-8){
  if(step>(previous?.step||0))ice.open(points.map(asCell),step*2);
  return null;
 }
 // Only real fine cells within the physical vehicle footprint are opened;
 // native predicate excludes the rail, platform, paths and indoor floors.
 const count=ice.open(footprint(v));loads.delete(v);
 if(!count||!ice.opened(v.x,v.y))return null;
 if(ice.opened(v.x,v.y)==='water'){restoredWater.add(v);return 'water';}
 return 'shallow';
}
