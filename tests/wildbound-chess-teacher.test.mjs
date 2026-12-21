import test from 'node:test';
import assert from 'node:assert/strict';
import {WildboundChess, chessPosition, chessIndex, legalChessMoves, chooseChessMove} from '../src/wildbound-chess.mjs';
import {chessLegends, lessonProgress, lessonReply, rivalPlan, freePlayTip} from '../src/wildbound-chess-teacher.mjs';

const square=chessIndex;
const move=(pair)=>({from:square(pair.slice(0,2)),to:square(pair.slice(2))});
const lines=[
  'e4 e5 Nf3 Nc6 Bc4 Bc5',
  'd4 d5 c4 dxc4 e4',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6',
  'e4 c6 d4 d5 e5 Bf5 Nf3 e6'
];

for(const [i,chapter] of chessLegends.entries()){
  test(chapter.opening+' matches its legend and hands control back to the player',()=>{
    const game=new WildboundChess();
    for(const notation of lines[i].split(' ')){
      const {next}=lessonProgress(game,chapter.id);
      assert.ok(next.line.length>20);
      const choice=game.position.turn==='w'?next:lessonReply(game,chapter.id);
      assert.equal(game.move(choice)?.notation,notation);
    }
    assert.equal(lessonProgress(game,chapter.id).complete,true);
    assert.ok(!lessonReply(game,chapter.id));
    assert.ok(game.move(chooseChessMove(game.position)));
    assert.equal(lessonProgress(new WildboundChess(game.save()),chapter.id).complete,true);
  });
}
test('only a matching played prefix can select a story reply, including undo and branching',()=>{
  const game=new WildboundChess();
  game.move(move('e2e4'));
  assert.equal(lessonReply(game,'italian').to,square('e5'));
  assert.equal(lessonReply(game,'sicilian').to,square('c5'));
  assert.ok(!lessonReply(game,'queens-gambit'));
  game.move(move('e7e5'));game.move(move('b1c3'));
  assert.equal(lessonProgress(game,'italian').diverged,true);
  assert.ok(!lessonReply(game,'italian'));
  game.undo();game.move(move('g1f3'));
  assert.equal(lessonReply(game,'italian').to,square('c6'));
});
test('rival plans explain real targets, recaptures, checks, castling and promotion without changing play',()=>{
  for(const [fen,pair,pattern] of [
    ['4k3/8/8/8/4P3/8/8/4K1n1 b - - 0 1','g1f3',/check/],
    ['4k2r/8/8/8/8/8/8/4K3 b k - 0 1','e8g8',/castle kingside.*f8/],
    ['4k3/8/8/8/8/8/2p5/4K3 b - - 0 1','c2c1',/queen/],
    ['4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1','d4e3',/en passant/],
    ['4k3/8/8/3p4/4P3/5P2/8/4K3 b - - 0 1','d5e4',/f3 could take back/],
    ['4k1n1/8/8/8/4P3/8/8/4K3 b - - 0 1','g8f6',/attack your pawn on e4/],
    ['4k1n1/8/8/3R4/4P3/8/8/4K3 b - - 0 1','g8f6',/fork.*d5 and e4/],
    ['4k3/8/5n2/4P3/8/8/8/4K3 b - - 0 1','f6g8',/e5 threatens my knight.*g8/],
    ['4k3/4p3/8/8/3N4/8/8/K3R3 b - - 0 1','e7e5',/rook on e1 pins my pawn.*push to e5/],
    ['4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1','d7d5',/en passant on d6/]
  ]){
    const position=chessPosition(fen), snapshot=structuredClone(position);
    const {from,to}=move(pair);
    const choice=legalChessMoves(position,from).find(m=>m.to===to);
    assert.match(rivalPlan(position,choice).line,pattern);
    assert.deepEqual(position,snapshot);
  }
});
test('teacher distinguishes mate, an ordinary check, and a blocked selected piece',()=>{
  const game=new WildboundChess();
  assert.match(freePlayTip(game.position,square('a1')).line,/no legal move/);
  for(const pair of ['f2f3','e7e5','g2g4'])game.move(move(pair));
  assert.match(rivalPlan(game.position,chooseChessMove(game.position)).line,/checkmate/);
  assert.match(freePlayTip(chessPosition('4k3/8/8/8/4r3/8/8/4K3 w - - 0 1')).line,/rook on e4/);
});

test('compare legal destinations without committing a move or changing the position',()=>{
  const position=chessPosition(), snapshot=structuredClone(position);
  assert.match(freePlayTip(position).line,/Compare e4 and d4/);
  for(const [to,pattern] of [['e3',/d4/],['e4',/d5/],['e5',/legal square/]])
    assert.match(freePlayTip(position,square('e2'),square(to)).line,pattern);
  assert.deepEqual(position,snapshot);
});

test('mate and material threats take priority over tempting captures',()=>{
  const game=new WildboundChess();
  for(const pair of ['f2f3','e7e5','g2g4','a7a6'])game.move(move(pair));
  assert.match(freePlayTip(game.position).line,/mate on h4/);
  assert.match(freePlayTip(game.position,square('a2'),square('a3')).line,/mate on h4/);
  assert.doesNotMatch(freePlayTip(game.position,square('e2'),square('e4')).line,/mate on h4/);
  const fork=chessPosition('4k3/8/5n2/3Q4/8/8/8/4K3 w - - 0 1');
  assert.match(freePlayTip(fork).line,/knight on f6 attacks your queen on d5/);
});

test('recapture previews respect pins, en passant and forced checks',()=>{
  const preview=(fen,pair)=>freePlayTip(chessPosition(fen),move(pair).from,move(pair).to).line;
  assert.match(preview('4k3/4p3/3p4/2P5/8/8/8/K3R3 w - - 0 1','c5d6'),/No immediate recapture/);
  assert.match(preview('4k3/4p3/3p4/2P5/8/8/8/K7 w - - 0 1','c5d6'),/pawn on e7 can take back/);
  assert.match(preview('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1','e2e4'),/en passant/);
  assert.match(freePlayTip(chessPosition('4r2k/8/8/8/1b6/8/8/4K3 w - - 0 1')).focus,/Double check/);
});
