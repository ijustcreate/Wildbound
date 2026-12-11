import {currentExpeditionRoom,expeditionReality,expeditionRoom,expeditionSceneKey,withExpeditionLayer} from './expedition-player-layers.mjs';
import {tickSmokeMonster} from './smoke-monster.mjs';
import {MOONVEIL_CIRCLE} from './wild-runic-sanctuary-site.mjs';

const followRange=950;
const portalRange=100;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const scene=point=>expeditionSceneKey(point.room,point.twilight);
const living=player=>player.hp>0&&!player.room&&!player.disconnected&&!player.spectator;
const snapshot=(game,player)=>({x:player.x,y:player.y,room:expeditionRoom(game,player),twilight:expeditionReality(game,player)});
const isCore=enemy=>enemy.smokeMonsterSource==='sanctuary'&&enemy.smokeMonsterRole==='core'&&enemy.hp>0;

export function tickCinderWraithPursuit(game,elapsed,stepped) {
 const train=game.trainTest,state=train?.moonveilSanctuary;
 if(!state?.summoned||!train.design.wildLands||train.preparing||!['play','won'].includes(game.phase))return;
 const active={room:currentExpeditionRoom(game),twilight:expeditionReality(game)};
 const layers=train.expeditionRoomActors||{},activeKey=scene(active);
 const source=[activeKey,...Object.keys(layers)].find(key=>(key===activeKey?game:layers[key]).enemies?.some(isCore));
 if(!source)return;
 const from=source===activeKey?active:{room:source.replace(/^twilight:/,'').replace(/^surface$/,'')||null,twilight:source.startsWith('twilight:')};
 const enemies=(source===activeKey?game:layers[source]).enemies,core=enemies.find(isCore);
 const returnTrail=core.smokeReturnTrail??=[],pending=core.smokeTravelQueue??=[];
 const candidates=game.players.filter(living);
 let player=candidates.find(p=>p.id===core.ritualGuide);
 if(!player&&!pending.length)player=candidates.filter(p=>scene(snapshot(game,p))===source&&distance(core,p)<followRange)
  .sort((a,b)=>distance(core,a)-distance(core,b))[0];
 const next=player?snapshot(game,player):null,prior=core.smokeGuidePoint;
 if(next&&prior&&(scene(prior)!==scene(next)||distance(prior,next)>440)){
  const last=pending.at(-1)?.to||core;
  if(distance(last,prior)<followRange)pending.push({from:prior,to:next,at:game.time});
 }
 if(next){core.smokeGuidePoint=next;core.ritualGuide=player.id;}
 else delete core.smokeGuidePoint;
 const crossing=pending[0];
 if(crossing&&game.time-crossing.at>20){pending.length=0;core.smokeReturning=true;}
 else if(crossing)core.smokeReturning=false;
 else if(next&&scene(next)===source&&distance(core,next)<=followRange)core.smokeReturning=false;
 else core.smokeReturning=true;

 const returning=core.smokeReturning,step=returning?returnTrail.at(-1):pending[0];
 const departure=step&&(returning?step.to:step.from);
 const arrival=step&&(returning?step.from:step.to);
 const home={x:MOONVEIL_CIRCLE.x,y:MOONVEIL_CIRCLE.y,room:null,twilight:false};
 let goal=departure&&scene(departure)===source?departure:returning?(scene(home)===source?home:null):next;
 if(goal&&scene(goal)!==source)goal=null;
 core.smokePursuitGoal=goal;
 if(departure&&goal===departure&&distance(core,departure)<=portalRange){
  const destination=scene(arrival);
  const members=enemies.filter(actor=>actor===core||actor.smokeMonsterCoreId===core.id);
  if(destination!==source){
   const origin=source===activeKey?game:layers[source];
   const target=destination===activeKey?game:(layers[destination]??={});
   origin.enemies=origin.enemies.filter(actor=>!members.includes(actor));
   (target.enemies??=[]).push(...members);
  }
  for(const actor of members)Object.assign(actor,{x:arrival.x,y:arrival.y,moving:false});
  if(returning)returnTrail.pop();
  else{pending.shift();returnTrail.push(step);}
  core.smokePursuitGoal=null;
  return;
 }
 if(!stepped.has(source))withExpeditionLayer(game,from.room,()=>tickSmokeMonster(game,core,elapsed),from.twilight);
}
