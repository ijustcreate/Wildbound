import test from 'node:test';
import assert from 'node:assert/strict';
import {ignite, tickActorBurns} from '../src/burn-status.mjs';
import {wetWeatherState} from '../src/wet-weather.mjs';

function fixture() {
  const player = {x: 48, y: 48, hp: 100};
  const game = {
    time: 0,
    players: [player],
    enemies: [],
    terrain: Array(2500).fill('grass'),
    hurt(actor, damage) { actor.hp -= damage; },
  };
  const step = (frames = 1) => {
    for (let frame = 0; frame < frames; frame++) {
      game.time += .125;
      tickActorBurns(game, .125);
    }
  };
  return {game, player, step};
}

test('a restored dry burn deals damage and clears its timers at expiry', () => {
  const {player, step} = fixture();
  Object.assign(player, {burning: 1, burnOwner: 7, energyBladeBurnUntil: 30});
  step(4);
  assert.equal(player.hp, 97);
  assert.equal(player.burning, .5);
  step(4);
  assert.equal(player.burning, 0);
  assert.equal(player.burnOwner, undefined);
  assert.equal(player.energyBladeBurnUntil, undefined);
  assert.equal(player.burnTick, undefined);
});

test('water extinguishes the burn and land remains fire-free while the player dries', () => {
  const {game, player, step} = fixture();
  game.terrain[52] = 'shallow';
  ignite(player);
  player.x = 80;
  step();
  assert.equal(player.burning, 0);
  player.x = 48;
  ignite(player);
  step();
  assert.equal(player.burning, 0);
  step(32);
  ignite(player);
  step();
  assert.equal(player.burning, 1.875);
});

test('rain, wetness, and actual ice extinguish fire while shelter and vines allow expiry', () => {
  const {game, player, step} = fixture();
  game.weather = {type: 'thunderstorm'};
  game.house = {floors: [{x: 0, y: 0, w: 64, h: 64}]};
  Object.assign(player, {frozen: 2, jumanjiVines: 2});
  ignite(player);
  step();
  assert.equal(player.burning, 1.875);
  player.x = 80;
  step();
  assert.equal(player.burning, 0);
  player.x = 48;
  step(32);
  const wetness = wetWeatherState(game).actors;
  wetness.set(player, {wet: 1});
  ignite(player);
  step();
  assert.equal(player.burning, 0);
  wetness.delete(player);
  ignite(player);
  player.frozen = 3;
  step();
  assert.equal(player.burning, 0);
});
