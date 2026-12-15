import {chirp,flutter} from './sparrow-sound.mjs';
import {running,nearbyFruit,groundThreat,feedingOffsets,eatFruit,stopFeeding,feedingPeck} from './sparrow-foraging.mjs';
import {X,Y,poles,court,onCourt} from './maple-court.mjs';
import {facingIndex} from './actor-projection.mjs';
import {drawSparrow,sparrowPose,SPARROW_SCALE} from './sparrow-art.mjs';

export const cableHeight=(length,t)=>147-4*Math.min(74,length*.075)*t*(1-t);
const spans=poles.slice(1).map(([a,b],index)=>{
 const [u,v]=poles[index],x=X(u),y=Y(v),dx=X(a)-x,dy=Y(b)-y;
 return {x,y,dx,dy,length:Math.hypot(dx,dy)};
});
const round2=x=>Math.round(x/2)*2;
function seat(span,along,side){
 const {x,y,dx,dy,length}=span,t=Math.round(along)/length;
 const ground=y+dy*t,height=cableHeight(length,t);
 // Match the two-pixel wire raster, including the insulator offset.
 return {x:round2(x+dx*t)+side+1,y:ground,z:height,wireY:round2(ground-height)};
}
const roosts=spans.flatMap((span,index)=>{
 const center=span.length*(index===0 ? .82 : index===spans.length-1 ? .10 : .5);
 const horizontal=Math.abs(span.dx)>Math.abs(span.dy);
 return [-25,25].map((side,n)=>{
  const mid=center+(n?1:-1)*(horizontal?120:56);
  const seats=[-65,-34,0,39,69].map(offset=>seat(span,mid+offset,side));
  return {seats,center:seats[2],index,n};
 }).filter(r=>r.seats.every(s=>s.x>court.left&&s.x<court.right&&s.y>court.top&&s.y<court.bottom));
});
const states=new WeakMap();
export function clearWireFlocks(g){
 states.get(g)?.groups.forEach(stopFeeding);
 states.delete(g);
}
export const wireFeedingAt=(g,item)=>states.get(g)?.groups.some(group=>group.fruit===item);
export const wireBirds=g=>states.get(g)?.birds||[];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const smooth=t=>t*t*(3-2*t);
const facing=[2,7,6,1,2];
function startled(p,seat){
 if(p.monster)return dist(p,seat)<65;
 const lift=(p.jumpHeight||0)+(p.groundHeight||0)+(p.trainGround||0);
 return running(p)&&dist(p,seat)<34||lift>0&&Math.hypot(p.x-seat.x,p.y-seat.y,seat.z-lift-28)<38;
}
function birdAt(group,i){
 const {target,origins,elapsed,duration}=group;
 const end=target.seats[i],start=origins[i];
 const age=Math.max(0,elapsed-i*.082);
 const perched=age>=duration;
 if(perched)return {...end,mealTime:group.mealTime,phase:'perch',d:group.fruit?facingIndex(group.fruit.x-end.x,group.fruit.y-end.y):facing[i],age:age-duration,i};
 const t=age/duration,k=smooth(t),arc=Math.sin(Math.PI*t);
 const loop=group.circling?Math.PI*2*k:0;
 const x=start.x+(end.x-start.x)*k+Math.sin(loop)*96;
 const y=start.y+(end.y-start.y)*k+(1-Math.cos(loop))*64;
 const z=start.z+(end.z-start.z)*k+arc*arc*(start.z?62:46);
 const phase=age===0&&!start.air?'perch':duration-age<.4?'landing':start.air?'fly':age<.1?'wing_open':age<.31?'takeoff':'fly';
 const d=group.circling?facingIndex(Math.cos(loop),Math.sin(loop)):facingIndex(end.x-start.x,end.y-start.y);
 return {x,y,z,d:phase==='perch'?facing[i]:d,i,phase,age:phase==='landing'?age-duration+.4:age};
}
function launch(state,target,origins){
 state.groups.push({target,origins,duration:Math.max(1.3,dist(target.center,origins[2])/164),elapsed:0});
}
export function tickWireFlocks(g,party,flocks,offsets,dt,threats=party){
 if(!onCourt(g.trainTest)){clearWireFlocks(g);return;}
 let state=states.get(g);
 if(!state||state.train!==g.trainTest){
  if(state)clearWireFlocks(g);
  state={train:g.trainTest,groups:[],birds:[]};states.set(g,state);
 }
 const {groups}=state;
 const free=r=>!groups.some(group=>group.target===r||group.fruit&&group.home===r);
 const safe=r=>!threats.some(p=>r.seats.some(s=>startled(p,s)));
 for(let j=groups.length-1;j>=0;j--){
  const group=groups[j],r=group.target;
  group.elapsed+=dt;
  if(!party.some(p=>dist(p,r.center)<1250)){stopFeeding(group);groups.splice(j,1);continue;}
  if(group.elapsed<group.duration+.33)continue;
  if(group.fruit){
   if(groundThreat(threats,r.center.x,r.center.y,feedingOffsets)||eatFruit(g,group,Math.min(dt,group.elapsed-group.duration-.33))){
    flutter(g,group,r.center);
    stopFeeding(group);
    group.origins=r.seats;group.target=group.home;group.fruit=null;group.elapsed=0;
    group.cooldown=group.duration+2;
   }
   continue;
  }
  const settled=safe(r);
  if(settled)chirp(g,group,r.center,dt);
  if(!settled){
   flutter(g,group,r.center);
   const other=roosts.find(q=>q.index===r.index&&free(q)&&safe(q));
   group.origins=r.seats;group.target=other||r;group.elapsed=0;
   group.circling=!other;group.cooldown=0;
   group.duration=other?Math.max(1.45,dist(other.center,r.center)/165):3.1;
  }else if(group.elapsed>=(group.cooldown||0)){
   group.cooldown=group.elapsed+.25;
   const fruit=nearbyFruit(g,r.center);
   if(!fruit||groups.some(q=>q.fruit===fruit)||flocks.some(f=>f.fruit===fruit&&dist(f,fruit)<60))continue;
   const center={x:fruit.x,y:fruit.y};
   if(groundThreat(threats,center.x,center.y,feedingOffsets))continue;
   const seats=feedingOffsets.map(([dx,dy])=>({x:center.x+dx,y:center.y+dy,z:0}));
   if(seats.some(s=>g.blocked?.(s.x,s.y,5)))continue;
   flutter(g,group,r.center);
   group.home=r;group.origins=r.seats;group.target={center,seats,index:r.index};
   group.fruit=fruit;group.elapsed=0;group.circling=false;
   group.duration=Math.max(1.15,dist(center,r.center)/145);
  }
 }
 // A ground flock can claim the spare cable. Transfer ownership once so it
 // never draws twice or casts a second contact shadow at the takeoff point.
 for(let j=flocks.length-1;j>=0;j--){
  const f=flocks[j];
  if(f.age!==0)continue;
  const targets=roosts.filter(r=>free(r)&&safe(r)&&dist(r.center,f)<470);
  targets.sort((a,b)=>dist(a.center,f)-dist(b.center,f));
  if(!targets.length)continue;
  launch(state,targets[0],(f.offsets||offsets).map(([x,y])=>({x:f.x+x,y:f.y+y,z:0})));
  flocks.splice(j,1);
 }
 for(const r of roosts){
  if(r.n||groups.some(group=>group.target.index===r.index)||!party.some(p=>dist(p,r.center)<510)||!safe(r))continue;
  launch(state,r,r.seats.map((s,i)=>({x:s.x-330,y:s.y+100+i*11,z:s.z+105,air:true})));
 }
 state.birds=groups.flatMap(group=>group.target.seats.map((_,i)=>birdAt(group,i)));
}
export function wireOpacity(g,b){
 if(b.phase!=='perch'||b.wireY==null)return 1;
 let alpha=1;
 for(const p of g.players){
  if(p.room||p.hp<=0)continue;
  const feet=p.y-(p.trainVisualLift||0)-(p.jumpHeight||0)-(p.groundHeight||0);
  const gap=Math.max(Math.abs(b.x-p.x)-16,Math.abs(b.wireY-6-(feet-21))-24);
  alpha=Math.min(alpha,.16+.84*Math.max(0,Math.min(1,gap/10)));
 }
 return alpha;
}
export function paintWireBirds(c,g,bounds){
 for(const b of wireBirds(g)){
  const y=b.wireY??Math.round(b.y-b.z);
  if(b.x<bounds.left-32||b.x>bounds.right+32||y<bounds.top-20||y>bounds.bottom+36)continue;
  c.save();c.translate(Math.round(b.x),y);c.imageSmoothingEnabled=false;
  c.globalAlpha*=wireOpacity(g,b);
  drawSparrow(c,b.d,b.phase,b.age,b.i,g.time,b.wireY!=null,b.mealTime);
  c.restore();
 }
}

export function wireBirdCasters(g,lines){
 for(const b of wireBirds(g)){
  const {x,y,z,d,phase,age,i}=b;
  const angle=d*Math.PI/4,s=SPARROW_SCALE,fx=-Math.sin(angle)*s,fy=Math.cos(angle)*s;
  const dip=feedingPeck(b.mealTime,i)||0;
  // Contact, breast, head and tail all project through the cable's light mask.
  lines.push([x,y,z,x,y,z+7*s,3*s],[x-fx*5,y-fy*5,z+7*s,x+fx*4,y+fy*4,z+8*s,9*s],
    [x+fx*3,y+fy*3,z+9*s,x+fx*(5+dip*4),y+fy*(5+dip*4),z+(14-dip*8)*s,7*s],
    [x-fx*4,y-fy*4,z+7*s,x-fx*12,y-fy*12,z+9*s,4*s]);
  if(phase==='perch')continue;
  const pose=sparrowPose(phase,age,i,g.time);
  for(const side of [-1,1]){
   const span=side*(9+pose.spread*13);
   lines.push([x,y,z+8*s,x+fy*span-fx*6,y-fx*span-fy*6,z+(8+pose.lift*.7)*s,5*s]);
  }
 }
}
