import {applyTimedStatus} from './timed-status.mjs';
import {SQUID_HOME} from './northern-rail-layout.mjs';
import {trainLocal} from './train-track.mjs';
import {NORTHERN_SQUID_EXTENT,northernSquidCrossing,squidWaterBlocked,squidWaterClear,squidWaterPath} from './northern-squid-water.mjs';

const patrol=[
 SQUID_HOME,{x:7136,y:-4442},{x:7200,y:-4396},{x:7139,y:-4380},
 {x:7071,y:-4438},{x:6995,y:-4467},{x:6958,y:-4485},{x:6996,y:-4498},
];
const assistDistance=72,strikeDistance=63;
export const SQUID_VISITOR_RANGE=185,SQUID_RELEASE_RANGE=245,SQUID_HOME_LEASH=355,SQUID_CALL_RANGE=490;
const motion=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp01=value=>Math.max(0,Math.min(1,value));

export function canCallSquid(actor,target){return distance(target,SQUID_HOME)<=SQUID_CALL_RANGE&&distance(actor,target)<=SQUID_CALL_RANGE+80;}
export function canSquidReach(t,squid,target,range=NORTHERN_SQUID_EXTENT.assist){
 return !squid.submergence&&distance(squid,target)<=range&&squidWaterClear(t,squid,target,1);
}

function approachPoint(t,actor,target,standoff){
 if(distance(actor,target)<standoff&&canSquidReach(t,actor,target))return actor;
 const bearing=Math.atan2(actor.y-target.y,actor.x-target.x);
 let best=target,bestScore=Infinity;
 for(const radius of [standoff,standoff+28])for(const offset of [0,.45,-.45,.9,-.9,1.55,-1.55,2.35,-2.35,Math.PI]){
  const angle=bearing+offset;
  const point={x:target.x+Math.cos(angle)*radius,y:target.y+Math.sin(angle)*radius};
  if(squidWaterBlocked(t,point.x,point.y)||!squidWaterClear(t,point,target,1))continue;
  const score=distance(point,actor)+Math.abs(offset)*14+(radius-standoff)*.8;
  if(score<bestScore){best=point;bestScore=score;}
 }
 return best;
}

function turnSquid(actor,x,y,dt){
 const angleFrom=Math.atan2(actor.facingY??actor.faceY??0,actor.facingX??actor.faceX??1);
 const aim=Math.hypot(x,y)>.05?Math.atan2(y,x):angleFrom;
 const turn=Math.atan2(Math.sin(aim-angleFrom),Math.cos(aim-angleFrom));
 const facing=angleFrom+turn*Math.min(1,dt*6);
 actor.facingX=actor.faceX=Math.cos(facing);actor.facingY=actor.faceY=Math.sin(facing);
}

function steerSquid(t,actor,control,goal,look,speed,dt){
 let waypoint=goal;
 if(!squidWaterClear(t,actor,goal)){
  if(!control.goal||distance(control.goal,goal)>24||actor.phase>=control.nextPath){
   control.points=squidWaterPath(t,actor,goal);
   control.goal={x:goal.x,y:goal.y};
   control.nextPath=actor.phase+.42;
  }
  while(control.points.length&&distance(actor,control.points[0])<5)control.points.shift();
  waypoint=control.points.findLast(point=>distance(actor,point)<=128&&squidWaterClear(t,actor,point))||actor;
 }
 const room=distance(actor,waypoint);
 let dx=0,dy=0;
 if(room>2){
  const stride=Math.min(room,speed*dt);
  dx=(waypoint.x-actor.x)/room*stride;dy=(waypoint.y-actor.y)/room*stride;
  if(squidWaterClear(t,actor,{x:actor.x+dx,y:actor.y+dy})){
   actor.x+=dx;actor.y+=dy;
  }else dx=dy=0;
 }
 turnSquid(actor,look?look.x-actor.x:dx,look?look.y-actor.y:dy,dt);
 actor.speed=dt>0?Math.hypot(dx,dy)/dt:0;
}

function tickCrossing(t,actor,control,goal,dt){
 const channel=northernSquidCrossing(t);
 if(!channel)return false;
 const transitMode=actor.mode==='approach'||actor.mode==='patrol';
 const entrySide=trainLocal(channel.center,actor).y<0?0:1;
 const goalSide=trainLocal(channel.center,goal).y<0?0:1;
 if((actor.crossing?.stage==='entry'||actor.crossing?.stage==='dive'&&!actor.submergence)&&
  (!transitMode||entrySide===goalSide))delete actor.crossing;
 if(!actor.crossing){
  if(!transitMode||entrySide===goalSide||squidWaterClear(t,actor,goal))return false;
  const [entry,exit]=[channel.mouths[entrySide],channel.mouths[goalSide]];
  if(squidWaterBlocked(t,entry.x,entry.y)||squidWaterBlocked(t,exit.x,exit.y))return false;
  actor.crossing={entry,exit,stage:'entry'};
 }
 const crossing=actor.crossing;
 if(crossing.stage==='entry'){
  steerSquid(t,actor,control,crossing.entry,crossing.exit,128,dt);
  if(distance(actor,crossing.entry)<2)crossing.stage='dive';
 }else if(crossing.stage==='dive'){
  actor.speed=0;
  actor.submergence=Math.min(1,(actor.submergence||0)+dt/.38);
  if(actor.submergence===1)crossing.stage='cross';
 }else if(crossing.stage==='cross'){
  const span=distance(actor,crossing.exit),step=Math.min(span,180*dt);
  const dx=crossing.exit.x-actor.x,dy=crossing.exit.y-actor.y;
  actor.underTube=true;
  turnSquid(actor,dx,dy,dt);
  actor.x+=span?dx*step/span:0;actor.y+=span?dy*step/span:0;
  actor.speed=dt>0?step/dt:0;
  if(span<=step){crossing.stage='rise';actor.underTube=false;}
 }else{
  actor.speed=0;
  actor.submergence=Math.max(0,actor.submergence-dt/.38);
  if(actor.submergence===0)delete actor.crossing;
 }
 return true;
}

function armAim(t,actor,target,strength){
 if(target&&canSquidReach(t,actor,target)&&strength>0){
  actor.reach=strength;actor.reachX=target.x;actor.reachY=target.y;
 }else{
  actor.reach=0;actor.reachX=null;actor.reachY=null;
 }
}

export function tickPearlwaterSquid(g,actor,swimmers,dt){
 const t=g.trainTest;
 actor.phase=(actor.phase||0)+dt;
 let control=motion.get(actor);
 if(!control){
  control={patrolIndex:1,points:[]};motion.set(actor,control);
  if(!actor.crossing){
   actor.underTube=false;actor.submergence=0;
   // Older checkpoints could save the squid midway through the glass.
   if(squidWaterBlocked(t,actor.x,actor.y))Object.assign(actor,SQUID_HOME);
  }
 }

 const assisted=actor.lift&&swimmers.find(player=>player.id===actor.lift.id);
 const angry=actor.anger&&swimmers.find(player=>player.id===actor.anger.id);
 const grabbed=actor.victim&&swimmers.find(player=>player.id===actor.victim);
 if(actor.lift&&!assisted)delete actor.lift;
 if(actor.anger&&(!angry||actor.anger.until<=t.time||distance(angry,SQUID_HOME)>SQUID_HOME_LEASH+100))delete actor.anger;
 if(actor.victim&&(!grabbed||t.time-actor.squeezeAt>=.86))delete actor.victim;
 const called=actor.call&&swimmers.find(p=>p.id===actor.call.id&&actor.call.until>t.time&&canCallSquid(actor,p));
 if(actor.call&&!called)delete actor.call;
 const peaceful=swimmers.filter(player=>player.id!==actor.anger?.id&&distance(player,SQUID_HOME)<=SQUID_HOME_LEASH&&distance(player,actor)<=(player.id===actor.targetId?SQUID_RELEASE_RANGE:SQUID_VISITOR_RANGE));
 const prior=peaceful.find(player=>player.id===actor.targetId);
 const nearest=peaceful.reduce((chosen,player)=>!chosen||distance(player,actor)<distance(chosen,actor)?player:chosen,null);
 const visitor=called||(prior&&distance(actor,prior)<=distance(actor,nearest)+50?prior:nearest);

 let goal=actor,target=null,speed=0,grip=0;
 if(assisted){
  actor.mode='assist';target=assisted;
  grip=1;
 }else if(actor.victim){
  actor.mode='squeeze';target=grabbed;
  grip=1-clamp01((t.time-actor.squeezeAt-.38)/.48)*.8;
 }else if(actor.anger&&!actor.anger.squeezed){
  actor.mode='windup';target=angry;
  goal=approachPoint(t,actor,target,strikeDistance);speed=152;
  grip=.12+.88*clamp01(1-(actor.anger.windup-t.time)/.64);
  if(t.time>=actor.anger.windup&&canSquidReach(t,actor,target,NORTHERN_SQUID_EXTENT.strike)){
   actor.anger.squeezed=true;actor.squeezeAt=t.time;actor.victim=target.id;
   actor.mode='squeeze';goal=actor;grip=1;
   // Contact is already validated on the water layer. Generic enemy damage would
   // recheck the passenger deck and mistake it for a wall above this interaction.
   g.hurt?.(target,26);applyTimedStatus(target,'stun',.7);
   g.effects?.push({x:target.x,y:target.y-21,life:.95,text:'Squeezed!',color:'#f8baa0'});
   g.onSound?.('splash',target);
  }
 }else if(t.time-(actor.squeezeAt??-Infinity)<1.25){
  actor.mode='recover';
 }else if(visitor){
  actor.mode='approach';target=visitor;
  goal=approachPoint(t,actor,target,assistDistance);
  if(distance(goal,SQUID_HOME)>(called?SQUID_CALL_RANGE:SQUID_HOME_LEASH))goal=SQUID_HOME;
  speed=called?134:distance(actor,target)>125?98:62;
  grip=distance(actor,target)<104?.38:0;
 }else{
  actor.mode='patrol';
  goal=patrol[control.patrolIndex];
  if(distance(actor,goal)<12||squidWaterBlocked(t,goal.x,goal.y)){
   control.patrolIndex=(control.patrolIndex+1+patrol.length)%patrol.length;
   goal=patrol[control.patrolIndex];
  }
  speed=43+5*Math.sin(actor.phase*.65);
 }
 actor.targetId=target?.id??null;
 if(!tickCrossing(t,actor,control,goal,dt))steerSquid(t,actor,control,goal,target,speed,dt);
 armAim(t,actor,target,grip);
}
