import {beginDigitalFlooScan,flooDigitalAccessBlocked} from './digital-floo.mjs';
import {WHALE_HEARTH,enterWhale} from './whale.mjs';
import {discoverFloo} from './floo-knowledge.mjs';
import {characterWildsUnlocked} from './classic-discovery.mjs';
import {FELIX_ARCADE_ROOM} from './felix-arcade-layout.mjs';
import { ALLEY_SHOP_HEARTH, completeHearthTravel } from './diagon-alley.mjs';
import { flooHearthName, flooHearths, flooNeedsWand, hasFlooPowder, flooDestinationKnown, flooLandingOptions } from './floo-travel.mjs';
import { take } from './items.mjs';
import { createTrainRuntime } from './train-test.mjs';
import { ensureNorthernRailStops, enterWildLands, wildLandsDesign } from './wild-lands.mjs';
import { planWildGroundArrivals } from './wrong-turn-travel.mjs';

export const hasLobbyFlooPowder = player => !!player && hasFlooPowder(player);

export const lobbyFlooRequirement="Each explorer must complete Wildbound, use its board portal, or learn the Hearth Mouse's debug Floo lesson.";
// Only an explicit character-specific mouse lesson bypasses the campaign gate for Floo.
export const lobbyFlooUnlocked=game=>game.players.length>0&&game.players.every(p=>p.profileId&&(characterWildsUnlocked(p)||p.field?.debugFlooAll===true));

export function lobbyFlooDestinations(player, party = player ? [player] : []) {
  return flooHearths(null, ALLEY_SHOP_HEARTH).filter(h=>h.id!=='lobby'&&flooDestinationKnown(player,h)).map(hearth => {
    const blocked = party.find(traveler => flooNeedsWand(hearth, traveler)||flooDigitalAccessBlocked(traveler,hearth));
    return { id: hearth.id, label: flooHearthName(hearth), disabled: !!blocked,
      detail: blocked ? `${blocked === player ? 'You' : blocked.name} must carry ${flooDigitalAccessBlocked(blocked,hearth)?'Real-world pixels to tune in to the arcade':'a wand to visit the inn'}.` : hearth.id===FELIX_ARCADE_ROOM?(player.field?.debugFlooAll?'Mouse’s debug signal; only powder is spent.':'Tune in with Real-world pixels; only powder is spent.'):'' };
  });
}

export function enterWildLandsByFloo(game, player, destinationId, party = game.players) {
  if (!game.players.includes(player) || game.players.length !== party.length ||
      game.players.some(traveler => !party.includes(traveler))) {
    return { ok: false, message: 'Every explorer must agree before taking the Floo to The Wild Lands.' };
  }
  if (game.trainTest || game.phase !== 'lobby') return { ok: false, message: 'An expedition is already active.' };
  if (!hasLobbyFlooPowder(player)) return { ok: false, message: 'You need one pinch of Floo Powder in your backpack.' };

  const design = wildLandsDesign();
  const hearth = flooHearths(design, ALLEY_SHOP_HEARTH).find(hearth => hearth.id === destinationId);
  if (!hearth || hearth.id==='lobby' || !flooDestinationKnown(player,hearth)) return { ok: false, message: 'That fireplace is no longer linked to the Floo network.' };
  if(party.some(traveler=>flooDigitalAccessBlocked(traveler,hearth)))return {ok:false,message:'Every explorer needs Real-world pixels to tune in to the arcade.'};
  if (party.some(traveler => flooNeedsWand(hearth, traveler))) {
    return { ok: false, message: 'Every explorer needs a wand to visit the inn.' };
  }

  const travelers = [player, ...party.filter(traveler => traveler !== player)];
  const train = createTrainRuntime({ ...design });
  ensureNorthernRailStops(train);
  train.activeTwilightReality=hearth.twilight===true;
  const preview = Object.assign(Object.create(game), { trainTest: train, house: null, enemies: [] });
  const arrivals = hearth.id===WHALE_HEARTH.id?[{x:440,y:275}]:planWildGroundArrivals(preview, hearth.room, hearth.landing || { x: hearth.x, y: hearth.y + 19 }, travelers, 72,flooLandingOptions(preview,hearth));
  if (!arrivals) return { ok: false, message: 'There is no clear landing by that fireplace.' };

  const result = enterWildLands(game, { persistent: true, homeStart: true, design });
  if (!result.ok) return result;
  if(hearth.id===WHALE_HEARTH.id){for(const [index,p] of travelers.entries())enterWhale(game,p,{visit:true,index});}
  else completeHearthTravel(game, hearth, player, travelers, arrivals, { persist: false });
  for(const traveler of travelers)discoverFloo(null,traveler,hearth.id);
  if(hearth.id===FELIX_ARCADE_ROOM)beginDigitalFlooScan(game.trainTest,travelers);
  take(player.inventory, 'floo_powder', 1);
  game.trainTest.flooGlow = { id: hearth.id, until: game.trainTest.time + .85, digital:hearth.id===FELIX_ARCADE_ROOM };
  return result;
}
