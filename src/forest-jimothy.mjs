// One rare shy forest resident. Stable spawn key, existing world home/HP
// persistence, ordinary collision/moveActor, no hostile crowd involvement.
import {forestMainMargin,forestMainTrailAt,forestMainTrailDistance} from './hogwarts-forest-layout.mjs';
import {actorRadius,collisionOffset} from './navigation.mjs';
export const JIMOTHY_KEY='forbidden-forest:jimothy:0';
const homes=Object.freeze([{x:4805,y:-4310},{x:4870,y:-4360},{x:5280,y:-4750},{x:5380,y:-4745},{x:4980,y:-4370},{x:5100,y:-4800}]);
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function jimothyRareDay(g){const day=Math.floor((g.sky?.elapsed||0)/480);return (day+(hash(g.seed||'wildbound')%4))%4===0;}
export const forestJimothy=e=>e?.kind==='jimothy'&&e.wildSpawnKey===JIMOTHY_KEY;
export function wakeForestJimothy(g,t,anchors,live,active,limits,fixedPlacement,spawn){
 if(t.activeTwilightReality||t.design.activeRoom||active.has(JIMOTHY_KEY)||!jimothyRareDay(g)||live.length>=limits.maxLive)return 0;
 const saved=t.wildBiomeSpawns??={},record=saved[JIMOTHY_KEY];if(record?.defeatedAt!=null&&t.time-record.defeatedAt<480)return 0;
 const offset=hash(g.seed||'wildbound')%homes.length,locations=record?.home?[record.home]:Array.from({length:homes.length},(_,i)=>homes[(i+offset)%homes.length]);
 for(const point of locations){if(!anchors.some(p=>dist(p,point)<360)||anchors.some(p=>dist(p,point)<75)||live.filter(e=>dist(e,point)<500).length>=limits.maxLocal||forestMainMargin(point.x,point.y)<30||forestMainTrailDistance(point.x,point.y)<65)continue;
  const plan={key:'forbidden-forest:jimothy',biome:'forest'},member={kind:'jimothy',key:JIMOTHY_KEY};
  if(!fixedPlacement(g,t,plan,member,point,live,!!record?.home))continue;
  const e=spawn(g,plan,member,point,record);if(!e)continue;
  Object.assign(e,{faction:'neutral',damage:0,displayName:'Jimothy',name:'Jimothy',state:'idle',animationAction:'idle',forestEncounterWhen:'all'});
  saved[JIMOTHY_KEY]={home:{x:point.x,y:point.y},...(record?.hp!=null?{hp:e.hp}:{})};live.push(e);active.add(JIMOTHY_KEY);return 1;
 }return 0;
}
const land=new Set(['grass','path','mud','sand','snow']);
export function tickForestJimothy(g,e,dt,surfaceAt){
 if(!forestJimothy(e)||e.hp<=0||e.faction==='ally'||e.controlledBy||e.allyOwner!=null)return false;
 e.faction='neutral';e.damage=0;e.aggro=false;e.attack=0;delete e.wildAwareOf;delete e.wildRetaliation;e.flash=Math.max(0,(e.flash||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);e.frozen=Math.max(0,(e.frozen||0)-dt);
 if(e.stun||e.frozen||e.sleeping||e.rooted){e.moving=false;return true;}
 const home={x:e.homeX,y:e.homeY},people=(g.players||[]).filter(p=>p.hp>0&&!p.room&&!p.disconnected&&!p.spectator&&!p.lobbyDisconnected&&!p.unavailable&&dist(e,p)<150);
 const nearest=people.sort((a,b)=>dist(a,e)-dist(b,e))[0],scared=nearest&&dist(e,nearest)<82;
 const s=e.jimothyWander??={clock:0,wait:.7,cycle:0,goal:null,flee:false};
 s.clock+=dt;s.wait=Math.max(0,s.wait-dt);
 if(!people.length&&!(g.players||[]).some(p=>p.hp>0&&!p.room&&dist(p,e)<520)){e.moving=false;return true;}
 const radius=actorRadius(e),allowed=p=>dist(home,p)<135&&forestMainMargin(p.x,p.y)>20&&!forestMainTrailAt(p.x,p.y,18)&&land.has(surfaceAt(g,p.x,p.y))&&!g.blocked(p.x,p.y,radius+1,false,false,false,collisionOffset(g,e),0,false,e);
 if(scared&&!s.flee){s.wait=0;s.goal=null;s.flee=true;}
 if(!scared)s.flee=false;
 if(!s.goal&&s.wait<=0){s.cycle++;const theta=scared?Math.atan2(e.y-nearest.y,e.x-nearest.x):hash(JIMOTHY_KEY+':'+s.cycle)%6283/1000,range=scared?60:44;
  for(let i=0;i<7;i++){const a=theta+(i===0?0:Math.ceil(i/2)*(i%2?1:-1)*.58),p={x:e.x+Math.cos(a)*range,y:e.y+Math.sin(a)*range};if(!allowed(p))continue;
   const mid={x:(p.x+e.x)/2,y:(p.y+e.y)/2};if(!allowed(mid))continue;s.goal=p;break;
  }
  if(!s.goal&&dist(e,home)>35&&allowed(home))s.goal=home;
  if(!s.goal){s.wait=scared?1.3:3.5;e.jimothyPose=scared?'hide':s.cycle%3===0?'silly':'idle';}
 }
 if(s.goal){
  const d=dist(e,s.goal);if(d<3){s.goal=null;s.wait=scared?3.2:2.4+(s.cycle%4)*.5;e.jimothyPose=scared?'hide':s.cycle%2?'silly':'idle';e.moving=false;e.animationAction='idle';return true;}
  if(s.clock>=.08){const elapsed=Math.min(s.clock,.12);s.clock=0;const dx=(s.goal.x-e.x)/d,dy=(s.goal.y-e.y)/d,step=Math.min(d,(scared?62:28)*elapsed,3.5),next={x:e.x+dx*step,y:e.y+dy*step};
   if(!allowed(next)||!g.moveActor(e,dx*step,dy*step,false)){s.goal=null;s.wait=1.3;e.jimothyPose='hide';e.moving=false;e.animationAction='idle';}
   else{e.faceX=dx;e.faceY=dy;e.moving=true;e.animationAction=scared?'run':'walk';e.state='idle';e.jimothyPose='walk';}
  }return true;
 }
 e.moving=false;e.animationAction='idle';e.state='idle';if(scared)e.jimothyPose='hide';return true;
}
