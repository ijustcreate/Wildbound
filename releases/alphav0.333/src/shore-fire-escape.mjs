import {actorCanTouchWater,waterContactAt} from './actor-water-contact.mjs';
import {quenchActorInWater} from './burn-status.mjs';
import {actorRadius,collisionOffset,segmentOpen} from './navigation.mjs';
import {waterAt} from './environment.mjs';
import {interruptShoreGoblin} from './shore-goblin-state.mjs';
import {cancelBullywugCampSocial} from './bullywug-camp-social.mjs';

const states=new WeakMap(),MAX_RADIUS=224,STEP=24;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const isMurloc=e=>e.kind==='shore_goblin'||e.kind==='bullywug';
function escapePath(g,e){
 const radius=actorRadius(e),offset=collisionOffset(g,e);
 const terrainBlocked=(x,y)=>waterAt(g,x,y)==='quicksand'||!!g.blocked(x,y,radius,false,true,false,offset,0,false,e);
 const bodies=[...(g.players||[]),...(g.enemies||[])].filter(p=>p!==e&&p.hp>0&&!p.room&&!p.trainRide&&dist(p,e)<MAX_RADIUS+36).sort((a,b)=>dist(a,e)-dist(b,e)).slice(0,12)
  .map(p=>({x:p.x,y:p.y,gap:radius+actorRadius(p)+9}));
 const open=(a,b)=>{
  const blocked=(x,y)=>terrainBlocked(x,y)||bodies.some(p=>{
   const next=Math.hypot(p.x-x,p.y-y),prior=dist(p,a);
   return next<p.gap&&next<prior+.001;
  });
  return !blocked(b.x,b.y)&&segmentOpen(a,b,blocked,6,true);
 };
 const wet=p=>waterContactAt(g,p.x,p.y);
 // Most shoreline escapes are one unobstructed sprint, no global pathfinding.
 let wetSeen=false,direct=null;
 for(const r of [12,24,36,48,64,80,104,128,160,192,MAX_RADIUS])for(let j=0;j<16;j++){
  const theta=j*Math.PI/8,p={x:e.x+Math.cos(theta)*r,y:e.y+Math.sin(theta)*r};
  if(wet(p)){wetSeen=true;if(open(e,p)){if(r<=120)return [p];direct??=[p];}}
 }
 if(!wetSeen)return [];
 // A bounded local flood search can go around a fence or rock to reachable
 // water. Each edge uses the real swimmer's collision footprint; no teleport.
 const origin={x:e.x,y:e.y},key=(x,y)=>x+':'+y,queue=[{...origin,i:0,j:0,parent:null}],seen=new Set(['0:0']);
 for(let k=0;k<queue.length&&k<300;k++){
  const q=queue[k];
  if(k&&wet(q)){const path=[];for(let n=q;n.parent;n=n.parent)path.push({x:n.x,y:n.y});return path.reverse();}
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const i=q.i+di,j=q.j+dj,id=key(i,j);if(seen.has(id)||Math.hypot(i,j)*STEP>MAX_RADIUS)continue;
   const next={x:origin.x+i*STEP,y:origin.y+j*STEP,i,j,parent:q};
   if(!open(q,next))continue;seen.add(id);queue.push(next);
  }
 }
 return direct||[];
}
export function tickMurlocFireEscape(g,e,dt,advanceTimers=false){
 if(!isMurloc(e)||e.hp<=0||e.faction==='ally'||e.allyOwner!=null||e.controlledBy!=null||e.reedwatchFighter==='ventress'||e.trialRole||!(e.burning>0)||!actorCanTouchWater(e)){
  states.delete(e);return false;
 }
 if(quenchActorInWater(g,e)){states.delete(e);return false;}
 if(e.frozen>0||e.stun>0||e.sleeping>0||e.state==='snared'||e.swordHitPause>0||e.navigationTrapRecovery)return false;
 let s=states.get(e);const time=g.time||0;
 if(!s||s.game!==g){s={game:g,path:[],next:time,escaping:false,stuck:0};states.set(e,s);}
 if(!s.path.length&&time>=s.next){s.path=escapePath(g,e);s.next=time+.6;s.stuck=0;}
 if(!s.path.length)return false;
 if(!s.escaping){interruptShoreGoblin(e);cancelBullywugCampSocial(g,e);s.escaping=true;delete e.merlockSleeping;}
 const goal=s.path[0],d=dist(e,goal);
 if(d<.2){s.path.shift();return !!s.path.length;}
 if(advanceTimers)for(const key of ['rooted','flash','hit','cooldown','healEffect','shoreHealCooldown'])if(e[key]>0)e[key]=Math.max(0,e[key]-dt);
 if(e.shoreRecovery>0)e.shoreRecovery=Math.max(0,e.shoreRecovery-dt);
 const dx=(goal.x-e.x)/d,dy=(goal.y-e.y)/d,step=Math.min(d,(e.speed||65)*1.65*(e.rooted>0?.45:1)*dt);
 const beforeX=e.x,beforeY=e.y;let moved=g.moveActor(e,dx*step,dy*step)||0;
 // A party member may be standing in the otherwise clear corridor. Try
 // short, collision-checked lateral steps instead of getting stuck behind
 // them or bypassing native body separation.
 if(moved<step*.15){const angle=Math.atan2(dy,dx),sign=e.id%2?1:-1;
  for(const turn of [.7,-.7,1.35,-1.35,1.9,-1.9]){
   const theta=angle+turn*sign,mx=Math.cos(theta)*step,my=Math.sin(theta)*step;
   if(waterAt(g,e.x+mx,e.y+my)==='quicksand')continue;
   moved+=g.moveActor(e,mx,my)||0;if(moved>step*.15)break;
  }
 }
 const travel=Math.hypot(e.x-beforeX,e.y-beforeY)||1;
 e.faceX=moved>.01?(e.x-beforeX)/travel:dx;e.faceY=moved>.01?(e.y-beforeY)/travel:dy;e.moving=moved>.01;e.animationAction=e.moving?'run':'guard';e.poseTime=null;e.state='flee';e.attack=0;
 // Native collision can change while fleeing (moving actors, closed doors).
 // Drop the cached route and try another safe one, never push through it.
 if(moved<step*.2){s.stuck+=dt;if(s.stuck>.25){s.path=[];s.next=time+.1;s.stuck=0;}}else{s.stuck=0;if(dist(e,goal)<.2)s.path.shift();}
 if(quenchActorInWater(g,e)){states.delete(e);e.state='hunt';}
 return true;
}
