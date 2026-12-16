import {controllerButtonNames,controllerMenuButtons} from './controls.mjs';
import {expeditionPlayers,expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {pixelLine, pixelPolygon} from './pixel-shapes.mjs';
import {CHESS_RIVALS, WildboundChess, chessIndex, chessMoveHints, chessSquare, chessThreatenedSquares, chooseChessMove, legalChessMoves} from './wildbound-chess.mjs';
import {CHESS_CANVAS_HEIGHT, CHESS_CANVAS_WIDTH, CHESS_VIEW_COUNT, CHESS_VIEW_STEP, chessScreenStep, chessView} from './wildbound-chess-view.mjs';
import {answerLocalChess,cancelLocalChess,claimLocalChessDraw,finishLocalChess,localChessActivePlayer,localChessChallenge,localChessMatch,localChessOpponents,playLocalChessMove,requestLocalChess} from './wildbound-chess-local.mjs';

const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const ART_SCALE = 2;
const CARVING_WIDTH = 17;
const CARVINGS = {
  p: [
    '......ssss.......', '.....shllms......', '....shlllmds.....',
    '....slllmdss.....', '.....smdsss......', '.......sds.......',
    '......slmds......', '......slmds......', '.....shlmmss.....',
    '....sllllmdds....', '...sssssssssss...', '...slllmmmmdds...',
    '...sssssssssss...',
  ],
  n: [
    '.....ss..........', '....shms.ss......', '....shlsshms.....',
    '...shlllmlmds....', '..shlmlgmlmdds...', '.shlllmmlmddds...',
    'shlllmmmdmddds...', 'sddmdssmmlmds....', '.ssss..slmdds....',
    '.......slmdds....', '......slmmdds....', '.....shlmddds....',
    '....shllmmddds...', '...ssssssssssss..', '...slllmmmddds...',
    '...sssssssssss...',
  ],
  b: [
    '........s........', '.......shs.......', '......shlms......',
    '.....shllmss.....', '....shllms.ms....', '....sllms.mds....',
    '....slls.mdds....', '.....smgmdss.....', '......smdss......',
    '.....sllmdss.....', '......smds.......', '......slms.......',
    '.....shlmds......', '....shlmmdds.....', '...slllmmddds....',
    '...sssssssssss...', '...slllmmmmdds...', '...sssssssssss...',
  ],
  r: [
    '..ssss.sss.ssss..', '..shls.shs.smls..', '..sllsssls.smds..',
    '..slllllmlmmdds..', '..sllllmmmmddds..', '...sssssssssss...',
    '....shllmmdss....', '....shlmmddss....', '....shlmmddss....',
    '....shlmmddss....', '....shlmddsss....', '...shlllmmddss...',
    '..sllllmmmmddss..', '..sssssssssssss..', '..slllmmmmdddss..',
    '..sssssssssssss..',
  ],
  q: [
    '.......sss.......', '..ss..shlms..ss..', '.shls..sls..slms.',
    '.shlss.sls.ssmds.', '..slmsssmsmmdds..', '..sllmmglmmdsss..',
    '...sllmmmdssss...', '....slllllllls...', '.....sssssss.....',
    '......slmds......', '......slmds......', '......slmds......',
    '.....shlmdss.....', '....shlmmddss....', '...shlllmmddss...',
    '..sssssssssssss..', '..sllllmmmmddss..', '..sssssssssssss..',
  ],
  k: [
    '......ssss.......', '......shls.......', '....ssshlsss.....',
    '....shhlllms.....', '....ssshlsss.....', '......shls.......',
    '......slls.......', '...sssslmssss....', '..shllmgmmlmds...',
    '..sllmmmmddds....', '...sllllmddss....', '....ssssssss.....',
    '.....shlmds......', '.....shmdds......', '.....shmdds......',
    '....shllmdds.....', '...shlllmmdds....', '..shllllmmdddss..',
    '..sssssssssssss..', '..sllllmmmmddss..', '..sssssssssssss..',
  ],
};
const CARVING_INK = 'sdmlhg';
const CARVING_COLORS = [
  ['#222a2a','#38534a','#557c68','#79a08d','#b6cdb1','#e0ba77'],
  ['#563e34','#966e4d','#c29560','#eac68c','#fff0bf','#568d87'],
];
const PORTRAITS = [
  ['...l....l...', '..lll..lll..', '..llm..mll..', '...mmmmmm...', '..mdmmmm dm..'.replace(' ',''), '..mmmhhmmm..', '...mhhhhm...', '....dddd....'],
  ['..d......d..', '..dd....dd..', '..dlllllld..', '...lmmmm l...'.replace(' ',''), '..lmdmmdml..', '..mmmmmmmm..', '...mhhhhm...', '....dddd....'],
  ['...d....d...', '..dd....dd..', '..dddddddd..', '.dmmddddmmd.', '.dmhd  dhmd.'.replaceAll(' ','m'), '..dmmllmmd..', '...dmmmmd...', '....dddd....'],
];
const PALETTES = [ ['#382925','#ac6954','#e69873','#f5d6a4'], ['#31283d','#876a97','#c58fa9','#f2cb9d'], ['#25354a','#627d97','#8db2aa','#ead77d'] ];
let activeChess;
const portraits = [];
const carvings = new Map();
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
const rectangle = (c, x, y, w, h, fill) => {
  c.fillStyle = fill;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

const polygon = (c, points, fill) => pixelPolygon(c, points.map(([x, y]) => ({x, y})), fill);
const pixelEdge = (c, [x, y], [a, b], color, width = 1) => pixelLine(c, {x, y}, {x:a, y:b}, color, width);

function carvingSprite(piece) {
  if (carvings.has(piece)) return carvings.get(piece);
  const rows = CARVINGS[piece.toLowerCase()];
  const sprite = create('canvas');
  Object.assign(sprite, {width:CARVING_WIDTH, height:rows.length});
  const c = sprite.getContext('2d');
  const colors = CARVING_COLORS[Number(piece === piece.toUpperCase())];
  for (const [y, row] of rows.entries()) {
    for (const [x, pixel] of [...row].entries()) {
      const shade = CARVING_INK.indexOf(pixel);
      if (shade >= 0) rectangle(c, x, y, 1, 1, colors[shade]);
    }
  }
  carvings.set(piece, sprite);
  return sprite;
}

function carving(c, piece, x, y, scale = 1) {
  const sprite = carvingSprite(piece);
  const left = Math.round(x) - (CARVING_WIDTH >> 1) * scale;
  const bottom = Math.round(y) + scale;
  if (scale === 1) {
    rectangle(c, x - 7, y, 15, 2, '#232a2580');
    rectangle(c, x - 5, y + 2, 12, 1, '#232a254d');
  }
  c.drawImage(sprite, left, bottom - sprite.height * scale, sprite.width * scale, sprite.height * scale);
}

function hitsCarving(piece, x, y, anchorX, anchorY) {
  const rows = CARVINGS[piece.toLowerCase()];
  const column = Math.floor(x - Math.round(anchorX) + (CARVING_WIDTH >> 1));
  const row = Math.floor(y - Math.round(anchorY) - 1 + rows.length);
  return CARVING_INK.includes(rows[row]?.[column]);
}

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
  const corners = square(0), rim = square(.48), inner = square(.32);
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
  if (!state.match || !state.rotation) return false;
  angleAt(state,performance.now());
  return !!state.rotation;
}

function drawBoard(state, now = performance.now()) {
  const {canvas, game, selected, focus, motion} = state;
  const c = canvas.getContext('2d');
  c.setTransform(ART_SCALE, 0, 0, ART_SCALE, 0, 0);
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, CHESS_CANVAS_WIDTH, CHESS_CANVAS_HEIGHT);
  const view = chessView(angleAt(state,now)), tile = view.point;
  state.drawnView = view;
  carvedBoardFrame(c, view);
  const recent = game.moves[game.cursor - 1];
  let selectedOutline;
  for (let square = 0; square < 64; square++) {
    const row = square >> 3, col = square & 7;
    const points = [tile(col, row), tile(col + 1, row), tile(col + 1, row + 1), tile(col, row + 1)];
    const hint = state.hints.get(square);
    const dark = (row + col) % 2;
    const threatened = state.threatened?.has(square);
    const fill = threatened ? '#ab4c51' : selected === square ? '#d2a453' : hint ? hint.threatened ? '#993f50' : '#426f95' :
      recent && (recent.from === square || recent.to === square) ? '#ad9b6c' : dark ? '#9685a3' : '#e1cd9d';
    polygon(c, points, fill);
    const [x, y] = mid(view,square);
    if (hint) {
      const ink = hint.threatened ? '#f4bbbc' : '#bfdff6';
      polygon(c, [[x, y - 4], [x + 6, y], [x, y + 4], [x - 6, y]], ink);
      if (game.position.board[square]) polygon(c, [[x, y - 2], [x + 3, y], [x, y + 2], [x - 3, y]], fill);
    } else if (selected !== square && !game.position.board[square]) {
      pixelEdge(c, tile(col+.28,row+.74), tile(col+.63,row+.74), dark ? '#a797b2' : '#eedbb2');
      if (square % 3 === 1) pixelEdge(c,tile(col+.46,row+.36),tile(col+.67,row+.36),dark?'#82718f':'#c6ad7f');
    }
    if (square === selected) {
      selectedOutline = points;
    } else if (threatened) {
      for (let i = 0; i < 4; i++) pixelEdge(c, points[i], points[(i + 1) % 4], '#f38680');
    } else if (square === focus && (state.controller || document.activeElement === canvas)) {
      for (let i = 0; i < 4; i++) pixelEdge(c, points[i], points[(i + 1) % 4], '#fff0b4');
    }
  }
  if (selectedOutline) {
    for (let i = 0; i < 4; i++) {
      pixelEdge(c, selectedOutline[i], selectedOutline[(i + 1) % 4], '#664128', 4);
      pixelEdge(c, selectedOutline[i], selectedOutline[(i + 1) % 4], '#fff39b', 2);
    }
  }
  c.font = 'bold 8px monospace';
  c.fillStyle = '#443429';
  const edgeRow = tile(4,8)[1] >= tile(4,0)[1] ? 8.26 : -.26;
  const edgeCol = tile(0,4)[0] <= tile(8,4)[0] ? -.26 : 8.26;
  for (let i = 0; i < 8; i++) {
    const [x, y] = tile(i + .5, edgeRow);
    c.fillText('abcdefgh'[i], x - 2, y + 3);
    const [rankX, rankY] = tile(edgeCol, i + .5);
    c.fillText(String(8 - i), rankX - 2, rankY + 3);
  }
  const cart = [];
  game.position.board.forEach((piece, square) => {
    if (!piece) return;
    let [x, y] = mid(view,square);
    if (motion?.to === square) {
      const t = Math.max(0, Math.min(1, (now - motion.started) / 225));
      const [fromX, fromY] = mid(view,motion.from);
      const ease = eased(t);
      x = fromX + (x - fromX) * ease;
      y = fromY + (y - fromY) * ease - Math.sin(t * Math.PI) * 5;
    }
    cart.push({x, y, piece, square});
  });
  cart.sort((a,b)=>Math.round(a.y*1000)-Math.round(b.y*1000)||a.x-b.x);
  for (const {x, y, piece} of cart) carving(c, piece, x, y);
  state.drawnPieces = cart;
}

function animateBoard(state) {
  if(state.frame!=null)return;
  state.frame=requestAnimationFrame(now=>{
    state.frame=null;
    if (!state.dialog.open) return;
    if (state.motion && now - state.motion.started >= 225) state.motion = null;
    drawBoard(state, now);
    if(state.motion||state.rotation)animateBoard(state);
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
  state.motion = { ...move, started: performance.now() };
  animateBoard(state);
}

function record(state) {
  if (state.match) return;
  state.hero.field ??= {};
  state.hero.field.wildboundChess = state.game.save();
  state.world.persist?.();
}

function activeChessPlayer(state) {
  return state.match ? localChessActivePlayer(state.world, state.match) : state.hero;
}

function refreshChessOwner(state) {
  const actor = state.offerPlayer || activeChessPlayer(state);
  if (!actor) return;
  state.controller = actor.device?.startsWith('pad:');
  state.dialog.dataset.ownerDevice = actor.device;
  state.dialog.classList.toggle('twilight-reality-dialog', expeditionReality(state.world,actor));
  state.dialog.updateControllerFamily?.(actor.controllerFamily);
}

function update(state) {
  const {game, canvas} = state;
  const rivalry = CHESS_RIVALS[game.level];
  const result = game.status;
  const active = activeChessPlayer(state), local = !!state.match;
  const threats = local ? active?.field?.wildboundChessShowThreats === true : state.showThreats;
  state.threatened = threats && (local || game.position.turn === 'w') && !result.outcome ? chessThreatenedSquares(game.position) : null;
  state.threatToggle.setAttribute('aria-pressed', String(threats));
  state.challenge.hidden = local || localChessOpponents(state.world,state.hero).length !== 1;
  const localName = side => expeditionPlayers(state.world).find(actor => actor.id === state.match.players[side])?.name || sideName(side);
  const status = local ? (result.outcome ? result.winner ? `${localName(result.winner)} wins by checkmate.` : `Draw by ${result.outcome}.` :
    `${localName(game.position.turn)} · ${sideName(game.position.turn)}${result.check ? ' is in check' : ' to move'}`) :
    result.outcome ? result.winner ? `${result.winner === 'w' ? 'You win' : `${rivalry.name} wins`} by checkmate.` : `Draw by ${result.outcome}.` :
    state.branched ? 'Reviewing earlier moves. Play a different move to continue.' : result.check ? `${game.position.turn === 'w' ? 'You are' : `${rivalry.name} is`} in check.` :
      game.position.turn === 'w' ? 'Your move' : `${rivalry.name} is thinking…`;
  if (state.status.textContent !== status) state.status.textContent = status;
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
  const captures = game.moves.slice(0, game.cursor).map(move => move.capture).filter(Boolean);
  for (const [index, tray] of state.trays.entries()) {
    const c = tray.getContext('2d');
    c.setTransform(ART_SCALE, 0, 0, ART_SCALE, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, tray.width / ART_SCALE, tray.height / ART_SCALE);
    captures.filter(piece => (piece === piece.toUpperCase()) === (index === 1)).forEach((piece, i) => carving(c, piece, 8 + i % 8 * 14, 10 + Math.floor(i / 8) * 11, .5));
  }
  state.moves.textContent = game.moves.slice(Math.max(0, game.cursor - 8), game.cursor).map(move => move.notation).join('  ') || 'No moves yet';
  drawBoard(state);
}

function finishMove(state, request) {
  const move = state.match ? playLocalChessMove(state.world,state.match,activeChessPlayer(state),request) : state.game.move(request);
  if (!move) return false;
  state.selected = null;
  state.hints.clear();
  state.promotionMoves = null;
  state.branched = false;
  state.focus = move.to;
  transitBoard(state, move);
  if (state.match && !state.game.status.outcome) {
    state.direction = null;
    rotateBoard(state, CHESS_VIEW_COUNT / 2);
    refreshChessOwner(state);
  }
  record(state);
  update(state);
  return true;
}

function queueRival(state) {
  if (state.match || !state.dialog.open || state.game.position.turn !== 'b' || state.game.status.outcome || state.branched) return;
  const id = ++state.request;
  const {position, level} = state.game;
  const timeout = setTimeout(() => {
    if (state.request !== id || !state.dialog.open) return;
    const claim = state.game.status.claim;
    if (claim) { state.game.claimDraw(); record(state); update(state); return; }
    if (state.worker) state.worker.postMessage({id, position, level});
    else rivalMove(state, id, chooseChessMove(position, level));
  }, 245);
  clearTimeout(state.rivalTimer);
  state.rivalTimer = timeout;
}

function rivalMove(state, id, move) {
  if (state.request !== id || !state.dialog.open || !move) return;
  finishMove(state, move);
}

function selectSquare(state, square) {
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
  const [dx,dy]=chessScreenStep(angleAt(state,performance.now()),across,down);
  const x = Math.max(0, Math.min(7, (state.focus & 7) + dx));
  const y = Math.max(0, Math.min(7, (state.focus >> 3) + dy));
  state.focus = x + y * 8;
  update(state);
}

function review(state, advance) {
  state.request++;
  state.selected = null;
  state.hints.clear();
  state.promotionMoves = null;
  state.motion = null;
  const method = advance ? 'redo' : 'undo';
  state.game[method]();
  if (state.game.position.turn === 'b' && !state.game.status.outcome) state.game[method]();
  state.branched = state.game.cursor < state.game.moves.length;
  record(state);
  update(state);
  if (!state.branched) queueRival(state);
}

function buttons(state) {
  return [state.canvas, ...state.dialog.querySelectorAll('button:not(:disabled)')].filter(node => !node.closest('[hidden],[inert]'));
}

function chooseRival(state, open) {
  state.picker.hidden = !open;
  state.board.inert = open;
  state.actions.inert = open;
  state.restart.setAttribute('aria-expanded', String(open));
  if (open) state.picker.querySelectorAll('button')[state.game.level]?.focus({preventScroll:true});
}

function setOffer(state, offer, recipient) {
  state.offer = offer;
  state.offerPlayer = recipient;
  state.invite.hidden = !offer;
  for (const node of [state.board,state.dock]) node.inert = !!offer;
  refreshChessOwner(state);
  if (offer) {
    state.inviteText.textContent = `${state.hero.name || 'Another explorer'} has challenged you to chess. Would you like to play?`;
    state.inviteNo.focus({preventScroll:true});
  } else state.canvas.focus({preventScroll:true});
}

function startLocalMatch(state, match) {
  state.solo = {game:state.game,angle:angleAt(state,performance.now()),detent:state.detent};
  clearTimeout(state.rivalTimer);
  state.request++;
  Object.assign(state,{match,game:match.game,angle:0,detent:0,rotation:null,motion:null,
    selected:null,focus:chessIndex('e2'),promotionMoves:null,branched:false,direction:null});
  state.hints.clear();
  showBoardAngle(state);
  refreshChessOwner(state);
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
  const {game,angle,detent}=state.solo;
  Object.assign(state,{game,angle,detent,match:null,solo:null,rotation:null,motion:null,selected:null,
    focus:chessIndex('e2'),promotionMoves:null,branched:game.cursor<game.moves.length,direction:null,
    showThreats:state.hero.field?.wildboundChessShowThreats===true});
  state.hints.clear();
  showBoardAngle(state);
  refreshChessOwner(state);
  update(state);
  queueRival(state);
}

function dismiss(state) {
  if (state.offer) respondToOffer(state,false);
  else if (state.promotionMoves) {
    state.promotionMoves = null;
    update(state);
    state.canvas.focus();
  } else if (!state.picker.hidden) {
    chooseRival(state, false);
    state.restart.focus();
  } else state.dialog.close();
}

function controller(state, pad, previous, mapping) {
  const edge = index => pad.buttons[index]?.pressed && !previous[index];
  if (edge(mapping.back)) {
    dismiss(state);
    return;
  }
  if(boardTurning(state))return;
  const turn = Number(!!edge(7)) - Number(!!edge(6));
  if(turn&&!state.offer&&state.picker.hidden)rotateBoard(state,turn);
  const now = performance.now();
  const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
  const direction = pad.buttons[14]?.pressed ? [-1,0] : pad.buttons[15]?.pressed ? [1,0] : pad.buttons[12]?.pressed ? [0,-1] : pad.buttons[13]?.pressed ? [0,1] :
    Math.abs(x) > .55 && Math.abs(x) > Math.abs(y) ? [Math.sign(x),0] : Math.abs(y) > .55 ? [0,Math.sign(y)] : null;
  const focus = document.activeElement;
  const focusStep = edge(4) ? -1 : edge(5) ? 1 : 0;
  const list = buttons(state);
  const index = Math.max(0, list.indexOf(focus));
  if (focusStep) list[(index + focusStep + list.length) % list.length]?.focus();
  if (!direction) state.direction = null;
  else if (state.direction !== direction.join() || now >= state.nextStep) {
    const code = direction.join();
    state.nextStep = now + (state.direction === code ? 110 : 290);
    state.direction = code;
    if (focus === state.canvas) stepFocus(state, ...direction);
    else list[(index + (direction[0] || direction[1]) + list.length) % list.length]?.focus();
  }
  if (edge(mapping.confirm)) {
    if (focus === state.canvas) selectSquare(state, state.focus);
    else focus?.click?.();
  }
}

export function chessTablePartner(world, dialog, device) {
  const state = activeChess;
  return !!state?.table && state.world === world && state.dialog === dialog && dialog.open &&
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
  const state = {dialog, game, world, hero, table, room:expeditionRoom(world,hero), focus: chessIndex('e2'), selected: null, hints: new Map(), request: 0,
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
  header.append(label, close);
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
  const moves = create('section', 'wb-chess-captures');
  for (const caption of ['You captured', 'Rival captured']) {
    const tray = create('canvas');
    Object.assign(tray, {width: 116 * ART_SCALE, height: 22 * ART_SCALE});
    const label = create('span', '', caption);
    moves.append(label,tray);
    state.captures.push(label);
    state.trays.push(tray);
  }
  side.append(rivalry, state.status, state.focusLabel, moves, state.moves);
  board.append(canvas);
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
  state.threatToggle = button('Show threats', () => {
    const player = activeChessPlayer(state);
    if (!player) return;
    player.field ??= {};
    player.field.wildboundChessShowThreats = player.field.wildboundChessShowThreats !== true;
    if (!state.match) state.showThreats = player.field.wildboundChessShowThreats;
    world.persist?.();
    update(state);
  });
  state.threatToggle.title = 'Mark your pieces that could be legally captured';
  state.challenge = button('Challenge player', () => {
    const recipient = localChessOpponents(world,hero)[0];
    const offer = recipient && requestLocalChess(world,hero,recipient);
    if (offer) setOffer(state,offer,recipient);
  });
  actions.append(state.undo, state.redo, restart, state.claim, state.resume, rotations, state.threatToggle,state.challenge);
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
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || state.promotionMoves || !state.picker.hidden) return;
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.min(bounds.width / CHESS_CANVAS_WIDTH, bounds.height / CHESS_CANVAS_HEIGHT);
    const x = (event.clientX - bounds.left - (bounds.width - CHESS_CANVAS_WIDTH * scale) / 2) / scale;
    const y = (event.clientY - bounds.top - (bounds.height - CHESS_CANVAS_HEIGHT * scale) / 2) / scale;
    const [col,row]=state.drawnView.cell(x,y).map(Math.floor);
    const target = col < 0 || col > 7 || row < 0 || row > 7 ? -1 : row * 8 + col;
    const [cx,cy]=target<0?[Infinity,Infinity]:mid(state.drawnView,target);
    const nearCenter=Math.hypot(x-cx,y-cy)<4.6;
    const hit = nearCenter||state.hints.has(target) ? null : state.drawnPieces.findLast(({piece,square,x:px,y:py}) => {
      if(sideOf(piece)!==state.game.position.turn&&!state.hints.has(square))return false;
      return hitsCarving(piece, x, y, px, py);
    });
    const displayedPiece=hit?.square??-1;
    if (target < 0 && displayedPiece < 0) return;
    canvas.focus({preventScroll:true});
    selectSquare(state, displayedPiece >= 0 ? displayedPiece : target);
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(state); });
  dialog.addEventListener('close', () => {
    if (state.match) finishLocalChess(world,state.match);
    if (state.offer) cancelLocalChess(world,hero);
    clearTimeout(state.rivalTimer);
    cancelAnimationFrame(state.frame);
    state.worker?.terminate();
    if (activeChess === state) activeChess = null;
    dialog.remove();
  }, {once:true});
  dialog.updateControllerFamily = (family = 'generic', mapping) => {
    const confirm = mapping?.confirm ?? controllerMenuButtons().confirm;
    const key = `${state.controller}:${family}:${confirm}`;
    if (state.controllerHelpKey === key) return;
    state.controllerHelpKey = key;
    dialog.dataset.controllerFamily = family;
    const labels = controllerButtonNames(family);
    help.textContent = state.controller ? `D-pad to move · ${labels[confirm]} select · ${labels[4]} / ${labels[5]} controls · ${labels[6]} / ${labels[7]} rotate` :
      'Click a piece, then a square · Arrows and Enter to play · Q / E rotate · Blue safe, red threatened';
  };
  refreshChessOwner(state);
  dialog.stepWildboundChessController = (pad, previous, mapping) => {
    if ((table||state.match||state.offer)&&dialog.dataset.ownerDevice!==`pad:${pad.index}`) return;
    state.routingController=true;
    try { controller(state,pad,previous,mapping); }
    finally { state.routingController=false; }
  };
  try {
    state.worker = new Worker(new URL('./wildbound-chess-worker.mjs', import.meta.url), {type:'module'});
    state.worker.onmessage = ({data}) => rivalMove(state, data.id, data.move);
    state.worker.onerror = () => { state.worker?.terminate(); state.worker = null; queueRival(state); };
  } catch { state.worker = null; }
  state.dock = create('div','wb-chess-dock');
  state.dock.append(header,side,actions,picker,state.promotion,help);
  dialog.append(board,state.dock,state.invite);
  document.body.append(dialog);
  Object.assign(state, {canvas, game});
  activeChess = state;
  hero.ui = null;
  hero.consumeInput = true;
  dialog.showModal();
  canvas.focus();
  update(state);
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
  if (state.offer && !localChessChallenge(world)) setOffer(state,null,null);
  if (state.match && localChessMatch(world)!==state.match) restoreSoloChess(state);
  if (state.match) {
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
