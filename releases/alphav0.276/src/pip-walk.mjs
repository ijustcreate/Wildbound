import {wildCemeteryProps} from './wild-cemetery-site.mjs';

// Only investigate the open verge on each stretch of the keeper's walk.
const scents=wildCemeteryProps().filter(p=>p.kind==='gravestone'||p.kind==='grave_briar');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function nearbyScent(pair){
 const {dog}=pair;
 let best,score=Infinity;
 for(const p of scents){
  if(p.id===pair.lastScent)continue;
  const stone=p.kind==='gravestone',d=distance(p,dog);
  if(d>(stone?76:49)||d<12)continue;
  // Approach stones from the open east side of the north path.
  if(stone&&(dog.x-p.x<60||dog.x-p.x>74))continue;
  if(!stone&&p.y>6370&&dog.x<3500)continue; // behind the south fence
  const rank=d+(p.rose?10:0);
  if(rank<score){best=p;score=rank;}
 }
 return best;
}
function face(dog,target){
 const d=distance(dog,target);
 if(!d)return;
 dog.faceX=(target.x-dog.x)/d;dog.faceY=(target.y-dog.y)/d;
 if(Math.abs(dog.faceX)>.1)dog.face=Math.sign(dog.faceX);
}
function move(dog,target,speed,dt){
 const d=distance(dog,target),step=Math.min(speed*dt,d);
 if(step>0){
  face(dog,target);
  dog.x+=dog.faceX*step;dog.y+=dog.faceY*step;
  dog.moving=true;dog.idle=0;dog.speed=speed;dog.distance+=step;
 }
 return d<=step;
}
export function walkPip(pair,dt,explore,residents){
 const {dog,trail,walk}=pair;
 pair.cooldown=Math.max(0,(pair.cooldown??1)-dt);
 pair.ghostDelay=Math.max(0,(pair.ghostDelay??0)-dt);
 const goal=walk-24;
 pair.progress??=0;
 if(!trail.length||goal<0&&pair.progress>=0)return;
 let trip=pair.excursion;
 if(explore&&walk>6&&!trip&&!pair.ghostDelay&&goal-pair.progress<3){
  const ghost=residents().find(o=>typeof o.id==='number'&&distance(o,dog)<84);
  if(ghost){
   trip=pair.excursion={phase:'alert',target:ghost,remaining:1.25};
   pair.ghostDelay=16;
  }else pair.ghostDelay=.25;
 }
 if(explore&&!trip&&!pair.cooldown&&goal-pair.progress<3){
  const target=nearbyScent(pair);
  if(target){
   const stone=target.kind==='gravestone';
   const stop=stone?{x:target.x+25,y:target.y+9}:
    {x:target.x,y:target.y+(target.y<dog.y?14:-14)};
   trip=pair.excursion={phase:'approach',target,stop,origin:{x:dog.x,y:dog.y}};
   pair.lastScent=target.id;
  }else pair.cooldown=.3;
 }
 dog.gesture=null;
 if(trip){
  if(!explore||goal-pair.progress>73)trip.phase='return';
  if(trip.phase==='approach'){
   if(move(dog,trip.stop,39,dt)){
    trip.phase='sniff';trip.remaining=1.25+(trip.target.variant%3)*.13;
   }
   return;
  }
  if(trip.phase==='sniff'||trip.phase==='alert'){
   if(trip.phase==='alert')trip.target=residents().find(o=>o.id===trip.target.id)??trip.target;
   face(dog,trip.target);
   dog.gesture=trip.phase;dog.remaining=trip.remaining;
   dog.gestureTime=(trip.time??0)+dt;trip.time=dog.gestureTime;
   trip.remaining-=dt;
   if(trip.remaining<=0)trip.phase='return';
   return;
  }
  if(trip.origin&&!move(dog,trip.origin,79,dt))return;
  pair.excursion=null;pair.cooldown=4+(pair.walk%3);
  if(trip.origin){pair.running=goal>pair.progress;return;}
 }
 // Keep every turn until Pip runs through it, even while Silas waits.
 const lag=goal-pair.progress;
 if(lag>dt*35+1)pair.running=true;
 pair.progress=Math.min(goal,pair.progress+dt*(pair.running?79:34));
 while(trail.length>1&&trail[1].walk<=pair.progress)trail.shift();
 const a=trail[0],b=trail[1]||a;
 const u=Math.max(0,Math.min(1,(pair.progress-a.walk)/(b.walk-a.walk||1)));
 const point={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
 const d=distance(dog,point);
 if(d>.01)move(dog,point,Math.min(pair.running?79:34,d/dt),dt);
 if(pair.progress>=goal&&distance(dog,point)<1)pair.running=false;
}
