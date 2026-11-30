import test from 'node:test';
import assert from 'node:assert/strict';
import {CHESS_CANVAS_HEIGHT,CHESS_CANVAS_WIDTH,CHESS_VIEW_COUNT,CHESS_VIEW_STEP,chessScreenStep,chessView} from '../src/wildbound-chess-view.mjs';
import {CHESS_RIVALS, WildboundChess, chessIndex, chessInCheck, chessMoveHints, chessPosition, chessStatus, chessThreatenedSquares, chooseChessMove, legalChessMoves} from '../src/wildbound-chess.mjs';

test('chess projection takes every square back to its original coordinates at all eight detents and mid-turn',()=>{
 for(let stop=0;stop<CHESS_VIEW_COUNT;stop++)for(const fraction of [0,.29,.5,.83]){
  const view=chessView((stop+fraction)*CHESS_VIEW_STEP);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
   const point=view.point(col+.5,row+.5);
   assert.deepEqual(view.cell(...point).map(Math.floor),[col,row]);
   assert.ok(point[0]>0&&point[0]<CHESS_CANVAS_WIDTH&&point[1]>0&&point[1]<CHESS_CANVAS_HEIGHT);
  }
 }
 assert.deepEqual(chessScreenStep(0,0,-1),[0,-1]);
 assert.deepEqual(chessScreenStep(Math.PI/2,1,0),[0,-1]);
 assert.deepEqual(chessScreenStep(-Math.PI/2,1,0),[0,1]);
});

function move(board, from, to, promote) {
  const result = board.move({from: chessIndex(from), to: chessIndex(to), ...(promote ? {promote} : {})});
  assert.ok(result, `${from} ${to} legal`);
  return result;
}

test('regular openings, castling and FEN attack restrictions', () => {
  const board = new WildboundChess();
  assert.equal(legalChessMoves(board.position).length, 20);
  for (const [from, to] of [['e2','e4'],['e7','e5'],['g1','f3'],['b8','c6'],['f1','c4'],['g8','f6']]) move(board, from, to);
  assert.equal(move(board,'e1','g1').notation, 'O-O');
  assert.equal(board.position.board[chessIndex('f1')], 'R');
  assert.equal(board.position.castling, 'kq');
  const through = chessPosition('r3kr1r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const destinations = legalChessMoves(through, chessIndex('e1')).filter(m => m.tower !== undefined).map(m => m.to);
  assert.deepEqual(destinations, [chessIndex('c1')]);
  const opposingKing = chessPosition('4k3/4Q3/8/8/8/8/8/4K3 w - - 0 1');
  assert.ok(!legalChessMoves(opposingKing).some(m => m.to === chessIndex('e8')));
});

test('en passant removes off-square pawn and exposes the king correctly', () => {
  const board = new WildboundChess();
  for (const [from, to] of [['e2','e4'],['a7','a6'],['e4','e5'],['d7','d5']]) move(board, from, to);
  const enPassant = move(board,'e5','d6');
  assert.equal(enPassant.notation, 'exd6');
  assert.equal(board.position.board[chessIndex('d5')], null);
  assert.equal(board.position.halfmove, 0);
  const pinned = chessPosition('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  assert.ok(!legalChessMoves(pinned, chessIndex('e5')).some(m => m.takeAt !== undefined));
});

test('promotion choices, checkmate, stalemate and automatic draws', () => {
  const promotion = chessPosition('8/P7/4k3/8/8/8/8/4K3 w - - 0 1');
  assert.deepEqual(legalChessMoves(promotion, chessIndex('a7')).map(m => m.promote), ['q','r','b','n']);
  const board = new WildboundChess();
  for (const [from, to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]) move(board, from, to);
  assert.deepEqual(board.status, {outcome:'checkmate',winner:'b'});
  assert.equal(board.moves.at(-1).notation, 'Qh4#');
  assert.equal(board.move({from: chessIndex('a2'),to: chessIndex('a3')}), null);
  assert.deepEqual(chessStatus(chessPosition('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1')), {outcome:'stalemate'});
  assert.deepEqual(chessStatus(chessPosition('7k/8/8/8/8/8/8/K1B5 b - - 0 1')), {outcome:'insufficient material'});
  assert.equal(chessStatus(chessPosition('7k/8/8/8/8/8/8/K1R5 b - - 100 50')).claim, '50-move rule');
  assert.equal(chessStatus(chessPosition('7k/8/8/8/8/8/8/K1R5 b - - 150 75')).outcome, '75-move rule');
});

test('saved cursor retains redo; replaying different legal move removes the old branch', () => {
  const board = new WildboundChess({level:2});
  for(const [from,to] of [['e2','e4'],['e7','e5'],['g1','f3'],['b8','c6']]) move(board,from,to);
  assert.ok(board.undo());
  assert.ok(board.undo());
  const restored = new WildboundChess(JSON.parse(JSON.stringify(board.save())));
  assert.deepEqual(restored.save(), board.save());
  assert.ok(restored.redo());
  assert.ok(restored.redo());
  assert.equal(restored.position.board[chessIndex('c6')], 'n');
  for(let i=0;i<4;i++)assert.ok(restored.undo());
  assert.equal(restored.undo(), false);
  move(restored,'d2','d4');
  assert.equal(restored.redo(), false);
  assert.equal(restored.moves.length,1);
});

test('threefold claims survive save and automatic fivefold ends play', () => {
  const board = new WildboundChess();
  const shuffle = [['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8']];
  for(let i=0;i<2;i++)for(const [from,to] of shuffle)move(board,from,to);
  assert.equal(board.status.claim, 'threefold repetition');
  assert.ok(board.claimDraw());
  const restored = new WildboundChess(board.save());
  assert.equal(restored.status.outcome, 'threefold repetition');
  assert.ok(restored.undo());
  assert.equal(restored.status.claim, 'threefold repetition');
  for(let i=0;i<2;i++)for(const [from,to] of shuffle)move(restored,from,to);
  assert.equal(restored.status.outcome, 'fivefold repetition');
});

test('threat hints use legal captures and all three rivals return legal moves', () => {
  const position = chessPosition('4k3/8/2p5/8/3N4/8/8/4K3 w - - 0 1');
  assert.equal(chessInCheck(position), false);
  const hints = new Map(chessMoveHints(position,chessIndex('d4')).map(hint=>[hint.to,hint.threatened]));
  assert.equal(hints.get(chessIndex('b5')),true);
  assert.equal(hints.get(chessIndex('f5')),false);
  for(const [level, rival] of CHESS_RIVALS.entries()){
    assert.equal(rival.depth,level+1);
    const selected=chooseChessMove(position,level);
    assert.ok(legalChessMoves(position).some(m=>m.from===selected.from&&m.to===selected.to));
  }
});

test('threatened pieces use legal captures for either color, including pins and en passant', () => {
  const white = chessPosition('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1');
  const black = chessPosition('4k3/8/8/4p3/3P4/8/8/4K3 b - - 0 1');
  assert.deepEqual([...chessThreatenedSquares(white)], [chessIndex('e4')]);
  assert.deepEqual([...chessThreatenedSquares(black)], [chessIndex('e5')]);
  const pinned = chessPosition('4k3/4n3/8/5P2/8/8/8/K3R3 w - - 0 1');
  assert.ok(!chessThreatenedSquares(pinned).has(chessIndex('f5')));
  const enPassant = chessPosition('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  assert.deepEqual([...chessThreatenedSquares(enPassant,'b')], [chessIndex('d5')]);
  assert.ok(!chessThreatenedSquares(enPassant).has(chessIndex('e5')));
  const pinnedEnPassant = chessPosition('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  assert.ok(!chessThreatenedSquares(pinnedEnPassant,'b').has(chessIndex('d5')));
});
