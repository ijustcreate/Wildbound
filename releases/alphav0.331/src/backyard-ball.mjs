import {LobbyFireplaceBall} from './lobby-fireplace-ball.mjs';
import {mapleWestActive} from './car-time.mjs';

const balls=new WeakMap();
export function backyardBall(house){
 const floor=house?.floors?.[0];
 if(house?.name!=='The Garden Villa'||!floor)return null;
 if(!balls.has(floor)){
  const ball=new LobbyFireplaceBall();
  Object.assign(ball,{id:-90401,x:floor.x+236,y:floor.y-130,fireplaceGoal:false,floating:false});
  balls.set(floor,ball);
 }
 return balls.get(floor);
}

// The private yard prop participates in ordinary player attacks, but never in
// persistent enemy lists, enemy AI, spawn counts, or body separation.
export function backyardCombatBall(g,source){
 if(g.trainTest?.design?.activeRoom||g.house?.name!=='The Garden Villa'||source?.hostile)return null;
 const player=(g.players||[]).find(p=>p===source||(source?.owner!=null&&p.id===source.owner));
 if(!player||player.room||mapleWestActive(g,player))return null;
 if(player===source&&(player.ui||player.vehicleId||player.bedRest||player.hp<=0||player.swimming))return null;
 return backyardBall(g.house);
}

export function stepBackyardBall(g,dt){
 const ball=backyardBall(g.house);
 if(!ball||!(dt>0))return;
 // Match the lobby practice target's hit flash and text lifetime even at rest.
 ball.reportRemaining=Math.max(0,(ball.reportRemaining||0)-dt);
 ball.flash=Math.max(0,ball.flash-dt);
 ball.state='idle';
 if(ball.combatText.length){
  for(const [index,line] of ball.combatText.entries()){
   line.age+=dt;line.life-=dt;
   line.offset+=(index*19-line.offset)*(1-Math.exp(-dt*24));
  }
  ball.combatText=ball.combatText.filter(line=>line.life>0);
 }
 const f=g.house.floors[0],pools=g.house.pools||[];
 const wet=(x,y)=>pools.some(p=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h);
 ball.floating=wet(ball.x,ball.y);
 // Surface swimmers can nudge the floating ball by facing and swimming into it.
 // There is no interact prompt or kick underwater, and a stationary swimmer cannot launch it.
 if(ball.floating)for(const p of g.players||[]){
  if(!p.swimming||!p.moving||p.room||p.ui||p.vehicleId||p.hp<=0||p.diveDepth>.12)continue;
  const fx=p.faceX||0,fy=p.faceY||0,len=Math.hypot(fx,fy);
  const dx=ball.x-p.x,dy=ball.y-p.y,near=Math.hypot(dx,dy);
  if(len===0||near>22||(near>3&&dx*fx+dy*fy<near*len*.5))continue;
  const speed=100;
  ball.vx=fx/len*speed;ball.vy=fy/len*speed;ball.lastTouch=p.id;
  break;
 }
 if(!ball.vx&&!ball.vy)return;
 if(ball.floating){
  const drag=Math.exp(-2.8*dt);
  ball.vx*=drag;ball.vy*=drag;
 }
 ball.step(dt,(x,y,r)=>x<f.x-144+r||x>f.x+784-r||y<f.y-320+r||y>f.y-r||
  !!g.blocked?.(x,y,r,false,true,false,0));
 ball.floating=wet(ball.x,ball.y);
}
