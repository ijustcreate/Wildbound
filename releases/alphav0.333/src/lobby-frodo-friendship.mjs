// Transient lobby friendship choreography. The lobby owns the only two actors
// and the real practice ball; this controller borrows them for short games.
import {FRODO,frodoRoute} from './lobby-board-cat.mjs';
import {FLOO_MOUSE} from './lobby-floo-mouse.mjs';
import {LOBBY_FIREPLACE_GOAL,LOBBY_BALL_RADIUS} from './lobby-fireplace-ball.mjs';

export const FRIENDSHIP_ACTIVITIES=Object.freeze(['greeting','chase','ball','nap','snack','boop']);
const CAT='board-cat',MOUSE='floo-witch',GAP=6,FIRST_DELAY=38;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const age=(a,dt)=>{a.emoteTime=Math.max(0,(a.emoteTime||0)-dt);if('hearts' in a)a.hearts=Math.max(0,a.hearts-dt);};
const say=(a,text,time=2)=>{a.emote=text;a.emoteTime=time;};
const actorAt=(x,y)=>({x,y});
const humanBusy=party=>party.some(p=>p.panel||p.ui||p.ready||p.spectator);
const occupied=(party,a,r=36)=>party.some(p=>dist(p,a)<r);
const ballSpeed=b=>Math.hypot(b?.vx||0,b?.vy||0);
const ballSafe=(b,party)=>b&&!(b.goalTime>0)&&b.respawnAge==null&&ballSpeed(b)<9&&!occupied(party,b,50);
const actorsCanPlay=(cat,mouse)=>cat.stage==='active'&&mouse.stage==='active'&&cat.followOwner==null&&!cat.elevation;
function face(a,b){const gap=dist(a,b);if(gap>.1){a.faceX=(b.x-a.x)/gap;a.faceY=(b.y-a.y)/gap;}}
function direct(a,b,blocked,r=GAP){
 const d=dist(a,b),n=Math.ceil(d/5)||1;
 for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;
 return true;
}
function plan(a,target,blocked){if(blocked(target.x,target.y,GAP))return null;return frodoRoute(a,target,blocked);}
function move(a,path,dt,speed,blocked,party,other){
 let left=dt*speed;
 while(path?.length&&left>.00001){
  const at=path[0],d=dist(a,at);
  if(d<.05){path.shift();continue;}
  const step=Math.min(left,d),q={x:a.x+(at.x-a.x)*step/d,y:a.y+(at.y-a.y)*step/d};
  // Static ray clearance for the current segment, plus dynamic courtesy around players.
  if(!direct(a,q,blocked)||occupied(party,q,12)||dist(q,other)<10){a.moving=false;return false;}
  face(a,at);a.x=q.x;a.y=q.y;a.phase=(a.phase||0)+step*.06;left-=step;a.moving=true;
  if(step>=d-.001)path.shift();
 }
 if(!path?.length)a.moving=false;
 return !path?.length;
}
function pairPlan(s,cat,mouse,c,m,blocked){
 const cp=plan(cat,c,blocked),mp=plan(mouse,m,blocked);
 if(!cp||!mp||dist(c,m)<16)return false;
 s.catPath=cp;s.mousePath=mp;s.catGoal=c;s.mouseGoal=m;s.phaseAge=0;return true;
}
function makePair(s,cat,mouse,party,blocked,desired){
 const options=[desired,actorAt(496,270),actorAt(470,365),actorAt(570,420),actorAt(365,223),actorAt(335,183)];
 for(const p of options){
  for(const axis of [[1,0],[0,1],[-1,0],[0,-1]]){
   const c=actorAt(p.x-axis[0]*17,p.y-axis[1]*17),m=actorAt(p.x+axis[0]*17,p.y+axis[1]*17);
   if(!occupied(party,c,42)&&!occupied(party,m,42)&&pairPlan(s,cat,mouse,c,m,blocked))return true;
  }
 }
 return false;
}
function arrangeBall(s,cat,mouse,ball,blocked,party){
 if(!ballSafe(ball,party)||ball.y<LOBBY_FIREPLACE_GOAL.y+56)return false;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707]]){
  const c=actorAt(ball.x-dx*13,ball.y-dy*13),m=actorAt(ball.x+dx*47,ball.y+dy*47);
  if(occupied(party,c,44)||occupied(party,m,44)||!direct(ball,m,blocked,LOBBY_BALL_RADIUS)||!direct(ball,c,blocked,LOBBY_BALL_RADIUS))continue;
  if(pairPlan(s,cat,mouse,c,m,blocked)){s.touch=ball.lastTouch;s.hits=0;s.ballWait=.25;s.lastBall={x:ball.x,y:ball.y};return true;}
 }
 return false;
}
function release(s,cat,mouse){
 for(const a of [cat,mouse]){
  a.stage='active';a.moving=false;a.away=0;delete a.friendPose;delete a.ballPaw;delete a.sideTarget;
  a.emoteTime=0;
 }
 Object.assign(s,{wake:false,phase:null,kind:null,catPath:null,mousePath:null,next:45+(s.cycle%3)*8,quiet:0,age:0});
}
function returnHome(s,cat,mouse,blocked,quiet=false){
 s.phase='return';s.phaseAge=0;delete cat.friendPose;delete mouse.friendPose;delete cat.ballPaw;
 if(quiet){cat.emoteTime=0;mouse.emoteTime=0;}
 s.catPath=plan(cat,FRODO,blocked);s.mousePath=plan(mouse,FLOO_MOUSE,blocked);
 if(!s.catPath||!s.mousePath){release(s,cat,mouse);return false;}
 return true;
}
function start(s,cat,mouse,party,ball,blocked){
 s.kind=FRIENDSHIP_ACTIVITIES[s.cycle%FRIENDSHIP_ACTIVITIES.length];
 if(s.kind==='ball'&&!arrangeBall(s,cat,mouse,ball,blocked,party))s.kind='greeting';
 const desired=s.kind==='nap'?actorAt(331,183):s.kind==='snack'?actorAt(420,235):actorAt(515,310);
 if(s.kind!=='ball'&&!makePair(s,cat,mouse,party,blocked,desired))return false;
 s.cycle++;s.age=0;s.phase='approach';s.phaseAge=0;s.wake=false;
 cat.stage=mouse.stage='friend-play';cat.moving=mouse.moving=false;cat.emoteTime=mouse.emoteTime=0;
 return true;
}
function chaseLeg(s,cat,mouse,blocked,party){
 // Both run the same playful loop, alternating which leads. Endpoints
 // are separate, so they can never occupy the same point.
 const anchors=[actorAt(530,235),actorAt(595,470),actorAt(390,452),actorAt(385,242)];
 const p=anchors[s.leg],leader=s.leg%2===0?cat:mouse,trail=s.leg%2===0?mouse:cat;
 for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
  const q=actorAt(p.x+dx*34,p.y+dy*34);
  if(occupied(party,p,34)||occupied(party,q,34))continue;
  if(pairPlan(s,cat,mouse,leader===cat?p:q,leader===cat?q:p,blocked)){
   say(leader,s.leg===0?'Catch me!':'Your turn!',1.8);say(trail,'Hee hee!',1.6);return true;
  }
 }
 return false;
}
function bat(s,actor,target,ball,blocked,onBat){
 if(dist(actor,ball)>19||!direct(ball,target,blocked,LOBBY_BALL_RADIUS))return false;
 const d=dist(ball,target);if(d<22)return false;
 const speed=Math.min(190,Math.max(38,(d-10)*1.32+16));
 ball.vx=(target.x-ball.x)*speed/d;ball.vy=(target.y-ball.y)*speed/d;
 const who=actor===s.cat?CAT:MOUSE;ball.lastTouch=who;s.touch=who;s.hits++;s.ballWait=.2;s.pawAge=.26;s.pawActor=actor;face(actor,ball);onBat?.(actor);
 return true;
}
// Boolean owns both actor ticks; wake is a non-owning request for the host
// to bring them to their regular visible stands before any game can begin.
export function tickLobbyFriendship(s,dt,party,{cat,mouse,ball,blocked=()=>false,onBat}={}){
 if(!s||!cat||!mouse||!(dt>0))return false;
 dt=Math.min(dt,.15);s.cycle??=0;s.quiet??=0;s.next??=FIRST_DELAY;
 party=(party||[]).filter(p=>p.spawned!==false&&!p.lobbyDisconnected&&!p.room);
 const busy=!party.length||humanBusy(party);
 if(!s.phase){
  const calm=!busy&&!party.some(p=>p.moving)&&ballSpeed(ball)<9;
  if(!calm){s.quiet=0;s.wake=false;s.wakeAge=0;return false;}
  s.quiet+=dt;
  if(s.quiet<s.next)return false;
  // Do not wake a resident who is already in another activity, nor take
  // attention away from somebody standing at an ordinary interaction.
  if(cat.followOwner!=null||occupied(party,FRODO,43)||occupied(party,FLOO_MOUSE,43)||[cat.stage,mouse.stage].some(stage=>['ball-play','visiting','visit-wait','visit-return','following','approach','rub','hop','hopping'].includes(stage))){
   s.quiet=0;s.wake=false;s.wakeAge=0;return false;
  }
  if(!actorsCanPlay(cat,mouse)){
   s.wake=true;s.wakeAge=(s.wakeAge||0)+dt;
   if(s.wakeAge>6){s.wake=false;s.wakeAge=0;s.quiet=0;}
   return false;
  }
  s.wakeAge=0;
  if(!start(s,cat,mouse,party,ball,blocked)){s.wake=false;s.quiet=0;return false;}
 }
 age(cat,dt);age(mouse,dt);s.age+=dt;s.phaseAge+=dt;
 const interrupted=busy||occupied(party,cat,32)||occupied(party,mouse,32);
 const humanBall=s.kind==='ball'&&(ball?.goalTime>0||ball?.respawnAge!=null||ball?.lastTouch!==s.touch||party.some(p=>p.id===ball?.lastTouch&&ballSpeed(ball)>9)||occupied(party,ball,40));
 if(s.phase!=='return'&&(interrupted||humanBall||s.age>30)){
  if(!returnHome(s,cat,mouse,blocked,true))return false;
 }
 const stepTogether=(speed)=>{const a=move(cat,s.catPath,dt,speed,blocked,party,mouse),b=move(mouse,s.mousePath,dt,speed,blocked,party,cat);return a&&b;};
 if(s.phase==='return'){
  if(stepTogether(112)||s.phaseAge>12){release(s,cat,mouse);return false;}
  return true;
 }
 if(s.phase==='approach'){
  if(party.some(p=>occupied([p],s.catGoal,25)||occupied([p],s.mouseGoal,25))||s.phaseAge>12){return returnHome(s,cat,mouse,blocked,true);}
  if(!stepTogether(93))return true;
  face(cat,mouse);face(mouse,cat);s.phase='scene';s.phaseAge=0;
  switch(s.kind){
   case 'greeting':say(cat,'Hi, Ashwick!');say(mouse,'Hello, Frodo!');break;
   case 'chase':say(cat,'Want to play?');say(mouse,'Sure!');s.leg=0;break;
   case 'ball':say(cat,'A little pass?');say(mouse,'Ready!');s.cat=cat;break;
   case 'nap':say(cat,'Warm and cozy.');say(mouse,'Zzz...',3.8);cat.friendPose='sleep';mouse.friendPose='sleep';break;
   case 'snack':say(mouse,'A little crumb for you.');say(cat,'Mrrp, thank you!');cat.hearts=2;break;
   case 'boop':say(cat,'Boop!');say(mouse,'Hee hee!');cat.hearts=2.8;break;
  }
  return true;
 }
 if(s.phase==='scene'){
  if(s.kind==='chase'&&s.phaseAge>=1.7){
   if(!chaseLeg(s,cat,mouse,blocked,party))return returnHome(s,cat,mouse,blocked,true);
   s.phase='chase';return true;
  }
  if(s.kind==='ball'&&s.phaseAge>=1.3){s.phase='ball';s.phaseAge=0;s.ballWait=.15;return true;}
  if(s.phaseAge>=(s.kind==='nap'?4:2.7)){return returnHome(s,cat,mouse,blocked);}
  return true;
 }
 if(s.phase==='chase'){
  if(s.phaseAge>4.8||stepTogether(134)){
   if(++s.leg>=4){say(cat,'That was fun!');say(mouse,'Again sometime!');s.phase='finish';s.phaseAge=0;}
   else if(!chaseLeg(s,cat,mouse,blocked,party))return returnHome(s,cat,mouse,blocked,true);
  }
  return true;
 }
 if(s.phase==='ball'){
  if(s.pawAge>0){s.pawAge=Math.max(0,s.pawAge-dt);if(s.pawActor===cat)cat.ballPaw=1-s.pawAge/.26;}
  else delete cat.ballPaw;
  if(s.hits>=4){if(ballSpeed(ball)<15||s.phaseAge>3){say(cat,'That was fun!');say(mouse,'Lovely game!');s.phase='finish';s.phaseAge=0;}return true;}
  s.ballWait-=dt;
  const striker=s.hits%2===0?cat:mouse,target=striker===cat?mouse:cat;
  if(s.ballWait<=0&&dist(striker,ball)<=18&&ballSpeed(ball)<44){
   if(bat(s,striker,target,ball,blocked,onBat)){s.phaseAge=0;return true;}
  }
  if(s.phaseAge>4){
   // A small misroll can be recovered once by walking to the ball, but
   // never teleport it or reset human ball state.
   if(ballSpeed(ball)<9&&dist(striker,ball)<60){
    const d=dist(striker,ball)||1,near=actorAt(ball.x+(striker.x-ball.x)*12/d,ball.y+(striker.y-ball.y)*12/d);
    const path=plan(striker,near,blocked);
    if(path&&s.phaseAge<5.5){if(move(striker,path,dt,65,blocked,party,target)&&bat(s,striker,target,ball,blocked,onBat))s.phaseAge=0;return true;}
   }
   return returnHome(s,cat,mouse,blocked,true);
  }
  return true;
 }
 if(s.phase==='finish'&&s.phaseAge>=1.7)return returnHome(s,cat,mouse,blocked);
 return true;
}