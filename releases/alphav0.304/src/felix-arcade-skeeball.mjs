import {createArcadeFoley} from './felix-arcade-audio.mjs';
// Physical, deterministic local Skee-Ball. Lane coordinates are native world
// pixels: x is lateral, s is up-lane distance, z is height. No DOM/modal,
// separate RAF, network or expedition persistence changes are necessary.
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_SKEEBALL,arcadeCabinetAccess,nearestArcadeSkeeBall,FELIX_ARCADE_SKEEBALL_LANES} from './felix-arcade-layout.mjs';
import {expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {paidArcadeStart} from './felix-arcade-credit.mjs';
import {arcadeRecordRun,recordArcadeScore,recordArcadeCompletedRun} from './felix-arcade-persistence.mjs';

export const SKEE_BALL=Object.freeze({width:50,radius:2.4,balls:8,ramp:69,depth:128,targetHeight:8,gravity:185,step:1/180});
export const SKEE_BALL_TARGETS=Object.freeze([
 Object.freeze({x:-16,s:116,r:5.6,score:100}),Object.freeze({x:16,s:116,r:5.6,score:100}),
 Object.freeze({x:0,s:110,r:5.2,score:50}),Object.freeze({x:0,s:99,r:6.2,score:40}),
 Object.freeze({x:0,s:88,r:7.3,score:30}),Object.freeze({x:-13,s:89,r:5.3,score:20}),
 Object.freeze({x:13,s:89,r:5.3,score:20}),
]);
const C=SKEE_BALL,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const SKEE_BALL_RACK=Object.freeze({x:-30.5,start:8,spacing:7.6,entry:72,loadTravel:.62,loadStagger:.085,transfer:.25});
const rack=SKEE_BALL_RACK,loadingDuration=rack.loadTravel+(C.balls-1)*rack.loadStagger;
// Single native visual inventory. Loading creates exactly eight distinct
// travelling reserves; a committed roll removes one and slides the rest down.
export function skeeBallRackView(st){
 if(!st||st.left<=0)return [];
 const result=[];
 for(let i=0;i<st.left;i++){
  let s=rack.start+i*rack.spacing,spin=0;
  if(st.mode==='loading'){
   const age=st.loadAge-i*rack.loadStagger;if(age<0)continue;
   const u=clamp(age/rack.loadTravel,0,1),t=1-(1-u)**2,from=rack.entry;
   s=from+(s-from)*t;if(result.length)s=Math.max(s,result.at(-1).s+rack.spacing);
   if(s>from+.001)continue;spin=(from-s)/C.radius;
  }else if(st.mode==='launch'){
   const t=ease(st.ball.age/rack.transfer);s+=rack.spacing*(1-t);spin=rack.spacing*t/C.radius;
  }
  result.push({x:rack.x,s,z:0,spin});
 }
 return result;
}
export function skeeBallLaunchView(st){
 if(st?.mode!=='launch')return null;
 const t=ease(st.ball.age/rack.transfer);
 return {x:rack.x*(1-t),s:rack.start+(5-rack.start)*t+Math.sin(t*Math.PI)*2,z:0,spin:Math.abs(rack.x)*t/C.radius};
}
const freshBall=()=>({x:0,s:5,z:0,vx:0,vs:0,vz:0,spin:0,phase:'ready',age:0,bounces:0});
export function createSkeeBallRound({onSound,onScore,onComplete}={}){
 const state={mode:'loading',score:0,left:C.balls,aim:0,charge:0,charging:false,ball:null,flash:0,award:null,results:[],time:0,loadAge:0};
 let accumulator=0,soundAt=-Infinity;
 const emit=id=>{if(id==='hit'&&state.time-soundAt<.09)return;soundAt=state.time;try{onSound?.(id)}catch{}};
 function aimBy(x,dt){if(state.mode==='ready')state.aim=clamp(state.aim+clamp(Number(x)||0,-1,1)*dt*.58,-.42,.42);}
 function charge(dt){if(state.mode!=='ready')return;state.charging=true;state.charge=clamp(state.charge+Math.max(0,dt)*.83,0,1);}
 function roll(power=state.charge){
  if(state.mode!=='ready'||state.left<=0)return false;
  const speed=38+clamp(Number(power)||0,0,1)*120;
  state.ball={...freshBall(),vx:Math.sin(state.aim)*speed,vs:Math.cos(state.aim)*speed,phase:'feed'};
  state.mode='launch';state.left--;state.charging=false;state.charge=0;state.award=null;emit('launch');return true;
 }
 function award(score,target=null){
  if(state.mode==='return'||state.mode==='finished')return;
  score=Math.max(0,Math.floor(score));state.score+=score;state.results.push(score);
  state.award={score,target};state.flash=1;state.mode='return';state.ball.phase='return';state.ball.age=0;
  emit(score===100?'jackpot':score>0?'score':'drain');onScore?.(state.score,score);
 }
 function bounce(){
  const b=state.ball,edge=C.width/2-C.radius;
  if(Math.abs(b.x)>edge){b.x=Math.sign(b.x)*edge;b.vx*=-.62;emit('hit');}
 }
 function substep(dt){
  const b=state.ball;state.time+=dt;
  state.flash=Math.max(0,state.flash-dt*.85);
  if(state.mode==='loading'){
   state.loadAge=Math.min(loadingDuration,state.loadAge+dt);
   if(state.loadAge>=loadingDuration){state.mode='ready';emit('rack');}
   return;
  }
  if(state.mode==='ready'||state.mode==='finished')return;
  b.age+=dt;
  if(state.mode==='launch'){
   if(b.age>=rack.transfer){state.mode='rolling';b.phase='rolling';b.age=0;emit('roll');}
   return;
  }
  if(state.mode==='return'){
   if(b.age>=1.15){
    if(state.left===0){state.mode='finished';state.ball.phase='finished';emit('finish');onComplete?.(state.score);}
    else{state.mode='ready';state.ball=null;emit('return');}
   }return;
  }
  if(b.age>12&&b.phase!=='deck'){b.phase='deck';b.vs=-24;b.vz=0;b.age=0;}
  const oldS=b.s;
  b.spin+=Math.hypot(b.vx,b.vs)*dt/Math.max(1,C.radius);
  if(b.phase==='rolling'){
   b.x+=b.vx*dt;b.s+=b.vs*dt;bounce();
   // Rolling resistance, gradual climb of the wooden ramp, and a
   // tangent-derived launch. Slow shots drain without reaching targets.
   const drag=Math.exp(-.31*dt);b.vx*=drag;b.vs*=drag;
   b.z=clamp((b.s-54)/15,0,1)*C.targetHeight;
   if(oldS<C.ramp&&b.s>=C.ramp){
    b.phase='flight';emit('ramp');b.vz=b.vs*.43;b.z=C.targetHeight;
   }else if(b.vs<9||b.s<0){b.phase='deck';b.vs=-8;b.vx*=.4;b.catch10=false;}
  }else if(b.phase==='flight'){
   const prevZ=b.z;b.x+=b.vx*dt;b.s+=b.vs*dt;b.z+=b.vz*dt;b.vz-=C.gravity*dt;
   bounce();
   // A bank off the rear rail is legal, but cannot leave the machine.
   if(b.s>C.depth-3){b.s=C.depth-3;b.vs*=-.53;emit('hit');}
   if(b.vz<0&&prevZ>=C.targetHeight&&b.z<=C.targetHeight){
    b.z=C.targetHeight;
    // Actual landing from trajectory, not nearest-target snapping.
    const target=SKEE_BALL_TARGETS.find(t=>Math.hypot(b.x-t.x,b.s-t.s)<=t.r);
    if(target){award(target.score,target);return;}
    b.catch10=b.s>=78&&b.s<=125;b.phase='deck';b.vs=-Math.max(14,Math.abs(b.vs)*.4);b.vx*=.45;b.vz=0;emit('hit');
   }
  }else if(b.phase==='deck'){
   // The landing deck slopes down toward the physical bottom catch.
   // Its tapered center channels a ball gently; wide misses can bypass it.
   if(b.catch10&&b.s>76)b.vx+=-b.x*.8*dt;
   b.x+=b.vx*dt;b.s+=b.vs*dt;b.vx*=Math.exp(-1.6*dt);b.vs=(b.vs-38*dt)*Math.exp(-.7*dt);bounce();
   b.z=clamp((b.s-54)/15,0,1)*C.targetHeight;
   if(b.catch10&&oldS>76&&b.s<=76&&Math.abs(b.x)<=6){b.s=76;award(10,{x:0,s:76,r:6,score:10});return;}
   if(b.s<=5){b.s=5;award(0);}
  }
 }
 function step(dt){accumulator=Math.min(.15,accumulator+Math.max(0,Number(dt)||0));while(accumulator>=C.step){substep(C.step);accumulator-=C.step;}}
 return {state,aimBy,charge,roll,step};
}

const rounds=new WeakMap();
const laneMap=g=>{let m=rounds.get(g);if(!m){m=new Map();rounds.set(g,m);}return m;};
export const arcadeSkeeBallSession=(g,laneId=FELIX_ARCADE_SKEEBALL.id)=>{const m=rounds.get(g),s=m?.get(laneId);if(s&&!valid(g,s)){m.delete(laneId);return null;}return s||null;};
export const arcadeSkeeBallView=(g,laneId=FELIX_ARCADE_SKEEBALL.id)=>arcadeSkeeBallSession(g,laneId)?.round.state||null;
const ownerSession=(g,p)=>FELIX_ARCADE_SKEEBALL_LANES.map(t=>arcadeSkeeBallSession(g,t.id)).find(s=>s?.owner===p)||null;
// Use the existing native reaching pose only for the first beat of the
// physical roll. A presentation proxy never mutates equipment or combat.
export function arcadeSkeeBallActor(g,p){
 const s=ownerSession(g,p),b=s?.round.state.ball;
 if(s?.owner!==p||!b||!['feed','rolling'].includes(b.phase)||b.age>.35)return p;
 const progress=b.phase==='feed'?b.age/rack.transfer*.48:.48+b.age/.35*.52;
 return {...p,animationAction:'interact',interactAnimation:Math.max(.01,.35*(1-progress)),animationProgress:progress};
}
const laneEffects=new WeakMap();
function sound(g,id,p){if(!p)return;let fx=laneEffects.get(p);if(id==='stop'){fx?.('stop');laneEffects.delete(p);return;}if(!fx){fx=createArcadeFoley('skee-ball');laneEffects.set(p,fx);}fx(id);}
function valid(g,session){const p=session?.owner;return !!p&&expeditionPlayers(g).includes(p)&&p.hp>0&&!p.spectator&&!p.lobbyDisconnected&&!p.room&&!p.ui&&expeditionRoom(g,p)===FELIX_ARCADE_ROOM&&p.device===session.device&&Math.hypot(p.x-session.lane.x,p.y-(session.lane.y+session.lane.hy+12))<25;}
function leave(g,p,session){sound(g,'stop',p);laneMap(g).delete(session.lane.id);p.consumeInput=true;p.interactUsed=true;p.charge=0;p.moving=false;p.walking=false;p.moveSpeed=0;}
export function startArcadeSkeeBall(g,p){
 const lane=nearestArcadeSkeeBall(p);if(!lane||expeditionRoom(g,p)!==FELIX_ARCADE_ROOM)return false;
 const old=arcadeSkeeBallSession(g,lane.id);
 if(old&&valid(g,old)&&old.owner!==p){g.message?.('Skee-Ball is occupied.');return true;}
 if(old&&old.owner===p&&old.round.state.mode!=='finished')return true;
 const next={owner:p,device:p.device,lane,releaseGate:true,run:{},round:null};
 const spot=arcadeCabinetAccess(lane);
 const accepted=paidArcadeStart(g,p,()=>{
  const runId=arcadeRecordRun(next.run,'playing');
  next.round=createSkeeBallRound({
   onSound:id=>sound(g,id,p),
   onScore:(score)=>recordArcadeScore('skee-ball',p,score),
   onComplete:score=>recordArcadeCompletedRun('skee-ball',p,score,runId),
  });laneMap(g).set(lane.id,next);return true;
 },{onDenied:msg=>g.message?.(msg)});
 if(accepted){p.x=spot.x;p.y=spot.y;p.faceX=0;p.faceY=-1;p.moving=false;p.walking=false;p.moveSpeed=0;p.charge=0;p.consumeInput=true;p.interactUsed=true;}
 return true;
}
export function arcadeSkeeBallPrompt(g,p){
 const session=ownerSession(g,p);
 if(!session)return '';
 const st=session.round.state,pad=p.device?.startsWith('pad:'),exit=pad?'B EXIT':p.device==='keyboard'?'I EXIT':'DASH EXIT',roll=pad?'A/X/Y':p.device==='keyboard'?'E/F/J':'INTERACT/ATTACK/JUMP';
 if(session.exitQuestion)return 'ARE YOU SURE YOU WANT TO LEAVE? '+(session.exitYes?'NO / [YES]':'[NO] / YES')+' Â· '+roll+' CONFIRM';
 if(st.mode==='finished')return roll+' NEW GAME / '+exit;
 if(st.mode==='loading')return 'LOADING 8 BALLS / '+exit;
 if(st.mode==='ready')return 'HOLD TO ROLL ('+roll+') / '+exit;
 return 'ROLLING / '+exit;
}
// Direct physical face aliases supplied by the gamepad input adapter: use=S,
// store/dropOne=W, offhand/sockets=N, close=E. Keyboard/touch use actions.
function rollHeld(p,i){return p.device?.startsWith('pad:')&&typeof i.use==='boolean'?!!(i.use||i.store||i.dropOne||i.offhand||i.sockets):!!(i.interact||i.attack||i.jump);}
function exitHeld(p,i){return !!(i.close||i.inventory||(!p.device?.startsWith('pad:')&&i.dodge));}
export function tickArcadeSkeeBall(g,p,input,old,dt){
 const session=ownerSession(g,p);
 if(!session)return false;
 const held=rollHeld(p,input),wasHeld=rollHeld(p,old);
 if(exitHeld(p,input)&&!exitHeld(p,old)){if(session.exitQuestion){session.exitQuestion=false;session.releaseGate=true;}else if(session.round.state.mode==='finished'){leave(g,p,session);return true;}else{session.exitQuestion=true;session.exitYes=false;session.exitDir=0;session.exitNeutral=false;}return true;}
 p.moving=false;p.walking=false;p.charge=0;p.attack=0;p.moveSpeed=0;p.faceX=0;p.faceY=-1;p.consumeInput=true;p.blocking=false;p.bowAiming=false;
 const round=session.round,st=round.state;
 if(session.exitQuestion){const dir=Math.abs(input.x||0)>.4?Math.sign(input.x):Math.abs(input.y||0)>.4?Math.sign(input.y):0;if(!session.exitNeutral){if(!dir&&!held)session.exitNeutral=true;return true;}if(dir&&dir!==session.exitDir)session.exitYes=dir>0;session.exitDir=dir;if(held&&!wasHeld){if(session.exitYes){leave(g,p,session);return true;}session.exitQuestion=false;session.releaseGate=true;}return true;}
 if(session.releaseGate){if(!held)session.releaseGate=false;}
 else if(st.mode==='finished'){
  if(held&&!wasHeld)startArcadeSkeeBall(g,p);
 }else if(st.mode==='ready'){
  round.aimBy(input.x,dt);
  if(held)round.charge(dt);
  else if(st.charging&&wasHeld)round.roll();
 }
 round.step(dt);return true;
}
