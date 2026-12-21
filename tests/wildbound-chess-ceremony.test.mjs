import test from 'node:test';
import assert from 'node:assert/strict';
import { chessPosition, chessIndex, WildboundChess } from '../src/wildbound-chess.mjs';
import { createChessCeremony, advanceChessCeremony, chessCeremonyFrame, createChessReview, chessReviewFrame } from '../src/wildbound-chess-ceremony.mjs';
import {tickChessAudio} from '../src/wildbound-chess-audio.mjs';

test('cold rendering and slow frames preserve the greeting and each synchronized sound once',()=>{
 const ceremony=createChessCeremony(chessPosition().board,100),played=[];
 const audio={play(c){played.push(c.key)}};
 let now=2100;
 advanceChessCeremony(ceremony,now);tickChessAudio(audio,null,ceremony,now);
 assert.equal(now-ceremony.started,0,'cold startup does not consume the greeting');
 for(let i=0;i<35;i++){
  const age=now-ceremony.started;now+=i===8?4000:240;
  advanceChessCeremony(ceremony,now);
  assert.ok(now-ceremony.started-age<=150,'no skipped handshake after a stall');
  tickChessAudio(audio,null,ceremony,now);
 }
 assert.deepEqual(played,['chess-march','chess-greet','chess-formation']);
 assert.ok(now-ceremony.started>=ceremony.duration,'ceremony still finishes');
});

const sq=chessIndex;
const at = square => [(square & 7)+.5,(square >> 3)+.5];
const coords = ({x,y}) => [x,y];
function line(...moves) {
  const game = new WildboundChess();
  for (const pair of moves) assert.ok(game.move({from:sq(pair.slice(0,2)),to:sq(pair.slice(2,4)),promote:pair[4]}),pair);
  return game;
}
test('all 32 soldiers muster in the middle, both kings shake, then pieces land on their squares',()=>{
  const start=100, board=chessPosition().board;
  const plan=createChessCeremony(board,start);
  const marching=chessCeremonyFrame(plan,start+1900).actors;
  assert.ok(new Set(marching.map(actor=>actor.phase)).size>=12,'soldiers step on their own departure clocks');
  const opening=chessCeremonyFrame(plan,start);
  assert.equal(opening.actors.length,32);
  assert.ok(opening.actors.every(a=>a.x>1&&a.x<7&&a.y>2&&a.y<6));
  const mid=chessCeremonyFrame(plan,start+850);
  assert.ok(mid.handshake);
  const kings=mid.actors.filter(a=>a.piece.toLowerCase()==='k');
  assert.equal(kings.length,2);
  assert.ok(kings.every(a=>a.emote==='handshake'&&a.x===4&&Math.abs(a.y-4)<.4));
  assert.ok(chessCeremonyFrame(plan,start+1250).actors.filter(a=>a.emote==='kindly').length===2);
  assert.ok(chessCeremonyFrame(plan,start+1950).actors.filter(a=>a.moving).length>20);
  const last=chessCeremonyFrame(plan,start+plan.duration);
  assert.equal(last.handshake,null);
  for(const a of last.actors){
    assert.deepEqual(coords(a),at(a.square));
    assert.equal(a.moving,false);
  }
});
test('pairwise undo reverses two movements and retargets a piece from its live origin',()=>{
  const game=line('e2e4','a7a5'), from=game.cursor;
  game.undo(); game.undo();
  const hint=[2.1,4.7];
  const p=createChessReview(game,from,20,{origins:new Map([[sq('a5'),hint]])});
  assert.deepEqual(p.squares,new Set([sq('e2'),sq('a7')]));
  const first=chessReviewFrame(p,20);
  assert.deepEqual(coords(first.find(a=>a.square===sq('a7'))),hint);
  assert.deepEqual(coords(first.find(a=>a.square===sq('e2'))),at(sq('e4')));
  assert.ok(chessReviewFrame(p,260).every(a=>a.moving));
  assert.deepEqual(chessReviewFrame(p,20+p.duration).map(coords),[at(sq('a7')),at(sq('e2'))]);
});
test('en passant undo returns the captured pawn to its actual square, replay walks it to the bench',()=>{
  const game=line('e2e4','a7a6','e4e5','d7d5','e5d6');
  const capture=game.moves.at(-1);
  assert.equal(capture.takeAt,sq('d5'));
  const bench=(_move,i,side)=>{assert.equal(i,0);assert.equal(side,'b');return [8.6,1];};
  game.undo();
  const undo=createChessReview(game,5,0,{bench});
  const actors=chessReviewFrame(undo,0);
  assert.deepEqual(coords(actors.find(a=>a.square===sq('d5'))),[8.6,1]);
  assert.deepEqual(coords(actors.find(a=>a.square===sq('e5'))),at(sq('d6')));
  assert.ok(undo.captures.has(capture));
  assert.deepEqual(undo.squares,new Set([sq('d5'),sq('e5')]));
  game.redo();
  const redo=createChessReview(game,4,0,{bench});
  assert.ok(redo.captures.has(capture));
  const end=chessReviewFrame(redo,redo.duration);
  assert.deepEqual(coords(end.find(a=>a.capture===capture)),[8.6,1]);
});
test('prepare reversals for both castling pieces',()=>{
  const game=line('e2e4','a7a6','f1e2','a6a5','g1f3','a5a4','e1g1');
  game.undo();
  const undo=createChessReview(game,7,0);
  assert.deepEqual(undo.squares,new Set([sq('e1'),sq('h1')]));
  const first=chessReviewFrame(undo,0);
  assert.deepEqual(coords(first.find(a=>a.piece==='K')),at(sq('g1')));
  assert.deepEqual(coords(first.find(a=>a.piece==='R')),at(sq('f1')));
});
test('promoted pawn retains stable ID and becomes a pawn again when undo completes',()=>{
  const before=chessPosition('4k3/P7/8/8/8/8/7Q/4K3 w - - 0 1');
  const after=chessPosition('Q3k3/8/8/8/8/8/7Q/4K3 b - - 0 1');
  const moves=[{from:sq('a7'),to:sq('a8'),piece:'P',promote:'q'}];
  const undo=createChessReview({positions:[before,after],moves,cursor:0},1,0);
  assert.equal(undo.entries.length,1);
  const [first]=chessReviewFrame(undo,0);
  const [last]=chessReviewFrame(undo,undo.duration);
  assert.equal(first.id,last.id);
  assert.equal(first.piece,'Q');
  assert.equal(last.piece,'P');
  assert.deepEqual(coords(last),at(sq('a7')));
});
