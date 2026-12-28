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

test('pass and play restores Black to move without changing old solo saves', () => {
  const board = new WildboundChess({level:2});
  move(board,'e2','e4');
  const solo = board.save();
  assert.equal(new WildboundChess(solo).passAndPlay,false);
  assert.equal(new WildboundChess({...solo,passAndPlay:'false'}).passAndPlay,false);
  board.passAndPlay = true;
  const shared = new WildboundChess(JSON.parse(JSON.stringify(board.save())));
  assert.equal(shared.passAndPlay,true);
  assert.equal(shared.position.turn,'b');
  assert.deepEqual(shared.save(),{...solo,passAndPlay:true});
  move(shared,'d7','d5');
  shared.undo();
  assert.equal(new WildboundChess(shared.save()).position.turn,'b');
  assert.ok(shared.redo());
  assert.equal(shared.position.turn,'w');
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

test('straight view narrows at the far side and retains accurate pointer targets',()=>{
 const view=chessView(-CHESS_VIEW_STEP);
 const width=y=>view.point(8,y)[0]-view.point(0,y)[0];
 assert.ok(width(0)<width(8) && width(0)>.8*width(8));
 for(const x of [.01,3.95,7.99]) for(const y of [.01,4.95,7.99]){
  const [u,v]=view.cell(...view.point(x,y));
  assert.ok(Math.abs(u-x)<1e-8 && Math.abs(v-y)<1e-8);
 }
});

test('wizard capture strikes, defeats and occupies, including en passant',async()=>{
 const {wizardFrame,chessTiming}=await import('../src/wildbound-chess-armies.mjs');
 for(const target of [[42,26],[42,52]]){
  const motion=chessTiming({from:36,to:27,piece:'P',capture:'p',takeAt:target[1]===52?35:undefined},true);
  const at=ms=>wizardFrame([0,52],[42,26],target,ms,motion);
  assert.equal(at(0).actor.x,0);
  assert.ok(at(motion.hit).victim.flash && at(motion.hit).actor.strike>.9);
  assert.deepEqual([at(motion.hit).actor.x,at(motion.hit).actor.y],[42,26]);
  assert.equal(at(motion.hit+100).victim.clip,'hurt');
  assert.equal(at(motion.hit+510).victim.clip,'death');
  assert.equal(at(motion.occupy).victim,null);
  const end=at(motion.duration).actor;
  assert.deepEqual([end.x,end.y],[42,26]);
 }
});

test('both armies use native joint tracks for travel, attacks and death',async()=>{
 const {soldierPose}=await import('../src/wildbound-chess-armies.mjs');
 const clips=new Set();
 for(const piece of 'PNBRQKpnbrqk'){
  const team={undead:piece===piece.toLowerCase()};
  const sample=(clip,phase,direction=6)=>soldierPose({piece,clip,phase,direction},team);
  const {points,clip}=sample('attack',.5);
  clips.add(clip);
  assert.notDeepEqual(points.handR,sample('attack',0).points.handR);
  assert.ok(sample('death',1).points.head.y>points.head.y+15);
  for(let d=0;d<8;d++){
   const a=sample('walk',0,d).points,b=sample('walk',.25,d).points;
   assert.notDeepEqual(a.kneeL,b.kneeL);
   assert.deepEqual(a.footR,sample('walk',1,d).points.footR);
  }
 }
 assert.deepEqual(clips,new Set(['punch_right','slash','swipe_big','cast','scythe_reap']));
});

test('check indicators include every checking piece and stop at blockers',async()=>{
 const {chessCheckers}=await import('../src/wildbound-chess.mjs');
 for(const [fen,names] of [
  ['4r2k/8/8/8/1b6/8/8/4K3 w - - 0 1',['e8','b4']],
  ['4r2k/8/8/8/1b6/2P5/4P3/4K3 w - - 0 1',[]],
  ['7k/8/8/8/8/5n2/3p4/4K3 w - - 0 1',['f3','d2']],
  ['4k3/3P4/8/8/8/8/8/K7 b - - 0 1',['d7']]
 ]){
  const pos=chessPosition(fen);
  assert.deepEqual(chessCheckers(pos),new Set(names.map(chessIndex)));
  assert.equal(chessInCheck(pos),!!names.length);
 }
});

test('bishops cast in place until the defender falls, then walk to the target',async()=>{
 const {wizardFrame,chessTiming,soldierPose}=await import('../src/wildbound-chess-armies.mjs');
 for(const target of [[0,26],[291,0],[-84,-52]]){
  const m=chessTiming({from:34,to:13,piece:'B',capture:'p'},true);
  const at=ms=>wizardFrame([0,0],target,target,ms,m);
  assert.ok(at(400).actor.spell.flight>0);
  for(const ms of [0,300,400,m.hit,m.hit+820,m.occupy-1]){
   const {actor}=at(ms);
   assert.deepEqual([actor.x,actor.y],[0,0]);
   for(const undead of [false,true])assert.equal(soldierPose({...actor,piece:'b'},{undead}).tool,'wand');
  }
  assert.equal(at(m.occupy).victim,null);
  assert.equal(at(m.occupy).actor.clip,'walk');
  assert.deepEqual([at(m.duration).actor.x,at(m.duration).actor.y],target);
 }
});

test('rooks charge during attacks but walk around the king when castling',async()=>{
 const {wizardFrame,chessTiming}=await import('../src/wildbound-chess-armies.mjs');
 for(const x of [-84,84]){
  const m=chessTiming({from:56,to:24,piece:'R',capture:'p'},true);
  const at=ms=>wizardFrame([0,0],[x,0],[x,0],ms,m);
  assert.ok(at(m.hit-80).actor.charge && at(m.hit).victim.flash);
  assert.equal(at(m.duration).actor.x,x);
  const castle=wizardFrame([0,0],[x,0],[x,0],650,{duration:1300},true);
  assert.equal(castle.actor.clip,'walk');
  assert.ok(Math.abs(castle.actor.y)>5);
 }
});

test('walk duration scales with board distance and classic moves stay short',async()=>{
 const {wizardFrame,chessTiming}=await import('../src/wildbound-chess-armies.mjs');
 for(const piece of 'PNBRQKpnbrqk'){
  const move={piece,from:0,to:7};
  const timing=chessTiming(move,true);
  assert.equal(timing.duration,7*chessTiming({...move,to:1},true).duration);
  assert.equal(wizardFrame([0,0],[210,0],[210,0],1500,timing).actor.clip,'walk');
  assert.equal(chessTiming({...move,capture:'P'},false).duration,225);
 }
});

test('only adjacent allies of the victim react, including en passant and board edges',async()=>{
 const {captureWitnesses}=await import('../src/wildbound-chess-armies.mjs');
 const board=Array(64).fill(null);
 board[7]='p';board[8]='R';board[9]='p';board[16]='p';board[17]='Q';board[18]='p';
 assert.deepEqual(captureWitnesses(board,{to:8,capture:'p'}),[9,16]);
 assert.deepEqual(captureWitnesses(board,{to:0,takeAt:8,capture:'p'}),[9,16]);
 assert.deepEqual(captureWitnesses(board,{to:8}),[]);
});

test('pawn speeches roll once at 10 percent on qualifying moves only',async()=>{
 const {pawnSpeech}=await import('../src/wildbound-chess-armies.mjs');
 for(const [piece,from,to,capture,line] of [
  ['P',52,36,null,'Charge!'],['p',12,28,null,'Charge!'],
  ['P',36,27,'p','tap my nose 1, 2, 3 Capture diagonally!'],
  ['p',35,44,'P','tap my nose 1, 2, 3 Capture diagonally!']
 ]){
   const move={piece,from,to,capture};
   let rolls=0;
   assert.equal(pawnSpeech(move,()=>{rolls++;return .0999}),line);
   assert.equal(rolls,1);
   assert.equal(pawnSpeech(move,()=>.1),null);
 }
 for(const [piece,from,to] of [['P',52,44],['p',20,36],['R',52,36]])
   assert.equal(pawnSpeech({piece,from,to},()=>assert.fail('unexpected roll')),null);
});

test('the two armies face the opposing rank at every stop',async()=>{
 const {armyDirection}=await import('../src/wildbound-chess-armies.mjs');
 for(let i=0;i<8;i++){
  const view=chessView(i*Math.PI/4);
  assert.equal(armyDirection(view,'w'),(5+i)%8);
  assert.equal(armyDirection(view,'b'),(1+i)%8);
 }
});

test('seats follow history and cheers continue for every winner',async()=>{
 const {chessSpectators,crowdEvent,crowdEmote,witnessReactions}=await import('../src/wildbound-chess-crowd.mjs');
 const game=new WildboundChess();
 for(const pair of ['b2b4','a7a5','b4a5','b7b6','a5b6','c7b6'])move(game,pair.slice(0,2),pair.slice(2));
 assert.equal(chessSpectators(game).w.length,1);
 assert.equal(chessSpectators(game).b.length,2);
 const cheers=new Set(),groans=new Set(),faces=new Set();
 let silent=0;
 for(let i=0;i<1000;i++){
   const e=crowdEvent(game,{wizard:true,started:0,hit:300,occupy:1380},()=>i/1000);
   const nearby=witnessReactions([8,9,10,11],e.seed);
   assert.deepEqual(nearby,witnessReactions([8,9,10,11],e.seed));
   assert.ok(nearby.length<=2);
   for(const {roll} of nearby)faces.add((roll>>>3)%9);
   const cheer=crowdEmote('b',0,800,e,null);
   const boo=crowdEmote('w',0,800,e,null);
   const arrival=crowdEmote('w',0,2900,e,null,true);
   if(!nearby.length&&!cheer&&!boo&&!arrival)silent++;
   if(i>=600)assert.ok(!nearby.length&&!cheer&&!boo&&!arrival);
   if(cheer){assert.ok(!cheer.boo);cheers.add(cheer.icon);}
   if(boo){assert.ok(boo.boo);groans.add(boo.icon);}
   assert.equal(e.arrival,1380);
 }
 assert.ok(silent>=400&&silent<800);
 assert.deepEqual([cheers.size,groans.size,faces.size],[9,7,9]);
 game.undo();
 assert.equal(chessSpectators(game).w.length,0);
 game.redo();
 assert.equal(chessSpectators(game).w.length,1);
 for(const pair of ['f2f3','e7e5','g2g4','d8h4'])move(game,pair.slice(0,2),pair.slice(2));
 assert.equal(game.status.winner,'b');
 const check=crowdEvent(game,{wizard:true,started:0,duration:900},()=>.2);
 assert.ok(Array.from({length:15},(_,i)=>crowdEmote('b',i,1400,check,null)).some(Boolean));
 assert.equal(crowdEmote('w',0,1300,check,null),null);
 for(let i=0;i<64;i++){
  const icons=new Set();
  for(let ms=60000;ms<160000;ms+=500){
   const emote=crowdEmote('b',i,ms,null,'b');
   if(emote)icons.add(emote.icon);
   assert.equal(crowdEmote('w',i,ms,null,'b'),null);
  }
  assert.ok(icons.size>=3);
 }
 assert.deepEqual(chessSpectators(new WildboundChess()),{w:[],b:[]});
});

test('captured armies enter once and rest at visible rail anchors through every angle',async()=>{
 const {railPose,spectatorsAt}=await import('../src/wildbound-chess-crowd.mjs');
 const {chessView}=await import('../src/wildbound-chess-view.mjs');
 const bounds={left:2,right:390,top:0,bottom:255};
 for(let step=0;step<32;step++)for(const side of ['w','b'])for(let i=0;i<15;i++){
  const view=chessView(step*Math.PI/16);
  const arrival=railPose(view,side,i,500,500,bounds);
  const end=railPose(view,side,i,1300,1300,bounds);
  const later=railPose(view,side,i,70000,Infinity,bounds);
  assert.equal(arrival.moving,true);
  assert.equal(end.moving,false);
  assert.deepEqual([end.x,end.y],[later.x,later.y]);
  for(const u of [arrival,end])assert.ok(u.x>=28&&u.x<=364&&u.y>=53&&u.y<=241);
 }
 const view=chessView(),pawn={capture:'P'},queen={capture:'Q'};
 const fake={spectators:{w:[pawn,queen],b:[]},drawnView:view,arrivals:new Map(),railBounds:bounds,
  vignette:{actors:[{id:pawn,emote:'sad',text:'Your Majesty.'},{id:queen,emote:'heart',text:'You did well.'}],id:'queen-comfort',move:'approach',started:1000,duration:2850}};
 const baseline=railPose(view,'w',0,1000,Infinity,bounds);
 const approaching=spectatorsAt(fake,1300,null)[0];
 assert.ok(approaching.moving&&Math.hypot(approaching.x-baseline.x,approaching.y-baseline.y)>.1);
 assert.equal(spectatorsAt(fake,1850,null)[0].scene.text,'Your Majesty.');
 const atRest=spectatorsAt(fake,4000,null)[0];
 assert.deepEqual([atRest.x,atRest.y],[baseline.x,baseline.y]);
 assert.equal(atRest.moving,false);
});

test('pawn captures walk directly on their legal diagonal at every view, including en passant',async()=>{
 const {wizardFrame,chessTiming}=await import('../src/wildbound-chess-armies.mjs');
 const {chessView}=await import('../src/wildbound-chess-view.mjs');
 for(const [fen,from,to] of [
  ['4k3/8/3p4/4P3/8/8/8/4K3 w - - 0 1','e5','d6'],
  ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1','e5','d6'],
  ['4k3/8/8/8/4pP2/8/8/4K3 b - f3 0 1','e4','f3'],
 ]){
  const start=chessIndex(from),end=chessIndex(to);
  const moves=legalChessMoves(chessPosition(fen),start);
  const m=moves.find(m=>m.to===end&&m.capture);
  assert.ok(m);
  assert.equal(moves.some(m=>m.capture&&((m.from&7)===(m.to&7)||(m.from>>3)===(m.to>>3))),false);
  const motion={...m,...chessTiming(m,true)};
  for(let i=0;i<8;i++){
   const v=chessView(i*Math.PI/4), center=id=>v.point((id&7)+.5,(id>>3)+.5);
   const a=center(start),b=center(end),c=center(m.takeAt??end);
   const dx=b[0]-a[0],dy=b[1]-a[1];
   for(const ms of [0,motion.approach/2,motion.hit,motion.occupy-1,motion.occupy+20,motion.duration]){
    const {actor,victim}=wizardFrame(a,b,c,ms,motion);
    assert.ok(Math.abs((actor.x-a[0])*dy-(actor.y-a[1])*dx)<1e-6);
    if(ms===motion.hit)assert.ok(victim?.flash);
    if(ms===motion.duration)assert.ok(Math.hypot(actor.x-b[0],actor.y-b[1])<1e-6);
   }
  }
 }
});

test('pawn captures land on the hit without a second forward step',async()=>{
 const {wizardFrame,chessTiming}=await import('../src/wildbound-chess-armies.mjs');
 for(const [fen,from,to] of [
  ['4k3/8/3p1p2/4P3/8/8/8/4K3 w - - 0 1','e5','d6'],
  ['4k3/8/8/4p3/3P1P2/8/8/4K3 b - - 0 1','e5','f4'],
  ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1','e5','d6'],
  ['4k3/8/8/8/4pP2/8/8/4K3 b - f3 0 1','e4','f3']
 ]){
  const start=chessIndex(from),end=chessIndex(to),moves=legalChessMoves(chessPosition(fen),start);
  const move=moves.find(m=>m.to===end&&m.capture);
  assert.ok(move);
  assert.ok(moves.every(m=>!m.capture || Math.abs((m.from&7)-(m.to&7))===1 &&
   (m.to>>3)-(m.from>>3)===(m.piece==='P'?-1:1)));
  const motion={...move,...chessTiming(move,true)};
  for(let angle=0;angle<16;angle++){
   const view=chessView(angle*Math.PI/8),center=id=>view.point((id&7)+.5,(id>>3)+.5);
   const a=center(start),b=center(end),target=center(move.takeAt??end);
   let progress=0;
   for(let i=0;i<=20;i++){
    const {actor}=wizardFrame(a,b,target,motion.hit*i/20,motion);
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const t=((actor.x-a[0])*dx+(actor.y-a[1])*dy)/(dx*dx+dy*dy);
    assert.ok(t>=progress-1e-8&&t<=1+1e-8);
    progress=t;
   }
   for(const ms of [motion.hit,motion.hit+200,motion.occupy,motion.duration]){
    const {actor}=wizardFrame(a,b,target,ms,motion);
    assert.ok(Math.hypot(actor.x-b[0],actor.y-b[1])<1e-6);
   }
  }
 }
});

test('en passant flanks the passing pawn at impact then recovers on the landing square',async()=>{
 const {chessTiming,wizardFrame}=await import('../src/wildbound-chess-armies.mjs');
 const move=legalChessMoves(chessPosition('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'),chessIndex('e5')).find(m=>m.takeAt!==undefined);
 const motion={...move,...chessTiming(move,true)};
 const a=[20,30],b=[0,10],target=[0,30];
 const before=wizardFrame(a,b,target,motion.approach-1,motion);
 const wind=wizardFrame(a,b,target,motion.approach+50,motion);
 const hit=wizardFrame(a,b,target,motion.hit,motion);
 const settle=wizardFrame(a,b,target,motion.hit+185,motion);
 assert.equal(before.actor.clip,'walk');
 assert.equal(before.victim.fall,undefined);
 assert.equal(wind.actor.clip,'attack');
 assert.ok(wind.actor.strike>0 && wind.actor.strike<1);
 assert.equal(hit.actor.strike,1);
 assert.deepEqual([hit.actor.x,hit.actor.y],b);
 assert.equal(hit.victim.clip,'hurt');
 assert.equal(settle.actor.direction,before.actor.direction);
 assert.equal(settle.actor.clip,'idle');
 assert.deepEqual([settle.actor.x,settle.actor.y],b);
});

test('capture-source hints mark the attacker, count en passant and ignore an illegal pin',async()=>{
 const {chessCaptureSources}=await import('../src/wildbound-chess.mjs');
 const ep=chessPosition('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
 assert.deepEqual([...chessCaptureSources(ep)],[chessIndex('e5')]);
 const pinned=chessPosition('k3r3/8/8/8/8/3p4/4P3/4K3 w - - 0 1');
 assert.equal(chessCaptureSources(pinned).has(chessIndex('e2')),false);
 assert.equal(chessCaptureSources(chessPosition()).size,0);
});

test('Wizard Chess accepts wands carried by the player and excludes storage',async()=>{
 const {canPlayWizardChess}=await import('../src/wildbound-chess-ui.mjs');
 const pumpkin={type:'album_godmother_relic',qty:1};
 const bag={type:'relic_bag',contents:[pumpkin]};
 for(const item of [pumpkin,'wand',{type:'ice_wand'},'alley_ashwood_wand']){
  for(const hand of ['hand1','hand2'])assert.ok(canPlayWizardChess({equipment:{[hand]:item}}));
  assert.ok(canPlayWizardChess({inventory:[null,item]}));
  assert.equal(canPlayWizardChess({storage:[item]}),false);
 }
 assert.ok(canPlayWizardChess({inventory:[bag]}));
 assert.equal(canPlayWizardChess({inventory:[{type:'wand',qty:0},'staff'],storage:[bag]}),false);
});

test('regular and wizard chess keep constant camera scale throughout a turn',()=>{
  for(let step=0;step<128;step++){
    const view=chessView(step*Math.PI/64);
    const [cx,cy]=view.point(4,4);
    const [x,y]=view.point(7,6);
    const down=(y-cy)/13.7,across=(x-cx)/21/(1+.008*down);
    assert.ok(Math.abs(Math.hypot(across,down)-Math.sqrt(26))<1e-8);
    const [left,top]=view.point(-.48,-.48);
    assert.ok(left>=0&&left<CHESS_CANVAS_WIDTH&&top>=0&&top+10<CHESS_CANVAS_HEIGHT);
  }
});
