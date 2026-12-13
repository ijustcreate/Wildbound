import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, EVENTS } from '../src/core.mjs';
import { creatures } from '../src/definitions.mjs';
import { ITEMS } from '../src/items.mjs';

test('warlock event spawns a staff necromancer and configurable summon roster', () => {
  const g = new Game(() => .4), p = g.addPlayer('keyboard', 'Tester');
  g.start(); g.openingBoard = false;
  g.spawnEvent(EVENTS.findIndex(e => e.kind === 'necromancer'),{force:true});
  const e = g.enemies[0];
  assert.equal(e.kind, 'necromancer');
  assert.equal(e.equipment.hand1, 'staff');
  assert.deepEqual(e.summonKinds, ['skeleton','skeleton_unarmed','skeleton_wizard','skeleton_caster']);
  g.scenery=[];g.terrain.fill('grass');g.house=null;
  Object.assign(p,{x:400,y:400});Object.assign(e,{x:550,y:400});
  const summon = g.summonNecromancerMinions;
  g.summonNecromancerMinions = function(caster) {
    assert.equal(caster, e, 'a freshly summoned skeleton must never complete the warlock’s spell');
    return summon.call(this, caster);
  };
  for (let n = 0; n < 90; n++) g.update(.1, {keyboard:{}});
  assert.ok(g.enemies.some(a => a.summonedBy === e.id));
  assert.ok(g.enemies.filter(a => a.summonedBy === e.id).length <= 4);
  assert.ok(g.enemies.filter(a => a.summonedBy === e.id).every(a => a.skin === a.kind && a.speciesCombat !== e.speciesCombat));
  assert.ok(creatures.skeleton_caster);
});

test('summons and old copied spell states cannot create another generation', () => {
  const g = new Game(() => .9);
  const e = {id: 97, kind: 'necromancer', x: 500, y: 500, hp: 100,
    group: 4, speciesCombat: {phase: 'windup', remaining: 0, support: 'summon'},
    groupTurn: {targetId: 1}, enemyMind: {threat: []}};
  assert.equal(g.summonNecromancerMinions(e), true);
  const minion = g.enemies.at(-1);
  assert.equal(minion.kind, 'skeleton_caster');
  assert.equal(minion.mana, 70);
  assert.equal(minion.speciesCombat, undefined);
  assert.equal(minion.groupTurn, undefined);
  assert.equal(minion.enemyMind, undefined);
  minion.speciesCombat = e.speciesCombat;
  const count = g.enemies.length;
  assert.equal(g.summonNecromancerMinions(minion), false);
  assert.equal(g.enemies.length, count);
});

test('necromancer drops one distinct gear piece per player, preferring missing pieces', () => {
  const g = new Game(() => .01), a = g.addPlayer('keyboard', 'A'), b = g.addPlayer('pad:1', 'B');
  g.start(); g.openingBoard = false;
  a.equipment.hand1 = 'necromancer_dagger';
  g.enemyLoot({kind:'necromancer',x:800,y:700,id:99});
  const drops = g.loot.filter(l => l.source === 'Necromancer gear');
  assert.equal(drops.length, 2);
  assert.equal(drops[0].type,'necromancer_wand');
  assert.equal(drops[1].type,'necromancer_dagger');
});

test('GM items are marked restricted and mana regeneration trinkets are available', () => {
  assert.equal(ITEMS.friendship_wand.gmOnly, true);
  assert.equal(ITEMS.sword_of_a_thousand_truths.damage, 1000);
  assert.deepEqual(['mana_rune','void_sigil','astral_heart'].map(id => ITEMS[id].manaRegen), [1,2,3]);
});
