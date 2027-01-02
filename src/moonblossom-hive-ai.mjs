import {bossContact} from "./boss-hit-feedback.mjs";
import {hiveStrikeProfile,hiveLeapProfile} from "./boss-strike-profiles.mjs";
// Three rules: six fixed identities, bounded local aggression, locked telegraphs.
// The original garden's actors and return hearth remain independent.
import {damageEnemy} from './enemy-damage.mjs';
import {creatures} from './definitions.mjs';
import {clearShot,navigateEnemy,actorRadius,segmentOpen} from './navigation.mjs';
import {contactCandidates} from './enemy-separation.mjs';
import {enemyAirContactCanReach} from './enemy-flight-combat.mjs';
import {MOONBLOSSOM_ROOM,MOONBLOSSOM_HEARTH,MOONBLOSSOM_BOUNDS,moonblossomBlocked} from './moonblossom-sanctum-layout.mjs';
const KIND='xeno_stalker',QUEEN='xeno_queen',KEY=MOONBLOSSOM_ROOM+':hive-v1';
export const MOONBLOSSOM_HIVE_KEY=KEY;
export const HIVE_SPAWNS=Object.freeze([
 {key:'hive-0',kind:KIND,x:155,y:275},{key:'hive-1',kind:KIND,x:442,y:278},
 {key:'hive-2',kind:KIND,x:160,y:125},{key:'hive-3',kind:KIND,x:400,y:125},
 {key:'hive-4',kind:KIND,x:280,y:320},{key:'hive-queen',kind:QUEEN,x:280,y:219},
].map(Object.freeze));
const safePoint=MOONBLOSSOM_HEARTH.landing,SAFE_RADIUS=76;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),home=e=>({x:e.homeX,y:e.homeY});
const kindOf=e=>e?.kind===KIND||e?.kind===QUEEN;
const attackPhase=e=>['windup','claw','tail','leap'].includes(e.xenoPhase);
const queueOffsets=[[0,0],[-18,0],[18,0],[0,-18],[0,18],[-20,-16],[20,-16],[-20,16],[20,16],[-34,0],[34,0],[0,-32],[0,32]];
const profile=hiveStrikeProfile;
function phase(e,name,duration=0){
 if(e.xenoPhase===name&&e.xenoPhaseDuration===duration)return;
 e.xenoPhase=name;e.xenoPhaseTime=0;e.xenoPhaseDuration=duration;
}
function idle(e){
 delete e.xenoStrikePending;delete e.xenoLeapRemaining;
 phase(e,'idle');e.state='hunt';e.moving=false;e.attack=0;e.animationAction='idle';delete e.xenoAttack;delete e.xenoTargetId;delete e.xenoAimX;delete e.xenoAimY;
}
function recover(e,duration=.72){
 delete e.xenoStrikePending;delete e.xenoLeapRemaining;
 phase(e,'recover',duration);e.state='recover';e.moving=false;e.attack=0;e.xenoCooldown=Math.max(e.xenoCooldown||0,duration+.25);
 delete e.xenoTargetId;delete e.xenoAimX;delete e.xenoAimY;
}
function legalTarget(e,p){
 return p&&p.hp>0&&!p.defeated&&!p.room&&p.fate!=='ghost'&&gap(p,safePoint)>=SAFE_RADIUS&&
 gap(p,home(e))<(e.kind===QUEEN?260:228)&&gap(e,p)<(e.xenoEngaged?214:145);
}
function facing(e,p){
 const d=gap(e,p)||1;e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d;return d;
}
// The normal world grid deliberately uses sparse cells. Narrow garden
// columns and the new rift geometry can leave a large creature's start/goal
// cell blocked despite a valid continuous route. Only if native navigation
// cannot move, search the tiny authored room using its actual footprint.
// Static cell/edge tests share the two footprint caches; actor paths expire
// when the target moves. Native moveActor still owns every resulting step.
const HIVE_GRID=14,hiveGrids=new Map(),hiveRoutes=new WeakMap();
function hiveGrid(r){
 if(hiveGrids.has(r))return hiveGrids.get(r);
 const spacing=r<=5?10:HIVE_GRID,cols=Math.ceil(MOONBLOSSOM_BOUNDS.w/spacing),rows=Math.ceil(MOONBLOSSOM_BOUNDS.h/spacing);
 const nodes=Array.from({length:cols*rows},(_,i)=>({id:i,x:(i%cols+.5)*spacing,y:(Math.floor(i/cols)+.5)*spacing}));
 const blocked=(x,y)=>moonblossomBlocked(x,y,r);
 const status=new Uint8Array(nodes.length),edges=new Map();
 const good=id=>{if(!status[id])status[id]=blocked(nodes[id].x,nodes[id].y)?1:2;return status[id]===2;};
 const near=id=>{
   if(edges.has(id))return edges.get(id);
   const out=[],a=nodes[id],col=id%cols,row=Math.floor(id/cols);
   for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
     if(!dx&&!dy)continue;
     const x=col+dx,y=row+dy;if(x<0||y<0||x>=cols||y>=rows)continue;
     const j=y*cols+x;if(good(j)&&segmentOpen(a,nodes[j],blocked,4,true))out.push(j);
   }
   edges.set(id,out);return out;
 };
 const nearby=(p,r)=>{const out=[];for(let j=Math.max(0,Math.floor((p.y-r)/spacing));j<=Math.min(rows-1,Math.floor((p.y+r)/spacing));j++)for(let i=Math.max(0,Math.floor((p.x-r)/spacing));i<=Math.min(cols-1,Math.floor((p.x+r)/spacing));i++)out.push(nodes[j*cols+i]);return out;};
 const grid={nodes,good,near,blocked,nearby};hiveGrids.set(r,grid);return grid;
}
function liveBodyClear(g,e){
 // Match the native movement body radii and scene filtering. If an actor
 // already overlaps a moving body, allow paths that move outward only.
 const bodies=contactCandidates(g,e,MOONBLOSSOM_BOUNDS.w,MOONBLOSSOM_BOUNDS.h)
  .map(({other,radius})=>({x:other.x,y:other.y,r2:Math.min(radius,gap(e,other))**2}));
 return (x,y)=>bodies.every(b=>(x-b.x)**2+(y-b.y)**2>=b.r2-.00001);
}
function grovePath(e,target,bodyClear=null,goalReach=36){
 const r=actorRadius(e),{nodes,good,near,blocked,nearby}=hiveGrid(r);
 const routeBlocked=(x,y)=>blocked(x,y)||bodyClear&&!bodyClear(x,y);
 const starts=nearby(e,32).filter(n=>gap(e,n)<=32&&good(n.id)&&!routeBlocked(n.x,n.y)&&segmentOpen(e,n,routeBlocked,3,true)).sort((a,b)=>gap(e,a)-gap(e,b)).slice(0,6);
 const goals=new Set(nearby(target,goalReach).filter(n=>gap(n,target)<=goalReach&&good(n.id)&&!routeBlocked(n.x,n.y)&&segmentOpen(n,target,(x,y)=>moonblossomBlocked(x,y,2),4,true)).map(n=>n.id));
 if(!starts.length||!goals.size)return [];
 const cost=new Float32Array(nodes.length).fill(Infinity),parent=new Int32Array(nodes.length).fill(-1),closed=new Uint8Array(nodes.length),open=[];
 for(const n of starts){cost[n.id]=gap(e,n);open.push(n.id);}
 let found=-1;
 // At most 1520 room cells; obstacle routes resolve infrequently, never a
 // separate search per frame or a sixteen-hundred-square world request.
 for(let i=0;open.length&&i<Math.min(nodes.length,2200);i++){
   let best=0,value=Infinity;for(let j=0;j<open.length;j++){const n=open[j],v=cost[n]+Math.max(0,gap(nodes[n],target)-goalReach);if(v<value){best=j;value=v;}}
   const id=open.splice(best,1)[0];if(closed[id])continue;closed[id]=1;
   if(goals.has(id)){found=id;break;}
   for(const j of near(id)){if(closed[j]||bodyClear&&(!bodyClear(nodes[j].x,nodes[j].y)||!segmentOpen(nodes[id],nodes[j],(x,y)=>!bodyClear(x,y),3,true)))continue;const n=cost[id]+gap(nodes[id],nodes[j]);if(n>=cost[j])continue;cost[j]=n;parent[j]=id;if(!open.includes(j))open.push(j);}
 }
 if(found<0)return [];
 const path=[];for(let i=found;i>=0;i=parent[i])path.push(nodes[i]);return path.reverse();
}
export function groveMove(g,e,target,dt){
 if(g.trainTest?.design?.activeRoom!==MOONBLOSSOM_ROOM)return false;
 const now=g.time||0;let route=hiveRoutes.get(e);
 if(!route||route.game!==g||gap(route.target,target)>24||now>=route.until){
   route={game:g,target:{x:target.x,y:target.y},until:now+1.2,path:grovePath(e,target)};hiveRoutes.set(e,route);
 }
 while(route.path.length&&gap(e,route.path[0])<2.5)route.path.shift();
 const next=route.path[0];if(!next)return false;
 const d=facing(e,next),step=Math.min(d,e.speed*dt);
 return g.moveActor(e,e.faceX*step,e.faceY*step)>0;
}
const skitterRoutes=new WeakMap(),skitterBudgets=new WeakMap();
function skitterPlanAllowed(g,now){
 let budget=skitterBudgets.get(g);if(!budget||budget.now!==now){budget={now,count:0};skitterBudgets.set(g,budget);}
 if(budget.count>=2)return false;budget.count++;return true;
}
function approachGoal(e,target,reach){
 const d=gap(e,target)||1,stop=reach>12?Math.min(reach-4,16):0;
 return {x:target.x-(target.x-e.x)*Math.min(stop,d)/d,y:target.y-(target.y-e.y)*Math.min(stop,d)/d};
}
export function moveMoonblossomSkitter(g,e,target,dt,returning=false){
 const now=g.time||0,reach=returning?9:21,r=actorRadius(e);
 let route=skitterRoutes.get(e);
 if(!route||route.game!==g||route.returning!==returning||gap(route.target,target)>12||now>=route.until||route.stuck>=.28&&now>=route.retryAt){
  if(skitterPlanAllowed(g,now)){
   const bodyClear=liveBodyClear(g,e),blocked=(x,y)=>moonblossomBlocked(x,y,r)||!bodyClear(x,y),goal=approachGoal(e,target,reach);
   const direct=!blocked(goal.x,goal.y)&&segmentOpen(e,goal,blocked,3,true);
   const path=direct?[goal]:grovePath(e,target,bodyClear,reach);
   route={game:g,target:{x:target.x,y:target.y},returning,until:now+(direct?.25:.85),retryAt:now+.22,path,stuck:0};
   skitterRoutes.set(e,route);
  }
 }
 if(!route)return 0;
 while(route.path.length&&gap(e,route.path[0])<1.6)route.path.shift();
 const step=e.speed*dt;
 if(route.path.length){
  const next=route.path[0],d=facing(e,next),length=Math.min(d,step),moved=g.moveActor(e,e.faceX*length,e.faceY*length)||0;
  route.stuck=moved<length*.22?route.stuck+dt:0;
  return moved;
 }
 // A passing body can occupy a corridor at replan time. Take a small
 // collision-checked sidestep instead of repeatedly charging its centre.
 const bodyClear=liveBodyClear(g,e),blocked=(x,y)=>moonblossomBlocked(x,y,r)||!bodyClear(x,y),a=Math.atan2(target.y-e.y,target.x-e.x);
 for(const delta of [.65,-.65,1.25,-1.25,1.9,-1.9,Math.PI]){
  const dx=Math.cos(a+delta)*step,dy=Math.sin(a+delta)*step,q={x:e.x+dx,y:e.y+dy};
  if(blocked(q.x,q.y)||!segmentOpen(e,q,blocked,2,true))continue;
  facing(e,q);return g.moveActor(e,dx,dy)||0;
 }
 return 0;
}
function move(g,e,p,dt,fast){
 if(e.rooted>0||gap(e,p)<15){e.moving=false;return false;}
 const speed=e.speed;
 e.speed=speed*(fast?1:.56);
 let moved=false;
 try{moved=navigateEnemy(g,e,p,dt)||groveMove(g,e,p,dt);}finally{e.speed=speed;}
 if(moved){phase(e,fast?'run':'stalk');e.animationAction=fast?'run':'walk';e.moving=true;}
 else {phase(e,'idle');e.animationAction='idle';e.moving=false;}
 return moved;
}
export function seedHiveAliens(g,zone){
 if(zone?.room!==MOONBLOSSOM_ROOM)return false;
 const t=g.trainTest,seeded=t.gardenFlooSeeded??={};
 if(seeded[KEY])return false;
 if((t.xenoSeedRetryAt||0)>t.time)return false;
 // Atomic placement: no partial pack or rerolled identities, even when an
 // existing save is already standing inside the garden.
 const live=[...g.enemies.filter(e=>e.hp>0),...g.players.filter(p=>p.hp>0)],placed=[];
 for(const s of HIVE_SPAWNS){
  const r=s.kind===QUEEN?18:10;
  const point=queueOffsets.map(([dx,dy])=>({x:s.x+dx,y:s.y+dy})).find(p=>
    gap(p,safePoint)>=115&&!zone.blocked(p.x,p.y,r)&&
    live.every(a=>gap(a,p)>r+(a.kind?actorRadius(a):12)+8)&&placed.every(a=>gap(a,p)>r+a.r+12));
  if(!point){t.xenoSeedRetryAt=t.time+.75;return false;}
  placed.push({...s,...point,r});
 }
 seeded[KEY]=true;delete t.xenoSeedRetryAt;
 for(const [i,s] of placed.entries())spawnMoonblossomAlien(g,s,i);
 return true;
}
export function spawnMoonblossomAlien(g,s,i=0){
   const cfg=creatures[s.kind],e={id:g.nextId++,kind:s.kind,skin:s.kind,name:cfg.name,group:MOONBLOSSOM_ROOM+':hive',
    gardenZone:MOONBLOSSOM_ROOM,xenoSpawnId:s.key,x:s.x,y:s.y,homeX:s.x,homeY:s.y,hp:cfg.stats.hp,maxHp:cfg.stats.hp,
    speed:cfg.stats.speed,damage:cfg.stats.damage,hitRadius:s.kind===QUEEN?25:13,boss:s.kind===QUEEN,
    faction:'enemy',state:'hunt',faceX:0,faceY:1,step:0,attack:0,flash:0,cooldown:1.25,dx:0,dy:0,timer:1,tacticTime:1.6,
    orbit:i%2?1:-1,temperament:'patient',xenoCooldown:1.1+i*.13,xenoPhase:'idle',xenoPhaseTime:0,xenoPhaseDuration:0};
   g.configureCreature(e,false);g.enemies.push(e);

 return e;
}
function beginHiveStrike(g,e,target,pick){
 const spec=profile(e)[pick];if(!spec)return false;
 const d=gap(e,target);
 if(d>(pick==='leap'?hiveLeapProfile(e).start:spec[3])||!clearShot(g,e,target))return false;
 facing(e,target);
 phase(e,'windup',spec[0]);e.state='windup';e.xenoAttack=pick;e.xenoLastAttack=pick;e.xenoTargetId=target.id;
 e.xenoAimX=e.faceX;e.xenoAimY=e.faceY;e.animationAction='attack';e.moving=false;
 e.xenoAttackSide=e.xenoAttackSide===-1?1:-1;
 if(pick==='leap')e.xenoLeapRemaining=Math.max(0,Math.min(hiveLeapProfile(e).travel,d-spec[3]+10));
 g.effects?.push({x:e.x,y:e.y-(e.kind===QUEEN?46:31),text:pick==='tail'?'TAIL STRIKE':pick==='leap'?'POUNCE':'!',color:'#f9c46c',life:spec[0]});
 return true;
}
function advanceHiveStrike(g,e,dt,valid,contact){
 const attack=e.xenoAttack,details=profile(e)[attack];
 if(e.xenoPhase==='windup'&&details){
   const victim=valid.find(p=>p.id===e.xenoTargetId);
   e.faceX=e.xenoAimX;e.faceY=e.xenoAimY;e.state='windup';e.animationAction='attack';
   if(!victim){recover(e,details[2]);return true;}
   if(e.xenoPhaseTime>=details[0]){
     // Aim and attack choice lock at wind-up; damage is never re-aimed mid-swing.
     phase(e,attack,details[1]);e.state='attack';e.attack=details[1];e.animationAction='attack';
     e.xenoStrikePending=true;g.onSound?.('swing',e);
   }
   return true;
 }
 if(['claw','tail','leap'].includes(e.xenoPhase)&&details){
   e.animationAction='attack';
   if(attack==='leap'&&e.rooted>0)e.xenoLeapRemaining=0;
   if(attack==='leap'&&e.xenoLeapRemaining>0){
     // Collision-resolved charge on the regular ground plane. The arcing
     // rig is visual elevation only: cannot fly through walls or bodies.
     const length=Math.min(e.xenoLeapRemaining,hiveLeapProfile(e).travel*dt/(details[1]*.56));
     const moved=g.moveActor(e,e.xenoAimX*length,e.xenoAimY*length)||0;
     e.xenoLeapRemaining=moved<length*.2?0:Math.max(0,e.xenoLeapRemaining-length);
     e.faceX=e.xenoAimX;e.faceY=e.xenoAimY;e.moving=false;
   }
   // A saved older active swing has no pending flag and cannot double-hit.
   if(e.xenoStrikePending===true&&e.xenoPhaseTime>=details[1]*(attack==='leap'?.62:.38)){
     e.xenoStrikePending=false;
     const strike=valid.filter(p=>attack==='tail'||p.id===e.xenoTargetId).filter(p=>{
       const d=gap(e,p)||1,dot=((p.x-e.x)*e.faceX+(p.y-e.y)*e.faceY)/d;
       return d<=details[3]&&dot>=details[5]&&enemyAirContactCanReach(e,p)&&clearShot(g,e,p);
     }).sort((a,b)=>gap(e,a)-gap(e,b)).slice(0,attack==='tail'?2:1);
     for(const p of strike)contact(p,e.damage*details[4]);
   }
   if(e.xenoPhaseTime>=details[1])recover(e,details[2]);return true;
 }
 if(e.xenoPhase==='recover'){
   e.animationAction='idle';if(e.xenoPhaseTime<(e.xenoPhaseDuration||.72))return true;
   idle(e);
 }
 return false;
}
export function beginControlledHiveAlienAttack(g,e,target,move='claw'){
 if(!kindOf(e)||e.controlledBy==null||e.hp<=0||e.xenoControlledAttack||e.cooldown>0||e.xenoCooldown>0||!target||target.hp<=0||e===target)return false;
 if(!beginHiveStrike(g,e,target,move))return false;
 e.xenoControlledAttack=true;return true;
}
export function tickControlledHiveAlienAttack(g,e,dt,targets=[]){
 if(!kindOf(e)||e.controlledBy==null)return false;
 e.xenoCooldown=Math.max(0,(e.xenoCooldown||0)-dt);
 e.attack=Math.max(0,(e.attack||0)-dt);
 if(!e.xenoControlledAttack)return false;
 if(e.hp<=0){delete e.xenoControlledAttack;delete e.xenoLeapRemaining;delete e.xenoStrikePending;return false;}
 if(e.frozen>0||e.stun>0||e.sleeping>0||e.rooted>0){if(attackPhase(e))recover(e);}
 e.xenoPhaseTime=(e.xenoPhaseTime||0)+dt;e.moving=false;
 const visible=targets.filter(p=>p&&p.hp>0&&!p.defeated&&!p.room&&p.fate!=='ghost');
 const active=advanceHiveStrike(g,e,dt,visible,(p,power)=>{
  if(g.players.includes(p))bossContact(g,e,p,power);
  else damageEnemy(p,power,'physical',{g,p:g.players.find(q=>q.id===e.controlledBy),secondary:true});
 });
 if(!active){delete e.xenoControlledAttack;return false;}return true;
}
export function tickHiveAlien(g,e,dt,targets){
 if(!kindOf(e))return false;
 if(e.hp<=0){phase(e,'death',1.2);e.xenoPhaseTime=Math.min(1.2,(e.xenoPhaseTime||0)+dt);e.attack=0;e.moving=false;return true;}
 if(e.faction==='ally'||e.controlledBy!=null||e.allyOwner!=null){idle(e);return false;}
 e.flash=Math.max(0,(e.flash||0)-dt);e.hit=Math.max(0,(e.hit||0)-dt);
 e.frozen=Math.max(0,(e.frozen||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);e.rooted=Math.max(0,(e.rooted||0)-dt);
 e.xenoCooldown=Math.max(0,(e.xenoCooldown||0)-dt);e.attack=Math.max(0,(e.attack||0)-dt);
 e.xenoPhaseTime=(e.xenoPhaseTime||0)+dt;e.moving=false;
 if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.hp=0;return true;}
 if(e.frozen>0||e.stun>0||e.sleeping>0){if(attackPhase(e))recover(e);e.animationAction='idle';return true;}
 if(e.hiveVentEmergence){
  const v=e.hiveVentEmergence;v.age=(v.age||0)+dt;const d=facing(e,v.to);
  if(d>2&&v.age<=v.duration){const step=Math.min(d,Math.max(30,e.speed)*dt);g.moveActor(e,e.faceX*step,e.faceY*step);phase(e,'stalk');e.animationAction='walk';e.moving=true;return true;}
  delete e.hiveVentEmergence;e.xenoCooldown=Math.max(e.xenoCooldown,1);idle(e);return true;
 }
 const valid=targets.filter(p=>legalTarget(e,p));
 const chosen=valid.reduce((a,b)=>!a||gap(e,b)<gap(e,a)?b:a,null);
 if(advanceHiveStrike(g,e,dt,valid,(p,power)=>{if(e.kind===QUEEN)bossContact(g,e,p,power);else g.hurt(p,power,e);}))return true;
 if(!chosen){
   e.xenoEngaged=false;idle(e);if(gap(e,home(e))>16)move(g,e,home(e),dt,false);return true;
 }
 const d=facing(e,chosen);e.xenoEngaged=true;
 // First commit to one of two bounded attack lanes; five drones must not
 // all strike on the same frame. No target switching during wind-up.
 const active=(g.enemies||[]).filter(a=>a!==e&&kindOf(a)&&a.hp>0&&a.xenoTargetId===chosen.id&&attackPhase(a)).length;
 const p=profile(e);
 // Alternate the existing claw/tail with a warned pounce. Keep the leap
 // within the old tail initiation range, same claw damage/contact range.
 let pick=e.xenoLastAttack==='tail'?'leap':e.xenoLastAttack==='claw'?'tail':'claw';
 if(pick==='claw'&&d>p.claw[3])pick='tail';
 if(e.xenoCooldown<=0&&active<2&&beginHiveStrike(g,e,chosen,pick))return true;
 // Even when a lane is busy, stay outside the victim's physical footprint.
 if(d>p.claw[3]-4)move(g,e,chosen,dt,d>70);else {phase(e,'idle');e.animationAction='idle';}
 return true;
}
