import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/core.mjs";
import { saveSession, restoreSession } from "../src/session.mjs";
import { activeLevelUp } from "../src/level-up.mjs";
import { snapshot } from "../src/rooms.mjs";
import { trainingPoints } from "../src/training-points.mjs";

test("Skeleton swords use a 2.5% fallback and veteran equipment uses the 5.5% tier", () => {
  let seed = 42;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const g = new Game(random),
    counts = {};
  g.dropXP = () => {};
  g.dropLoot = (_x, _y, _type, _qty, source) =>
    (counts[source] = (counts[source] || 0) + 1);
  const gear=()=> (counts["Skeleton drop"]||0)+(counts["Enemy equipment"]||0);
  for (let n = 0; n < 10000; n++){
    const before=gear();
    g.enemyLoot({ kind: "skeleton", id: n, x: 400, y: 400 });
    assert.ok(gear()-before<=1);
  }
  // In-game definitions give skeletons 85 HP and 20 damage (109 threat).
  assert.ok(counts["Skeleton drop"] > 180 && counts["Skeleton drop"] < 300);
  assert.ok(counts["Enemy equipment"] > 460 && counts["Enemy equipment"] < 640);
});

test("XP remains in collectible orbs, survives saving, ignores full bags and is awarded once", () => {
  const g = new Game(() => 0.99);
  g.addPlayer("keyboard");
  g.addPlayer("pad:0");
  g.start();
  g.enemyLoot({ kind: "skeleton", id: 901, x: 400, y: 400 });
  assert.equal(g.loot.length, 0);
  assert.equal(g.players[0].xp, 0);
  assert.equal(g.xpOrbs.length, 5);
  const loaded = restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  const p = loaded.players[0],
    orb = loaded.xpOrbs[0];
  p.inventory = Array.from({ length: 32 }, () => ({ type: "sword", qty: 1 }));
  Object.assign(p, { x: orb.x, y: orb.y, hp: 0 });
  loaded.time = 1;
  assert.equal(loaded.collectXP(p, orb), false);
  p.hp = 100;
  assert.equal(loaded.collectXP(p, orb), true);
  assert.ok(!loaded.effects.some(f=>f.gameplayFx==='xp'),'Ordinary pickups have no particle burst');
  for(const other of [...loaded.xpOrbs]){p.x=other.x;p.y=other.y;loaded.collectXP(p,other);}
  assert.equal(loaded.xpOrbs.length, 0);
  assert.equal(p.inventory.length, 32);
  assert.ok(loaded.players.every((p) => p.xp === 10));
  assert.equal(loaded.collectXP(p, orb), false);
  assert.ok(loaded.players.every((p) => p.xp === 10));
});

test("Collecting an XP shower can award multiple levels without losing value", () => {
  const g = new Game(() => 0.5),
    p = g.addPlayer("keyboard");
  g.start();
  g.dropXP(400, 400, 300);
  const orb = g.xpOrbs[0];
  Object.assign(p, { x: orb.x, y: orb.y });
  g.time = 1;
  for(const other of [...g.xpOrbs]){p.x=other.x;p.y=other.y;assert.ok(g.collectXP(p,other));}
  assert.equal(p.level, 4);
  assert.equal(p.xp, 0);
  assert.equal(p.levelUp.from, 1);
  assert.equal(p.levelUp.to, 4);
});

test("Party level-ups report each hero's earned points and only travel in active combat snapshots", () => {
  const g = new Game(() => .5);
  const a = g.addPlayer("keyboard"), b = g.addPlayer("pad:0");
  g.start();
  Object.assign(a, {level: 1, xp: 49});
  Object.assign(b, {level: 2, xp: 99});
  const aPoints = trainingPoints(a), bPoints = trainingPoints(b), sounds = [];
  g.onSound = cue => sounds.push(cue);
  g.time = 20;

  const award = amount => {
    const orb = {x: a.x, y: a.y, amount, readyAt: 0};
    g.xpOrbs.push(orb);
    assert.equal(g.collectXP(a, orb), true);
  };
  award(1);
  assert.deepEqual(a.levelUp, {at: 20, updatedAt: 20, from: 1, to: 2});
  assert.deepEqual(b.levelUp, {at: 20, updatedAt: 20, from: 2, to: 3});
  g.time = 20.2;
  award(100);
  assert.deepEqual(a.levelUp, {at: 20, updatedAt: 20.2, from: 1, to: 3});
  assert.equal(trainingPoints(a), aPoints + 2);
  assert.equal(trainingPoints(b), bPoints + 1);
  assert.ok(!sounds.includes("heal"));
  assert.deepEqual(snapshot(g, {combatPresentation: true}).players[0].levelUp, a.levelUp);
  assert.ok(saveSession(g).state.players.every(hero => !hero.levelUp));
  g.time = 22.1;
  assert.equal(activeLevelUp(a, g.time), null);
  assert.ok(snapshot(g, {combatPresentation: true}).players.every(hero => !hero.levelUp));
});
