import {chessAfterMove, chessCheckers, chessIndex, chessInCheck, chessSquare, legalChessMoves} from './wildbound-chess.mjs';

const names = {p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king'};
const name = piece => names[piece.toLowerCase()];
const center = ['d4','e4','d5','e5'].map(chessIndex);
const step = (move, line, target) => ({
  from: chessIndex(move.slice(0,2)), to: chessIndex(move.slice(2)), line,
  target: target ? chessIndex(target) : null
});

// White's lines invite a move. Black's lines belong to the rival and only
// appear with Think out loud. Targets mark the point of the move on the board.
export const chessLegends = [
  {
    id:'italian', opening:'Italian Game', title:'The Battle of the Two Knights',
    lesson:'Bring out your pieces with a job to do. Both bishops now aim at a pawn beside the enemy king.',
    steps:[
      step('e2e4','King Aldric needs the crossing. Send a pawn to e4 to open the road for your bishop and queen.'),
      step('e7e5','I’ll meet you at the crossing. My pawn on e5 will stop yours and watch d4.', 'd4'),
      step('g1f3','Ride out with Sir Galen. From f3 your knight attacks the pawn on e5.', 'e5'),
      step('b8c6','You’re after my e5 pawn. I’ll bring the Bone Knight to c6 so he can take back if you take it.', 'e5'),
      step('f1c4','From the hill on c4, Bishop Lucien can see f7. Only the king guards that pawn.', 'f7'),
      step('f8c5','I see your bishop eyeing f7. I’ll aim mine at f2, the same weak spot in your camp.', 'f2')
    ]
  },
  {
    id:'queens-gambit', opening:'Queen’s Gambit', title:'The Queen’s Bargain',
    lesson:'Elowen traded a pawn for space. Your two pawns hold the center. Can you bring a knight up to support them?',
    steps:[
      step('d2d4','Queen Elowen wants the valley. Occupy d4 and put the far bank at e5 under guard.', 'e5'),
      step('d7d5','I’ll plant my flag on d5. Your pawn can’t march past mine. How will you draw me away?', 'd4'),
      step('c2c4','Offer the c-pawn as bait. If the guard on d5 takes it, the road to e4 opens.', 'd5'),
      step('d5c4','I’ll take your offer on c4. I’m a pawn ahead, but I’ve left the valley at d5.', 'd5'),
      step('e2e4','Elowen’s bargain paid off. Put a second pawn beside the first and claim the center.', 'd4')
    ]
  },
  {
    id:'spanish', opening:'Ruy Lopez', title:'The Knight and the Pale Bishop',
    lesson:'The bishop still watches c6. Sometimes you can put pressure on a pawn by threatening its guard.',
    steps:[
      step('e2e4','Sir Roland needs a road through the valley. Push to e4 to free the bishop on f1.', 'f1'),
      step('e7e5','I’ll close the road at e5. Your pawn can’t advance while mine stands here.', 'e4'),
      step('g1f3','Ride to f3. Make the enemy find a guard for the pawn on e5.', 'e5'),
      step('b8c6','My knight can guard e5 from c6. Now I’ll have a reply if you take that pawn.', 'e5'),
      step('f1b5','The Pale Bishop has a trick. From b5, threaten the knight guarding e5.', 'c6'),
      step('a7a6','I need that knight. I’ll send a pawn to a6 and make your bishop decide whether to stay.', 'b5'),
      step('b5a4','Slip back along the ridge to a4. Your bishop escapes the pawn and still eyes the knight.', 'c6')
    ]
  },
  {
    id:'sicilian', opening:'Sicilian Defense', title:'The Serpent of the Western Marsh',
    lesson:'The Serpent traded a flank pawn for a central pawn. Your knight holds d4, but watch the attack on e4.',
    steps:[
      step('e2e4','Take the main road to e4. Watch how the Serpent of the Marsh answers from the side.'),
      step('c7c5','I’ll come through the marsh at c5. If you advance to d4, my pawn can strike from the side.', 'd4'),
      step('g1f3','Bring your knight to f3. It can ride to d4 if the marsh patrol strikes.', 'd4'),
      step('d7d6','I’ll station a pawn on d6. It guards e5 and opens a diagonal for my bishop on c8.', 'e5'),
      step('d2d4','Challenge the marsh patrol on d4. Your knight is ready to take back.', 'f3'),
      step('c5d4','I’ll trade my side pawn for your central pawn. Later my rook could use the road down the c-file.', 'c5'),
      step('f3d4','Let the cavalry take back on d4. From the center your knight can reach eight squares.'),
      step('g8f6','I’ll bring out my knight with a threat. Who will defend your pawn on e4?', 'e4')
    ]
  },
  {
    id:'caro-kann', opening:'Caro-Kann Defense', title:'The Fortress of the Hollow King',
    lesson:'The Hollow King let his bishop out before closing the gate. Find a way to develop your own bishop.',
    steps:[
      step('e2e4','March into the valley on e4. This time the Hollow King has prepared his fortress.'),
      step('c7c6','First I’ll build a supply line. My pawn on c6 will guard the next one I send to d5.', 'd5'),
      step('d2d4','Claim d4 while the fortress is quiet. Two pawns together control a wider stretch of ground.', 'e4'),
      step('d7d5','Now I’ll challenge your e4 pawn. If you take mine on d5, my c6 pawn can take back.', 'e4'),
      step('e4e5','Advance to e5. Your pawn takes space and makes f6 dangerous for the enemy knight.', 'f6'),
      step('c8f5','I’ll slip my bishop through the gate before I close it with a pawn on e6.', 'e6'),
      step('g1f3','Send a knight to f3 to guard the outpost on e5.', 'e5'),
      step('e7e6','Now I can seal the gate. My e6 pawn guards d5, and my bishop is already outside.', 'd5')
    ]
  }
];

export function lessonProgress(game, id) {
  const chapter = chessLegends.find(entry => entry.id === id);
  if (!chapter) return {};
  const {steps} = chapter;
  for (let i=0; i<Math.min(game.cursor,steps.length); i++) {
    const actual=game.moves[i];
    if (steps[i].from!==actual.from || steps[i].to!==actual.to) return {chapter, diverged:true};
  }
  return {chapter, next:steps[game.cursor], complete:game.cursor>=steps.length};
}

// Use only a legal reply to the exact line the player chose. A different move
// immediately hands the position back to the normal rival at its chosen level.
export function lessonReply(game, id) {
  if (game.position.turn!=='b') return null;
  const {next}=lessonProgress(game,id);
  return next && legalChessMoves(game.position,next.from).find(m=>m.to===next.to);
}

const value = piece => 'pnbrq'.indexOf(piece.toLowerCase());
function bestCapture(moves) {
  return moves.filter(m=>m.capture).sort((a,b)=>value(b.capture)-value(a.capture))[0];
}

// Describe concrete consequences of the move chosen by the worker. The same
// function works on a replay, using the stored position before that move.
export function rivalPlan(before, move) {
  const after=chessAfterMove(before,move), here=chessSquare(move.to), unit=name(move.piece);
  const plans=(line,target=null)=>({line, target});
  const check=chessInCheck(after), replies=legalChessMoves(after);
  if (!replies.length) return plans(check ?
    `With my ${unit} on ${here}, your king is in check and there’s no escape. That’s checkmate.` :
    `My ${unit} goes to ${here}. Your king is safe, but you have no move. That’s stalemate.`);
  if (move.tower!==undefined) return plans(`I’ll castle ${move.to>move.from?'kingside':'queenside'}. My king gets shelter on ${here} and my rook comes in to ${chessSquare(move.towerTo)}.`,move.towerTo);
  if (move.promote) return plans(`My pawn reaches ${here}. I’ll turn it into a ${name(move.promote)}${check?' with check':''}.`);
  if (move.takeAt!==undefined) return plans(`You just moved two squares. I can take your pawn on ${chessSquare(move.takeAt)} by passing through to ${here}. That’s en passant.`,move.takeAt);
  if (check) {
    const attacker=[...chessCheckers(after)][0];
    return plans(`I’ll play my ${unit} to ${here}. ${attacker===move.to?'That gives check':`My ${name(after.board[attacker])} on ${chessSquare(attacker)} gives check`}. How will you protect your king?`,after.board.indexOf('K'));
  }
  if (chessInCheck(before)) return plans(`I have to answer your check. I’ll ${move.capture?'take your '+name(move.capture)+' on':unit==='king'?'move my king to':'block the attack with my '+unit+' on'} ${here}.`);
  if (move.capture) {
    const reply=replies.find(m=>m.capture && (m.takeAt??m.to)===move.to);
    return plans(`I’ll take your ${name(move.capture)} on ${here} with my ${unit}. ` +
      (reply?`Your ${name(reply.piece)} on ${chessSquare(reply.from)} could take back.`:'You can’t take it straight back.'),reply?.from);
  }
  const threats=legalChessMoves({...after,turn:'b',enPassant:-1},move.to);
  const target=bestCapture(threats);
  const second=target && bestCapture(threats.filter(m=>m.to!==target.to));
  if (second) return plans(`I can fork two pieces from ${here}. My ${unit} will threaten both ${chessSquare(target.to)} and ${chessSquare(second.to)}. Can you save both?`,target.to);
  const danger=legalChessMoves({...before,turn:'w',enPassant:-1}).find(m=>m.capture && m.to===move.from);
  if (danger && !replies.some(m=>m.capture && (m.takeAt??m.to)===move.to)) {
    const escape=`Your ${name(danger.piece)} on ${chessSquare(danger.from)} threatens my ${unit}. I’ll slip away to ${here}`;
    return plans(escape+(target?` and attack ${chessSquare(target.to)} in return.`:'.'),target?.to??danger.from);
  }
  if (target) return plans(`I’ll put my ${unit} on ${here} to attack your ${name(target.capture)} on ${chessSquare(target.to)}. Will you move it or defend it?`,target.to);
  const central=threats.find(m=>center.includes(m.to));
  if (unit==='pawn') {
    const watched=[7,9].map(d=>move.to+d).filter(s=>s<64&&Math.abs((s&7)-(move.to&7))===1);
    const goal=watched.find(s=>center.includes(s))??watched[0];
    const passer=replies.find(m=>m.takeAt===move.to);
    if (passer) return plans(`I’ll push two squares to ${here}. For this turn only, you can take my pawn en passant on ${chessSquare(passer.to)}.`,passer.to);
    // A pawn can slide along the line of a pin without being free to take.
    const board=after.board.slice();
    board[move.to]=null;
    const [pin]=chessCheckers({...after,board,turn:'b'});
    if (pin!=null) return plans(`Your ${name(board[pin])} on ${chessSquare(pin)} pins my pawn to my king. I can push to ${here}, but taking diagonally would expose my king.`,pin);
    if ((move.to>>3)===6) return plans(`I’ll push to ${here}. One more step and I can promote. How will you stop my pawn?`,move.to+8);
    if (after.board[goal]) return plans(`I’ll send a pawn to ${here} to guard my ${name(after.board[goal])} on ${chessSquare(goal)}.`,goal);
    return plans(`I’ll push my pawn to ${here}. From there it watches ${chessSquare(goal)} on the diagonal.`,goal);
  }
  if (unit==='king') return plans(`I’ll move my king to ${here}. Your pieces can’t attack that square right now.`);
  if (central) return plans(`I’ll bring my ${unit} to ${here}. That gives me a route into the center through ${chessSquare(central.to)}.`,central.to);
  const option=threats.find(m=>m.to!==move.from);
  if(option)return plans(`My ${unit} goes to ${here}. I’m keeping ${chessSquare(option.to)} in reach if you leave the way clear.`,option.to);
  return plans(`I’ll move my ${unit} from ${chessSquare(move.from)} to ${here}. Can you spot what I’ve left behind?`);
}

const cue=(focus,line,target)=>({focus,line,target});
const capturedSquare=m=>m.takeAt??m.to;
const points={p:1,n:3,b:3,r:5,q:9,k:0};
const worth=piece=>points[piece.toLowerCase()];

// A legal recapture matters more than geometric control (a defender may be pinned).
function exchange(position,move) {
  const replies=legalChessMoves(chessAfterMove(position,move));
  const back=replies.find(r=>r.capture && capturedSquare(r)===move.to);
  return {back, gain:worth(move.capture)-(back?worth(move.piece):0)};
}

function mateInOne(position,moves) {
  return moves.find(m=>{
    const next=chessAfterMove(position,m);
    return chessInCheck(next)&&!legalChessMoves(next).length;
  });
}

function preview(position,move) {
  const after=chessAfterMove(position,move), replies=legalChessMoves(after);
  const square=chessSquare(move.to), check=chessInCheck(after);
  const ask=(line,target)=>cue('Imagine '+square,line,target);
  if(!replies.length) return ask(check?'Checkmate. Which pieces cover the escape squares?':'Stalemate. Can you leave their king a move?');
  const mate=mateInOne(after,replies);
  if(mate)return ask('Their '+name(mate.piece)+' could mate on '+chessSquare(mate.to)+'. Which line to your king needs closing?',mate.to);
  if(check) return ask(replies.length===1?'Only one legal reply to this check. Can you find it and plan your next move?':
    'Check. Which reply would you least want to face? Calculate one move further.');
  const hit=replies.find(r=>r.capture && capturedSquare(r)===move.to);
  if(hit) {
    const attacker='Their '+name(hit.piece)+' on '+chessSquare(hit.from);
    if(hit.takeAt!=null)return ask(attacker+' can take en passant. Which lines would that open?',hit.from);
    return ask(attacker+(move.capture?' can take back. Count what each side loses.':' can take your '+name(move.piece)+'. What would you get in return?'),hit.from);
  }
  const loose=bestCapture(replies.filter(r=>r.capture && exchange(after,r).gain>0));
  if(loose)return ask('They can take your '+name(loose.capture)+' on '+chessSquare(loose.to)+'. Does your move create a stronger threat?',loose.to);
  if(move.capture)return ask('No immediate recapture. Can they gain time with a check or a threat elsewhere?');
  const white={...after,turn:'w',enPassant:-1};
  const options=legalChessMoves(white,move.to);
  const attack=bestCapture(options);
  if(attack)return ask('You attack the '+name(attack.capture)+' on '+chessSquare(attack.to)+'. Can they defend it while attacking you?',attack.to);
  if(move.tower!=null)return ask('Which pawn protects your king now? How could your opponent undermine it?');
  const central=center.filter(s=>move.piece==='P' ? [7,9].includes(move.to-s) && Math.abs((move.to&7)-(s&7))===1 : options.some(m=>m.to===s));
  if(central.length && move.piece!=='K')
    return ask('Your '+name(move.piece)+' eyes '+central.map(chessSquare).join(' and ')+'. How could they challenge your control of the center?',central[0]);
  if(move.piece==='N')return ask('From here your knight has '+options.length+' legal moves if they pass. Could it do more elsewhere?');
  const opened=position.board.findIndex((p,i)=>p && 'BQR'.includes(p) && after.board[i]===p &&
    legalChessMoves(white,i).length>legalChessMoves(position,i).length);
  if(opened>=0)return ask('Your '+name(position.board[opened])+' on '+chessSquare(opened)+' gains room. Which new square would make it most useful?',opened);
  return ask('Switch sides. What check, capture or threat would you try against this move?');
}

export function freePlayTip(position, selected, destination) {
  const moves=legalChessMoves(position,selected??undefined);
  const candidate=moves.find(m=>m.to===destination);
  if(candidate?.promote)return cue('Promotion','Compare a queen with a knight. Which gives check? Could either stalemate?');
  if(candidate)return preview(position,candidate);
  if(chessInCheck(position)) {
    const checkers=[...chessCheckers(position)], checker=checkers[0];
    if(checkers.length>1)return cue('Double check','Only a king move works. Which escape square leaves the fewest follow-up checks?');
    const ways=new Set(legalChessMoves(position).map(m=>capturedSquare(m)===checker?'capture':m.piece==='K'?'king move':'block'));
    return cue('In check','The '+name(position.board[checker])+' on '+chessSquare(checker)+' gives check. '+(ways.size===1?'Find a '+[...ways][0]+'.':'Compare your options — '+[...ways].join(' or ')+'.'),checker);
  }
  if(selected!=null) {
    if(!moves.length)return cue('Mobility','This piece has no legal move. What blocks it or ties it to your king?');
    const take=bestCapture(moves);
    if(take)return cue('Count the exchange','Before taking on '+chessSquare(take.to)+', which piece could take back?',take.to);
    return cue('Compare moves','Point to a legal square to test it. Which move improves this piece without leaving another exposed?');
  }
  const black={...position,turn:'b',enPassant:-1};
  const threats=legalChessMoves(black);
  const mate=mateInOne(black,threats);
  if(mate)return cue('Mate threat','If you pass, their '+name(mate.piece)+' can mate on '+chessSquare(mate.to)+'. How can you stop it?',mate.to);
  const danger=bestCapture(threats.filter(m=>m.capture && exchange(black,m).gain>0));
  if(danger)return cue('Their threat','The '+name(danger.piece)+' on '+chessSquare(danger.from)+' attacks your '+name(danger.capture)+' on '+chessSquare(danger.to)+'. Can you save it while making a threat?',danger.to);
  const take=bestCapture(moves.filter(m=>m.capture && exchange(position,m).gain>0));
  if(take)return cue('Count the exchange','Look at the '+name(take.capture)+' on '+chessSquare(capturedSquare(take))+'. After all the recaptures, who comes out ahead?',capturedSquare(take));
  if(['e4','d4'].every(s=>moves.some(m=>m.piece==='P'&&m.to===chessIndex(s)&&m.from-m.to===16))&&position.board[61]==='B'&&position.board[58]==='B')
    return cue('Compare moves','Compare e4 and d4. Which bishop does each free, and which central square does the pawn attack?');
  if(moves.some(m=>m.tower!=null))return cue('King safety','If you delay castling, how could they open the center against your king?');
  const develop=moves.find(m=>'NB'.includes(m.piece)&&m.from>=56);
  if(develop) {
    // Compare a more mobile destination with a more restricted one.
    const squares=moves.filter(m=>m.from===develop.from).map(m=>{
      const next={...chessAfterMove(position,m),turn:'w',enPassant:-1};
      return {square:chessSquare(m.to),mobility:legalChessMoves(next,m.to).length};
    }).sort((a,b)=>b.mobility-a.mobility).map(option=>option.square);
    return cue('Improve a piece','Your '+name(develop.piece)+' is still on '+chessSquare(develop.from)+'. '+(squares.length>1?
      'Compare '+squares[0]+' and '+squares.at(-1)+'. Which gives it more useful moves?':
      'Would moving to '+squares[0]+' help you fight for the center?'),develop.from);
  }
  return cue('Make a plan','Which piece does the least work? Pick a better square, then look for their strongest reply.');
}
