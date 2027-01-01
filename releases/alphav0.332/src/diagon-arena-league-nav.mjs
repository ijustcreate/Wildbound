import {ARENA_BOUNDS,diagonArenaBlocked,arenaFloorHeight} from './diagon-arena-layout.mjs';
const step=10,left=ARENA_BOUNDS.x,top=ARENA_BOUNDS.y,nx=Math.ceil(ARENA_BOUNDS.w/step),ny=Math.ceil(ARENA_BOUNDS.h/step),count=nx*ny;
const px=i=>left+(i%nx+.5)*step,py=i=>top+(Math.floor(i/nx)+.5)*step;
const cache=new Uint8Array(count);
const open=i=>i>=0&&i<count&&(cache[i]||=(diagonArenaBlocked(px(i),py(i),8)?2:1))===1;
export function arenaLeagueNearestClear(x,y){
 if(!diagonArenaBlocked(x,y,8))return {x,y};
 for(let r=5;r<=130;r+=5)for(let n=0;n<24;n++){const a=n*Math.PI/12,X=Math.round(x+Math.cos(a)*r),Y=Math.round(y+Math.sin(a)*r);if(!diagonArenaBlocked(X,Y,8))return{x:X,y:Y};}
 return null;
}
function segment(a,b){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4));for(let i=0;i<=n;i++){const t=i/n;if(diagonArenaBlocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,8))return false;}return true;}
function cell(a){const x=Math.floor((a.x-left)/step),y=Math.floor((a.y-top)/step);
 for(let r=0;r<=4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  const X=x+dx,Y=y+dy,i=Y*nx+X;if(X>=0&&X<nx&&Y>=0&&Y<ny&&open(i)&&segment(a,{x:px(i),y:py(i)}))return i;
 }return -1;}
export function arenaLeagueRoute(from,dest){
 const target=arenaLeagueNearestClear(dest.x,dest.y);if(!target)return [];
 if(segment(from,target))return [target];
 const src=cell(from),end=cell(target);if(src<0||end<0)return [];
 const parent=new Int32Array(count);parent.fill(-2);parent[src]=-1;
 const queue=new Int32Array(count);queue[0]=src;let tail=1;
 for(let head=0;head<tail&&parent[end]===-2;head++){
  const i=queue[head],x=i%nx,y=Math.floor(i/nx);
  // Four directions keep the actual collision radius clear at corners.
  for(const j of [x>0?i-1:-1,x<nx-1?i+1:-1,y>0?i-nx:-1,y<ny-1?i+nx:-1]){
   if(j<0||parent[j]!==-2||!open(j))continue;parent[j]=i;queue[tail++]=j;
  }
 }
 if(parent[end]===-2)return [];
 const reverse=[];for(let i=end;i>=0;i=parent[i])reverse.push({x:px(i),y:py(i)});reverse.reverse();reverse.push(target);
 // Smooth only through collision-clear native radius samples.
 const path=[];let anchor=from,index=0;while(index<reverse.length){let best=index;for(let j=Math.min(index+24,reverse.length-1);j>index;j--)if(segment(anchor,reverse[j])){best=j;break;}anchor=reverse[best];path.push(anchor);index=best+1;}
 return path;
}
export function leagueWalk(g,a,dest,dt,speed=64){
 if(!dest)return false;
 if(Math.hypot(a.x-dest.x,a.y-dest.y)<5){a.moving=false;a.walking=false;a.route=null;return true;}
 const route=a.route;if(route&&!route.points.length&&route.retryAfter>(g.time||0)&&Math.hypot(route.goal.x-dest.x,route.goal.y-dest.y)<13){a.moving=false;return false;}
 if(!route||!route.points.length||Math.hypot(route.goal.x-dest.x,route.goal.y-dest.y)>13){
  a.route={goal:{...dest},points:arenaLeagueRoute(a,dest),stuck:0,retryAfter:(g.time||0)+.5};
 }
 const path=a.route.points;if(!path.length){a.moving=false;return false;}
 while(path.length>1&&Math.hypot(a.x-path[0].x,a.y-path[0].y)<5)path.shift();
 const target=path[0],dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy);
 if(d<3){path.shift();return false;}
 a.faceX=dx/d;a.faceY=dy/d;
 const amount=Math.min(d,speed*dt),moved=g.moveActor(a,a.faceX*amount,a.faceY*amount);
 a.groundHeight=arenaFloorHeight(a.x,a.y);a.moving=moved>.02;a.walking=a.moving;a.step=(a.step||0)+moved*.13;a.moveSpeed=moved/Math.max(.001,dt);a.movementGait=a.moving?'walk':'idle';
 if(moved<.05){a.route.stuck+=dt;if(a.route.stuck>.65)a.route=null;}else a.route.stuck=0;
 return Math.hypot(a.x-dest.x,a.y-dest.y)<5;
}
