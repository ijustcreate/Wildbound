import {damageDebug,traceRing,traceCross} from './damage-range-debug.mjs';
export const VIGIL_ROOM='castle-greyhaven-4';
export const sentries=[[480,308,36,18,'warden'],[420,326,22,16,'watch'],[540,326,22,16,'watch']];
const bossName='Aldren, the Last Warden';

export function tickVigilCrypt(g,origin){
 const t=g.trainTest;
 if(t.design.activeRoom!==VIGIL_ROOM||t.vigilStage==='cleared')return;
 if(t.vigilStage==='awake'){
  if(g.enemies.some(e=>e.vigilRole&&!e.defeated))return;
  t.vigilStage='cleared';
  g.message('The vigil has ended. Greyhaven rests.');
  g.persist?.();
  return;
 }
 const party=g.players.filter(p=>p.hp>0&&!p.room);
 if(!party.some(p=>sentries.some(([x,y])=>Math.hypot(p.x-origin.x-x,p.y-origin.y-y)<=108)))return;
 t.vigilStage='awake';
 for(const [lx,ly,,,role] of sentries){
  const boss=role==='warden',kind=boss?'skeleton_boss':'skeleton';
  const x=origin.x+lx,y=origin.y+ly,hp=boss?320+100*(party.length-1):42;
  const e={id:g.nextId++,kind,skin:kind,group:'vigil',vigilRole:role,boss,x,y,homeX:x,homeY:y,
   faceX:0,faceY:1,step:0,orbit:lx<480?1:-1,state:'hunt',cooldown:.5,attack:0,flash:0,
   spawnReadyAt:g.time+.68,equipment:boss?{cape:'warlock_cape'}:{}};
  g.configureCreature(e,false);
  Object.assign(e,{hp,maxHp:hp,faction:'enemy',speed:boss?46:57,damage:boss?16:8});
  if(boss)Object.assign(e,{name:bossName,vigilDelay:.35,vigilTurn:0});
  g.enemies.push(e);
  g.effects.push({x,y:y-35,text:boss?'AWAKEN':'!',color:'#ffe4a1',life:.72});
  if(boss)g.onSound?.('magic',e);
 }
 g.persist?.();
}

// Coordinates are locked on cast. Both the painter and damage test use the same footprint.
export function vigilHit(zone,p){
 const x=p.x-zone.x,y=p.y-zone.y;
 if(zone.shape==='cross'){
  const [a,b]=zone.diagonal?[(x+y)*Math.SQRT1_2,(y-x)*Math.SQRT1_2]:[x,y];
  return Math.min(Math.abs(a),Math.abs(b))<=zone.width&&Math.max(Math.abs(a),Math.abs(b))<=zone.radius;
 }
 const d=Math.hypot(x,y);
 return d>=zone.inner&&d<=zone.radius;
}
function warn(g,e,phase,zone,duration){
 const s=phase(e,'windup',duration);
 s.vigil=zone;
 e.vigilDelay=2.4; // An interrupted cast must leave time for ordinary attacks.
 e.attack=0;
 g.onSound?.('magic',e);
}

// Specials take the place of a normal approach. The native windup can be
// interrupted, and the ordinary recovery grants Wildbound's opening bonus.
export function tickWarden(g,e,dt,targets,phase){
 const s=e.speciesCombat;
 e.vigilDelay=Math.max(0,e.vigilDelay-dt);
 const enraged=e.hp<=e.maxHp/2;
 if(!e.vigilEnraged&&enraged){
  e.vigilEnraged=true;
  e.vigilDelay=0;
  g.effects.push({x:e.x,y:e.y-42,text:'BROKEN SEAL',life:1,color:'#ffb474'});
 }
 if(s.phase==='windup'&&s.vigil){
  const z=s.vigil;
  e.timer=s.remaining-=dt;
  if(e.timer>0)return true;
  g.onSound?.('arenaLandingHeavy',e);
  if(damageDebug.enemy){if(z.shape==='cross')traceCross(g,'enemy',z.x,z.y,z.radius,z.width,z.diagonal?Math.PI/4:0,'Warden cross',e);else traceRing(g,'enemy',z.x,z.y,z.radius,z.inner,'Warden ring',e);}
  for(const p of targets)if(p.hp>0&&!p.room&&vigilHit(z,p))g.hurt(p,z.shape==='cross'?16:19,e);
  if(z.follow){
   const next=z.shape==='cross'?{...z,diagonal:true}:{...z,inner:z.radius,radius:156};
   warn(g,e,phase,{...next,follow:false},.94);
  }else{
   phase(e,'recover',1.45);
   e.attack=.34;
   e.vigilDelay=enraged?3.2:4.25;
  }
  return true;
 }
 if(s.phase!=='approach'||e.vigilDelay>0||!targets.length)return false;
 const p=targets.reduce((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)<Math.hypot(b.x-e.x,b.y-e.y)?a:b);
 const d=Math.hypot(p.x-e.x,p.y-e.y)||1;
 e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d;
 const cross=e.vigilTurn++%2===1;
 const zone=cross?{shape:'cross',x:p.x,y:p.y,radius:178,width:16,follow:enraged}:
  {shape:'ring',x:e.x,y:e.y,inner:0,radius:82,follow:true};
 warn(g,e,phase,zone,cross?1.15:1.25);
 return true;
}
