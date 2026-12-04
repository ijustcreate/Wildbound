import test from 'node:test';
import assert from 'node:assert/strict';
import { tickAlleyResidents } from '../src/diagon-residents.mjs';
import { tickCastleResidents } from '../src/wild-castle-residents.mjs';
import { applyUnitRoute, routeTargets, unitRoute, routeWorld, routeNode } from '../src/live-edit-routes.mjs';

test('an edited castle destination feeds resident pathfinding and can return to the scheduled destination', () => {
  const g = {
    time: 0,
    sky: { elapsed: 470 },
    players: [],
    trainTest: { design: { wildLands: true, activeRoom: 'castle-greyhaven-1' } },
  };
  const unit = routeTargets(g).find((t) => t.label === 'Merlin');
  const start = { x: unit.actor.x, y: unit.actor.y },
    base = unitRoute(g, unit.id).nodes.at(-1);
  const point = routeWorld(g, base);
  const destination = [-10, 10, -20, 20]
    .map((dx) => routeNode(g, { x: point.x + dx, y: point.y }, base))
    .find(Boolean);
  assert.ok(destination);
  assert.ok(applyUnitRoute(g, unit.id, { nodes: [destination] }));
  for (let i = 0; i < 60; i++) {
    g.time += 0.1;
    tickCastleResidents(g, 0.1);
  }
  assert.equal(unit.actor.x, destination.x);
  assert.equal(unit.actor.y, destination.y);
  assert.ok(applyUnitRoute(g, unit.id, null));
  for (let i = 0; i < 60; i++) {
    g.time += 0.1;
    tickCastleResidents(g, 0.1);
  }
  assert.deepEqual({ x: unit.actor.x, y: unit.actor.y }, start);
});

test('Diagon Alley follows edited world nodes and releases its schedule on undo', () => {
  const g = {
    time: 0,
    sky: { elapsed: 40 },
    players: [],
    blocked: () => false,
    trainTest: { time: 0, design: { wildLands: true, activeRoom: 'diagon' } },
  };
  const tick = () => {
    g.time += 0.1;
    g.trainTest.time = g.time;
    tickAlleyResidents(
      g,
      0.1,
      () => false,
      () => false,
    );
  };
  tick();
  const unit = routeTargets(g).find((t) => !t.actor.visitorCreature);
  const start = { x: unit.actor.x, y: unit.actor.y },
    end = { world: true, x: start.x + 10, y: start.y + 8 };
  assert.ok(applyUnitRoute(g, unit.id, { nodes: [{ world: true, x: start.x + 6, y: start.y }, end] }));
  for (let i = 0; i < 40; i++) tick();
  assert.deepEqual({ x: unit.actor.x, y: unit.actor.y }, { x: end.x, y: end.y });
  assert.ok(applyUnitRoute(g, unit.id, null));
  tick();
  assert.equal(unit.actor.editRoute, undefined);
});
