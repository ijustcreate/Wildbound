import test from "node:test";
import assert from "node:assert/strict";
import { Game, expeditionCameraTarget, EVENTS } from "../src/core.mjs";
import { saveSession, restoreSession } from "../src/session.mjs";
test("Opening keeps walking scale through dice and token movement, releasing at event spawn", () => {
  const g = new Game(() => 0.5);
  const p = g.addPlayer("keyboard");
  g.addPlayer("pad:0");
  g.start();
  const spawn=g.spawnEvent.bind(g);g.spawnEvent=()=>spawn(0);
  const before = expeditionCameraTarget(g, 720, 426);
  assert.equal(before.zoom, 1);
  assert.equal(before.x, 800);
  p.x = 200;
  p.y = 200;
  assert.deepEqual(expeditionCameraTarget(g, 720, 426), before);
  g.hitTable(p);
  const landing = g.roll.landingAt;
  for (let t = 0; t < landing - 0.1; t += 0.05) g.update(0.05);
  assert.equal(g.openingBoard, true);
  assert.deepEqual(expeditionCameraTarget(g, 720, 426), before);
  while (!g.roll.resolved) g.update(0.01);
  assert.equal(g.openingBoard, false);
  assert.ok(g.enemies.length);
  assert.ok(expeditionCameraTarget(g, 720, 426).zoom <= before.zoom);
  const loaded = restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  assert.equal(loaded.openingBoard, false);
  g.completeVictory();
  g.newExpedition();
  assert.equal(g.openingBoard, true);
  assert.deepEqual(expeditionCameraTarget(g, 720, 426), before);
});
test("Weather events also release the opening and six starting players can reach the table", () => {
  const g = new Game();
  for (let i = 0; i < 6; i++) {
    const p = g.addPlayer("pad:" + i);
    assert.ok(!g.blocked(p.x, p.y));
    assert.ok(g.canHitBoard(p));
  }
  g.start();
  g.spawnEvent(EVENTS.findIndex((e) => e.type === "monsoon"));
  assert.equal(g.openingBoard, false);
});

test("Generated tents leave all six board approaches open, including seed 27", () => {
  for (const seed of [27, 1, 14, 41, 74]) {
    let x = seed;
    const g = new Game(() => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
    assert.ok(g.scenery.some(prop => prop.kind === "wild_campsite"));
    for (let i = 0; i < 6; i++) {
      const p = g.addPlayer("pad:" + i);
      assert.equal(g.blocked(p.x, p.y), false, `seed ${seed} pad ${i}`);
      assert.ok(g.canHitBoard(p));
    }
  }
});
