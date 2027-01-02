import {ARENA_BOARD_X,ARENA_FLOOR,ARENA_WIDTH,moveArenaBody} from './tv-arena-level.mjs';
import {resolveTvFlyingSolids} from './tv-arena-roster.mjs';

// Each row is a phase's attack sequence. Warnings are locked to the snapshot
// taken at the start of the windup, including when another player takes aggro.
export const BOSSES=[
 {id:'rootmaw',name:'Rootmaw',color:'#b8e580',w:72,h:64,tip:'Jump the waves. Step out of marked roots.',
  patterns:[['pound','roots'],['bound','roots','pound'],['roots','bound','pound','bound']]},
 {id:'vesper',name:'Vesperwing',color:'#acdaff',w:52,h:54,tip:'Dash through the stars to reflect them.',
  patterns:[['fan','dive'],['orbit','dive','fan'],['dive','fan','orbit','dive']]},
 {id:'kiln',name:'The Kiln King',color:'#ffac68',w:64,h:66,tip:'Dodge the hammers. Jump the furnace beam.',
  patterns:[['hammer','beam'],['forge','hammer','beam'],['beam','forge','hammer','forge']]}
];
export const ATTACKS={
 pound:['Fault line',.92,.32],roots:['Root snare',1.05,.48],bound:['Quarry leap',.82,.82],
 fan:['Starfall',.85,.34],orbit:['Moonburst',1,.42],dive:['Night dive',.86,.58],
 hammer:['Hammer rain',1.15,.48],beam:['Furnace beam',1,.46],forge:['Crossfire',1.1,.68]
};
export const nextBoss=m=>BOSSES[(m.bossCount||0)%BOSSES.length];
export const currentBoss=m=>m.enemies.find(e=>e.alive&&e.boss);
export const bossAvailable=m=>Math.max(m.roundsCleared,m.rollsTaken||0)>=2&&!currentBoss(m)&&!m.waveQueue.some(q=>q.boss);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const safeX=x=>clamp(x,74,ARENA_WIDTH-74);
export function bossGate(m){
 const gates=[-265,265,-415,415].map(dx=>({x:ARENA_BOARD_X+dx,y:ARENA_FLOOR,face:-Math.sign(dx)}));
 const distance=g=>Math.min(...[...m.players.values()].filter(p=>!p.unavailable).map(p=>Math.hypot(p.x-g.x,p.y-g.y)));
 const nearby=gates.slice(0,2).sort((a,b)=>distance(b)-distance(a));
 return distance(nearby[0])>105?nearby[0]:gates.sort((a,b)=>distance(b)-distance(a))[0];
}
export function awakenBoss(m,e,boss){
 const players=[...m.players.values()].filter(p=>!p.unavailable).length;
 const maxHp=18+6*Math.max(0,players-1);
 Object.assign(e,{boss,champion:true,w:boss.w,h:boss.h,hp:maxHp,maxHp,speed:0,
   stage:1,turn:0,state:'enter',timer:0,duration:.95,emerging:0,grounded:true,attack:null});
}
function state(e,name,duration){
 e.state=name;e.duration=duration;e.timer=0;
}
export function clearBossShots(m,e){
 m.projectiles=m.projectiles.filter(s=>s.source!==e.id||s.friendly);
}
export function hurtBoss(m,e,damage){
 if(e.state==='enter'||e.state==='shift')return;
 const boundary=e.maxHp*(3-e.stage)/3;
 e.hp=Math.max(boundary,e.hp-damage);e.hit=.18;
 if(e.hp>boundary)return;
 clearBossShots(m,e);e.attack=null;
 if(!e.hp){
  m.defeat(e);m.bossKills=(m.bossKills||0)+1;
  for(const p of m.players.values())if(!p.unavailable){
   p.hp=Math.min(3,p.hp+1);p.dashCooldown=0;
  }
  m.message=e.boss.name+' defeated! Party heals one heart.';
  return;
 }
 e.stage++;e.turn=0;e.vx=e.vy=0;
 state(e,'shift',1.05);
 m.message=e.boss.name+' · Phase '+e.stage+' of 3';
}
function aim(m,e,p){
 const {patterns,id}=e.boss,sequence=patterns[e.stage-1];
 const kind=sequence[e.turn++%sequence.length];
 const [,delay,active]=ATTACKS[kind];
 const targetY=Math.min(ARENA_FLOOR,Math.max(139,p.y));
 const a=e.attack={kind,x:e.x,y:e.y,tx:safeX(p.x),ty:targetY,active};
 e.face=Math.sign(p.x-e.x)||e.face;
 if(kind==='bound'||kind==='dive'){
  a.tx=safeX(e.x+clamp(p.x-e.x+(kind==='dive'?e.face*85:0),-450,450));
  a.ty=kind==='bound'?ARENA_FLOOR:targetY-3;
  a.arc=kind==='bound'?118:0;
 }
 if(kind==='roots'||kind==='hammer'){
  const gap=kind==='hammer'?106:86;
  const count=e.stage===1?1:e.stage===2?3:5;
  a.columns=Array.from({length:count},(_,i)=>a.tx+(i-(count-1)/2)*gap).filter(x=>x>38&&x<ARENA_WIDTH-38);
 }
 if(kind==='fan'||kind==='orbit'){
  const angle=Math.atan2(p.y-26-(e.y-e.h/2),p.x-e.x);
  const n=kind==='orbit'?6+e.stage*2:1+e.stage*2;
  a.angles=Array.from({length:n},(_,i)=>angle+(kind==='orbit'?2*Math.PI*i/n:(i-(n-1)/2)*.29));
 }
 if(id==='kiln')a.lineY=targetY-16;
 state(e,'warn',delay-(e.stage-1)*.065);
}
export function bossPosition(a,t){
 return {x:a.x+(a.tx-a.x)*t,y:a.y+(a.ty-a.y)*t-4*a.arc*t*(1-t)};
}
function burst(m,e){
 const a=e.attack;
 if(a.angles)for(const angle of a.angles){
  const v=145+e.stage*24;
  m.projectiles.push({kind:'spark',source:e.id,x:e.x,y:e.y-e.h/2,vx:v*Math.cos(angle),vy:v*Math.sin(angle),life:2.5,damage:1,friendly:false});
 }
 if(a.kind==='pound'||a.kind==='bound'){
  for(const side of [-1,1])for(let j=0;j<(e.stage===3?2:1);j++){
   m.projectiles.push({kind:'quake',source:e.id,x:e.x+side*32,y:e.y-7,vx:side*(j?165:310),vy:0,life:1.95,damage:1,friendly:false});
  }
 }
}
export function beamLanes(a,t){
 if(a.kind==='beam')return [[Math.min(a.x,a.x+Math.sign(a.tx-a.x||1)*620),a.lineY,620]];
 if(a.kind==='forge')return [[a.tx-300+t*265,a.lineY,62],[a.tx+238-t*265,a.lineY,62]];
 return [];
}
function applyAttack(m,e,t){
 const a=e.attack;
 if(a.arc!==undefined){
  const old={x:e.x,y:e.y};
  Object.assign(e,bossPosition(a,t));resolveTvFlyingSolids(m,e,old);
 }
 for(const p of m.players.values()){
  if(p.menuPaused||p.tubeTransit||p.unavailable)continue;
  const top=p.y-(p.bodyHeight||58);
  const hit=a.columns?.some(x=>Math.abs(x-p.x)<27&&p.y>a.ty-68&&top<a.ty+3);
  const beam=beamLanes(a,t).some(([x,y,w])=>p.x+10>x&&p.x-10<x+w&&p.y>y-7&&top<y+7);
  if(hit||beam)m.hurt(p);
 }
}
export function tickBoss(m,e,dt){
 const targets=[...m.players.values()].filter(p=>!p.menuPaused&&!p.tubeTransit&&!p.unavailable);
 if(!targets.length)return;
 const p=targets.sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];
 e.timer+=dt;
 const t=Math.min(1,e.timer/e.duration);
 if(e.state==='enter'||e.state==='shift'){
  if(t===1)state(e,'rest',.55);
  return;
 }
 if(e.state==='warn'){
  if(t===1){
   state(e,'strike',e.attack.active);
   if(e.attack.kind!=='bound')burst(m,e);
  }
  return;
 }
 if(e.state==='strike'){
  applyAttack(m,e,t);
  if(t===1){
   if(e.attack.kind==='bound')burst(m,e);
   e.attack=null;state(e,'rest',1.12-e.stage*.13);
  }
  return;
 }
 const dx=p.x-e.x;
 if(Math.abs(dx)>610){
  e.x=safeX(p.x-Math.sign(dx)*255);e.y=ARENA_FLOOR;
  resolveTvFlyingSolids(m,e,{x:e.x,y:e.y});
  state(e,'enter',.85);return;
 }
 e.face=Math.sign(dx)||e.face;
 if(e.boss.id==='rootmaw'){
  e.vx=Math.abs(dx)>112?e.face*(54+e.stage*15):0;
  moveArenaBody(e,dt,m.solids,ARENA_WIDTH,{half:e.w/2,height:e.h});
 }else{
  const old={x:e.x,y:e.y};
  const high=e.boss.id==='vesper'?100:28;
  e.x+=clamp(dx-e.face*185,-146,146)*dt;
  e.y=clamp(e.y+(clamp(p.y-high-e.y,-138,138)+Math.sin(e.age*5)*34)*dt,145,ARENA_FLOOR);
  resolveTvFlyingSolids(m,e,old);
 }
 if(t===1)aim(m,e,p);
}
