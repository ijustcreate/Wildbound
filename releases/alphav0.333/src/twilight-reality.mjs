import {tickTwilightLucidity} from './twilight-lucidity.mjs';
import {enableExpeditionLayers,expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {MOONWALKER_SHOES} from './wildbound-desktop-items.mjs';
import {clearTwilightVoidSwim,twilightSafeSwimSpot,twilightVoidSwimmer} from './wildbound-twilight-edge.mjs';
import {TWILIGHT_PYRAMID_RETURN,TWILIGHT_PYRAMID_ROOM} from './twilight-pyramid-layout.mjs';
import {placeTwilightPyramidTraveler} from './twilight-pyramid-travel.mjs';

import {pyramidMazeRoom} from './void-maze-layout.mjs';

const CONSUMPTION_SECONDS=8;
const transitions=new WeakMap();

export const inTwilightReality=(game,player)=>expeditionReality(game,player);
export const twilightRealityTransition=player=>transitions.get(player);

function changeReality(game,player,entering){
  enableExpeditionLayers(game);
  if(!entering&&(expeditionRoom(game,player)===TWILIGHT_PYRAMID_ROOM||pyramidMazeRoom(expeditionRoom(game,player)))){
    delete player.voidMazeFade;
    player.wildLandsRoom=null;
    placeTwilightPyramidTraveler(player,TWILIGHT_PYRAMID_RETURN);
  }
  player.twilightReality=entering;
  player.ui=null;
  delete player.twilightConsumption;
  transitions.set(player,{at:game.time,entering});
  game.onSound?.('portal',player);
  game.persist?.();
  return true;
}

function resetVoidSwim(player){
  Object.assign(player,twilightSafeSwimSpot(player.x,player.y));
  clearTwilightVoidSwim(player);
  Object.assign(player,{swimming:true,breath:20,diveDepth:0,drownClock:0,breathVisible:0,
    jumpHeight:0,jumpVelocity:0,groundHeight:0,underBridge:false,charge:0,attack:0});
}

import {togetherParty} from './party-travel.mjs';
export function enterTwilightReality(game,player){
 if(togetherParty(game))return false;
  if(!game.trainTest?.design.wildLands||expeditionRoom(game,player)||inTwilightReality(game,player)||
    player.hp<=0||!twilightVoidSwimmer(game,player))return false;
  resetVoidSwim(player);
  return changeReality(game,player,true);
}

export function leaveTwilightReality(game,player){
 if(togetherParty(game))return false;
  if(!inTwilightReality(game,player))return false;
  clearTwilightVoidSwim(player);
  Object.assign(player,{hp:player.maxHp,breath:20,drownClock:0,breathVisible:0});
  return changeReality(game,player,false);
}

export function crossTwilightReality(game,player){
  if(!inTwilightReality(game,player))return enterTwilightReality(game,player);
  if(!twilightVoidSwimmer(game,player))return false;
  resetVoidSwim(player);
  return leaveTwilightReality(game,player);
}

export function tickTwilightConsumption(game,player,dt){
  tickTwilightLucidity(game,player,dt);
  if(!inTwilightReality(game,player)||(player.vehicleId&&player.vehicleId===game.trainTest?.voidSkiff?.id)||player.equipment?.feet===MOONWALKER_SHOES){
    delete player.twilightConsumption;
    return false;
  }
  player.twilightConsumption=(player.twilightConsumption||0)+dt;
  player.hp=Math.max(0,player.hp-player.maxHp*dt/CONSUMPTION_SECONDS);
  return player.hp<=1e-6&&leaveTwilightReality(game,player);
}
