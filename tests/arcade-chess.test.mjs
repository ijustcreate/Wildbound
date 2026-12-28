import test from 'node:test';import assert from 'node:assert/strict';
import {createArcadeChessGame,readArcadeChessStats,arcadeChessSquareAt} from '../src/felix-arcade-chess.mjs';
import {WildboundChess,chessIndex,chooseChessMove} from '../src/wildbound-chess.mjs';
import {FELIX_ARCADE_CABINETS,arcadeCabinetAccess} from '../src/felix-arcade-layout.mjs';
import {readArcadeRankings,readArcadeBest,arcadeResumable} from '../src/felix-arcade-persistence.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}};
const tap=(g,s,black=false)=>{const i=chessIndex(s),q=black?63-i:i;g.update(.016,{pointerTap:true,pointerX:104+(q%8)*22+11,pointerY:22+Math.floor(q/8)*22+11});};
const tick=(g,n=40)=>{for(let i=0;i<n;i++)g.update(.05,{})};
function line(s){const g=new WildboundChess({level:1});for(const token of s.split(' ')){const [a,b]=token.split('-');assert.ok(g.move({from:chessIndex(a),to:chessIndex(b)}),token);}return g;}
function fixture(g,moves,id){const state=g.exportSave();return {...state,run:id,game:line(moves).save()};}
test('new game uses existing medium AI and legal move engine; native square mapping fixed top-down',()=>{
 const g=createArcadeChessGame({hero:{profileId:'a'},storage:memory()});assert.equal(g.getState().wizardUnlocked,false);assert.equal(g.cycleSet(),false);assert.equal(g.start(),true);
 assert.equal(arcadeChessSquareAt(115,33),0);assert.equal(arcadeChessSquareAt(115,33,true),63);assert.equal(arcadeChessSquareAt(90,22),-1);
 tap(g,'e2');tap(g,'e4');const pos=g.inspect().position;assert.equal(pos.turn,'b');const expected=chooseChessMove(pos,1);tick(g,12);assert.equal(g.inspect().moves.length,2);assert.equal(g.inspect().moves[1].from,expected.from);assert.equal(g.inspect().moves[1].to,expected.to);
 assert.equal(g.getState().turn,'w');const s=g.exportSave();assert.ok(g.validateSave(s));assert.ok(arcadeResumable('arcade-chess',s,v=>g.validateSave(v)));assert.equal(arcadeResumable('star-runner',s),false);assert.ok(g.importSave(s));assert.deepEqual(g.exportSave(),s);
});
test('legally reached checkmate fixture earns one win, unlocks Wizard only for that character, prevents repeated completed run, loss resets streak',()=>{
 const storage=memory(),hero={profileId:'hero',name:'Hero'},other={profileId:'other',name:'Hero'},g=createArcadeChessGame({hero,storage});
 g.start();const s=fixture(g,'e2-e4 e7-e5 f1-c4 b8-c6 d1-h5 g8-f6','valid-mate-001');assert.ok(g.importSave(s));g.setPaused(false);tick(g,1);tap(g,'h5');tap(g,'f7');
 assert.equal(g.getState().mode,'won');assert.equal(g.getState().winner,'w');assert.equal(g.getState().wins,1);assert.equal(g.getState().streak,1);assert.equal(g.getState().bestStreak,1);assert.equal(g.getState().wizardUnlocked,true);assert.equal(g.importSave(s),false);assert.equal(readArcadeChessStats(other,storage).wizard,false);
 const reopen=createArcadeChessGame({hero,storage});assert.equal(reopen.getState().wizardUnlocked,true);assert.ok(reopen.cycleSet());assert.equal(reopen.getState().visualTheme,'wizard');reopen.start();const loss=fixture(reopen,'f2-f3 e7-e5 g2-g4','valid-loss-001');assert.ok(reopen.importSave(loss));reopen.setPaused(false);tick(reopen,25);assert.equal(reopen.getState().mode,'lost');assert.equal(reopen.getState().losses,1);assert.equal(reopen.getState().streak,0);assert.equal(reopen.getState().bestStreak,1);
});
test('joined controller black turn rejects owner, flips board; hotseat accepts alternate touch and never changes solo stats',()=>{
 const storage=memory(),hero={profileId:'h'},g=createArcadeChessGame({hero,storage});assert.ok(g.setPlayerCount(2));g.start();tap(g,'e2');tap(g,'e4');assert.equal(g.inspect().flip,true);tick(g,8);const before=g.inspect().position.board.slice();tap(g,'e7',true);tap(g,'e5',true);assert.deepEqual(g.inspect().position.board,before);
 // Black cursor begins on its king. Use the joined controller only, in flipped screen coordinates.
 const go=(x,y,n=1)=>{for(let i=0;i<n;i++){g.update(.05,{p2:{x,y}});g.update(.05,{p2:{}});}};
 go(0,-1);g.update(.05,{p2:{action:true}});assert.equal(g.inspect().selected,chessIndex('e7'));go(0,-1,2);g.update(.05,{p2:{action:true}});assert.equal(g.inspect().position.board[chessIndex('e5')],'p');assert.equal(g.inspect().flip,false);assert.equal(g.exportSave(),null);
 const h=createArcadeChessGame({hero,storage});h.cycleMode();h.start();tap(h,'f2');tap(h,'f3');tick(h,8);tap(h,'e7',true);tap(h,'e5',true);tick(h,8);tap(h,'g2');tap(h,'g4');tick(h,8);tap(h,'d8',true);tap(h,'h4',true);assert.equal(h.getState().winner,'b');assert.equal(h.getState().mode,'won');assert.equal(readArcadeChessStats(hero,storage).wins,0);assert.equal(readArcadeChessStats(hero,storage).losses,0);assert.equal(readArcadeChessStats(hero,storage).wizard,false);
});
test('dedicated physical game and FLX3 authored row are present, not earned against player profile',()=>{
 const cab=FELIX_ARCADE_CABINETS.find(c=>c.id==='arcade-chess');assert.ok(cab.playable);assert.equal(cab.x,190);assert.equal(cab.dir,4);const p=arcadeCabinetAccess(cab);assert.ok(p.y<cab.y);
 assert.equal(readArcadeRankings('arcade-chess')[0].initials,'FLX');assert.equal(readArcadeRankings('arcade-chess')[0].score,3);assert.equal(readArcadeBest('arcade-chess',{profileId:'a'}),0);
});
