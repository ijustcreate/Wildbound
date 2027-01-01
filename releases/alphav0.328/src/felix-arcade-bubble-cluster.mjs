// Native arcade bubble film: buoyancy to a terminal speed, damped tangent
// contacts and a short-range film attraction. No mass transfer or merging.
const LEFT=17,RIGHT=367,TOP=32,BOTTOM=208;
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const approach=(a,b,k)=>a+(b-a)*k;
export const bubbleHalfWidth=b=>b.rx??b.r;
export const bubbleHalfHeight=b=>b.ry??b.r;
// A captive shell is a stable rounded octagon; use its real axis extents
// and corner face for narrow shelf collision and tangent contacts.
function cut(r,filled){return filled?Math.ceil(r*.65):Math.floor(r*.48);}
function solid(x,y,rx,ry,platforms,filled){
 for(const p of platforms){const dx=Math.abs(x-clamp(x,p.x,p.x+p.w)),dy=Math.abs(y-clamp(y,p.y,p.y+10));if(!filled){if(dx*dx+dy*dy<(rx-.12)*(rx-.12))return true;continue;}if(dx<rx-.12&&dy<ry-.12){const cx=cut(rx,true),cy=cut(ry,true);if(dx<=cx||dy<=cy||(dx-cx)/(rx-cx)+(dy-cy)/(ry-cy)<.99)return true;}}
 return false;
}
export function bubbleFits(x,y,r,platforms,ry=r,filled=false){return x>=LEFT+r-.01&&x<=RIGHT-r+.01&&y>=TOP+ry-.01&&y<=BOTTOM-ry+.01&&!solid(x,y,r,ry,platforms,filled);}
function fits(b,x,y,ps){return bubbleFits(x,y,bubbleHalfWidth(b),ps,bubbleHalfHeight(b),!!b.enemy);}
function reach(b,nx,ny){const rx=bubbleHalfWidth(b),ry=bubbleHalfHeight(b);if(!b.enemy)return rx;nx=Math.abs(nx);ny=Math.abs(ny);return Math.max(rx*nx+cut(ry,true)*ny,cut(rx,true)*nx+ry*ny);}
function radialContact(a,b,nx,ny){
 nx=Math.abs(nx);ny=Math.abs(ny);if(!a.enemy&&!b.enemy)return bubbleHalfWidth(a)+bubbleHalfWidth(b);
 // A normal-axis support distance alone leaves visible diagonal gaps for
 // elongated shells. Intersect the center ray with each Minkowski face.
 let result=reach(a,nx,ny)+reach(b,nx,ny);
 if(nx>1e-6)result=Math.min(result,(bubbleHalfWidth(a)+bubbleHalfWidth(b))/nx);
 if(ny>1e-6)result=Math.min(result,(bubbleHalfHeight(a)+bubbleHalfHeight(b))/ny);
 for(const q of [a,b])if(q.enemy){const rx=bubbleHalfWidth(q),ry=bubbleHalfHeight(q),ax=1/Math.max(1,rx-cut(rx,true)),ay=1/Math.max(1,ry-cut(ry,true)),len=Math.hypot(ax,ay),u=ax/len,v=ay/len,den=u*nx+v*ny;if(den>1e-6)result=Math.min(result,(reach(a,u,v)+reach(b,u,v))/den);}
 return result;
}
export function bubbleTouchRange(a,b){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);return d>1e-6?radialContact(a,b,dx/d,dy/d):bubbleHalfWidth(a)+bubbleHalfWidth(b);}
// Capturing a full-size foe beside a shelf occasionally starts the large
// shell inside the shelf. Find a nearby actual open position once, never
// reduce the radius or attach the enemy to a different bubble.
export function seatBubble(b,platforms){
 const rx=bubbleHalfWidth(b),ry=bubbleHalfHeight(b);b.x=clamp(b.x,LEFT+rx,RIGHT-rx);b.y=clamp(b.y,TOP+ry,BOTTOM-ry);
 if(fits(b,b.x,b.y,platforms))return true;
 const ox=b.x,oy=b.y;
 for(let d=4;d<=80;d+=4){for(let k=0;k<16;k++){const a=-Math.PI/2+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/8,x=clamp(ox+Math.cos(a)*d,LEFT+rx,RIGHT-rx),y=clamp(oy+Math.sin(a)*d,TOP+ry,BOTTOM-ry);if(fits(b,x,y,platforms)){b.x=x;b.y=y;return true;}}}
 // Dense authored shelves sometimes have no valid nearby full-size bubble.
 // Do not delete or shrink it; the limited vertical escape pass below will
 // continue moving it until its full collision volume clears a shelf.
 return false;
}
function allowedMove(b,dx,dy,platforms){
 const rx=bubbleHalfWidth(b),ry=bubbleHalfHeight(b),x=clamp(b.x+dx,LEFT+rx,RIGHT-rx),y=clamp(b.y+dy,TOP+ry,BOTTOM-ry);
 if(fits(b,x,y,platforms)){b.x=x;b.y=y;return true;}
 return false;
}
export function floatBubble(b,dt,stage,current,platforms){
 let age=Number.isFinite(b.filmAge)?b.filmAge:0;b.filmAge=age+dt;
 if(!b.filmSeated){b.filmSeated=seatBubble(b,platforms);}
 const terminal=stage===4?29:stage===5?20:24;
 const targetX=current+5.4*Math.sin(age*2.5+b.uid*1.27)+2.7*Math.sin(age*4.1+b.uid*.51);
 const overhead=!fits(b,b.x,b.y-.75,platforms);
 // Under side shelves and the roof flow is tangential; wall reversal has
 // hysteresis so an edge-packed cluster doesn't flip direction each tick.
 const slide=Number.isFinite(b.filmSlide)?Math.max(0,b.filmSlide-dt):0;b.filmSlide=slide;
 if(overhead&&slide<=0&&((b.side>0&&b.x>=RIGHT-bubbleHalfWidth(b)-.4)||(b.side<0&&b.x<=LEFT+bubbleHalfWidth(b)+.4)||!fits(b,b.x+b.side*.8,b.y,platforms))){b.side=-b.side;b.filmSlide=.24;}
 const dx=overhead?b.side*23+targetX*.25:targetX;
 b.vx=approach(clamp(b.vx,-42,42),dx,Math.min(1,dt*(overhead?7:3.2)));
 b.vy=approach(clamp(b.vy,-46,24),overhead?0:-terminal,Math.min(1,dt*5));
 if(!allowedMove(b,b.vx*dt,0,platforms))b.vx*=.20;
 if(!allowedMove(b,0,b.vy*dt,platforms))b.vy*=.14;
 if(!b.filmSeated){b.y=clamp(b.y-terminal*dt,TOP+bubbleHalfHeight(b),BOTTOM-bubbleHalfHeight(b));b.x=clamp(b.x+b.side*14*dt,LEFT+bubbleHalfWidth(b),RIGHT-bubbleHalfWidth(b));if(b.x<=LEFT+bubbleHalfWidth(b)||b.x>=RIGHT-bubbleHalfWidth(b))b.side=-b.side;b.filmSeated=fits(b,b.x,b.y,platforms);}
 b.filmPress=0;b.filmContactX=0;b.filmContactY=0;
}
// Sweep sorted X for a bounded broad phase: 32 bodies, only nearby pairs.
// Two small position/velocity passes, no persistent pair graph or allocation
// per pair. Film holds tangent bubbles together without fusing their contents.
export function clusterBubbles(bubbles,dt,platforms,scratch){
 scratch.length=0;let maxR=0;
 for(const b of bubbles)if(!b.dead&&b.phase==='float'){scratch.push(b);maxR=Math.max(maxR,bubbleHalfWidth(b));}
 scratch.sort((a,b)=>a.x-b.x||a.uid-b.uid);
 for(let pass=0;pass<2;pass++)for(let i=0;i<scratch.length;i++){
  const a=scratch[i];for(let j=i+1;j<scratch.length;j++){
   const b=scratch[j],dx=b.x-a.x;if(dx>bubbleHalfWidth(a)+maxR+5)break;
   const dy=b.y-a.y;if(Math.abs(dy)>bubbleHalfHeight(a)+bubbleHalfHeight(b)+4)continue;const d=Math.hypot(dx,dy),nx=d>.001?dx/d:((a.uid+b.uid)%2?1:-1),ny=d>.001?dy/d:0,rest=radialContact(a,b,nx,ny)-.5,range=rest+3.2;if(d>range)continue;
   const overlap=rest-d,wa=1/(bubbleHalfWidth(a)*bubbleHalfHeight(a)),wb=1/(bubbleHalfWidth(b)*bubbleHalfHeight(b)),f=wa/(wa+wb);
   // Bubble pressure softens a tiny contact strip but keeps the real shell
   // volumes largely tangent. A larger captive bubble has more inertia.
   if(overlap>0){const correction=Math.min(3.4,overlap*.72);let ma=allowedMove(a,-nx*correction*f,-ny*correction*f,platforms),mb=allowedMove(b,nx*correction*(1-f),ny*correction*(1-f),platforms);if(!ma&&mb)allowedMove(b,nx*correction*f,ny*correction*f,platforms);if(ma&&!mb)allowedMove(a,-nx*correction*(1-f),-ny*correction*(1-f),platforms);}
   const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
   // A weak elastic film attraction is limited to the last 3 pixels; distant
   // bubbles keep their independent trajectories and user shot aiming.
   const force=overlap>0?Math.max(0,-rel)*.37+Math.min(3,overlap*.5):clamp(-rel*.12-(d-rest)*11*dt,-1.2,.4);
   a.vx-=nx*force*f;a.vy-=ny*force*f;b.vx+=nx*force*(1-f);b.vy+=ny*force*(1-f);
   if(d<=rest+1.45){const p=clamp(1-(d-rest)*.45,.18,1);a.filmPress=Math.max(a.filmPress,p);b.filmPress=Math.max(b.filmPress,p);a.filmContactX+=nx*p;a.filmContactY+=ny*p;b.filmContactX-=nx*p;b.filmContactY-=ny*p;}
  }
 }
}
