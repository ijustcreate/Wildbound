import {MOVING_GALLERY} from './hogwarts-moving-stairs.mjs';
import {HOGWARTS_TUNNEL_ROOM} from './hogwarts-layout.mjs';
import {actorRadius,flies} from './navigation.mjs';
import {enemyCanSeeTarget} from './enemy-sight.mjs';
import {stationaryCreature} from './stationary-creatures.mjs';
import {meleeBodyRadius} from './melee-geometry.mjs';
import {activeGardenBench} from './diagon-garden-benches.mjs';
import {activeHouseSeat} from './house-chair-seating.mjs';
import {hasSolidBody} from './enemy-systems.mjs';
import {expeditionRoom,expeditionReality,currentExpeditionRoom} from './expedition-player-layers.mjs';
import {locationFloorBlocked} from './location-designs.mjs';
import {crowdGrid,duringCrowd} from './crowd-grid.mjs';
export const spacingRadius=a=>a.kind==='zombie'&&!a.tickTockCrocodile&&!Number.isFinite(a.hitRadius)?10.5:Math.max(actorRadius(a),meleeBodyRadius(a)*.75);

// These narrow traversal rooms move or place the party together. A stationary
// companion must leave a walking lane between the dock and the next landing.
function sharedPassage(game){
 const room=game.trainTest?.design.activeRoom;
 return room===MOVING_GALLERY||room===HOGWARTS_TUNNEL_ROOM;
}
function differentHeight(a,b){
  // Intact ice separates the swim layer from surface feet.
  if(a.underWildIce&&(!b.swimming||(b.diveDepth||0)<=.12)||b.underWildIce&&(!a.swimming||(a.diveDepth||0)<=.12))return true;
  const height=p=>(p.groundHeight||0)+(p.room?p.roomJumpHeight||0:p.jumpHeight||0)+(p.impFlightHeight||p.succubusFlightHeight||0);
  return Math.abs(height(a)-height(b))>26;
}
function sameScene(game,a,b,playerA,playerB){
  if(!game.trainTest?.expeditionRoomActors)return true;
  const room=p=>p?expeditionRoom(game,p):currentExpeditionRoom(game);
  return room(playerA&&a)===room(playerB&&b)&&
    expeditionReality(game,playerA?a:null)===expeditionReality(game,playerB?b:null);
}
export function contactCandidates(game,actor,dx,dy){
  if(!hasSolidBody(actor)||actor.hp<=0||actor.room||actor.controlledFollowerId||actor.controlledBy)return [];
  const nearby=[],players=game.players||[],own=spacingRadius(actor),mx=Math.abs(dx),my=Math.abs(dy);
  const player=players.includes(actor);
  const grid=crowdGrid(game);
  const crowdMember=!player&&game.enemies?.length>=24&&(grid?grid.order.has(actor):game.enemies.includes(actor));
  const collect=(units,isPlayer)=>{
    for(const other of units||[]){
      if(other===actor||other.hp<=0||other.room||other.controlledBy||other.controlledFollowerId)continue;
      // Match the gap used by the separation pass so movement does not
      // create overlaps that need two more world collision checks.
      const radius=own+spacingRadius(other)+(actor.houseSiege&&other.houseSiege||crowdMember&&!isPlayer&&units!==game.ghosts?5:0);
      if(Math.abs(actor.x-other.x)>radius+mx||Math.abs(actor.y-other.y)>radius+my||!hasSolidBody(other)||differentHeight(actor,other))continue;
      if(player&&isPlayer&&sharedPassage(game))continue;
      if(player&&!isPlayer&&actor.swordDash||!player&&isPlayer&&other.swordDash)continue;
      if(!sameScene(game,actor,other,player,isPlayer))continue;
      if((actor.runeboundCat&&isPlayer)||(other.runeboundCat&&player))continue;
      if(isPlayer&&!player&&!enemyCanSeeTarget(actor,other))continue;
      if(!isPlayer&&player&&!enemyCanSeeTarget(other,actor))continue;
      nearby.push({other,radius});
    }
  };
  collect(players,true);collect(grid?grid.near(actor,own+grid.max+5+Math.max(mx,my)):game.enemies,false);collect(game.ghosts,false);
  return nearby;
}
export function bodyStepClear(nearby,actor,x,y){
  for(const {other,radius} of nearby){
    const next=(x-other.x)**2+(y-other.y)**2;
    if(next<radius*radius&&next<(actor.x-other.x)**2+(actor.y-other.y)**2)return false;
  }
  return true;
}
// Small interior maps use room-local coordinates and their own terrain checks.
export function roomContacts(game,actor,room,enemies=[]){
  if(!hasSolidBody(actor))return [];
  const nearby=[];
  for(const p of game.players||[]){
    if(p===actor||p.room!==room||p.hp<=0||!hasSolidBody(p)||differentHeight(actor,p))continue;
    nearby.push({other:{x:p.roomX,y:p.roomY},radius:14});
  }
  for(const e of enemies){
    if(e!==actor&&e.hp>0&&hasSolidBody(e))nearby.push({other:e,radius:14});
  }
  return nearby;
}
export function relieveRoomOverlap(game,actor,bodies,blocked,dt){
  const point={x:actor.roomX,y:actor.roomY};
  for(const {other,radius} of bodies){
    const dx=point.x-other.x,dy=point.y-other.y,d=Math.hypot(dx,dy);
    if(d>=radius)continue;
    const push=Math.min(radius-d,110*dt);
    const ux=d?dx/d:(game.players.indexOf(actor)%2?1:-1),uy=d?dy/d:0;
    const x=point.x+push*ux,y=point.y+push*uy;
    if(!blocked(x,point.y)&&bodyStepClear(bodies,point,x,point.y))point.x=x;
    if(!blocked(point.x,y)&&bodyStepClear(bodies,point,point.x,y))point.y=y;
  }
  actor.roomX=point.x;actor.roomY=point.y;
}
// Separate living bodies after their independent AI steps. Movement still goes
// through moveActor, so terrain and world bounds remain authoritative.
export function separateActorBodies(game,dt){
  const players=(game.players||[]).filter(a=>a.hp>0&&hasSolidBody(a)&&!a.room&&!a.controlledFollowerId&&!activeHouseSeat(game,a)),enemies=[...(game.enemies||[]),...(game.ghosts||[])].filter(a=>a.hp>0&&!a.room&&!a.graveEmergence&&!a.controlledBy&&hasSolidBody(a));
  const actors=[...players,...enemies];
  const seated=game.trainTest?.design.activeRoom==='diagon'?new Set(players.filter(p=>activeGardenBench(game,p))):null;
  // Keep even temporarily non-solid enemies indexed for contactCandidates.
  const indices=new Map(actors.map((a,i)=>[a,i]));
  // Players and solid summons used to be scanned globally for every source,
  // and fewer than 24 enemies meant all-pairs even in a crowded summon fight.
  // They now share the same synchronous grid; ordinary AI still sees only
  // enemies through its original near() API.
  const extras=[...players,...(game.ghosts||[]).filter(a=>indices.has(a))];
  duringCrowd(game,game.enemies||[],spacingRadius,grid=>{
  let pairs=0;
  // Reuse two pass-local arrays. Reentrant moveActor contact queries allocate
  // their own results; these never escape the ordered separation loop.
  const nearby=[],list=[];
  const candidates=(source,range,after)=>{
    list.length=0;
    for(const b of grid.nearInto(source,range,nearby,false,true)){
      const j=indices.get(b);
      if(j>after&&Math.abs(b.x-source.x)<=range&&Math.abs(b.y-source.y)<=range)list.push(j);
    }
    if(list.length>1)list.sort((a,b)=>a-b);
  };
  for(let pass=0;pass<2;pass++)for(let i=0;i<actors.length;i++){
   const source=actors[i],range=grid&&spacingRadius(source)+grid.allMax+5;
   if(grid)candidates(source,range,i);let k=0;
   for(let j=grid?list[k++]:i+1;j<actors.length;j=grid?list[k++]:j+1){
    pairs++;
    const a=actors[i],b=actors[j];
    // Siege movement already enforces the extra five pixels. Reject
    // distant pairs before visibility, status and room lookups.
    if(a.houseSiege&&b.houseSiege){
      const r=spacingRadius(a)+spacingRadius(b)+5;
      if((a.x-b.x)**2+(a.y-b.y)**2>=r*r)continue;
    }
    if(j<players.length&&sharedPassage(game))continue;
    if(i<players.length&&j>=players.length&&a.swordDash)continue;
    if(!sameScene(game,a,b,i<players.length,j<players.length))continue;
    if((a.runeboundCat&&players.includes(b))||(b.runeboundCat&&players.includes(a)))continue;
    if(players.includes(a)&&enemies.includes(b)&&!enemyCanSeeTarget(b,a))continue;
    if(players.includes(b)&&enemies.includes(a)&&!enemyCanSeeTarget(a,b))continue;
    if(differentHeight(a,b))continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),minimum=spacingRadius(a)+spacingRadius(b)+5;
    if(d>=minimum)continue;
    const angle=d>1e-5?Math.atan2(dy,dx):(((i+1)*37+(j+1)*19)%360)*Math.PI/180;
    const push=Math.min((minimum-d)*.52,Math.max(1,dt*110)),ux=Math.cos(angle),uy=Math.sin(angle);
    const fixedA=a.vehicleId||seated?.has(a)||stationaryCreature(a),fixedB=b.vehicleId||seated?.has(b)||stationaryCreature(b);
    if(fixedA&&fixedB)continue;
    const x0=a.x,y0=a.y;
    if(fixedB)game.moveActor(a,-ux*push*2,-uy*push*2,flies(a));
    else if(fixedA)game.moveActor(b,ux*push*2,uy*push*2,flies(b));
    else if(players.includes(a)&&enemies.includes(b))game.moveActor(b,ux*push*2,uy*push*2,flies(b));
    else if(players.includes(b)&&enemies.includes(a))game.moveActor(a,-ux*push*2,-uy*push*2,flies(a));
    else {game.moveActor(a,-ux*push,-uy*push,flies(a));game.moveActor(b,ux*push,uy*push,flies(b));}
    if(grid){
      if(grid.contains(b))grid.move(b);
      if(a.x!==x0||a.y!==y0){
       if(grid.contains(a))grid.move(a);
       candidates(source,range,j);k=0;
      }
    }
   }
  }
  if(game.crowdStats)game.crowdStats.pairs=pairs;
  },extras);
}
export function separateRoomEnemyBodies(game,room,dt){
 const enemies=[...(game.enemies||[]),...(game.ghosts||[])].filter(a=>a.hp>0&&hasSolidBody(a)&&a.room===room),players=(game.players||[]).filter(a=>a.hp>0&&a.room===room),actors=[...players,...enemies];
 for(let pass=0;pass<3;pass++)for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
  const a=actors[i],b=actors[j];if(!hasSolidBody(a)||!hasSolidBody(b)||differentHeight(a,b))continue;
  const dx=b.roomX-a.roomX,dy=b.roomY-a.roomY,d=Math.hypot(dx,dy),minimum=spacingRadius(a)+spacingRadius(b)+5;if(d>=minimum)continue;
  const angle=d>1e-5?Math.atan2(dy,dx):(((i+1)*37+(j+1)*19)%360)*Math.PI/180,push=Math.min((minimum-d)*.52,Math.max(1,dt*130));
  for(const [actor,sign]of [[a,-1],[b,1]]){const other=actor===a?b:a;
    if(stationaryCreature(actor)||(players.includes(actor)&&!players.includes(other)&&!stationaryCreature(other)))continue;
    const factor=stationaryCreature(other)||(!players.includes(actor)&&players.includes(other))?2:1;
    const x=Math.max(28,Math.min(292,actor.roomX+Math.cos(angle)*push*sign*factor));
    const y=Math.max(48,Math.min(214,actor.roomY+Math.sin(angle)*push*sign*factor));
    if(!locationFloorBlocked(room,x,actor.roomY))actor.roomX=x;
    if(!locationFloorBlocked(room,actor.roomX,y))actor.roomY=y;}
 }
}
