import {HOGWARTS_ORIGIN,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';

const DURATION=60;
const FLEE_DURATION=3.2;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const roomOf=game=>game.trainTest?.design.activeRoom||null;
const candidates=game=>[...(game.villagers||[]),...(game.questNpcs||[]),
 ...(game.trainTest?.imperioResidents||[]).filter(actor=>actor.story===roomOf(game))];
const hogwartsActor=actor=>actor.residentId&&String(actor.id).startsWith('hogwarts:');
const projected=npc=>hogwartsActor(npc)?{...npc,...hogwartsWorldPoint(npc)}:npc;
const eligible=npc=>npc.hp>0&&!npc.room&&!npc.incoming&&!npc.ownerKey&&!npc.fled&&!npc.fleeing&&
 !npc.rescueExplorer&&!npc.boneCarver&&!npc.santa&&!npc.imperio;
export const imperioActorBusy=actor=>Boolean(actor.imperio);

function facing(player){
 const x=player.faceX||0,y=player.faceY??1;
 const length=Math.hypot(x,y)||1;
 return {x:x/length,y:y/length};
}

export function launchImperio(game,player,slot,origin,range,clearShot){
 if(player.equipment?.[slot]!=='dark_lord_wand'||!(player.bowAiming||player.imperioAimOnRelease)||
  player.hp<=0||player.room||player.trainRide||player.pirateRide||player.redwoodTier>0)return false;
 const actors=candidates(game);
 if(actors.some(npc=>npc.imperio?.owner===player.id&&npc.imperio.phase==='bound')||
  game.spells?.some(bolt=>bolt.imperioTarget!==undefined&&bolt.owner===player.id&&bolt.life>0))return false;
 const vector=facing(player);
 const target=actors.filter(eligible).map(npc=>{
  npc=projected(npc);
  const dx=npc.x-origin.x,dy=npc.y-origin.y,depth=dx*vector.x+dy*vector.y;
  return {npc,depth,lateral:Math.abs(dx*vector.y-dy*vector.x)};
 }).filter(({npc,depth,lateral})=>depth>5&&depth<=range&&lateral<19&&clearShot(game,origin,npc))
  .sort((a,b)=>a.depth-b.depth||a.lateral-b.lateral)[0]?.npc;
 if(!target)return false;
 const length=distance(origin,target)||1;
 (game.spells??=[]).push({
  imperioTarget:target.id,imperioRoom:roomOf(game),owner:player.id,slot,
  x:origin.x,y:origin.y,vx:(target.x-origin.x)*317/length,vy:(target.y-origin.y)*317/length,
  age:0,life:2,remaining:Math.min(range+32,length+48),damage:0,
  size:6,color:'#a7ef79',glow:'#e1f5a3',visualSeed:Math.round(game.time*1000),
 });
 player.imperioTextUntil=(game.time||0)+1.6;
 return true;
}

function bind(game,npc,owner){
 const world=projected(npc);
 npc.imperio={owner:owner.id,room:roomOf(game),phase:'bound',until:(game.time||0)+DURATION,
  home:{x:world.x,y:world.y},oldFaction:npc.faction,oldSitting:!!npc.sitting,attackAt:0};
 npc.faction='ally';npc.sitting=false;npc.moving=false;delete npc.animationAction;delete npc.poseTime;
 for(const p of game.players||[])if(p.ui&&(p.ui.villagerActorId===npc.id||p.ui.npcId===npc.npcId&&npc.npcId||
  npc.residentId&&p.ui.hogwartsResident===npc.residentId))p.ui=null;
}

export function tickImperioBolt(game,bolt,dt,clearShot){
 const owner=game.players.find(p=>p.id===bolt.owner&&p.hp>0&&!p.room);
 const npc=candidates(game).find(n=>n.id===bolt.imperioTarget&&eligible(n));
 if(!owner||!npc||bolt.imperioRoom!==roomOf(game)){bolt.life=0;return false;}
 const position=projected(npc);
 bolt.age+=dt;bolt.life-=dt;
 const travel=Math.min(bolt.remaining,Math.hypot(bolt.vx,bolt.vy)*dt);
 const steps=Math.max(1,Math.ceil(travel/4)),step=travel/steps;
 for(let i=0;i<steps&&bolt.life>0;i++){
  const length=Math.hypot(bolt.vx,bolt.vy)||1;
  bolt.x+=bolt.vx/length*step;bolt.y+=bolt.vy/length*step;bolt.remaining-=step;
  if(game.projectileBlocked(bolt.x,bolt.y,3,true,bolt)){bolt.life=0;return true;}
  if(distance(bolt,position)<=16&&clearShot(game,bolt,position)){
   bind(game,npc,owner);bolt.life=0;return true;
  }
 }
 if(bolt.remaining<=0)bolt.life=0;
 return false;
}

function move(game,npc,target,speed,dt,pathing=null){
 const length=distance(npc,target);
 if(length<1){npc.moving=false;return;}
 const dx=(target.x-npc.x)/length,dy=(target.y-npc.y)/length,step=Math.min(length,speed*dt);
 const before={x:npc.x,y:npc.y};
 game.moveActor(npc,dx*step,dy*step);
 npc.faceX=dx;npc.faceY=dy;
 if(distance(before,npc)<.1&&pathing){
  const state=npc.imperio,time=game.time||0;
  if(!state.path||time>=(state.pathAt||0)){
   state.path=(hogwartsActor(npc)?game.trainTest.imperioRoute(npc,target):pathing(game,npc,target))||[];
   state.pathAt=time+.65;
  }
  while(state.path.length&&distance(npc,state.path[0])<8)state.path.shift();
  const point=state.path[0],span=point&&distance(npc,point);
  if(span>1)game.moveActor(npc,(point.x-npc.x)/span*step,(point.y-npc.y)/span*step);
 }
 const actual=distance(before,npc);
 npc.moving=actual>.01;npc.walking=speed<130;npc.moveSpeed=dt>0?actual/dt:0;
 npc.step=(npc.step||0)+actual*.13;
}

function restore(npc){
 const state=npc.imperio;
 npc.faction=state.oldFaction;npc.sitting=state.oldSitting;npc.moving=false;
 delete npc.imperio;delete npc.imperioAttack;delete npc.animationAction;delete npc.poseTime;
}

function flee(game,npc,owner,dt){
 const source=owner||npc.imperio.home;
 const angle=Math.atan2(npc.y-source.y,npc.x-source.x);
 for(const offset of [0,.72,-.72,1.5,-1.5,2.35,-2.35]){
  const a=angle+offset,target={x:npc.x+Math.cos(a)*44,y:npc.y+Math.sin(a)*44};
  move(game,npc,target,155,dt);
  if(npc.moving)break;
 }
}

export function tickImperio(game,dt,clearShot,findPath,hit,hostile){
 if(!(dt>0))return;
 for(const npc of candidates(game)){
  if(!npc.imperio)continue;
  if(!hogwartsActor(npc)){tickFollower(game,npc,dt,clearShot,findPath,hit,hostile);continue;}
  npc.x+=HOGWARTS_ORIGIN.x;npc.y+=HOGWARTS_ORIGIN.y;
  try{tickFollower(game,npc,dt,clearShot,findPath,hit,hostile);}
  finally{npc.x-=HOGWARTS_ORIGIN.x;npc.y-=HOGWARTS_ORIGIN.y;}
 }
}

function tickFollower(game,npc,dt,clearShot,findPath,hit,hostile){
  const time=game.time||0,state=npc.imperio;
  if(npc.hp<=0||game.phase!=='play'||state.room!==roomOf(game)){
   Object.assign(npc,state.home);restore(npc);return;
  }
  const owner=game.players.find(p=>p.id===state.owner&&p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.redwoodTier);
  if(state.phase==='bound'&&(!owner||time>=state.until)){
   npc.faction=state.oldFaction;state.phase='flee';state.until=time+FLEE_DURATION;
   delete npc.imperioAttack;delete npc.animationAction;delete npc.poseTime;
  }
  if(state.phase==='flee'){
   if(time<state.until){flee(game,npc,owner,dt);return;}
   state.phase='return';state.until=time+10;
  }
  if(state.phase==='return'){
   if(distance(npc,state.home)<8){Object.assign(npc,state.home);restore(npc);}
   else if(time>=state.until){Object.assign(npc,state.home);restore(npc);}
   else move(game,npc,state.home,94,dt,findPath);
   return;
  }
  if(npc.imperioAttack>time){npc.moving=false;npc.poseTime=1-(npc.imperioAttack-time)/.43;return;}
  if(npc.imperioAttack){delete npc.imperioAttack;delete npc.animationAction;delete npc.poseTime;}
  const threat=(game.enemies||[]).filter(enemy=>hostile(enemy)&&distance(owner,enemy)<190&&distance(npc,enemy)<165)
   .sort((a,b)=>distance(npc,a)-distance(npc,b))[0];
  const goal=threat||owner,reach=threat?46:32,n=distance(npc,goal);
  if(n>reach)move(game,npc,goal,n>135?155:111,dt,findPath);
  else{
   npc.moving=false;
   if(threat&&state.attackAt<=time&&clearShot(game,npc,threat)){
    npc.faceX=(threat.x-npc.x)/(n||1);npc.faceY=(threat.y-npc.y)/(n||1);
    npc.animationAction=npc.villagerId?'jump_slash':'punch';npc.poseTime=0;npc.imperioAttack=time+.43;
    state.attackAt=time+.83;
    hit(threat,npc,owner);
   }
  }
}

function caption(context,actor,text,alpha){
 const x=Math.round(actor.x),y=Math.round(actor.y-57-(actor.trainGround||0)-(actor.jumpHeight||0));
 context.save();context.globalAlpha=alpha;context.font='700 8px system-ui';context.textAlign='center';
 context.lineWidth=3;context.strokeStyle='#253023';context.fillStyle='#e0efa7';
 context.strokeText(text,x,y);context.fillText(text,x,y);context.restore();
}

export function drawImperioWords(context,game){
 const time=game.time||0;
 for(const p of game.players){
  const until=p.imperioTextUntil||0;
  if(!p.room&&until>time)caption(context,p,'Imperio!',Math.min(1,(until-time)*3));
 }
 for(const npc of candidates(game)){
  if(npc.imperio?.phase==='flee'&&npc.imperio.until>time){
   caption(context,projected(npc),'Ah, dark wizards!',Math.min(1,(npc.imperio.until-time)*3));
  }
 }
}
