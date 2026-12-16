import {chirp,flutter} from './sparrow-sound.mjs';
import {flockSize,running,nearbyFruit,groundThreat,feedingOffsets,eatFruit,stopFeeding,feedingPeck} from './sparrow-foraging.mjs';
import {X,Y,poles,court,onCourt} from './maple-court.mjs';
import {facingIndex} from './actor-projection.mjs';
import {sparrowSpan,sparrowLighting,drawSparrow,sparrowPose,SPARROW_SCALE} from './sparrow-art.mjs';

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
const layouts=new Map();
function roosts(count){
 if(layouts.has(count))return layouts.get(count);
 const slots=spans.flatMap((span,index)=>{
  const center=span.length*(index===0 ? .82 : index===spans.length-1 ? .10 : .5);
  const horizontal=Math.abs(span.dx)>Math.abs(span.dy);
  return [-25,25].map((side,n)=>{
   const mid=center+(n?1:-1)*(horizontal?120:56);
   // Sample the cable itself as the flock shuffles together and apart.
   const middle=(count-1)/2;
   const spacing=Array.from({length:count},(_,i)=>(i-middle)*34+[3,0,0,5,1,-2,1][i]);
   const positions=k=>spacing.map((offset,i)=>seat(span,mid+offset+((i-middle)*16-offset)*(Array.isArray(k)?k[i]:k),side));
   const seats=positions(0),huddle=positions(1);
   return {seats,huddle,positions,center:seat(span,mid,side),index,n,slot:index*2+n};
  }).filter(r=>r.seats.every(s=>s.x>court.left&&s.x<court.right&&s.y>court.top&&s.y<court.bottom));
 });
 layouts.set(count,slots);
 return slots;
}
const states=new WeakMap();
export function clearWireFlocks(g){
 states.get(g)?.groups.forEach(stopFeeding);
 states.delete(g);
}
export const wireFeedingAt=(g,item)=>states.get(g)?.groups.some(group=>group.fruit===item);
export const wireBirds=g=>states.get(g)?.birds||[];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const smooth=t=>t*t*(3-2*t);
const facing=[2,7,6,1,2,0,5];
const launchDelay=.082;
function startled(p,seat){
 if(p.monster)return dist(p,seat)<65;
 const lift=(p.jumpHeight||0)+(p.groundHeight||0)+(p.trainGround||0);
 return running(p)&&dist(p,seat)<34||lift>0&&Math.hypot(p.x-seat.x,p.y-seat.y,seat.z-lift-28)<38;
}
// The ends shuffle outward first so the inner birds have room to stretch.
const shuffle=.62,stretchTime=1.02;
function sunrise(group){
 const count=group.target.seats.length;
 const delays=Array.from({length:count},(_,i)=>{
  const turn=i<count/2?i*2:(count-1-i)*2+1;
  return turn*.41+(turn?Math.random()*.17:0);
 });
 if(Math.random()<.5)delays.reverse();
 return {elapsed:0,delays,start:group.huddle};
}
function birdAt(group,i){
 const {target,origins,elapsed,duration}=group;
 const end=(group.perches||target.seats)[i],start=origins[i];
 const age=Math.max(0,elapsed-i*launchDelay);
 const perched=age>=duration;
 if(perched&&group.wake){
  const t=group.wake.elapsed-group.wake.delays[i];
  const stretching=t>=shuffle&&t<shuffle+stretchTime;
  return {...end,sleeping:t<0,phase:stretching?'stretch':'perch',age:Math.max(0,t-shuffle),i,d:facing[i]};
 }
 if(perched)return {...end,sleeping:group.sleeping,mealTime:group.mealTime,phase:'perch',d:group.fruit?facingIndex(group.fruit.x-end.x,group.fruit.y-end.y):facing[i],age:age-duration,i};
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
 state.groups.push({target,origins,duration:Math.max(1.3,dist(target.center,origins[Math.floor(origins.length/2)])/164),elapsed:0});
}
export function tickWireFlocks(g,party,flocks,offsets,dt,threats=party,night=false){
 if(!onCourt(g.trainTest)){clearWireFlocks(g);return;}
 let state=states.get(g);
 if(!state||state.train!==g.trainTest){
  if(state)clearWireFlocks(g);
  state={train:g.trainTest,groups:[],birds:[]};states.set(g,state);
 }
 const {groups}=state;
 const free=r=>!groups.some(group=>group.target.slot===r.slot||group.fruit&&group.home.slot===r.slot);
 const safe=(r,seats=r.seats)=>!threats.some(p=>seats.some(s=>startled(p,s)));
 for(let j=groups.length-1;j>=0;j--){
  const group=groups[j],r=group.target;
  group.elapsed+=dt;
  if(night)group.wake=null;
  else if(group.sleeping){
   group.wake=sunrise(group);
   group.callIn=.12+Math.random()*.6;
  }
  group.sleeping=false;
  if(!party.some(p=>dist(p,r.center)<1250)){stopFeeding(group);groups.splice(j,1);continue;}
  const landedAt=group.duration+(r.seats.length-1)*launchDelay;
  if(group.elapsed<landedAt)continue;
  if(group.fruit){
   if(night||groundThreat(threats,r.center.x,r.center.y,feedingOffsets(r.seats.length))||eatFruit(g,group,Math.min(dt,group.elapsed-landedAt))){
    flutter(g,group,r.center);
    stopFeeding(group);
    group.origins=r.seats;group.target=group.home;group.fruit=null;group.elapsed=0;
    group.cooldown=group.duration+2;
   }
   continue;
  }
  const previous=group.perches||r.seats;
  let seats;
  if(group.wake){
   const wake=group.wake;
   wake.elapsed+=dt;
   const amounts=wake.delays.map(delay=>smooth(wake.start)*(1-smooth(Math.max(0,Math.min(1,(wake.elapsed-delay)/shuffle)))));
   seats=amounts.some(Boolean)?r.positions(amounts):r.seats;
   if(wake.elapsed>=Math.max(...wake.delays)+shuffle+stretchTime){
    group.wake=null;group.huddle=0;
   }
  }else{
   group.huddle=night?Math.min(1,(group.huddle||0)+dt/1.4):0;
   seats=group.huddle===1?r.huddle:group.huddle===0?r.seats:r.positions(smooth(group.huddle));
  }
  const settled=safe(r,previous)&&(previous===seats||safe(r,seats));
  group.perches=seats;
  if(settled&&night){group.sleeping=true;continue;}
  if(settled&&group.wake)continue;
  if(settled)chirp(g,group,r.center,dt);
  if(!settled){
   flutter(g,group,r.center);
   const other=roosts(r.seats.length).find(q=>q.index===r.index&&free(q)&&safe(q));
   group.wake=null;group.origins=previous;group.perches=null;group.huddle=0;group.target=other||r;group.elapsed=0;
   group.circling=!other;group.cooldown=0;
   group.duration=other?Math.max(1.45,dist(other.center,r.center)/165):3.1;
  }else if(group.elapsed>=(group.cooldown||0)){
   group.cooldown=group.elapsed+.25;
   const fruit=nearbyFruit(g,r.center);
   if(!fruit||groups.some(q=>q.fruit===fruit)||flocks.some(f=>f.fruit===fruit&&dist(f,fruit)<60))continue;
   const center={x:fruit.x,y:fruit.y};
   const ring=feedingOffsets(r.seats.length);
   if(groundThreat(threats,center.x,center.y,ring))continue;
   const seats=ring.map(([dx,dy])=>({x:center.x+dx,y:center.y+dy,z:0}));
   if(seats.some(s=>g.blocked?.(s.x,s.y,5)))continue;
   flutter(g,group,r.center);
   group.home=r;group.origins=seats;group.perches=null;group.huddle=0;group.target={center,seats,index:r.index};
   group.fruit=fruit;group.elapsed=0;group.circling=false;
   group.duration=Math.max(1.15,dist(center,r.center)/145);
  }
 }
 // A ground flock can claim the spare cable. Transfer ownership once so it
 // never draws twice or casts a second contact shadow at the takeoff point.
 for(let j=flocks.length-1;j>=0;j--){
  const f=flocks[j];
  if(f.age!==0)continue;
  const targets=roosts((f.offsets||offsets).length).filter(r=>free(r)&&safe(r)&&dist(r.center,f)<470);
  targets.sort((a,b)=>dist(a.center,f)-dist(b.center,f));
  if(!targets.length)continue;
  launch(state,targets[0],(f.offsets||offsets).map(([x,y])=>({x:f.x+x,y:f.y+y,z:0})));
  flocks.splice(j,1);
 }
 for(let index=0;index<spans.length;index++){
  // Only one span in three attracts a resident flock. Other wires stay
  // available for displaced birds and overnight roosting.
  const site=index+(g.seed||0);
  if((site+1)%3!==0)continue;
  const count=flockSize(Math.floor(site/3),g.sky?.days);
  const r=roosts(count).find(q=>q.index===index&&!q.n);
  if(!r)continue;
  if(flocks.some(f=>f.age==null&&dist(f,r.center)<950)||groups.some(group=>dist(group.target.center,r.center)<950)||!party.some(p=>dist(p,r.center)<510)||!safe(r,night?r.huddle:r.seats))continue;
  if(night){
   groups.push({target:r,origins:r.seats,duration:0,elapsed:1,sleeping:true,huddle:1,perches:r.huddle});
   continue;
  }
  launch(state,r,r.seats.map((s,i)=>({x:s.x-330,y:s.y+100+i*11,z:s.z+105,air:true})));
 }
 state.birds=groups.flatMap(group=>group.target.seats.map((_,i)=>{
  const b=birdAt(group,i);
  if(b.sleeping){
   const phase=g.time*2*Math.PI/(3.2+i*.13)+i*2.4+group.target.n;
   b.breath=(1-Math.cos(phase))*.5;
  }
  return b;
 }));
 // Only one bird shows the cue, even on a pair of occupied cables.
 const sleepers=night&&state.birds.filter(b=>b.sleeping);
 state.rest=sleepers&&sleepers.length?(state.rest||0)+dt:0;
 if(state.rest>.9){
  const cycle=Math.floor((state.rest-.9)/7.5),age=(state.rest-.9)%7.5;
  if(age<2) sleepers[(2+cycle)%sleepers.length].zzz=age;
 }
}
export const wireWaking=g=>states.get(g)?.groups.some(group=>group.wake);
export function wireOpacity(g,b){
 if(b.wireY==null)return 1;
 let alpha=1;
 for(const p of g.players){
  if(p.room||p.hp<=0)continue;
  const feet=p.y-(p.trainVisualLift||0)-(p.jumpHeight||0)-(p.groundHeight||0);
  const gap=Math.max(Math.abs(b.x-p.x)-16,Math.abs(b.wireY-6-(feet-21))-24);
  alpha=Math.min(alpha,.16+.84*Math.max(0,Math.min(1,gap/10)));
 }
 return alpha;
}
function drawSleepCue(c,age){
 const alpha=c.globalAlpha;
 c.fillStyle='#fff5d8';
 for(let i=0;i<3;i++){
  const t=(age-i*.22)/1.5;
  if(t<=0||t>=1)continue;
  c.globalAlpha=alpha*.87*Math.min(1,t*5,(1-t)*3);
  const x=-4+i*4+Math.round(2*t),y=-15-i*2-Math.round(5*t);
  c.fillRect(x,y,3,1);c.fillRect(x+1,y+1,1,1);c.fillRect(x,y+2,3,1);
 }
}
export function paintWireBirds(c,g,bounds,frame){
 for(const b of wireBirds(g)){
  const y=b.wireY??Math.round(b.y-b.z);
  if(b.x<bounds.left-32||b.x>bounds.right+32||y<bounds.top-20||y>bounds.bottom+36)continue;
  c.save();c.translate(Math.round(b.x),y);c.imageSmoothingEnabled=false;
  c.globalAlpha*=wireOpacity(g,b);
  drawSparrow(c,b.d,b.phase,b.age,b.i,g.time,b.wireY!=null,b.mealTime,sparrowLighting(frame,b.x,b.y,b.z),b.sleeping,b.breath);
  if(b.zzz!=null)drawSleepCue(c,b.zzz);
  c.restore();
 }
}

export function wireBirdCasters(g,lines){
 for(const b of wireBirds(g)){
  const {x,y,z,d,phase,age,i}=b;
  const angle=d*Math.PI/4,s=SPARROW_SCALE,fx=-Math.sin(angle)*s,fy=Math.cos(angle)*s;
  const dip=b.sleeping?0:feedingPeck(b.mealTime,i)||0;
  // Contact, breast, head and tail all project through the cable's light mask.
  lines.push([x,y,z,x,y,z+7*s,3*s],[x-fx*5,y-fy*5,z+7*s,x+fx*4,y+fy*4,z+(8+(b.breath||0)*.6)*s,9*s],
    [x+fx*3,y+fy*3,z+9*s,x+fx*(b.sleeping?2:5+dip*4),y+fy*(b.sleeping?2:5+dip*4),z+(b.sleeping?11:14-dip*8)*s,7*s],
    [x-fx*4,y-fy*4,z+7*s,x-fx*12,y-fy*12,z+9*s,4*s]);
  if(phase==='perch')continue;
  const pose=sparrowPose(phase,age,i,g.time);
  if(phase==='stretch'&&!pose.spread)continue;
  for(const side of [-1,1]){
   const span=side*sparrowSpan(pose);
   lines.push([x,y,z+8*s,x+fy*span-fx*6,y-fx*span-fy*6,z+(8+pose.lift*(phase==='stretch' ? .7 : .59))*s,5*s]);
  }
 }
}
