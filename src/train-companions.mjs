import {trainSideDoorSpans} from './train-design.mjs';
import {nativeCompartmentAisle} from './train-interior.mjs';
import {trainGangwayEnds,trainLocal,trainRiderWorld,trainWorld} from './train-track.mjs';
import {navigateEnemy} from './navigation.mjs';
import {beholderPetFlies} from './beholder-pet-flight.mjs';

const SIZE=4;
const navCache=new WeakMap(), routes=new WeakMap(), approaches=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sameSide=(a,b)=>Math.sign(a)===Math.sign(b);
const limit=(v,min,max)=>Math.max(min,Math.min(max,v));

export function clearTrainCompanion(pet){
 if(pet.trainRide||pet.trainPetHop){pet.jumpHeight=0;pet.jumpVelocity=0;pet.groundHeight=0;}
 delete pet.trainRide;
 delete pet.trainPetHop;
 delete pet.trainVisualLift;
 approaches.delete(pet);
 routes.delete(pet);
}

function lineOpen(blocked,a,b){
 const count=Math.max(1,Math.ceil(distance(a,b)));
 for(let i=1;i<=count;i++){
  const t=i/count;
  if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;
 }
 return true;
}

function carGrid(t,car,blocked){
 let entry=navCache.get(t);
 if(!entry||entry.design!==t.design){entry={design:t.design,cars:new Map()};navCache.set(t,entry);}
 const doorState=Object.entries(t.doors).filter(([id])=>id.startsWith(car.id+':')).map(([id,open])=>id+open).join('|');
 const saved=entry.cars.get(car.id);
 if(saved?.doorState===doorState)return saved;
 const cols=Math.floor(car.length/SIZE)+1,rows=Math.floor(car.width/SIZE)+1;
 const left=-Math.floor(cols/2)*SIZE,top=-Math.floor(rows/2)*SIZE;
 const cell=(x,y)=>limit(Math.round((x-left)/SIZE),0,cols-1)+limit(Math.round((y-top)/SIZE),0,rows-1)*cols;
 const points=Array.from({length:cols*rows},(_,i)=>({x:left+(i%cols)*SIZE,y:top+Math.floor(i/cols)*SIZE}));
 const open=Uint8Array.from(points,p=>!blocked(p.x,p.y));
 const result={doorState,cols,rows,points,open,cell};
 entry.cars.set(car.id,result);
 return result;
}

function pathTo(grid,from,goal,blocked){
 const {cols,rows,cell,points,open}=grid,start=cell(from.x,from.y);
 const nearby=[start,start-1,start+1,start-cols,start+cols,start-cols-1,start-cols+1,start+cols-1,start+cols+1];
 const valid=nearby.filter(i=>open[i]&&distance(from,points[i])<10&&lineOpen(blocked,from,points[i]));
 if(!valid.length)return [];
 const parents=new Int32Array(open.length).fill(-2),queue=[];
 for(const i of valid){parents[i]=-1;queue.push(i);}
 let closest=valid[0],best=distance(points[closest],goal);
 for(let i=0;i<queue.length;i++){
  const id=queue[i],at=points[id],score=distance(at,goal);
  if(score<best){closest=id;best=score;}
  if(score<=SIZE&&lineOpen(blocked,at,goal)){
   const path=[goal];
   for(let j=id;j>=0;j=parents[j])path.push(points[j]);
   return path.reverse();
  }
  const x=id%cols,y=Math.floor(id/cols);
  const next=[x>0?id-1:-1,x+1<cols?id+1:-1,y>0?id-cols:-1,y+1<rows?id+cols:-1];
  for(const n of next){
   if(!open[n]||parents[n]!==-2)continue;
   if(blocked((at.x+points[n].x)/2,(at.y+points[n].y)/2))continue;
   parents[n]=id;queue.push(n);
  }
 }
 const path=[];
 for(let j=closest;j>=0;j=parents[j])path.push(points[j]);
 return path.reverse();
}

function walkCabin(t,car,pet,target,dt,blocked){
 const ride=pet.trainRide,from={x:ride.x,y:ride.y};
 if(distance(from,target)<1)return false;
 const stepToward=goal=>{
  const d=distance(from,goal),stride=Math.min(d,Math.min(140,pet.speed||120)*dt);
  if(d<=.01)return null;
  const q={x:ride.x+(goal.x-ride.x)*stride/d,y:ride.y+(goal.y-ride.y)*stride/d};
  return lineOpen(blocked,from,q)?q:null;
 };
 let next=lineOpen(blocked,from,target)?stepToward(target):null;
 if(!next){
  const grid=carGrid(t,car,blocked);
  let route=routes.get(pet);
  if(!route||route.grid!==grid||distance(route.target,target)>9||t.time>=route.until){
   route={grid,target,until:t.time+.65,path:pathTo(grid,from,target,blocked)};
   routes.set(pet,route);
  }
  while(route.path.length&&distance(from,route.path[0])<1)route.path.shift();
  const path=route.path;
  if(!path.length)return false;
  for(let index=Math.min(6,path.length-1);index>=0;index--){
   if(!lineOpen(blocked,from,path[index]))continue;
   next=stepToward(path[index]);
   if(next){if(distance(next,path[index])<.01)path.splice(0,index+1);break;}
  }
 }else routes.delete(pet);
 if(!next)return false;
 Object.assign(ride,next);
 const a=trainWorld(car,from.x,from.y),b=trainWorld(car,next.x,next.y);
 pace(pet,a,b,dt);
 return true;
}

function pace(pet,from,to,dt){
 const delta=distance(from,to);
 if(delta<=.01)return;
 pet.moving=true;
 pet.locomotionSpeed=delta/Math.max(.001,dt);
 pet.step=(pet.step||0)+delta*.13;
 pet.faceX=(to.x-from.x)/delta;
 pet.faceY=(to.y-from.y)/delta;
}

function doors(car,blocked){
 return trainSideDoorSpans(car).flatMap(({min,max})=>[-1,1].flatMap(side=>{
  const x=(min+max)/2, inside=side*(car.width/2-13),edge=side*(car.width/2),outside=side*(car.width/2+13);
  return lineOpen(blocked,{x,y:edge},{x,y:inside})?[{x,inside,outside}]:[];
 }));
}

function startHop(pet,car,door,exit){
 const onTrain=pet.trainRide;
 pet.trainPetHop={car:car.index,x:door.x,from:exit?onTrain.y:door.outside,to:exit?door.outside:door.inside,exit,time:0};
 routes.delete(pet);
 approaches.delete(pet);
}

function doorBusy(companions,pet,car,door){
 return companions.some(other=>other!==pet&&other.trainPetHop?.car===car.index&&
  Math.abs(other.trainPetHop.x-door.x)<11&&sameSide(other.trainPetHop.from,door.outside));
}

function finishHop(g,pet,cars,dt){
 const hop=pet.trainPetHop,car=cars[hop.car];
 const p=Math.min(1,(hop.time+=dt)/.3),y=hop.from+(hop.to-hop.from)*p;
 hop.progress=p;
 const point=trainWorld(car,hop.x,y),height=20+car.z;
 const previous=trainWorld(car,hop.x,hop.from+(hop.to-hop.from)*Math.max(0,p-dt/.3));
 Object.assign(pet,{x:point.x,y:point.y,jumpHeight:Math.max(.01,(hop.exit?1-p:p)*height+Math.sin(Math.PI*p)*17),groundHeight:0});
 if(hop.exit)delete pet.trainRide;
 pace(pet,previous,point,dt);
 if(p>=1){
  delete pet.trainPetHop;
  pet.jumpHeight=0;pet.jumpVelocity=0;
  if(!hop.exit||g.blocked(point.x,point.y,7,false,false,false,0)){
   const y=hop.exit?hop.from:hop.to,land=trainWorld(car,hop.x,y);
   Object.assign(pet,{x:land.x,y:land.y,trainRide:{car:car.index,x:hop.x,y},trainVisualLift:height});
  }
  else delete pet.trainVisualLift;
 }
}

function enterCar(g,owner,pet,car,dt,possible,companions){
 const t=g.trainTest,local=trainLocal(car,pet),old=approaches.get(pet);
 // Favor a door on the pet's current side. Otherwise the exterior hull
 // becomes a shortcut to a door it could never reach on foot.
 const flying=beholderPetFlies(pet)||pet.kind==='bat'||!!pet.owlVariant;
 const clear=possible.filter(d=>{
  const p=trainWorld(car,d.x,d.outside);
  return !g.blocked(p.x,p.y,7,flying,false,false,0);
 });
 const door=(clear.length?clear:possible).reduce((best,next)=>{
  const score=d=>Math.hypot(d.x-local.x,d.outside-local.y)+(sameSide(d.outside,local.y)?0:car.width);
  return !best||score(next)<score(best)?next:best;
 },null);
 const landing=trainWorld(car,door.x,door.outside);
 const delay=old?.owner===owner.id?old.delay+dt:dt;
 approaches.set(pet,{owner:owner.id,delay});
 if(!Number.isFinite(pet.x)||!Number.isFinite(pet.y)||delay>1.4&&t.speed>Math.min(130,pet.speed*.8)&&distance(pet,landing)>280){
  // A restored or outrun companion boards once at a clear door. After
  // attaching, all movement belongs to the coach, including during turns.
  pet.trainRide={car:car.index,x:door.x,y:door.inside};
  approaches.delete(pet);
  return;
 }
 if(doorBusy(companions,pet,car,door)&&distance(pet,landing)<28)return;
 if(distance(pet,landing)<=7&&clear.length){
  startHop(pet,car,door,false);
  return;
 }
 const from={x:pet.x,y:pet.y};
 navigateEnemy(g,pet,landing,dt);
 pace(pet,from,pet,dt);
}

function changeCar(t,pet,car,cars,destination,dt,blocked,collider,companions){
 const ride=pet.trainRide,direction=destination<car.index?1:-1,next=cars[car.index-direction];
 if(!next)return;
 const occupied=companions.some(other=>{
  const otherRide=other.trainRide;
  return other!==pet&&otherRide?.gangway&&
   (otherRide.car===car.index&&otherRide.gangway.to===next.index||otherRide.car===next.index&&otherRide.gangway.to===car.index);
 });
 const to={x:direction*(car.length/2-(occupied?44:14)),y:0},entry={x:-direction*(next.length/2-14),y:0};
 if(collider(next,entry.x,entry.y))return;
 walkCabin(t,car,pet,to,dt,blocked);
 if(!occupied&&distance(ride,to)<1.5){Object.assign(ride,to);ride.gangway={to:next.index,direction,progress:0};routes.delete(pet);}
}

function followGangway(pet,cars,dt){
 const ride=pet.trainRide,gap=ride.gangway,[a,b]=trainGangwayEnds(cars,ride),before=trainRiderWorld(cars,ride);
 gap.progress=Math.min(1,gap.progress+Math.min(140,pet.speed||120)*dt/Math.max(1,distance(a,b)));
 if(gap.progress>=1){ride.car=gap.to;ride.x=-gap.direction*(cars[ride.car].length/2-14);delete ride.gangway;}
 pace(pet,before,trainRiderWorld(cars,ride),dt);
}

function leaveCar(g,owner,pet,car,cars,dt,blocked,collider,companions){
 const ride=pet.trainRide,t=g.trainTest;
 const landings=doors(car,(x,y)=>collider(car,x,y)).filter(door=>{
  return [0,.16,.32].every(time=>{
   const p=trainWorld(car,door.x+t.speed*time,door.outside);
   return !g.blocked(p.x,p.y,7,beholderPetFlies(pet),false,false,0);
  });
 });
 if(!landings.length){
  const nearest=cars.filter(c=>trainSideDoorSpans(c).length&&c!==car).sort((a,b)=>distance(a,owner)-distance(b,owner))[0];
  if(nearest)changeCar(t,pet,car,cars,nearest.index,dt,blocked,collider,companions);
  return;
 }
 const door=landings.reduce((best,next)=>{
  const cost=d=>distance(ride,{x:d.x,y:d.inside})+distance(owner,trainWorld(car,d.x,d.outside))*.72;
  return !best||cost(next)<cost(best)?next:best;
 },null);
 walkCabin(g.trainTest,car,pet,{x:door.x,y:door.inside},dt,blocked);
 if(distance(ride,{x:door.x,y:door.inside})<1.5&&!doorBusy(companions,pet,car,door))startHop(pet,car,door,true);
}

export function moveTrainCompanion(g,owner,pet,cars,dt,collider,companions=[]){
 const t=g.trainTest,rider=owner.trainRide,ride=pet.trainRide,hop=pet.trainPetHop;
 if(t.derailed||t.design.activeRoom||owner.room||owner.pirateRide||owner.vehicleId){
  if(ride||hop){clearTrainCompanion(pet);pet.jumpHeight=0;pet.groundHeight=0;}
  return false;
 }
 if(!ride&&!hop&&!rider){approaches.delete(pet);return false;}
 const car=cars[ride?.car??hop?.car??rider?.car];
 if(!car){clearTrainCompanion(pet);return false;}
 const blocked=(x,y)=>Math.abs(y)>car.width/2-7||collider(car,x,y);
 pet.animationAction=null;pet.roostHeight=0;pet.moving=false;pet.locomotionSpeed=0;pet.pvpTarget=null;
 if(hop)finishHop(g,pet,cars,dt);
 else if(!ride&&rider&&pet.hp>0){
  for(const candidate of [car,...cars.filter(c=>c!==car).sort((a,b)=>Math.abs(a.index-car.index)-Math.abs(b.index-car.index))]){
   const available=doors(candidate,(x,y)=>collider(candidate,x,y));
   if(available.length){enterCar(g,owner,pet,candidate,dt,available,companions);break;}
  }
 }
 else if(ride&&pet.hp>0){
  if(ride.gangway)followGangway(pet,cars,dt);
  else if(!rider)leaveCar(g,owner,pet,car,cars,dt,blocked,collider,companions);
  else if(rider.car!==ride.car)changeCar(t,pet,car,cars,rider.car,dt,blocked,collider,companions);
  else {
   const face=owner.faceX*Math.cos(car.a)+owner.faceY*Math.sin(car.a);
   const trail=pet.kind==='scooby_doo'?(owner.hunterPet&&owner.ritualPet?82:owner.hunterPet||owner.ritualPet?53:24):pet.ritualPet&&owner.hunterPet?51:22;
   const preferred=rider.x-(face>=0?trail:-trail),fallback=rider.x+(face>=0?trail:-trail);
   const aisle=nativeCompartmentAisle(t.design,car), row=aisle?.center??0;
   const occupied=companions.filter(other=>other!==pet&&other.owner===owner.id&&other.trainRide?.car===ride.car);
   const target=[{x:preferred,y:rider.y},{x:fallback,y:rider.y},
    {x:rider.x,y:rider.y-trail},{x:rider.x,y:rider.y+trail},
    {x:preferred,y:row},{x:fallback,y:row},{x:rider.x,y:row}].find(q=>!blocked(q.x,q.y)&&occupied.every(other=>distance(q,other.trainRide)>=20));
   if(target)walkCabin(t,car,pet,target,dt,blocked);
  }
 }
 if(pet.trainRide&&!pet.trainPetHop){
  const p=trainRiderWorld(cars,pet.trainRide);
  Object.assign(pet,{x:p.x,y:p.y,trainVisualLift:20+p.z,swimming:false,underBridge:false,jumpHeight:0,groundHeight:0});
 }
 return !!(pet.trainRide||pet.trainPetHop||rider&&pet.hp>0);
}
