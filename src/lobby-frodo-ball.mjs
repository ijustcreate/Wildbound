import {LOBBY_BOARD} from './lobby-board.mjs';
import {LOBBY_FLOOR} from './lobby-geometry.mjs';
import {LOBBY_BALL_RADIUS} from './lobby-fireplace-ball.mjs';
import {FRODO} from './lobby-board-cat.mjs';

// This is a local resident activity, not a second ball or a new collision body.
// Only an actual rolling player kick can invite a chase; batting changes the
// existing ball's velocity and lets LobbyFireplaceBall.step handle its physics.
const CENTER={x:LOBBY_BOARD.x+LOBBY_BOARD.w/2,y:LOBBY_BOARD.y+LOBBY_BOARD.h/2};
const CAT_RADIUS=6, INVITE_RADIUS=166, CHASE_RADIUS=200, SWAT_RADIUS=19;
const COOLDOWN=3.2, CHASE_TIME=4.2, SWAT_TIME=.47;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const validPlayer=p=>p&&p.id!=null&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&!p.panel&&!p.ui&&!p.ready&&!p.disconnected;
const busy=party=>party.some(p=>p.panel||p.ui||p.ready);
const liveBall=b=>b&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.vx)&&Number.isFinite(b.vy)&&!(b.goalTime>0)&&b.respawnAge==null;
const invite=(ball,party)=>liveBall(ball)&&dist(ball,CENTER)<=INVITE_RADIUS&&Math.hypot(ball.vx,ball.vy)>=18&&
  ball.lastKicker!=null&&ball.lastTouch===ball.lastKicker&&party.some(p=>validPlayer(p)&&p.id===ball.lastKicker);
function safe(x,y,r,blocked){
 const {left,top,right,bottom}=LOBBY_FLOOR;
 return x-r>=left&&x+r<=right&&y-r>=top&&y+r<=bottom&&!blocked(x,y,r);
}
function ray(a,b,blocked,r=CAT_RADIUS){
 const n=Math.max(1,Math.ceil(dist(a,b)/5));
 for(let i=1;i<=n;i++)if(!safe(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r,blocked))return false;
 return true;
}
function path(a,b,blocked){
 if(!safe(b.x,b.y,CAT_RADIUS,blocked))return null;
 if(ray(a,b,blocked))return [b];
 const cell=14,point=(x,y)=>({x:x*cell,y:y*cell}),key=(x,y)=>x+','+y;
 const sx=Math.round(a.x/cell),sy=Math.round(a.y/cell),queue=[],seen=new Map();
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
  const x=sx+dx,y=sy+dy,p=point(x,y),k=key(x,y);
  if(safe(p.x,p.y,CAT_RADIUS,blocked)&&ray(a,p,blocked)){queue.push({x,y,k});seen.set(k,null);}
 }
 // Bounded local BFS, never routes through the board or wall.
 const bounds={left:Math.min(a.x,b.x)-112,right:Math.max(a.x,b.x)+112,top:Math.min(a.y,b.y)-112,bottom:Math.max(a.y,b.y)+112};
 for(let i=0;i<queue.length&&i<720;i++){
  const at=queue[i],p=point(at.x,at.y);
  if(dist(p,b)<cell*2.3&&ray(p,b,blocked)){
   const result=[b];let k=at.k;while(k){const [x,y]=k.split(',').map(Number);result.unshift(point(x,y));k=seen.get(k);}return result;
  }
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=at.x+dx,y=at.y+dy,k=key(x,y),q=point(x,y);
   if(seen.has(k)||q.x<bounds.left||q.x>bounds.right||q.y<bounds.top||q.y>bounds.bottom||
      !safe(q.x,q.y,CAT_RADIUS,blocked)||!ray(p,q,blocked))continue;
   seen.set(k,at.k);queue.push({x,y,k});
  }
 }
 return null;
}
function walk(s,to,dt,blocked){
 const d=dist(s,to);if(d<.04){s.moving=false;return true;}
 const dx=(to.x-s.x)/d,dy=(to.y-s.y)/d,n=Math.min(d,dt*123),p={x:s.x+dx*n,y:s.y+dy*n};
 if(!ray(s,p,blocked)){s.moving=false;return false;}
 s.x=p.x;s.y=p.y;s.faceX=dx;s.faceY=dy;s.phase=(s.phase||0)+n*.06;s.moving=n>0;
 return n>=d;
}
function choosePath(s,ball,p,blocked){
 // Prefer a short predicted interception, on the ball's far side from the
 // player, but try several actual contact points if furniture is in the way.
 const predicted={x:ball.x+ball.vx*.2,y:ball.y+ball.vy*.2};
 const spots=ray(ball,predicted,blocked,LOBBY_BALL_RADIUS)?[predicted,ball]:[ball];
 for(const b of spots){
  const angle=Math.atan2(b.y-p.y,b.x-p.x);
  const near=Math.atan2(s.y-b.y,s.x-b.x);
  const choices=[angle,angle+.8,angle-.8,angle+1.57,angle-1.57,near,near+.8,near-.8]
   .map(a=>({x:b.x+Math.cos(a)*14,y:b.y+Math.sin(a)*14}))
   .filter(q=>safe(q.x,q.y,CAT_RADIUS,blocked)&&ray(q,b,blocked,2))
   .sort((a,b)=>dist(s,a)-dist(s,b));
  for(const q of choices){const r=path(s,q,blocked);if(r)return r;}
 }
 return null;
}
function age(s,dt){
 s.elapsed=(s.elapsed||0)+dt;s.hearts=Math.max(0,(s.hearts||0)-dt);s.emoteTime=Math.max(0,(s.emoteTime||0)-dt);
}
function finish(s,blocked,cooldown=COOLDOWN){
 s.ballCooldown=Math.max(s.ballCooldown||0,cooldown);s.ballPlay=null;delete s.ballPaw;s.moving=false;
 s.stage='back-to-stand';s.path=path(s,FRODO,blocked)||[];
}
function swat(s,ball,p,onBat){
 const dx=p.x-ball.x,dy=p.y-ball.y,d=Math.hypot(dx,dy);
 if(d<5)return false;
 // Drag is native. A smaller-than-player kick reaches roughly the original
 // kicker, without launching the ball through the entire lobby.
 const speed=Math.max(125,Math.min(290,(d-10)*1.32+18));
 ball.vx=dx/d*speed;ball.vy=dy/d*speed;ball.lastTouch='board-cat';
 s.faceX=ball.x-s.x;s.faceY=ball.y-s.y;s.moving=false;
 s.ballPaw=.4;s.ballPlay.swipe=SWAT_TIME;s.ballPlay.batted=true;
 onBat(s,ball);return true;
}
/** Return true only while owning Frodo's movement this tick. */
export function tickFrodoBall(s,dt,party,{ball,blocked=()=>false,onBat=()=>{}}={}){
 if(!s||!(dt>0)||!Number.isFinite(dt))return false;
 party=party||[];
 s.ballCooldown=Math.max(0,(s.ballCooldown||0)-dt);
 const wasPlaying=s.stage==='ball-play';
 if(!wasPlaying){
  if(s.stage!=='active'||s.followOwner!=null||s.ballCooldown>0||busy(party)||!invite(ball,party))return false;
  const p=party.find(p=>validPlayer(p)&&p.id===ball.lastKicker);
  const route=choosePath(s,ball,p,blocked);
  if(!route){s.ballCooldown=.6;return false;}
  s.stage='ball-play';
  s.ballPlay={id:p.id,age:0,replan:0,path:route,batted:false,swipe:0};
 }
 const act=s.ballPlay;
 if(!act){finish(s,blocked);return false;}
 age(s,dt);act.age+=dt;
 if(busy(party)||!liveBall(ball)){finish(s,blocked);return true;}
 if(act.batted){
  act.swipe-=dt;s.ballPaw=.4+.6*Math.max(0,Math.min(1,1-act.swipe/SWAT_TIME));
  if(act.swipe<=0)finish(s,blocked);
  return true;
 }
 const p=party.find(p=>validPlayer(p)&&p.id===act.id);
 // A second human touch belongs to that new interaction, not Frodo's stale
 // chase. Never take a ball into a menu, through a wall, or across the lobby.
 if(!p||ball.lastKicker!==act.id||ball.lastTouch!==act.id||act.age>CHASE_TIME||dist(ball,CENTER)>CHASE_RADIUS){
  finish(s,blocked);return true;
 }
 if(dist(s,ball)<=SWAT_RADIUS&&ray(s,ball,blocked,2)){
  if(!swat(s,ball,p,onBat))finish(s,blocked);
  return true;
 }
 act.replan-=dt;
 if(act.replan<=0||!act.path?.length){
  act.path=choosePath(s,ball,p,blocked);act.replan=.18;
  if(!act.path){finish(s,blocked);return true;}
 }
 if(walk(s,act.path[0],dt,blocked))act.path.shift();
 return true;
}
