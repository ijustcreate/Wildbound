import {NORTH_LIGHTHOUSE_PROFILE} from './northern-beacon-profile.mjs';
import {galleryLanternBlocked,strikeGalleryRail} from './lighthouse-gallery.mjs';
import {lighthouseProgress,lighthouseGeneratorPrompt,lighthouseBeaconPrompt,restoreLighthousePart} from './lighthouse-restoration.mjs';
import {rejectGiantEntry} from './strange-mushroom.mjs';
import { enableExpeditionLayers, expeditionReality, switchPartitionedExpeditionLayer, withExpeditionTravellers } from './expedition-player-layers.mjs';
import { NOTHING_EMPRESS, NOTHING_PORTAL } from './wildbound-nothing-layout.mjs';
import { EMPRESS_PEARL, MOONWALKER_SHOES } from './wildbound-desktop-items.mjs';
import { TWILIGHT_LIGHTHOUSE } from './wildbound-twilight-edge.mjs';
import { spellTransition } from './portal-transition.mjs';

const ROOM = ['twilight-lighthouse-machine', 'twilight-lighthouse-keeper', 'twilight-lighthouse-lantern'];
const PRICE = 60;
const { x, y } = TWILIGHT_LIGHTHOUSE;
const DOOR = { x, y: y + 41 };
const DOWN = { x: x - 58, y: y + 33 };
const UP = { x: x + 57, y: y - 35 };
const SWITCH = { x: x - 30, y: y + 25 };
const BEACON = { x, y: y - 22 };

const citizen = (id, name, title, point, text, color, appearance, extra) => ({
  id, name, title, ...point, text, color, sprite: 'player', hp: 100, faceX: 0, faceY: 1,
  appearance: { hair: 'bob', ...appearance }, ...extra,
});

const keeper = citizen('twilight-keeper', 'Lighthouse Keeper', 'Caretaker of the northern light', { x: x - 17, y: y + 6 },
  'I built the light to talk to the ghost ships. I swear I have seen them offshore. The beam used to reach the void, and the Ferryman of the Veil still ties his lantern skiff to my little dock on the twilight side. The lantern needs one Legendary Essence. Light it first; then bring three Web Silk and a Golem Core downstairs to repair the drive so the beam can sweep.',
  '#c0a37a', { shirt: '#526d68', pants: '#343344', hair: 'crop', hairColor: '#a0a2a0' });
const elf = citizen('void-elf', 'Void Elf', 'Twilight shoe merchant', { x: x + 91, y: y + 43 },
  'These shoes let you swim below the outer waterfall. Dive there until your breath runs out to cross into Twilight. Do it again to come home, or take the shoes off in Twilight and let the void send you back where you stand. Use them on dry ground to moonwalk eight steps.',
  '#c3a8d9', { skin: '#a99bb8', shirt: '#635674', pants: '#3f375d', hair: 'sidepart', hairColor: '#c5bbc9', face: 'elf' });
const empress = citizen('childlike-empress', 'Childlike Empress', 'The island in the Nothing', NOTHING_EMPRESS,
  'For a little while, you have been somewhere my world cannot follow. Keep this pearl. Wherever you are in the Wild Lands, let it call you back to my island.',
  '#e1c8ec', { shirt: '#eadada', pants: '#a798bb', hair: 'long', hairColor: '#e2d9e6' }, { empress: true });
const witnesses = [
  citizen('nothing-witness-ember', 'Ember', 'Watching the lake', { x: NOTHING_PORTAL.x - 125, y: NOTHING_PORTAL.y + 89 },
    'I don’t know what it is. It’s just a Nothing. The grass stops, and then there’s something on the other side that isn’t the grass.',
    '#b99286', { shirt: '#634c5b', pants: '#423f52' }),
  citizen('nothing-witness-linn', 'Linn', 'Watching the lake', { x: NOTHING_PORTAL.x + 123, y: NOTHING_PORTAL.y + 86 },
    'I don’t know what to do. Did you see the light under the edge? One of us could fly to the little island, if we can find the courage.',
    '#d2b186', { shirt: '#788461', pants: '#4a4d36' }),
  citizen('nothing-witness-mara', 'Mara', 'Watching the lake', { x: NOTHING_PORTAL.x - 24, y: NOTHING_PORTAL.y - 112 },
    'The little sparks only fall. They never hit anything I can see. Could you hear it if you stood right at the edge?',
    '#a9a583', { shirt: '#4c6d74', pants: '#544a5b', hair: 'braids', hairColor: '#6c433d' }),
];
const citizens = [keeper, elf, empress, ...witnesses];
const distance = (actor, point) => Math.hypot(actor.x - point.x, actor.y - point.y);
const roomAt = game => ROOM.indexOf(game.trainTest?.design.activeRoom);
const expedition = game => !!game.trainTest?.design.wildLands;
const nearby = (actor, point, within = 30) => distance(actor, point) <= within;
const eligible = p => p.hp > 0 && !p.nothingDesktop && !p.room && !p.trainRide && !p.pirateRide && !p.broomMount && !p.wingHover && !p.swimming && !(p.jumpHeight > 3);

export const LIGHTHOUSE_DOCK = {left: 92, right: 268, top: -90, bottom: -46};
export const LIGHTHOUSE_APPROACH = [[132,-50],[133,-20],[126,8],[108,34],[82,54],[52,62],[6,65]];
export const lighthouseStepX = j => Math.round(Math.sin(j*.048)*8);
export const LIGHTHOUSE_STEPS = Array.from({length:13},(_,n)=>{
  const j=45+n*10;
  return [lighthouseStepX(j),j];
});
export function lighthouseShoreRadius(dx,dy) {
  const u=(dx+27)/188, v=(dy-5)/178;
  const a=Math.atan2(v,u);
  return Math.sqrt(u*u+v*v) / (1+.033*Math.sin(5*a)+.024*Math.cos(9*a)+.012*Math.sin(17*a));
}

export function twilightLighthouseSurface(wx, wy) {
  const dx=wx-x, dy=wy-y, dock=LIGHTHOUSE_DOCK;
  if (dx < -270 || dx > dock.right || Math.abs(dy)>230) return null;
  if (dx>=dock.left && dx<dock.right && dy>=dock.top && dy<=dock.bottom) return 'grass';
  const radius=lighthouseShoreRadius(dx,dy);
  return radius<1 ? 'grass' : radius<1.16 ? 'shallow' : null;
}

export const isLighthouseRoom = design => ROOM.includes(design?.activeRoom);

// The slimmer exterior plinth has a matching collision ellipse; room layouts remain stable.
export function blockedLighthouseExterior(wx,wy,radius,from){
  const {collisionRadiusX,collisionRadiusY,collisionCenterY}=NORTH_LIGHTHOUSE_PROFILE;
  const rx=collisionRadiusX+radius,ry=collisionRadiusY+radius;
  const distance=(px,py)=>((px-x)/rx)**2+((py-y-collisionCenterY)/ry)**2;
  const next=distance(wx,wy);
  if(next>=1)return false;
  // Actors restored inside the exterior footprint can walk out.
  return !from||next<distance(from.x,from.y)||distance(from.x,from.y)>=1;
}

// The heavy iron housing sits on its plinth with a shallow receding floor
// footprint. Restored explorers standing inside it may only move outward.
export function generatorClearance(dx,dy){
 const ox=Math.max(-73-dx,dx-2),oy=Math.max(-18-dy,dy-14);
 return ox>0||oy>0?Math.hypot(Math.max(0,ox),Math.max(0,oy)):Math.max(ox,oy);
}
export function blockedLighthouseInterior(wx, wy, radius,room=null,from=null) {
  const dx=wx-x,dy=wy-y;
  if((dx / (107 - radius)) ** 2 + (dy / (76 - radius)) ** 2 > 1||galleryLanternBlocked(room,dx,dy,radius))return true;
  if(room===ROOM[0]){
    const clearance=generatorClearance(dx,dy);
    if(clearance<radius){
      const previous=from?generatorClearance(from.x-x,from.y-y):Infinity;
      return previous>=radius||clearance<=previous+.0001;
    }
  }
  return false;
}
export function hitLighthouseRailing(g,p,damage,range,spin){return strikeGalleryRail(g,p,TWILIGHT_LIGHTHOUSE,damage,range,spin);}

export function lighthousePeople(game) {
  if (!expedition(game)) return [];
  if (roomAt(game) === 1) return [keeper];
  if (!game.trainTest.design.activeRoom && expeditionReality(game)) return [elf];
  if (!game.trainTest.design.activeRoom) return [elf, empress, ...witnesses.map((person, i) => {
    const phase = (game.time || 0) * .51 + i * 2.3;
    const x = person.x + Math.sin(phase) * 19;
    const y = person.y + Math.cos(phase) * 7;
    const faceX = 19 * Math.cos(phase), faceY = -7 * Math.sin(phase);
    const length = Math.hypot(faceX, faceY);
    return { ...person, x, y, faceX: faceX / length, faceY: faceY / length, moving: true, walking: true,
      moveSpeed: length * .51, movementGait: 'walk', animationAction: 'walk' };
  })];
  return [];
}

function availableTarget(game, p) {
  if (!expedition(game) || !eligible(p)) return null;
  const level = roomAt(game);
  if (level >= 0) {
    const targets = [
      [{ ...DOOR, to: -1, label: 'Leave the lighthouse' }, { ...UP, to: 1, label: 'Climb to the keeper’s room' },
        { ...SWITCH, engine: true, label: lighthouseGeneratorPrompt(lighthouseProgress(game)) }],
      [{ ...DOWN, to: 0, label: 'Climb down to the machine room' }, { ...UP, to: 2, label: 'Climb to the lantern' }],
      [{ ...DOWN, to: 1, label: 'Climb down to the keeper’s room' }, { ...BEACON, beacon: true, label: lighthouseBeaconPrompt(lighthouseProgress(game)) }],
    ][level];
    if (level === 1) targets.push({ ...keeper, person: true, label: 'Talk to the lighthouse keeper' });
    return targets.filter(target => nearby(p, target)).sort((a, b) => distance(p, a) - distance(p, b))[0] || null;
  }
  if (game.trainTest.design.activeRoom) return null;
  if (nearby(p, DOOR, 26)) return { ...DOOR, to: 0, label: 'Enter the northern lighthouse' };
  const person = lighthousePeople(game).filter(actor => nearby(p, actor, actor.empress ? 28 : 42)).sort((a, b) => distance(p, a) - distance(p, b))[0];
  return person && { ...person, person: true, label: 'Talk to ' + person.name };
}

export const lighthousePrompt = (game, player) => availableTarget(game, player)?.label.toUpperCase() || '';

import {requestPartyTravel} from './party-travel.mjs';
export function interactLighthouse(game, p, agreed=false) {
  const target = availableTarget(game, p);
  if (!target) return false;
  if (target.person) {
    p.ui = { shop: 'npc-dialogue', nothingIslandNpc: target.id, npcId: target.id, index: 0 };
    return true;
  }
  if (target.engine || target.beacon) {
    const outcome=restoreLighthousePart(game,p,target.engine?'generator':'beacon');
    game.message?.(outcome.message);
    if(outcome.changed)game.onSound?.('door',p);
  } else {
    const old = roomAt(game);
    if(old===-1&&rejectGiantEntry(game,p))return true;
    if(!agreed&&requestPartyTravel(game,p,'lighthouse:'+target.to,target.label?.toLowerCase()||'use the lighthouse passage',()=>interactLighthouse(game,p,true)))return true;
    const travellers=agreed?game.players:[p];
    enableExpeditionLayers(game);
    withExpeditionTravellers(game, travellers, () => switchPartitionedExpeditionLayer(game, ROOM[target.to] || null));
    const arrival = target.to === -1 ? { x: DOOR.x, y: DOOR.y + 32 } : old === -1 ? { x: DOOR.x, y: DOOR.y - 17 }
      : target.to > old ? { x: DOWN.x + 22, y: DOWN.y - 3 } : { x: UP.x - 22, y: UP.y + 5 };
    for(const [i,q] of travellers.entries())Object.assign(q, arrival, {x:arrival.x+i*16, jumpHeight: 0, jumpVelocity: 0, swimming: false, moveSpeed: 0, moving: false });
    spellTransition(game,travellers,{sound:old>=0&&target.to>=0?(target.to>old?'stairsUp':'stairsDown'):'portal'});
  }
  game.persist?.();
  return true;
}

function selectedNpc(p) {
  return citizens.find(citizen => citizen.id === p.ui?.nothingIslandNpc);
}

export function nothingDialogueView(game, p) {
  const npc = selectedNpc(p);
  if (!npc || !lighthousePeople(game).some(actor => actor.id === npc.id)) return null;
  const choices = [];
  if (npc === elf && p.equipment?.feet !== MOONWALKER_SHOES && !p.inventory.some(item => item?.type === MOONWALKER_SHOES))
    choices.push({ label: 'Buy Moonwalker Shoes', detail: PRICE + ' gold', action: 'buy-shoes', disabled: (p.coins || 0) < PRICE });
  if (npc === empress && !p.inventory.some(item => item?.type === EMPRESS_PEARL))
    choices.push({ label: 'Accept the pearl', action: 'accept-pearl' });
  choices.push({ label: 'Leave', action: 'close' });
  return { npc, title: npc.title, text: npc.text, choices };
}

export function nothingDialogueAction(game, p, action, give) {
  const view = nothingDialogueView(game, p);
  if (!view || action === 'close') {
    p.ui = null;
    return true;
  }
  if (['next', 'down', 'prev', 'up'].includes(action)) {
    p.ui.index = (p.ui.index + (['next', 'down'].includes(action) ? 1 : -1) + view.choices.length) % view.choices.length;
    return true;
  }
  if (action === 'use') action = view.choices[p.ui.index]?.action;
  if (action === 'close') p.ui = null;
  const selected = view.choices.find(choice => choice.action === action && !choice.disabled);
  if (selected && ['buy-shoes', 'accept-pearl'].includes(action)) {
    const type = action === 'buy-shoes' ? MOONWALKER_SHOES : EMPRESS_PEARL;
    if (!give(p.inventory, type, 1)) {
      p.ui.notice = 'Free a spot in your backpack.';
      return true;
    }
    if (type === MOONWALKER_SHOES) p.coins -= PRICE;
    p.ui.index = 0;
    p.ui.notice = type === EMPRESS_PEARL ? 'You hold the Childlike Empress’s Pearl.' : 'You bought the Moonwalker Shoes.';
    game.uiRevision = (game.uiRevision || 0) + 1;
    game.persist?.();
  }
  return true;
}
