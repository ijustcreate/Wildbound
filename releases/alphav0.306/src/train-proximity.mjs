import {expeditionPlayers,expeditionRoom} from './expedition-player-layers.mjs';
import {railServiceOfRide} from './railway-dual-service.mjs';

// The map's disconnected room coordinates can coincide with the surface railway.
// Use player-specific expedition layers even while a different party is being
// simulated; never use those local room coordinates to hear/simulate a train.
export function trainSurfaceListeners(g){
 return (g?expeditionPlayers(g):[]).filter(p=>p.hp>0&&!p.room&&!expeditionRoom(g,p)&&
  !p.lobbyDisconnected&&!p.disconnected&&!p.spectator&&!p.nothingDesktop&&
  !p.northernAquarium&&!p.northernTunnel&&!p.northernSquidLift);
}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const serviceOf=(g,actor)=>actor?.service||railServiceOfRide(g?.trainTest,actor?.trainRide)||g?.trainTest?.railService||'A';
const riderOn=(g,p,service)=>!!p.trainRide&&railServiceOfRide(g.trainTest,p.trainRide)===service;
export function trainSpatial(g,actor,radius,rideGain=.85){
 if(!g?.trainTest||!actor)return {attenuation:0,pan:0,rider:false};
 const service=serviceOf(g,actor);
 let closest=null,distance=Infinity;
 for(const p of trainSurfaceListeners(g)){
  if(riderOn(g,p,service))return {attenuation:rideGain,pan:0,rider:true};
  const d=Math.hypot(actor.x-p.x,actor.y-p.y);
  if(d<distance){distance=d;closest=p;}
 }
 if(!closest||distance>=radius)return {attenuation:0,pan:0,rider:false};
 const falloff=clamp((distance-45)/(radius-45),0,1);
 return {attenuation:(1-falloff)**2,pan:clamp((actor.x-closest.x)/450,-.8,.8),rider:false};
}

// A generous visual envelope around the whole consist includes smoke and
// approaching/camera-visible cars. Unobserved cosmetic exhaust can be discarded;
// the physical route, service clock, passengers, collisions and tickets continue.
export function trainServiceHasNearbyExplorer(g,cars,radius=2200){
 if(!cars?.length)return false;
 const service=serviceOf(g,cars[0]),limit=radius*radius;
 return trainSurfaceListeners(g).some(p=>riderOn(g,p,service)||cars.some(c=>(p.x-c.x)**2+(p.y-c.y)**2<limit));
}
