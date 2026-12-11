import {expeditionRoom} from './expedition-player-layers.mjs';
import {expeditionCompanionsFor,isFlyingOwl} from './expedition-companions.mjs';
import {clearTrainCompanion} from './train-companions.mjs';
import {planWildGroundArrivals} from './wrong-turn-travel.mjs';

const exits=new WeakMap();
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const between=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

export function captureFlooCompanions(g,travellers){
 return travellers.map(owner=>({owner,pets:expeditionCompanionsFor(g,owner).filter(pet=>!pet.controlledBy)}));
}

function hearthExitPath(g,hearth){
 // The kitchen barrels and observatory telescope interrupt the center aisle.
 const offsets=hearth.id==='castle-greyhaven'?[[0,10],[38,10],[40.5,16]]:
  hearth.room==='hogwarts-floor-3'?[[0,10],[-7,20],[-17,30],[-19,55],[-13,62],[6,78]]:
   [[0,10]];
 const path=[[0,4],...offsets].map(([x,y])=>({x:hearth.x+x,y:hearth.y+y}));
 if(path.length===2){
  const point={x:hearth.x,y:hearth.y+22};
  if(walkableFrom(g,path.at(-1),point))path.push(point);
 }
 return path;
}

function walkableFrom(g,start,point){
 const count=Math.max(1,Math.ceil(distance(start,point)/.5));
 for(let i=1;i<=count;i++){
  const sample=between(start,point,i/count);
  if(g.blocked(sample.x,sample.y,9,false,false,false,0,0,false,sample))return false;
 }
 return true;
}

function localExitRoutes(g,threshold,step){
 const range=156,dirs=[[0,1],[1,0],[-1,0],[0,-1]],key=point=>point.x+','+point.y;
 const accepted=new Map();
 let reachable;
 function nearbyFloor(){
  const floor=[threshold],visited=new Set([key(threshold)]);
  for(const from of floor) for(const [dx,dy] of dirs){
   const point={x:from.x+dx*step,y:from.y+dy*step,parent:from};
   if(visited.has(key(point))||distance(threshold,point)>range||!walkableFrom(g,from,point))continue;
   visited.add(key(point));
   floor.push(point);
  }
  return floor;
 }
 return point=>{
  const id=key(point);
  if(accepted.has(id))return accepted.get(id);
  if(walkableFrom(g,threshold,point)){
   accepted.set(id,[point]);
   return [point];
  }
  reachable??=nearbyFloor();
  const next=reachable.find(cell=>distance(cell,point)<step*1.6&&walkableFrom(g,cell,point));
  if(!next){accepted.set(id,null);return null;}
  const route=[point];
  for(let node=next;node.parent;node=node.parent)route.unshift({x:node.x,y:node.y});
  const path=[];
  for(let from=threshold,i=0;i<route.length;){
   let end=route.length-1;
   while(end>i&&!walkableFrom(g,from,route[end]))end--;
   from=route[end];
   path.push(from);
   i=end+1;
  }
  accepted.set(id,path);
  return path;
 };
}

function placePet(pet,point){
 clearTrainCompanion(pet);
 Object.assign(pet,point,{room:null,groundHeight:0,jumpHeight:0,jumpVelocity:0,roostHeight:0,swimming:false,
  hidden:false,moving:false,attack:0,animationAction:null,poseTime:undefined,playerFrame:undefined});
 if(isFlyingOwl(pet)) Object.assign(pet,{owlHeight:0,owlPhase:'perch',owlPhaseTime:0,callLift:0});
}

export function releaseFlooCompanions(g,hearth,cohorts){
 const runtime=g.trainTest,room=hearth.room||null;
 const hearthPath=hearthExitPath(g,hearth),threshold=hearthPath.at(-1);
 const routeTo=localExitRoutes(g,threshold,hearth.id==='castle-greyhaven'?8:12);
 const occupied=[];
 let nextStart=runtime.time+.2;
 for(const {owner,pets} of cohorts){
  if(!pets.length)continue;
  const ownerPoint={x:owner.x,y:owner.y};
  const anchor={x:owner.x,y:Math.max(owner.y,threshold.y)};
  const accept=point=>(point.y>=threshold.y||Math.abs(point.x-hearth.x)>=32)&&routeTo(point);
  const points=planWildGroundArrivals(g,room,anchor,pets,144,{occupied,accept,allowPartial:true});
  for(const [i,pet] of pets.entries()){
   const end=points?.[i]||ownerPoint;
   occupied.push(end);
   const route=routeTo(end);
   const path=[...hearthPath,...(route||[])].filter((point,j,all)=>!j||distance(point,all[j-1])>.1);
   const before=path.at(-2),last=path.at(-1);
   placePet(pet,end);
   pet.faceX=last.x-before.x;
   pet.faceY=last.y-before.y;
   const length=path.slice(1).reduce((total,point,j)=>total+distance(path[j],point),0);
   const duration=Math.max(.32,length/205);
   const finish=nextStart+duration;
   exits.set(pet,{runtime,room,owner,path,length,start:nextStart,finish});
   nextStart+=.195;
   if(runtime.flooGlow?.id===hearth.id)runtime.flooGlow.until=Math.max(runtime.flooGlow.until,finish+.12);
  }
 }
}

function activeExit(g,pet){
 const exit=exits.get(pet);
 if(!exit||exit.runtime!==g.trainTest)return null;
 const {owner,room}=exit;
 if(owner.room||owner.trainRide||owner.hp<=0||pet.controlledBy||
    expeditionRoom(g,owner)!==room||exit.runtime.time>=exit.finish){
  exits.delete(pet);
  return null;
 }
 return exit;
}

export function tickFlooCompanion(g,owner,pet){
 return activeExit(g,pet)?.owner===owner;
}

export function flooCompanionPose(g,pet){
 const exit=activeExit(g,pet);
 if(!exit)return null;
 const {runtime,room,path,length,start,finish}=exit;
 if(runtime.time<start)return {room,phase:'waiting',actor:{...pet,...path[0]}};
 const progress=(runtime.time-start)/(finish-start);
 let remaining=progress*length;
 let from=path[0],to=path.at(-1);
 for(const point of path.slice(1)){
  to=point;
  const leg=distance(from,to);
  if(remaining<=leg)break;
  remaining-=leg;
  from=to;
 }
 const point=between(from,to,Math.min(1,remaining/(distance(from,to)||1)));
 const actor={...pet,...point,faceX:to.x-from.x,faceY:to.y-from.y,moving:pet.hp>0,
  step:(pet.step||0)+progress*length*.14,locomotionSpeed:length/(finish-start)};
 if(isFlyingOwl(pet))Object.assign(actor,{owlHeight:Math.sin(Math.PI*progress)*18,
  owlPhase:progress<.2?'takeoff':progress>.72?'landing':'fly',owlPhaseTime:runtime.time-start});
 return {room,phase:'emerging',actor};
}
