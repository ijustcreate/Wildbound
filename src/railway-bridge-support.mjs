import {nearestTrainTrack,railElevation,railwayWater} from './train-track.mjs';

const states=new WeakMap();
export const RAIL_BRIDGE_SPAN=48;
export function railwayBridgeState(d){let state=states.get(d);if(!state){state={damage:new Map(),broken:new Set(),revision:0};states.set(d,state);}return state;}
export function resetRailwayBridges(d){const state=railwayBridgeState(d);state.broken.clear();state.damage.clear();state.revision++;}
export const railBridgeSpanKey=(route,s)=>route.id+':'+Math.floor((((s%route.length)+route.length)%route.length)/RAIL_BRIDGE_SPAN);
export function railSpanBroken(d,route,s){return railwayBridgeState(d).broken.has(railBridgeSpanKey(route,s));}

export function railBridgeDeckAt(t,x,y){
 const design=t.design;
 for(const route of [t.route,...(t.otherRoutes||[])]){
  if(!route)continue;
  const point=nearestTrainTrack(route,x,y);
  if(point.z<-4||point.distance>=design.gauge/2+17||railSpanBroken(design,route,point.s))continue;
  const height=railElevation(design,point);
  if(height>2||railwayWater(design,point.x,point.y))return height;
 }
 return null;
}

export const bridgeSupportAt=(t,x,y)=>railBridgeDeckAt(t,x,y)!==null;
