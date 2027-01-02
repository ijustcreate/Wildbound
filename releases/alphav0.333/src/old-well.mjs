import {equippedShield} from './items.mjs';
import {updateAimFacing,lockMeleeFacing} from './ranged-aim.mjs';
import {phylacteryBonus} from './lich-treasure.mjs';
import {deathDirection} from './humanoid-death.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {drawRoomInteraction} from './interaction-prompts.mjs';
import {meleeProfile,meleeCanHit} from './melee-geometry.mjs';
import {paintRoomContact,lootHover} from './ground-contact-art.mjs';
import {mitigatedHit} from './combat-fairness.mjs';
import {applyZombieBite,resolveHardcoreDeath} from './hardcore-characters.mjs';
import {bodyStepClear,relieveRoomOverlap,roomContacts} from './enemy-separation.mjs';
import {spellTransition} from './portal-transition.mjs';
import {catchChocolateFrog} from './chocolate-frogs.mjs';
import {drawDungeonDecor} from './dungeon-decor.mjs';
import {tickCryptWorld,upgradeCryptWorld} from './crypt-world.mjs';
import {activePatronuses,isPatronusWand,patronusOnWandHit,tickRoomPatronuses} from './patronus.mjs';
import {finishDiscovery,trialState} from './expedition-trials.mjs';
import {locationClearing} from './location-clearing.mjs';
import {applyDungeonDesign} from './location-designs.mjs';
import {drawRoomVillagerFollowers} from './villager-followers-render.mjs';
import {OLD_WELL_EVENT} from './definitions.mjs';
import {ITEMS, take, stat, itemKind} from './items.mjs';
import {waterAt} from './environment.mjs';
import {graveyardBlocked} from './graveyard-world.mjs';
import {ignite} from './hazards.mjs';
import {createRoomHealingBolt, spellHealingTargets, spellHealingPoint, hitHealingBolt} from './healing-magic.mjs';
import {drawMagicBolt} from './magic-bolt-render.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {finishMagicBolt} from './magic-bolt-effects.mjs';
import {drawRoomSpellEffects} from './room-spell-effects.mjs';
import {drawSpriteStackProp} from './sprite-stack-props.mjs';
import {roomScavengerView,frightenRoomLootScavengers} from './room-loot-scavengers.mjs';
import {collectRoomLoot,drawRoomLootItem,drawRoomScavengers,nearbyRoomLoot,roomLootPrompt} from './room-loot.mjs';
import {UNDERGROUND_VIEW} from './underground-view.mjs';
import {PLAYER_RENDER_SIZE,creatureRenderSize} from './render-settings.mjs';
import {caveEdgeMask,drawCaveWallCell} from './cave-wall-art.mjs';
import {caveFloorEdges,drawCaveFloorCell} from './cave-floor-art.mjs';
import {CRYPT_TITLE, generateMausoleumCrypt, cryptEnemyCanBeHit, hitCryptEnemy,
  wakeMausoleumBoss, tickMausoleumCrypt, drawMausoleumRoom, drawMausoleumEntrance,CRYPT_BOSS_KIND} from './mausoleum-crypt.mjs';

export {OLD_WELL_EVENT};
export const WELL_TITLE = 'The bottom of the well';
export const WELL_TILE = 16;
export const WELL_VIEW = UNDERGROUND_VIEW;
const wet = new Set(['water', 'shallow', 'floodbridge', 'mud', 'quicksand']);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const roomPoint = p => ({x: p.roomX, y: p.roomY});
const tileIndex = (s, x, y) => y * s.width + x;
// Restore creates new player objects. Each arrival/load must observe a release
// before accepting an exit edge, even though session resets previousInput.
const arrivalGuarded = new WeakSet();
const hash = (seed, x, y) => {
  let n = (seed | 0) ^ Math.imul(x + 19, 374761393) ^ Math.imul(y + 37, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return (n ^ n >>> 16) >>> 0;
};

// Call after legacy/authored event packs are loaded as well as at startup.
export function appendOldWellEvent(events) {
  const index = events.findIndex(e => e.kind === OLD_WELL_EVENT.kind);
  if (index >= 0) return index;
  events.push(structuredClone(OLD_WELL_EVENT));
  return events.length - 1;
}

/** Plain JSON room state, carried by the same portal snapshots as the temple. */
export function generateWellTunnels(seed = 0,{authored=true}={}) {
  const s = {version: 1, seed, width: 40, height: 28, tile: WELL_TILE,
    tiles: Array(40 * 28).fill(0), explored: [], enemies: [], bolts: [], drops: [],
    rooms: [
      {name: 'THE SHAFT', x: 3, y: 3, w: 9, h: 7},
      {name: 'ROOT GALLERY', x: 17, y: 3, w: 8, h: 7},
      {name: 'BAT ROOST', x: 29, y: 3, w: 8, h: 8},
      {name: 'CROSSROADS', x: 15, y: 16, w: 9, h: 7},
      {name: 'SILK HOLLOW', x: 3, y: 18, w: 8, h: 7},
      {name: 'BURIED VAULT', x: 29, y: 19, w: 8, h: 6},
    ]};
  const carve = (x, y, w, h) => {
    for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++)
      if (tx > 0 && ty > 0 && tx < s.width - 1 && ty < s.height - 1)
        s.tiles[tileIndex(s, tx, ty)] = 1;
  };
  for (const r of s.rooms) carve(r.x, r.y, r.w, r.h);
  const center = r => ({x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2)});
  s.connections = [[0, 1], [1, 2], [1, 3], [0, 4], [4, 3], [3, 5], [2, 5]];
  for (const [a, b] of s.connections) {
    const from = center(s.rooms[a]), to = center(s.rooms[b]);
    // Three-tile passages leave room for co-op and collision at bends.
    carve(Math.min(from.x, to.x) - 1, from.y - 1, Math.abs(to.x - from.x) + 3, 3);
    carve(to.x - 1, Math.min(from.y, to.y) - 1, 3, Math.abs(to.y - from.y) + 3);
  }
  // A seeded side pocket adds a small optional exploration branch.
  carve(11, 11 + hash(seed, 1, 1) % 2, 5, 3);
  carve(8, 11, 5, 3);
  const point = n => {
    const p = center(s.rooms[n]); return {x: p.x * (s.tile||WELL_TILE) + 8, y: p.y * (s.tile||WELL_TILE) + 8};
  };
  s.exit = point(0);
  s.chest = {...point(5), opened: false,
    items: [{type: 'magic_essence', qty: 6}, {type: 'relic_dust', qty: 12}, {type: 'potion', qty: 2}]};
  for (const [room, kind, ox, oy] of [[1, 'spider', 12, 0], [4, 'spider', -16, 8],
    [2, 'bat', -16, 0], [2, 'bat', 20, 18], [5, 'bat', -20, -16]]) {
    const p = point(room), hp = kind === 'bat' ? 24 : 48;
    s.enemies.push({id: 'well-creature-' + s.enemies.length, kind, x: p.x + ox, y: p.y + oy,
      hp, maxHp: hp, speed: kind === 'bat' ? 55 : 31, damage: kind === 'bat' ? 5 : 8,
      state: 'idle', cooldown: 0, attack: 0, step: 0, moving: false, faceX: 0, faceY: 1});
  }
  revealWell(s, s.exit.x, s.exit.y);
  return authored?applyDungeonDesign(s,'old-well'):s;
}

export function wellTunnelBlocked(s, x, y, radius = 6) {
  if (!s || !Number.isFinite(x + y)) return true;
  if((s.gates||[]).some(d=>!d.opened&&Math.abs(d.x-x)<(s.tile||16)*1.3+radius&&Math.abs(d.y-y)<(s.tile||16)*.25+radius))return true;
  for (const [dx, dy] of [[-radius, -radius], [radius, -radius], [-radius, radius], [radius, radius], [0, 0]]) {
    const tx = Math.floor((x + dx) / (s.tile||WELL_TILE)), ty = Math.floor((y + dy) / (s.tile||WELL_TILE));
    if (tx < 0 || ty < 0 || tx >= s.width || ty >= s.height || !s.tiles[tileIndex(s, tx, ty)]) return true;
  }
  return false;
}
function moveInTunnels(s, a, dx, dy, radius = 6, bodies=[]) {
  const start = {x: a.x, y: a.y};
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
  for (let n = 0; n < steps; n++) {
    if (bodyStepClear(bodies,a,a.x+dx/steps,a.y) && !wellTunnelBlocked(s, a.x + dx / steps, a.y, radius)) a.x += dx / steps;
    if (bodyStepClear(bodies,a,a.x,a.y+dy/steps) && !wellTunnelBlocked(s, a.x, a.y + dy / steps, radius)) a.y += dy / steps;
  }
  return distance(a, start);
}
function tunnelSight(s, a, b) {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 5));
  for (let n = 1; n <= steps; n++)
    if (wellTunnelBlocked(s, a.x + (b.x - a.x) * n / steps, a.y + (b.y - a.y) * n / steps, 0)) return false;
  return true;
}
function nearbyWellLoot(well,p,reach=26) {
  const point=roomPoint(p);
  return nearbyRoomLoot(well.drops,p,reach,item=>item.manualPickup&&tunnelSight(well,point,item));
}
function revealWell(s, x, y) {
  const known = new Set(s.explored), source = {x, y};
  for (let ty = Math.floor(y / (s.tile||WELL_TILE)) - 6; ty <= Math.floor(y / (s.tile||WELL_TILE)) + 6; ty++)
    for (let tx = Math.floor(x / (s.tile||WELL_TILE)) - 6; tx <= Math.floor(x / (s.tile||WELL_TILE)) + 6; tx++) {
      if (tx < 0 || ty < 0 || tx >= s.width || ty >= s.height) continue;
      const dest = {x: tx * (s.tile||WELL_TILE) + (s.tile||WELL_TILE)/2, y: ty * (s.tile||WELL_TILE) + (s.tile||WELL_TILE)/2};
      if (distance(source, dest) < (s.theme==='mausoleum'?208:104) && tunnelSight(s, source, dest)) known.add(tileIndex(s, tx, ty));
    }
  // Visible floor edges expose their stone wall faces too.
  for (const index of [...known]) if (s.tiles[index]) {
    const tx = index % s.width, ty = Math.floor(index / s.width);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (tx + dx >= 0 && ty + dy >= 0 && tx + dx < s.width && ty + dy < s.height)
        known.add(tileIndex(s, tx + dx, ty + dy));
  }
  s.explored = [...known];
}
function wellArrival(s) {
  // Retain the existing +56 safe-arrival preference, outside the exit radius.
  const candidates = [s.arrival, {x: s.exit.x, y: s.exit.y + 56},
    {x: s.exit.x + 56, y: s.exit.y}, {x: s.exit.x - 56, y: s.exit.y}].filter(Boolean);
  for (let radius = 48; radius <= 96; radius += 16) for (let n = 0; n < 8; n++)
    candidates.push({x: s.exit.x + Math.cos(n * Math.PI / 4) * radius,
      y: s.exit.y + Math.sin(n * Math.PI / 4) * radius});
  return candidates.find(a => !wellTunnelBlocked(s, a.x, a.y) && distance(a, s.exit) >= 45) ||
    {x: s.exit.x, y: s.exit.y + 20};
}

export const wellForPlayer = (g, p) => (g.portals || []).find(d => d.oldWell && d.id === p.room) || null;
export function oldWellBlocked(g, x, y, radius = 8, from = null) {
  // The rope landing is outside this solid stone rim.
  return (g.portals || []).some(d => d.oldWell && !d.mausoleum && d !== from && Math.hypot(x - d.x, y - d.y) < 25 + radius);
}
function surfaceClear(g, x, y, radius = 10, ignore = null) {
  const ground = waterAt(g, x, y);
  return Number.isFinite(x + y) && (g.mapMode === 'boundless' ||
    x > radius && y > radius && x < 1600 - radius && y < 1600 - radius) &&
    (!wet.has(ground) || ignore?.mausoleum && ground === 'mud') &&
    !(ignore?.mausoleum && graveyardBlocked(g, x, y, radius)) &&
    !g.blocked(x, y, radius, false, false, false, 0, 0, false, ignore);
}
export function validWellSpawn(g, point) {
  if (!point || !surfaceClear(g, point.x, point.y, 38) || oldWellBlocked(g, point.x, point.y, 60)) return false;
  if (g.generatedEnvironment === 'house' && (g.house?.floors || []).some(r =>
    point.x > r.x - 50 && point.y > r.y - 50 && point.x < r.x + r.w + 50 && point.y < r.y + r.h + 50)) return false;
  // Check the whole visible rim, approach and rope landing, not only its center.
  for (const dx of [-30, 0, 30]) for (const dy of [-30, 0, 30])
    if (!surfaceClear(g, point.x + dx, point.y + dy, 8)) return false;
  if ((g.portals || []).some(d => Math.hypot(point.x - d.x, point.y - d.y) < 105)) return false;
  return surfaceClear(g, point.x, point.y + 50, 10);
}
export function spawnOldWell(g, preferred = null, {test=false} = {}) {
  if (!test&&!OLD_WELL_EVENT.environments.includes(g.generatedEnvironment)) return null;
  g.portals ||= [];
  const existing = g.portals.find(d => d.oldWell && !d.mausoleum);
  if (existing) return existing;
  let spot = preferred && validWellSpawn(g, preferred) ? preferred : null;
  const focus = preferred || g.players.find(p => p.hp > 0 && !p.room) || {x: 800, y: 960};
  const candidates = [];
  const clearing=locationClearing(g,focus,g.seed||0);
  for(const point of clearing.points||[])candidates.push({x:Math.round(point.x/32)*32+16,y:Math.round(point.y/32)*32+16});
  const minX = g.mapMode === 'boundless' ? Math.floor(focus.x / 32) * 32 + 16 - 512 : 80;
  const minY = g.mapMode === 'boundless' ? Math.floor(focus.y / 32) * 32 + 16 - 512 : 80;
  const maxX = g.mapMode === 'boundless' ? minX + 1024 : 1520;
  const maxY = g.mapMode === 'boundless' ? minY + 1024 : 1520;
  for (let y = minY; y < maxY; y += 32) for (let x = minX; x < maxX; x += 32) {
    // House wells belong to the outdoor courtyard/grounds.
    if (g.generatedEnvironment === 'house' && (g.house?.floors || []).some(r =>
      x > r.x - 50 && y > r.y - 50 && x < r.x + r.w + 50 && y < r.y + r.h + 50)) continue;
    candidates.push({x, y});
  }
  candidates.sort((a, b) => Math.abs(distance(a, focus) - 220) - Math.abs(distance(b, focus) - 220));
  if (!spot) spot = candidates.find(p => validWellSpawn(g, p));
  if (!spot) {g.message?.('There is no clear ground for the old well.'); return null;}
  const id = 'old-well-' + g.nextId++;
  const d = {id, oldWell: true, persistent: true, autoEnter: false, owner: null,
    closing: null, entryReady: [], x: spot.x, y: spot.y, sourceEnvironment: g.generatedEnvironment,
    well: generateWellTunnels(hash(g.seed, spot.x, spot.y))};
  g.portals.push(d);
  g.reveal = {x: d.x, y: d.y, life: 3};
  g.message?.('The old well — investigate the rope and bucket.');
  g.persist?.();
  return d;
}
/** Call after restore, or before adventure updates. Never refills an opened chest. */
export function ensureOldWells(g) {
  for (const d of (g.portals || []).filter(d => d.oldWell)) {
    d.closing = null; d.autoEnter = false; d.persistent = true; d.entryReady ||= [];
    d.well ||= (d.mausoleum ? generateMausoleumCrypt : generateWellTunnels)(hash(g.seed, d.x, d.y));
    d.well.bolts ||= []; d.well.drops ||= []; d.well.explored ||= [];
    if (!d.well.explored.length) revealWell(d.well, d.well.exit.x, d.well.exit.y);
    if (d.mausoleum){d.well.hazards ||= [];upgradeCryptWorld(d.well,g.players.filter(p=>p.room===d.id));}
    for (const p of g.players.filter(p => p.room === d.id)) {
      if(d.mausoleum)p.nativeCryptActive=true;
      p.wellReturn ||= {portalId: d.id, x: p.x, y: p.y, environment: d.sourceEnvironment};
      if (!arrivalGuarded.has(p)) {p.wellExitArmed = false; arrivalGuarded.add(p);}
      if (wellTunnelBlocked(d.well, p.roomX, p.roomY)) {
        const entry = wellArrival(d.well);
        Object.assign(p, {roomX: entry.x, roomY: entry.y, wellExitArmed: false});
      }
    }
  }
}
import {requestPartyTravel} from './party-travel.mjs';
export function enterOldWell(g, p, d, agreed=false) {
  const reach=d?.mausoleum?64:74;
  if (!d?.oldWell || !g.portals.includes(d) || p.room || p.ui || p.hp <= 0 || distance(p, d) > reach) return false;
  if(!agreed&&requestPartyTravel(g,p,'well:'+d.id,'enter the underground passage',party=>{
    for(const [i,q] of party.entries()){q.x=d.x+i*13;q.y=d.y;enterOldWell(g,q,d,true);q.roomX+=i*12;}
  }))return true;
  ensureOldWells(g);
  p.wellReturn = {portalId: d.id, x: p.x, y: p.y, environment: g.generatedEnvironment};
  const entry = wellArrival(d.well);
  p.nativeCryptActive=!!d.mausoleum;
  if(!d.mausoleum)spellTransition(g,p);
  p.room = d.id; p.roomX = entry.x; p.roomY = entry.y;p.wellExitArmed=false;if(d.mausoleum){p.cryptSafePosition={x:entry.x,y:entry.y};delete p.cryptPitFall;}
  arrivalGuarded.add(p); revealWell(d.well, entry.x, entry.y);
  p.roomMoving = false; p.roomStep = 0; p.charge = 0; p.ui = null;
  Object.assign(p,{jumpHeight:0,jumpVelocity:0,dashTime:0,wingHover:false,attack:0});
  p.interactTime = 0; p.interactUsed = true; p.consumeInput = true;
  p.wellAttackCooldown = 0;
  for (const pet of [p.hunterPet, p.ritualPet].filter(a => a?.spiritGhost))
    Object.assign(pet, {room: d.id, roomX: p.roomX + 12, roomY: p.roomY + 8});
  p.previousInput = {...p.previousInput, interact: true};
  if (d.mausoleum) p.previousInput.use = true;
  g.message?.(d.mausoleum ? CRYPT_TITLE + '. Follow the candles; the entrance stairs lead home.' :
    WELL_TITLE + '. Follow the tunnels; the rope leads home.');
  if(d.mausoleum)spellTransition(g,p,{sound:'stairsDown'});else g.onSound?.('doorOpen', p); g.persist?.();
  return true;
}
export function interactOldWell(g, p) {
  if (p.room || p.ui || p.hp <= 0) return false;
  const d = (g.portals || []).filter(d => d.oldWell && distance(p, d) <= (d.mausoleum?64:74))
    .sort((a, b) => distance(p, a) - distance(p, b))[0];
  return !!d && enterOldWell(g, p, d);
}
export function leaveOldWell(g, p, agreed=false) {
  const d = wellForPlayer(g, p); if (!d) return false;
  const stairs=!!d.mausoleum&&p.hp>0;
  if(!agreed&&requestPartyTravel(g,p,'leave-well:'+d.id,'return from the underground passage',party=>{for(const q of party)leaveOldWell(g,q,true);}))return true;
  const anchor = p.wellReturn?.portalId === d.id ? p.wellReturn : {x: d.x, y: d.y + 50};
  const candidates = [anchor, {x: d.x, y: d.y + 50}];
  for (let radius = 48; radius <= 112; radius += 16) for (let n = 0; n < 12; n++)
    candidates.push({x: d.x + Math.cos(n * Math.PI / 6) * radius, y: d.y + Math.sin(n * Math.PI / 6) * radius});
  const spot = candidates.find(a => surfaceClear(g, a.x, a.y, 10, d) &&
    Math.hypot(a.x - d.x, a.y - d.y) >= 36 && !oldWellBlocked(g, a.x, a.y, 10, d));
  if (!spot) {g.message?.(d.mausoleum ? 'The mausoleum stairs are obstructed above.' : 'The rope landing is obstructed. Clear the ground above before climbing.'); return false;}
  delete p.nativeCryptActive;
  if(!stairs)spellTransition(g,p);
  p.room = null; p.ui = null; p.x = spot.x; p.y = spot.y;
  p.roomMoving = false; p.charge = 0; p.consumeInput = true;
  Object.assign(p,{jumpHeight:0,jumpVelocity:0,dashTime:0,wingHover:false,attack:0});
  p.interactTime = 0; p.interactUsed = true; p.invuln = Math.max(p.invuln || 0, 1.2);
  p.previousInput = {...p.previousInput, interact: true};
  if (d.mausoleum) p.previousInput.use = true;
  delete p.wellReturn; delete p.wellAttackCooldown;delete p.wellExitArmed;if(!stairs)g.onSound?.('portal',p);
  arrivalGuarded.delete(p);
  d.entryReady = d.entryReady.filter(id => id !== p.id); d.closing = null;
  for (const pet of [p.hunterPet, p.ritualPet].filter(a => a?.spiritGhost))
    Object.assign(pet, {room: null, x: p.x, y: p.y});
  g.message?.('You climb back to the ' + (d.mausoleum ? 'graveyard.' : d.sourceEnvironment === 'house' ? 'house grounds.' : 'forest.'));
  if(stairs)spellTransition(g,p,{sound:'stairsUp'});else g.onSound?.('doorClose', p); g.persist?.();
  return true;
}
export function lootOldWellChest(g, p) {
  const d = wellForPlayer(g, p);
  if (!d || p.hp <= 0 || distance(roomPoint(p), d.well.chest) > 38) return false;
  const chest = d.well.chest;
  if(!chest.opened){const entry=trialState(g).entries.findLast(t=>!t.complete&&t.kind===(d.mausoleum?'mausoleum':'old_well'));if(entry)finishDiscovery(g,entry.name);}
  chest.opened = true;
  g.openInventory(p, 'old-well');
  Object.assign(p.ui, {panel: 'chest', loot: true, index: Math.max(0, chest.items.findIndex(Boolean))});
  g.message?.(chest.items.some(Boolean) ? (d.mausoleum ? 'The lantern treasure chest opened.' : 'The old well treasure chest opened.') : 'The chest is empty.');
  g.persist?.(); return true;
}

function hitWellEnemy(g, s, e, damage, p) {
  if (s.theme === 'mausoleum') {hitCryptEnemy(g, s, e, damage, p); return;}
  if (e.hp <= 0) return;
  e.hp = Math.max(0, e.hp - damage); e.hit = .18; e.state = e.hp ? 'hunt' : 'defeated';
  if (!e.hp) {
    e.killedBy = p.id;
    s.drops.push({id: e.id + '-drop', x: e.x, y: e.y, type: e.kind === 'spider' ? 'relic_dust' : 'magic_essence', qty: 1,source:'Enemy drop'});
    g.persist?.();
  }
  g.onSound?.('hit', p);
}
function attackInWell(g, p, s, input, charge = 0, slot = 'hand1') {
  if(!ITEMS[p.equipment?.[slot]]?.magic)frightenRoomLootScavengers(g,p);
  if(catchChocolateFrog(g,p))return;
  const weapon = ITEMS[p.equipment?.[slot]];
  if (weapon?.utility) return;
  if(!weapon?.ranged&&!weapon?.magic)lockMeleeFacing(p);
  const aimX=p.faceX||0,aimY=p.faceY??1,len=Math.hypot(aimX,aimY)||1;
  // Support magic must never fall through to the damaging bolt/melee branch.
  // Mana, halo modifiers, cast healing and bolt strength belong to the helper.
  if (weapon?.healing) {
    p.wellAttackCooldown = .38;
    const bolt = createRoomHealingBolt(g, p, charge, slot,
      {origin: roomPoint(p), aim: {x: aimX, y: aimY}});
    if (bolt) {s.bolts.push(bolt); p.attack = .28;}
    return;
  }
  const damage = ((Math.max(8, weapon?.damage || 12)+(weapon?.magic?stat(p,'spellDamage'):0)) * (weapon?.magic ? 1 + clamp(charge / 1.2, 0, 1) * .5 : 1) + stat(p, 'damageBonus'))*(weapon?.magic?phylacteryBonus(p):1);
  p.wellAttackCooldown = .38; p.attack = .28;
  if (weapon?.ranged || weapon?.magic) {
    if ((weapon.base === 'bow' || p.equipment.hand1 === 'bow') && !take(p.inventory, 'arrow')) {
      g.message?.('You need an arrow.'); return;
    }
    if (weapon.magic) {
      const cost = weapon.manaCost || 8;
      if ((p.mana || 0) < cost) {g.message?.('Not enough mana.'); return;}
      p.mana -= cost;
    }
    s.bolts.push({x: p.roomX, y: p.roomY - 4, vx: aimX / len * 170, vy: aimY / len * 170,
      life: 1.1, damage, owner: p.id, room: p.room, slot, magic: !!weapon.magic, visualScale:weapon?.magic?phylacteryBonus(p):1,patronusWand:isPatronusWand(p.equipment?.[slot])});
  } else for (const e of s.enemies) {
    const from={...roomPoint(p),faceX:aimX/len,faceY:aimY/len};
    if (e.hp > 0 && (s.theme !== 'mausoleum' || cryptEnemyCanBeHit(e)) && meleeCanHit(from,e,meleeProfile(p),point=>tunnelSight(s,from,point))) {
      hitWellEnemy(g, s, e, damage, p);
      if (s.theme === 'mausoleum' && e.hp > 0 && weapon?.meleeBurn) {
        ignite(e, weapon.meleeBurn.duration, weapon.meleeBurn.damage); e.burnOwner = p.id;
        g.persist?.();
      }
    }
  }
  g.onSound?.('swing', p);
}
export function oldWellRoomStep(g, p, input, dt) {
  const d = wellForPlayer(g, p); if (!d) return false;
  if (p.hp <= 0) {leaveOldWell(g, p); return true;}
  if (p.ui) return true;
  const s = d.well, edge = key => input[key] && !p.previousInput?.[key];
  if(d.mausoleum){
    if(!input.interact&&!input.use)p.wellExitArmed=true;
    revealWell(s,p.roomX,p.roomY);
    if(edge('interact')||edge('use')){
      if(!edge('loot')&&!p.cryptPitFall&&collectRoomLoot(g,p,s.drops,nearbyWellLoot(s,p,65)))return true;
      if(p.wellExitArmed!==false&&distance(roomPoint(p),s.exit)<36){leaveOldWell(g,p);return true;}
      const gate=(s.gates||[]).find(a=>distance(roomPoint(p),a)<(s.tile||16)*2);if(gate){const occupied=gate.opened&&(g.players||[]).some(q=>q.room===d.id&&Math.abs(q.roomX-gate.x)<(s.tile||16)*1.3+10&&Math.abs(q.roomY-gate.y)<(s.tile||16)*.25+10);if(occupied){g.message?.('Step clear of the doorway first.');return true;}gate.opened=!gate.opened;g.message?.(gate.opened?'Crypt door opened.':'Crypt door closed.');g.onSound?.('doorOpen',p);g.persist?.();}
      else if(distance(roomPoint(p),s.chest)<38)lootOldWellChest(g,p);else wakeMausoleumBoss(g,p,d);
    }
    return true;
  }

  if(!input.interact && (!d.mausoleum || !input.use))p.wellExitArmed=true;
  dt = clamp(Number(dt) || 0, 0, .2);
  p.wellAttackCooldown = Math.max(0, (p.wellAttackCooldown || 0) - dt);
  const bodies=roomContacts(g,p,d.id,s.enemies);
  relieveRoomOverlap(g,p,bodies,(x,y)=>wellTunnelBlocked(s,x,y),dt);
  const a = roomPoint(p), ix = clamp(input.x || 0, -1, 1), iy = clamp(input.y || 0, -1, 1), norm = Math.max(1, Math.hypot(ix, iy));
  const speed=133*(p.field?.boon==='scout'?1.12:1)*(1+stat(p,'speedBonus'));
  const moved = moveInTunnels(s, a, ix / norm * speed * dt, iy / norm * speed * dt,6,bodies);
  p.roomX = a.x; p.roomY = a.y; p.roomMoving = moved > 0; p.roomStep = (p.roomStep || 0) + moved * .13;
  p.walking=moved>0&&Math.hypot(ix,iy)<.6;
  updateAimFacing(p,{...input,x:moved?ix/norm:0,y:moved?iy/norm:0});
  p.blocking = !!(input.block||input.holdPosition) && !!equippedShield(p);
  revealWell(s, p.roomX, p.roomY);
  // World Attack casts every equipped magic hand on release. Offhand is an
  // inventory/equip action, not a second combat button; use the same routing.
  const magicSlots = ['hand1', 'hand2'].filter(slot => ITEMS[p.equipment?.[slot]]?.magic);
  if (magicSlots.length) {
    if (input.attack) p.charge = Math.min(1.2, (p.charge || 0) + dt);
    else if (p.previousInput?.attack && p.charge > 0) {
      if (!p.wellAttackCooldown) for (const slot of magicSlots) attackInWell(g, p, s, input, p.charge, slot);
      p.charge = 0;
    }
  } else if (edge('attack') && !p.wellAttackCooldown) attackInWell(g, p, s, input);
  if (edge('potion')) g.usePotion?.(p);
  if((edge('interact')||edge('loot'))&&collectRoomLoot(g,p,s.drops,nearbyWellLoot(s,p)))return true;
  if (edge('interact')) {
    if (p.wellExitArmed!==false&&distance(a, s.exit) < 36) {leaveOldWell(g, p); return true;}
    if (distance(a, s.chest) < 38) lootOldWellChest(g, p);
  }
  for (const drop of [...s.drops]) if (!drop.manualPickup&&distance(a, drop) < 20) collectRoomLoot(g,p,s.drops,drop);
  for (const pet of [p.hunterPet, p.ritualPet].filter(a => a?.spiritGhost))
    Object.assign(pet, {room: d.id, roomX: p.roomX + 12, roomY: p.roomY + 8});
  return true;
}
function tunnelWaypoint(s, from, to) {
  if (tunnelSight(s, from, to)) return to;
  const start = tileIndex(s, Math.floor(from.x / (s.tile||WELL_TILE)), Math.floor(from.y / (s.tile||WELL_TILE)));
  const goal = tileIndex(s, Math.floor(to.x / (s.tile||WELL_TILE)), Math.floor(to.y / (s.tile||WELL_TILE)));
  const queue = [goal], previous = new Map([[goal, null]]);
  for (let i = 0; i < queue.length && !previous.has(start); i++) {
    const n = queue[i], x = n % s.width, y = Math.floor(n / s.width);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, next = tileIndex(s, nx, ny);
      if (nx < 0 || ny < 0 || nx >= s.width || ny >= s.height || !s.tiles[next] || previous.has(next)) continue;
      previous.set(next, n); queue.push(next);
    }
  }
  const next = previous.get(start);
  const tile=s.tile||WELL_TILE;
  return next == null ? from : {x: next % s.width * tile + tile/2, y: Math.floor(next / s.width) * tile + tile/2};
}
/** One tick per game frame, independent of how many players have a room panel. */
export function tickOldWells(g, dt, inputs={}) {
  ensureOldWells(g); dt = clamp(Number(dt) || 0, 0, .2);
  for (const d of (g.portals || []).filter(d => d.oldWell)) {
    for (const p of g.players.filter(p => p.room === d.id && p.hp <= 0)) leaveOldWell(g, p);
    const occupants = g.players.filter(p => p.room === d.id && p.hp > 0);
    if (!occupants.length) continue;
    const s = d.well;
    if(d.mausoleum){
      tickCryptWorld(g,d,occupants,inputs,dt);
      const all=s.enemies,boss=all.find(e=>e.kind===CRYPT_BOSS_KIND);
      if(boss){s.enemies=[boss];try{tickMausoleumCrypt(g,d,occupants,dt,{move:moveInTunnels,sight:tunnelSight,waypoint:tunnelWaypoint,blocked:wellTunnelBlocked,leave:leaveOldWell});}finally{s.enemies=all;}}
      continue;
    }
    for (const b of s.bolts) {
      if (b.healing) b.damage = 0;
      b.life -= dt; b.age = (b.age || 0) + dt;
      const speed = Math.hypot(b.vx, b.vy);
      if (!Number.isFinite(speed) || speed <= 0) {b.life = 0; continue;}
      b.remaining ??= speed * Math.max(0, b.life + dt);
      const steps = Math.max(1, Math.ceil(speed * dt / 4));
      for (let n = 0; n < steps && b.life > 0; n++) {
        const move = Math.min(speed * dt / steps, b.remaining);
        b.x += b.vx / speed * move; b.y += b.vy / speed * move; b.remaining -= move;
        if (wellTunnelBlocked(s, b.x, b.y, b.healing ? (b.size || 6) / 2 : 1)) {
          b.life = 0; if (b.healing) finishMagicBolt(g, b, true); break;
        }
        if (b.healing) {
          const target = spellHealingTargets(g, b).find(a => a.room === d.id &&
            distance(spellHealingPoint(a), b) < 16 + (b.size || 6) / 2);
          if (target && hitHealingBolt(g, b, target)) {b.life = 0; finishMagicBolt(g, b, true);}
          if (b.remaining <= 0) b.life = 0;
          continue;
        }
        const e = s.enemies.find(e => e.hp > 0 && (s.theme !== 'mausoleum' || cryptEnemyCanBeHit(e)) && distance(e, b) < 13);
        if (e) {
          const p=g.players.find(p=>p.id===b.owner&&p.room===d.id);
          if(p){
            if(b.patronusWand)patronusOnWandHit(g,p,e);
            hitWellEnemy(g,s,e,b.damage,p);
          }
          b.life=0;
        }
        if (b.remaining <= 0) b.life = 0;
      }
      if (b.healing && b.life <= 0) finishMagicBolt(g, b, false);
    }
    s.bolts = s.bolts.filter(b => b.life > 0);
    tickRoomPatronuses(g,d.id,dt,s.enemies,(from,to)=>tunnelSight(s,from,to),(target,owner)=>hitWellEnemy(g,s,target,17,owner));
    if (d.mausoleum) {
      tickMausoleumCrypt(g, d, occupants, dt,
        {move: moveInTunnels, sight: tunnelSight, waypoint: tunnelWaypoint, blocked: wellTunnelBlocked, leave: leaveOldWell});
      continue;
    }
    for (const e of s.enemies) {
      e.hit = Math.max(0, (e.hit || 0) - dt); e.attack = Math.max(0, (e.attack || 0) - dt);
      e.cooldown = Math.max(0, e.cooldown - dt); e.moving = false;
      if (e.hp <= 0) continue;
      const p = occupants.filter(p => p.hp > 0 && p.room === d.id && distance(roomPoint(p), s.exit) > 52)
        .sort((a, b) => distance(roomPoint(a), e) - distance(roomPoint(b), e))[0];
      if (!p || distance(roomPoint(p), e) > 150) {e.state = 'idle'; continue;}
      const target = roomPoint(p), goal = tunnelWaypoint(s, e, target), len = distance(e, goal) || 1;
      e.faceX = (goal.x - e.x) / len; e.faceY = (goal.y - e.y) / len;
      if (distance(e, target) > 17) {
        const moved = moveInTunnels(s, e, e.faceX * Math.min(len, e.speed * dt), e.faceY * Math.min(len, e.speed * dt), 5,roomContacts(g,e,d.id,s.enemies));
        e.moving = moved > 0; e.step += moved * .13;
      }
      if (distance(e, target) < 23 && e.cooldown <= 0 && tunnelSight(s, e, target)) {
        if (e.state !== 'windup') {e.state = 'windup'; e.attack = .45;}
        else if (e.attack <= 0) {
          e.cooldown = 1.3; e.state = 'hunt';
          if (!(p.invuln > 0) && !p.invincible && p.fate!=='ghost') {
            const difficulty=p.hardcore?'wild':g.difficulty;
            if(g.shieldBlocks?.(p,e))continue;
            const damage=mitigatedHit(e.damage,stat(p,'armor'),difficulty)*(1-stat(p,'shieldReduction'));
            if(e.kind==='zombie')applyZombieBite(p,difficulty);
            p.hp=Math.max(0,p.hp-damage);
    if(p.hp===0)p.deathFall=deathDirection(p,e);resolveHardcoreDeath(g,p);
            p.invuln = .7; p.hit = .2; g.onSound?.('hit', p);
          }
          if (p.hp <= 0) leaveOldWell(g, p);
        }
      } else if (e.state !== 'windup') e.state = 'hunt';
    }
  }
}

// Native pixel art: every rock, light ring, plank and rope is drawn on canvas.
function rect(c, x, y, w, h, color) {c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h);}
function pixelDisc(c, x, y, rx, ry, color) {
  for (let row = -ry; row <= ry; row += 2) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - row * row / (ry * ry))));
    rect(c, x - half, y + row, half * 2, 2, color);
  }
}
function bucket(c, x, y) {
  rect(c, x - 5, y - 9, 10, 10, '#33271d'); rect(c, x - 4, y - 8, 8, 7, '#9d7650');
  rect(c, x - 5, y - 8, 10, 2, '#c4ad7e'); rect(c, x - 5, y - 2, 10, 2, '#746957');
  rect(c, x - 3, y - 12, 6, 1, '#c9b790'); rect(c, x - 4, y - 11, 1, 3, '#c9b790');
  rect(c, x + 3, y - 11, 1, 3, '#c9b790');
}
export function drawOldWell(c, d, time = 0) {
  if (d.mausoleum) {drawMausoleumEntrance(c, d, time); return;}
  c.save(); c.translate(Math.round(d.x), Math.round(d.y)); c.imageSmoothingEnabled = false;
  pixelDisc(c, 0, 4, 34, 17, '#1a211c');
  if (drawSpriteStackProp(c, 'old_well', 0, 0, time)) {
    bucket(c, 35, 12);
    c.restore();
    return;
  }
  pixelDisc(c, 0, -2, 29, 22, '#50534a'); pixelDisc(c, 0, -10, 29, 16, '#9c9b7e');
  pixelDisc(c, 0, -10, 21, 11, '#272e28'); pixelDisc(c, 0, -8, 16, 7, '#101b1b');
  for (let x = -24; x <= 24; x += 12) {rect(c, x, 1, 1, 13, '#353d35'); rect(c, x + 2, 2, 7, 2, '#757d62');}
  rect(c, -27, -51, 5, 49, '#453826'); rect(c, -25, -49, 2, 45, '#9d8256');
  rect(c, 22, -51, 5, 49, '#453826'); rect(c, 23, -49, 2, 45, '#9d8256');
  rect(c, -30, -54, 60, 7, '#57412d'); rect(c, -29, -54, 57, 2, '#bd9861');
  rect(c, -6, -48, 13, 8, '#765634'); rect(c, -4, -48, 2, 8, '#d2b47a');
  const sway = Math.round(Math.sin(time * .8) * 1);
  for (let y = -40; y < -9; y += 3) rect(c, sway, y, 2, 3, y % 2 ? '#ad8c54' : '#e0c38a');
  bucket(c, 35, 12);
  rect(c, -23, 5, 8, 3, '#637c47'); rect(c, 15, 11, 7, 3, '#637c47');
  c.restore();
}
export function drawOldWells(c, g) {
  for (const d of (g.portals || []).filter(d => d.oldWell)) {
    drawOldWell(c, d, g.time);
    c.save(); c.fillStyle = '#ffe7a9'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center';
    c.fillText(d.mausoleum ? 'MAUSOLEUM' : 'OLD WELL', d.x, d.y - 64);
    if (g.players.some(p => !p.room && p.hp > 0 && distance(p, d) <= 74 && !p.ui)) {
      const interact = g.controlLabels?.interact || 'E / Y';
      c.font = 'bold 7px sans-serif';
      c.fillText(d.mausoleum ? `${interact} · ENTER` : `${interact} · INVESTIGATE`, d.x, d.y - 75);
    }
    c.restore();
  }
}
function shaftFloorLight(c, exit, size, openAt) {
  c.save(); c.beginPath();
  for(let ty=Math.floor((exit.y-42)/size);ty<=Math.floor((exit.y+42)/size);ty++)
    for(let tx=Math.floor((exit.x-54)/size);tx<=Math.floor((exit.x+54)/size);tx++)
      if(openAt(tx,ty))c.rect(tx*size,ty*size,size,size);
  c.clip();
  for(let r=54;r>=2;r-=2){
    const shift=Math.round((54-r)*.12);
    pixelDisc(c,exit.x+shift,exit.y-Math.round(shift/2),r,Math.round(r*.78),r>38?'#d5ab7105':'#ffe9b50b');
  }
  c.restore();
}
function shaft(c, exit, time) {
  // Falling dust, rope and the lowered bucket sit above the floor light.
  for (let y = -80; y < 14; y += 3) {
    rect(c, exit.x + 5, exit.y + y, 2, 3, y % 2 ? '#7e653c' : '#b79b63');
    if (y % 9 === 0) rect(c, exit.x + 4, exit.y + y, 4, 1, '#e1bd7d');
  }
  bucket(c, exit.x + 6, exit.y + 22);
  for (let n = 0; n < 9; n++) {
    const x = exit.x - 22 + hash(n, 1, 2) % 44, y = exit.y - 30 + ((time * 8 + n * 7) % 58);
    rect(c, x, y, 1, 1, '#e4dba9');
  }
}
function drawCaveCreature(c, e, time) {
  c.save(); c.translate(Math.round(e.x), Math.round(e.y));
  if (e.kind === 'spider') {
    for (const side of [-1, 1]) for (let n = 0; n < 4; n++) {
      const y = -5 + n * 3, swing = e.moving ? Math.round(Math.sin(time * 10 + n * Math.PI) * 2) : 0;
      rect(c, side < 0 ? -12 : 5, y + swing, 7, 2, '#62646a');
      rect(c, side < 0 ? -13 : 11, y + 1 + swing, 2, 4, '#2d303b');
    }
    pixelDisc(c, 0, -2, 7, 6, e.hit > 0 ? '#b2a2a0' : '#202630');
    rect(c, -4, -5, 8, 5, '#43444d'); rect(c, -3, -4, 2, 1, '#db7655'); rect(c, 2, -4, 2, 1, '#db7655');
  } else {
    const flap = Math.round(Math.sin(time * 13) * 4);
    for (const side of [-1, 1]) for (let n = 0; n < 4; n++)
      rect(c, side < 0 ? -14 + n * 3 : 3 + n * 3, -10 + n * 2 + flap, 4, 6 - n, '#676078');
    rect(c, -3, -12, 6, 11, e.hit > 0 ? '#b2a2a0' : '#312d40');
    rect(c, -4, -15, 2, 5, '#b69b99'); rect(c, 2, -15, 2, 5, '#b69b99');
    rect(c, -2, -10, 1, 1, '#ecb071'); rect(c, 1, -10, 1, 1, '#ecb071');
  }
  if (e.state === 'windup') {rect(c, -9, -21, 18, 2, '#e99a64');}
  c.restore();
}
export function wellRoomCamera(p, s, view=WELL_VIEW) {
  p=view.focus||p;
  const w=view.width/(view.zoom||1),h=(view.height-view.top-view.bottom)/(view.zoom||1);
  return {x: Math.round(clamp(p.roomX - w/2, 0, Math.max(0,s.width * (s.tile||WELL_TILE)-w))),
    y: Math.round(clamp(p.roomY - h/2, 0, Math.max(0,s.height * (s.tile||WELL_TILE)-h)))};
}
export function wellRoomAnimator(animator){
  return animator && {
    draw:(c,a,t,size)=>animator.draw(c,a,t,size*.5),
    drawPlayerShadow:(c,a,t,size)=>animator.drawPlayerShadow?.(c,a,t,size*.5),
  };
}

export function drawOldWellRoom(c, g, p, animator = null, view=WELL_VIEW) {
  const d = wellForPlayer(g, p); if (!d) return false;
  const s = d.well;
  if(!d.mausoleum&&!view.editor){view={...view,zoom:(view.zoom||1)*2};animator=wellRoomAnimator(animator);}
  const camera = wellRoomCamera(p, s,view), known = new Set(s.explored),{width:w,height:h,top,bottom,zoom=1}=view,worldW=w/zoom,worldH=(h-top-bottom)/zoom;
  if (d.mausoleum) return drawMausoleumRoom(c, g, p, d, camera, animator,view);
  c.save(); c.imageSmoothingEnabled = false;
  rect(c, 0, 0, w, h, '#101218');
  c.save(); c.beginPath(); c.rect(0, top, w, h-top-bottom); c.clip(); c.translate(0,top);c.scale(zoom,zoom);c.translate(-camera.x,-camera.y);
  const size=s.tile||WELL_TILE;
  const openAt=(tx,ty)=>tx>=0&&ty>=0&&tx<s.width&&ty<s.height&&!!s.tiles[tileIndex(s,tx,ty)];
  const playerPoint=roomPoint(p);
  const visibleAt=(tx,ty)=>known.has(tileIndex(s,tx,ty))||distance({x:(tx+.5)*size,y:(ty+.5)*size},playerPoint)<=88;
  for(let ty=Math.floor(camera.y/size);ty<=Math.min(s.height-1,Math.ceil((camera.y+worldH)/size));ty++)
    for(let tx=Math.floor(camera.x/size);tx<=Math.min(s.width-1,Math.ceil((camera.x+worldW)/size));tx++){
      const index=tileIndex(s,tx,ty),x=tx*size,y=ty*size;
      if(!visibleAt(tx,ty))continue;
      if (s.tiles[index]) {
        drawCaveFloorCell(c,x,y,size,s.seed,tx,ty,caveFloorEdges(tx,ty,openAt),'well');
      } else {
        drawCaveWallCell(c,x,y,size,caveEdgeMask(tx,ty,openAt),s.seed,tx,ty,'well');
      }
    }
  shaftFloorLight(c,s.exit,size,(tx,ty)=>openAt(tx,ty)&&visibleAt(tx,ty));
  // Roots, native crystals and silk in their respective chambers.
  if(s.decorations)drawDungeonDecor(c,[...s.decorations,...s.candles.map(p=>({...p,role:'light'}))],g.time||0);
  else for (const r of s.rooms) {
    const x = r.x * 16 + 12, y = r.y * 16 + 8;
    if (r.name === 'BURIED VAULT') {
      // The vault's north-west edge is an open corridor. Grow crystals only
      // from the exposed stone lip, keeping the chest approach clear.
      for(let tx=r.x;tx<r.x+r.w;tx++){
        if(openAt(tx,r.y-1)||!openAt(tx,r.y))continue;
        const base=tx*size+size/2,foot=r.y*size+6+tx%3;
        rect(c,base-7,foot-2,14,4,'#29262c');
        for(const dx of tx%2?[-4,3,0]:[-3,0]){
          const h=dx===0?11+tx%3*3:dx<0?7:9;
          for(let i=0;i<h;i++){
            const u=base+dx+Math.round(i*dx/13),v=foot-i;
            const width=i>=h-2?1:2;
            rect(c,u-width,v,width*2+1,1,'#273b44');
            rect(c,u-width+1,v,width*2-1,1,i<h/3?'#426471':'#588c9a');
            if(i>h/2)rect(c,u-width+1,v,1,1,'#b7e4d7');
          }
        }
        rect(c,base-6,foot,5,2,'#514745');rect(c,base+2,foot-1,4,2,'#675851');
      }
      continue;
    }
    for (let n = 0; n < 5; n++) {
      rect(c, x + n * 21, y, 2, 9 + n % 3 * 4, '#756047');
      rect(c, x + n * 21 - 3, y + 8, 4, 2, '#9a7b50');
    }
    if (r.name === 'SILK HOLLOW') {
      c.strokeStyle = '#858a91'; c.lineWidth = 1;
      for (let n = 0; n < 5; n++) {c.beginPath(); c.moveTo(x, y); c.lineTo(x + n * 7, y + 32 - n * 5); c.stroke();}
    }
  }
  shaft(c, s.exit, g.time || 0);
  const ch = s.chest;
  rect(c, ch.x - 13, ch.y - 12, 26, 17, '#221f1d');
  rect(c, ch.x - 11, ch.y - 11, 22, 14, '#865b35');
  rect(c, ch.x - 12, ch.y - (ch.opened ? 22 : 13), 24, 6, '#c19456');
  rect(c, ch.x - 8, ch.y - 11, 2, 14, '#d2ba79'); rect(c, ch.x + 6, ch.y - 11, 2, 14, '#d2ba79');
  rect(c, ch.x - 2, ch.y - 6, 4, 4, '#edcf80');
  const scavengerView=roomScavengerView(g,p);
  for(const drop of s.drops)drawRoomLootItem(c,drop,drop.manualPickup?12:8,g.time,scavengerView);
  drawRoomScavengers(c,scavengerView,r=>known.has(tileIndex(s,Math.floor(r.x/16),Math.floor(r.y/16))));
  for (const e of s.enemies.filter(e => e.hp > 0)) if (known.has(tileIndex(s, Math.floor(e.x / 16), Math.floor(e.y / 16)))) {
    if(animator)paintRoomContact(c,e,creatureRenderSize(e.kind));
    if(animator)animator.draw(c,{...e,room:d.id},g.time||0,creatureRenderSize(e.kind));else drawCaveCreature(c,e,g.time||0);
  }
  if(animator)for(const a of activePatronuses(g,d.id)){paintRoomContact(c,a,40);animator.draw(c,a,g.time,40);}
  for (const b of s.bolts) {
    if (b.healing) drawMagicBolt(c, b);
    else rect(c, b.x - 2, b.y - 2, b.magic ? 4 : 5, 2, b.magic ? '#b9eadd' : '#e7c47d');
  }
  for (const q of g.players.filter(q => q.room === d.id)) {
    if(animator){
      const pose={...q,x:q.roomX,y:q.roomY,moving:q.roomMoving,step:q.roomStep};
      if(g.liveEditView?.shadows!==false)animator.drawPlayerShadow(c,pose,g.time,PLAYER_RENDER_SIZE);
      animator.draw(c,pose,g.time,PLAYER_RENDER_SIZE);
    }
    else {rect(c, q.roomX - 4, q.roomY - 14, 8, 12, q.color || '#87b8f2'); rect(c, q.roomX - 3, q.roomY - 19, 6, 6, '#e2bc88');}
    if (q.attack > 0) rect(c, q.roomX + (q.faceX || 1) * 12, q.roomY - 8 + (q.faceY || 0) * 10, 8, 2, '#edd7b0');
    for(const pet of [q.hunterPet,q.ritualPet].filter(pet=>pet?.room===d.id))
      drawHunterPet(c,{...pet,x:pet.roomX??q.roomX+24,y:pet.roomY??q.roomY+12},q,g.time,29);
  }
  drawRoomVillagerFollowers(c,g,d.id,animator,48);
  // Darken unseen cells last, including decorations and unrevealed treasure.
  for (let ty = 0; ty < s.height; ty++) for (let tx = 0; tx < s.width; tx++)
    if (!known.has(tileIndex(s, tx, ty))) rect(c, tx * 16, ty * 16, 16, 16, '#101218');
  drawRoomSpellEffects(c, g, d.id);
  c.restore();
  c.textAlign = 'center'; c.font = 'bold 11px sans-serif'; c.fillStyle = '#eddbb3'; c.fillText(WELL_TITLE, w/2, 15);
  c.font = '9px sans-serif'; c.fillStyle = '#c7b68c';
  const key=actionInputLabel(g,p,"interact");
  const prompt = roomLootPrompt(g,p,nearbyWellLoot(s,p)) || (distance(roomPoint(p), s.exit) < 36 ? key+' · Climb rope' :
    distance(roomPoint(p), ch) < 38 ? (ch.items.some(Boolean)?key+' · Open chest':'Empty chest') :
    '');
  if(prompt)drawRoomInteraction(c,p,prompt,camera,view);
  else c.fillText('Explore the tunnels · Attack spiders and bats',w/2,h-9);
  // Shared exploration, separate camera for every co-op room panel.
  for (const index of s.explored) if (s.tiles[index]) rect(c, w-46 + index % s.width, top+3 + Math.floor(index / s.width), 1, 1, '#8c876f');
  rect(c, w-46 + Math.floor(s.exit.x / 16), top+3 + Math.floor(s.exit.y / 16), 2, 2, '#f2df98');
  rect(c, w-46 + Math.floor(p.roomX / 16), top+3 + Math.floor(p.roomY / 16), 2, 2, p.color || '#87b8f2');
  c.restore(); return true;
}
