// Rare, non-damaging woodland pursuit. Uses the current crowd index and native
// squirrel refuge state; no additional creatures, pathfinder or combat target.
import {crowdGrid} from './crowd-grid.mjs';
const active=new WeakMap(),threats=new WeakMap(),FOX=new Set(['fox','forest_fox','arctic_fox']);
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2,hash=v=>{let h=2166136261;for(const c of String(v))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
const now=g=>g.trainTest?.time??g.time??0;
const natural=a=>a?.hp>0&&a.faction!=='ally'&&!a.allyOwner&&!a.controlledBy&&!a.hunterPet&&!a.pet&&!a.heroFollower&&!a.owner&&!a.carriedBy&&!a.room;
const squirrel=a=>natural(a)&&a.kind==='squirrel';
const validFox=e=>natural(e)&&FOX.has(e.kind)&&!e.boss&&!e.wildDrink&&!e.wildDrinkPose&&!e.attack&&!e.foxWildAttack&&!e.frozen&&!e.stun&&!e.rooted&&!e.flash&&!e.swimming&&!e.jumpHeight&&!e.groundHeight&&!e.fleeTime&&!e.returningToWildSpawn&&!e.sandLost&&!e.enemySand&&['idle','graze','hunt','walk'].includes(e.state||'idle')&&(!e.speciesCombat||e.speciesCombat.phase==='approach')&&(!e.tactics||['approach','idle'].includes(e.tactics.phase));
const safe=(g,e,x,y,query)=>!['water','shallow','quicksand'].includes(query.surface(g,x,y))&&!g.blocked?.(x,y,query.radius(e),false,false,false,query.offset(g,e),0,false,e);
const defaultQuery={surface:(g,x,y)=>g.terrain?.[Math.floor(y/32)*50+Math.floor(x/32)]||'grass',radius:()=>8,offset:()=>0};
export function foxSquirrelEpisode(e){return active.get(e);}
export function foxThreatForSquirrel(g,a){const s=threats.get(a);return s?.g===g&&active.get(s.fox)===s&&validFox(s.fox)&&sq(s.fox,a)<210**2?s.fox:null;}
function finish(g,e,s){if(s&&threats.get(s.prey)===s)threats.delete(s.prey);active.delete(e);e.foxSquirrelNext=now(g)+42+hash(e.id+':rest:'+Math.floor(now(g)))*38;e.moving=false;if(e.animationAction==='walk'||e.animationAction==='idle')delete e.animationAction;}
function face(e,target){const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1;e.faceX=dx/d;e.faceY=dy/d;return d;}
function walk(g,e,target,dt,pace,minDistance,query){const d=face(e,target),step=Math.min(Math.max(0,d-minDistance),Math.min(122,(e.speed||95)*pace)*dt);if(step<.1){e.moving=false;return true;}for(const turn of [0,.65,-.65]){const c=Math.cos(turn),s=Math.sin(turn),dx=(e.faceX*c-e.faceY*s)*step,dy=(e.faceX*s+e.faceY*c)*step;if(!safe(g,e,e.x+dx,e.y+dy,query))continue;if((g.moveActor(e,dx,dy)||0)>step*.2){e.moving=true;e.animationAction='walk';return true;}}e.moving=false;return false;}
export function tickFoxSquirrelChase(g,e,dt,targets=[],query=defaultQuery){
 if(!FOX.has(e.kind))return false;let s=active.get(e),time=now(g);
 const threatened=targets.some(p=>p.hp>0&&!p.room&&sq(e,p)<175**2)||(e.wildAggroUntil||0)>time||e.wildRetaliation?.until>time;
 if(!validFox(e)||threatened||g.localWorld||g.interiorWorld||g.trainTest?.design?.activeRoom||g.trainTest?.activeTwilightReality){if(s)finish(g,e,s);return false;}
 // An active or due drinking routine always goes first, including its bank walk.
 if(e.wildDrinkNext!=null&&e.wildDrinkNext<=time){if(s)finish(g,e,s);return false;}
 if(!s){
  if(e.foxSquirrelNext==null)e.foxSquirrelNext=time+8+hash(e.wildSpawnKey||e.id)*16;
  if(time<e.foxSquirrelNext)return false;
  e.foxSquirrelNext=time+8+hash(e.id+':scan:'+Math.floor(time))*8;
  const grid=crowdGrid(g),local=grid?grid.near(e,138,false):g.enemies||[];
  let prey=null,best=138**2;
  for(const a of local){if(!squirrel(a)||a.groundHeight>0||a.jumpHeight>0||threats.has(a)||!['ground',undefined].includes(a.squirrelTree?.phase))continue;const d=sq(e,a);if(d<best&&d>12**2){best=d;prey=a;}}
  if(!prey)return false;
  s={g,fox:e,prey,age:0,stuck:0,watch:0,phase:'chase'};active.set(e,s);threats.set(prey,s);
 }
 if(s.g!==g||!squirrel(s.prey)||!g.enemies.includes(s.prey)||sq(e,s.prey)>230**2||s.age>5.75||Number.isFinite(e.homeX+e.homeY)&&sq(e,{x:e.homeX,y:e.homeY})>220**2){finish(g,e,s);return false;}
 s.age+=dt;const a=s.prey,refuge=a.squirrelTree?.anchor,safeUp=a.groundHeight>7&&refuge?.root&&refuge.kind!=='rock';
 if(safeUp){s.phase='base';const root=refuge.root,dist=face(e,root),stop=32;
  if(dist<=stop+3||s.stuck>.44){s.watch+=dt;e.moving=false;e.animationAction='idle';if(s.watch>=1.15){finish(g,e,s);return false;}return true;}
  s.stuck=walk(g,e,root,dt,.82,stop,query)?0:s.stuck+dt;return true;
 }
 // A squirrel without a usable tree can still sprint clear. Never bite or
 // collide intentionally; hold a few body lengths behind while it bolts.
 s.phase='chase';s.stuck=walk(g,e,a,dt,1.1,23,query)?0:s.stuck+dt;
 if(s.stuck>.65){finish(g,e,s);return false;}return true;
}
