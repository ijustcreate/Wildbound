import { alleyResidentsFor } from './diagon-residents.mjs';
import {brinebellActors,brinebellSheep} from './brinebell.mjs';
import { castleEditorRoutes, castleEditorNodes } from './wild-castle-residents.mjs';
import { CASTLE_INTERIOR_ORIGIN, castleInteriorBlocked, castleStory } from './wild-castle.mjs';
import { PIRATE_CREW } from './pirate-crew-data.mjs';
import {
  pirateShip,
  pirateShipPoint,
  pirateShipLocal,
  pirateShipBlocked,
  PIRATE_SHIP_LAYOUT,
} from './pirate-ship.mjs';

const crew = new Map(PIRATE_CREW.map((spec) => [spec.key, spec]));
export function routeTargets(game) {
  if (game.trainTest?.design?.activeRoom === 'diagon')
    return alleyResidentsFor(game)
      .filter((a) => !a.silent && a.targetPlace)
      .map((a) => ({
        id: a.id + ':' + a.targetPlace,
        label: a.name,
        x: a.x,
        y: a.y,
        actor: a,
      }));
  if (castleStory(game.trainTest?.design?.activeRoom)) return castleEditorRoutes(game);
  if (game.trainTest?.design?.activeRoom) return [];
  return [...brinebellActors(game),...brinebellSheep(game)].map(a=>({id:a.id,label:a.name||'Brinebell sheep',x:a.x,y:a.y,actor:a})).concat((game.trainTest?.pirateCrew?.actors || [])
    .filter((a) => a.hp > 0 && a.pirateRide && crew.has(a.pirateRole))
    .map((a) => ({
      id: a.pirateRole,
      label: a.name,
      x: a.x,
      y: a.y - (a.pirateVisualLift || 0),
      level: a.pirateRide.level,
    })));
}
export function unitRoute(game, id) {
  if(id.startsWith('brinebell')){const unit=routeTargets(game).find(a=>a.id===id);return game.trainTest?.liveBrinebellRoutes?.[id]||{nodes:unit?[{x:unit.x,y:unit.y,world:true}]:[]};}
  if (id.startsWith('alley-resident:')) {
    const unit = routeTargets(game).find((a) => a.id === id),
      base = unit?.actor.path?.length ? unit.actor.path : unit ? [unit] : [];
    return game.trainTest?.liveAlleyRoutes?.[id] || { nodes: base.map(({ x, y }) => ({ x, y, world: true })) };
  }
  if (id.startsWith('castle:'))
    return game.trainTest?.liveCastleRoutes?.[id] || { nodes: castleEditorNodes(game, id) };
  return game.trainTest?.liveCrewRoutes?.[id] || { nodes: crew.get(id)?.route || [] };
}
export function routeOverride(game, id) {
  return game.trainTest?.[routeStore(id)]?.[id] ?? null;
}
function routeStore(id) {
  return id.startsWith('brinebell') ? 'liveBrinebellRoutes' : id.startsWith('castle:')
    ? 'liveCastleRoutes'
    : id.startsWith('alley-resident:')
      ? 'liveAlleyRoutes'
      : 'liveCrewRoutes';
}
export function applyUnitRoute(game, id, value) {
  if (!game.trainTest) return false;
  if (value == null) {
    const records = game.trainTest[routeStore(id)];
    if (records) delete records[id];
    return true;
  }
  if (id.startsWith('alley-resident:')||id.startsWith('brinebell')) {
    if (
      !value.nodes?.length ||
      value.nodes.length > 256 ||
      !value.nodes.every((n) => n.world === true && Number.isFinite(n.x) && Number.isFinite(n.y))
    )
      return false;
    (game.trainTest[routeStore(id)] ??= {})[id] = structuredClone(value);
    return true;
  }
  if (id.startsWith('castle:')) {
    const story = Number(id.split(':')[2]);
    if (
      !game.trainTest ||
      !value?.nodes?.length ||
      value.nodes.length > 256 ||
      !value.nodes.every((n) => n.story === story && Number.isFinite(n.x) && Number.isFinite(n.y))
    )
      return false;
    (game.trainTest.liveCastleRoutes ??= {})[id] = structuredClone(value);
    return true;
  }
  if (
    !game.trainTest ||
    !crew.has(id) ||
    !value?.nodes?.length ||
    value.nodes.length > 256 ||
    !value.nodes.every(
      (n) => Number.isFinite(n.x) && Number.isFinite(n.y) && ['hold', 'deck', 'nest'].includes(n.level),
    )
  )
    return false;
  (game.trainTest.liveCrewRoutes ??= {})[id] = structuredClone(value);
  return true;
}
function lift(ship, node) {
  return (
    ship.z +
    (node.level === 'hold'
      ? PIRATE_SHIP_LAYOUT.holdZ
      : node.level === 'nest'
        ? PIRATE_SHIP_LAYOUT.nests.find((n) => n.id === node.nest)?.z || 0
        : PIRATE_SHIP_LAYOUT.deckZ)
  );
}
export function routeWorld(game, node) {
  if (node.world) return node;
  if (node.story) return { x: node.x + CASTLE_INTERIOR_ORIGIN.x, y: node.y + CASTLE_INTERIOR_ORIGIN.y };
  const ship = pirateShip(game),
    p = pirateShipPoint(ship, node.x, node.y);
  return { x: p.x, y: p.y - lift(ship, node) };
}
export function routeNode(game, point, source) {
  if (source.world) return game.blocked(point.x, point.y, 7) ? null : { ...point, world: true };
  if (source.story)
    return castleInteriorBlocked(source.story, point.x, point.y, 7)
      ? null
      : { story: source.story, x: point.x - CASTLE_INTERIOR_ORIGIN.x, y: point.y - CASTLE_INTERIOR_ORIGIN.y };
  const ship = pirateShip(game),
    world = { x: point.x, y: point.y + lift(ship, source) };
  const node = { ...source, ...pirateShipLocal(ship, world) };
  return pirateShipBlocked(game, world.x, world.y, 5, { pirateRide: { ...node, shipId: ship.id } })
    ? null
    : node;
}
