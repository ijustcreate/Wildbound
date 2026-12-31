// Frodo's rare quiet-lobby outings. Only the resident presentation state is
// owned here: no world inventory, collision, interaction or save mutations.
import {LOBBY_BOARD} from './lobby-board.mjs';
import {LOBBY_TV} from './lobby-geometry.mjs';
import {FRODO,frodoRoute} from './lobby-board-cat.mjs';

const RADIUS=6,QUIET_SECONDS=24,COOLDOWN_SECONDS=32;
export const FRODO_TV_WATCH_CHANCE=.82;
const SCENES=['board','chairs','television'];
const CHAIR_IDS=['hop-stool','hop-ottoman','hop-bench'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const supportCenter=f=>({x:f.x+f.w/2,y:f.y+f.h/2});
const supportDepth=f=>f.id==='television'?LOBBY_TV.y+LOBBY_TV.h+1:f.y+f.h+1;
const height=f=>f?.surfaceHeight||0;
const inSupport=(p,f)=>!!f&&p.x>=f.x-RADIUS&&p.x<=f.x+f.w+RADIUS&&p.y>=f.y-RADIUS&&p.y<=f.y+f.h+RADIUS;
const occupied=(p,party,range=20)=>party.some(q=>q.spawned!==false&&distance(p,q)<range);
const quiet=party=>party.length>0&&!party.some(p=>p.moving||p.attack||p.panel||p.ui||p.ready||p.jumpHeight>0);
const normalize=(s,dx,dy)=>{const d=Math.hypot(dx,dy);if(d>.001){s.faceX=dx/d;s.faceY=dy/d;}};
const stateFor=s=>s.furniturePlay??=( {quiet:0,cooldown:0,round:0,phase:'',interrupted:false} );
function move(s,to,dt,speed=105){
 const d=distance(s,to);
 if(d<.01){s.x=to.x;s.y=to.y;s.moving=false;return true;}
 normalize(s,to.x-s.x,to.y-s.y);
 const step=Math.min(d,Math.max(0,dt)*speed);
 s.x+=s.faceX*step;s.y+=s.faceY*step;s.moving=step>0;s.phase=(s.phase||0)+step*.06;
 return step>=d-.01;
}
function resetPose(s){s.elevation=0;delete s.depthFloor;delete s.perchPose;delete s.tailFlick;}
function holdSupport(s,f){
 s.elevation=height(f);s.depthFloor=supportDepth(f);
}
function finish(s,a,blocked){
 resetPose(s);s.moving=false;
 // Do not teleport if the way home is temporarily blocked. The cat stays
 // noninteractive and retries the floor route once the path is clear.
 const route=frodoRoute(s,FRODO,blocked);
 if(!route){a.phase='return-wait';a.wait=.4;return true;}
 s.path=route;s.stage='back-to-stand';
 Object.assign(a,{phase:'',interrupted:false,cooldown:COOLDOWN_SECONDS,quiet:0,path:null,support:null,flight:null,tvWatch:false,watchTarget:null});
 return true;
}
function groundSpots(f){
 const c=supportCenter(f);
 // Front first: the TV's controllers remain accessible, with alternative
 // side exits if a player is standing in the normal dismount spot.
 return [
  {x:c.x,y:f.y+f.h+26},
  {x:f.x-26,y:c.y},{x:f.x+f.w+26,y:c.y},
  {x:c.x,y:f.y-26},
  {x:f.x+Math.min(15,f.w/2),y:f.y+f.h+26},
  {x:f.x+f.w-Math.min(15,f.w/2),y:f.y+f.h+26},
 ];
}
function arcPoint(from,to,source,dest,peak,t){
 return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:height(source)+(height(dest)-height(source))*t+4*peak*t*(1-t)};
}
function makeFlight(from,to,source,dest,blocked){
 const peak=Math.max(height(source),height(dest))>=50?48:26;
 const duration=Math.max(.46,Math.min(.76,distance(from,to)/122+.21));
 // A cat may cross a source/target furniture footprint only above its
 // surface. Other blocked cells are forbidden, rather than treating height as
 // a magic bypass for the room walls or unrelated objects.
 for(let i=0;i<=36;i++){
  const p=arcPoint(from,to,source,dest,peak,i/36);
  if(blocked(p.x,p.y,RADIUS)){
   if(![source,dest].some(f=>inSupport(p,f)&&p.z>=height(f)-.01))return null;
  }
 }
 return {from:{x:from.x,y:from.y},to:{x:to.x,y:to.y},source,dest,peak,duration,age:0};
}
function groundFlight(s,f,party,blocked){
 for(const to of groundSpots(f)){
  if(blocked(to.x,to.y,RADIUS)||occupied(to,party))continue;
  const flight=makeFlight(s,to,f,null,blocked);
  if(flight)return flight;
 }
 return null;
}
function approachFor(s,f,party,blocked,watch=false){
 const center=supportCenter(f);
 const choices=groundSpots(f);
 // Near-side floor route first. Land safely inside the back edge of the top
 // cap rather than hanging across the active picture.
 const spots=watch?[...choices.slice(1,3).sort((a,b)=>distance(s,a)-distance(s,b)),...choices.slice(0,1),...choices.slice(3)]:choices;
 const dest=watch?{x:center.x+(s.x<center.x?-1:1)*Math.min(32,f.w*.28),y:f.y+1}:center;
 if(occupied(dest,party,18))return null;
 for(const from of spots){
  if(blocked(from.x,from.y,RADIUS)||occupied(from,party))continue;
  const flight=makeFlight(from,dest,null,f,blocked);
  if(!flight)continue;
  const path=frodoRoute(s,from,blocked);
  if(path)return {path,flight};
 }
 return null;
}
function setFlight(s,a,flight){
 a.flight=flight;a.phase='flight';
 s.moving=true;delete s.perchPose;delete s.tailFlick;
 normalize(s,flight.to.x-flight.from.x,flight.to.y-flight.from.y);
}
function tickFlight(s,a,dt,blocked){
 const j=a.flight;j.age=Math.min(j.duration,j.age+dt);
 const p=arcPoint(j.from,j.to,j.source,j.dest,j.peak,j.age/j.duration);
 s.x=p.x;s.y=p.y;s.elevation=p.z;s.moving=true;
 let depth=s.y;
 for(const f of [j.source,j.dest])if(inSupport(p,f)&&p.z>=height(f)-.01)depth=Math.max(depth,supportDepth(f));
 if(depth>s.y)s.depthFloor=depth;else delete s.depthFloor;
 if(j.age<j.duration)return true;
 s.moving=false;a.flight=null;a.support=j.dest;
 if(!j.dest)return finish(s,a,blocked);
 holdSupport(s,j.dest);a.phase='on-support';a.wait=.7;
 return true;
}
function dismount(s,a,party,blocked){
 if(!a.support)return finish(s,a,blocked);
 const flight=groundFlight(s,a.support,party,blocked);
 if(flight){setFlight(s,a,flight);return true;}
 // Never blink down through an occupied landing spot.
 s.moving=false;a.phase='dismount-wait';a.wait=.35;return true;
}

/** A furniture action must win over pet interaction, regardless of pose. */
export function interruptFrodoFurniture(s){
 if(s?.stage!=='furniture-play')return false;
 stateFor(s).interrupted=true;
 return true;
}

/**
 * Owns Frodo's stage only during a finite scene. Invoke on every lobby tick,
 * including during a human UI while stage=furniture-play, so a pending
 * dismount is not starved by the menu.
 */
export function tickFrodoFurniture(s,dt,party,{furniture=[],blocked=()=>false,tvPlaying=false,random=Math.random}={}){
 if(!s||!(dt>0))return false;
 const a=stateFor(s),idle=quiet(party);
 dt=Math.min(.1,dt);
 a.cooldown=Math.max(0,a.cooldown-dt);
 a.tvRetry=Math.max(0,(a.tvRetry||0)-dt);
 // A single strong preference per continuous TV session, never a per-frame
 // chance. Existing rub, treat, ball and friendship scenes may finish first.
 if(tvPlaying&&!a.tvSession){
  a.tvPending=random()<FRODO_TV_WATCH_CHANCE;a.tvRetry=.65;
  if(a.tvPending&&s.stage==='furniture-play'&&a.scene==='television'&&a.phase!=='return-wait'&&a.phase!=='dismount-wait'&&!(a.phase==='flight'&&!a.flight?.dest)){
   a.tvWatch=true;a.tvPending=false;a.interrupted=false;a.watchTarget=null;
   if(['rest','tv-pace'].includes(a.phase))a.phase='tv-watch-settle';
  }else if(s.stage==='furniture-play'&&a.scene==='television')a.interrupted=true;
 }else if(!tvPlaying&&a.tvSession){a.tvPending=false;if(a.tvWatch)a.interrupted=true;}
 a.tvSession=tvPlaying;
 if(s.stage!=='furniture-play'){
  if(a.phase){resetPose(s);Object.assign(a,{phase:'',interrupted:false,support:null,flight:null,path:null});}
  a.quiet=idle&&!s.followOwner?a.quiet+dt:0;
  if(s.stage!=='active'||s.followOwner!=null||occupied(s,party,21))return false;
  const find=id=>furniture.find(f=>f.id===id&&f.surfaceHeight>0);
  if(a.tvPending&&tvPlaying){
   if(a.tvRetry>0||party.some(p=>p.panel||p.ui||p.ready))return false;
   const tv=find('television'),initial=tv&&approachFor(s,tv,party,blocked,true);
   if(!initial){a.tvRetry=1;return false;}
   Object.assign(a,{scene:'television',perches:[tv],index:0,path:initial.path,flight:initial.flight,phase:'approach',interrupted:false,quiet:0,support:null,pace:0,tvWatch:true,tvPending:false,watchTarget:null});
   s.stage='furniture-play';s.moving=true;return true;
  }
  if(!idle||a.cooldown>0||a.quiet<QUIET_SECONDS)return false;
  const scene=SCENES[a.round%SCENES.length];
  if(tvPlaying&&scene==='television'){a.round++;a.cooldown=8;return false;}
  const perches=scene==='chairs'?CHAIR_IDS.map(find).filter(Boolean):[find(scene)].filter(Boolean);
  if(!perches.length){a.round++;a.cooldown=8;return false;}
  const initial=approachFor(s,perches[0],party,blocked);
  if(!initial){a.round++;a.cooldown=8;return false;}
  Object.assign(a,{scene,perches,index:0,path:initial.path,flight:initial.flight,phase:'approach',interrupted:false,quiet:0,support:null,pace:0,tvWatch:false,watchTarget:null});
  a.round++;s.stage='furniture-play';s.moving=true;return true;
 }
 if((a.tvWatch?(!tvPlaying||party.some(p=>p.panel||p.ui||p.ready)):!idle)||occupied(s,party,22))a.interrupted=true;
 if(a.phase==='approach'){
  if(a.interrupted)return finish(s,a,blocked);
  if(a.path.length){const p=a.path[0];if(blocked(p.x,p.y,RADIUS)||occupied(p,party,14))return finish(s,a,blocked);if(move(s,p,dt))a.path.shift();return true;}
  if(occupied(a.flight.to,party,18))return finish(s,a,blocked);
  setFlight(s,a,a.flight);return true;
 }
 if(a.phase==='flight')return tickFlight(s,a,dt,blocked);
 if(a.phase==='return-wait'){a.wait-=dt;return a.wait<=0?finish(s,a,blocked):true;}
 if(a.phase==='dismount-wait'){a.wait-=dt;return a.wait<=0?dismount(s,a,party,blocked):true;}
 if(!a.support)return finish(s,a,blocked);
 holdSupport(s,a.support);
 if(a.interrupted)return dismount(s,a,party,blocked);
 if(a.phase==='on-support'){
  a.wait-=dt;s.moving=false;
  if(a.wait>0)return true;
  if(a.scene==='chairs'&&a.index+1<a.perches.length){
   const next=a.perches[a.index+1],to=supportCenter(next);
   const flight=!occupied(to,party,18)&&makeFlight(s,to,a.support,next,blocked);
   if(flight){a.index++;setFlight(s,a,flight);return true;}
   return dismount(s,a,party,blocked);
  }
  if(a.scene==='television'){a.phase=a.tvWatch?'tv-watch-settle':'tv-pace';a.pace=0;return true;}
  a.phase='rest';a.wait=a.scene==='board'?2.5:1.6;s.perchPose='sit';s.faceX=0;s.faceY=1;return true;
 }
 if(a.phase==='tv-watch-settle'){
  const f=a.support,center=supportCenter(f);
  const to=a.watchTarget??={x:center.x+(s.x<center.x?-1:1)*Math.min(32,f.w*.28),y:f.y+1};
  if(move(s,to,dt,38)){
   a.phase='rest';s.moving=false;s.perchPose='sleep';s.tailFlick=0;s.faceX=to.x<center.x?1:-1;s.faceY=.1;
  }
  return true;
 }
 if(a.phase==='tv-pace'){
  const f=a.support;
  const offsets=[-33,33,-22,22];
  const to={x:Math.min(f.x+f.w-12,Math.max(f.x+12,supportCenter(f).x+offsets[a.pace])),y:supportCenter(f).y};
  if(move(s,to,dt,50)){a.pace++;if(a.pace>=offsets.length){a.phase='rest';a.wait=5;s.moving=false;s.perchPose='drape';s.tailFlick=0;s.faceX=0;s.faceY=1;}}
  return true;
 }
 if(a.phase==='rest'){
  s.moving=false;
  if(a.tvWatch){s.perchPose='sleep';s.tailFlick=((s.tailFlick||0)+dt*.5)%1;return true;}
  a.wait-=dt;
  if(a.scene==='television'){s.tailFlick=((s.tailFlick||0)+dt*.65)%1;s.perchPose='drape';}
  if(a.wait<=0)return dismount(s,a,party,blocked);
  return true;
 }
 return finish(s,a,blocked);
}
