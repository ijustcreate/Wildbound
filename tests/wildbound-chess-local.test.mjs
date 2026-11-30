import assert from 'node:assert/strict';
import test from 'node:test';
import { withExpeditionTravellers } from '../src/expedition-player-layers.mjs';
import { chessIndex } from '../src/wildbound-chess.mjs';
import {
  answerLocalChess, cancelLocalChess, finishLocalChess, localChessActivePlayer,
  localChessChallenge, localChessMatch, localChessOpponents, localChessPlayer,
  playLocalChessMove, requestLocalChess,
} from '../src/wildbound-chess-local.mjs';

function party() {
  const aster = { id: 1, name: 'Aster', hp: 50, device: 'keyboard', field: { wildboundChess: { level: 3 } } };
  const rowan = { id: 2, name: 'Rowan', hp: 50, device: 'pad:0', field: { wildboundChess: { level: 2 } } };
  const hazel = { id: 3, name: 'Hazel', hp: 50, device: 'pad:1' };
  const world = { players: [aster, rowan, hazel] };
  return { world, aster, rowan, hazel };
}

function move(from, to) {
  return { from: chessIndex(from), to: chessIndex(to) };
}

test('only the chosen local recipient can accept or decline the current invitation', () => {
  const { world, aster, rowan, hazel } = party();
  assert.deepEqual(localChessOpponents(world, aster), [rowan, hazel]);
  assert.equal(requestLocalChess(world, aster, aster, 100), null);
  const offer = requestLocalChess(world, aster, rowan, 100);
  assert.equal(offer.challengerName, 'Aster');
  assert.equal(offer.recipientId, rowan.id);
  assert.equal(requestLocalChess(world, hazel, aster, 105), null);
  assert.equal(answerLocalChess(world, aster, offer.id, true, 110).ok, false);
  assert.equal(answerLocalChess(world, hazel, offer.id, true, 115).ok, false);
  assert.deepEqual(answerLocalChess(world, rowan, offer.id, false, 120), { ok: true, match: null });
  const next = requestLocalChess(world, aster, rowan, 125);
  assert.equal(answerLocalChess(world, rowan, offer.id, true, 130).ok, false);
  assert.equal(localChessChallenge(world, 131), next);
  assert.equal(localChessChallenge(world, next.expiresAt), null);
  assert.equal(answerLocalChess(world, rowan, next.id, true, next.expiresAt).ok, false);
});

test('a local accepting player takes Black and only the player on turn can move', () => {
  const { world, aster, rowan, hazel } = party();
  const offer = requestLocalChess(world, aster.id, rowan.id, 100);
  const { ok, match } = answerLocalChess(world, rowan, offer.id, true, 105);
  assert.equal(ok, true);
  assert.deepEqual(match.players, { w: aster.id, b: rowan.id });
  assert.equal(localChessChallenge(world, 106), null);
  assert.equal(localChessMatch(world), match);
  assert.equal(requestLocalChess(world, hazel, aster, 107), null);
  assert.equal(localChessActivePlayer(world, match), aster);
  assert.equal(playLocalChessMove(world, match, rowan, move('e2', 'e4')), null);
  assert.equal(playLocalChessMove(world, match, hazel, move('e2', 'e4')), null);
  assert.equal(playLocalChessMove(world, match, { ...aster }, move('e2', 'e4')), null);
  assert.equal(playLocalChessMove(world, match, aster.id, move('e2', 'e4')).notation, 'e4');
  assert.equal(localChessActivePlayer(world, match), rowan);
  assert.equal(playLocalChessMove(world, match, aster, move('e7', 'e5')), null);
  assert.equal(playLocalChessMove(world, match, rowan, move('e7', 'e5')).notation, 'e5');
  assert.equal(localChessActivePlayer(world, match), aster);
  assert.deepEqual(aster.field.wildboundChess, { level: 3 });
  assert.deepEqual(rowan.field.wildboundChess, { level: 2 });
  assert.equal(cancelLocalChess(world, hazel), false);
  assert.equal(finishLocalChess(world, match), true);
  assert.equal(localChessMatch(world), null);
  assert.equal(playLocalChessMove(world, match, aster, move('g1', 'f3')), null);
});

test('an invitation or match closes when a participant becomes unavailable', () => {
  const { world, aster, rowan, hazel } = party();
  const offer = requestLocalChess(world, aster, rowan, 100);
  rowan.lobbyDisconnected = true;
  assert.equal(localChessChallenge(world, 105), null);
  assert.equal(answerLocalChess(world, rowan, offer.id, true, 110).ok, false);
  assert.deepEqual(localChessOpponents(world, aster), [hazel]);
  rowan.lobbyDisconnected = false;
  const next = requestLocalChess(world, aster, rowan, 120);
  const { match } = answerLocalChess(world, rowan, next.id, true, 130);
  rowan.device = 'pad:2';
  assert.equal(localChessPlayer(world, match, 'b').device, 'pad:2');
  assert.equal(localChessMatch({ players: world.players }), null);
  world.players.splice(world.players.indexOf(rowan), 1);
  assert.equal(localChessMatch(world), null);
  assert.equal(playLocalChessMove(world, match, aster, move('e2', 'e4')), null);
});

test('remote players and multiple players sharing a device cannot be challenged', () => {
  const { world, aster, rowan, hazel } = party();
  const otherKeyboard = { id: 4, name: 'Ash', hp: 50, device: 'keyboard' };
  const remote = { id: 5, name: 'Reed', hp: 50, device: 'remote:0' };
  world.players.push(otherKeyboard, remote);
  assert.deepEqual(localChessOpponents(world, rowan), [hazel]);
  assert.equal(requestLocalChess(world, rowan, aster), null);
  assert.equal(requestLocalChess(world, rowan, remote), null);
  const offer = requestLocalChess(world, rowan, hazel);
  assert.equal(cancelLocalChess(world, remote), false);
  assert.equal(localChessChallenge(world), offer);
  assert.equal(cancelLocalChess(world, rowan), true);
  assert.equal(localChessChallenge(world), null);
});

test('local opponents remain available when one expedition scene is updating', () => {
  const { world, aster, rowan, hazel } = party();
  const offer = withExpeditionTravellers(world, [aster], () => {
    assert.deepEqual(world.players, [aster]);
    assert.deepEqual(localChessOpponents(world, aster), [rowan, hazel]);
    return requestLocalChess(world, aster, rowan, 100);
  });
  const { match } = withExpeditionTravellers(world, [rowan], () => {
    assert.equal(localChessChallenge(world, 105), offer);
    return answerLocalChess(world, rowan, offer.id, true, 105);
  });
  assert.equal(localChessMatch(world), match);
  assert.equal(localChessActivePlayer(world, match), aster);
});
