import {inTwilightReality} from './twilight-reality.mjs';
import {TWILIGHT_MUMBLE} from './pixel-chat.mjs';
import {beginDreamNpcConversation,dreamNpcConversationView} from './twilight-lucidity.mjs';

const serviceSpeakers = {
  'HOGWARTS ROBES': 'The tailor',
  'DUELLING CLUB SIGN-UP': 'The duelling instructor',
  'CLAIM DUELLING PRIZES': 'The prize attendant',
};

function nearestQuestActor(game, player) {
  return (game.questNpcs || []).filter(actor => !actor.imperio && !actor.fled && !actor.fleeing &&
    (!actor.rescueExplorer || actor.rescueReady) && (!actor.room || actor.room === player.room) &&
    Math.hypot(actor.x - player.x, actor.y - player.y) <= 68)
    .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
}

function speakerName(label) {
  return label === label.toUpperCase()
    ? label.toLowerCase().replace(/(^|\s)\p{L}/gu, letter => letter.toUpperCase()) : label;
}

import {nearIriDreamSpeaker} from './iri-dream.mjs';
export function twilightSpeaker(game, player, prompt = '') {
  if (!inTwilightReality(game, player) || player.ui || player.hp <= 0 ||
      game.trainTest?.design.activeRoom === 'diagon') return null;
  if(nearIriDreamSpeaker(game,player))return null;
  const speechLabel = /^(?:talk to|listen to|speak to|speak with|challenge|ask(?! scooby to sniff)) /i;
  const address = prompt.split(' · ').find(part => speechLabel.test(part))?.replace(speechLabel,'');
  const service = serviceSpeakers[prompt.split(' · ').at(-1)] ||
    (prompt.split(' · ').some(part => part.toUpperCase() === 'TICKET OFFICE') ? 'The ticket clerk' : null);
  if (address || service) return {name: service || speakerName(address), sprite: 'player'};
  return !prompt && !player.room ? nearestQuestActor(game, player) || null : null;
}

export function openTwilightMumble(game, player, speaker) {
  if (!speaker || player.ui || player.hp <= 0 || !inTwilightReality(game, player)) return false;
  const {name = 'A familiar voice', appearance, equipment, sprite = 'player'} = speaker;
  player.ui = {shop:'npc-dialogue', ownerDevice:player.device, twilightMumble:{name,appearance,equipment,sprite,...(speaker.id!=null?{id:speaker.id}:{}),...(Number.isFinite(speaker.x+speaker.y)?{x:speaker.x,y:speaker.y}:{})}, index:0};
  Object.assign(player,{consumeInput:true,interactUsed:true,charge:0,moving:false,menuRepeat:0});
  beginDreamNpcConversation(game,player,speaker);
  game.onSound?.('ui',player);
  return true;
}

export function twilightMumbleView(player, speaker, game, ordinaryView) {
  if(game){const lucid=dreamNpcConversationView(game,player,player.ui.twilightMumble||speaker,ordinaryView);if(lucid)return lucid;}
  return {npc:player.ui.twilightMumble || speaker || {name:'A familiar voice'}, title:'Twilight echo', text:TWILIGHT_MUMBLE,
    choices:[{label:'Step away', action:'close'}], twilightMumble:true};
}

export function usesTwilightMumble(game, player) {
  const {ui} = player;
  return ui?.shop === 'npc-dialogue' && inTwilightReality(game, player) &&
    !ui.iriDream && !ui.flooInvite && !ui.flooHearth && !ui.hogwartsCrystal && !ui.bankLockbox && !Number.isInteger(ui.museumExhibit);
}

export function twilightMumbleAction(game, player, action) {
  if (!player.ui?.twilightMumble && !usesTwilightMumble(game, player)) return false;
  if (!inTwilightReality(game, player) || ['close','use','choice:0'].includes(action)) {
    player.ui = null;
    player.consumeInput = true;
  }
  return true;
}
