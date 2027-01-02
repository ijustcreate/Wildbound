import {adultDragonScale} from './dragon-adult-variants.mjs';
import {boundedSideRoute} from './local-navigation-recovery.mjs';
import {OLTHOI_FIELDS,isOlthoiKind} from './olthoi-island-layout.mjs';
import {tarantulaScale} from './tarantula-variants.mjs';
import {crabScale} from './crab-variants.mjs';
import {shoreGoblinScale} from './shore-goblin-scale.mjs';
import {beholderPetFlies} from './beholder-pet-flight.mjs';
import {reedShark,FIELD_SHARK_SIZE_MULTIPLIER} from './reed-shark-data.mjs';
import {pathPeriod} from './simulation-cadence.mjs';
import {crowdSteering,enemyPursuitGoal} from './enemy-systems.mjs';
import {rigSubject} from './rig-subjects.mjs';
import {WILD_FAUNA_KINDS} from './wild-fauna-data.mjs';
import {creatures} from './definitions.mjs';
import {startJump} from './jumping.mjs';
import {furnitureHeight} from './house-design.mjs';
import {nearbyEnemyTrap,triggerEnemyTrap} from './enemy-traps.mjs';
import {TICK_TOCK_BODY} from './tick-tock-crocodile.mjs';
export const collisionOffset=(g,e)=>!e.kind||isOlthoiKind(e.kind)||e.villagerId||e.kind==='scooby_doo'||e.kind==='hive_brood_egg'||e.kind==='hive_skitterling'||e.kind==='moonblossom_stalker'||e.kind==='tiki_crab_witch_doctor'||e.kind==='drowned_reef'||e.kind==='xeno_stalker'||e.kind==='xeno_queen'||rigSubject(e.kind)?0:e.kind==='slime'||e.kind==='shore_goblin'||e.kind==='anaconda'||e.kind==='dreadmane_lion'||e.kind==='oathless_captain'||e.kind==='grim_reaper'||e.kind==='succubus'||e.kind==='imp'||e.kind==='zombie'||e.kind==='ghost'||WILD_FAUNA_KINDS.includes(e.kind)?0:(g.house||g.generatedEnvironment==='ice')?(!e.kind||rigSubject(e.kind)?0:14):14;
export const actorRadius=e=>OLTHOI_FIELDS[e.kind]?.radius??reedShark(e.kind)?.radius??standardRadius(e)*(e.kind==='reed_shark_field'?FIELD_SHARK_SIZE_MULTIPLIER:1)*tarantulaScale(e)*shoreGoblinScale(e)*crabScale(e);
const standardRadius=e=>e.forestGiant?27:e.kind==='hive_brood_egg'?10:e.kind==='hive_skitterling'?4.5:e.kind==='moonblossom_stalker'?9:e.kind==='xeno_queen'?18:e.kind==='xeno_stalker'?10:e.kind==='tiki_crab_witch_doctor'?25:e.tickTockCrocodile?TICK_TOCK_BODY:e.villagerId?10:e.kind==='dreadmane_lion'?14:e.kind==='anaconda'?16:e.kind==='redwood_bear'?21:e.kind==='dragon'?42*adultDragonScale(e):e.kind==='elephant'?38:e.kind==='rhino'?34:['golem','gorilla','gorilla_modern'].includes(e.kind)?26:e.kind==='zebra'?16:e.kind==='baby_spider'?6:8;
export const usesDoors=e=>e.heroFollower===true||['shore_goblin','bullywug','grim_reaper','oathless_captain','hunter','banshee_queen','succubus','succubus_humanoid','imp','zombie','ghost','restless_wraith','monkey','skeleton','skeleton_unarmed','skeleton_boss','archer','skeleton_armored_archer','skeleton_wizard'].includes(e.kind);
export const flies=e=>e.kind==='dragon'?false:beholderPetFlies(e)||e.flying===true||['flying_raptor','pelican','bat','wasp','bee','tsetse','raven','crow','bird','dragonfly','fairy','grave_moth','butterfly'].includes(e.kind)||e.succubusFlightHeight>0||e.impFlightHeight>0;
export const swims=e=>e.holidayReindeer||e.heroFollower===true||['snake','anaconda','shore_goblin','bullywug','oathless_captain','scooby_doo'].includes(e.kind)||e.villagerId==='april';
export function clearShot(g,a,b,r=2){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/4));for(let i=1;i<n;i++)if(g.projectileBlocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r,false,a))return false;return true;}
export function advanceShot(g,b,dt,r=2){const dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));for(let i=0;i<n;i++){const x=b.x+dx/n,y=b.y+dy/n;if(g.projectileBlocked(x,y,r,true,b)){b.life=0;return false;}b.x=x;b.y=y;}return true;}
export function segmentOpen(from,to,blocked,spacing=6,endChecked=false){
 const samples=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/spacing));
 for(let i=1;i<=(endChecked?samples-1:samples);i++)if(blocked(from.x+(to.x-from.x)*i/samples,from.y+(to.y-from.y)*i/samples))return false;
 return true;
}
const caches=new WeakMap(),routes=new WeakMap(),directApproaches=new WeakMap();
const refreshBudgets=new WeakMap();
const localRecovery=new WeakMap(),localBudgets=new WeakMap();
function localRecoveryAllowed(g,e){
 const room=g.trainTest?.design?.activeRoom;
 return !e.heroFollower&&e.kind!=='scooby_doo'&&!e.boss&&!e.cryptBoss&&!e.forestGiant&&!flies(e)&&!creatures[e.kind]?.behaviors.jump&&
 room!=='moonblossom-sanctum'&&room!=='shellreef-hive'&&!e.hiveKey&&!e.broodPhase&&!e.stalkerPhase&&!e.trialRole&&!e.tickTockCrocodile;
}
function recoverySide(e){let n=0;for(const c of String(e.id??e.kind??''))n=(31*n+c.charCodeAt(0))|0;return n&1?1:-1;}
function recoveryState(g,e,target,separation,dt,blocked){
 if(!localRecoveryAllowed(g,e)||separation<18||separation>192||dt<=0){localRecovery.delete(e);return null;}
 const now=g.time||0,room=g.trainTest?.design?.activeRoom??null;
 let st=localRecovery.get(e);
 if(!st||st.game!==g||st.room!==room||st.house!==g.house||Math.hypot(st.tx-target.x,st.ty-target.y)>20||now<st.at){st={game:g,room,house:g.house,tx:target.x,ty:target.y,at:now,stuck:0,tryAt:0,path:[],side:recoverySide(e)};localRecovery.set(e,st);}
 if(st.stuck>=.42&&now>=st.tryAt&&!st.path.length){
  // A single recovery search per 100ms world window avoids synchronized
  // collision floods in a crowded fight, even at a 60Hz simulation rate.
  const window=Math.floor(now*10);let b=localBudgets.get(g);if(!b||b.at!==window){b={at:window,count:0};localBudgets.set(g,b);}
  if(b.count<1){b.count++;st.tryAt=now+.85;st.path=boundedSideRoute(e,target,blocked,192,st.side);st.side=-st.side;st.stuck=0;}
 }
 return st;
}
function recoveryResult(st,moved,requested,dt){if(st)st.stuck=moved<Math.max(.018,requested*.18)?st.stuck+dt:Math.max(0,st.stuck-dt*2);return moved;}

// Existing safe routes may serve one more tick when a crowd retargets together.
function allowRoutineRefresh(game){
 const time=game.time||0;
 let budget=refreshBudgets.get(game);
 if(!budget||budget.time!==time){budget={time,count:0};refreshBudgets.set(game,budget);}
 if(budget.count>=3)return false;
 budget.count++;return true;
}
function gridFor(g,e){
 // A 32-unit grid can miss both sides of a 36-unit Villa doorway after actor clearance.
 const hiveGrove=(e.kind==='xeno_stalker'||e.kind==='xeno_queen')&&g.trainTest?.design?.activeRoom==='moonblossom-sanctum';
 const endless=g.mapMode==='boundless',spacing=hiveGrove||e.houseRaid||e.kind==='scooby_doo'||g.generatedEnvironment==='house'&&g.house?.name==='The Garden Villa'?16:32;
 const width=endless?64:1600/spacing,height=width,ox=endless?Math.floor(e.x/256)*256/spacing-24:0,oy=endless?Math.floor(e.y/256)*256/spacing-24:0;
 const geometry=(g.house?.doors||[]).map(d=>d.open?'1':'0').join('')+':'+(g.house?.walls||[]).map(w=>w.broken?'1':'0').join('')+':'+(g.house?.destructionRevision||0)+':'+(g.boundlessSceneryRevision||0);
 const signature=geometry+':'+Math.floor((g.time||0)/2);
 let cache=caches.get(g);if(!cache||cache.house!==g.house||cache.signature!==signature){cache={house:g.house,signature,grids:new Map()};caches.set(g,cache);}
 const radius=actorRadius(e),door=usesDoors(e),flying=flies(e),swimming=swims(e),jump=!!creatures[e.kind]?.behaviors.jump,offset=collisionOffset(g,e);
 const key=[radius,door,flying,swimming,jump,offset,ox,oy,width,spacing].join(':');
 let walkable=cache.grids.get(key);
 if(!walkable){
  const cells=new Uint8Array(width*height);
  const blocked=1,clear=2;
  // Nearby routes usually touch only a fraction of the grid. Share each
  // sampled collision result with other searches for the same footprint.
  walkable=id=>{
   if(!cells[id]){
    const x=id%width,y=Math.floor(id/width);
    cells[id]=g.blocked((x+ox+.5)*spacing,(y+oy+.5)*spacing,radius,flying,swimming,door,offset,jump?20:0)?blocked:clear;
   }
   return cells[id]===clear;
  };
  if(cache.grids.size>=16)cache.grids.delete(cache.grids.keys().next().value);
  cache.grids.set(key,walkable);
 }
 return {walkable,signature,geometry,width,height,ox,oy,spacing};
}
export function findPath(g,e,target){
 const {walkable,width,height,ox,oy,spacing}=gridFor(g,e);
 const cell=a=>Math.max(0,Math.min(height-1,Math.floor(a.y/spacing)-oy))*width+Math.max(0,Math.min(width-1,Math.floor(a.x/spacing)-ox));
 const point=id=>({x:(id%width+ox+.5)*spacing,y:(Math.floor(id/width)+oy+.5)*spacing});
 const start=cell(e),goal=cell(target),scooby=e.kind==='scooby_doo';
 const partial=e.faction==='ally'||e.allyOwner!=null||e.hunterPet||e.ownerKey||e.pet;
 if(start===goal&&!scooby)return [];
 const goalBlocked=!walkable(goal);
 if(goalBlocked&&!partial)return [];
 const gx=goal%width,gy=Math.floor(goal/width);
 const heuristic=id=>Math.abs(id%width-gx)+Math.abs(Math.floor(id/width)-gy);
 const cellCount=width*height,costs=new Float32Array(cellCount).fill(Infinity),parents=new Int32Array(cellCount).fill(-1),closed=new Uint8Array(cellCount),open=[];
 const radius=actorRadius(e),flying=!e.villagerId&&flies(e),swimming=!!e.villagerId||swims(e),door=!e.villagerId&&usesDoors(e),offset=e.villagerId?0:collisionOffset(g,e);
 const edgeOpen=(a,b,samples)=>{
  for(let i=1;i<samples;i++)if(g.blocked(a.x+(b.x-a.x)*i/samples,a.y+(b.y-a.y)*i/samples,radius,flying,swimming,door,offset))return false;
  return true;
 };
 if(scooby){
  // The dog can be on the far side of a rock from its own cell center.
  // Start from any nearby center it can walk to from its actual footing.
  const col=start%width,row=Math.floor(start/width);
  for(let y=Math.max(0,row-1);y<=Math.min(height-1,row+1);y++)for(let x=Math.max(0,col-1);x<=Math.min(width-1,col+1);x++){
   const id=y*width+x,p=point(id),gap=Math.hypot(p.x-e.x,p.y-e.y);
   if(walkable(id)&&edgeOpen(e,p,Math.ceil(gap/3))){costs[id]=gap/spacing;open.push(id);}
  }
 }else{costs[start]=0;open.push(start);}
 let found=-1,closest=start;
 for(let iter=0;open.length&&iter<cellCount;iter++){
  let best=0,score=costs[open[0]]+heuristic(open[0]);
  for(let i=1;i<open.length;i++){
   const next=costs[open[i]]+heuristic(open[i]);
   if(next<score){score=next;best=i;}
  }
  const id=open.splice(best,1)[0];if(closed[id])continue;closed[id]=1;
  const remaining=heuristic(id);
  if(remaining<heuristic(closest))closest=id;
  // A cell adjacent to a blocked goal is the closest a follower can get.
  if(remaining===(goalBlocked?1:0)){found=id;break;}
  const x=id%width,y=Math.floor(id/width);
  const from=scooby||e.villagerId||e.kind==='imp'?point(id):null;
  for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
   if(nx<0||ny<0||nx>=width||ny>=height)continue;
   const next=ny*width+nx,cost=costs[id]+1;
   if(closed[next]||!walkable(next)||cost>=costs[next]||from&&!edgeOpen(from,point(next),8))continue;
   costs[next]=cost;parents[next]=id;open.push(next);
  }
 }
 if(found<0&&partial&&closest!==start)found=closest;
 if(found<0)return [];
 const path=[];while(found>=0&&(scooby||found!==start)){path.push(point(found));found=parents[found];}return path.reverse();
}
export function navigateEnemy(g,e,target,dt){
 if(!target||!e.speed){e.moving=false;return false;}
 const scooby=e.kind==='scooby_doo';
 if(!creatures[e.kind]?.edited){const goal=enemyPursuitGoal(g,e,target);if(goal!==target&&!g.blocked(goal.x,goal.y,actorRadius(e),flies(e),swims(e),false,collisionOffset(g,e)))target=goal;}
 if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.hp=0;return false;}
 if(e.navigationTrapRecovery){
  if(e.state==='recover'&&e.timer>0){e.timer-=dt;return false;}
  e.navigationTrapRecovery=false;
 }
 const trap=!e.heroFollower&&nearbyEnemyTrap(g,e);
 if(trap){if(triggerEnemyTrap(g,e,trap))e.navigationTrapRecovery=true;return false;}
 // Grid centers can miss a narrow walkable strip or stop before the actual
 // follow point. Use the real actor footprint along a clear direct approach.
 const separation=Math.hypot(target.x-e.x,target.y-e.y);
 const radius=actorRadius(e),air=flies(e),water=swims(e),offset=collisionOffset(g,e);
 const blocked=(x,y)=>g.blocked(x,y,radius,air,water,false,offset,e.jumpHeight||0,false,e);
 const recovery=recoveryState(g,e,target,separation,dt,blocked);
 if(recovery?.path.length){
  while(recovery.path.length&&Math.hypot(e.x-recovery.path[0].x,e.y-recovery.path[0].y)<.75)recovery.path.shift();
  const next=recovery.path[0];
  if(next){
   const d=Math.hypot(next.x-e.x,next.y-e.y),step=Math.min(d,e.speed*dt),dx=(next.x-e.x)/d,dy=(next.y-e.y)/d;
   // The real mover still owns every body, sanctuary, terrain and wall check.
   e.faceX=dx;e.faceY=dy;e.state='hunt';const moved=g.moveActor(e,dx*step,dy*step,air);
   recoveryResult(recovery,moved,step,dt);
   if(recovery.stuck>.35){recovery.path.length=0;recovery.tryAt=(g.time||0)+.35;routes.delete(e);directApproaches.delete(e);}
   return moved>0;
  }
 }

 // This hint only selects steering. Actual movement still checks the live
 // terrain and bodies. Never reuse it for firing or line-of-sight checks.
 const crowd=!scooby&&!e.heroFollower&&g.enemies?.length>=24&&Number.isFinite(g.time);
 const hint=crowd&&directApproaches.get(e);
 const period=pathPeriod(g,separation);
 // Crowding can stop a perfectly clear approach. Keep its steering hint
 // through body contact, and remember failed rays until the next replan.
 // Never skip moveActor, which checks every actual step against live geometry.
 const reuse=hint&&hint.world===g&&hint.house===g.house&&hint.scene===g.scenery&&
   hint.revision===g.house?.destructionRevision&&hint.air===air&&hint.water===water&&
   hint.radius===radius&&hint.offset===offset&&hint.height===(e.jumpHeight||0)&&
   g.time>=hint.at&&g.time-hint.at<period&&
   (target.x-hint.tx)**2+(target.y-hint.ty)**2<32**2&&(e.x-hint.x)**2+(e.y-hint.y)**2<48**2;
 // segmentOpen includes the endpoint. Test it first for blocked goals,
 // then only the intermediate points along an unobstructed segment.
 const direct=separation>0&&(reuse?hint.open:!blocked(target.x,target.y)&&segmentOpen(e,target,blocked,scooby?3:6,true));
 if(crowd&&!reuse&&separation>0)directApproaches.set(e,{world:g,house:g.house,scene:g.scenery,
   revision:g.house?.destructionRevision,air,water,radius,offset,height:e.jumpHeight||0,
   at:g.time,x:e.x,y:e.y,tx:target.x,ty:target.y,open:direct});
 if(direct){
   e.faceX=(target.x-e.x)/separation;e.faceY=(target.y-e.y)/separation;e.state='hunt';
   const step=Math.min(separation,e.speed*dt),steer=crowdSteering(g,e,e.faceX*step,e.faceY*step,actorRadius(e));
   const moved=g.moveActor(e,steer.x,steer.y,flies(e));
   if(reuse&&moved<step*.5&&blocked(e.x+steer.x,e.y+steer.y))directApproaches.delete(e);
   if(!(scooby||e.heroFollower)||moved>0||step===0)return recoveryResult(recovery,moved,step,dt)>0;
 }
 const {signature,geometry,spacing}=gridFor(g,e),goal=Math.floor(target.x/spacing)+':'+Math.floor(target.y/spacing);
 const now=g.time||0;
 let route=routes.get(e);
 const retarget=route&&route.goal!==goal&&(!crowd||now-route.at>=period||!route.path.length);
 if(!route||route.geometry!==geometry||retarget||route.signature!==signature||now>route.expires){
   if(route)route.waitSince??=now;
   if(!route||route.geometry!==geometry||!route.path.length||now-route.waitSince>=.15||allowRoutineRefresh(g)){
     route={geometry,goal,signature,at:now,expires:now+.9,path:findPath(g,e,target)};
     routes.set(e,route);
   }
 }
 // A Villa grid center may be exactly one radius from a wall. Finish
 // the approach before turning or the next move clips the corner.
 const waypointTolerance=scooby ? .5 : spacing===16 ? .001 : 8;
 while(route.path.length&&Math.hypot(e.x-route.path[0].x,e.y-route.path[0].y)<waypointTolerance)route.path.shift();
 let next=route.path[0];
 if(!next&&g.house&&!usesDoors(e)&&Math.hypot(target.x-e.x,target.y-e.y)>70){
   const floors=g.house.floors||[{x:480,y:480,w:640,h:640}],left=Math.min(...floors.map(f=>f.x))-64,right=Math.max(...floors.map(f=>f.x+f.w))+64,top=Math.min(...floors.map(f=>f.y))-64,bottom=Math.max(...floors.map(f=>f.y+f.h))+64;
   const points=[{x:left,y:bottom},{x:right,y:bottom},{x:right,y:top},{x:left,y:top}];
   const patrol=e.housePatrol;if(!patrol||patrol.signature!==signature||(g.time||0)>patrol.expires){
     let path=[];let index=e.patrolIndex??points.reduce((best,p,i)=>Math.hypot(e.x-p.x,e.y-p.y)<Math.hypot(e.x-points[best].x,e.y-points[best].y)?i:best,0);
     for(let i=0;i<points.length;i++){const point=points[index%points.length];if(Math.hypot(e.x-point.x,e.y-point.y)>38){path=findPath(g,e,point);if(path.length)break;}index++;}
     e.patrolIndex=index%points.length;e.housePatrol={signature,expires:(g.time||0)+3,path};
   }
   while(e.housePatrol.path.length&&Math.hypot(e.x-e.housePatrol.path[0].x,e.y-e.housePatrol.path[0].y)<8)e.housePatrol.path.shift();
   next=e.housePatrol.path[0];if(!next)e.patrolIndex=(e.patrolIndex+1)%points.length;
 }
 if(!next){e.moving=false;recoveryResult(recovery,0,e.speed*dt,dt);return false;}
 if(creatures[e.kind]?.behaviors.jump&&!e.jumpHeight){
   const d=Math.hypot(next.x-e.x,next.y-e.y)||1,px=e.x+(next.x-e.x)/d*28,py=e.y+(next.y-e.y)/d*28+collisionOffset(g,e);
   if((g.house?.furniture||[]).some(f=>furnitureHeight(f)>(e.groundHeight||0)&&Math.hypot(px-Math.max(f.x,Math.min(px,f.x+f.w)),py-Math.max(f.y,Math.min(py,f.y+f.h)))<actorRadius(e)))startJump(e);
 }
 if(creatures[e.kind]?.behaviors.jump&&!e.jumpHeight){
   for(const pane of g.house?.walls||[]){
     if(pane.kind!=='window'||!pane.broken)continue;
     const horizontal=pane.w>pane.h,axis=horizontal?'y':'x',center=pane[axis]+pane[horizontal?'h':'w']/2;
     const close=Math.hypot(e.x-Math.max(pane.x,Math.min(e.x,pane.x+pane.w)),e.y+collisionOffset(g,e)-Math.max(pane.y,Math.min(e.y+collisionOffset(g,e),pane.y+pane.h)))<42;
     const onOpening=next[axis]>=pane[axis]-actorRadius(e)&&next[axis]<=pane[axis]+pane[horizontal?'h':'w']+actorRadius(e);
     if(close&&(onOpening||(next[axis]-center)*(e[axis]-center)<=0)){startJump(e);break;}
   }
 }
 if(usesDoors(e))for(const d of g.house?.doors||[])if(!d.open&&Math.hypot(e.x-d.x-d.w/2,e.y+collisionOffset(g,e)-d.y-d.h/2)<56&&Math.hypot(next.x-d.x-d.w/2,next.y+collisionOffset(g,e)-d.y-d.h/2)<68)d.open=true;
 const d=Math.hypot(next.x-e.x,next.y-e.y)||1;e.faceX=(next.x-e.x)/d;e.faceY=(next.y-e.y)/d;e.state='hunt';const step=Math.min(d,e.speed*dt),steer=crowdSteering(g,e,e.faceX*step,e.faceY*step,actorRadius(e)),moved=g.moveActor(e,steer.x,steer.y,flies(e));
 // A thin root can fall between two otherwise free grid centers. Give allies
 // a bounded side-step around that edge instead of retrying it forever.
 if(moved<step*.15&&scooby){route.path.length=0;route.expires=(g.time||0)+.3;}
 else if(moved<step*.15&&(e.faction==='ally'||e.allyOwner!=null||e.hunterPet||e.ownerKey||e.pet)){
  const side=e.navigationSide||((e.id||0)%2?1:-1);let remaining=Math.max(0,step-moved);
  for(const sign of [side,-side]){const travel=g.moveActor(e,-e.faceY*remaining*sign,e.faceX*remaining*sign,flies(e));if(travel>remaining*.25){e.navigationSide=sign;return true;}remaining=Math.max(0,remaining-travel);}
 }
 return recoveryResult(recovery,moved,step,dt)>0;
}

