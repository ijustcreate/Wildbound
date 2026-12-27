// Shared feet-space wall geometry for movement, swept projectiles and pathfinding.
// The southern door is a real gap rather than a special-case teleport.
const boundsCache=new WeakMap(),pathCache=new WeakMap();
const wallsFor=b=>[
 {l:b.x,t:b.y,r:b.x+b.w,b:b.y+3},
 {l:b.x,t:b.y,r:b.x+3,b:b.y+b.h},
 {l:b.x+b.w-3,t:b.y,r:b.x+b.w,b:b.y+b.h},
 {l:b.x,t:b.y+b.h-3,r:b.x+b.w/2-7,b:b.y+b.h},
 {l:b.x+b.w/2+7,t:b.y+b.h-3,r:b.x+b.w,b:b.y+b.h},
];
function scene(buildings){let a=boundsCache.get(buildings);if(!a){a=buildings.map(b=>({house:b,walls:wallsFor(b)}));boundsCache.set(buildings,a);}return a;}
const inside=(x,y,w,r)=>x>=w.l-r&&x<=w.r+r&&y>=w.t-r&&y<=w.b+r;
export function huntWallSolid(buildings,x,y,r=2){
 for(const {house:b,walls}of scene(buildings)){
  if(x<b.x-r||x>b.x+b.w+r||y<b.y-r||y>b.y+b.h+r)continue;
  if(walls.some(w=>inside(x,y,w,r)))return true;
 }
 return false;
}
export function huntWallDepth(buildings,x,y,r=2){
 let depth=0;for(const {house:b,walls}of scene(buildings)){
  if(x<b.x-r||x>b.x+b.w+r||y<b.y-r||y>b.y+b.h+r)continue;
  for(const w of walls)if(inside(x,y,w,r))depth=Math.max(depth,Math.min(x-w.l+r,w.r+r-x,y-w.t+r,w.b+r-y));
 }return depth;
}
function boxHit(x,y,dx,dy,w,r){
 let lo=0,hi=1;
 if(Math.abs(dx)<1e-9){if(x<w.l-r||x>w.r+r)return null;}else{let a=(w.l-r-x)/dx,b=(w.r+r-x)/dx;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return null;}
 if(Math.abs(dy)<1e-9){if(y<w.t-r||y>w.b+r)return null;}else{let a=(w.t-r-y)/dy,b=(w.b+r-y)/dy;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return null;}
 return lo;
}
// Continuous segment, earliest contact; catches fast bolts and corner clips.
export function huntWallHit(buildings,x,y,xx,yy,r=0){
 const dx=xx-x,dy=yy-y,minX=Math.min(x,xx),maxX=Math.max(x,xx),minY=Math.min(y,yy),maxY=Math.max(y,yy);let first=null;
 for(const {house:b,walls}of scene(buildings)){
  if(maxX<b.x-r||minX>b.x+b.w+r||maxY<b.y-r||minY>b.y+b.h+r)continue;
  for(const w of walls){const hit=boxHit(x,y,dx,dy,w,r);if(hit!==null&&(first===null||hit<first))first=hit;}
 }return first;
}
export const huntWallClear=(buildings,x,y,xx,yy,r=0)=>huntWallHit(buildings,x,y,xx,yy,r)===null;
// Earliest swept contact with a circular actor. Return fraction, not endpoint.
export function huntShotActorHit(x,y,xx,yy,ax,ay,r){
 const dx=xx-x,dy=yy-y,px=x-ax,py=y-ay,a=dx*dx+dy*dy,c=px*px+py*py-r*r;
 if(c<=0)return 0;if(a<1e-12)return null;const b=px*dx+py*dy,det=b*b-a*c;if(det<0)return null;const t=(-b-Math.sqrt(det))/a;return t>=0&&t<=1?t:null;
}
function nodesFor(b,r){const pad=r+2.4,door=b.x+b.w/2;
 return [{x:b.x-pad,y:b.y-pad},{x:b.x+b.w+pad,y:b.y-pad},{x:b.x-pad,y:b.y+b.h+pad},{x:b.x+b.w+pad,y:b.y+b.h+pad},
  {x:door,y:b.y+b.h+pad},{x:door,y:b.y+b.h-3-pad},
  {x:b.x+3+pad,y:b.y+3+pad},{x:b.x+b.w-3-pad,y:b.y+3+pad}];
}
function route(buildings,e,p,r){
 // Only build a small local visibility graph on an occluded approach; most
 // enemies run directly. Four closest touched structures bound worst-case cost.
 const line={l:Math.min(e.x,p.x),r:Math.max(e.x,p.x),t:Math.min(e.y,p.y),b:Math.max(e.y,p.y)};
 const near=buildings.filter(b=>b.x<=line.r+30&&b.x+b.w>=line.l-30&&b.y<=line.b+30&&b.y+b.h>=line.t-30)
  .sort((a,b)=>Math.hypot(a.x+a.w/2-e.x,a.y+a.h/2-e.y)-Math.hypot(b.x+b.w/2-e.x,b.y+b.h/2-e.y)).slice(0,5);
 const nodes=[{x:e.x,y:e.y},{x:p.x,y:p.y},...near.flatMap(b=>nodesFor(b,r)).filter(q=>!huntWallSolid(buildings,q.x,q.y,r))],n=nodes.length;
 const distances=Array(n).fill(Infinity),parent=Array(n).fill(-1),used=new Uint8Array(n);distances[0]=0;
 for(let k=0;k<n;k++){let i=-1;for(let j=0;j<n;j++)if(!used[j]&&(i<0||distances[j]<distances[i]))i=j;if(i<0||!Number.isFinite(distances[i]))break;if(i===1)break;used[i]=1;
  const a=nodes[i];for(let j=1;j<n;j++){if(used[j]||i===j)continue;const b=nodes[j],d=distances[i]+Math.hypot(a.x-b.x,a.y-b.y);if(d>=distances[j]||!huntWallClear(buildings,a.x,a.y,b.x,b.y,r))continue;distances[j]=d;parent[j]=i;}
 }
 if(parent[1]<0)return [];
 const result=[];for(let i=1;i>0;i=parent[i])result.unshift(nodes[i]);return result;
}
export function huntBuildingRoute(buildings,e,p,r=2){
 // A previous checkpoint or a larger remapped building can leave an actor in
 // mortar. Choose the closest free point (no teleport): moveActor allows
 // only decreasing penetration until the actor naturally exits.
 if(huntWallSolid(buildings,e.x,e.y,r)){
  pathCache.delete(e);let best=null,bestDistance=Infinity;
  for(let d=1;d<=14&&!best;d++)for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;
   if(huntWallSolid(buildings,x,y,r))continue;
   const score=Math.hypot(x-p.x,y-p.y);if(score<bestDistance){bestDistance=score;best={x,y};}
  }
  if(best)return best;
 }
 if(huntWallClear(buildings,e.x,e.y,p.x,p.y,r)){pathCache.delete(e);return null;}
 let saved=pathCache.get(e);const now=e.age||0;
 if(saved?.buildings!==buildings||Math.hypot(saved.tx-p.x,saved.ty-p.y)>14||(!saved.path.length&&now>saved.until)){
  saved={buildings,tx:p.x,ty:p.y,path:route(buildings,e,p,r),until:now+.55};pathCache.set(e,saved);
 }
 while(saved.path.length>1&&Math.hypot(e.x-saved.path[0].x,e.y-saved.path[0].y)<1.5)saved.path.shift();
 const next=saved.path[0];if(next&&huntWallClear(buildings,e.x,e.y,next.x,next.y,r))return next;
 if(!next&&now<=saved.until)return {x:e.x,y:e.y};
 // If the goal changed against a wall, recompute once instead of forcing a
 // direct wall-walk. Keep the returned goal at our current safe position.
 saved.path=route(buildings,e,p,r);saved.until=now+.55;return saved.path[0]||{x:e.x,y:e.y};
}
