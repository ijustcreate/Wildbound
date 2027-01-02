import {adultDragonReach} from './dragon-adult-variants.mjs';
import {DRAGON_ATTACKS,dragonBreathMove} from './dragon-attack-profiles.mjs';
import {dragonAirborne,dragonFlightState,tickDragonFlight,tickDragonPilotFlight,dragonCanLand} from './dragon-flight.mjs';
import {clearShot,navigateEnemy,actorRadius,collisionOffset} from './navigation.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {applyTimedStatus} from './timed-status.mjs';
import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {firePatch} from './hazards.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=x=>Math.max(0,Math.min(1,x));
const variantColor={red:'#ed7b39',blue:'#8edeea',bone:'#ac69e3'};
const liveTarget=(g,e,q)=>q&&q!==e&&q.hp>0&&!q.room&&(e.room||null)===(q.room||null)&&!trainOutsideCombatBlocked(g,e,q);
function face(e,angle){e.faceX=Math.cos(angle);e.faceY=Math.sin(angle);}
function aimAngle(e,target,owner){return target?Math.atan2(target.y-e.y,target.x-e.x):Math.atan2(owner?.faceY??e.faceY??1,owner?.faceX??e.faceX??0);}
export function dragonSelectControlledAttack(e,charge=0){if(dragonAirborne(e)&&charge>=.42)return 'aerialBreath';if(charge>=1)return 'sweep';if(charge>=.65)return 'beam';if(charge>=.34)return 'tail';return ((e.dragonControlCombo=(e.dragonControlCombo||0)+1)%2)?'swipe':'bite';}
export function startDragonAttack(g,e,target,move='swipe',owner=null,stats={}){
 if(e?.kind!=='dragon'||e.hp<=0||e.stun>0||e.frozen>0||e.rooted>0||e.sleeping>0||e.state==='snared'||e.dragonAttack)return false;
 if(target&&!liveTarget(g,e,target))return false;
 if(!DRAGON_ATTACKS[move])return false;
 if(move==='aerialBreath'&&!dragonAirborne(e))move='beam';
 if(dragonAirborne(e)&&!dragonBreathMove(move))move='aerialBreath';
 const p=DRAGON_ATTACKS[move],scale=adultDragonReach(e),angle=aimAngle(e,target,owner)+(move==='tail'&&target?Math.PI:0);
 face(e,angle);e.dragonAttack={move,phase:'windup',timer:p.windup,duration:p.windup,angle,targetId:target?.id??null,hitIds:[],range:dragonBreathMove(move)?Math.min(250*scale,(scale>1?e.flameRange||stats.flameRange||p.range*scale:stats.flameRange||e.flameRange||p.range)):p.range*scale,damage:Math.round((e.damage||24)*p.damage),burnDamage:stats.burnDamage||e.burnDamage||4,fxTimer:0,fireCount:0,ownerId:owner?.id??null};
 e.state='windup';e.moving=false;e.attack=0;delete e.fireAction;delete e.fireActionTimer;return true;
}
export function cancelDragonAttack(e){delete e.dragonAttack;e.attack=0;e.state='hunt';}
function hit(g,e,q,a,owner,type){
 if(a.hitIds.includes(q.id)||!liveTarget(g,e,q))return false;
 const hp=q.hp;if((g.players||[]).includes(q))g.hurt(q,a.damage,e);else {q.killedBy=owner?.id??e.allyOwner;damageEnemy(q,a.damage,type,{g,p:owner||e,heavy:true,melee:!dragonBreathMove(a.move)});q.aggro=true;}
 if(q.hp>=hp)return false;a.hitIds.push(q.id);
 if(dragonBreathMove(a.move)){const variant=e.dragonVariant||'red';if(variant==='blue')applyTimedStatus(q,'frozen',1.25);else{applyTimedStatus(q,'burning',2);q.burnDamage=a.burnDamage;q.burnTick=.5;q.burnEnemyDamageScene=hostileDamageScene(g,e);}}
 return true;
}
function beamReach(g,e,angle,range){let reach=range;const dx=Math.cos(angle),dy=Math.sin(angle);for(let s=8;s<=range;s+=8){if(g.projectileBlocked(e.x+dx*s,e.y+dy*s,3,false,e)){reach=Math.max(0,s-8);break;}}return reach;}
function breathSample(g,e,a,p,targets,owner,progress,dt){
 const angle=a.angle+(p.sweep||0)*(progress*2-1),dx=Math.cos(angle),dy=Math.sin(angle),reach=beamReach(g,e,angle,a.range),lift=e.jumpHeight||0;
 for(const q of targets){if(!liveTarget(g,e,q)||a.hitIds.includes(q.id))continue;const x=q.x-e.x,y=q.y-e.y,along=x*dx+y*dy,side=Math.abs(x*dy-y*dx);
  if(along<8||along>reach||side>p.width*adultDragonReach(e)+along*.024||!clearShot(g,e,q,3))continue;
  // The descending beam reaches near ground farther from the mouth; a high
  // player cannot be hit by a purely ground-level beam from below.
  const beamHeight=(lift+19)*(1-clamp(along/Math.max(1,reach))),qHeight=q.jumpHeight||0;if(qHeight>beamHeight+34||qHeight+42<beamHeight)continue;
  hit(g,e,q,a,owner,e.dragonVariant==='blue'?'ice':'fire');
 }
 a.fxTimer-=dt;if(a.fxTimer<=0){a.fxTimer=.085;const variant=e.dragonVariant||'red';g.effects?.push({x:e.x,y:e.y,life:.16,duration:.16,color:variantColor[variant]||variantColor.red,dragonBreath:{x:dx,y:dy,reach,variant,shape:'beam',width:p.width*adultDragonReach(e),lift,progress}});
  // Keep the original burn/frost variants and bounded ground hazard budget.
  // Controlled followers never leave hostile patches under their own party.
  if(!owner&&e.controlledBy==null&&variant!=='blue'&&a.fireCount<6&&reach>=28){const s=Math.min(reach,28*(++a.fireCount)),x=e.x+dx*s,y=e.y+dy*s;if(!g.blocked(x,y,3)){const patch=firePatch(g,x,y,3,a.burnDamage,true,e);if(variant==='bone')patch.color=variantColor.bone;}}
 }
}
export function tickDragonAttack(g,e,targets,dt,owner=null,stats={}){
 const a=e.dragonAttack;if(!a)return false;const p=DRAGON_ATTACKS[a.move];if(!p||e.hp<=0||e.stun>0||e.frozen>0||e.rooted>0||e.sleeping>0||e.state==='snared'){cancelDragonAttack(e);return true;}
 face(e,a.angle);e.moving=false;a.timer=Math.max(0,a.timer-dt);
 if(a.phase==='windup'){e.state='windup';if(a.timer<=0){a.phase='active';a.timer=a.duration=p.active;e.attack=p.active;e.state='attack';g.onSound?.(dragonBreathMove(a.move)?'dragonBreath':'swing',e);}return true;}
 if(a.phase==='active'){
  e.state='attack';e.attack=a.timer;const progress=clamp(1-a.timer/p.active);
  if(dragonBreathMove(a.move))breathSample(g,e,a,p,targets,owner,progress,dt);
  else if(!a.struck&&a.timer<=p.active-p.contact){a.struck=true;const angle=a.angle+(a.move==='tail'?Math.PI:0),dx=Math.cos(angle),dy=Math.sin(angle);
   for(const q of targets){if(!liveTarget(g,e,q)||(q.jumpHeight||0)>25)continue;const x=q.x-e.x,y=q.y-e.y,d=Math.hypot(x,y)||1;if(d<=(a.range||p.range)&&(x*dx+y*dy)/d>=p.arc&&clearShot(g,e,q,3))hit(g,e,q,a,owner,'physical');}
   g.effects?.push({x:e.x+dx*32*adultDragonReach(e),y:e.y+dy*32*adultDragonReach(e),radius:(a.move==='tail'?36:23)*adultDragonReach(e),color:'#d88a49',life:.25});
  }
  if(a.timer<=0){a.phase='recover';a.timer=a.duration=p.recover;e.state='recover';e.attack=0;}return true;
 }
 if(a.phase==='recover'){e.state='recover';if(a.timer<=0){e.dragonCooldown=owner||e.controlledBy!=null?0:dragonBreathMove(a.move)?(stats.fireCooldown||3.2):.85;cancelDragonAttack(e);}return true;}
 cancelDragonAttack(e);return true;
}
export function dragonControlledTargets(g,e,owner,target=null){return target?[target]:(g.enemies||[]).filter(q=>q!==e&&q.hp>0&&!q.defeated&&!q.practiceTarget&&q.faction!=='ally'&&q.faction!=='neutral'&&q.id!==owner?.id);}
export function tickDragonControlled(g,e,target,dt,input={},owner=null){
 if(e.kind!=='dragon')return false;
 const a=e.dragonAttack;tickDragonPilotFlight(g,e,input,dt);
 e.dragonCooldown=Math.max(0,(e.dragonCooldown||0)-dt);if(a)tickDragonAttack(g,e,dragonControlledTargets(g,e,owner,target),dt,owner);return true;
}
function flyToward(g,e,p,dt,speed){const d=distance(e,p)||1,dx=(p.x-e.x)/d,dy=(p.y-e.y)/d;e.faceX=dx;e.faceY=dy;const step=Math.min(d,speed*dt);const moved=g.moveActor(e,dx*step,dy*step);if(moved<step*.25&&!dragonAirborne(e)){const old=e.speed;e.speed=speed;navigateEnemy(g,e,p,dt);e.speed=old;}return moved;}
export function tickDragonNPC(g,e,p,dt,stats={},beh={},targets=g.players||[]){
 if(e.kind!=='dragon')return false;
 const f=dragonFlightState(e),a=e.dragonAttack;const target=liveTarget(g,e,p)?p:null;const d=target?distance(e,target):Infinity,base=e.speed||44,scale=adultDragonReach(e),flameRange=scale>1?(e.flameRange||190*scale):(stats.flameRange||190);
 e.dragonCooldown=Math.max(0,(e.dragonCooldown??e.fireCooldown??0)-dt);e.fireAction=null;e.fireActionTimer=0;
 if(a){const aerial=a.move==='aerialBreath';tickDragonFlight(g,e,aerial&&a.phase==='windup',dt);tickDragonAttack(g,e,targets,dt,null,stats);return true;}
 if(e.stun>0||e.frozen>0||e.rooted>0||e.sleeping>0){tickDragonFlight(g,e,false,dt);e.moving=false;return true;}
 const canFly=target&&d<(stats.detection||600)&&d>165*scale&&!e.room&&!g.trainTest?.design?.activeRoom;
 if(!dragonAirborne(e)&&f.phase==='grounded'&&canFly&&(f.nextFlightAt||0)<=(g.time||0)){f.aiAirTime=0;f.aiFlying=true;f.nextFlightAt=(g.time||0)+6;}
 if(f.aiFlying)f.aiAirTime+=dt;
 if(f.aiAirTime>3||!target||d>stats.detection&&stats.detection)f.aiFlying=false;
 if((e.jumpHeight||0)>=32&&target&&d<Math.min(200*scale,flameRange)&&e.dragonCooldown<=0&&clearShot(g,e,target,3)&&beh.flameBreath!==false&&requestEnemyGroupTurn(g,e,target)){f.aiFlying=false;startDragonAttack(g,e,target,'aerialBreath',null,stats);tickDragonFlight(g,e,true,dt);return true;}
 tickDragonFlight(g,e,!!f.aiFlying,dt);
 if(!target){if(dragonAirborne(e)&&!dragonCanLand(g,e)){let land=f.landing;if(!land||!dragonCanLand(g,e,land.x,land.y)){land=null;for(let r=36;r<=216&&!land;r+=36)for(let i=0;i<12&&!land;i++){const angle=i*Math.PI/6,q={x:e.x+Math.cos(angle)*r,y:e.y+Math.sin(angle)*r};if(dragonCanLand(g,e,q.x,q.y))land=q;}f.landing=land;}if(land)flyToward(g,e,land,dt,base*1.5);}else e.moving=false;return true;}
 if((e.jumpHeight||0)>0||f.aiFlying){if(d>110*scale||!dragonCanLand(g,e))flyToward(g,e,target,dt,base*1.75);return true;}
 f.aiFlying=false;
 if(beh.melee!==false&&d<80*scale&&e.dragonCooldown<=0&&clearShot(g,e,target,3)&&requestEnemyGroupTurn(g,e,target)){
  const dx=(target.x-e.x)/(d||1),dy=(target.y-e.y)/(d||1),rear=dx*(e.faceX||0)+dy*(e.faceY??1)<-.25;
  const move=rear&&beh.tailSwipe!==false?'tail':((e.dragonCombo=(e.dragonCombo||0)+1)%2?'swipe':'bite');startDragonAttack(g,e,target,move,null,stats);return true;
 }
 if(beh.flameBreath!==false&&d<=flameRange&&d>85*scale&&e.dragonCooldown<=0&&clearShot(g,e,target,3)&&requestEnemyGroupTurn(g,e,target)){startDragonAttack(g,e,target,((e.dragonBreaths=(e.dragonBreaths||0)+1)%2)?'beam':'sweep',null,stats);return true;}
 if(d>65*scale){const run=d>125*scale;e.walking=!run;e.movementGait=run?'run':'walk';e.locomotionSpeed=base*(run?1.22:.74);flyToward(g,e,target,dt,e.locomotionSpeed);}else e.moving=false;
 return true;
}
