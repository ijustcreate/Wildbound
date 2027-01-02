const FILES = 'abcdefgh';
const PROMOTIONS = ['q', 'r', 'b', 'n'];
const ORTHOGONAL = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const DIAGONAL = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const KING = [...ORTHOGONAL, ...DIAGONAL];
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const CASTLE = {
  w: { king: 60, kingSide: 63, queenSide: 56, rights: ['K', 'Q'] },
  b: { king: 4, kingSide: 7, queenSide: 0, rights: ['k', 'q'] },
};
const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 910, k: 0 };

export const CHESS_RIVALS = Object.freeze([
  { name: 'Hazel', title: 'Apprentice', depth: 1 },
  { name: 'Briar', title: 'Tactician', depth: 2 },
  { name: 'Morrow', title: 'Grandmaster', depth: 3 },
]);

const rank = square => square >> 3;
const file = square => square & 7;
const color = piece => piece === piece?.toUpperCase() ? 'w' : 'b';
const pieceOf = (type, side) => side === 'w' ? type.toUpperCase() : type;
const other = side => side === 'w' ? 'b' : 'w';
const squareAt = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;

export const chessSquare = index => `${FILES[file(index)]}${8 - rank(index)}`;
export const chessIndex = name => /^[a-h][1-8]$/.test(name) ? (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]) : -1;

export function chessPosition(fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
  const [layout, turn, castling, ep, halfmove, fullmove] = fen.split(' ');
  const rows = layout.split('/').map(row => [...row].flatMap(cell => /^[1-8]$/.test(cell) ? Array(Number(cell)).fill(null) : cell));
  const board = rows.flat();
  if (rows.length !== 8 || rows.some(row => row.length !== 8) || board.some(piece => piece && !/^[pbnrqkPBNRQK]$/.test(piece)) ||
      board.filter(piece => piece === 'k').length !== 1 || board.filter(piece => piece === 'K').length !== 1 || !['w', 'b'].includes(turn)) throw new RangeError('Invalid chess position');
  return { board, turn, castling: castling === '-' ? '' : castling || '', enPassant: chessIndex(ep), halfmove: Number(halfmove) || 0, fullmove: Number(fullmove) || 1 };
}

function attacked(board, square, side, sources) {
  const x = file(square), y = rank(square);
  const step = side === 'w' ? 1 : -1;
  // Rules and AI can stop at the first hit. The board also needs double checks.
  const hit = at => {
    if (!sources) return true;
    sources.add(at);
    return false;
  };
  const matches = (at,kind) => board[at] === pieceOf(kind,side) && hit(at);
  if (matches(squareAt(x-1,y+step),'p') || matches(squareAt(x+1,y+step),'p')) return true;
  if (KNIGHT.some(([dx,dy]) => matches(squareAt(x+dx,y+dy),'n'))) return true;
  if (KING.some(([dx,dy]) => matches(squareAt(x+dx,y+dy),'k'))) return true;
  for (const [dx, dy] of KING) {
    for (let distance = 1; distance < 8; distance++) {
      const at = squareAt(x + dx * distance, y + dy * distance);
      if (at < 0) break;
      const piece = board[at];
      if (!piece) continue;
      if (color(piece) === side && (piece.toLowerCase() === 'q' || piece.toLowerCase() === (dx && dy ? 'b' : 'r')) && hit(at)) return true;
      break;
    }
  }
  return !!sources?.size;
}

export function chessCheckers(position) {
  const sources = new Set();
  attacked(position.board,position.board.indexOf(pieceOf('k',position.turn)),other(position.turn),sources);
  return sources;
}

export function chessInCheck(position, side = position.turn) {
  return attacked(position.board, position.board.indexOf(pieceOf('k', side)), other(side));
}

function pseudoMoves(position, from) {
  const { board, turn, enPassant, castling } = position;
  const piece = board[from];
  if (!piece || color(piece) !== turn) return [];
  const x = file(from), y = rank(from), kind = piece.toLowerCase(), moves = [];
  const add = (to, details = {}) => {
    const target = board[to];
    if (to < 0 || target && (color(target) === turn || target.toLowerCase() === 'k')) return;
    const move = { from, to, piece, capture: target || null, ...details };
    if (kind === 'p' && (rank(to) === 0 || rank(to) === 7)) {
      for (const promote of PROMOTIONS) moves.push({ ...move, promote });
    } else moves.push(move);
  };
  if (kind === 'p') {
    const step = turn === 'w' ? -1 : 1;
    const forward = squareAt(x, y + step);
    if (forward >= 0 && !board[forward]) {
      add(forward);
      const next = squareAt(x, y + step * 2);
      if (y === (turn === 'w' ? 6 : 1) && !board[next]) add(next, { exposes: forward });
    }
    for (const dx of [-1, 1]) {
      const to = squareAt(x + dx, y + step);
      if (to < 0) continue;
      if (board[to]) add(to);
      else if (to === enPassant) {
        const takeAt = squareAt(x + dx, y), capture = board[takeAt];
        if (capture === pieceOf('p', other(turn))) add(to, { takeAt, capture });
      }
    }
    return moves;
  }
  const directions = kind === 'n' ? KNIGHT : kind === 'r' ? ORTHOGONAL : kind === 'b' ? DIAGONAL : KING;
  const reach = kind === 'n' || kind === 'k' ? 1 : 7;
  for (const [dx, dy] of directions) {
    for (let distance = 1; distance <= reach; distance++) {
      const to = squareAt(x + dx * distance, y + dy * distance);
      if (to < 0) break;
      add(to);
      if (board[to]) break;
    }
  }
  const castle = CASTLE[turn], opponent = other(turn);
  if (kind !== 'k' || from !== castle.king || !castling || attacked(board, from, opponent)) return moves;
  for (const [index, side] of [1, -1].entries()) {
    const tower = side > 0 ? castle.kingSide : castle.queenSide;
    const transit = from + side, to = from + 2 * side;
    if (!castling.includes(castle.rights[index]) || board[tower] !== pieceOf('r', turn) || board[transit] || board[to] || side < 0 && board[from - 3]) continue;
    const transitBoard = board.slice();
    transitBoard[from] = null;
    transitBoard[transit] = piece;
    if (!attacked(transitBoard, transit, opponent)) add(to, { tower, towerTo: transit });
  }
  return moves;
}

// A preview takes the same fully resolved legal move as the search.
export {play as chessAfterMove};
function play(position, move) {
  const { turn } = position, board = position.board.slice();
  board[move.from] = null;
  board[move.to] = move.promote ? pieceOf(move.promote, turn) : move.piece;
  if (move.takeAt !== undefined) board[move.takeAt] = null;
  if (move.tower !== undefined) {
    board[move.towerTo] = board[move.tower];
    board[move.tower] = null;
  }
  let castling = position.castling;
  for (const [side, castle] of Object.entries(CASTLE)) {
    if (turn === side && move.from === castle.king) {
      for (const right of castle.rights) castling = castling.replace(right, '');
    }
    for (const [index, square] of [castle.kingSide, castle.queenSide].entries()) {
      if (move.from === square || move.to === square) castling = castling.replace(castle.rights[index], '');
    }
  }
  return { board, turn: other(turn), castling, enPassant: move.exposes ?? -1,
    halfmove: move.capture || move.piece.toLowerCase() === 'p' ? 0 : position.halfmove + 1,
    fullmove: position.fullmove + (turn === 'b' ? 1 : 0) };
}

export function legalChessMoves(position, from) {
  const sources = from === undefined ? position.board.keys() : [from];
  const moves = [];
  for (const source of sources) {
    for (const move of pseudoMoves(position, source)) {
      if (!chessInCheck(play(position, move), position.turn)) moves.push(move);
    }
  }
  return moves;
}

export function chessThreatenedSquares(position, side = position.turn) {
  const attacker = other(side);
  // En passant belongs to the actual side to move and expires when that turn ends.
  const attackPosition = position.turn === attacker ? position : {...position, turn:attacker, enPassant:-1};
  const squares = new Set();
  for (const move of legalChessMoves(attackPosition)) {
    if (move.capture) squares.add(move.takeAt ?? move.to);
  }
  return squares;
}

export function chessCaptureSources(position) {
  return new Set(legalChessMoves(position).filter(move=>move.capture).map(move=>move.from));
}

export function chessMoveHints(position, from) {
  const moves = legalChessMoves(position, from);
  return Array.from(new Map(moves.map(move => [move.to, {
    to: move.to,
    threatened: legalChessMoves(play(position, move)).some(reply => reply.capture && (reply.to === move.to || reply.takeAt === move.to)),
  }])).values());
}

function positionKey(position) {
  const ep = position.enPassant >= 0 && legalChessMoves(position).some(move => move.takeAt !== undefined) ? position.enPassant : '-';
  return `${position.board.map(piece => piece || '.').join('')} ${position.turn} ${position.castling} ${ep}`;
}

function deadPosition(board) {
  const pieces = board.flatMap((piece, square) => piece && piece.toLowerCase() !== 'k' ? [{ kind: piece.toLowerCase(), square }] : []);
  return pieces.length === 0 || pieces.length === 1 && ['b', 'n'].includes(pieces[0].kind) ||
    pieces.every(piece => piece.kind === 'b' && (file(piece.square) + rank(piece.square)) % 2 === (file(pieces[0].square) + rank(pieces[0].square)) % 2);
}

export function chessStatus(position, repetitions = 1) {
  if (!legalChessMoves(position).length) return chessInCheck(position) ? { outcome: 'checkmate', winner: other(position.turn) } : { outcome: 'stalemate' };
  if (deadPosition(position.board)) return { outcome: 'insufficient material' };
  if (repetitions >= 5) return { outcome: 'fivefold repetition' };
  if (position.halfmove >= 150) return { outcome: '75-move rule' };
  return { check: chessInCheck(position), claim: repetitions >= 3 ? 'threefold repetition' : position.halfmove >= 100 ? '50-move rule' : null };
}

const sameMove = (a, b) => a.from === b.from && a.to === b.to && (a.promote || null) === (b.promote || null);

function chessNotation(position, move, following) {
  const checked = chessInCheck(following);
  const suffix = checked ? legalChessMoves(following).length ? '+' : '#' : '';
  if (move.tower !== undefined) return (move.to > move.from ? 'O-O' : 'O-O-O') + suffix;
  const type = move.piece.toLowerCase();
  let prefix = type === 'p' ? move.capture ? FILES[file(move.from)] : '' : type.toUpperCase();
  if (type !== 'p') {
    const alternatives = legalChessMoves(position).filter(otherMove => otherMove.from !== move.from && otherMove.to === move.to && otherMove.piece === move.piece);
    if (alternatives.length) {
      const sameFile = alternatives.some(otherMove => file(otherMove.from) === file(move.from));
      const sameRank = alternatives.some(otherMove => rank(otherMove.from) === rank(move.from));
      prefix += sameFile && sameRank ? chessSquare(move.from) : sameFile ? 8 - rank(move.from) : FILES[file(move.from)];
    }
  }
  return prefix + (move.capture ? 'x' : '') + chessSquare(move.to) + (move.promote ? `=${move.promote.toUpperCase()}` : '') + suffix;
}

export class WildboundChess {
  constructor({ level = 0, moves = [], cursor, draw = null, passAndPlay = false } = {}) {
    this.level = Number.isInteger(level) && CHESS_RIVALS[level] ? level : 0;
    this.passAndPlay = passAndPlay === true;
    this.moves = [];
    this.positions = [chessPosition()];
    this.cursor = 0;
    this.draw = null;
    for (const move of Array.isArray(moves) ? moves : []) {
      if (!move || !this.move(move)) break;
    }
    this.cursor = Number.isInteger(cursor) ? Math.max(0, Math.min(this.moves.length, cursor)) : this.moves.length;
    if (draw && this.status.claim === draw) this.draw = draw;
  }

  get position() { return this.positions[this.cursor]; }

  get status() {
    if (this.draw) return { outcome: this.draw };
    const key = positionKey(this.position);
    let repetitions = 0;
    for (let i = this.cursor; i >= 0 && i >= this.cursor - this.position.halfmove; i--) {
      if (positionKey(this.positions[i]) === key) repetitions++;
    }
    return chessStatus(this.position, repetitions);
  }

  move(requested) {
    if (this.status.outcome) return null;
    const position = this.position;
    const move = legalChessMoves(position, requested.from).find(candidate => sameMove(candidate, requested));
    if (!move) return null;
    const next = play(position, move);
    const recorded = { ...move, notation: chessNotation(position, move, next) };
    this.moves.splice(this.cursor, this.moves.length - this.cursor, recorded);
    this.positions.splice(this.cursor + 1, this.positions.length - this.cursor - 1, next);
    this.cursor++;
    return recorded;
  }

  undo() {
    if (this.draw) { this.draw = null; return true; }
    if (!this.cursor) return false;
    this.cursor--;
    return true;
  }

  redo() {
    if (this.cursor >= this.moves.length) return false;
    this.draw = null;
    this.cursor++;
    return true;
  }

  claimDraw() {
    const { claim } = this.status;
    if (!claim) return false;
    this.draw = claim;
    return true;
  }

  save() {
    const moves = this.moves.map(({ from, to, promote }) => ({ from, to, ...(promote ? { promote } : {}) }));
    return { level: this.level, moves, cursor: this.cursor, draw: this.draw, ...(this.passAndPlay && {passAndPlay:true}) };
  }
}

function chessScore(position) {
  let score = 0;
  for (let square = 0; square < 64; square++) {
    const piece = position.board[square];
    if (!piece) continue;
    const kind = piece.toLowerCase(), side = color(piece);
    const center = 7 - Math.abs(3.5 - file(square)) - Math.abs(3.5 - rank(square));
    const advance = side === 'w' ? 6 - rank(square) : rank(square) - 1;
    const positional = kind === 'p' ? advance * 11 + center * 2 : kind === 'k' ? -center * 6 : center * (kind === 'n' ? 12 : 5);
    score += (VALUE[kind] + positional) * (side === 'w' ? 1 : -1);
  }
  return position.turn === 'w' ? score : -score;
}

function movePriority(move) {
  return (move.capture ? VALUE[move.capture.toLowerCase()] * 10 - VALUE[move.piece.toLowerCase()] : 0) + (move.promote ? VALUE[move.promote] : 0);
}

function chessSearch(position, depth, alpha, beta, ply) {
  const moves = legalChessMoves(position);
  if (!moves.length) return chessInCheck(position) ? -30000 + ply : 0;
  if (deadPosition(position.board) || position.halfmove >= 150) return 0;
  if (!depth) return chessScore(position);
  let best = -Infinity;
  moves.sort((a, b) => movePriority(b) - movePriority(a));
  for (const move of moves) {
    const score = -chessSearch(play(position, move), depth - 1, -beta, -alpha, ply + 1);
    best = Math.max(best, score);
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseChessMove(position, level = 0) {
  const depth = (CHESS_RIVALS[level] || CHESS_RIVALS[0]).depth;
  const moves = legalChessMoves(position).sort((a, b) => movePriority(b) - movePriority(a));
  let best = null, score = -Infinity;
  for (const move of moves) {
    const next = -chessSearch(play(position, move), depth - 1, -Infinity, -score, 1);
    if (next > score) { best = move; score = next; }
  }
  return best;
}
