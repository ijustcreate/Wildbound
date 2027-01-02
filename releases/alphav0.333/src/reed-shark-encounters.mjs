import {reedSharkVisibleScale} from './reed-shark-data.mjs';
import {applyTimedStatus} from './timed-status.mjs';
import {nightWildAggro} from './night-wildlife.mjs';
import {damageDebug,traceDiskIntersection,traceHalfDisk} from './damage-range-debug.mjs';
import { REED_SHARK_HABITATS, REED_SHARKS_ENABLED, reedShark, reedSharkHabitat } from './reed-shark-data.mjs';
import { clearShot } from './navigation.mjs';
import { nearbyEnemyTrap, triggerEnemyTrap } from './enemy-traps.mjs';
import { wildLandsSurfaceAt } from './wild-lands-world.mjs';
import { waterAt } from './environment.mjs';

const formation = [[0,0],[-32,-25],[-32,25],[-61,-8],[-65,34],[-63,-36]];
const wakeDistance = 720, respawnSeconds = 480;
const noticeDistance = 94, pursuitDistance = 215, leashBeyondField = 176;
const gap = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

export function wakeReedSharks(g,t,anchors,live,active,spawn,maxLive){
 if(!REED_SHARKS_ENABLED)return;
 const room=t.design.activeRoom||null;
 for(const field of REED_SHARK_HABITATS){
  if(field.room!==room||!anchors.some(p=>gap(p,field)<wakeDistance))continue;
  const plan={key:'reed-shark:'+field.id,biome:room||'forest'};
  const pending=Array.from({length:field.count},(_,i)=>{
   const key=plan.key+':'+i, record=t.wildBiomeSpawns?.[key];
   return {i,key,record};
  }).filter(({key,record})=>!active.has(key)&&(record?.defeatedAt==null||t.time-record.defeatedAt>=respawnSeconds));
  if(!pending.length||pending.length+live.length>maxLive)continue;
  const radius=reedShark(field.kind).radius;
  const points=pending.map(({i,record})=>{
   const [dx,dy]=formation[i];
   return record?.home??{x:field.x+36+dx,y:field.y+dy};
  });
  if(points.some(p=>wildLandsSurfaceAt(t.design,p.x,p.y)!=='grass'||g.blocked(p.x,p.y,radius)||anchors.some(a=>gap(a,p)<24)))continue;
  for(const [index,{i,key,record}] of pending.entries()){
   const leader=i===0&&field.count>1;
   const enemy=spawn(g,plan,{kind:field.kind,key},points[index],record,leader?1.2:1);
   if(!enemy)continue;
   Object.assign(enemy,{reedSharkField:field.id,reedSharkSlot:i,reedSharkLeader:leader,faceX:1,faceY:0});
   enemy.name=reedShark(field.kind).name+(leader?' Matriarch':'');
   if(leader)enemy.sex='female';
   if(record?.defeatedAt!=null)delete t.wildBiomeSpawns[key];
   active.add(key);live.push(enemy);
  }
 }
}

function distanceBeyondField(field,point){
 return Math.hypot(Math.max(0,Math.abs(point.x-field.x)-field.w/2),
  Math.max(0,Math.abs(point.y-field.y)-field.h/2));
}

export function reedSharkTargets(g,e,targets){
 const field=reedSharkHabitat(e.reedSharkField);
 if(e.reedSharkReturning||e.reedSharkRearmAt>g.time)return [];
 if(field&&distanceBeyondField(field,e)>=leashBeyondField)return [];
 const withinLeash=p=>!field||distanceBeyondField(field,p)<leashBeyondField;
 const retaliating=e.wildRetaliation?.until>g.time?e.wildRetaliation.owner:null;
 for(const id of [retaliating,e.reedSharkTarget]){
  if(id==null)continue;
  const p=targets.find(p=>p.id===id);
  if(p&&withinLeash(p)&&gap(e,p)<pursuitDistance*nightWildAggro(g,e))return [p];
 }
 if(field&&e.reedSharkTarget!=null)return [];
 // An idle shark can notice someone on its verge. The longer leash only
 // applies after the shark notices a target or takes a hit.
 return targets.filter(p=>gap(e,p)<noticeDistance*nightWildAggro(g,e)&&(!field||distanceBeyondField(field,p)<34));
}

function move(g,e,target,speed,dt,detour=false){
 const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy);
 if(d<1.5)return;
 e.faceX=dx/d;e.faceY=dy/d;
 const step=Math.min(speed*dt,d),mx=e.faceX*step,my=e.faceY*step;
 e.moving=!!g.moveActor(e,mx,my);
 if(e.moving||!detour)return;
 const first=e.id%2?1:-1;
 for(const side of [first,-first]){
  const x=mx*.65-my*.76*side,y=my*.65+mx*.76*side;
  if(g.moveActor(e,x,y)){e.faceX=x/step;e.faceY=y/step;e.moving=true;break;}
 }
}
function patrolPoint(g,e,field){
 const time=(g.trainTest.time||0)*(field.count===1?.22:.27);
 const sin=Math.sin(time),cos=Math.cos(time);
 const [dx,dy]=formation[e.reedSharkSlot]||formation[0];
 const fore=field.count===1?0:dx+28,side=dy*.82;
 return {x:field.x+sin*field.w*.26+cos*fore+sin*side,
  y:field.y+cos*field.h*.17+(-sin*fore+cos*side)*.76};
}

function clearPounce(e){
 delete e.reedPounce;
 delete e.poseTime;
 e.jumpHeight=0;
}

function beginPounce(e,target,info,distance){
 const dx=target.x-e.x,dy=target.y-e.y;
 const travel=Math.min(info.radius+48,Math.max(5,distance-11));
 const faceX=distance?dx/distance:e.faceX||0;
 const faceY=distance?dy/distance:e.faceY??1;
 const windup=info.style==='white'?.64:.48;
 const recovery=info.style==='white'?.9:.65;
 e.reedPounce={x:e.x+faceX*travel,y:e.y+faceY*travel,travel,radius:info.radius+18,windup,recovery,
  duration:.42,elapsed:0,height:Math.round(info.size*.47)};
 Object.assign(e,{state:'windup',timer:windup,faceX,faceY,poseTime:0});
}

function tickPounce(g,e,targets,dt){
 const leap=e.reedPounce;
 if(e.state==='windup'){
  e.timer-=dt;
  e.poseTime=Math.min(1,1-e.timer/leap.windup);
  if(e.timer>0)return;
  e.state='charge';
  e.poseTime=0;
  return;
 }
 const elapsed=Math.min(leap.duration,leap.elapsed+dt);
 const step=(elapsed-leap.elapsed)*leap.travel/leap.duration;
 const progress=elapsed/leap.duration;
 e.jumpHeight=Math.sin(Math.PI*progress)*leap.height;
 e.poseTime=progress;
 leap.elapsed=elapsed;
 const moved=g.moveActor(e,e.faceX*step,e.faceY*step);
 e.moving=moved>0;
 if(progress<1&&moved>0)return;
 e.jumpHeight=0;
 e.moving=false;
 e.state='recover';
 e.timer=leap.recovery;
 e.cooldown=1.6;
 e.poseTime=0;
 if(damageDebug.enemy)traceDiskIntersection(g,'enemy',leap.x,leap.y,leap.radius,e.x,e.y,leap.radius,'Shark leap • disk intersection',e);
 for(const target of targets){
  if(gap(leap,target)<=leap.radius&&gap(e,target)<=leap.radius&&
     (target.jumpHeight||0)<16&&clearShot(g,e,target)){
   g.hurt(target,e.damage,e);
   break;
  }
 }
}

export function tickReedShark(g,e,targets,dt){
 const info=reedShark(e.kind);
 if(!info)return;
 if(e.hp<=0||e.reedPounce&&!['windup','charge','recover'].includes(e.state))clearPounce(e);
 if(e.hp<=0)return;
 e.moving=false;
 e.walking=false;
 e.swimming=!e.jumpHeight&&waterAt(g,e.x,e.y)==='water';
 for(const key of ['flash','attack','frozen','stun','sleeping','rooted','cooldown'])e[key]=Math.max(0,(e[key]||0)-dt);
 const field=reedSharkHabitat(e.reedSharkField);
 if(e.frozen||e.stun||e.sleeping){
  if(e.state==='windup'||e.state==='charge'){
   clearPounce(e);e.state='recover';e.timer=.42;delete e.reedBiteTarget;
  }
  return;
 }
 if(e.state==='snared'||e.state==='recover'){
  e.timer-=dt;
  if(e.reedPounce)e.poseTime=Math.min(1,1-e.timer/e.reedPounce.recovery);
  else if(e.attack>0)e.poseTime=.65+(1-e.attack/.28)*.35;
  else delete e.poseTime;
  if(e.timer<=0){e.state='idle';clearPounce(e);delete e.reedBiteTarget;}
  return;
 }
 const trap=nearbyEnemyTrap(g,e);
 if(trap){triggerEnemyTrap(g,e,trap);clearPounce(e);delete e.reedBiteTarget;return;}
 const slow=g.traps?.some(t=>t.variant==='slow'&&t.life>0&&gap(t,e)<30);
 if(slow)applyTimedStatus(e,'rooted',.45,true);
 if(e.reedPounce&&e.state==='charge'){tickPounce(g,e,targets,dt);return;}
 const target=targets.reduce((best,p)=>!best||gap(e,p)<gap(e,best)?p:best,null);
 const reach=info.radius+24;
 if(field&&(e.reedSharkReturning||distanceBeyondField(field,e)>=leashBeyondField||e.reedSharkTarget!=null&&!target)){
  e.reedSharkReturning=true;
  e.state='returning';e.attack=0;e.walking=true;
  clearPounce(e);
  delete e.reedBiteTarget;delete e.reedSharkTarget;delete e.wildRetaliation;
  const home={x:e.homeX??field.x,y:e.homeY??field.y};
  if(gap(e,home)>12){move(g,e,home,e.speed*(e.rooted?.24:.82),dt,true);return;}
  delete e.reedSharkReturning;
  e.reedSharkRearmAt=g.time+.8;e.state='patrol';
  return;
 }
 if(target)e.reedSharkTarget=target.id;
 if(e.reedPounce&&e.state==='windup'){
  if(e.rooted){clearPounce(e);e.state='recover';e.timer=.42;return;}
  tickPounce(g,e,targets,dt);return;
 }
 if(e.state==='windup'){
  e.timer-=dt;
  if(e.timer>0){e.poseTime=(1-e.timer/(e.reedBiteWindup||.48))*.48;return;}
  const p=targets.find(p=>p.id===e.reedBiteTarget);
  if(damageDebug.enemy)traceHalfDisk(g,'enemy',e.x,e.y,reach+9,e.faceX,e.faceY,-2,'Shark bite',e);
  if(p&&gap(e,p)<reach+9&&((p.x-e.x)*e.faceX+(p.y-e.y)*e.faceY)>-2&&(p.jumpHeight||0)<16&&clearShot(g,e,p)){
   g.hurt(p,e.damage,e);
  }
  e.state='recover';e.timer=info.style==='white'?.92:.68;e.attack=.28;e.cooldown=1.6;e.poseTime=.65;
  delete e.reedBiteTarget;
  return;
 }
 delete e.poseTime;
 const distance=target?gap(e,target):Infinity;
 if(distance<=reach+22&&!e.swimming&&!e.rooted&&e.cooldown<=0&&clearShot(g,e,target)){
  beginPounce(e,target,info,distance);
  return;
 }
 if(distance<=reach&&e.cooldown<=0&&clearShot(g,e,target)){
  const dx=target.x-e.x,dy=target.y-e.y,d=distance||1;
  Object.assign(e,{faceX:dx/d,faceY:dy/d,state:'windup',reedBiteTarget:target.id,
   reedBiteWindup:info.style==='white'?.72:.48});
  e.timer=e.reedBiteWindup;e.poseTime=0;
  return;
 }
 if(target&&gap(e,target)>reach-2){
  e.state='hunt';
  move(g,e,target,e.speed*(e.rooted?.28:1),dt,true);
 }else if(field&&!target){
  e.state='patrol';e.walking=true;
  move(g,e,patrolPoint(g,e,field),e.speed*(e.rooted?.19:.61),dt);
 }else e.state='idle';
}

export function reedSharkScale(e){
 return (reedShark(e.kind)?.size||43)*(e.reedSharkLeader?1.15:1)*reedSharkVisibleScale(e.kind);
}
