import {MAPLE_CHESS_NAME,recordMapleChess} from './maple-park-chess.mjs';
import {applyCelShading} from './cel-shading.mjs';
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
import {chessSpectators,crowdEvent,crowdEmote,witnessReactions,cheerBubble,spectatorsAt,drawSpectator,drawChessEmote,chessRailCell,chessSpectatorHome,chessSpectatorLayout} from './wildbound-chess-crowd.mjs';
import {railLandscapeFit} from './wildbound-chess-rail-navigation.mjs';
import {dynamicShadowsEnabled} from './shadow-settings.mjs';
import {ambientOcclusionStrength, paintAmbientContact} from './ambient-occlusion.mjs';
import {beginChessOverlap, paintChessOverlap} from './wildbound-chess-overlap.mjs';
import {ITEMS,itemKind} from './items.mjs';
import {boardUnitScale, soldierScale, armyDirection, chessIdle, teamColors, drawSoldier, chessTiming, wizardFrame, pawnSpeech, captureWitnesses, drawDefeat, drawReaction} from './wildbound-chess-armies.mjs';
import {controllerButtonNames,controllerMenuButtons,controllerFamily} from './controls.mjs';
import {expeditionPlayers,expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {rectangle,polygon,pixelEdge,chessTile,chessOutlines,kingBadge} from './wildbound-chess-highlights.mjs';
import {CHESS_RIVALS, WildboundChess, chessCheckers, chessIndex, chessMoveHints, chessCaptureSources, chessSquare, chessThreatenedSquares, chooseChessMove, legalChessMoves} from './wildbound-chess.mjs';
import {CHESS_BOARD_RIM, CHESS_PHONE_RIM, CHESS_CANVAS_HEIGHT, CHESS_CANVAS_WIDTH, CHESS_VIEW_COUNT, CHESS_VIEW_STEP, chessScreenStep, chessView, landscapeChessView, portraitChessScale, phoneChessScale, chessSpectatorBounds} from './wildbound-chess-view.mjs';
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
// Only an invitation changes the world player, input owner and wand checks.
const twoPlayers = state => !!state.match || state.game.passAndPlay;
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

function carvedBoardFrame(c, view, phone) {
  const square = size => [[-size,-size],[-size,8+size],[8+size,8+size],[8+size,-size]].map(([x,y])=>view.point(x,y));
  const corners = square(0), rim = square(phone ? CHESS_PHONE_RIM : CHESS_BOARD_RIM), inner = square(phone ? .09 : .32);
  const lowered = ([x, y]) => [x, y + (phone ? 3 : 10)];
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
    if(phone)return;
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
  // The corner stones are keyed to the board (a8, a1, h1, h8), so even
  // a half-turn of the slim phone rim has a visible orientation.
  const stones=['#e74844','#46bfd2','#3781da','#e59a38'];
  for (const [i,[x,y]] of inner.entries()) {
    rectangle(c, x - 2, y - 2, 5, 5, '#69513b');
    rectangle(c, x - 1, y - 2, 3, 4, '#cb9b64');
    rectangle(c, x - 1, y - 2, 2, 1, '#f5d799');
    rectangle(c, x-1, y-1, 2, 2, stones[i]);
    rectangle(c, x-1, y-1, 1, 1, '#fff0bf');
  }
}

const eased = t => t * t * (3 - 2 * t);
function angleAt(state, now) {
  if (!state.rotation) return state.angle;
  const {started, from, to, duration} = state.rotation;
  const progress = Math.max(0, Math.min(1, (now - started) / duration));
  if (progress >= 1) {
    state.angle = to;
    state.rotation = null;
    return to;
  }
  return from + (to - from) * eased(progress);
}

function boardTurning(state) {
  if(state.ceremony||state.reviewMotion)return true;
  if (state.motion && (state.motion.wizard || state.game.passAndPlay)) {
    if(performance.now()-state.motion.started<state.motion.duration)return true;
    state.motion=null;
  }
  if (!twoPlayers(state) || !state.rotation) return false;
  angleAt(state,performance.now());
  return !!state.rotation;
}

// One shared mask keeps overlapping cast shadows at the same opacity.
// Project from the foot pivot, never from the top of the sprite.
function castBoardShadows(c,state,cart,wizard,angle) {
  // Dedicated overhead tabletop light: 12:30 pm, independent of world time.
  const direction=-Math.PI/2+Math.PI/12, length=.19;
  // The silhouette's width runs across the light ray. This keeps a side-lit
  // piece from collapsing to a single pixel when the sun crosses the horizon.
  const cos=Math.cos(direction), sin=Math.sin(direction);
  const {width,height}=state.canvas;
  const density=state.boardDensity;
  const mx=(width/density-CHESS_CANVAS_WIDTH)/2,my=(height/density-CHESS_CANVAS_HEIGHT)/2;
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
    mask.scale(density,density);
    if(item.spectator&&state.railLayout){
      mask.beginPath();mask.rect(0,0,width/density,height/density);
      state.railLayout.poly.forEach(([px,py],i)=>i?mask.lineTo(px+mx,py+my):mask.moveTo(px+mx,py+my));mask.closePath();mask.clip('evenodd');
    }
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
  c.drawImage(mask.canvas,-mx,-my,width/density,height/density);
  c.restore();
}

function resetChessPresentation(state) {
  state.ceremony=null;
  state.reviewMotion=null;
  state.vignette=null;
  state.railLayout=null;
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
  const landscape=state.landscapeBoardMedia?.matches && state.board.clientWidth>0 && state.board.clientHeight>0;
  const phone=landscape || portrait && state.touchBoardMedia?.matches;
  // Reserve the full walking area from the opening move. Changing the canvas
  // aspect ratio on the first capture would rescale every square and pointer target.
  const mx=wizardView?72:0,my=(wizardView||portrait||landscape)?44:0;
  const width=CHESS_CANVAS_WIDTH+2*mx,height=CHESS_CANVAS_HEIGHT+2*my;
  // Spend extra pixels on the board only. Keep a fixed backing size during
  // turns so neither the canvas nor its shadow mask reallocates per frame.
  const density=state.boardDensity=state.touchBoardMedia?.matches
    ? Math.min(3,Math.max(ART_SCALE,Math.ceil(window.devicePixelRatio))) : ART_SCALE;
  if(canvas.width!==width*density||canvas.height!==height*density){
    canvas.width=width*density;
    canvas.height=height*density;
    state.dialog.classList.toggle('wb-chess-stage',wizardView);
  }
  const c = canvas.getContext('2d');
  c.setTransform(density,0,0,density,mx*density,my*density);
  c.imageSmoothingEnabled = false;
  c.clearRect(-mx,-my,width,height);
  const angle=angleAt(state,now);
  const turning=state.rotation && now>=state.rotation.started;
  const view = landscape ? landscapeChessView(angle,state.board.clientWidth,state.board.clientHeight) : chessView(angle, portrait);
  const tile = view.point;
  const meadow=wizardView&&state.boardType==='meadow';
  if(landscape&&wizardView){
    const need={w:state.teams?.w?.regular?0:15,b:state.teams?.b?.regular?0:15};
    if(need.w||need.b){
      const key=[...view.point(0,0),...view.point(8,0),state.board.clientWidth,state.board.clientHeight,view.scale,view.offsetY,meadow?1:0,need.w,need.b].map(v=>Number(v).toFixed(2)).join('/');
      if(state.railFit?.key!==key)state.railFit=railLandscapeFit(view,state.board.clientWidth,state.board.clientHeight,meadow,need);
      const factor=state.railFit.factor;view.scale*=factor;view.offsetY*=factor;
    }
  }
  // Only the 8x8 canvas changes size. Read its fitted bounds below for the
  // spectator rails and use the same bounds when mapping taps to squares.
  if(landscape){
    const pixels=width*view.scale;
    if(state.landscapeWidth!==pixels || state.landscapeOffset!==view.offsetY){
      canvas.style.width=pixels+'px';
      canvas.style.top='calc(50% + '+view.offsetY+'px)';
      state.landscapeWidth=pixels;
      state.landscapeOffset=view.offsetY;
    }
  }else if(state.landscapeWidth!=null){
    canvas.style.removeProperty('width');
    canvas.style.removeProperty('top');
    state.landscapeWidth=null;
  }
  if(portrait&&phone){
    const fit=phoneChessScale(angle,meadow);
    if(state.phoneScale!==fit){
      canvas.style.setProperty('--portrait-board-scale',fit);
      state.phoneScale=fit;
    }
  }else if(state.phoneScale!=null){
    canvas.style.removeProperty('--portrait-board-scale');
    state.phoneScale=null;
  }
  state.drawnView = view;
  const ceremony=state.ceremony ? chessCeremonyFrame(state.ceremony,now) : null;
  const reviewing=state.reviewMotion;
  const staging=!!(ceremony||reviewing);
  const busy=String(staging || !!state.rotation || !!motion);
  if(canvas.getAttribute('aria-busy')!==busy)canvas.setAttribute('aria-busy',busy);
  const presentation=ceremony?'opening':reviewing?'review':'ready';
  if(state.dialog.dataset.chessPresentation!==presentation)state.dialog.dataset.chessPresentation=presentation;
  if(wizardView&&(phone||(state.spectators?.w?.length??0)+(state.spectators?.b?.length??0)||reviewing)){
    const clip=state.board.getBoundingClientRect();
    const rect=canvas.getBoundingClientRect();
    state.railBounds=chessSpectatorBounds(rect,clip);
    if(phone&&state.railBounds)state.railBounds.phone=true;
  }else state.railBounds=null;
  const inspect=staging?null:state.hover??focus;
  const piece=wizardView&&!motion&&inspect>=0?game.position.board[inspect]:null;
  state.unitCard.show(piece,piece&&state.teams[sideOf(piece)],inspect>>3,0,Math.round(angle/CHESS_VIEW_STEP)+1,now,state.threatened?.has(inspect)||state.checkedKing===inspect,
    piece?originalSlot(game,inspect):undefined);
  const boardType=meadow?'meadow':'carved';
  if(state.dialog.dataset.chessBoard!==boardType)state.dialog.dataset.chessBoard=boardType;
  let meadowDepth=null;
  if(meadow){
    const scale=canvas.getBoundingClientRect().width/width;
    const breeze=matchMedia('(prefers-reduced-motion: reduce)').matches?null:now;
    const extent=drawMeadowBoard(c,view,scale?state.board.clientWidth/scale:width,portrait||view.rankScale>1.05,turning,breeze,phone?state.railBounds:null,{deferGrass:true});
    meadowDepth=extent.grass;
    if(state.railBounds)state.railBounds.meadow={rx:extent.rx,ry:extent.ry};
  }else carvedBoardFrame(c, view, phone);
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
  const outlined=meadow||phone;
  c.fillStyle = outlined?'#fff0bb':'#443429';
  // A narrow ink outline keeps coordinates legible over flowers and blades.
  if(outlined){c.save();c.strokeStyle=meadow?'#263b20':'#44251a';c.lineWidth=1.45;c.lineJoin='round';}
  const edgeRow = tile(4,8)[1] >= tile(4,0)[1] ? 8.17 : -.17;
  const edgeCol = tile(0,4)[0] <= tile(8,4)[0] ? -.17 : 8.17;
  for (let i = 0; i < 8; i++) {
    const [x, y] = tile(i + .5, edgeRow);
    const [rankX, rankY] = tile(edgeCol, i + .5);
    if(outlined){
      c.strokeText('abcdefgh'[i], x - 2, y + 3);
      c.strokeText(String(8-i), rankX - 2, rankY + 3);
    }
    c.fillText('abcdefgh'[i], x - 2, y + 3);
    c.fillText(String(8 - i), rankX - 2, rankY + 3);
  }
  if(outlined)c.restore();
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
    const direction=wizardView&&turning?
      armyDirection(chessView(angle+((square*17%31)/30-.5)*.48,portrait,view.rankScale),side):directions[side];
    cart.push({x,y,piece,square,idle,direction,cheer,hop});
  });
  if (wizardView) for(const item of cart) item.y+=2;
  if(ceremony)cart.push(...ceremony.actors.map(actor=>castPose(view,actor,wizardView,now)));
  if(reviewing)for(const actor of chessReviewFrame(reviewing,now)){
    if(actor.square==null&&(!wizardView||state.teams[sideOf(actor.piece)].regular))continue;
    const pose=castPose(view,actor,wizardView,now);
    // Review actors follow their stored board-to-rail path. Unlike idle
    // spectators, an undo/redo figure may legitimately cross a board rank.
    if(wizardView&&actor.capture&&actor.square==null)pose.boardScale=chessSpectatorLayout(state).scale;
    cart.push(pose);
  }
  // Set the size once for both the visible pose and its projected shadow.
  // Captured pieces walking back to the sidelines have no board square.
  if(wizardView)for(const item of cart){
    if(item.square!=null)item.boardScale=boardUnitScale(item.piece,state.teams[sideOf(item.piece)]);
  }
  if(wizardView&&!ceremony)cart.push(...spectatorsAt(state,now,winner));
  state.boardAO=ambientOcclusionStrength();
  if(state.boardAO){
    c.save();
    // Keep the soft contact fields on the actual receiving board surface.
    c.beginPath();
    for(const [col,row] of [[0,0],[8,0],[8,8],[0,8]]) c.lineTo(...tile(col,row));
    c.closePath(); c.clip();
    for(const unit of cart){
      if(unit.spectator || unit.square==null || unit.fall>.5)continue;
      const scale=unit.boardScale??1;
      const rank=unit.piece.toLowerCase();
      const large=rank==='n'||rank==='r'||rank==='k'||rank==='q';
      const material=meadow?'grass':'wood';
      // Fields overlap in narrow spaces between units; no directional cast.
      paintAmbientContact(c,{x:unit.x,y:unit.y+1,rx:(large?9:7)*scale,ry:3.5*scale,
        material,height:(large?24:18)*scale,opacity:(1-Math.min(1,(unit.hop||0)/8))*.95});
    }
    c.restore();
  }
  if (state.dynamicShadows) castBoardShadows(c,state,cart,wizardView,angle);
  cart.sort((a,b)=>Math.round(a.y*1000)-Math.round(b.y*1000)||a.x-b.x);
  const overlap=beginChessOverlap(state,cart,wizardView);
  for (const item of cart) {
    if(!item.spectator&&!item.clip&&!item.fall&&item.square!=null){
      const team=wizardView?state.teams[sideOf(item.piece)]:null;
      paintChessOverlap(c,overlap,item,(brush,x,y)=>{
        if(!wizardView||team.regular){
          const sprite=carvingSprite(item.piece);
          brush.drawImage(sprite,x-(sprite.width>>1),y+1-sprite.height);
        }else drawSoldier(brush,{...item,x,y:y-(item.hop||0)},team);
      });
    }
    if(item.spectator){
      const layout=state.railLayout;
      c.save();
      // Exclude the actual rim, including its raised front edge. This is
      // a safety net for tall animated props; the packed homes already
      // leave room for the full silhouette, independent of board rotation.
      c.beginPath();c.rect(-mx,-my,width,height);
      layout.poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip('evenodd');
      drawSpectator(c,state,item);c.restore();
    }
    else if (wizardView) drawSoldier(c,item.hop?{...item,y:item.y-item.hop}:item,state.teams[sideOf(item.piece)]);
    else carving(c,item.piece,item.x,item.y);
    meadowDepth?.after(item);
  }
  if(ceremony?.handshake)drawHandshake(c,view,ceremony.handshake);
  if(ceremony)for(const unit of cart)if(unit.emote==='kindly')
    drawChessEmote(c,unit.x,unit.y-28*((unit.boardScale??1)-1),{emote:'kind',text:'',phase:.5,alpha:.9});
  if(wizardView){
    for(const unit of cart)if(unit.scene)drawChessEmote(c,unit.x,unit.y-(unit.hop||0),unit.scene,state.railBounds);
    for(const unit of cart)if(unit.cheer)cheerBubble(c,unit.x,unit.y-28*(unit.boardScale??1)-unit.hop,unit.cheer,state.railBounds);
  }
  if (wizardView && motion?.capture) {
    const age=now-motion.started-motion.hit;
    if(age>=0) {
      drawDefeat(c,mid(view,motion.takeAt??motion.to),age,state.teams[sideOf(motion.capture)]);
      for(const {unit,roll} of motion.witnesses){
        const piece=game.position.board[unit];
        drawReaction(c,mid(view,unit),age,roll,unit,boardUnitScale(piece,state.teams[sideOf(piece)]));
      }
    }
  }
  if (wizardView && motion?.speech) {
    const speaker=cart.find(item=>item.square===motion.to && item.fall===undefined);
    if(speaker) drawPawnSpeech(c,speaker,motion,now,state.railBounds);
  }
  if (showCheck) {
    // Painted last, outside the piece list and pointer hit testing.
    const [kingX,y]=mid(view,state.checkedKing);
    const king=game.position.board[state.checkedKing];
    const clearance=wizardView?Math.round(25*boardUnitScale(king,state.teams[sideOf(king)])):20;
    const top=Math.max((state.railBounds?.top??0)+1,y-clearance-13);
    // In the diamond view a pawn can stand directly behind the king's crown.
    const clear = x => !cart.some(p=>p.square!==state.checkedKing &&
      Math.abs(p.x-x)<12 && p.y>top && p.y<top+clearance+9);
    const x=[kingX,kingX+12,kingX-12].find(clear) ?? kingX;
    if (x!==kingX) pixelEdge(c,[kingX,top+12],[x,top+9],'#842438',2);
    kingBadge(c,x,top);
  }
  for(const [move,start] of state.arrivals)if(now-start>2150)state.arrivals.delete(move);
  applyCelShading(c);
  state.drawnActors=cart;
  state.drawnPieces = cart.filter(item=>!item.spectator&&item.square!=null);
  if (state.wizard && state.dialog.open && !staging && !state.motion && !state.rotation && !state.vignette && state.idleTimer==null) {
    state.idleTimer=setTimeout(()=>{
      state.idleTimer=null;
      if (state.dialog.open && state.wizard) animateBoard(state);
    },65);
  }
}

function drawPawnSpeech(c,speaker,motion,now,bounds) {
  const elapsed=now-motion.started;
  const lines=motion.speech.split(/ (?=Capture diagonally!)/);
  c.save();
  c.globalAlpha=Math.max(0,Math.min(1,elapsed/85,(motion.duration-elapsed)/150));
  c.font='bold 8px system-ui';
  c.textAlign='center';
  const w=Math.ceil(Math.max(...lines.map(line=>c.measureText(line).width)))+12;
  const h=lines.length*10+5;
  const lift=Math.round(24*speaker.boardScale);
  const cx=Math.round(speaker.x),above=speaker.y>(bounds?.top??0)+h+lift+5;
  const left=Math.round(Math.max((bounds?.left??0)+3,Math.min((bounds?.right??CHESS_CANVAS_WIDTH)-w-3,cx-w/2)));
  const top=Math.round(above?speaker.y-h-lift:speaker.y+8);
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

function rotateBoard(state, step, delay=0) {
  const now=performance.now(), from=angleAt(state,now);
  state.detent+=step;
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 285;
  state.rotation={from,to:state.detent*CHESS_VIEW_STEP,started:now+delay,duration};
  showBoardAngle(state);
  animateBoard(state);
}

// Manual turns are independent of piece-selection locks. Keep every fresh
// rotation press, retarget from the currently interpolated angle, and preserve
// an automatic handoff that is waiting for a Wizard Chess piece to finish.
function manualRotateBoard(state, step) {
  if (!state.invite.hidden || !state.picker.hidden || state.promotionMoves) return false;
  const delay = Math.max(0, (state.rotation?.started ?? 0) - performance.now());
  rotateBoard(state,step,delay);
  return true;
}

// Keep the manually chosen angle as White's view. On mate there is no handoff.
function blackView(game, flipTurns) {
  if (!game.passAndPlay || !flipTurns) return false;
  const lastMoveEndedGame = !game.draw && game.status.outcome;
  return game.position.turn === (lastMoveEndedGame ? 'w' : 'b');
}

function alignPassBoard(state) {
  const flipped = blackView(state.game,state.flipTurns);
  if (flipped === state.flipped) return;
  state.flipped=flipped;
  const motion=state.motion || state.reviewMotion;
  const delay=motion ? Math.max(0,motion.started+motion.duration-performance.now()) : 0;
  rotateBoard(state,(flipped ? 1 : -1)*CHESS_VIEW_COUNT/2,delay);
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
  if(state.mapleMatch){recordMapleChess(state.world,state.hero,state.mapleMatch.id,state.game);return;}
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

function showTurnColor(state) {
  const team=state.teams[state.game.position.turn];
  const dyed=state.game.passAndPlay && state.wizard && (!team.regular || team.dyed);
  state.status.classList.toggle('wb-chess-dyed-turn',dyed);
  if(dyed)state.status.style.setProperty('--turn-color',teamColors[team.color][1]);
}

function update(state) {
  const {game, canvas} = state;
  const rivalry = state.mapleMatch?{...CHESS_RIVALS[game.level],name:MAPLE_CHESS_NAME,title:['Beginner','Intermediate','Expert'][game.level]}:CHESS_RIVALS[game.level];
  const result = game.status;
  const active = activeChessPlayer(state), local = !!state.match;
  const shared = twoPlayers(state), humanTurn = shared || game.position.turn === 'w';
  state.syncWizard(active);
  showTurnColor(state);
  state.checkers = result.check || result.outcome==='checkmate' ? chessCheckers(game.position) : null;
  state.checkedKing = state.checkers?.size ? game.position.board.indexOf(game.position.turn==='w'?'K':'k') : -1;
  const threats = local ? active?.field?.wildboundChessShowThreats === true : state.showThreats;
  state.threatened = threats && humanTurn && !result.outcome ? chessThreatenedSquares(game.position) : null;
  if (state.threatened && result.check) state.threatened.add(game.position.board.indexOf(game.position.turn === 'w' ? 'K' : 'k'));
  state.threatToggle.setAttribute('aria-pressed', String(threats));
  const capturesShown=active?.field?.wildboundChessShowCaptures===true;
  state.captureToggle.setAttribute('aria-pressed',String(capturesShown));
  if(capturesShown && humanTurn && !result.outcome){
    if(state.capturePosition!==game.position){
      state.capturePosition=game.position;
      state.captureCandidates=chessCaptureSources(game.position);
    }
    state.captureSources=state.captureCandidates;
  }else state.captureSources=null;
  state.challenge.hidden = !!state.mapleMatch || local || (!state.world.chessGuestControllers && localChessOpponents(state.world,state.hero).length !== 1);
  state.twoPlayer.hidden = !!state.mapleMatch || local;
  state.separatePlay.hidden = !state.world.chessGuestControllers && localChessOpponents(state.world,state.hero).length !== 1;
  state.twoPlayer.disabled = !!state.promotionMoves;
  state.twoPlayer.setAttribute('aria-pressed',String(game.passAndPlay));
  state.flipToggle.hidden = !game.passAndPlay;
  state.flipToggle.setAttribute('aria-pressed',String(state.flipTurns));
  const localName = side => local && expeditionPlayers(state.world).find(actor => actor.id === state.match.players[side])?.name || sideName(side);
  state.finished=!!result.outcome;
  if(state.finished){
    const {winner,outcome}=result;
    const kind=!winner?'draw':shared || winner==='w'?'win':'loss';
    state.resultPanel.dataset.result=kind;
    state.resultTitle.textContent=shared && winner ? localName(winner)+' wins' :
      {win:'Victory',loss:'Defeat',draw:'Draw'}[kind];
    const reason=outcome.charAt(0).toUpperCase()+outcome.slice(1);
    const matchup=local ? sideName(winner || 'w')+(winner?' wins':' and Black') : 'vs '+rivalry.name;
    state.resultDetail.textContent=[reason,game.passAndPlay ? null : matchup,'Move '+Math.ceil(game.cursor/2)].filter(Boolean).join(' · ');
    state.resultScore.textContent=winner==='w'?'1 – 0':winner==='b'?'0 – 1':'½ – ½';
  }
  const turnName = local ? `${localName(game.position.turn)} · ${sideName(game.position.turn)}` : sideName(game.position.turn);
  const status = shared ? (result.outcome ? result.winner ? `${localName(result.winner)} wins by checkmate.` : `Draw by ${result.outcome}.` :
    `${turnName}${result.check ? ' is in check' : ' to move'}`) :
    result.outcome ? result.winner ? `${result.winner === 'w' ? 'You win' : `${rivalry.name} wins`} by checkmate.` : `Draw by ${result.outcome}.` :
    state.branched ? 'Reviewing earlier moves. Play a different move to continue.' : result.check ? `${game.position.turn === 'w' ? 'You are' : `${rivalry.name} is`} in check.` :
      game.position.turn === 'w' ? 'Your move' : `${rivalry.name} is thinking…`;
  const reviewing=state.branched&&!state.finished&&!shared;
  const visibleStatus=state.ceremony?'The armies are taking their places.':reviewing?'Review moves':status;
  state.status.title=reviewing?status:'';
  if (state.status.textContent !== visibleStatus) state.status.textContent = visibleStatus;
  state.status.dataset.state = result.outcome ? 'finished' : result.check ? 'check' : reviewing ? 'review' : humanTurn ? 'player' : 'rival';
  state.rival.textContent = local ? 'Local match' : game.passAndPlay ? '2 players' : rivalry.name;
  state.rivalTitle.textContent = local ? `${localName('w')} · White / ${localName('b')} · Black` : game.passAndPlay ? 'Pass & play' : `${rivalry.title} AI`;
  state.portrait.hidden = !!state.mapleMatch || shared;
  const portrait = portraitSource(game.level);
  if (state.portrait.src !== portrait) state.portrait.src = portrait;
  state.undo.disabled = !game.cursor && !game.draw;
  state.redo.disabled = game.cursor === game.moves.length;
  state.undo.hidden = state.redo.hidden = state.restart.hidden = !!state.mapleMatch || local;
  state.captures[0].textContent = shared ? 'White captured' : 'You captured';
  state.captures[1].textContent = shared ? 'Black captured' : 'Rival captured';
  state.claim.hidden = !result.claim;
  state.promotion.hidden = !state.promotionMoves;
  state.restart.disabled = !!state.promotionMoves;
  state.resume.hidden = humanTurn || !state.branched || !!result.outcome;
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
  if (twoPlayers(state) || sideOf(move.piece) === 'w') {
    state.focus = lastPlayerSquare(state.game, twoPlayers(state) ? state.game.position.turn : 'w');
  }
  transitBoard(state, move);
  if (state.match && !state.game.status.outcome) {
    state.direction = null;
    rotateBoard(state, CHESS_VIEW_COUNT / 2, state.wizard ? state.motion.duration : 0);
    refreshChessOwner(state);
  } else if (state.game.passAndPlay) {
    state.direction = null;
    alignPassBoard(state);
  }
  record(state);
  update(state);
  return true;
}

function cancelRival(state) {
  clearTimeout(state.rivalTimer);
  state.request++; // Also invalidate a worker reply or spoken plan already in flight.
  state.pendingPlan=null;
}

function queueRival(state) {
  if (twoPlayers(state) || state.confirming || state.endless || !state.dialog.open || state.ceremony || state.reviewMotion || state.game.position.turn !== 'b' || state.game.status.outcome || state.branched) return;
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
  }, Math.max(245, (state.motion?.duration ?? 0) + 30, state.rotation ? state.rotation.started+state.rotation.duration-performance.now()+30 : 0));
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
  if (square < 0 || square > 63 || !twoPlayers(state) && game.position.turn !== 'w' || game.status.outcome || boardTurning(state)) return;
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
  if(state.mapleMatch)return;
  state.hover=null;
  cancelRival(state);
  state.selected = null;
  state.hints.clear();
  state.promotionMoves = null;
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
  if (!state.game.passAndPlay && state.game.position.turn === 'b' && !state.game.status.outcome) state.game[method]();
  state.reviewMotion=matchMedia('(prefers-reduced-motion: reduce)').matches?null:createChessReview(state.game,fromCursor,now,{
    origins,bench:(_move,i,side)=>{
      const cell=chessRailCell(side,i);
      if(!view)return cell;
      const home=chessSpectatorHome(state,side,i);
      return home?view.cell(home.x,home.y-2):cell;
    }
  });
  if(state.reviewMotion)animateBoard(state);
  state.branched = state.game.cursor < state.game.moves.length;
  state.focus = lastPlayerSquare(state.game, state.game.passAndPlay ? state.game.position.turn : 'w');
  alignPassBoard(state);
  record(state);
  update(state);
  if (!state.branched) queueRival(state);
}

function buttons(state) {
  const panel = !state.invite.hidden ? state.invite : state.promotionMoves ? state.promotion :
    !state.picker.hidden ? state.picker : state.dialog;
  const items = [...panel.querySelectorAll('button:enabled')].filter(node =>
    !node.closest('[hidden],[inert]') && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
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
  if(state.mapleMatch&&open)return;
  if(open && !state.settings.hidden)toggleOptions(state,false);
  state.picker.hidden = !open;
  state.board.inert = open;
  state.actions.inert = open;
  state.restart.setAttribute('aria-expanded', String(open));
  state.dock.scrollTop=0;
  if (open) state.picker.querySelector(state.game.passAndPlay ? '.wb-chess-pass-play' : `[data-level="${state.game.level}"]`)?.focus({preventScroll:true});
}

function showChessPrompt(state, message) {
  state.invite.hidden = !message;
  state.invite.classList.toggle('wb-chess-confirm',!!state.confirming);
  state.inviteYes.hidden = !!state.waitingForPad;
  state.inviteYes.textContent = state.confirming ? 'Confirm' : 'Yes';
  state.inviteNo.textContent = state.confirming || state.waitingForPad ? 'Cancel' : 'No';
  for (const node of [state.board,state.dock,state.teacher.panel]) node.inert = !!message;
  refreshChessOwner(state);
  if (message) {
    state.inviteText.textContent = message;
    state.inviteNo.focus({preventScroll:true});
  } else state.canvas.focus({preventScroll:true});
}

function setOffer(state, offer, recipient) {
  state.offer = offer;
  state.offerPlayer = recipient;
  showChessPrompt(state,offer && `${state.hero.name || 'Another explorer'} has challenged you to chess. Would you like to play?`);
}

function beginSeparateGame(state) {
  if(state.mapleMatch)return;
  if (state.match || state.promotionMoves || !state.invite.hidden) return;
  chooseRival(state,false);
  toggleOptions(state,false);
  if (state.world.chessGuestControllers) {
    cancelRival(state);
    state.waitingForPad=true;
    showChessPrompt(state,'Separate controllers: press the bottom face button on controller 2 to join as Black.');
    return;
  }
  const recipient=localChessOpponents(state.world,state.hero)[0];
  const offer=recipient&&requestLocalChess(state.world,state.hero,recipient);
  if(offer)setOffer(state,offer,recipient);
}

function chessJoinGesture(state,pad,previous,mapping) {
  if(state.mapleMatch)return false;
  // An unrelated controller cannot play the current player's turn. A fresh
  // confirm / interact from another pad may only claim a vacant lobby seat.
  return !!state.world.chessGuestControllers && !state.match && !state.endless && !state.confirming && !state.offer && !state.promotionMoves &&
    state.hero.device!==`pad:${pad.index}` && pad.connected!==false &&
    (state.waitingForPad || (!state.game.passAndPlay && state.invite.hidden)) &&
    [mapping.confirm,3].some(index=>pad.buttons[index]?.pressed&&!previous[index]);
}

function joinLobbyChess(state,pad,previous,mapping) {
  if(!chessJoinGesture(state,pad,previous,mapping))return false;
  const device=`pad:${pad.index}`;
  let guest=state.world.players.find(p=>p.device===device);
  if(!guest){
    guest={id:`chess-guest:${pad.index}`,name:'Player 2',device,hp:100,inventory:[],equipment:{},field:{}};
    state.world.players.push(guest);
  }
  guest.controllerFamily=controllerFamily(pad);
  const offer=requestLocalChess(state.world,state.hero,guest);
  if(!offer)return false;
  const waiting=!!state.waitingForPad;
  state.waitingForPad=false;
  if(waiting){
    const {match}=answerLocalChess(state.world,guest,offer.id,true);
    showChessPrompt(state,null);
    if(match)startLocalMatch(state,match);
    else queueRival(state);
  }else{
    chooseRival(state,false);
    setOffer(state,offer,guest);
    state.inviteText.textContent=`${guest.name}, join ${state.hero.name||'Player 1'} as Black?`;
    state.inviteYes.focus({preventScroll:true});
  }
  return true;
}
function confirmTwoPlayer(state) {
  if (state.match || state.promotionMoves || !state.invite.hidden) return;
  cancelRival(state);
  state.confirming = true;
  showChessPrompt(state,state.game.passAndPlay
    ? `Let ${CHESS_RIVALS[0].name} (${CHESS_RIVALS[0].title} AI) take over Black?`
    : 'Let a second player take over Black on this device?');
}

function answerChessPrompt(state, accept) {
  if(state.waitingForPad){
    state.waitingForPad=false;
    showChessPrompt(state,null);
    update(state);queueRival(state);return;
  }
  if (!state.confirming) return respondToOffer(state,accept);
  state.confirming = false;
  showChessPrompt(state,null);
  if (accept) {
    const {game} = state;
    game.passAndPlay = !game.passAndPlay;
    if (!game.passAndPlay) {
      game.level=0;
      if (game.position.turn==='b') state.branched=false;
    }
    state.selected=state.hover=state.teacherHover=null;
    state.hints.clear();
    state.focus=lastPlayerSquare(game,game.passAndPlay ? game.position.turn : 'w');
    alignPassBoard(state);
    toggleOptions(state,false);
    record(state);
    state.canvas.focus({preventScroll:true});
  } else state.twoPlayer.focus({preventScroll:true});
  update(state);
  queueRival(state);
}

function startLocalMatch(state, match) {
  chooseRival(state,false);
  toggleOptions(state,false);
  state.solo = {wizardRequested:state.wizardRequested,boardType:state.boardType,teams:structuredClone(state.teams),focus:state.focus,game:state.game,angle:angleAt(state,performance.now()),detent:state.detent};
  cancelRival(state);
  Object.assign(state,{match,game:match.game,angle:0,detent:0,rotation:null,motion:null,
    selected:null,focus:chessIndex('e2'),promotionMoves:null,branched:false,direction:null});
  state.hints.clear();
  showBoardAngle(state);
  refreshChessOwner(state);
  resetChessPresentation(state);
  update(state);
  state.canvas.focus({preventScroll:true});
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
  if (!state.invite.hidden) answerChessPrompt(state,false);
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
    if(!state.settings.hidden && state.invite.hidden && !state.promotionMoves && state.picker.hidden)toggleOptions(state,false);
    else if (state.invite.hidden && !state.promotionMoves && state.picker.hidden && document.activeElement !== state.canvas) state.canvas.focus();
    else dismiss(state);
    return;
  }
  const turn = Number(!!edge(7)) - Number(!!edge(6));
  if(turn&&manualRotateBoard(state,turn))return;
  if(twoPlayers(state) && state.rotation && boardTurning(state))return;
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
    if(!state.invite.hidden||state.promotionMoves||!state.picker.hidden)return cycle(focusStep);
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
    } else if (direction[1] && (state.actions.contains(focus) || state.teacher.panel.contains(focus))) {
      const box = focus.getBoundingClientRect();
      let nearest, distance = Infinity;
      for (const item of list) {
        if (!state.actions.contains(item) && !state.teacher.panel.contains(item)) continue;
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
      if (focus === state.teacher.toggle && !state.teacher.panel.hidden) {
        state.teacher.panel.querySelector('button')?.focus();
      }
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
  return !!state?.table && !state.mapleMatch && !state.endless && state.world === world && state.dialog === dialog && dialog.open &&
    state.hero.device !== device && state.invite.hidden && !state.match &&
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

export function openWildboundChess(world, hero, table=null,{mapleMatch=null}={}) {
  if (typeof document === 'undefined' || !hero || hero.device?.startsWith('net:') || document.querySelector('dialog[open]')) return false;
  const dialog = create('dialog', 'wildbound-chess wb-chess-popup');
  dialog.id = 'wildbound-chess';
  dialog.dataset.ownerDevice = hero.device;
  dialog.setAttribute('aria-labelledby', 'wildbound-chess-title');
  const game = new WildboundChess(mapleMatch?.save||hero.field?.wildboundChess);
  const flipTurns = hero.field?.wildboundChessFlipTurns !== false;
  const flipped = blackView(game,flipTurns);
  const detent = flipped ? CHESS_VIEW_COUNT/2 : 0;
  const state = {dialog, game, world, hero, table,mapleMatch, room:expeditionRoom(world,hero), focus: lastPlayerSquare(game, game.passAndPlay ? game.position.turn : 'w'), selected: null, hints: new Map(), request: 0,
    arrivals:new Map(),spectators:chessSpectators(game),dynamicShadows:dynamicShadowsEnabled(),
    showThreats:hero.field?.wildboundChessShowThreats === true,
    angle:detent*CHESS_VIEW_STEP, detent, flipped, flipTurns,
    branched: game.cursor < game.moves.length, controller: hero.device?.startsWith('pad:')};
  const label = create('h2', '',mapleMatch?'Park Chess · '+MAPLE_CHESS_NAME:'Canopy Chess');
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
  close.title = 'Close chess and return to your character';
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
  const pickerTitle = create('h3', '', 'Choose an opponent');
  pickerTitle.id = 'wb-chess-rival-title';
  picker.setAttribute('aria-labelledby', pickerTitle.id);
  const choices = create('div', 'wb-chess-rival-choices');
  function newGame(options) {
    if(state.mapleMatch)return;
    cancelRival(state);
    state.game = new WildboundChess(options);
    state.branched = false;
    state.selected = state.hover = state.teacherHover = null;
    state.hints.clear();
    state.motion = state.rotation = state.promotionMoves = null;
    if (state.flipped) state.detent -= CHESS_VIEW_COUNT/2;
    state.flipped = false;
    state.angle = state.detent*CHESS_VIEW_STEP;
    showBoardAngle(state);
    state.focus = chessIndex('e2');
    chooseRival(state, false);
    beginChessCeremony(state);
    record(state);
    update(state);
    canvas.focus();
  }
  CHESS_RIVALS.forEach((rival, level) => {
    const choice = button(rival.title, () => newGame({level}));
    const portrait = rivalPortrait(level);
    const details = create('span', 'wb-chess-rival-details');
    details.append(create('strong', '', rival.name), create('small', '', rival.title));
    choice.replaceChildren(portrait, details);
    choice.dataset.level = String(level);
    choice.setAttribute('aria-label', `${rival.name}, ${rival.title}. Start a new game`);
    choices.append(choice);
  });
  const passPlay = button('2P · One controller', () => newGame({passAndPlay:true}));
  passPlay.className='wb-chess-pass-play';
  const startActions = create('div','wb-chess-start-actions');
  const separatePlay=state.separatePlay=button('2P · Separate controllers',()=>beginSeparateGame(state));
  separatePlay.className='wb-chess-separate-play';
  startActions.append(passPlay,separatePlay,button('Cancel', () => dismiss(state)));
  picker.append(pickerTitle, choices, startActions);
  const restart = state.restart = button('New game', () => chooseRival(state, true));
  restart.setAttribute('aria-controls', picker.id);
  restart.setAttribute('aria-expanded', 'false');
  const rotations = create('div', 'wb-chess-rotation');
  rotations.setAttribute('aria-label','Rotate chessboard');
  const turnBy = step => manualRotateBoard(state,step);
  const turnLeft=button('↶',()=>turnBy(-1)),turnRight=button('↷',()=>turnBy(1));
  turnLeft.title='Rotate left (Q)';turnRight.title='Rotate right (E)';
  turnLeft.setAttribute('aria-label','Rotate board left');turnRight.setAttribute('aria-label','Rotate board right');
  state.angleLabel=create('output','wb-chess-angle');
  showBoardAngle(state);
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
    showTurnColor(state);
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
    cancelRival(state);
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
    const skins=['medieval','undead','monster','court','coven','regular','christmas'];
    const labels=['Medieval','Undead','Monsters','Wild Court','Dusk Coven','Regular set','Christmas'];
    const initial=saved?.[side];
    const initialSkin=skins.findLast(key=>initial?.[key]) ?? ((initial?.undead??side==='b')?'undead':'medieval');
    const team = state.teams[side] = {
      dyed:initial?.dyed===true,
      ...Object.fromEntries(skins.slice(1).map(key=>[key,key===initialSkin])),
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
  state.challenge = button(world.chessGuestControllers?'2P · Separate controllers':'Challenge player',()=>beginSeparateGame(state));
  state.challenge.title='Each player controls their own side with their own controller';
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
  state.twoPlayer=button('2P · One controller',()=>confirmTwoPlayer(state));
  state.twoPlayer.className='wb-chess-two-player';
  state.twoPlayer.title='Take turns on this device or let the computer play Black';
  state.flipToggle=button('Flip each turn',()=>{
    state.flipTurns=!state.flipTurns;
    hero.field??={};
    hero.field.wildboundChessFlipTurns=state.flipTurns;
    world.persist?.();
    alignPassBoard(state);
    update(state);
  });
  settings.append(outfits,state.threatToggle,state.captureToggle,state.twoPlayer,state.flipToggle,boardType,endless,state.teacher.toggle);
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
  state.inviteYes = button('Yes',()=>answerChessPrompt(state,true));
  state.inviteNo = button('No',()=>answerChessPrompt(state,false));
  inviteActions.append(state.inviteYes,state.inviteNo);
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
    if(!isOtherDevice())return;
    // Closing is not a chess move. Mouse/touch Close and Escape must always
    // work, even when the active turn belongs to a controller.
    if((input==='click'||input==='pointerdown')&&close.contains(event.target))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(input==='cancel'||(input==='keydown'&&event.key==='Escape'))dialog.close();
  },true);
  dialog.addEventListener('keydown',event=>{
    if(state.endless)return;
    if(event.target===state.options && event.key==='ArrowDown'){
      event.preventDefault();
      toggleOptions(state,true);
      state.threatToggle.focus();
      return;
    }
    if(!state.invite.hidden&&arrows[event.key]) {
      event.preventDefault();
      const controls=Array.from(state.invite.querySelectorAll('button'));
      controls.find(button=>button!==document.activeElement)?.focus();
      return;
    }
    if(!state.invite.hidden||!['KeyQ','KeyE'].includes(event.code)||!state.picker.hidden||state.promotionMoves)return;
    event.preventDefault();
    if(!event.repeat)manualRotateBoard(state,event.code==='KeyQ'?-1:1);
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
    const scale = state.boardDensity * Math.min(bounds.width / canvas.width, bounds.height / canvas.height);
    const x = (event.clientX - bounds.left - (bounds.width - CHESS_CANVAS_WIDTH * scale) / 2) / scale;
    const y = (event.clientY - bounds.top - (bounds.height - CHESS_CANVAS_HEIGHT * scale) / 2) / scale;
    if(x<0 || x>=CHESS_CANVAS_WIDTH)return -1;
    const [col,row]=state.drawnView.cell(x,y).map(Math.floor);
    const target = col < 0 || col > 7 || row < 0 || row > 7 ? -1 : row * 8 + col;
    const [cx,cy]=target<0?[Infinity,Infinity]:mid(state.drawnView,target);
    const nearCenter=Math.hypot(x-cx,y-cy)<4.6;
    const hit = nearCenter||state.hints.has(target) ? null : state.drawnPieces.findLast(unit => {
      const {piece,square,x:px,y:py}=unit;
      if(!inspect&&sideOf(piece)!==state.game.position.turn&&!state.hints.has(square))return false;
      if (state.wizard && !state.teams[sideOf(piece)].regular) {
        const mounted = piece.toLowerCase() === 'n';
        const scale=soldierScale(unit);
        const width = mounted && y > py-16*scale ? 13 : piece.toLowerCase()==='r' ? 9 : 7;
        const height = mounted ? 26 : 'kq'.includes(piece.toLowerCase()) ? 23 : 21;
        return Math.abs(x-px) <= width*scale && y >= py-height*scale && y <= py+2*scale;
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
  state.landscapeBoardMedia = globalThis.matchMedia?.('(pointer: coarse) and (min-width: 560px) and (max-height: 500px) and (orientation: landscape)');
  state.touchBoardMedia = globalThis.matchMedia?.('(pointer: coarse)');
  const refitBoard = () => { if(dialog.open) drawBoard(state); };
  state.portraitBoardMedia?.addEventListener('change', refitBoard);
  state.landscapeBoardMedia?.addEventListener('change', refitBoard);
  state.touchBoardMedia?.addEventListener('change', refitBoard);
  dialog.addEventListener('close', () => {
    dockObserver.disconnect();
    window.removeEventListener('resize',fitDock);
    cancelAnimationFrame(fitFrame);
    state.portraitBoardMedia?.removeEventListener('change', refitBoard);
    state.landscapeBoardMedia?.removeEventListener('change', refitBoard);
    state.touchBoardMedia?.removeEventListener('change', refitBoard);
    clearInterval(state.lobbySeatTimer);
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
    const panel=!state.invite.hidden||state.promotionMoves||!state.picker.hidden;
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
  dialog.wildboundChessJoinGesture=(pad,previous,mapping)=>chessJoinGesture(state,pad,previous,mapping);
  dialog.stepWildboundChessJoin=(pad,previous,mapping)=>joinLobbyChess(state,pad,previous,mapping);
  // Turn ownership governs moves, not a participant's ability to leave chess.
  dialog.stepWildboundChessExit=(pad,previous,mapping)=>{
    if(!state.match||!pad.buttons[mapping.back]?.pressed||previous[mapping.back])return false;
    const actor=world.players.find(p=>p.device==='pad:'+pad.index);
    if(!actor||![state.match.players.w,state.match.players.b].includes(actor.id))return false;
    dialog.close();
    return true;
  };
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
  // Base fit for the Endless table and non-touch portrait windows.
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
      if(dialog.open && !board.hidden && (state.landscapeBoardMedia?.matches || state.wizard && state.boardType==='meadow'))drawBoard(state);
    });
  });
  dockObserver.observe(state.dock);
  dockObserver.observe(footer);
  dockObserver.observe(board);
  window.addEventListener('resize',fitDock);
  document.body.append(dialog);
  Object.assign(state, {canvas, game});
  activeChess = state;
  if(world.chessGuestControllers)state.lobbySeatTimer=setInterval(()=>{
    if(!dialog.open)return;
    if(state.offer&&!localChessChallenge(world)){setOffer(state,null,null);update(state);queueRival(state);}
    if(state.match&&localChessMatch(world)!==state.match)restoreSoloChess(state);
  },250);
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
  const lightChanged = ambientOcclusionStrength()!==state.boardAO || dynamic !== state.dynamicShadows;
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
