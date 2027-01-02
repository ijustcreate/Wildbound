import {activeStatusActors,applyTimedStatus,clearBurn} from './timed-status.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {actorCanTouchWater,actorWaterContact} from './actor-water-contact.mjs';
import {actorWet, inRainPuddle, rainExposed, sheltered, WET_ACTOR_SECONDS} from './wet-weather.mjs';
import {wildWeatherAt} from './wild-weather.mjs';

const BURN_PERIOD=.5;

export function extinguishBurn(actor){
 clearBurn(actor);
}

function frozen(actor){
 return actor.frozen>(actor.jumanjiVines||0)||actor.bansheeIce>0;
}

export function ignite(actor,duration=2,damage=3,enemyDamageScene){
 if(actor.swimming&&actorCanTouchWater(actor)||frozen(actor)){extinguishBurn(actor);return;}
 if(!applyTimedStatus(actor,'burning',duration))return;
 if(damage>=(actor.burnDamage||0))actor.burnEnemyDamageScene=enemyDamageScene;
 actor.burnDamage=Math.max(actor.burnDamage||0,damage);
 actor.burnTick??=BURN_PERIOD;
}

function waterContact(game,actor){
 return actorWaterContact(game,actor)||(!actor.room&&actorCanTouchWater(actor)&&inRainPuddle(game,actor.x,actor.y));
}
export function quenchActorInWater(game,actor){
 if(!actorWaterContact(game,actor))return false;
 actor.burnWetUntil=(game.time||0)+WET_ACTOR_SECONDS;
 if(actor.burning>0||actor.burnTick!==undefined)extinguishBurn(actor);
 return true;
}

function wetFromWeather(game,actor){
 if(game.trainTest?.design?.wildLands){
  return !sheltered(game,actor)&&wildWeatherAt(game,actor).rain>=.015;
 }
 return !game.trainTest?.design?.activeRoom&&!actor.trainRide&&rainExposed(game,actor);
}

function stepBurn(game,actor,dt,isPlayer,dealDamage=true){
 if(actor.hp<=0){if(actor.burning||actor.burnTick!==undefined)extinguishBurn(actor);return;}
 const active=Number.isFinite(actor.burning)&&actor.burning>1e-9;
 const time=game.time||0;
 if((isPlayer||active)&&Number.isFinite(actor.x)&&Number.isFinite(actor.y)&&
   (waterContact(game,actor)||wetFromWeather(game,actor)))actor.burnWetUntil=time+WET_ACTOR_SECONDS;
 else if(actor.burnWetUntil<=time)delete actor.burnWetUntil;
 if(!active){
  if(actor.burning||actor.burnTick!==undefined||actor.energyBladeBurnUntil!==undefined)extinguishBurn(actor);
  return;
 }
 if(frozen(actor)||actor.burnWetUntil>time||actorWet(game,actor)){
  extinguishBurn(actor);
  return;
 }
 const elapsed=Math.min(actor.burning,dt);
 actor.burning=Math.max(0,actor.burning-elapsed);
 actor.burnTick=(Number.isFinite(actor.burnTick)?actor.burnTick:BURN_PERIOD)-elapsed;
 if(actor.burnTick<=0){
  if(actor.hp>0&&dealDamage){
   if(isPlayer)game.hurt(actor,actor.burnDamage||3,undefined,{damageOrigin:actor.burnEnemyDamageScene});
   else damageEnemy(actor,actor.burnDamage||3,'fire');
  }
  actor.burnTick=Math.max(0,actor.burnTick+BURN_PERIOD);
 }
 if(actor.burning<=1e-9){extinguishBurn(actor);return;}
 // The Wild Lands render fire directly on the actor. Legacy smoke lives in the Classic scene.
 if(game.trainTest||!dealDamage)return;
 actor.burnParticleTimer=(actor.burnParticleTimer||0)-elapsed;
 if(actor.burnParticleTimer<=0){
  actor.burnParticleTimer=.07;
  (game.fireParticles??=[]).push({x:actor.x+(Math.random()-.5)*16,y:actor.y+(Math.random()-.5)*14,
   life:.55,smoke:Math.random()<.35});
 }
}

export function tickActorBurns(game,dt){
 const players=new Set(game.players||[]),enemies=new Set(game.enemies||[]);
 for(const actor of activeStatusActors(game)){
  if(players.has(actor))stepBurn(game,actor,dt,true);
  else if(enemies.has(actor))stepBurn(game,actor,dt,false);
  // Keep existing companion/ghost burn immunity to periodic damage, but
  // advance and clear the status even when the companion never enters water.
  else if(actor.burning||actor.burnTick!==undefined)stepBurn(game,actor,dt,false,false);
 }
}
