import {damageEnemy} from './enemy-damage.mjs';
import {bossContact} from "./boss-hit-feedback.mjs";
import {STALKER_STRIKE as strikeSpec} from "./boss-strike-profiles.mjs";
// Moonblossom's original wall-stalker encounter. Hidden individuals are not
// actors at all; they cannot be selected, hit, charmed, obstruct, or award loot.
import {HOGSMEADE_SHACK,inHogsmeadeBuilding} from './hogsmeade-layout.mjs';
import {creatures} from './definitions.mjs';
import {moonblossomBlocked,MOONBLOSSOM_ROOM} from './moonblossom-sanctum-layout.mjs';
import {STALKER_HOLES} from './moonblossom-stalker-holes.mjs';
import {clearShot,segmentOpen,navigateEnemy} from './navigation.mjs';
import {chooseEnemyTarget} from './enemy-systems.mjs';
import {nearbyEnemyTrap,triggerEnemyTrap} from './enemy-traps.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
export {STALKER_HOLES,drawMoonblossomStalkerHoles} from './moonblossom-stalker-holes.mjs';
export const STALKER_KIND='moonblossom_stalker';
const BODY=9,HP=260,RECOVER_HP=.5,ESCAPE_COOLDOWN=24,EMERGE=.48,CLIMB=.82,RETREAT=1.18;
const RETREAT_AT=.25,DETECT=170,REACH=strikeSpec.clawReach,LEAP_REACH=79;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const activeRoom=g=>g.trainTest?.design?.activeRoom===MOONBLOSSOM_ROOM&&!g.trainTest.activeTwilightReality;
const validPlayer=(g,e,p)=>p&&p.hp>0&&!p.room&&!p.controlledBy&&!isCharmed(p)&&!trainOutsideCombatBlocked(g,e,p);
function state(t){return t.moonblossomWallStalker??={version:1,mode:'hidden',id:null,hole:null,hp:HP,maxHp:HP,cooldown:0,encounters:0};}
export function wallStalkerRecord(g){return state(g.trainTest);}
function sound(g,name,e){g.onSound?.(name,e);}
function popup(g,e,text,color='#d5aee9'){g.effects?.push({x:e.x,y:e.y-46,text,color,life:1});}
function phase(e,kind,duration){
 e.stalkerPhase=kind;e.stalkerAge=0;e.stalkerDuration=duration;e.moving=false;
 e.state=kind==='telegraph'?'windup':kind==='claw'||kind==='lunge'?'attack':kind==='death'?'death':kind==='stalk'||kind==='run'?'hunt':'recover';
 e.attack=kind==='claw'||kind==='lunge'?duration:0;
 if(kind!=='claw'&&kind!=='lunge'){delete e.stalkerAttackHit;delete e.stalkerAttackHits;}
 if(kind==='emerge'){e.unattackable=true;e.intangible=true;}else if(kind!=='hidden'){delete e.unattackable;delete e.intangible;}
 if(kind!=='telegraph'&&kind!=='lunge'&&kind!=='claw')delete e.stalkerAim;
}
function bindHole(e,h){e.stalkerHole=h.id;e.stalkerHoleX=h.x;e.stalkerHoleY=h.y;e.stalkerLandingX=h.landing.x;e.stalkerLandingY=h.landing.y;}
function face(e,x,y){const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);if(d>.05){e.faceX=dx/d;e.faceY=dy/d;}}
function sync(g,e){const q=state(g.trainTest);q.id=e.id;q.hp=Math.max(0,e.hp);q.maxHp=e.maxHp;q.hole=e.stalkerHole??q.hole;}
function canSee(g,e,p){return validPlayer(g,e,p)&&clearShot(g,e,p);}
function nearestPlayer(g,e){return [...g.players].filter(p=>validPlayer(g,e,p)).sort((a,b)=>distance(e,a)-distance(e,b))[0]||null;}
// Cached native tile graph at 12px. The tree columns, statue, fireplaces and
// holes use exactly the room's collision; paths never cheat through a wall.
// Grid is small, built once lazily, with 8-way edge checks against real shape.
const S=12,C=47,R=44,N=C*R;let occupancy;
function point(id){return {x:(id%C)*S+6,y:Math.floor(id/C)*S+6};}
const blocked=(x,y)=>moonblossomBlocked(x,y,BODY);
function graph(){if(occupancy)return occupancy;const arr=new Uint8Array(N);for(let i=0;i<N;i++){const p=point(i);arr[i]=blocked(p.x,p.y)?0:1;}return occupancy=arr;}
function visiblePath(a,b){return !blocked(b.x,b.y)&&segmentOpen(a,b,blocked,4,true);}
function candidates(p){const arr=graph(),cx=Math.floor(p.x/S),cy=Math.floor(p.y/S),out=[];for(let y=Math.max(0,cy-2);y<=Math.min(R-1,cy+2);y++)for(let x=Math.max(0,cx-2);x<=Math.min(C-1,cx+2);x++){const id=y*C+x,q=point(id);if(arr[id]&&visiblePath(p,q))out.push({id,cost:distance(p,q)});}return out.sort((a,b)=>a.cost-b.cost).slice(0,5);}
export function stalkerRoute(from,to){
 if(visiblePath(from,to))return [{x:to.x,y:to.y}];
 const start=candidates(from),goals=candidates(to);if(!start.length||!goals.length)return [];
 const goal=new Set(goals.map(q=>q.id)),arr=graph(),cost=new Float32Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1),done=new Uint8Array(N),open=[];
 for(const q of start){cost[q.id]=q.cost;open.push(q.id);}
 const heuristic=id=>distance(point(id),to);let found=-1,budget=N;
 while(open.length&&budget--){let i=0;for(let j=1;j<open.length;j++)if(cost[open[j]]+heuristic(open[j])<cost[open[i]]+heuristic(open[i]))i=j;
  const id=open.splice(i,1)[0];if(done[id])continue;done[id]=1;if(goal.has(id)){found=id;break;}
  const x=id%C,y=Math.floor(id/C),a=point(id);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=C||Y>=R)continue;const next=Y*C+X;
   if(!arr[next]||done[next]||!visiblePath(a,point(next)))continue;
   const value=cost[id]+S*(dx&&dy?Math.SQRT2:1);if(value>=cost[next])continue;
   cost[next]=value;prev[next]=id;open.push(next);
  }
 }
 if(found<0)return [];
 const path=[];for(let id=found;id>=0;id=prev[id])path.push(point(id));path.reverse();path.push({x:to.x,y:to.y});
 // Remove redundant zigzag waypoints only when the real body clears the chord.
 const smooth=[];let at=from;for(let i=0;i<path.length;){let best=i;for(let j=path.length-1;j>i;j--)if(visiblePath(at,path[j])){best=j;break;}at=path[best];smooth.push(at);i=best+1;}return smooth;
}
const pathCost=(a,path)=>path.length?path.reduce(({at,cost},p)=>({at:p,cost:cost+distance(at,p)}),{at:a,cost:0}).cost:Infinity;
function bestHole(e,skip=null){const list=STALKER_HOLES.filter(h=>h.id!==skip).map(h=>({h,path:stalkerRoute(e,h.landing)}));return list.filter(r=>r.path.length).sort((a,b)=>pathCost(e,a.path)-pathCost(e,b.path))[0]||null;}
const routes=new WeakMap();
function moveTo(g,e,goal,dt,speed){
 if(!goal)return false;const direct=distance(e,goal)<.35;if(direct){e.moving=false;return true;}
 let route=routes.get(e);if(!route||route.replan<=0||distance(route.goal,goal)>18){
  route={goal:{x:goal.x,y:goal.y},path:stalkerRoute(e,goal),replan:.6,stuck:0};routes.set(e,route);
 }
 route.replan-=dt;
 while(route.path.length&&distance(e,route.path[0])<3)route.path.shift();
 const next=visiblePath(e,goal)?goal:route.path[0];if(!next){e.moving=false;return false;}
 face(e,next.x,next.y);const step=Math.min(distance(e,next),speed*dt);
 const moved=g.moveActor(e,e.faceX*step,e.faceY*step);route.stuck=moved<step*.2?route.stuck+dt:0;
 if(route.stuck>.3)route.replan=0;
 return distance(e,goal)<5;
}
function pursuitPoint(a,p){if(!blocked(p.x,p.y))return p;const choices=[];for(let i=0;i<8;i++){const v=i*Math.PI/4,o={x:p.x+Math.cos(v)*22,y:p.y+Math.sin(v)*22};if(!blocked(o.x,o.y))choices.push(o);}return choices.sort((u,v)=>distance(a,u)-distance(a,v))[0]||null;}
function chooseSpawnHole(g,q,players){
 const nearer=h=>Math.min(...players.map(p=>distance(h.landing,p)));
 const list=STALKER_HOLES.filter(h=>nearer(h)<DETECT&&nearer(h)>24&&players.some(p=>{const o=pursuitPoint(h.landing,p);return o&&stalkerRoute(h.landing,o).length;}));
 if(!list.length)return null;
 const closest=list.sort((a,b)=>nearer(a)-nearer(b))[0];
 return list.find(h=>h.id===q.hole&&nearer(h)<nearer(closest)+35)||closest;
}
function createActor(g,q,h){
 const stats=creatures[STALKER_KIND]?.stats||{},maxHp=stats.hp||HP;
 const id=q.id??g.nextId++;q.id=id;q.mode='active';q.hole=h.id;q.encounters=(q.encounters||0)+1;
 const hp=Math.max(1,Math.min(maxHp,q.hp??maxHp));
 const e={id,kind:STALKER_KIND,skin:STALKER_KIND,name:'Briar Maw',group:'moonblossom-wall-stalker',gardenZone:MOONBLOSSOM_ROOM,
  ...h.landing,homeX:h.landing.x,homeY:h.landing.y,maxHp,hp,speed:stats.speed||76,damage:stats.damage||22,
  faction:'enemy',faceX:h.faceX,faceY:h.faceY,step:0,attack:0,flash:0,cooldown:.8,combatRole:'wall-stalker',
  stalkerFleeing:false,stalkerStrikeCount:0,stalkerPreviousHp:hp};
 bindHole(e,h);g.configureCreature?.(e,false);e.hp=hp;phase(e,'emerge',EMERGE);g.enemies.push(e);sound(g,'magic',e);popup(g,e,'!', '#fbafd4');return e;
}
function tickStalkerAttackPhase(g,e,candidates,dt){
 const age=e.stalkerAge,duration=e.stalkerDuration||.6,done=age>=duration;
 switch(e.stalkerPhase){
 case 'telegraph':
  if(done){const aim=e.stalkerAim;const target=candidates.find(p=>p.id===aim?.id);const launch=e.stalkerMove==='lunge';
   if(!target||!canSee(g,e,target)){phase(e,'hit',.42);return true;}
   phase(e,launch?'lunge':'claw',launch?strikeSpec.lungeDuration:.46);e.stalkerAim=aim;sound(g,'attack',e);
  }return true;
 case 'claw':
  if(age>=duration*.46)strike(g,e,candidates,REACH,strikeSpec.clawArc,e.damage);
  if(done){e.cooldown=1.05;phase(e,'stalk',.46);e.stalkerRecovery=.46;}return true;
 case 'lunge':
  if(age<=duration*strikeSpec.lungeMoveFraction){
   const moved=g.moveActor(e,e.faceX*strikeSpec.lungeSpeed*dt,e.faceY*strikeSpec.lungeSpeed*dt);if(moved<.07){e.stalkerAge=duration;strike(g,e,candidates,strikeSpec.lungeReach,strikeSpec.lungeArc,e.damage+5,true);}
  }
  if(age>=duration*.36)strike(g,e,candidates,strikeSpec.lungeReach,strikeSpec.lungeArc,e.damage+5,true);
  if(done||e.stalkerAge>=duration){e.cooldown=1.55;phase(e,'stalk',.7);e.stalkerRecovery=.7;}return true;
 default:return false;
 }
}
// Controlled entry intentionally bypasses autonomous encounter location guards,
// but requires a real controlled actor and uses exactly native combat phases.
export function beginControlledStalkerAttack(g,e,target,move='claw'){
 if(e?.kind!==STALKER_KIND||e.controlledBy==null||e.hp<=0||e.cooldown>0||e.stalkerRecovery>0||
  e.stalkerControlledAttack||!target||target.hp<=0||target===e||!['claw','lunge'].includes(move))return false;
 const d=distance(e,target),reach=move==='claw'?REACH:LEAP_REACH;
 if(d>reach||!canSee(g,e,target))return false;
 face(e,target.x,target.y);beginStalkerAttack(g,e,target,move);e.stalkerControlledAttack=true;return true;
}
function beginStalkerAttack(g,e,target,move){
 phase(e,'telegraph',move==='lunge'?.64:.43);e.stalkerMove=move;
 e.stalkerStrikeCount=(e.stalkerStrikeCount||0)+1;e.stalkerAttackSide=e.stalkerStrikeCount%2?1:-1;
 e.stalkerAim={id:target.id,x:target.x,y:target.y,faceX:e.faceX,faceY:e.faceY};popup(g,e,'!', '#ffb7ca');sound(g,'hurt',e);
}
export function tickControlledStalkerAttack(g,e,dt,targets=[]){
 if(e?.kind!==STALKER_KIND||e.controlledBy==null)return false;
 if(!e.stalkerControlledAttack){e.cooldown=Math.max(0,(e.cooldown||0)-dt);return false;}
 const impaired=e.hp<=0||e.stun>0||e.frozen>0||e.sleeping>0||e.rooted>0;
 updateTimers(e,dt);
 if(impaired){phase(e,'hit',.4);e.stalkerRecovery=.4;e.attack=0;}
 if(e.stalkerRecovery>0){e.stalkerRecovery=Math.max(0,e.stalkerRecovery-dt);e.moving=false;if(e.stalkerRecovery<=0){delete e.stalkerControlledAttack;phase(e,'idle',.6);return false;}return true;}
 if(!['telegraph','claw','lunge'].includes(e.stalkerPhase)){delete e.stalkerControlledAttack;e.moving=false;return false;}
 e.stalkerAge=(e.stalkerAge||0)+dt;
 return tickStalkerAttackPhase(g,e,targets.filter(p=>validPlayer(g,e,p)),dt);
}
export function tickMoonblossomStalkerPopulation(g,dt){
 if(g.trainTest?.design?.activeRoom!==MOONBLOSSOM_ROOM)return;
 // The native wall-stalker is retired from this hive. Old saved encounters
 // disappear on activation without killing or handing out loot. Its original
 // form is retained for a wardrobe Boggart, never a roaming population.
 for(let i=g.enemies.length-1;i>=0;i--){const e=g.enemies[i];if(e.kind===STALKER_KIND&&!e.shackBoggart)g.enemies.splice(i,1);}
 if(g.trainTest.moonblossomWallStalker)g.trainTest.moonblossomWallStalker.mode='retired';
 return;
}
function retreat(g,e){
 e.stalkerFleeing=true;delete e.stalkerAim;delete e.stalkerAttackHit;phase(e,'run',.6);e.stalkerRetreatStuck=0;
 const route=bestHole(e);if(route){bindHole(e,route.h);routes.set(e,{goal:route.h.landing,path:route.path,replan:2,stuck:0});}
 popup(g,e,'FLEEING','#f3bc9e');sound(g,'hurt',e);
}
function retreatTick(g,e,dt){
 let h=STALKER_HOLES.find(q=>q.id===e.stalkerHole);
 if(!h){const r=bestHole(e);if(!r){e.moving=false;return;}h=r.h;bindHole(e,h);}
 const old={x:e.x,y:e.y};
 if(moveTo(g,e,h.landing,dt,106)&&distance(e,h.landing)<5){
  face(e,h.x,h.y);phase(e,'retreat',RETREAT);return;
 }
 const moved=distance(e,old);e.stalkerRetreatStuck=moved<.05?(e.stalkerRetreatStuck||0)+dt:0;
 if(e.stalkerRetreatStuck>1.25){const route=bestHole(e,h.id);if(route){bindHole(e,route.h);routes.set(e,{goal:route.h.landing,path:route.path,replan:1.5,stuck:0});}e.stalkerRetreatStuck=0;}
}
function strike(g,e,targets,reach,arc,power,ongoing=false){
 if(!ongoing&&e.stalkerAttackHit)return;if(!ongoing)e.stalkerAttackHit=true;
 const hits=e.stalkerAttackHits??=[];
 for(const p of targets){
  if(hits.includes(p.id)||!canSee(g,e,p))continue;const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
  if(d>reach||((dx*e.faceX+dy*e.faceY)/d)<arc)continue;
  if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,reach,'Briar Maw committed swipe',e);
  hits.push(p.id);
  if(e.controlledBy!=null&&!g.players?.includes(p))damageEnemy(p,power,'physical',{g,p:g.players?.find(q=>q.id===e.controlledBy),secondary:true});
  else bossContact(g,e,p,power); // standard native shields, invulnerability, height and damage.
 }
}
function updateTimers(e,dt){
 for(const k of ['flash','hit','frozen','sleeping','stun','cooldown','invuln','healEffect','swordHitPause','rooted'])e[k]=Math.max(0,(e[k]||0)-dt);
}
export function tickMoonblossomStalker(g,e,dt,targets=[]){
 if(e.kind!==STALKER_KIND)return false;
 if(!g.trainTest){e.moving=false;return true;}
 const boggart=e.shackBoggart==='demogorgon',q=boggart?null:state(g.trainTest);
 if(e.hp<=0){
  if(q){q.mode='defeated';q.hp=0;q.id=e.id;}if(e.stalkerPhase!=='death')phase(e,'death',1.05);
  e.stalkerAge=Math.min(3.5,(e.stalkerAge||0)+dt);e.moving=false;return true; // normal engine defeat path grants loot once.
 }
 if(e.stalkerEscaped)return true;
 if(boggart?!!g.trainTest.design?.activeRoom:!activeRoom(g)){e.moving=false;return true;}
 if(!boggart)sync(g,e);const oldHp=e.stalkerPreviousHp??e.hp,hit=e.hp<oldHp;e.stalkerPreviousHp=e.hp;
 const impaired=e.frozen>0||e.stun>0||e.sleeping>0||e.rooted>0||e.swordHitPause>0;
 updateTimers(e,dt);
 const candidates=targets.filter(p=>validPlayer(g,e,p)&&(!boggart||inHogsmeadeBuilding(HOGSMEADE_SHACK,p.x,p.y,-7)));
 if(e.state==='snared'){e.timer=Math.max(0,(e.timer||0)-dt);e.moving=false;if(e.timer<=0)e.hp=0;return true;}
 if(!boggart&&e.hp<=e.maxHp*RETREAT_AT&&!e.stalkerFleeing&&!['emerge','climb'].includes(e.stalkerPhase))retreat(g,e);
 const trap=!e.unattackable&&nearbyEnemyTrap(g,e);
 if(trap){if(triggerEnemyTrap(g,e,trap)){phase(e,'hit',.65);return true;}if(e.state==='snared')return true;}
 if(impaired){if(['telegraph','claw','lunge'].includes(e.stalkerPhase))phase(e,'hit',.4);e.moving=false;e.attack=0;return true;}
 if(e.stalkerRecovery>0&&!e.stalkerFleeing){e.stalkerRecovery=Math.max(0,e.stalkerRecovery-dt);e.moving=false;return true;}
 if(hit&&!['emerge','climb','retreat','death','hit'].includes(e.stalkerPhase)){phase(e,'hit',.20);return true;}
 e.stalkerAge=(e.stalkerAge||0)+dt;
 const age=e.stalkerAge,duration=e.stalkerDuration||.6,done=age>=duration;
 switch(e.stalkerPhase){
 case 'emerge':
  if(done)phase(e,'climb',CLIMB);return true;
 case 'climb':
  if(done){if(e.hp<=e.maxHp*RETREAT_AT)retreat(g,e);else phase(e,'stalk',.6);}return true;
 case 'retreat':
  if(done){
   q.mode='hidden';q.hp=e.hp;q.cooldown=ESCAPE_COOLDOWN;q.hole=e.stalkerHole;
   e.stalkerEscaped=true;e.unattackable=true;e.intangible=true;e.stalkerPhase='hidden';e.moving=false;
   sound(g,'magic',e);
  }return true;
 case 'hit':
  if(done)phase(e,e.stalkerFleeing?'run':'stalk',.6);return true;
 case 'telegraph':case 'claw':case 'lunge':return tickStalkerAttackPhase(g,e,candidates,dt);
 default:break;
 }
 if(e.stalkerFleeing){retreatTick(g,e,dt);return true;}
 const target=chooseEnemyTarget(g,e,candidates)||(boggart?null:nearestPlayer(g,e));
 if(!target){e.moving=false;return true;}
 const d=distance(e,target),visible=canSee(g,e,target);
 if(visible&&e.cooldown<=0&&d<=LEAP_REACH){
  face(e,target.x,target.y);const move=d<REACH?'claw':'lunge';
  beginStalkerAttack(g,e,target,move);return true;
 }
 if(e.stalkerPhase!==(d>105?'run':'stalk'))phase(e,d>105?'run':'stalk',.6);
 if(d>27){if(boggart)e.moving=!!navigateEnemy(g,e,target,dt);else moveTo(g,e,pursuitPoint(e,target),dt,d>105?88:62);}else{e.moving=false;face(e,target.x,target.y);}
 return true;
}
