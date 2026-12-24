
import {wildHomestead,wildHomesteadBoardTable} from './wild-homestead-layout.mjs';
import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {waterAt} from './environment.mjs';
import {findPath,segmentOpen,collisionOffset,actorRadius} from './navigation.mjs';
import {setHouseDoorOpen} from './house-door-motion.mjs';
import {crowdSteering} from './enemy-systems.mjs';

export const KITCHEN_MONKEY_CARD='wild-12';
const INITIAL=8, CAP=12, INTERVAL=5;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(p,b,margin=0)=>p.x>=b.x+margin&&p.x<=b.x+b.w-margin&&p.y>=b.y+margin&&p.y<=b.y+b.h-margin;
const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
const traversable=d=>d.kind==='door'&&!d.destroyed&&!d.locked&&!d.sealed&&!d.requiresKey;
const houseOf=g=>!g.trainTest?.design?.activeRoom&&wildHomestead(g.trainTest?.design);
const roomOf=h=>h?.rooms?.find(r=>/kitchen/i.test(r.name||''));
function kitchenZone(h){
 const room=roomOf(h);if(!room)return null;
 const floor=h.floorZones?.find(r=>r.material==='checker'&&inside(room,r))||
  h.floorZones?.find(r=>inside(room,r))||{x:room.x-124,y:room.y-128,w:248,h:192};
 return floor;
}
const dry=(g,p,r=10)=>!['water','shallow','quicksand'].includes(waterAt(g,p.x,p.y))&&!g.blocked(p.x,p.y,r,false,false,false,0);
const free=(g,p,chosen=[])=>dry(g,p)&&[
 ...g.players.filter(a=>a.hp>0),...g.enemies.filter(a=>a.hp>0),...chosen
].every(a=>distance(a,p)>=22);
export function kitchenMonkeySpots(g,count=INITIAL,chosen=[]){
 const h=houseOf(g),zone=kitchenZone(h);if(!zone)return [];
 const points=[];
 for(let y=zone.y+16;y<=zone.y+zone.h-16;y+=16)for(let x=zone.x+16;x<=zone.x+zone.w-16;x+=16){
  const p={x,y};if(h.floors.some(f=>inside(p,f,12))&&free(g,p,chosen))points.push(p);
 }
 const result=[];
 while(result.length<count&&points.length){
  const anchors=[...chosen,...result];
  points.sort((a,b)=>anchors.length?Math.min(...anchors.map(p=>distance(b,p)))-Math.min(...anchors.map(p=>distance(a,p))):distance(a,center(zone))-distance(b,center(zone)));
  const p=points.shift();if(result.every(a=>distance(a,p)>=22))result.push(p);
 }
 return result;
}
function exits(g){
 const h=houseOf(g),room=roomOf(h);if(!h||!room)return [];
 const result=[];
 for(const d of h.doors.filter(traversable)){
  const c=center(d),horizontal=d.w>d.h;
  for(const side of [-1,1]){
   const offset=(length)=>({x:c.x+(horizontal?0:side*length),y:c.y+(horizontal?side*length:0)});
   const outside=offset(44),insidePoint=offset(-44);
   if(h.floors.some(f=>inside(outside,f))||!h.floors.some(f=>inside(insidePoint,f)))continue;
   if(!dry(g,outside)||!dry(g,insidePoint))continue;
   result.push({door:d,inside:insidePoint,outside,offset});
  }
 }
 return result.sort((a,b)=>distance(a.inside,room)-distance(b.inside,room));
}
function releasePoint(g,exit){
 for(const depth of [98,126,154,182])for(const lateral of [0,-28,28,-54,54]){
  const p=exit.offset(depth);if(exit.door.w>exit.door.h)p.x+=lateral;else p.y+=lateral;
  if(!houseOf(g).floors.some(f=>inside(p,f,6))&&free(g,p))return p;
 }
 return null;
}
export function kitchenBananaSpots(g){
 const h=houseOf(g),room=roomOf(h);if(!h||!room)return [];
 const markers=[room,h.rooms.find(r=>/study/i.test(r.name))||h.rooms.at(-1),h.rooms.find(r=>/board|living/i.test(r.name))||h.rooms[1]];
 const spots=[],board=wildHomesteadBoardTable(g.trainTest.design);
 for(const marker of markers.filter(Boolean)){
  const candidates=[];
  for(let r=0;r<=120;r+=16)for(let i=0;i<(r?12:1);i++){
   const a=i*Math.PI/6,p={x:Math.round(marker.x+Math.cos(a)*r),y:Math.round(marker.y+Math.sin(a)*r)};
   if(h.floors.some(f=>inside(p,f,14))&&dry(g,p,12)&&(!board||distance(p,center(board))>90)&&spots.every(s=>distance(s,p)>76))candidates.push(p);
  }
  if(candidates.length)spots.push(candidates[0]);
 }
 return spots;
}
function spawn(g,q,point,incoming){
 const index=q.kitchenSerial??0,e=spawnBoardCardActor(g,'monkey',point,q.group,index);
 if(!e)return false;
 q.kitchenSerial=index+1;
 Object.assign(e,{kitchenMonkey:true,kitchenIncoming:incoming,kitchenReinforcement:incoming,
  boardCardMember:index,bananaTimer:.3+(index%4)*.35,cooldown:.35+(index%4)*.14});
 return true;
}
export function spawnKitchenMonkeys(g,q){
 if(!houseOf(g))return;
 const existing=g.enemies.filter(e=>e.group===q.group&&e.kind==='monkey');
 if(q.kitchenInitial==null){
  // Older saved cards had two monkeys. Adopt them once without cloning saved actors.
  q.kitchenInitial=existing.length;q.kitchenSerial=Math.max(0,...existing.map(e=>(e.boardCardMember??-1)+1));
  for(const e of existing)e.kitchenMonkey=true;
 }
 const n=INITIAL-q.kitchenInitial;
 for(const point of kitchenMonkeySpots(g,n,q.steps||[]))if(spawn(g,q,point,false))q.kitchenInitial++;
 q.kitchenNext??=q.time+INTERVAL;
}
export function tickKitchenMonkeys(g,q){
 if(q.done)return;
 if((q.kitchenInitial==null||q.kitchenInitial<INITIAL)&&q.time>=(q.kitchenRetry??0)){q.kitchenRetry=q.time+1;spawnKitchenMonkeys(g,q);}
 if(q.time<(q.kitchenNext??0))return;
 q.kitchenNext=q.time+INTERVAL;
 const active=g.enemies.filter(e=>e.group===q.group&&e.kitchenMonkey&&e.hp>0).length;
 if(active>=CAP)return;
 const exit=exits(g)[0];if(!exit)return;
 for(let i=0;i<Math.min(2,CAP-active);i++){
  const p=releasePoint(g,exit);
  if(p&&spawn(g,q,p,true))g.enemies.at(-1).kitchenEntry={...exit.inside};
 }
 g.persist?.();
}
function setFleeExit(g,e,exit){
 const goal=exit&&([154,126,98,185].map(exit.offset).find(p=>dry(g,p))||exit.outside);
 Object.assign(e,{kitchenExitGoal:goal,kitchenExitInside:exit?.inside,kitchenExitOutside:exit?.outside,
  kitchenExitDoor:exit?.door.id,kitchenExitPhase:'inside',kitchenExitLast:{x:e.x,y:e.y},kitchenExitRetryAt:g.time+2});
 routes.delete(e);
}
export function finishKitchenMonkeys(g,q){
 const h=houseOf(g),zone=kitchenZone(h),available=exits(g);
 for(const e of g.enemies)if(e.group===q.group&&e.kitchenMonkey&&e.hp>0){
  // Use the kitchen's actual exterior door for actors in that room; the
  // adjacent hallway door can be closer in straight-line distance but is
  // behind a solid partition. Else choose the nearest exterior approach.
  const exit=zone&&inside(e,zone)?available[0]:available.slice().sort((a,b)=>distance(e,a.inside)-distance(e,b.inside))[0];
  setFleeExit(g,e,exit);
  Object.assign(e,{kitchenFlee:true,kitchenIncoming:false,pendingBanana:null,throwTime:0,attack:0,speciesCombat:null,cooldown:99});
 }
 g.bananas=(g.bananas||[]).filter(b=>b.kitchenGroup!==q.group);
}
const routes=new WeakMap(),worlds=new WeakMap();
function navWorld(g,h){
 let w=worlds.get(g);
 if(!w||w.house!==h){
  w=Object.create(g);w.house=h;w.generatedEnvironment='house';w.mapMode='boundless';
  w.blocked=(x,y,r,fly,water,door,offset=0,z=0)=>{
   // Only path planning may sample openable regular doors. Movement remains native.
   const opened=door?h.doors.filter(d=>!d.open&&traversable(d)&&inside({x,y:y+offset},d,-r)): [];
   for(const d of opened)d.open=true;
   try{return g.blocked(x,y,r,fly,water,false,offset,z);}
   finally{for(const d of opened)d.open=false;}
  };
  worlds.set(g,w);
 }
 w.time=g.time;w.enemies=g.enemies;w.players=g.players;
 return w;
}
function openAlong(g,e,h,next){
 const r=actorRadius(e),offset=collisionOffset(g,e);
 for(const d of h.doors){
  if(d.open||!traversable(d)||distance({x:e.x,y:e.y+offset},center(d))>35)continue;
  const line=Array.from({length:9},(_,i)=>({x:e.x+(next.x-e.x)*i/8,y:e.y+offset+(next.y-e.y)*i/8}));
  if(!line.some(p=>inside(p,d,-r)))continue;
  setHouseDoorOpen(d,true,g.time);g.onSound?.('doorOpen',e);g.persist?.();
 }
}
export function navigateKitchenMonkey(g,e,target,dt){
 const h=houseOf(g);if(!h)return false;
 const r=actorRadius(e),off=collisionOffset(g,e),blocked=(x,y)=>g.blocked(x,y,r,false,false,false,off,e.jumpHeight||0,false,e);
 if(distance(e,target)<3){e.moving=false;return true;}
 let route=routes.get(e),now=g.time;
 let next=target;
 if(!segmentOpen(e,target,blocked,8)){
  if(!route||distance(route.goal,target)>24||now>=route.until){
   const path=findPath(navWorld(g,h),e,target);
   route={goal:{x:target.x,y:target.y},until:now+.9,path};routes.set(e,route);
  }
  while(route.path.length&&distance(e,route.path[0])<3)route.path.shift();
  next=route.path[0];
  if(!next){e.moving=false;return false;}
 }
 openAlong(g,e,h,next);
 const d=distance(e,next)||1,step=Math.min(d,e.speed*dt);
 e.faceX=(next.x-e.x)/d;e.faceY=(next.y-e.y)/d;e.state='hunt';
 const nearDoor=h.doors.some(d=>traversable(d)&&distance(e,center(d))<48);
 const steer=nearDoor?{x:e.faceX*step,y:e.faceY*step}:crowdSteering(g,e,e.faceX*step,e.faceY*step,r);
 return g.moveActor(e,steer.x,steer.y)>0;
}
export function tickKitchenDisposition(g,e,dt){
 if(!e.kitchenMonkey)return false;
 if(e.kitchenFlee){
  e.pendingBanana=null;e.throwTime=0;e.attack=0;
  const h=houseOf(g);
  if(!h){e.escaped=true;return true;}
  const outside=!h.floors.some(f=>inside(e,f));
  if(!e.kitchenExitGoal&&g.time>=(e.kitchenExitRetry??0)){
   e.kitchenExitRetry=g.time+1;
   const exit=exits(g)[0];
   if(exit){e.kitchenExitInside=exit.inside;e.kitchenExitOutside=exit.outside;e.kitchenExitGoal=[154,126,98].map(exit.offset).find(p=>dry(g,p))||exit.outside;}
  }
  if(!outside&&g.time>=(e.kitchenExitRetryAt??0)){
   const progressed=e.kitchenExitLast&&distance(e,e.kitchenExitLast)>14;
   if(!progressed){
    const options=exits(g).filter(exit=>exit.door.id!==e.kitchenExitDoor);
    const zone=kitchenZone(h);
    const alt=zone&&inside(e,zone)?options[0]:options.sort((a,b)=>distance(e,a.inside)-distance(e,b.inside))[0];
    if(alt)setFleeExit(g,e,alt);
   }
   e.kitchenExitLast={x:e.x,y:e.y};e.kitchenExitRetryAt=g.time+2;
  }
  const goal=e.kitchenExitGoal;if(!goal){e.moving=false;return true;}
  if(outside&&distance(e,goal)<24){e.escaped=true;return true;}
  if(outside)e.kitchenExitPhase='outside';
  else if(e.kitchenExitPhase==='inside'&&distance(e,e.kitchenExitInside||goal)<18)e.kitchenExitPhase='threshold';
  else if(e.kitchenExitPhase==='outside')e.kitchenExitPhase='threshold';
  const target=e.kitchenExitPhase==='inside'?(e.kitchenExitInside||goal):e.kitchenExitPhase==='threshold'?(e.kitchenExitOutside||goal):goal;
  e.kitchenFleeSince??=g.time;
  navigateKitchenMonkey(g,e,target,dt);
  if(g.time-e.kitchenFleeSince>30&&g.players.every(p=>distance(p,e)>650))e.escaped=true;
  return true;
 }
 if(e.kitchenIncoming&&e.kitchenEntry){
  const h=houseOf(g);
  if(h?.floors.some(f=>inside(e,f,8))){e.kitchenIncoming=false;return false;}
  navigateKitchenMonkey(g,e,e.kitchenEntry,dt);return true;
 }
 return false;
}

