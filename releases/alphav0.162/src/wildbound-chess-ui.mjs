import {drawMeadowBoard} from './wildbound-chess-meadow.mjs';
import {chessTeacher} from './wildbound-chess-teacher-ui.mjs';
import {lessonReply} from './wildbound-chess-teacher.mjs';
import {carving,carvingSprite,hitsCarving} from './wildbound-chess-carvings.mjs';
import {facingIndex} from './player-motion.mjs';
import {tickChessAudio} from './wildbound-chess-audio.mjs';
import {createChessVignetteState} from './wildbound-chess-vignettes.mjs';
import {createChessCeremony,advanceChessCeremony,chessCeremonyFrame,createChessReview,chessReviewFrame} from './wildbound-chess-ceremony.mjs';
import {originalSlot} from './wildbound-chess-roster.mjs';
import {stationaryChess} from './chess-suspension.mjs';
import {unitCard} from './wildbound-chess-card.mjs';
import {openEndless} from './wildbound-chess-endless-ui.mjs';
import {balloon} from './wildbound-chess-balloon.mjs';
import {chessSpectators,crowdEvent,crowdEmote,witnessReactions,cheerBubble,spectatorsAt,drawSpectator,drawChessEmote,chessRailCell} from './wildbound-chess-crowd.mjs';
import {dynamicShadowsEnabled} from './shadow-settings.mjs';
import {runtimeSun} from './realtime-shadows.mjs';
import {ITEMS,itemKind} from './items.mjs';
import {SOLDIER_SCALE, armyDirection, chessIdle, teamColors, drawSoldier, chessTiming, wizardFrame, pawnSpeech, captureWitnesses, drawDefeat, drawReaction} from './wildbound-chess-armies.mjs';
import {controllerButtonNames,controllerMenuButtons} from './controls.mjs';
import {expeditionPlayers,expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {rectangle,polygon,pixelEdge,chessTile,chessOutlines,kingBadge} from './wildbound-chess-highlights.mjs';
import {CHESS_RIVALS, WildboundChess, chessCheckers, chessIndex, chessMoveHints, chessCaptureSources, chessSquare, chessThreatenedSquares, chooseChessMove, legalChessMoves} from './wildbound-chess.mjs';
import {CHESS_BOARD_RIM, CHESS_CANVAS_HEIGHT, CHESS_CANVAS_WIDTH, CHESS_VIEW_COUNT, CHESS_VIEW_STEP, chessScreenStep, chessView, portraitChessScale,chessSpectatorBounds,safeChessSpectatorAnchor} from './wildbound-chess-view.mjs';
import {answerLocalChess,cancelLocalChess,claimLocalChessDraw,finishLocalChess,localChessActivePlayer,localChessChallenge,localChessMatch,localChessOpponents,localChessPlayer,playLocalChessMove,requestLocalChess} from './wildbound-chess-local.mjs';

const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const ART_SCALE = 2;
const PORTRAITS = [
  ['...l....l...', '..lll..lll..', '..llm..mll..', '...mmmmmm...', '..mdmmmm dm..'.replace(' ',''), '..mmmhhmmm..', '...mhhhhm...', '....dddd....'],
  ['..d......d..', '..dd....dd..', '..dlllllld..', '...lmmmm l...'.replace(' ',''), '..lmdmmdml..', '..mmmmmmmm..', '...mhhhhm...', '....dddd....'],
  ['...d....d...', '..dd....dd..', '..dddddddd..', '.dmmddddmmd.', '.dmhd  dhmd.'.replaceAll(' ','m'), '..dmmllmmd..', '...dmmmmd...', '....dddd....'],
];
const PALETTES = [ ['#382925','#ac6954','#e69873','#f5d6a4'], ['#31283d','#876a97','#c58fa9','#f2cb9d'], ['#25354a','#627d97','#8db2aa','#ead77d'] ];
let activeChess;
const portraits = [];
const mid = (view, square) => view.point((square & 7) + .5, (square >> 3) + .5);
const sideOf = piece => piece === piece.toUpperCase() ? 'w' : 'b';
const sideName = side => side === 'w' ? 'White' : 'Black';
const cellName = (p, square) => `${chessSquare(square)}${p ? ` · ${p === p.toUpperCase() ? 'white' : 'black'} ${PIECES[p.toLowerCase()]}` : ' · empty'}`;
const create = (tag, css, text) => {
  const node = document.createElement(tag);
  if (css) node.className = css;
  if (text) node.textContent = text;
  return node;
};


function portraitSource(level) {
  if (portraits[level]) return portraits[level];
  const canvas = create('canvas');
  Object.assign(canvas, {width:28, height:24});
  const c = canvas.getContext('2d'), colors = PALETTES[level];
  for (const [j, row] of PORTRAITS[level].entries()) {
    for (const [i, pixel] of [...row].entries()) {
      const shade = 'dmlh'.indexOf(pixel);
      if (shade >= 0) rectangle(c, i * 2 + 2, j * 2 + 3, 2, 2, colors[shade]);
    }
  }
  portraits[level] = canvas.toDataURL();
  return portraits[level];
}

function rivalPortrait(level) {
  const portrait = create('img', 'wb-chess-portrait');
  portrait.alt = '';
  portrait.draggable = false;
  portrait.src = portraitSource(level);
  return portrait;
}

function carvedBoardFrame(c, view) {
  const square = size => [[-size,-size],[-size,8+size],[8+size,8+size],[8+size,-size]].map(([x,y])=>view.point(x,y));
  const corners = square(0), rim = square(CHESS_BOARD_RIM), inner = square(.32);
  const lowered = ([x, y]) => [x, y + 10];
  const slope = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  polygon(c, rim.map(lowered), '#080d0c82');
  rim.forEach((corner, i) => {
    const next = rim[(i+1)%4];
    if(next[0]>corner[0])polygon(c,[corner,next,lowered(next),lowered(corner)],next[1]>corner[1]?'#755139':'#5b4034');
  });
  polygon(c, rim, '#4b362a');
  polygon(c, inner, '#b58b62');
  corners.forEach((end, i) => {
    const next = (i + 1) % 4;
    const lowerSide = rim[next][0] > rim[i][0];
    polygon(c, [inner[i], end, corners[next], inner[next]], lowerSide ? '#ae7953' : '#c69867');
    pixelEdge(c, rim[i], rim[next], '#543a2d', 2);
    pixelEdge(c, inner[i], inner[next], lowerSide ? '#c89966' : '#ebc68a');
    pixelEdge(c, end, corners[next], '#775641');
    for (let n = 1; n < 12; n++) {
      const t = n / 12, u = t + .019 + n % 3 * .008;
      const a = slope(inner[i],inner[next],t), b = slope(inner[i],inner[next],u);
      if (lowerSide) pixelEdge(c, [a[0], a[1] + 7], [b[0], b[1] + 7], n % 3 ? '#8c6447' : '#a77650');
      if (n % 4 === 2) {
        const [x,y] = slope(a,slope(end,corners[next],t),.43);
        rectangle(c,x-1,y-1,3,3,'#82634c');
        rectangle(c,x,y-1,2,2,['#e9b9bd','#acceb3','#c9b4da'][(i+Math.floor(n/4))%3]);
      }
    }
  });
  for (const [x, y] of inner) {
    rectangle(c, x - 2, y - 2, 5, 5, '#69513b');
    rectangle(c, x - 1, y - 2, 3, 4, '#cb9b64');
    rectangle(c, x - 1, y - 2, 2, 1, '#f5d799');
    rectangle(c, x, y, 2, 1, '#86644a');
  }
}

const eased = t => t * t * (3 - 2 * t);
function angleAt(state, now) {
  if (!state.rotation) return state.angle;
  const {started, from, to} = state.rotation;
  const progress = Math.max(0, Math.min(1, (now - started) / 285));
  if (progress >= 1) {
    state.angle = to;
    state.rotation = null;
    return to;
  }
  return from + (to - from) * eased(progress);
}

function boardTurning(state) {
  if(state.ceremony||state.reviewMotion)return true;
  if (state.motion?.wizard) {
    if(performance.now()-state.motion.started<state.motion.duration)return true;
    state.motion=null;
  }
  if (!state.match || !state.rotation) return false;
  angleAt(state,performance.now());
  return !!state.rotation;
}

// One shared mask keeps overlapping cast shadows at the same opacity.
// Project from the foot pivot, never from the top of the sprite.
function castBoardShadows(c,state,cart,wizard,angle) {
  const sun=runtimeSun(state.world);
  state.sunStep=Math.floor(sun.azimuth);
  const direction=sun.azimuth*Math.PI/180+angle;
  const length=Math.min(.88,.23+.43/Math.tan(sun.elevation*Math.PI/180));
  // The silhouette's width runs across the light ray. This keeps a side-lit
  // piece from collapsing to a single pixel when the sun crosses the horizon.
  const cos=Math.cos(direction), sin=Math.sin(direction);
  const {width,height}=state.canvas;
  const mx=(width/ART_SCALE-CHESS_CANVAS_WIDTH)/2,my=(height/ART_SCALE-CHESS_CANVAS_HEIGHT)/2;
  if (state.shadowMask?.canvas.width!==width || state.shadowMask?.canvas.height!==height) {
    const mask=document.createElement('canvas');
    mask.width=width;
    mask.height=height;
    state.shadowMask=mask.getContext('2d');
    state.shadowMask.imageSmoothingEnabled=false;
  }
  const mask=state.shadowMask;
  mask.clearRect(0,0,mask.canvas.width,mask.canvas.height);
  for(const item of cart){
    const x=Math.round(item.x), y=Math.round(item.y);
    mask.save();
    mask.scale(ART_SCALE,ART_SCALE);
    mask.translate(x+mx,y+my);
    mask.transform(-sin,cos*.62,length*cos,length*sin*.62,0,0);
    if(item.spectator)mask.globalAlpha=Math.max(0,Math.min(1,(item.age-120)/200));
    if(wizard) drawSoldier(mask,{...item,x:0,y:0},state.teams[sideOf(item.piece)],true);
    else {
      const sprite=carvingSprite(item.piece);
      mask.drawImage(sprite,-(sprite.width>>1),1-sprite.height);
    }
    mask.restore();
  }
  mask.save();
  mask.globalCompositeOperation='source-in';
  mask.fillStyle='#21183159';
  mask.fillRect(0,0,mask.canvas.width,mask.canvas.height);
  mask.restore();
  c.save();
  c.beginPath();
  const rim=wizard?.48:0;
  for(const [col,row] of [[-rim,-rim],[8+rim,-rim],[8+rim,8+rim],[-rim,8+rim]]) c.lineTo(...state.drawnView.point(col,row));
  c.closePath();
  if(!mx)c.clip();
  c.drawImage(mask.canvas,-mx,-my,width/ART_SCALE,height/ART_SCALE);
  c.restore();
}

function resetChessPresentation(state) {
  state.ceremony=null;
  state.reviewMotion=null;
  state.vignette=null;
  state.vignettes=createChessVignetteState(Math.floor(Math.random()*0xffffffff));
  state.arrivals.clear();
  state.crowd=null;
}

function beginChessCeremony(state) {
  resetChessPresentation(state);
  if(!state.wizard || state.game.cursor || state.game.status.outcome || matchMedia('(prefers-reduced-motion: reduce)').matches){
    state.ceremony=null;
    return;
  }
  state.ceremony=createChessCeremony(state.game.position.board,performance.now());
  animateBoard(state);
}

function castPose(view,actor,wizard,now) {
  const [x,y]=view.point(actor.x,actor.y);
  const [tx,ty]=view.point(actor.x+actor.faceX,actor.y+actor.faceY);
  return {...actor,x,y:y+(wizard?2:0),clip:actor.moving?'walk':undefined,
    idle:!actor.moving?chessIdle(now,actor.square??0):undefined,
    direction:facingIndex(tx-x,(ty-y)*21/13)};
}

function drawHandshake(c,view,{x,y,phase}) {
  const [px,py]=view.point(x,y);
  const cy=py-12+2*Math.sin(phase*Math.PI*4);
  const a=view.point(x,y-.32), b=view.point(x,y+.32);
  c.save();
  c.globalAlpha=Math.min(1,phase*10,(1-phase)*10);
  pixelEdge(c,[a[0],a[1]-11],[px,cy],'#57382e',4);
  pixelEdge(c,[b[0],b[1]-11],[px,cy],'#57382e',4);
  pixelEdge(c,[a[0],a[1]-11],[px,cy],'#e8ad78',2);
  pixelEdge(c,[b[0],b[1]-11],[px,cy],'#e8ad78',2);
  rectangle(c,px-2,cy-1,5,3,'#ffdaaa');
  rectangle(c,px,cy-8-Math.round(phase*3),2,2,'#ffe58e');
  c.restore();
}

function drawBoard(state, now = performance.now()) {
  if(state.endless)return;
  const {canvas, game, selected, focus, motion} = state;
  // A local capture finishes in the moving player's style before the seat changes.
  const wizardView = state.wizard === true && (!motion || motion.wizard);
  const portrait=state.portraitBoardMedia?.matches??false;
  // Reserve the full walking area from the opening move. Changing the canvas
  // aspect ratio on the first capture would rescale every square and pointer target.
  const mx=wizardView?72:0,my=(wizardView||portrait)?44:0;
  const width=CHESS_CANVAS_WIDTH+2*mx,height=CHESS_CANVAS_HEIGHT+2*my;
  if(canvas.width!==width*ART_SCALE||canvas.height!==height*ART_SCALE){
    canvas.width=width*ART_SCALE;
    canvas.height=height*ART_SCALE;
    state.dialog.classList.toggle('wb-chess-stage',wizardView);
  }
  const c = canvas.getContext('2d');
  c.setTransform(ART_SCALE,0,0,ART_SCALE,mx*ART_SCALE,my*ART_SCALE);
  c.imageSmoothingEnabled = false;
  c.clearRect(-mx,-my,width,height);
  const angle=angleAt(state,now);
  const view = chessView(angle, portrait), tile = view.point;
  state.drawnView = view;
  const ceremony=state.ceremony ? chessCeremonyFrame(state.ceremony,now) : null;
  const reviewing=state.reviewMotion;
  const staging=!!(ceremony||reviewing);
  const presentation=ceremony?'opening':reviewing?'review':'ready';
  if(state.dialog.dataset.chessPresentation!==presentation)state.dialog.dataset.chessPresentation=presentation;
  if(wizardView&&((state.spectators?.w?.length??0)+(state.spectators?.b?.length??0)||reviewing)){
    const clip=state.board.getBoundingClientRect();
    const rect=canvas.getBoundingClientRect();
    state.railBounds=chessSpectatorBounds(rect,clip);
  }else state.railBounds=null;
  const inspect=staging?null:state.hover??focus;
  const piece=wizardView&&!motion&&inspect>=0?game.position.board[inspect]:null;
  state.unitCard.show(piece,piece&&state.teams[sideOf(piece)],inspect>>3,0,Math.round(angle/CHESS_VIEW_STEP)+1,now,state.threatened?.has(inspect)||state.checkedKing===inspect,
    piece?originalSlot(game,inspect):undefined);
  const meadow=wizardView&&state.boardType==='meadow';
  const boardType=meadow?'meadow':'carved';
  if(state.dialog.dataset.chessBoard!==boardType)state.dialog.dataset.chessBoard=boardType;
  if(meadow){
    const scale=canvas.getBoundingClientRect().width/width;
    const breeze=matchMedia('(prefers-reduced-motion: reduce)').matches?null:now;
    const extent=drawMeadowBoard(c,view,scale?state.board.clientWidth/scale:width,portrait,!!state.rotation,breeze);
    if(state.railBounds)state.railBounds.meadow=extent;
  }else carvedBoardFrame(c, view);
  const recent = game.moves[game.cursor - 1];
  const showCheck = !staging && !motion && state.checkedKing >= 0;
  let selectedOutline, cursorOutline;
  for (let square = 0; square < 64; square++) {
    const row = square >> 3, col = square & 7;
    const points = [tile(col, row), tile(col + 1, row), tile(col + 1, row + 1), tile(col, row + 1)];
    const hint = state.hints.get(square);
    const dark = (row + col) % 2;
    const threatened = state.threatened?.has(square);
    const checking = showCheck && state.checkers.has(square);
    const capture=game.position.board[square] || (game.position.enPassant===square && game.position.board[selected]?.toLowerCase()==='p');
    chessTile(c,points,mid(view,square),{checking,threatened,selected:selected===square,hint,capture,
      recent:recent&&(recent.from===square||recent.to===square),grass:meadow,base:meadow?undefined:dark?'#9685a3':'#e1cd9d'});
    if(!meadow && !hint && selected!==square && !game.position.board[square]){
      pixelEdge(c, tile(col+.28,row+.74), tile(col+.63,row+.74), dark ? '#a797b2' : '#eedbb2');
      if (square % 3 === 1) pixelEdge(c,tile(col+.46,row+.36),tile(col+.67,row+.36),dark?'#82718f':'#c6ad7f');
    }
    if(!staging&&!motion)state.teacher.drawMark(c,points,square);
    if(!staging&&square===selected)selectedOutline=points;
    if(!staging&&square===focus&&document.activeElement===canvas)cursorOutline=points;
    if(!staging&&!motion&&state.captureSources?.has(square)&&square!==selected){
      const [cx,cy]=mid(view,square);
      // Two small gold ticks on the near edge, separate from red danger fills.
      const edge=points.reduce((a,p)=>p[1]>a[1]?p:a);
      const hx=cx+(edge[0]-cx)*.70,hy=cy+(edge[1]-cy)*.76;
      pixelEdge(c,[hx-4,hy],[hx-1,hy+2],'#503d2f',3);
      pixelEdge(c,[hx+1,hy+2],[hx+4,hy],'#503d2f',3);
      pixelEdge(c,[hx-4,hy-1],[hx-1,hy+1],'#ffe19a',1);
      pixelEdge(c,[hx+1,hy+1],[hx+4,hy-1],'#ffe19a',1);
    }
  }
  chessOutlines(c,selectedOutline,cursorOutline);
  c.font = 'bold 8px monospace';
  c.fillStyle = meadow?'#fff0bb':'#443429';
  // A narrow ink outline keeps coordinates legible over flowers and blades.
  if(meadow){c.save();c.strokeStyle='#263b20';c.lineWidth=1.45;c.lineJoin='round';}
  const edgeRow = tile(4,8)[1] >= tile(4,0)[1] ? 8.17 : -.17;
  const edgeCol = tile(0,4)[0] <= tile(8,4)[0] ? -.17 : 8.17;
  for (let i = 0; i < 8; i++) {
    const [x, y] = tile(i + .5, edgeRow);
    const [rankX, rankY] = tile(edgeCol, i + .5);
    if(meadow){
      c.strokeText('abcdefgh'[i], x - 2, y + 3);
      c.strokeText(String(8-i), rankX - 2, rankY + 3);
    }
    c.fillText('abcdefgh'[i], x - 2, y + 3);
    c.fillText(String(8 - i), rankX - 2, rankY + 3);
  }
  if(meadow)c.restore();
  const cart = [];
  const directions={w:armyDirection(view,'w'),b:armyDirection(view,'b')};
  const winner=motion?null:state.winner;
  const hideResult=staging || !!motion || !state.finished;
  if(state.resultPanel.hidden!==hideResult){
    state.resultPanel.hidden=hideResult;
    state.fitDock();
  }
  game.position.board.forEach((piece, square) => {
    if (!piece||ceremony||reviewing?.squares.has(square)) return;
    let [x, y] = mid(view,square);
    if (wizardView && motion && (motion.to === square || motion.towerTo === square)) {
      const from = motion.to === square ? motion.from : motion.tower;
      const at=motion.takeAt ?? square;
      const pose=wizardFrame(mid(view,from),[x,y],mid(view,at),now-motion.started,motion,motion.towerTo===square);
      if (pose.victim) {
        const [vx,vy] = mid(view,at);
        cart.push({x:vx, y:vy, piece:motion.capture, square:at, ...pose.victim});
      }
      cart.push({square,piece:motion.promote ? motion.piece : piece,...pose.actor});
      return;
    }
    if (motion && (motion.to === square || motion.towerTo === square)) {
      const t = Math.max(0, Math.min(1, (now - motion.started) / motion.duration));
      const [fromX, fromY] = mid(view,motion.to===square ? motion.from : motion.tower);
      const ease = eased(t);
      x = fromX + (x - fromX) * ease;
      y = fromY + (y - fromY) * ease;
    }
    const idle=wizardView ? chessIdle(now,square) : undefined;
    const cheer=winner===sideOf(piece)?crowdEmote(winner,square,now,null,winner):null;
    const hop=cheer?Math.round(3*Math.sin(cheer.t*Math.PI)):0;
    const side=sideOf(piece);
    // Cross the eight facing thresholds in small groups during a pan.
    const direction=wizardView&&state.rotation?
      armyDirection(chessView(angle+((square*17%31)/30-.5)*.48,portrait),side):directions[side];
    cart.push({x,y,piece,square,idle,direction,cheer,hop});
  });
  if (wizardView) for(const item of cart) item.y+=2;
  if(ceremony)cart.push(...ceremony.actors.map(actor=>castPose(view,actor,wizardView,now)));
  if(reviewing)for(const actor of chessReviewFrame(reviewing,now)){
    if(actor.square==null&&(!wizardView||state.teams[sideOf(actor.piece)].regular))continue;
    const pose=castPose(view,actor,wizardView,now);
    if(wizardView&&actor.capture&&actor.square==null){
      const safe=safeChessSpectatorAnchor(pose.x,pose.y,state.railBounds);
      pose.x=safe[0];pose.y=safe[1];
    }
    cart.push(pose);
  }
  if(wizardView&&!ceremony)cart.push(...spectatorsAt(state,now,winner));
  if (state.dynamicShadows) castBoardShadows(c,state,cart,wizardView,angle);
  cart.sort((a,b)=>Math.round(a.y*1000)-Math.round(b.y*1000)||a.x-b.x);
  for (const item of cart) {
    if(item.spectator)drawSpectator(c,state,item);
    else if (wizardView) drawSoldier(c,item.hop?{...item,y:item.y-item.hop}:item,state.teams[sideOf(item.piece)]);
    else carving(c,item.piece,item.x,item.y);
  }
  if(ceremony?.handshake)drawHandshake(c,view,ceremony.handshake);
  if(ceremony)for(const unit of cart)if(unit.emote==='kindly')
    drawChessEmote(c,unit.x,unit.y,{emote:'kind',text:'',phase:.5,alpha:.9});
  if(wizardView){
    for(const unit of cart)if(unit.scene)drawChessEmote(c,unit.x,unit.y-(unit.hop||0),unit.scene,state.railBounds);
    for(const unit of cart)if(unit.cheer)cheerBubble(c,unit.x,unit.y-28-unit.hop,unit.cheer);
  }
  if (wizardView && motion?.capture) {
    const age=now-motion.started-motion.hit;
    if(age>=0) {
      drawDefeat(c,mid(view,motion.takeAt??motion.to),age,state.teams[sideOf(motion.capture)]);
      for(const {unit,roll} of motion.witnesses)drawReaction(c,mid(view,unit),age,roll,unit);
    }
  }
  if (wizardView && motion?.speech) {
    const speaker=cart.find(item=>item.square===motion.to && item.fall===undefined);
    if(speaker) drawPawnSpeech(c,speaker,motion,now);
  }
  if (showCheck) {
    // Painted last, outside the piece list and pointer hit testing.
    const [kingX,y]=mid(view,state.checkedKing);
    const top=Math.max(1,y-(wizardView?38:33));
    // In the diamond view a pawn can stand directly behind the king's crown.
    const clear = x => !cart.some(p=>p.square!==state.checkedKing &&
      Math.abs(p.x-x)<12 && p.y>top && p.y<top+(wizardView?33:29));
    const x=[kingX,kingX+12,kingX-12].find(clear) ?? kingX;
    if (x!==kingX) pixelEdge(c,[kingX,top+12],[x,top+9],'#842438',2);
    kingBadge(c,x,top);
  }
  for(const [move,start] of state.arrivals)if(now-start>2150)state.arrivals.delete(move);
  state.drawnActors=cart;
  state.drawnPieces = cart.filter(item=>!item.spectator&&item.square!=null);
  if (state.wizard && state.dialog.open && !staging && !state.motion && !state.rotation && !state.vignette && state.idleTimer==null) {
    state.idleTimer=setTimeout(()=>{
      state.idleTimer=null;
      if (state.dialog.open && state.wizard) animateBoard(state);
    },65);
  }
}

function drawPawnSpeech(c,speaker,motion,now) {
  const elapsed=now-motion.started;
  const lines=motion.speech.split(/ (?=Capture diagonally!)/);
  c.save();
  c.globalAlpha=Math.max(0,Math.min(1,elapsed/85,(motion.duration-elapsed)/150));
  c.font='bold 8px system-ui';
  c.textAlign='center';
  const w=Math.ceil(Math.max(...lines.map(line=>c.measureText(line).width)))+12;
  const h=lines.length*10+5;
  const cx=Math.round(speaker.x),above=speaker.y>h+29;
  const left=Math.max(3,Math.min(CHESS_CANVAS_WIDTH-w-3,Math.round(cx-w/2)));
  const top=Math.round(above?speaker.y-h-24:speaker.y+8);
  const border='#412a31';
  balloon(c,left,top,w,h,cx,above,'#fff3d2',border);
  c.fillStyle=border;
  lines.forEach((line,i)=>c.fillText(line,left+w/2,top+10+i*10));
  c.restore();
}

function animateBoard(state) {
  if(state.frame!=null)return;
  state.frame=requestAnimationFrame(now=>{
    state.frame=null;
    if (!state.dialog.open) return;
    advanceChessCeremony(state.ceremony,now);
    tickChessAudio(state.world?.trainAudio,state.motion,state.ceremony,now);
    if (state.motion && now - state.motion.started >= state.motion.duration) state.motion = null;
    if(state.ceremony&&now-state.ceremony.started>=state.ceremony.duration){
      state.ceremony=null;
      update(state);
      queueRival(state);
    }
    if(state.reviewMotion&&now-state.reviewMotion.started>=state.reviewMotion.duration){
      state.reviewMotion=null;
      update(state);
      if(!state.branched)queueRival(state);
    }
    drawBoard(state, now);
    if(state.motion||state.rotation||state.ceremony||state.reviewMotion||state.wizard&&(state.arrivals.size||state.vignette))animateBoard(state);
  });
}

function rotateBoard(state, step) {
  const now=performance.now(), from=angleAt(state,now);
  state.detent+=step;
  state.rotation={from,to:state.detent*CHESS_VIEW_STEP,started:now};
  showBoardAngle(state);
  animateBoard(state);
}

function showBoardAngle(state) {
  const index=(state.detent%CHESS_VIEW_COUNT+CHESS_VIEW_COUNT)%CHESS_VIEW_COUNT;
  state.angleLabel.textContent=`${index+1} / ${CHESS_VIEW_COUNT}`;
  state.angleLabel.setAttribute('aria-label',`Board view ${index+1} of ${CHESS_VIEW_COUNT}`);
}

function transitBoard(state, move) {
  const wizard=state.wizard;
  const witnesses=wizard ? captureWitnesses(state.game.position.board,move) : [];
  const speech=wizard ? pawnSpeech(move) : null;
  state.motion = {...move,...chessTiming(move,wizard),wizard,witnesses,speech,started:performance.now()};
  state.crowd=crowdEvent(state.game,state.motion);
  state.motion.witnesses=witnessReactions(witnesses,state.crowd?.seed);
  if(state.crowd?.move.capture&&!state.teams[sideOf(move.capture)].regular)
    state.arrivals.set(state.crowd.move,state.crowd.arrival);
  animateBoard(state);
}

// Read only the played line so undo, branches and reopened games agree.
function lastPlayerSquare(game, side) {
  for (let i = game.cursor - 1; i >= 0; i--) {
    const move = game.moves[i];
    if (sideOf(move.piece) === side) return move.to;
  }
  return chessIndex(side === 'w' ? 'e2' : 'e7');
}

function record(state) {
  if (state.match) return;
  state.hero.field ??= {};
  state.hero.field.wildboundChess = state.game.save();
  state.world.persist?.();
}

function isWand(item) {
  if (!item || !((item.qty ?? 1) > 0)) return false;
  const type = typeof item === 'string' ? item : item.type;
  // The Pumpkin wand is catalogued as an album relic for inventory sorting.
  return itemKind(type) === 'wand' || type === 'album_godmother_relic';
}

export function canPlayWizardChess(actor) {
  return isWand(actor?.equipment?.hand1) || isWand(actor?.equipment?.hand2) ||
    !!actor?.inventory?.some(item => isWand(item) ||
      (ITEMS[item?.type]?.bag && (item.qty ?? 1) > 0 && item.contents?.some(isWand)));
}

function activeChessPlayer(state) {
  return state.match ? localChessActivePlayer(state.world, state.match) : state.hero;
}

// A shared local board is Wizard-only when both participating seats have wands.
function wizardChessAllowed(state, actor) {
  return canPlayWizardChess(actor) && (!state.match ||
    (canPlayWizardChess(localChessPlayer(state.world, state.match, 'w')) &&
     canPlayWizardChess(localChessPlayer(state.world, state.match, 'b'))));
}

function refreshChessOwner(state) {
  const actor = state.offerPlayer || activeChessPlayer(state);
  if (!actor) return;
  state.controller = actor.device?.startsWith('pad:');
  state.dialog.dataset.ownerDevice = actor.device;
  state.dialog.classList.toggle('twilight-reality-dialog', expeditionReality(state.world,actor));
  state.dialog.updateControllerFamily?.(actor.controllerFamily);
}

function drawCaptureTrays(state) {
  const {game}=state;
  const captures=game.moves.slice(0,game.cursor).map(move=>move.capture).filter(Boolean);
  state.capturePanel.hidden = !captures.length;
  if(captures.length && state.moves.parentElement!==state.settings)state.settings.append(state.moves);
  if(!captures.length && state.moves.parentElement===state.settings)state.capturePanel.after(state.moves);
  for (const [index, tray] of state.trays.entries()) {
    const c = tray.getContext('2d');
    c.setTransform(ART_SCALE, 0, 0, ART_SCALE, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, tray.width / ART_SCALE, tray.height / ART_SCALE);
    const team=state.teams[index===1?'w':'b'];
    const dye=state.wizard&&team.regular&&team.dyed?teamColors[team.color]:null;
    captures.filter(piece => (piece === piece.toUpperCase()) === (index === 1)).forEach((piece, i) => carving(c, piece, 8 + i % 8 * 14, 10 + Math.floor(i / 8) * 11, .5,dye));
  }
}

function update(state) {
  const {game, canvas} = state;
  const rivalry = CHESS_RIVALS[game.level];
  const result = game.status;
  const active = activeChessPlayer(state), local = !!state.match;
  state.syncWizard(active);
  state.checkers = result.check || result.outcome==='checkmate' ? chessCheckers(game.position) : null;
  state.checkedKing = state.checkers?.size ? game.position.board.indexOf(game.position.turn==='w'?'K':'k') : -1;
  const threats = local ? active?.field?.wildboundChessShowThreats === true : state.showThreats;
  state.threatened = threats && (local || game.position.turn === 'w') && !result.outcome ? chessThreatenedSquares(game.position) : null;
  if (state.threatened && result.check) state.threatened.add(game.position.board.indexOf(game.position.turn === 'w' ? 'K' : 'k'));
  state.threatToggle.setAttribute('aria-pressed', String(threats));
  const capturesShown=active?.field?.wildboundChessShowCaptures===true;
  state.captureToggle.setAttribute('aria-pressed',String(capturesShown));
  if(capturesShown&&(local||game.position.turn==='w')&&!result.outcome){
    if(state.capturePosition!==game.position){
      state.capturePosition=game.position;
      state.captureCandidates=chessCaptureSources(game.position);
    }
    state.captureSources=state.captureCandidates;
  }else state.captureSources=null;
  state.challenge.hidden = local || localChessOpponents(state.world,state.hero).length !== 1;
  const localName = side => expeditionPlayers(state.world).find(actor => actor.id === state.match.players[side])?.name || sideName(side);
  state.finished=!!result.outcome;
  if(state.finished){
    const {winner,outcome}=result;
    const kind=!winner?'draw':local || winner==='w'?'win':'loss';
    state.resultPanel.dataset.result=kind;
    state.resultTitle.textContent=local && winner ? localName(winner)+' wins' :
      {win:'Victory',loss:'Defeat',draw:'Draw'}[kind];
    const reason=outcome.charAt(0).toUpperCase()+outcome.slice(1);
    const matchup=local ? sideName(winner || 'w')+(winner?' wins':' and Black') : 'vs '+rivalry.name;
    state.resultDetail.textContent=reason+' · '+matchup+' · Move '+Math.ceil(game.cursor/2);
    state.resultScore.textContent=winner==='w'?'1 – 0':winner==='b'?'0 – 1':'½ – ½';
  }
  const status = local ? (result.outcome ? result.winner ? `${localName(result.winner)} wins by checkmate.` : `Draw by ${result.outcome}.` :
    `${localName(game.position.turn)} · ${sideName(game.position.turn)}${result.check ? ' is in check' : ' to move'}`) :
    result.outcome ? result.winner ? `${result.winner === 'w' ? 'You win' : `${rivalry.name} wins`} by checkmate.` : `Draw by ${result.outcome}.` :
    state.branched ? 'Reviewing earlier moves. Play a different move to continue.' : result.check ? `${game.position.turn === 'w' ? 'You are' : `${rivalry.name} is`} in check.` :
      game.position.turn === 'w' ? 'Your move' : `${rivalry.name} is thinking…`;
  const reviewing=state.branched&&!state.finished;
  const visibleStatus=state.ceremony?'The armies are taking their places.':reviewing?'Review moves':status;
  state.status.title=reviewing?status:'';
  if (state.status.textContent !== visibleStatus) state.status.textContent = visibleStatus;
  state.status.dataset.state = result.outcome ? 'finished' : result.check ? 'check' : state.branched ? 'review' : game.position.turn === 'b' ? 'rival' : 'player';
  state.rival.textContent = local ? 'Local match' : rivalry.name;
  state.rivalTitle.textContent = local ? `${localName('w')} · White / ${localName('b')} · Black` : `${rivalry.title} AI`;
  state.portrait.hidden = local;
  const portrait = portraitSource(game.level);
  if (state.portrait.src !== portrait) state.portrait.src = portrait;
  state.undo.disabled = !game.cursor && !game.draw;
  state.redo.disabled = game.cursor === game.moves.length;
  state.undo.hidden = state.redo.hidden = state.restart.hidden = local;
  state.captures[0].textContent = local ? 'White captured' : 'You captured';
  state.captures[1].textContent = local ? 'Black captured' : 'Rival captured';
  state.claim.hidden = !result.claim;
  state.promotion.hidden = !state.promotionMoves;
  state.restart.disabled = !!state.promotionMoves;
  state.resume.hidden = local || !state.branched || game.position.turn === 'w' || !!result.outcome;
  state.focusLabel.textContent = cellName(game.position.board[state.focus], state.focus);
  canvas.setAttribute('aria-label', `Chessboard. ${state.focusLabel.textContent}. ${state.status.textContent}`);
  state.winner=result.winner;
  state.spectators=chessSpectators(game);
  for(const move of state.arrivals.keys()){
    if(!state.spectators[sideOf(move.capture)].includes(move))state.arrivals.delete(move);
  }
  if(state.crowd && state.crowd.move!==game.moves[game.cursor-1])state.crowd=null;
  drawCaptureTrays(state);
  state.moves.textContent = game.moves.slice(Math.max(0, game.cursor - 8), game.cursor).map(move => move.notation).join('  ') || 'No moves yet';
  state.teacher.refresh();
  drawBoard(state);
}

function finishMove(state, request) {
  const move = state.match ? playLocalChessMove(state.world,state.match,activeChessPlayer(state),request) : state.game.move(request);
  if (!move) return false;
  state.selected = null;
  state.hints.clear();
  state.promotionMoves = null;
  state.branched = false;
  if (state.match || sideOf(move.piece) === 'w') {
    state.focus = lastPlayerSquare(state.game, state.match ? state.game.position.turn : 'w');
  }
  transitBoard(state, move);
  if (state.match && !state.game.status.outcome) {
    state.direction = null;
    rotateBoard(state, CHESS_VIEW_COUNT / 2);
    if (state.wizard) state.rotation.started += state.motion.duration;
    refreshChessOwner(state);
  }
  record(state);
  update(state);
  return true;
}

function queueRival(state) {
  if (state.match || state.endless || !state.dialog.open || state.ceremony || state.reviewMotion || state.game.position.turn !== 'b' || state.game.status.outcome || state.branched) return;
  const id = ++state.request;
  const {position, level} = state.game;
  const timeout = setTimeout(() => {
    if (state.request !== id || !state.dialog.open) return;
    const claim = state.game.status.claim;
    if (claim) { state.game.claimDraw(); record(state); update(state); return; }
    const {enabled,lesson}=state.teacher.prefs;
    const reply=enabled && lessonReply(state.game,lesson);
    if (reply) return rivalMove(state,id,reply);
    if (state.worker) state.worker.postMessage({id, position, level});
    else rivalMove(state, id, chooseChessMove(position, level));
  }, Math.max(245, (state.motion?.duration ?? 0) + 30));
  clearTimeout(state.rivalTimer);
  state.rivalTimer = timeout;
}

function rivalMove(state, id, move) {
  if (state.request !== id || !state.dialog.open || !move) return;
  const {enabled,aloud}=state.teacher.prefs;
  if (enabled && aloud) {
    state.teacher.announce(move,id);
    drawBoard(state);
    state.rivalTimer=setTimeout(()=>{
      if (state.request===id && state.dialog.open) {
        state.pendingPlan=null;
        finishMove(state,move);
      }
    },1800);
    return;
  }
  finishMove(state, move);
}

function selectSquare(state, square) {
  state.teacherHover=null;
  state.hover=null;
  const {game} = state;
  if (square < 0 || square > 63 || !state.match && game.position.turn !== 'w' || game.status.outcome || boardTurning(state)) return;
  state.focus = square;
  const piece = game.position.board[square];
  if (piece && sideOf(piece) === game.position.turn) {
    state.selected = state.selected === square ? null : square;
    state.hints = new Map(state.selected === null ? [] : chessMoveHints(game.position, square).map(hint => [hint.to, hint]));
    update(state);
    return;
  }
  if (state.selected !== null && state.hints.has(square)) {
    const choices = legalChessMoves(game.position, state.selected).filter(move => move.to === square);
    if (choices.length > 1) {
      state.promotionMoves = choices;
      update(state);
      state.promotion.querySelector('button').focus();
      return;
    }
    if (finishMove(state, choices[0])) queueRival(state);
  } else update(state);
}

function stepFocus(state, across, down) {
  state.teacherHover=null;
  state.hover=null;
  const [dx,dy]=chessScreenStep(angleAt(state,performance.now()),across,down);
  const x = Math.max(0, Math.min(7, (state.focus & 7) + dx));
  const y = Math.max(0, Math.min(7, (state.focus >> 3) + dy));
  state.focus = x + y * 8;
  update(state);
}

function review(state, advance) {
  state.hover=null;
  state.request++;
  state.selected = null;
  state.hints.clear();
  state.promotionMoves = null;
  clearTimeout(state.rivalTimer);
  const fromCursor=state.game.cursor, now=performance.now();
  const origins=new Map();
  const view=state.drawnView;
  if(state.wizard&&view)for(const item of state.drawnActors??[]){
    const key=item.capture??item.square??item.id;
    if(key!=null)origins.set(key,view.cell(item.x,item.y-2));
    if(item.fromCapture)origins.set(item.fromCapture,view.cell(item.x,item.y-2));
  }
  state.motion = null;
  state.vignette=null;
  const method = advance ? 'redo' : 'undo';
  state.game[method]();
  if (state.game.position.turn === 'b' && !state.game.status.outcome) state.game[method]();
  state.reviewMotion=matchMedia('(prefers-reduced-motion: reduce)').matches?null:createChessReview(state.game,fromCursor,now,{
    origins,bench:(_move,i,side)=>{
      const cell=chessRailCell(side,i);
      if(!view||!state.railBounds)return cell;
      const [x,y]=view.point(...cell);
      const safe=safeChessSpectatorAnchor(x,y+7,state.railBounds);
      return view.cell(safe[0],safe[1]-2);
    }
  });
  if(state.reviewMotion)animateBoard(state);
  state.branched = state.game.cursor < state.game.moves.length;
  state.focus = lastPlayerSquare(state.game, 'w');
  record(state);
  update(state);
  if (!state.branched) queueRival(state);
}

function buttons(state) {
  const panel = state.offer ? state.invite : state.promotionMoves ? state.promotion :
    !state.picker.hidden ? state.picker : state.dialog;
  const items = [...panel.querySelectorAll('button:enabled')].filter(node => !node.closest('[hidden],[inert]'));
  return panel === state.dialog ? [state.canvas, ...items] : items;
}

function toggleOptions(state,open){
  state.settings.hidden=!open;
  state.options.setAttribute('aria-expanded',String(open));
  state.teacher.refresh();
  if(!open)state.options.focus();
  state.fitDock();
}

function chooseRival(state, open) {
  if(open && !state.settings.hidden)toggleOptions(state,false);
  state.picker.hidden = !open;
  state.board.inert = open;
  state.actions.inert = open;
  state.restart.setAttribute('aria-expanded', String(open));
  state.dock.scrollTop=0;
  if (open) state.picker.querySelectorAll('button')[state.game.level]?.focus({preventScroll:true});
}

function setOffer(state, offer, recipient) {
  state.offer = offer;
  state.offerPlayer = recipient;
  state.invite.hidden = !offer;
  for (const node of [state.board,state.dock,state.teacher.panel]) node.inert = !!offer;
  refreshChessOwner(state);
  if (offer) {
    state.inviteText.textContent = `${state.hero.name || 'Another explorer'} has challenged you to chess. Would you like to play?`;
    state.inviteNo.focus({preventScroll:true});
  } else state.canvas.focus({preventScroll:true});
}

function startLocalMatch(state, match) {
  state.solo = {wizardRequested:state.wizardRequested,boardType:state.boardType,teams:structuredClone(state.teams),focus:state.focus,game:state.game,angle:angleAt(state,performance.now()),detent:state.detent};
  clearTimeout(state.rivalTimer);
  state.request++;
  Object.assign(state,{match,game:match.game,angle:0,detent:0,rotation:null,motion:null,
    selected:null,focus:chessIndex('e2'),promotionMoves:null,branched:false,direction:null});
  state.hints.clear();
  showBoardAngle(state);
  refreshChessOwner(state);
  resetChessPresentation(state);
  update(state);
}

function respondToOffer(state, accept) {
  if (!state.offer) return;
  const {match} = answerLocalChess(state.world,state.offerPlayer,state.offer.id,accept);
  setOffer(state,null,null);
  if (match) startLocalMatch(state,match);
  else update(state);
}

function restoreSoloChess(state) {
  const {game,angle,detent,teams,wizardRequested}=state.solo;
  state.wizardRequested = wizardRequested;
  state.boardType = state.solo.boardType;
  state.labelBoard();
  for (const side of ['w','b']) Object.assign(state.teams[side],teams[side]);
  state.refreshTeams();
  Object.assign(state,{game,angle,detent,match:null,solo:null,rotation:null,motion:null,selected:null,
    focus:state.solo.focus,promotionMoves:null,branched:game.cursor<game.moves.length,direction:null,
    showThreats:state.hero.field?.wildboundChessShowThreats===true,ceremony:null,reviewMotion:null,vignette:null});
  state.hints.clear();
  showBoardAngle(state);
  refreshChessOwner(state);
  update(state);
  queueRival(state);
}

function dismiss(state) {
  if(state.endless)return state.endless.back();
  if (state.offer) respondToOffer(state,false);
  else if (state.promotionMoves) {
    state.promotionMoves = null;
    update(state);
    state.canvas.focus();
  } else if (!state.picker.hidden) {
    chooseRival(state, false);
    state.restart.focus();
  } else if(!state.settings.hidden)toggleOptions(state,false);
  else state.dialog.close();
}

function controller(state, pad, previous, mapping) {
  if(state.endless)return state.endless.controller(pad,previous,mapping);
  const edge = index => pad.buttons[index]?.pressed && !previous[index];
  if (edge(mapping.back)) {
    if(!state.settings.hidden && !state.offer && !state.promotionMoves && state.picker.hidden)toggleOptions(state,false);
    else if (!state.offer && !state.promotionMoves && state.picker.hidden && document.activeElement !== state.canvas) state.canvas.focus();
    else dismiss(state);
    return;
  }
  if(state.match && state.rotation && boardTurning(state))return;
  const turn = Number(!!edge(7)) - Number(!!edge(6));
  if(turn&&!state.offer&&state.picker.hidden)rotateBoard(state,turn);
  const now = performance.now();
  const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
  const direction = pad.buttons[14]?.pressed ? [-1,0] : pad.buttons[15]?.pressed ? [1,0] : pad.buttons[12]?.pressed ? [0,-1] : pad.buttons[13]?.pressed ? [0,1] :
    Math.abs(x) > .55 && Math.abs(x) > Math.abs(y) ? [Math.sign(x),0] : Math.abs(y) > .55 ? [0,Math.sign(y)] : null;
  const active = document.activeElement;
  const focusStep = edge(4) ? -1 : edge(5) ? 1 : 0;
  const list = buttons(state);
  const focus = list.includes(active) ? active : list[0];
  if (!focus) return;
  if (active !== focus) focus.focus();
  const cycle = step => list[(list.indexOf(focus) + step + list.length) % list.length].focus();
  if (focusStep) {
    if(state.offer||state.promotionMoves||!state.picker.hidden)return cycle(focusStep);
    if(focus===state.canvas){
      if (state.resumeOptions) toggleOptions(state,true);
      state.resumeOptions=false;
      (buttons(state).includes(state.menuFocus)?state.menuFocus:state.options).focus();
    }else{
      state.menuFocus=focus;
      state.resumeOptions=!state.settings.hidden;
      if (state.resumeOptions) toggleOptions(state,false);
      state.canvas.focus();
    }
    return;
  }
  if (!direction) state.direction = null;
  else if (state.direction !== direction.join() || now >= state.nextStep) {
    const code = direction.join();
    state.nextStep = now + (state.direction === code ? 110 : 290);
    state.direction = code;
    if (focus === state.canvas) {
      const before = state.focus;
      stepFocus(state, ...direction);
      if (direction[1] > 0 && before === state.focus) state.options.focus();
    } else if (direction[1] && state.actions.contains(focus)) {
      const box = focus.getBoundingClientRect();
      let nearest, distance = Infinity;
      for (const item of list) {
        if (!state.actions.contains(item)) continue;
        const rect = item.getBoundingClientRect();
        const dy = direction[1] * (rect.top - box.top);
        if (dy < 12) continue;
        const score = dy*10 + Math.abs(rect.left + rect.width/2 - box.left - box.width/2);
        if (score < distance) { nearest = item; distance = score; }
      }
      (nearest ?? (direction[1] < 0 ? state.canvas : focus)).focus();
    } else cycle(direction[0] || direction[1]);
    return;
  }
  if (edge(mapping.confirm)) {
    if (focus === state.canvas) selectSquare(state, state.focus);
    else {
      focus.click();
      if (state.dialog.open && !buttons(state).includes(document.activeElement)) buttons(state)[0]?.focus();
    }
  }
}

export function chessWorldCanSleep(world, dialog) {
  const state = activeChess;
  return !!state && state.world === world && state.dialog === dialog && dialog.open &&
    state.room === expeditionRoom(world,state.hero) &&
    stationaryChess(world,state.hero,state.table);
}

export function chessTablePartner(world, dialog, device) {
  const state = activeChess;
  return !!state?.table && !state.endless && state.world === world && state.dialog === dialog && dialog.open &&
    state.hero.device !== device && !state.offer && !state.match &&
    world.players.some(p => p.device === device && p.hp > 0 && !p.spectator);
}

export function useChessTable(world, hero, table) {
  const state = activeChess;
  if (!state?.dialog.open) return openWildboundChess(world,hero,table);
  if (state.table !== table || !chessTablePartner(world,state.dialog,hero.device)) return false;
  const offer = requestLocalChess(world,state.hero,hero);
  if (!offer) return false;
  setOffer(state,offer,hero);
  state.inviteText.textContent = `Play chess together? ${state.hero.name} plays White. ${hero.name} plays Black.`;
  return true;
}

export function openWildboundChess(world, hero, table=null) {
  if (typeof document === 'undefined' || !hero || hero.device?.startsWith('net:') || document.querySelector('dialog[open]')) return false;
  const dialog = create('dialog', 'wildbound-chess wb-chess-popup');
  dialog.id = 'wildbound-chess';
  dialog.dataset.ownerDevice = hero.device;
  dialog.setAttribute('aria-labelledby', 'wildbound-chess-title');
  const game = new WildboundChess(hero.field?.wildboundChess);
  const state = {dialog, game, world, hero, table, room:expeditionRoom(world,hero), focus: lastPlayerSquare(game, 'w'), selected: null, hints: new Map(), request: 0,
    arrivals:new Map(),spectators:chessSpectators(game),dynamicShadows:dynamicShadowsEnabled(),
    showThreats:hero.field?.wildboundChessShowThreats === true,
    angle:0, detent:0,
    branched: game.cursor < game.moves.length, controller: hero.device?.startsWith('pad:')};
  const label = create('h2', '', 'Canopy Chess');
  label.id = 'wildbound-chess-title';
  const header = create('header', 'wb-chess-header');
  const board = state.board = create('div', 'wb-chess-board');
  const canvas = create('canvas', 'wb-chess-canvas');
  Object.assign(canvas, {width: CHESS_CANVAS_WIDTH * ART_SCALE, height: CHESS_CANVAS_HEIGHT * ART_SCALE, tabIndex: 0});
  const button = (caption, click) => {
    const target = create('button', '', caption);
    target.type = 'button';
    target.addEventListener('click', click);
    return target;
  };
  const close = button('Close', () => dialog.close());
  close.className = 'wb-chess-close';
  close.title = 'Close chess';
  header.append(label);
  const side = create('aside', 'wb-chess-side');
  const rivalry = create('div', 'wb-chess-rival');
  state.portrait = rivalPortrait(game.level);
  state.rival = create('strong');
  state.rivalTitle = create('small');
  const rivalDetails = create('span', 'wb-chess-rival-details');
  rivalDetails.append(state.rival, state.rivalTitle);
  rivalry.append(state.portrait, rivalDetails);
  state.status = create('p', 'wb-chess-status');
  state.status.setAttribute('role', 'status');
  state.focusLabel = create('div', 'wb-chess-focus');
  state.moves = create('p', 'wb-chess-moves');
  state.trays = [];
  state.captures = [];
  const moves = state.capturePanel = create('section', 'wb-chess-captures');
  for (const caption of ['You captured', 'Rival captured']) {
    const tray = create('canvas');
    Object.assign(tray, {width: 116 * ART_SCALE, height: 22 * ART_SCALE});
    const label = create('span', '', caption);
    moves.append(label,tray);
    state.captures.push(label);
    state.trays.push(tray);
  }
  const turnInfo=create('div','wb-chess-turn');
  turnInfo.append(state.status,state.focusLabel);
  const resultPanel=state.resultPanel=create('section','wb-chess-result');
  resultPanel.setAttribute('role','status');
  resultPanel.setAttribute('aria-atomic','true');
  resultPanel.hidden=true;
  state.resultTitle=create('strong');
  state.resultDetail=create('span');
  state.resultScore=create('b');
  resultPanel.append(state.resultTitle,state.resultDetail,state.resultScore);
  side.append(rivalry,turnInfo,moves,state.moves,resultPanel);
  const surface=create('div','wb-chess-surface');
  surface.append(canvas);
  board.append(surface);
  const footer=state.footer=create('div','wb-chess-footer');
  state.unitCard=unitCard(footer);
  const actions = state.actions = create('div', 'wb-chess-actions');
  state.undo = button('Undo', () => review(state, false));
  state.redo = button('Redo', () => review(state, true));
  state.claim = button('Claim draw', () => {
    const claimed = state.match ? claimLocalChessDraw(world,state.match,activeChessPlayer(state)) : state.game.claimDraw();
    if (claimed) { record(state); update(state); }
  });
  state.resume = button('Continue', () => { state.branched = false; update(state); queueRival(state); });
  const picker = state.picker = create('section', 'wb-chess-picker wb-chess-rivals');
  picker.id = 'wb-chess-rival-picker';
  picker.hidden = true;
  const pickerTitle = create('h3', '', 'Choose a rival for a new game');
  pickerTitle.id = 'wb-chess-rival-title';
  picker.setAttribute('aria-labelledby', pickerTitle.id);
  const choices = create('div', 'wb-chess-rival-choices');
  CHESS_RIVALS.forEach((rival, level) => {
    const choice = button(rival.title, () => {
      state.request++;
      state.motion = null;
      state.game = new WildboundChess({level});
      state.branched = false;
      state.selected = null;
      state.hints.clear();
      state.promotionMoves = null;
      state.focus = chessIndex('e2');
      chooseRival(state, false);
      beginChessCeremony(state);
      record(state);
      update(state);
      canvas.focus();
    });
    const portrait = rivalPortrait(level);
    const details = create('span', 'wb-chess-rival-details');
    details.append(create('strong', '', rival.name), create('small', '', rival.title));
    choice.replaceChildren(portrait, details);
    choice.dataset.level = String(level);
    choice.setAttribute('aria-label', `${rival.name}, ${rival.title}. Start a new game`);
    choices.append(choice);
  });
  picker.append(pickerTitle, choices, button('Cancel', () => dismiss(state)));
  const restart = state.restart = button('New game', () => chooseRival(state, true));
  restart.setAttribute('aria-controls', picker.id);
  restart.setAttribute('aria-expanded', 'false');
  const rotations = create('div', 'wb-chess-rotation');
  rotations.setAttribute('aria-label','Rotate chessboard');
  const turnLeft=button('↶',()=>rotateBoard(state,-1)),turnRight=button('↷',()=>rotateBoard(state,1));
  turnLeft.title='Rotate left (Q)';turnRight.title='Rotate right (E)';
  turnLeft.setAttribute('aria-label','Rotate board left');turnRight.setAttribute('aria-label','Rotate board right');
  state.angleLabel=create('output','wb-chess-angle',`1 / ${CHESS_VIEW_COUNT}`);
  state.angleLabel.setAttribute('aria-label',`Board view 1 of ${CHESS_VIEW_COUNT}`);
  rotations.append(turnLeft,state.angleLabel,turnRight);
  state.threatToggle = button('Show danger', () => {
    const player = activeChessPlayer(state);
    if (!player) return;
    player.field ??= {};
    player.field.wildboundChessShowThreats = player.field.wildboundChessShowThreats !== true;
    if (!state.match) state.showThreats = player.field.wildboundChessShowThreats;
    world.persist?.();
    update(state);
  });
  state.captureToggle=button('Show captures',()=>{
    const player=activeChessPlayer(state);
    if(!player)return;
    player.field??={};
    player.field.wildboundChessShowCaptures=player.field.wildboundChessShowCaptures!==true;
    world.persist?.();
    update(state);
  });
  state.captureToggle.title='Mark your pieces that can legally capture an enemy';
  const outfits = create('div','wb-chess-outfits');
  const saved = hero.field?.chessArmies;
  state.wizardRequested = saved?.wizard === true;
  state.boardType = saved?.boardType==='meadow'?'meadow':'carved';
  state.teams = {};
  function saveLook() {
    if (!state.match) {
      hero.field ??= {};
      hero.field.chessArmies = {wizard:state.wizardRequested,boardType:state.boardType,w:{...state.teams.w},b:{...state.teams.b}};
      world.persist?.();
    }
    if(!state.capturePanel.hidden)drawCaptureTrays(state);
    drawBoard(state);
  }
  const wizard = button('Wizard chess', () => {
    const actor = activeChessPlayer(state);
    if (!wizardChessAllowed(state, actor)) return;
    state.wizardRequested = !state.wizardRequested;
    state.syncWizard(actor);
    saveLook();
    update(state);
    queueRival(state);
  });
  wizard.className='wb-chess-wizard';
  state.leaveEndless=()=>{
    state.hover=null;
    state.endless?.destroy();
    state.endless=null;
    board.hidden=footer.inert=false;
    dialog.classList.remove('wb-endless-open');
    update(state);
    state.fitDock();
    canvas.focus();
    queueRival(state);
  };
  const endless=button('Wizard Chess Endless',()=>{
    if(state.match || !canPlayWizardChess(hero) || state.endless)return;
    state.request++;
    clearTimeout(state.rivalTimer);
    clearTimeout(state.idleTimer);
    state.idleTimer=null;
    // Keep the selected view even if we leave before the last rotation frame.
    if(state.rotation)state.angle=state.rotation.to;
    state.motion=state.rotation=state.ceremony=state.reviewMotion=state.vignette=null;
    toggleOptions(state,false);
    board.hidden=footer.inert=state.teacher.panel.hidden=true;
    dialog.classList.add('wb-endless-open');
    state.endless=openEndless(state,state.leaveEndless);
  });
  state.syncWizard = actor => {
    const allowed = wizardChessAllowed(state, actor);
    endless.hidden=endless.disabled=!allowed || !!state.match;
    const enabled = allowed && state.wizardRequested;
    if (state.wizard === enabled && wizard.hidden === !allowed) return false;
    const returnFocus = !allowed && (document.activeElement === wizard || document.activeElement === state.boardTypeButton || outfits.contains(document.activeElement));
    wizard.hidden = wizard.disabled = !allowed;
    state.wizard = enabled;
    if (!enabled) state.ceremony = null;
    outfits.hidden = !enabled;
    state.boardTypeButton.hidden = !enabled;
    wizard.setAttribute('aria-pressed', String(enabled));
    if (returnFocus) canvas.focus();
    return true;
  };
  const teamLabels = [];
  state.refreshTeams = () => teamLabels.forEach(refresh => refresh());
  const colors = Object.keys(teamColors);
  for (const side of ['w','b']) {
    const skins=['medieval','undead','monster','court','coven','regular'];
    const labels=['Medieval','Undead','Monsters','Wild Court','Dusk Coven','Regular set'];
    const initial=saved?.[side];
    const initialSkin=initial?.regular?5:initial?.coven?4:initial?.court?3:initial?.monster?2:(initial?.undead??side==='b')?1:0;
    const team = state.teams[side] = {
      dyed:initial?.dyed===true,
      undead:initialSkin===1,monster:initialSkin===2,court:initialSkin===3,coven:initialSkin===4,regular:initialSkin===5,
      color: colors.includes(saved?.[side]?.color) ? saved[side].color : side === 'w' ? 'Azure' : 'Crimson'
    };
    const currentSkin=()=>Math.max(0,skins.findIndex(key=>team[key]));
    const army = button('', () => {
      const skin=(currentSkin()+1)%skins.length;
      for(let i=1;i<skins.length;i++)team[skins[i]]=skin===i;
      labelTeam();saveLook();
    });
    const dye = button('', () => {
      const other=state.teams[side==='w'?'b':'w'];
      const available=colors.filter(color=>color!==other.color);
      if(team.regular)available.unshift('Original');
      const current=team.regular&&!team.dyed?'Original':team.color;
      const next=available[(available.indexOf(current)+1)%available.length];
      if(team.regular)team.dyed=next!=='Original';
      if(next!=='Original')team.color=next;
      labelTeam();
      saveLook();
    });
    function labelTeam() {
      army.textContent = labels[currentSkin()];
      const original=team.regular&&!team.dyed;
      dye.textContent = original?'Original':team.color;
      dye.style.setProperty('--dye',original?(side==='w'?'#eac68c':'#557c68'):teamColors[team.color][1]);
      army.setAttribute('aria-label',sideName(side)+' '+army.textContent+'. Cycle selection');
      dye.setAttribute('aria-label',sideName(side)+' team color, '+dye.textContent+'. Change color');
      dye.title='Change '+sideName(side)+' team color';
    }
    teamLabels.push(labelTeam);
    labelTeam();
    const group = create('div','wb-chess-team');
    group.append(create('strong','',sideName(side)),army,dye);
    outfits.append(group);
  }
  state.threatToggle.title = 'Mark your pieces that could be legally captured';
  state.challenge = button('Challenge player', () => {
    const recipient = localChessOpponents(world,hero)[0];
    const offer = recipient && requestLocalChess(world,hero,recipient);
    if (offer) setOffer(state,offer,recipient);
  });
  const settings=state.settings=create('section','wb-chess-settings');
  settings.id='wb-chess-options';
  settings.hidden=true;
  const options=state.options=button('Options',()=>toggleOptions(state,settings.hidden));
  options.className='wb-chess-options';
  options.setAttribute('aria-controls',settings.id);
  options.setAttribute('aria-expanded','false');
  settings.setAttribute('aria-label','Chess options');
  const boardType=state.boardTypeButton=button('',()=>{
    state.boardType=state.boardType==='meadow'?'carved':'meadow';
    labelBoard();saveLook();
  });
  function labelBoard(){
    boardType.textContent='Board: '+(state.boardType==='meadow'?'Meadow':'Carved');
    boardType.setAttribute('aria-label',boardType.textContent+'. Change board type');
  }
  state.labelBoard=labelBoard;
  labelBoard();
  state.teacher=chessTeacher(state,create,button,()=>{
    queueRival(state);
    update(state);
  });
  settings.append(outfits,state.threatToggle,state.captureToggle,boardType,endless,state.teacher.toggle);
  actions.append(state.undo,state.redo,restart,state.claim,state.resume,rotations,state.challenge,wizard,options,settings);
  side.append(close);
  state.invite = create('section','wb-chess-invite');
  state.invite.hidden = true;
  state.invite.setAttribute('role','alertdialog');
  state.invite.setAttribute('aria-modal','true');
  state.invite.setAttribute('aria-labelledby','wb-chess-invite-text');
  const inviteCard = create('div','wb-chess-invite-card');
  state.inviteText = create('h3');
  state.inviteText.id = 'wb-chess-invite-text';
  const inviteActions = create('div','wb-chess-actions');
  state.inviteNo = button('No',()=>respondToOffer(state,false));
  inviteActions.append(button('Yes',()=>respondToOffer(state,true)),state.inviteNo);
  inviteCard.append(state.inviteText,inviteActions);
  state.invite.append(inviteCard);
  state.promotion = create('div', 'wb-chess-picker');
  state.promotion.hidden = true;
  state.promotion.append(create('strong', '', 'Promote pawn'));
  for (const type of ['q','r','b','n']) state.promotion.append(button(PIECES[type], () => {
    const move = state.promotionMoves?.find(candidate => candidate.promote === type);
    if (move && finishMove(state, move)) queueRival(state);
    canvas.focus();
  }));
  const help = create('p','wb-chess-help');
  const arrows = {ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1]};
  const isOtherDevice = () => (table || state.match || state.offer) && dialog.dataset.ownerDevice !== 'keyboard' && !state.routingController;
  for (const input of ['keydown','click','pointerdown','cancel']) dialog.addEventListener(input,event=>{
    if(isOtherDevice()) { event.preventDefault(); event.stopImmediatePropagation(); }
  },true);
  dialog.addEventListener('keydown',event=>{
    if(state.endless)return;
    if(event.target===state.options && event.key==='ArrowDown'){
      event.preventDefault();
      toggleOptions(state,true);
      state.threatToggle.focus();
      return;
    }
    if(state.offer&&arrows[event.key]) {
      event.preventDefault();
      const controls=Array.from(state.invite.querySelectorAll('button'));
      controls.find(button=>button!==document.activeElement)?.focus();
      return;
    }
    if(state.offer||!['KeyQ','KeyE'].includes(event.code)||!state.picker.hidden||boardTurning(state))return;
    event.preventDefault();
    if(!event.repeat)rotateBoard(state,event.code==='KeyQ'?-1:1);
  });
  canvas.addEventListener('keydown', event => {
    if(boardTurning(state)) { event.preventDefault(); return; }
    const change = arrows[event.key];
    if (change) { event.preventDefault(); stepFocus(state, ...change); }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectSquare(state, state.focus); }
  });
  canvas.addEventListener('focus', () => drawBoard(state));
  canvas.addEventListener('blur', () => drawBoard(state));
  function squareAt(event,inspect=false){
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.min(bounds.width / (canvas.width/ART_SCALE), bounds.height / (canvas.height/ART_SCALE));
    const x = (event.clientX - bounds.left - (bounds.width - CHESS_CANVAS_WIDTH * scale) / 2) / scale;
    const y = (event.clientY - bounds.top - (bounds.height - CHESS_CANVAS_HEIGHT * scale) / 2) / scale;
    if(x<0 || x>=CHESS_CANVAS_WIDTH)return -1;
    const [col,row]=state.drawnView.cell(x,y).map(Math.floor);
    const target = col < 0 || col > 7 || row < 0 || row > 7 ? -1 : row * 8 + col;
    const [cx,cy]=target<0?[Infinity,Infinity]:mid(state.drawnView,target);
    const nearCenter=Math.hypot(x-cx,y-cy)<4.6;
    const hit = nearCenter||state.hints.has(target) ? null : state.drawnPieces.findLast(({piece,square,x:px,y:py}) => {
      if(!inspect&&sideOf(piece)!==state.game.position.turn&&!state.hints.has(square))return false;
      if (state.wizard && !state.teams[sideOf(piece)].regular) {
        const mounted = piece.toLowerCase() === 'n';
        const width = mounted && y > py-18 ? 13 : piece.toLowerCase()==='r' ? 9 : 7;
        const height = mounted ? 26 : 'kq'.includes(piece.toLowerCase()) ? 23 : 21;
        return Math.abs(x-px) <= width*SOLDIER_SCALE && y >= py-height*SOLDIER_SCALE && y <= py+2*SOLDIER_SCALE;
      }
      return hitsCarving(piece, x, y, px, py);
    });
    return hit?.square??target;
  }
  canvas.addEventListener('pointermove',event=>{
    if(!state.teacher.panel.hidden && state.selected!=null && event.pointerType!=='touch' && !state.rotation && !state.motion) {
      const target=squareAt(event);
      if(target!==state.teacherHover) {
        state.teacherHover=target;
        state.teacher.refresh();
      }
    }
    if(state.wizard&&!isOtherDevice()&&event.pointerType!=='touch'&&!state.rotation&&!state.motion)state.hover=squareAt(event,true);
  });
  canvas.addEventListener('pointerleave',()=>{
    state.hover=null;
    if(state.teacherHover!=null) {
      state.teacherHover=null;
      state.teacher.refresh();
    }
  });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || state.promotionMoves || !state.picker.hidden) return;
    const target=squareAt(event);
    if(target<0)return;
    canvas.focus({preventScroll:true});
    selectSquare(state,target);
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(state); });
  state.portraitBoardMedia = globalThis.matchMedia?.('(max-width: 650px) and (orientation: portrait)');
  const refitBoard = () => { if(dialog.open) drawBoard(state); };
  state.portraitBoardMedia?.addEventListener('change', refitBoard);
  dialog.addEventListener('close', () => {
    dockObserver.disconnect();
    window.removeEventListener('resize',fitDock);
    cancelAnimationFrame(fitFrame);
    state.portraitBoardMedia?.removeEventListener('change', refitBoard);
    if (state.match) finishLocalChess(world,state.match);
    if (state.offer) cancelLocalChess(world,hero);
    clearTimeout(state.rivalTimer);
    clearTimeout(state.idleTimer);
    cancelAnimationFrame(state.frame);
    state.endless?.destroy();
    state.worker?.terminate();
    if (activeChess === state) activeChess = null;
    dialog.remove();
  }, {once:true});
  dialog.updateControllerFamily = (family = 'generic', mapping) => {
    const confirm = mapping?.confirm ?? controllerMenuButtons().confirm;
    const key = `${state.controller}:${family}:${confirm}:${mapping?.back}`;
    if (state.controllerHelpKey === key) return;
    state.controllerHelpKey = key;
    dialog.dataset.controllerFamily = family;
    dialog.classList.toggle('wb-chess-pad',!!state.controller);
    const labels = controllerButtonNames(family);
    state.navigationLabels=labels;
    state.refreshNavigation?.();
    help.textContent = state.controller ? `D-pad move · ${labels[confirm]} select · ${labels[mapping?.back ?? 1]} back · ${labels[6]} / ${labels[7]} rotate` :
      'Arrows move · Enter select · Q / E rotate · Esc back';
  };
  const navigation=create('div','wb-chess-navigation');
  navigation.setAttribute('aria-label','Board and menu navigation');
  let lastControl, lastHelpKey, lastPanel;
  state.refreshNavigation=()=>{
    const active=document.activeElement;
    const panel=state.offer||state.promotionMoves||!state.picker.hidden;
    if(lastControl===active&&lastHelpKey===state.controllerHelpKey&&lastPanel===panel)return;
    lastControl?.classList.remove('wb-chess-selected-control');
    lastControl=active;
    lastHelpKey=state.controllerHelpKey;
    lastPanel=panel;
    if(state.controller&&active?.matches('button')&&dialog.contains(active))active.classList.add('wb-chess-selected-control');
    const onBoard=active===canvas;
    navigation.dataset.zone=onBoard?'board':'menu';
    const labels=state.navigationLabels??controllerButtonNames('generic');
    const zone=create('strong','',onBoard?'Board active':'Menu active');
    const shortcut=create('span','wb-chess-shortcut');
    if(state.controller){
      shortcut.append(create('kbd','',labels[4]),document.createTextNode(' / '),create('kbd','',labels[5]),
        document.createTextNode(panel?' Cycle choices':onBoard?' Open menu / settings':' Return to board'));
    }else shortcut.append(create('kbd','','Tab'),document.createTextNode(' Move between controls'));
    navigation.replaceChildren(zone,shortcut,help);
  };
  dialog.addEventListener('focusin',()=>state.refreshNavigation());
  refreshChessOwner(state);
  dialog.stepWildboundChessController = (pad, previous, mapping) => {
    if ((table||state.match||state.offer)&&dialog.dataset.ownerDevice!==`pad:${pad.index}`) return;
    state.routingController=true;
    try { controller(state,pad,previous,mapping); }
    finally { state.routingController=false;state.refreshNavigation(); }
  };
  try {
    state.worker = new Worker(new URL('./wildbound-chess-worker.mjs', import.meta.url), {type:'module'});
    state.worker.onmessage = ({data}) => rivalMove(state, data.id, data.move);
    state.worker.onerror = () => { state.worker?.terminate(); state.worker = null; queueRival(state); };
  } catch { state.worker = null; }
  state.dock = create('div','wb-chess-dock');
  state.dock.append(header,side,navigation,actions,picker,state.promotion);
  // Keep the teacher after its toggle in tab and controller order. Its own
  // column keeps new tips and rival replies from resizing the bottom dock.
  footer.append(state.dock);
  dialog.append(board,footer,state.teacher.panel,state.invite);
  // One fit for every detent. Turning the camera never zooms the pieces.
  dialog.style.setProperty('--portrait-board-scale',portraitChessScale(chessView()));
  let fitFrame;
  function fitDock(){
    if (!dialog.open) return;
    const large=matchMedia('(min-width:1024px) and (min-height:760px)').matches;
    const short=matchMedia('(max-height:650px), (max-width:510px)').matches;
    // Keep the same span when switching between the carved and Wizard sets.
    const inline=getComputedStyle(footer).display==='flex';
    const reserve=state.dock.offsetHeight+(inline?0:short?58:68)+(large?21:37);
    if(dialog.style.getPropertyValue('--dock-space')!==reserve+'px')dialog.style.setProperty('--dock-space',reserve+'px');
    // Only create a scroll clip when the controls actually need scrolling.
    dialog.classList.toggle('wb-chess-fits',dialog.scrollHeight<=dialog.clientHeight+1);
  }
  state.fitDock=fitDock;
  const dockObserver=new ResizeObserver(()=>{
    cancelAnimationFrame(fitFrame);
    fitFrame=requestAnimationFrame(()=>{
      fitDock();
      if(dialog.open && !board.hidden && state.wizard && state.boardType==='meadow')drawBoard(state);
    });
  });
  dockObserver.observe(state.dock);
  dockObserver.observe(footer);
  dockObserver.observe(board);
  window.addEventListener('resize',fitDock);
  document.body.append(dialog);
  Object.assign(state, {canvas, game});
  activeChess = state;
  hero.ui = null;
  hero.consumeInput = true;
  resetChessPresentation(state);
  state.syncWizard(hero);
  dialog.showModal();
  canvas.focus();
  update(state);
  fitDock();
  queueRival(state);
  return true;
}

export function placeWildboundChessOverlay(world, renderer) {
  const state = activeChess;
  if (!state?.dialog.open) return;
  const {dialog, hero, room} = state;
  if (state.world !== world || !expeditionPlayers(world).includes(hero) || room !== expeditionRoom(world,hero) || hero.hp <= 0) {
    dialog.close();
    return;
  }
  if(state.endless&&!canPlayWizardChess(hero))state.leaveEndless();
  if (state.offer && !localChessChallenge(world)) setOffer(state,null,null);
  if (state.match && localChessMatch(world)!==state.match) restoreSoloChess(state);
  const dynamic = renderer.dynamicShadows ?? state.dynamicShadows;
  const lightChanged = dynamic !== state.dynamicShadows ||
    (dynamic && state.sunStep !== Math.floor(runtimeSun(world).azimuth));
  state.dynamicShadows=dynamic;
  if (state.syncWizard(activeChessPlayer(state)) || lightChanged) drawBoard(state);
  if (state.match || matchMedia?.('(max-width:650px) and (orientation:portrait), (min-width:560px) and (max-height:500px) and (orientation:landscape)').matches) {
    if (dialog.classList.contains('wb-chess-anchored')) {
      dialog.classList.remove('wb-chess-anchored');
      dialog.style.left='';
      dialog.style.top='';
    }
    return;
  }
  const canvas = renderer.canvas.getBoundingClientRect(), viewport = renderer.viewport;
  const anchor = state.offerPlayer || hero;
  const split = renderer.splitViews?.find(view => view.players.some(player => player.id === anchor.id));
  const reference = split ? {x:canvas.left + split.centroid.x / viewport.w * canvas.width, y:canvas.top + split.centroid.y / viewport.h * canvas.height} : null;
  const point = renderer.worldToClient(anchor,reference);
  if (!point) return;
  const width = dialog.offsetWidth, height = dialog.offsetHeight;
  const gap = 36, margin = 12, right = window.innerWidth - width - margin;
  const beside = point.x + gap <= right ? point.x + gap : point.x - gap - width;
  const x = Math.max(margin, Math.min(right, beside));
  const y = Math.max(margin, Math.min(window.innerHeight - height - margin, point.y - height * .53));
  dialog.style.left = `${Math.round(x)}px`;
  dialog.style.top = `${Math.round(y)}px`;
  dialog.classList.add('wb-chess-anchored');
}
