const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => n * n * (3 - 2 * n);
const xy = square => [(square & 7) + .5, (square >> 3) + .5];
const sideOf = piece => piece === piece.toUpperCase() ? 'w' : 'b';
const localPhase = (age, lag, length) => clamp((age - lag) / length);
const mix = (a, b, t) => a + (b - a) * t;

const KING_MEET = { b: [4, 3.68], w: [4, 4.32] };
const INTRO = { meet: 580, clasp: 540, reset: 250, depart: 1370, maxLag: 400 };
const CEREMONY_DURATION = INTRO.meet + INTRO.clasp + INTRO.reset + INTRO.depart + INTRO.maxLag;

// This is a short presentation, not gameplay simulation. Advance it by at
// most 150 ms per displayed frame so cold sprite preparation cannot skip
// the handshake (or its sound) before the player has seen it.
export function advanceChessCeremony(ceremony,now){
  if(!ceremony)return;
  if(ceremony.presentedAt===undefined)ceremony.started=now;
  else ceremony.started+=Math.max(0,now-ceremony.presentedAt-150);
  ceremony.presentedAt=now;
}

// The initial muster is entirely inside the boards' outer ranks so it also
// fits the compact view. Pawns and officers have two separate staging lines.
function muster(square, piece) {
  const [col, row] = xy(square), white = sideOf(piece) === 'w';
  if (piece.toLowerCase() === 'k') return [4, white ? 5.86 : 2.14];
  const pawnRow = row === 1.5 || row === 6.5;
  const x = 4 + (col - 4) * .73;
  const y = pawnRow ? 2.84 : 2.12;
  return [x, white ? 8 - y : y];
}

function walk(a, b, t, age, readyDirection) {
  const moving = t > 0 && t < 1 && (a[0] !== b[0] || a[1] !== b[1]);
  const face = t < 1 && readyDirection !== null ? [b[0] - a[0], b[1] - a[1]] : readyDirection;
  return {
    x: mix(a[0], b[0], smooth(t)),
    y: mix(a[1], b[1], smooth(t)),
    moving,
    phase: moving ? (age % 390) / 390 : 0,
    faceX: face?.[0] || 0, faceY: face?.[1] || 0,
  };
}

export function createChessCeremony(board, now) {
  const line = board.flatMap((piece, square) => piece ? [{
    piece, square, side: sideOf(piece), muster: muster(square, piece),
    target: xy(square), king: piece.toLowerCase() === 'k',
    delay: ((square & 7) * 43 + ((square >> 3) % 2) * 75) % INTRO.maxLag,
  }] : []);
  return { started: now, duration: CEREMONY_DURATION, line };
}

export function chessCeremonyFrame(plan, now) {
  const age = Math.max(0, now - plan.started);
  const toast = age >= INTRO.meet && age < INTRO.meet + INTRO.clasp;
  const phase = clamp((age - INTRO.meet) / INTRO.clasp);
  const moveAt = INTRO.meet + INTRO.clasp + INTRO.reset;
  const actors = plan.line.map(entry => {
    const {square, piece, side, king, delay, target} = entry;
    const forward = [0, side === 'w' ? -1 : 1];
    let pose;
    if (king && age < INTRO.meet) {
      pose = walk(entry.muster, KING_MEET[side], clamp(age / INTRO.meet), age, forward);
    } else if (age < moveAt + delay) {
      const at = king ? KING_MEET[side] : entry.muster;
      pose = walk(at, at, 1, age, forward);
      if (king && toast) pose.emote = 'handshake';
      else if (king && age >= INTRO.meet + INTRO.clasp) pose.emote = 'kindly';
    } else {
      const at = king ? KING_MEET[side] : entry.muster;
      pose = walk(at, target, localPhase(age, moveAt + delay, INTRO.depart), age-moveAt-delay, forward);
    }
    return {square,piece,...pose};
  });
  return { actors, handshake: toast ? {x:4,y:4,phase} : null };
}

function statesAt(game, cursorA, cursorB) {
  const initial = game.positions[0].board;
  const live = initial.map((piece, square) => piece ? { id:square,square,piece } : null);
  const captured = new Map(), benchCount = {w:0,b:0};
  const snapshots = new Map();
  const snapshot = cursor => {
    const actors = new Map(captured);
    for (const actor of live) if (actor) actors.set(actor.id, actor);
    snapshots.set(cursor, actors);
  };
  if (!cursorA || !cursorB) snapshot(0);
  for (let index = 0; index < Math.max(cursorA, cursorB); index++) {
    const move = game.moves[index];
    const actor = live[move.from];
    const victimSquare = move.takeAt ?? move.to;
    const victim = move.capture ? live[victimSquare] : null;
    if (victim) {
      const side = sideOf(victim.piece);
      captured.set(victim.id, {...victim,square:null,capture:move,side,benchIndex:benchCount[side]++});
      live[victimSquare] = null;
    }
    live[move.from] = null;
    live[move.to] = {...actor,square:move.to,piece:game.positions[index+1].board[move.to]};
    if (move.tower !== undefined) {
      live[move.towerTo] = {...live[move.tower],square:move.towerTo};
      live[move.tower] = null;
    }
    const cursor = index + 1;
    if (cursor === cursorA || cursor === cursorB) snapshot(cursor);
  }
  return [snapshots.get(cursorA),snapshots.get(cursorB)];
}

const defaultBench = (_move, i, side) => [
  side === 'w' ? -.62 - Math.floor(i / 8) * .5 : 8.62 + Math.floor(i / 8) * .5,
  .5 + (i % 8),
];

// The historical piece identity is its actual starting square, not its type.
// A promoted pawn and a same-type officer can therefore never swap paths.
export function createChessReview(game, fromCursor, now, {origins,bench=defaultBench}={}) {
  if (fromCursor === game.cursor) return null;
  const undo = fromCursor > game.cursor;
  const [old,next] = statesAt(game, fromCursor, game.cursor);
  const entries = [], squares = new Set(), captures = new Set();
  const loc = actor => actor.capture ? bench(actor.capture,actor.benchIndex,actor.side) : xy(actor.square);
  for (const [id,to] of next) {
    const from = old.get(id);
    if (!from) continue;
    const origin = origins?.get(from.capture ?? from.square);
    const regularStart = loc(from);
    const start = origin?.every?.(Number.isFinite) && origin.length===2 ? origin : regularStart;
    const end = loc(to);
    const changed = from.square !== to.square || from.capture !== to.capture || from.piece !== to.piece;
    if (!changed && (!origin || Math.hypot(start[0]-end[0],start[1]-end[1]) < .12)) continue;
    if (to.square != null) squares.add(to.square);
    if (from.capture) captures.add(from.capture);
    if (to.capture) captures.add(to.capture);
    const distance = Math.hypot(end[0]-start[0], end[1]-start[1]);
    const delay = undo && from.capture ? 130 : (!undo && !to.capture ? 75 : 0);
    const travel = Math.min(910, Math.max(285, 260 + distance * 75));
    entries.push({id,from,to,start,end,delay,travel});
  }
  return entries.length ? { started:now, duration:Math.max(...entries.map(a=>a.delay+a.travel)), entries,squares,captures } : null;
}

export function chessReviewFrame(plan, now) {
  const age = Math.max(0, now - plan.started);
  return plan.entries.map(({id,from,to,start,end,delay,travel}) => {
    const progress = localPhase(age, delay, travel);
    const finalSide = sideOf(to.piece);
    return {
      id,square:to.square,piece:progress >= .6 ? to.piece : from.piece,
      capture:to.capture,fromCapture:from.capture,
      ...walk(start,end,progress,age-delay+id*137,[0,finalSide === 'w' ? -1 : 1]),
    };
  });
}
