import {railwayStationWaitingArea} from './railway-station.mjs';
import {expeditionReality} from './expedition-player-layers.mjs';
import {TWILIGHT_MUMBLE} from './pixel-chat.mjs';

export function visibleTrainNotice(game, viewer){
 const train=game.trainTest,text=train.noticeUntil>train.time?train.notice:'';
 if(!text||!expeditionReality(game,viewer))return text;
 for(const state of [train,...Object.values(train.railServiceState||{})]){
  const speech=state.studentSpeech;
  if(speech?.text&&speech.until===train.noticeUntil&&text.endsWith(': '+speech.text))
   return text.slice(0,-speech.text.length)+TWILIGHT_MUMBLE;
 }
 return text;
}

export function visibleTrainArrivalNotice(game,viewerIds){
 const train=game.trainTest,notice=train?.stationArrivalNotice;
 if(!notice||!(notice.until>train.time)||train.design.activeRoom)return '';
 const waiting=game.players.some(player=>!player.room&&!player.trainRide&&player.hp>0&&
  (!viewerIds?.length||viewerIds.includes(player.id))&&railwayStationWaitingArea(train.design,player));
 return waiting?notice.text:'';
}
