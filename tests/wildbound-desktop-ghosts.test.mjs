import test from 'node:test';
import assert from 'node:assert/strict';
import { BACKPACK_SLOTS, ITEMS } from '../src/items.mjs';
import { DESKTOP_GHOST_MATERIALIZE, desktopGhostAt, desktopGhostFrame, hitDesktopGhost,
  tickDesktopGhosts } from '../src/wildbound-desktop-ghosts.mjs';
import { drawDesktopGhost, drawDesktopGhostLoot } from '../src/wildbound-desktop-ghost-art.mjs';
import { REAL_WORLD_PIXEL } from '../src/wildbound-desktop-items.mjs';

const displays = [{ x: -300, y: 0, width: 300, height: 400 }, { x: 0, y: 0, width: 500, height: 400 }];
const makeRun = (inventory = [], icons = []) => {
  const state = { x: 114, y: 160, faceX: 1, faceY: 0 };
  const player = { hp: 100, inventory };
  const calls = { saves: 0, sounds: [] };
  const game = { hurt(hero, amount) { hero.hp -= amount; }, persist() { calls.saves++; },
    onSound(cue) { calls.sounds.push(cue); } };
  return { state, player, game, calls, tick(count) {
    for (let frame = 0; frame < count; frame++) tickDesktopGhosts(game, player, state, { displays, icons }, .05);
  } };
};

test('Desktop ghosts emerge with a visible untargetable phase and drift into bite range', () => {
  const run = makeRun();
  run.tick(17);
  const [ghost] = desktopGhostFrame(run.state).ghosts;
  assert.ok(ghost && ghost.age < DESKTOP_GHOST_MATERIALIZE);
  assert.equal(desktopGhostAt(run.state, ghost.x, ghost.y), null);
  assert.equal(hitDesktopGhost(run.game, run.player, run.state, ghost, 100), false);
  run.tick(20);
  assert.equal(desktopGhostAt(run.state, ghost.x, ghost.y), ghost);
  assert.equal(desktopGhostAt(run.state, ghost.x + 15, ghost.y, 2), ghost);
  assert.equal(desktopGhostAt(run.state, ghost.x + 15, ghost.y), null);
  run.tick(100);
  assert.ok(run.player.hp < 100, 'an active desktop ghost can make contact');
  assert.ok(desktopGhostFrame(run.state).ghosts.length <= 3, 'spawns stay bounded');
});

test('Desktop ghost loot drops once, waits for space, and merges with an existing pixel stack', () => {
  const pack = Array.from({ length: BACKPACK_SLOTS }, () => ({ type: 'potion', qty: 1 }));
  const run = makeRun(pack);
  run.tick(39);
  const [ghost] = desktopGhostFrame(run.state).ghosts;
  const { game, player, state, calls } = run;
  assert.equal(ITEMS[REAL_WORLD_PIXEL].stack, 999);
  assert.equal(hitDesktopGhost(game, player, state, ghost, 10), true);
  assert.equal(desktopGhostFrame(state).ghostLoot.length, 0);
  assert.equal(hitDesktopGhost(game, player, state, ghost, 30), true);
  assert.equal(hitDesktopGhost(game, player, state, ghost, 30), false);
  Object.assign(state, { x: ghost.x, y: ghost.y + 8 });
  run.tick(12);
  assert.equal(desktopGhostFrame(state).ghosts.length, 0);
  assert.equal(desktopGhostFrame(state).ghostLoot.length, 1);
  assert.equal(calls.saves, 0);
  pack[5] = { type: REAL_WORLD_PIXEL, qty: 4 };
  state.jumpHeight = 40;
  run.tick(2);
  assert.equal(pack[5].qty, 4);
  state.jumpHeight = 0;
  run.tick(2);
  assert.deepEqual(pack[5], { type: REAL_WORLD_PIXEL, qty: 6 });
  assert.equal(desktopGhostFrame(state).ghostLoot.length, 0);
  assert.equal(calls.saves, 1);
});

test('Desktop ghost art keeps a distinct silhouette through materialization and under windows', () => {
  const draw = (actor, layer, painter = drawDesktopGhost) => {
    const fills = [];
    const context = { globalAlpha: 1, save() {}, restore() {},
      fillRect(x, y, width, height) {
        assert.ok([x,y,width,height,this.globalAlpha].every(Number.isFinite));
        fills.push(this.fillStyle);
      } };
    painter(context, actor, 0, 0, layer);
    return fills;
  };
  const actor = { age: 2, seed: 3, faceX: -1 };
  const early = draw({ ...actor, age: .07 }, 'desktop');
  const active = draw(actor, 'desktop');
  const outlined = draw(actor, 'below');
  const disperse = draw({ ...actor, dying: .3 }, 'desktop');
  assert.ok(early.length > 0 && early.length < disperse.length && disperse.length < active.length);
  assert.ok(outlined.length > 12 && outlined.length < active.length * .4);
  assert.equal(outlined.includes('#251f3a'), false, 'covered art has no facial fill');
  const loot = draw({ age: 1, seed: 3 }, 'desktop', drawDesktopGhostLoot);
  assert.ok(loot.length > 24 && loot.includes('#7edcde'));
});

test('ghosts only spawn, pursue and bite on the desktop floor',()=>{
  for (const raised of [{groundHeight:14,platformId:'window'}, {groundHeight:14}, {jumpHeight:8}]) {
    const {state,player,tick}=makeRun();
    Object.assign(state,raised);
    tick(100);
    assert.equal(state.desktopGhosts.length,0);
    const ghost={x:state.x+45,y:state.y-12,age:2,hp:23,hit:0,cooldown:0,lunge:.2};
    state.desktopGhosts.push(ghost);
    tick(20);
    assert.equal(ghost.x,state.x+45);
    assert.equal(ghost.lunge,0);
    ghost.x=state.x;
    tick(2);
    assert.equal(player.hp,100);
    Object.assign(state,{platformId:null,groundHeight:0,jumpHeight:0});
    tick(1);
    assert.equal(player.hp,94);
  }
});
