import {expeditionSceneFor} from './expedition-player-layers.mjs';
import {railServiceOfRide,railStateFor,railwayServiceCars} from './railway-dual-service.mjs';
import {trainCars,trainRiderWorld} from './train-track.mjs';

const blend=(a,b,t)=>a+(b-a)*t;
const blendPoint=(a,b,t)=>({x:blend(a.x,b.x,t),y:blend(a.y,b.y,t),z:blend(a.z,b.z,t)});
const heading=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const riderService=(train,ride)=>train.railServiceState?railServiceOfRide(train,ride):'A';

function services(train){
 const groups=railwayServiceCars(train)||{A:trainCars(train)};
 return Object.fromEntries(Object.entries(groups).map(([id,cars])=>{
  const {distance,derailed}=railStateFor(train,id);
  return [id,{cars,distance,derailed:!!derailed}];
 }));
}

export function captureTrainRenderStep(game){
 const train=game.trainTest;
 if(!train||train.preparing||train.wildLandsOverview)return null;
 const actors=new Map(game.players.filter(p=>p.trainRide).map(p=>[p.id,{
  scene:expeditionSceneFor(game,p),room:p.room,service:riderService(train,p.trainRide),
  ride:{...p.trainRide,gangway:p.trainRide.gangway&&{...p.trainRide.gangway}},
  jumpHeight:p.jumpHeight||0,groundHeight:p.groundHeight||0,
 }]));
 return {train,design:train.design,time:train.time,services:services(train),actors,epoch:game.portalTransition?.serial||0};
}

function sameGangway(a,b){
 return a.car===b.car&&a.gangway?.to===b.gangway?.to&&a.gangway?.direction===b.gangway?.direction;
}

function continuousRide(a,b){
 if(a.seat!==b.seat||!!a.driving!==!!b.driving)return false;
 if(sameGangway(a,b))return true;
 if(a.gangway&&b.gangway)return false;
 if(a.gangway)return b.car===a.car||b.car===a.gangway.to;
 return !!b.gangway&&a.car===b.car;
}

function canBlendService(old,current){
 // Route edits and recovery jumps can place a car far beyond one normal tick.
 if(!old||old.derailed||current.derailed||Math.abs(current.distance-old.distance)>32||old.cars.length!==current.cars.length)return false;
 return current.cars.every((car,i)=>car.id===old.cars[i].id&&Math.hypot(car.x-old.cars[i].x,car.y-old.cars[i].y)<64);
}

export function prepareTrainRenderFrame(game,previous,fraction){
 const train=game.trainTest;
 if(!train||previous?.train!==train||previous.design!==train.design||train.preparing||train.wildLandsOverview||
    train.time<previous.time||train.time-previous.time>.05)return null;
 const alpha=Math.max(0,Math.min(1,fraction)),groups={},distances={},actors=new Map(),continued=new Set();
 for(const [id,current] of Object.entries(services(train))){
  const old=previous.services[id];
  if(canBlendService(old,current)){
   continued.add(id);
   groups[id]=current.cars.map((car,i)=>{
    const from=old.cars[i];
    return {...car,...blendPoint(from,car,alpha),a:heading(from.a,car.a,alpha)};
   });
   distances[id]=blend(old.distance,current.distance,alpha);
  }else{
   groups[id]=current.cars;
   distances[id]=current.distance;
  }
 }
 const portal=game.portalTransition;
 for(const p of game.players){
  const ride=p.trainRide,service=riderService(train,ride),cars=groups[service];
  if(!ride||!continued.has(service)||!cars?.[ride.car]||ride.gangway&&!cars[ride.gangway.to])continue;
  const old=previous.actors.get(p.id);
  const cut=(portal?.serial||0)!==previous.epoch&&(portal?.ids==null||portal.ids.includes(p.id));
  if(cut||old&&(old.scene!==expeditionSceneFor(game,p)||old.room!==p.room||old.service!==service))continue;
  const end=trainRiderWorld(cars,ride);
  const matches=old&&continuousRide(old.ride,ride)&&cars[old.ride.car]&&(!old.ride.gangway||cars[old.ride.gangway.to]);
  const start=matches?trainRiderWorld(cars,old.ride):end;
  const close=matches&&Math.hypot(end.x-start.x,end.y-start.y)<24;
  const anchor=close?blendPoint(start,end,alpha):end;
  const jumpHeight=close?blend(old.jumpHeight,p.jumpHeight||0,alpha):p.jumpHeight||0;
  const groundHeight=close?blend(old.groundHeight,p.groundHeight||0,alpha):p.groundHeight||0;
  const facing=ride.seat?cars[ride.car].a+(ride.facing||0):null;
  actors.set(p.id,{x:anchor.x,y:anchor.y,anchor,lift:20+anchor.z,jumpHeight,groundHeight,
   faceX:facing===null?p.faceX:Math.cos(facing),faceY:facing===null?p.faceY:Math.sin(facing)});
 }
 return {train,groups,distances,actors};
}

export function presentTrainActor(frame,actor){
 const pose=frame?.actors.get(actor.id);
 if(!pose)return actor;
 const {anchor,lift,...position}=pose;
 return {...actor,...position,trainRenderAnchor:anchor,trainVisualLift:lift};
}
