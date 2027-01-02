import {getGamepads} from './gamepads.mjs';
import { expeditionPlayers } from './expedition-player-layers.mjs';
import { WildboundChess } from './wildbound-chess.mjs';

const inviteDurationMs = 30000;
const sessions = new WeakMap();

function availablePlayers(world) {
  const players = expeditionPlayers(world);
  const pads = getGamepads();
  return players.filter(player => {
    if (player.id == null || player.hp <= 0 || player.spectator || player.disconnected || player.lobbyDisconnected) return false;
    if (players.some(other => other !== player && other.device === player.device)) return false;
    if (player.device === 'keyboard') return true;
    if (!/^pad:\d+$/.test(player.device ?? '')) return false;
    const index = Number(player.device.slice(4));
    return (!globalThis.navigator?.getGamepads && !globalThis.desktop?.onNativeGamepads) || Boolean(pads[index] && pads[index].connected !== false);
  });
}

function findPlayer(players, actor) {
  return typeof actor === 'object' ? players.find(player => player === actor) : players.find(player => player.id === actor);
}

function hasPlayers(players, first, second) {
  return first !== second && Boolean(findPlayer(players, first) && findPlayer(players, second));
}

export function localChessOpponents(world, actor) {
  const players = availablePlayers(world);
  const player = findPlayer(players, actor);
  return player ? players.filter(other => other !== player) : [];
}

export function localChessChallenge(world, now = performance.now()) {
  const session = sessions.get(world);
  const offer = session?.offer;
  if (!offer) return null;
  if (now >= offer.expiresAt || !hasPlayers(availablePlayers(world), offer.challengerId, offer.recipientId)) {
    session.offer = null;
    return null;
  }
  return offer;
}

export function localChessMatch(world) {
  const session = sessions.get(world);
  const match = session?.match;
  if (!match) return null;
  if (!hasPlayers(availablePlayers(world), match.players.w, match.players.b)) {
    session.match = null;
    return null;
  }
  return match;
}

export function requestLocalChess(world, challenger, recipient, now = performance.now()) {
  if (localChessChallenge(world, now) || localChessMatch(world)) return null;
  const players = availablePlayers(world);
  const white = findPlayer(players, challenger);
  const black = findPlayer(players, recipient);
  if (!white || !black || white.id === black.id) return null;
  let session = sessions.get(world);
  if (!session) {
    session = { serial: 0, offer: null, match: null };
    sessions.set(world, session);
  }
  session.offer = Object.freeze({
    id: ++session.serial,
    challengerId: white.id,
    recipientId: black.id,
    challengerName: white.name,
    recipientName: black.name,
    expiresAt: now + inviteDurationMs,
  });
  return session.offer;
}

export function answerLocalChess(world, recipient, challengeId, accept, now = performance.now()) {
  const offer = localChessChallenge(world, now);
  const player = findPlayer(availablePlayers(world), recipient);
  if (!offer || offer.id !== challengeId || player?.id !== offer.recipientId || typeof accept !== 'boolean') {
    return { ok: false, match: null };
  }
  const session = sessions.get(world);
  session.offer = null;
  if (accept) {
    session.match = Object.freeze({
      id: offer.id,
      game: new WildboundChess(),
      players: Object.freeze({ w: offer.challengerId, b: offer.recipientId }),
    });
  }
  return { ok: true, match: session.match };
}

export function localChessPlayer(world, match, side) {
  if (!match || localChessMatch(world) !== match) return null;
  return findPlayer(availablePlayers(world), match.players[side]) ?? null;
}

export function localChessActivePlayer(world, match) {
  return match ? localChessPlayer(world, match, match.game.position.turn) : null;
}

function canTakeTurn(world, match, actor) {
  const player = localChessActivePlayer(world, match);
  return Boolean(player && (actor === player || actor === player.id));
}

export function playLocalChessMove(world, match, actor, move) {
  return move && canTakeTurn(world, match, actor) ? match.game.move(move) : null;
}

export function claimLocalChessDraw(world, match, actor) {
  return canTakeTurn(world, match, actor) && match.game.claimDraw();
}

export function finishLocalChess(world, match) {
  const session = sessions.get(world);
  if (!match || session?.match !== match) return false;
  session.match = null;
  return true;
}

export function cancelLocalChess(world, actor) {
  const session = sessions.get(world);
  const player = findPlayer(expeditionPlayers(world), actor);
  if (!session || !player) return false;
  if ([session.offer?.challengerId, session.offer?.recipientId].includes(player.id)) {
    session.offer = null;
    return true;
  }
  return [session.match?.players.w, session.match?.players.b].includes(player.id) && finishLocalChess(world, session.match);
}
