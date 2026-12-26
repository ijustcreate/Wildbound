import {give} from './items.mjs';

export const EASTER_ORCHARD_BASKET = 'easter-orchard-basket';

const EASTER_PROP_ACTIONS = {
  [EASTER_ORCHARD_BASKET]: {
    prompt: 'Sort the orchard basket', duration: 2.4, gift: 'easter_egg',
    giftText: 'You found a painted egg tucked under the pears.',
    repeatText: 'You turn the pears to keep the ripe ones on top.',
  },
  'easter-chocolate-churn': {
    prompt: 'Turn the chocolate churn', duration: 3.8, gift: 'easter_chocolate',
    giftText: 'Tobias left a piece of fresh Easter chocolate for the first turn.',
    repeatText: 'Warm cocoa swirls through the churn.',
  },
  'easter-butterfly-bell': {
    prompt: 'Ring the butterfly bell', duration: 7.2,
    repeatText: 'A butterfly leaves the flowers and circles the bell.',
  },
};

const timeFor = game => game.trainTest?.time ?? game.time ?? 0;

export function nearbyEasterProp(player, props) {
  let best = null, distance = 32;
  for (const prop of props) {
    const action = EASTER_PROP_ACTIONS[prop.id];
    if (!action) continue;
    const gap = Math.hypot(player.x - prop.x, player.y - prop.y);
    if (gap < distance) { best = {...prop, prompt:action.prompt}; distance = gap; }
  }
  return best;
}

export function easterPropState(game, id) {
  const motion = game.trainTest?.easterPropMotion?.[id];
  if (!motion) return {active:false, elapsed:0, progress:0, uses:0};
  const elapsed = Math.max(0, timeFor(game) - motion.start);
  return {active:elapsed < motion.duration, elapsed, progress:Math.min(1, elapsed / motion.duration), uses:motion.uses};
}

export function interactEasterProp(game, player, prop) {
  const action = EASTER_PROP_ACTIONS[prop.id];
  if (!action || !game.trainTest || player.broomMount || player.wingHover || player.swimming || player.vehicleId) return false;
  const motions = game.trainTest.easterPropMotion ??= {};
  const previous = easterPropState(game, prop.id);
  if (previous.active && !motions[prop.id].npc) return true;
  const progress = player.field ??= {};
  const gifts = progress.easterPropGifts ??= {};
  let notice = action.repeatText, gifted = false;
  if (action.gift && !gifts[prop.id]) {
    if (give(player.inventory, action.gift, 1)) {
      gifts[prop.id] = true;
      notice = action.giftText;
      gifted = true;
    } else notice = 'Make a little space in your backpack for the festival gift.';
  }
  if (prop.id === EASTER_ORCHARD_BASKET && prop.prizeEggs > 0) {
    progress.easterPrizeEggs = (progress.easterPrizeEggs || 0) + prop.prizeEggs;
    const count = prop.prizeEggs === 1 ? 'one spare egg' : `${prop.prizeEggs} spare eggs`;
    notice = `Ada set aside ${count} for your prizes. The Bunny will count ${prop.prizeEggs === 1 ? 'it' : 'them'} when you trade for a game or costume.`;
    gifted = true;
  }
  motions[prop.id] = {start:timeFor(game), duration:action.duration, uses:previous.uses + 1};
  player.interactUsed = true;
  player.consumeInput = true;
  game.message?.(notice);
  game.onSound?.(gifted ? 'loot' : 'ui', player);
  if (gifted) game.persist?.();
  return true;
}

export const EASTER_RESIDENTS = Object.freeze([
  {id:'easter-orchard-keeper', name:'Ada Orchardkeeper', title:'Pear orchard keeper',
    line:'The pears need a careful hand. I put a painted egg under the ripe ones for anyone who helps sort the basket.',
    appearance:{skin:'#965f50',hair:'crop',hairColor:'#5c3942',shirt:'#c98f8d',pants:'#82684d',shoes:'#5e4839',face:'classic'},
    topics:[
      {label:'Where are the painted eggs?', action:'easter-orchard-eggs', reply:'Look beside dark roots in the woods. If you come up short for a prize, sort my basket and I’ll set spare eggs aside for the Bunny.'},
      {label:'Which pears are ready?', action:'easter-orchard-pears', reply:'Golden shoulders, green tips, and soft stems. Lift them gently before you turn the basket.'},
    ]},
  {id:'easter-chocolatier', name:'Tobias Cocoa', title:'Festival chocolatier',
    line:'The churn keeps the cocoa silky. Try its handle. I left one taste beside the crank for each visitor.',
    appearance:{skin:'#bc8064',hair:'short',hairColor:'#714e45',shirt:'#ba88a3',pants:'#73705a',shoes:'#554747',face:'classic'},
    topics:[
      {label:'How do you make the chocolate?', action:'easter-chocolate-recipe', reply:'Roasted cocoa, honey, and steady turns. Keep it moving until the ribbon from the paddle lies smooth.'},
      {label:'Where do I take my extra eggs?', action:'easter-chocolate-trade', reply:'The Easter Bunny trades painted eggs for chocolate, chess sets, consoles, and a pink bunny costume.'},
    ]},
  {id:'easter-butterfly-ranger', name:'Linnet', title:'Butterfly ranger',
    line:'Ring the little bell and stand still. Watch the butterfly turn its wings on the way in.',
    appearance:{skin:'#deb399',hair:'crop',hairColor:'#756278',shirt:'#89a795',pants:'#686078',shoes:'#575259',face:'classic'},
    topics:[
      {label:'How do I watch the butterfly?', action:'easter-butterfly-watch', reply:'Ring once, then give it room. It will circle the post and settle when the bell goes quiet.'},
      {label:'What flowers should I leave?', action:'easter-butterfly-flowers', reply:'Keep the white clover and the small yellow bells. Butterflies drink from both when the sun reaches the meadow.'},
    ]},
]);

// Resident work animates the fixture without claiming the player's gift or incrementing uses.
const workProps={sort:EASTER_ORCHARD_BASKET,churn:'easter-chocolate-churn',butterflies:'easter-butterfly-bell'};
export function animateEasterWork(g,job){
 const id=workProps[job];
 if(!id)return;
 const state=easterPropState(g,id);
 if(state.active)return;
 const motions=g.trainTest.easterPropMotion??={};
 motions[id]={start:timeFor(g),duration:EASTER_PROP_ACTIONS[id].duration,uses:state.uses,npc:true};
}
