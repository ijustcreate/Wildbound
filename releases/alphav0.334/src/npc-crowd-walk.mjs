import {boundedSideRoute} from './local-navigation-recovery.mjs';
// Grounded pedestrian movement. No global actor collision or enemy changes.
// A fresh local grid tracks already-moved and not-yet-moved walkers, preventing
// crossing even at corners. The route planner remains authoritative.
const SIZE=32, SPACE=16, SPACE2=SPACE*SPACE, GAP=21;
const d2=(x,y,a)=>(x-a.x)**2+(y-a.y)**2;
const id=a=>String(a.id??a.residentId??'');
const mem=new WeakMap(),recovery=new WeakMap();
const turns=[0,.52,-.52,1.02,-1.02,1.57,-1.57,2.35,-2.35,Math.PI].map(v=>[v,Math.cos(v),Math.sin(v)]);
const stops=[0,16,24,32,40,48,56,72];
const slotOffsets=stops.flatMap(r=>r===0?[[0,0]]:Array.from({length:Math.max(8,Math.ceil(2*Math.PI*r/SPACE))},(_,i)=>{const a=i*2*Math.PI/Math.max(8,Math.ceil(2*Math.PI*r/SPACE));return [Math.cos(a)*r,Math.sin(a)*r];}));
export function pedestrianStop(preferred,origin,reserved,blocked,radius=7){
 const available=(x,y)=>!blocked(x,y,radius)&&reserved.every(a=>d2(x,y,a)>=SPACE2);
 if(available(preferred.x,preferred.y))return {x:preferred.x,y:preferred.y};
 for(const base of [origin,preferred])for(const [dx,dy] of slotOffsets){
  const x=base.x+dx,y=base.y+dy;if(available(x,y))return{x,y};
 }
 return {x:preferred.x,y:preferred.y};
}
export function pedestrianCrowd(actors,blocked,radius=7){
 const bins=new Map(),keys=new Map();
 const bin=(x,y)=>Math.floor(x/SIZE)+':'+Math.floor(y/SIZE);
 function update(a){
  const k=bin(a.x,a.y),old=keys.get(a);if(k===old)return;
  if(old!==undefined)bins.get(old)?.delete(a);
  if(!bins.has(k))bins.set(k,new Set());bins.get(k).add(a);keys.set(a,k);
 }
 for(const a of actors)if(Number.isFinite(a.x+a.y))update(a);
 function neighbors(a,R=42){
  const out=[],x0=Math.floor((a.x-R)/SIZE),x1=Math.floor((a.x+R)/SIZE),y0=Math.floor((a.y-R)/SIZE),y1=Math.floor((a.y+R)/SIZE);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)for(const b of bins.get(x+':'+y)||[])if(b!==a&&d2(a.x,a.y,b)<R*R)out.push(b);
  return out;
 }
 function clear(a,x,y,near){
  if(blocked(x,y,radius))return false;
  // Existing legacy overlap can move away, never farther into another body.
  return near.every(b=>d2(x,y,b)>=SPACE2||d2(a.x,a.y,b)<SPACE2&&d2(x,y,b)>d2(a.x,a.y,b)+.01);
 }
 function repair(a){
  const near=neighbors(a,84);
  if(!near.some(b=>d2(a.x,a.y,b)<SPACE2))return false;
  for(const [dx,dy] of slotOffsets){
   const x=a.x+dx,y=a.y+dy;
   if(!blocked(x,y,radius)&&near.every(b=>d2(x,y,b)>=SPACE2)){a.x=x;a.y=y;update(a);return true;}
  }
  return false;
 }
 function stepDirect(a,goal,speed,dt){
  const dx=goal.x-a.x,dy=goal.y-a.y,d=Math.hypot(dx,dy),max=Math.min(d,speed*Math.min(dt,.1));
  if(max<.001)return 0;
  const nx=dx/d,ny=dy/d,near=neighbors(a,Math.max(42,max+GAP));
  let st=mem.get(a);if(!st){st={wait:0,side:0};mem.set(a,st);}
  // Keep a selected passing side for a short encounter; a shared right-hand
  // convention means oncoming pedestrians naturally choose opposite sides.
  if(!near.length){st.wait=0;st.side=0;}
  const immediate=(vx,vy,travel=max)=>clear(a,a.x+vx*travel,a.y+vy*travel,near);
  const forward=immediate(nx,ny),look=Math.min(22,d);
  const threat=near.find(b=>{const bx=b.x-a.x,by=b.y-a.y,proj=bx*nx+by*ny;return proj>0&&proj<look+SPACE&&Math.abs(bx*ny-by*nx)<GAP;});
  if(forward&&!threat){a.x+=nx*max;a.y+=ny*max;update(a);st.wait=0;st.side=0;return max;}
  let best=null;
  for(const [angle,cos,sin] of turns){
   // Following one another is a queue; an occupied destination is never
   // forcibly pushed. Only a waiting oncoming walker may back out of a pinch.
   const opposite=threat&&threat.path?.length&&((threat.path[0].x-threat.x)*nx+(threat.path[0].y-threat.y)*ny)<-2;
   if(Math.abs(angle)>1.58&&(!opposite||st.wait<.38||id(a)<id(threat)))continue;
   const vx=nx*cos-ny*sin,vy=nx*sin+ny*cos;
   for(const fraction of [1,.55,.22]){
    const travel=max*fraction;if(travel<.04||!immediate(vx,vy,travel))continue;
    // Check walls farther ahead only when the full direct route is obstructed
    // by another person. This favors openings without tunneling into walls.
    const ahead=Math.min(12,d),px=a.x+vx*ahead,py=a.y+vy*ahead;
    const clearance=near.reduce((m,b)=>Math.min(m,Math.sqrt(d2(px,py,b))),GAP);
    const wall=blocked(px,py,radius);
    const side=Math.sign(angle);
    let score=cos*2.2+fraction*.7+clearance/GAP*2.6-(wall?1.6:0)+(side>0?.14:0)+(st.side&&side===st.side?.42:0);
    if(threat&&angle===0)score-=1.1;
    if(opposite&&st.wait>.38&&id(a)>id(threat)&&Math.abs(angle)>1.58)score+=3;
    if(!best||score>best.score)best={vx,vy,travel,score,side,cos};
    break;
   }
  }
  if(!best){st.wait+=dt;return 0;}
  a.x+=best.vx*best.travel;a.y+=best.vy*best.travel;update(a);
  if(best.side)st.side=best.side;
  st.wait=best.cos>.7?0:st.wait+dt;
  return best.travel;
 }
 // Route repair is only triggered by sustained lack of progress, not by
 // a slow walk in a line. If a public waypoint is occupied, its caller may
 // safely skip it; a final occupied destination remains a queue.
 let repairs=0;
 function step(a,goal,speed,dt){
  let s=recovery.get(a);const distance=Math.hypot(goal.x-a.x,goal.y-a.y);
  if(!s||s.x!==goal.x||s.y!==goal.y){s={x:goal.x,y:goal.y,best:distance,wait:0,retry:0,path:[],side:id(a).length%2?1:-1,blocked:0};recovery.set(a,s);}
  s.retry=Math.max(0,s.retry-dt);
  while(s.path.length&&Math.hypot(a.x-s.path[0].x,a.y-s.path[0].y)<.2)s.path.shift();
  if(!s.path.length&&s.wait>.7&&s.retry<=0&&distance>8&&distance<144&&repairs<1){
   repairs++;s.retry=1.5;
   const peers=neighbors(a,192),obstructed=(x,y)=>blocked(x,y,radius)||peers.some(b=>d2(x,y,b)<SPACE2&&d2(x,y,b)<=d2(a.x,a.y,b)+.01);
   s.path=boundedSideRoute(a,goal,obstructed,144,s.side);s.side=-s.side;
   if(!s.path.length&&!obstructed(goal.x,goal.y)){
    // At a crowded corner, briefly back away from the jam before trying a
    // lateral passage. The live crowd walker checks every resulting step.
    const nx=(goal.x-a.x)/distance,ny=(goal.y-a.y)/distance;
    for(const sign of [s.side,-s.side]){const q={x:a.x-nx*12-ny*sign*9,y:a.y-ny*12+nx*sign*9};
     let clear=true;for(let i=1;i<=5;i++)if(obstructed(a.x+(q.x-a.x)*i/5,a.y+(q.y-a.y)*i/5)){clear=false;break;}
     if(clear){s.path=[q];break;}}
   }
  }
  const detour=s.path.length>0,moved=stepDirect(a,s.path[0]||goal,speed,dt),after=Math.hypot(goal.x-a.x,goal.y-a.y);
  if(detour){s.blocked=moved<.02?s.blocked+dt:0;if(s.blocked>.45){s.path=[];s.blocked=0;}}
  else if(after<s.best-.5){s.best=after;s.wait=0;}else s.wait+=dt;
  return moved;
 }
 return {step,update,repair,neighbors,stuck:a=>(recovery.get(a)?.wait||0)>.7,canOccupy:(a,x,y)=>clear(a,x,y,neighbors(a,Math.max(42,Math.hypot(x-a.x,y-a.y)+SPACE)))};
}
