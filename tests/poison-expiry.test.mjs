import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterTrainTest} from '../src/train-test.mjs';
import {actorGameplayStatuses} from '../src/gameplay-fx.mjs';

for (const expedition of [false, true]) {
  test('Poison damage and visuals expire in ' + (expedition ? 'the Wilds' : 'Classic'), () => {
    const game = new Game(() => .5);
    game.addPlayer('keyboard', 'Explorer');
    game.start();
    if (expedition) assert.ok(enterTrainTest(game).ok);
    Object.assign(game, {persist() {}, openingBoard:false, phase:'play', enemies:[]});
    const player = game.players[0], hits = [];
    game.hurt = (target, damage) => { if (target === player) hits.push(damage); };
    Object.assign(player, {poison:2, poisonTick:1, poisonDamage:3});
    const poisoned = () => actorGameplayStatuses(player, game.time).includes('poison');
    for (let i=0; i<39; i++) game.update(.05, {});
    assert.ok(poisoned());
    assert.deepEqual(hits, [3]);
    game.update(.05, {});
    assert.equal(poisoned(), false);
    assert.equal(player.poison, 0);
    assert.equal(player.poisonTick, 0);
    assert.equal(player.poisonDamage, 0);
    for (let i=0; i<22; i++) game.update(.05, {});
    assert.deepEqual(hits, [3, 3]);
  });
}
