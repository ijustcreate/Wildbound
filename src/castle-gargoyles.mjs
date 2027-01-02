import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {GREYHAVEN} from './wild-castle-site.mjs';
import {daylight,DAY_LENGTH} from './night-cycle.mjs';
import {spawnParticleEffect} from './particles.mjs';

// The tower collars are drawn above the ground anchors in the castle exterior.
export const GARGOYLE_PERCHES=Object.freeze(GREYHAVEN.towers.flatMap((tower,i)=>
 [-1,1].map(side=>Object.freeze({x:tower.x+side*27,y:tower.y,height:i<2?147:168,faceX:side*.7,faceY:1}))));
export function castleGargoyleDepth(e,depth){
 if(!e.castleGargoyle)return depth;
 const b=GREYHAVEN.castle;
 const overCastle=e.x>=b.left-55&&e.x<=b.right+55&&e.y>=b.top-55&&e.y<=b.bottom+55;
 return e.gargoylePhase==='perched'||overCastle&&e.impFlightHeight>100?Math.max(depth,b.bottom+4):depth;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const nightEpoch=g=>Math.floor(((g.sky?.elapsed||0)-270)/DAY_LENGTH);
const night=g=>daylight(g)<=.5;
const surface=g=>g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom;
const approach=(v,target,step)=>v<target?Math.min(target,v+step):Math.max(target,v-step);

export function makeCastleGargoyle(id,perch){
 return {id,kind:'imp',sprite:'imp',castleGargoyle:true,name:'Greyhaven gargoyle',
  faction:'enemy',x:perch.x,y:perch.y,homeX:perch.x,homeY:perch.y,perch,
  hp:95,maxHp:95,damage:16,speed:92,faceX:perch.faceX,faceY:perch.faceY,
  impFlightHeight:perch.height,gargoylePhase:'perched',state:'idle',
  ignoreBodySeparation:true,cooldown:0,flash:0,attack:0,step:0};
}
function phase(e,name){
 e.gargoylePhase=name;
 e.state=name==='perched'?'idle':name==='windup'?'windup':name==='strike'?'attack':'hunt';
 e.ignoreBodySeparation=name==='perched'||name==='falling';
}
function steer(g,e,to,dt,speed){
 const d=distance(e,to);
 if(d<.01){e.moving=false;return;}
 e.faceX=(to.x-e.x)/d;e.faceY=(to.y-e.y)/d;
 const step=Math.min(d,speed*dt);
 // Tower anchors lie inside the castle's ground collision footprint.
 // Flight follows the air path directly so a launch can clear the roof.
 e.x+=e.faceX*step;e.y+=e.faceY*step;
 e.step=(e.step||0)+step*.13;e.moving=step>0;
}
export function tickCastleGargoyle(g,e,players,dt,isNight=night(g)){
 const perch=e.perch;
 if(e.hp<=0||!perch)return;
 e.flash=Math.max(0,(e.flash||0)-dt);
 e.attack=Math.max(0,(e.attack||0)-dt);
 e.gargoyleCooldown=Math.max(0,(e.gargoyleCooldown||0)-dt);
 e.moving=false;
 if(e.gargoylePhase==='falling'){
  e.fallVelocity=(e.fallVelocity||0)+340*dt;
  e.impFlightHeight=Math.max(0,e.impFlightHeight-e.fallVelocity*dt);
  if(e.impFlightHeight===0){
   spawnParticleEffect(g,'rock-fragments',e.x,e.y,e.id);
   e.hp=0;e.defeated=true;e.gargoyleBroken=true;e.deathTimer=4;
  }
  return;
 }
 const homeDistance=distance(e,perch);
 if(!isNight){
  if(e.gargoylePhase==='perched')return;
  if(homeDistance>65){phase(e,'falling');e.fallVelocity=0;e.gargoyleTimer=0;return;}
  phase(e,'return');
 }
 if(e.frozen>0||e.rooted>0&&e.gargoylePhase==='windup'){
  e.frozen=Math.max(0,(e.frozen||0)-dt);phase(e,'hunt');return;
 }
 const target=isNight?players.filter(p=>p.hp>0&&!p.room&&distance(e,p)<650)
  .reduce((a,b)=>!a||distance(e,b)<distance(e,a)?b:a,null):null;
 if(e.gargoylePhase==='perched'){
  if(!target||distance(e,target)>155)return;
  phase(e,'hunt');
 }
 if(!target){
  phase(e,'return');
  steer(g,e,perch,dt,e.speed);
  e.impFlightHeight=approach(e.impFlightHeight,perch.height,95*dt);
  if(distance(e,perch)<2&&e.impFlightHeight===perch.height){
   e.x=perch.x;e.y=perch.y;e.faceX=perch.faceX;e.faceY=perch.faceY;
   e.moving=false;phase(e,'perched');
  }
  return;
 }
 const d=distance(e,target)||.001;
 if(e.gargoylePhase==='windup'||e.gargoylePhase==='strike'){
  e.gargoyleTimer-=dt;
  if(e.gargoyleTimer>0)return;
  if(e.gargoylePhase==='windup'){
   phase(e,'strike');e.gargoyleTimer=.3;e.attack=.3;
   if(d<47&&(target.jumpHeight||0)<24&&e.impFlightHeight<42)g.hurt?.(target,e.damage,e);
  }else{phase(e,'hunt');e.gargoyleCooldown=1.1;}
  return;
 }
 phase(e,'hunt');
 e.impFlightHeight=approach(e.impFlightHeight,25,100*dt);
 e.faceX=(target.x-e.x)/d;e.faceY=(target.y-e.y)/d;
 if(d<39&&e.gargoyleCooldown<=0&&e.impFlightHeight<42){
  phase(e,'windup');e.gargoyleTimer=.65;return;
 }
 if(d>32)steer(g,e,target,dt,Math.min(e.speed,Math.max(0,(d-32)/Math.max(dt,.001))));
}

// Create only near Greyhaven. Keep each slot's actor across streaming and
// restore broken or defeated statues at the next nightfall.
export function tickCastleGargoyles(g,dt){
 if(!surface(g))return;
 const t=g.trainTest,players=(g.players||[]).filter(p=>p.hp>0&&!p.room);
 const near=players.some(p=>distance(p,GREYHAVEN)<1100);
 const slots=t.castleGargoyles??=[];
 const epoch=nightEpoch(g),dark=night(g);
 for(let i=0;i<GARGOYLE_PERCHES.length;i++){
  let slot=slots[i];
  if(slot&&slot.epoch!==epoch&&dark&&slot.actor.hp<=0){slot=null;slots[i]=null;}
  if(!slot&&near){
   const actor=makeCastleGargoyle(g.nextId++,GARGOYLE_PERCHES[i]);
   slots[i]=slot={actor,epoch};
  }
  if(!slot)continue;
  if(dark)slot.epoch=epoch;
  const e=slot.actor;
  if(e.hp<=0)continue;
  if(!g.enemies.includes(e)){
   if(!near)continue;
   g.enemies.push(e);
  }
  tickCastleGargoyle(g,e,players.filter(p=>!trainOutsideCombatBlocked(g,e,p)),dt,dark);
 }
}
