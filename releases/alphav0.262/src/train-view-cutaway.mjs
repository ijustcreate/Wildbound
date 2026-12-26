import {railServiceOfRide,railStateFor} from './railway-dual-service.mjs';

const views=new WeakMap();
const roofKey=(service,index)=>`${service}:${index}`;
const rideService=(train,ride)=>train.railServiceState?railServiceOfRide(train,ride):'A';

// Roof targets are local to a pane, while the train keeps its shared
// occupancy, collision and animation state.
export function trainCutawaysForView(renderer,train,party,pets,railGroups){
 const owners=renderer.splitChild&&renderer.cameraOwnerIds;
 if(!owners?.length){views.delete(renderer);return [...party,...pets];}
 const ownerIds=new Set(owners);
 const localParty=party.filter(p=>ownerIds.has(p.id));
 const localServices=new Map(localParty.filter(p=>p.trainRide).map(p=>[p.id,rideService(train,p.trainRide)]));
 const riders=[...localParty,...pets.filter(p=>{
  const ride=p.trainRide||p.trainPetHop;
  return ride&&localServices.get(p.owner)===rideService(train,ride);
 })];
 const now=train.time,previous=views.get(renderer);
 const room=train.design.activeRoom,twilight=train.activeTwilightReality;
 const fresh=previous?.train!==train||previous.design!==train.design||previous.room!==room||previous.twilight!==twilight||previous.time>now;
 const view=fresh?{train,design:train.design,room,twilight,time:now,roofs:new Map()}:previous;
 const blend=1-Math.exp(-Math.max(0,now-view.time)*8);
 view.time=now;
 const occupied=new Set();
 for(const actor of riders){
  const ride=actor.trainRide,hop=actor.trainPetHop;
  if(ride){
   const service=rideService(train,ride);
   occupied.add(roofKey(service,ride.car));
   if(ride.gangway)occupied.add(roofKey(service,ride.gangway.to));
  }
  if(hop){
   const service=rideService(train,hop);
   if(localServices.get(actor.owner)===service)occupied.add(roofKey(service,hop.car));
  }
 }
 for(const [service,cars] of railGroups)for(const car of cars){
  const key=roofKey(service,car.index),opening=occupied.has(key),previousAlpha=view.roofs.get(key);
  if(!opening&&previousAlpha===undefined)continue;
  // A newly created rider pane inherits that rider's open roof from the
  // shared view. A new platform pane always starts with the closed exterior.
  const alpha=previousAlpha??(fresh?(railStateFor(train,service).roof?.[car.id]??1):1);
  const next=alpha+((opening?0:1)-alpha)*blend;
  if(!opening&&next>=.995)view.roofs.delete(key);
  else view.roofs.set(key,opening&&next<.025?0:next);
 }
 views.set(renderer,view);
 return riders;
}

export function trainRoofForView(renderer,car,state){
 const view=views.get(renderer);
 return view?(view.roofs.get(roofKey(car.service||'A',car.index))??1):(state.roof?.[car.id]??1);
}
