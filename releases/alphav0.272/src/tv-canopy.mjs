import {ARENA_WIDTH,ARENA_FLOOR,moveArenaBody} from './tv-arena-level.mjs';
import {resolveTvFlyingSolids} from './tv-arena-roster.mjs';

export const CANOPY_EVENTS={
  vault:{name:'Acorn avalanche',goal:'Stomp Vaultnuts to send their shockwaves back',hint:'Stomp a knight to reverse its ground wave',color:'#ffbd6a',face:'Vault',roster:['vaultnut','bramblecap','mossback']},
  lantern:{name:'Lantern flight',goal:'Dash through lantern sparks to reflect them',hint:'Dash through gold sparks to reflect them',color:'#8df5e5',face:'Moths',roster:['lanternwing','thornwing','sporecap']},
};
export const CANOPY_STATS={
  vaultnut:{w:34,h:36,speed:46,hp:2},
  lanternwing:{w:30,h:28,speed:80,hp:2},
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function groundWave(m,e,owner){
  for(const sign of [-1,1])m.projectiles.push({kind:'quake',friendly:owner!=null,owner,x:e.x+sign*20,y:e.y-6,vx:sign*245,vy:0,life:.87,damage:2,hitIds:[]});
}
function lantern(m,e,dt,p){
  const old={x:e.x,y:e.y};
  e.recoil=Math.max(0,(e.recoil||0)-dt);
  if(e.recoil>0){e.x-=e.face*dt*64;e.y-=dt*36;}
  else if(!e.volley&&p){
    const dx=p.x-e.x;
    e.face=Math.sign(dx)||e.face;
    e.x+=clamp(dx-e.face*145,-80,80)*dt;
    e.y+=clamp(p.y-97-e.y,-92,92)*dt+Math.cos(e.age*5+e.phase)*24*dt;
    if(e.cooldown<=0&&Math.abs(dx)<340&&Math.abs(e.y-p.y)<180){
      e.volley={age:0,angle:Math.atan2(p.y-24-(e.y-14),p.x-e.x)};
    }
  }
  e.x=clamp(e.x,42,ARENA_WIDTH-42);e.y=clamp(e.y,105,ARENA_FLOOR-36);
  if(resolveTvFlyingSolids(m,e,old)){e.volley=null;return false;}
  if(e.volley&&(e.volley.age+=dt)>=.95){
    for(const offset of [-.32,0,.32]){
      const a=e.volley.angle+offset;
      m.projectiles.push({kind:'spark',source:e.id,friendly:false,x:e.x,y:e.y-14,vx:Math.cos(a)*165,vy:Math.sin(a)*165,life:2.2,damage:1});
    }
    e.volley=null;e.cooldown=2.6;e.recoil=.24;
  }
  return false;
}

// Windups lock direction. A moving explorer can bait a leap or dodge past a rush.
export function moveCanopyEnemy(m,e,dt,p){
  e.cooldown=Math.max(0,e.cooldown-dt);
  if(e.kind==='lanternwing')return lantern(m,e,dt,p);
  const knight=e.kind==='vaultnut',turtle=e.kind==='mossback';
  const dx=p?p.x-e.x:Infinity;
  const drop=knight&&p&&p.y-e.y>80&&p.y-e.y<=145;
  if(e.dropThrough>0&&e.y>e.takeoffY+2&&e.vy>0)e.dropThrough=0;
  if(e.shell||e.wakeTime>0||e.hit>0){
    e.windup=null;e.rush=0;
    if(!e.shell)e.vx=0;
  }else if(e.rest>0){
    e.rest-=dt;e.vx=0;
  }else if(e.rush>0){
    e.rush-=dt;e.vx=e.face*200;
    if(e.rush<=0)e.rest=.52;
  }else if(e.windup){
    e.vx=0;
    const w=e.windup;w.age+=dt;
    if(w.age>=w.duration){
      e.windup=null;
      if(turtle)e.rush=.54;
      else{
        e.leap=w.vx;e.vy=knight?-468:-285;e.grounded=false;
        e.takeoffY=e.y;e.dropThrough=w.drop?1:0;
      }
    }
  }else if(e.leap==null&&e.grounded&&p&&(drop||Math.abs(p.y-e.y)<65)&&Math.abs(dx)<(knight?370:turtle?185:125)&&e.cooldown<=0&&e.speed){
    e.face=Math.sign(dx)||e.face;
    const duration=knight?.72:turtle?.58:.42;
    const flight=drop?1:knight?.74:.44;
    e.windup={age:0,duration,drop,flight,vx:clamp(dx/flight,-285,285)};
    e.vx=0;e.cooldown=knight?2.9:3.2;
  }
  if(e.leap!=null)e.vx=e.leap;
  const blocked=moveArenaBody(e,dt,m.solids,ARENA_WIDTH,{half:e.w/2,height:e.h});
  if(blocked&&e.leap!=null)e.leap=0;
  if(e.leap!=null&&e.grounded){
    e.leap=null;e.dropThrough=0;e.rest=knight?.85:.32;
    if(knight)groundWave(m,e);
  }
  return blocked;
}
