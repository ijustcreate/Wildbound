import {LobbyFireplaceBall} from './lobby-fireplace-ball.mjs';

const balls=new WeakMap();
export function backyardBall(house){
 const floor=house?.floors?.[0];
 if(house?.name!=='The Garden Villa'||!floor)return null;
 if(!balls.has(floor)){
  const ball=new LobbyFireplaceBall();
  Object.assign(ball,{x:floor.x+236,y:floor.y-130});
  balls.set(floor,ball);
 }
 return balls.get(floor);
}

export function stepBackyardBall(g,dt){
 const ball=backyardBall(g.house);
 if(!ball||(!ball.vx&&!ball.vy))return;
 const f=g.house.floors[0];
 ball.step(dt,(x,y,r)=>x<f.x-144+r||x>f.x+784-r||y<f.y-320+r||y>f.y-r||
  g.house.pools?.some(p=>x>p.x-r&&x<p.x+p.w+r&&y>p.y-r&&y<p.y+p.h+r)||
  !!g.blocked?.(x,y,r,false,false,false,0));
}
