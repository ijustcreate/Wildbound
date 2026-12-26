import {LobbyFireplaceBall} from './lobby-fireplace-ball.mjs';

const balls=new WeakMap();
export function backyardBall(house){
 const floor=house?.floors?.[0];
 if(house?.name!=='The Garden Villa'||!floor)return null;
 if(!balls.has(floor)){
  const ball=new LobbyFireplaceBall();
  Object.assign(ball,{x:floor.x+236,y:floor.y-130,fireplaceGoal:false,floating:false});
  balls.set(floor,ball);
 }
 return balls.get(floor);
}

export function stepBackyardBall(g,dt){
 const ball=backyardBall(g.house);
 if(!ball||!(dt>0))return;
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
