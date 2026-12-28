// World-space locomotive exclusion for cemetery mist and foreground dust.
// Ground mist sees the rotated physical footprint; airborne dust sees the
// exact convex sweep of that footprint upward over the native train roof.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{let t=clamp(x,0,1);return t*t*(3-2*t)};
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function hull(points){
 const pts=points.sort((a,b)=>a.x-b.x||a.y-b.y),low=[],high=[];
 for(const p of pts){while(low.length>=2&&cross(low.at(-2),low.at(-1),p)<=0)low.pop();low.push(p);}
 for(const p of [...pts].reverse()){while(high.length>=2&&cross(high.at(-2),high.at(-1),p)<=0)high.pop();high.push(p);}
 return [...low.slice(0,-1),...high.slice(0,-1)];
}
export function cemeteryTrainObstacles(cars,bounds){
 const obstacles=[];
 for(const car of cars||[]){
  if(!car||![car.x,car.y,car.a,car.length,car.width].every(Number.isFinite))continue;
  const c=Math.cos(car.a),s=Math.sin(car.a),rx=car.length/2+5,ry=car.width/2+5,z=car.z||0;
  const height=car.kind==='engine'?106:car.kind==='caboose'?110:car.kind==='tender'?70:82;
  const reachX=Math.abs(c)*rx+Math.abs(s)*ry+44,reachY=Math.abs(s)*rx+Math.abs(c)*ry+44;
  if(bounds&&(car.x+reachX<bounds.left||car.x-reachX>bounds.right||car.y-z+reachY<bounds.top||car.y-z-height-reachY>bounds.bottom))continue;
  const points=[];for(const dx of [-rx,rx])for(const dy of [-ry,ry])for(const lift of [0,height])points.push({x:car.x+c*dx-s*dy,y:car.y+s*dx+c*dy-z-lift});
  // Extra cowcatcher projection at the locomotive nose is a real footprint.
  if(car.kind==='engine')for(const dy of [-ry,ry])points.push({x:car.x+c*(rx+13)-s*dy,y:car.y+s*(rx+13)+c*dy-z-12});
  const poly=hull(points),left=Math.min(...poly.map(p=>p.x)),right=Math.max(...poly.map(p=>p.x)),top=Math.min(...poly.map(p=>p.y)),bottom=Math.max(...poly.map(p=>p.y));
  obstacles.push({x:car.x,y:car.y,c,s,rx,ry,reachX,reachY,poly,left,right,top,bottom});
 }
 return obstacles;
}
export function cemeteryTrainGroundDistance(o,x,y){
 const dx=x-o.x,dy=y-o.y,u=dx*o.c+dy*o.s,v=-dx*o.s+dy*o.c,a=Math.abs(u)-o.rx,b=Math.abs(v)-o.ry;
 return {distance:Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b)),u,v};
}
export function divertCemeteryTrainMist(m,o){
 const reach=34,{step,w,h,flowX,flowY,mask}=m;
 for(let j=Math.max(0,Math.floor((o.y-o.reachY-m.y)/step));j<h&&m.y+j*step<=o.y+o.reachY;j++)
  for(let i=Math.max(0,Math.floor((o.x-o.reachX-m.x)/step));i<w&&m.x+i*step<=o.x+o.reachX;i++){
   const {distance,u,v}=cemeteryTrainGroundDistance(o,m.x+i*step,m.y+j*step);if(distance>=reach)continue;
   const k=j*w+i,weight=smooth(1-distance/reach),push=Math.sign(v||1)*14*weight;
   mask[k]*=smooth((distance+3)/11)*(1+.32*weight);
   flowX[k]-=o.s*push;flowY[k]+=o.c*push;
  }
}
function hullDistance(o,x,y){
 let inside=true,best=Infinity,qx=0,qy=0,nx=0,ny=0;const p={x,y};
 for(let i=0;i<o.poly.length;i++){
  const a=o.poly[i],b=o.poly[(i+1)%o.poly.length],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  if(cross(a,b,p)<0)inside=false;
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/len,0,1),u=a.x+t*dx,v=a.y+t*dy,d=(x-u)**2+(y-v)**2;
  if(d<best){best=d;qx=u;qy=v;const n=Math.sqrt(len);nx=dy/n;ny=-dx/n;}
 }
 return {distance:(inside?-1:1)*Math.sqrt(best),qx,qy,nx,ny};
}
const near=(o,x,y,pad)=>x>=o.left-pad&&x<=o.right+pad&&y>=o.top-pad&&y<=o.bottom+pad;
export function cemeteryDustInsideTrain(x,y,obstacles,pad=8){return (obstacles||[]).some(o=>near(o,x,y,pad)&&hullDistance(o,x,y).distance<pad);}
export function deflectCemeteryTrainDust(x,y,obstacles){
 let u=x,v=y;
 for(const o of obstacles||[]){
  if(!near(o,u,v,34))continue;const q=hullDistance(o,u,v);if(q.distance>=34)continue;
  const n=Math.abs(q.distance),dx=q.distance<0?q.qx-u:u-q.qx,dy=q.distance<0?q.qy-v:v-q.qy;
  const nx=n>.01?dx/n:q.nx,ny=n>.01?dy/n:q.ny;
  const push=q.distance<8?8-q.distance+1:10*smooth(1-q.distance/34);
  u+=nx*push;v+=ny*push;
 }
 return {x:u,y:v,hidden:cemeteryDustInsideTrain(u,v,obstacles)};
}
