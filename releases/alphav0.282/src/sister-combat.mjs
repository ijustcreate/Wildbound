import {damageDebug,traceLane,traceSector} from './damage-range-debug.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
import {reedwatchArenaAt} from './reedwatch-layout.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const moves={
 sweep:{active:.14,reach:54,halfAngle:1.16,damage:1},
 lunge:{active:.26,reach:96,width:12,damage:1.12},
 crosscut:{active:.16,reach:64,halfAngle:Math.PI,damage:1.36},
 pulse:{active:.12,reach:39,halfAngle:Math.PI,damage:1},
};
const beat=(style,tell,recover,linked=false)=>({style,tell,recover,linked,...moves[style]});
const stances=[
 {speed:82,line:'I · Ventress: My first master taught me to stand my ground. I learned to move.',
  beats:[beat('sweep',.5,.62),beat('lunge',.6,.76),beat('sweep',.46,.58)]},
 {speed:98,line:'II · Ventress: One blade draws you out. Where is the other?',
  beats:[beat('lunge',.54,.18,true),beat('lunge',.48,.86),beat('crosscut',.76,.88)]},
 {speed:113,line:'III · Ventress: Two cuts, then both blades. Show me what the sisters taught you.',
  beats:[beat('lunge',.48,.15,true),beat('sweep',.43,.17,true),beat('crosscut',.72,1.12)]},
];

// A new input can queue a reply, but cannot turn an attack already on the floor.
// A held attack counts once. The shadow remembers only the most recent action.
function readEcho(e,p,dt){
 const dash=p.dashTime>0||!!p.swordDash,attack=p.attack||0;
 if((dash&&!e.sawDash)||attack>(e.sawAttack||0)){
  e.echo=dash?'lunge':p.attackClip==='swipe_big'||p.spin>0?'crosscut':'sweep';
  e.echoTime=1.25;
 }
 e.sawDash=dash;e.sawAttack=attack;
 if(e.echo&&(e.echoTime-=dt)<=0)delete e.echo;
}
function mirrorBeat(e){
 const style=e.echo||'lunge',fast=e.hp<=e.maxHp/2;
 const tell=style==='crosscut'?.82:style==='sweep'?.56:.61;
 // Pressing the attack during the second half invites a faster reply. Waiting
 // out the echo still gives the player a full opening before the next lunge.
 const reply=beat(style,tell-(fast&&e.echo ? .09 : 0),e.echo?1.04:.72);
 if(style==='sweep')reply.reach=66;
 return {...reply,echo:!!e.echo};
}
function ventressBeat(g,e,range){
 const phase=e.hp<=Math.round(e.maxHp/3)?2:e.hp<=Math.round(2*e.maxHp/3)?1:0;
 // Finish the promised return stroke before changing stances.
 if(e.duelPhase==null||(!e.linked&&phase>e.duelPhase)){
  e.duelPhase=e.duelPhase==null?0:phase;
  e.ventressTurn=0;
  const t=g.trainTest;
  t.notice=stances[e.duelPhase].line;t.noticeUntil=t.time+4;
 }
 const stance=stances[e.duelPhase];
 e.speed=stance.speed;
 const next=stance.beats[e.ventressTurn%stance.beats.length];
 // Cover the long side of the landing even if the next planned cut is short.
 return !e.linked&&range>78&&next.style!=='lunge'?beat('lunge',.63,.7):next;
}

function interrupt(e,dt){
 let disabled=false;
 for(const key of ['frozen','stun','sleeping'])if(e[key]>0){
  e[key]=Math.max(0,e[key]-dt);disabled=true;
 }
 if(e.state==='snared'){
  disabled=true;e.timer-=dt;
  if(e.timer<=0)e.state='hunt';
 }
 return disabled;
}
function recover(e,seconds,linked=false){
 e.ventressMove=null;e.ventressRecovery=seconds;e.linked=linked;
 e.moving=false;
 if(e.state!=='snared')e.state=linked?'hunt':'recover';
}
function begin(g,e,target,dt){
 const range=distance(e,target),spirit=e.trialRole==='spirit',shadow=e.trialRole==='shadow';
 const move=spirit?beat('pulse',.94,1.45):shadow?mirrorBeat(e):ventressBeat(g,e,range);
 const reach=spirit?168:move.reach-5;
 if(range>reach||!clearShot(g,e,target)){
  // Breaking contact ends the chain. Don't hold a health threshold while
  // chasing someone who has already escaped the promised follow-up.
  if(e.linked&&range>96)e.linked=false;
  e.moving=navigateEnemy(g,e,target,dt);
  return;
 }
 const aim=Math.atan2(target.y-e.y,target.x-e.x),fx=Math.cos(aim),fy=Math.sin(aim);
 const origin=spirit?target:e;
 Object.assign(e,{faceX:fx,faceY:fy,state:'windup'});
 e.ventressMove={...move,x:origin.x,y:origin.y,fx,fy,aim,age:0,hits:[],castHp:e.hp};
 if(shadow)delete e.echo;
 e.ventressTurn=(e.ventressTurn||0)+1;
}
function advanceLunge(g,e,m,progress){
 const from=(e.x-m.x)*m.fx+(e.y-m.y)*m.fy;
 const end=m.reach*progress;
 for(let along=from;!m.stopped&&along<end;){
  along=Math.min(end,along+4);
  const x=m.x+m.fx*along,y=m.y+m.fy*along;
  if((!e.trialRole&&!reedwatchArenaAt(x,y))||g.blocked(x,y,9,false,false,false,0))m.stopped=true;
  else Object.assign(e,{x,y,moving:true});
 }
 return from;
}
function strike(g,e,party,dt){
 const m=e.ventressMove,previous=m.age;
 m.age+=dt;
 if(m.style==='pulse'&&previous<m.tell&&e.hp<m.castHp){recover(e,1.15);return;}
 if(m.age<m.tell)return;
 if(previous<m.tell){e.state='attack';g.onSound?.('swing',e);}
 const progress=Math.min(1,(m.age-m.tell)/m.active),lunge=m.style==='lunge';
 const from=lunge?advanceLunge(g,e,m,progress):0;
 const to=(e.x-m.x)*m.fx+(e.y-m.y)*m.fy;
 if(damageDebug.enemy){if(lunge)traceLane(g,'enemy',m.x,m.y,m.aim,Math.max(0,from-4),Math.min(m.reach,to+7),m.width,'Duel lunge • actual travelled slice',e);else traceSector(g,'enemy',m.x,m.y,m.reach,m.fx,m.fy,m.halfAngle*360/Math.PI,'Duel attack • center test',e);}
 for(const p of party){
  if(m.hits.includes(p.id)||(p.jumpHeight||0)>18)continue;
  const dx=p.x-m.x,dy=p.y-m.y,forward=dx*m.fx+dy*m.fy;
  const range=Math.hypot(dx,dy),cross=Math.abs(dx*m.fy-dy*m.fx);
  // Only the travelled slice is dangerous. Crossing behind her is a safe dodge.
  const hit=lunge?forward>=Math.max(0,from-4)&&forward<=Math.min(m.reach,to+7)&&cross<=m.width:
   range<=m.reach&&(range<1||forward/range>=Math.cos(m.halfAngle));
  if(hit&&clearShot(g,e,p)){m.hits.push(p.id);g.hurt(p,e.damage*m.damage,e);}
 }
 // Attacking into an echo gives the shadow a follow-up. Let it miss in
 // silence and the full recovery is yours.
 if(progress>=1)recover(e,e.trialRole==='shadow'&&e.echo ? .32 : m.recover,m.linked);
}

export function tickVentress(g,e,targets,dt){
 e.moving=false;e.flash=Math.max(0,(e.flash||0)-dt);
 const party=targets.filter(p=>p.hp>0&&!p.room&&!p.disconnected&&!p.unavailable&&!p.swimming&&!p.underBridge&&
  !p.trainRide&&!p.vehicleId&&!p.pirateRide&&!p.broomMount&&!p.wingHover&&
  (e.trialRole?g.players.includes(p):reedwatchArenaAt(p.x,p.y,16)));
 const target=party.reduce((best,p)=>!best||distance(e,p)<distance(e,best)?p:best,null);
 if(interrupt(e,dt)||!target){
  recover(e,.45);delete e.echo;
  if(!target&&!e.trialRole)Object.assign(e,{x:e.homeX,y:e.homeY});
  return;
 }
 if(e.trialRole==='shadow')readEcho(e,target,dt);
 if(e.ventressRecovery>0){
  e.ventressRecovery=Math.max(0,e.ventressRecovery-dt);
  return;
 }
 if(e.ventressMove)strike(g,e,party,dt);
 else begin(g,e,target,dt);
}
