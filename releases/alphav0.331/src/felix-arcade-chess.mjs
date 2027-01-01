import {WildboundChess,legalChessMoves,chooseChessMove,chessSquare,CHESS_RIVALS} from './wildbound-chess.mjs';
import {arcadeProfileKey} from './felix-arcade-persistence.mjs';
import {drawSoldier} from './wildbound-chess-armies.mjs';
import {carving} from './wildbound-chess-carvings.mjs';
import {getArcadeEffectsMixer} from './felix-arcade-audio.mjs';

export const ARCADE_CHESS_ID='arcade-chess';
const X=104,Y=22,TILE=22,SIZE=176,DEFAULT_LEVEL=0;
const LEVEL_LABELS=['Beginner','Medium','Expert'];
const validLevel=n=>Number.isInteger(n)&&n>=0&&n<CHESS_RIVALS.length;
// Legacy saves without a level came from the original fixed Medium cabinet.
const savedLevel=game=>game?.level===undefined?1:game.level;
const blank=()=>({wins:0,losses:0,draws:0,streak:0,best:0,wizard:false,resolved:[]});
const count=n=>Math.max(0,Math.min(999999,Math.floor(Number(n)||0)));
const statsKey=hero=>{const key=arcadeProfileKey(hero);return key?'wildbound-arcade-chess-v1:'+encodeURIComponent(key):null;};
function difficultyKey(hero){const key=statsKey(hero);return key?key+':difficulty':null;}
function readDifficulty(hero,storage){try{const key=difficultyKey(hero),raw=key&&storage?.getItem(key),n=raw==null?DEFAULT_LEVEL:Number(raw);return validLevel(n)?n:DEFAULT_LEVEL;}catch{return DEFAULT_LEVEL;}}
function writeDifficulty(hero,level,storage){try{const key=difficultyKey(hero);if(key)storage?.setItem(key,String(level));}catch{}}
export function readArcadeChessStats(hero,storage=globalThis.localStorage){
 try{const x=JSON.parse(storage?.getItem(statsKey(hero))||'null');if(!x)return blank();return {wins:count(x.wins),losses:count(x.losses),draws:count(x.draws),streak:count(x.streak),best:count(x.best),wizard:x.wizard===true,resolved:Array.isArray(x.resolved)?x.resolved.filter(id=>typeof id==='string').slice(-256):[]};}catch{return blank();}
}
let seq=0;
const runId=()=>globalThis.crypto?.randomUUID?.()||'chess-'+Date.now().toString(36)+'-'+(++seq).toString(36);
function recordResult(hero,id,kind,visual,storage,fallback){
 const key=statsKey(hero);let s=key&&storage?readArcadeChessStats(hero,storage):fallback;if(s.resolved.includes(id))return s;
 s={...s,resolved:[...s.resolved,id].slice(-256)};
 if(kind==='win'){s.wins++;s.streak++;s.best=Math.max(s.best,s.streak);if(visual==='classic')s.wizard=true;}
 else{s.streak=0;if(kind==='draw')s.draws++;else s.losses++;}
 try{if(key)storage?.setItem(key,JSON.stringify(s));}catch{}return s;
}
export function createArcadeChessEffects(){
 return id=>{const name={select:'set',move:'slide',capture:'take',check:'check',win:'greet',loss:'clash',draw:'set',wizardMove:'march',wizardCapture:'spellHit'}[id];if(!name)return false;
  const a=getArcadeEffectsMixer();if(!a?.enabled||a.pageActive===false||!a.settings?.sfx||!a.settings?.master)return false;
  try{Promise.resolve(a.play({key:'chess-'+name,synthesis:'chess-'+name,group:'chess',bus:'sfx',spatial:false,gain:.19,polyphony:3,cooldown:95,priority:38,maxDuration:.4})).catch(()=>{});return true;}catch{return false;}
 };
}
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const text=(c,s,x,y,color='#f3dfac',size=8,align='left')=>{c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle=color;c.fillText(String(s),x,y);};
const line=(c,x,y,w,h,color)=>{rect(c,x,y,w,1,color);rect(c,x,y+h-1,w,1,color);rect(c,x,y,1,h,color);rect(c,x+w-1,y,1,h,color);};
const army=(piece,flip)=>({color:piece===piece.toUpperCase()?'Azure':'Crimson',undead:piece===piece.toLowerCase(),regular:false});
function visualPiece(c,piece,x,y,visual,age=0,flip=false,motion=null){
 if(!piece)return;
 if(visual==='classic'){carving(c,piece,x,y,1);return;}
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(1.01,1.01);
 drawSoldier(c,{piece,x:0,y:0,idle:Math.floor(age*2)%4,direction:(piece===piece.toUpperCase())!==flip?0:4,boardScale:.94,...(motion||{})},army(piece,flip));c.restore();
}
export function arcadeChessSquareAt(x,y,flip=false){
 if(x<X||x>=X+SIZE||y<Y||y>=Y+SIZE)return -1;const s=Math.floor((y-Y)/TILE)*8+Math.floor((x-X)/TILE);return flip?63-s:s;
}
const squareCenter=(s,flip)=>{const i=flip?63-s:s;return [X+(i%8+.5)*TILE,Y+(Math.floor(i/8)+.5)*TILE];};
const clone=o=>JSON.parse(JSON.stringify(o));
export function createArcadeChessGame({canvas=null,hero=null,storage=globalThis.localStorage,onStateChange=()=>{},onSound=createArcadeChessEffects()}={}){
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=384;canvas.height=216;}
 let stats=readArcadeChessStats(hero,storage),difficulty=readDifficulty(hero,storage),g=new WildboundChess({level:difficulty}),mode='title',visual='classic',versus='ai',cursor=52,selected=-1,promote=[],promotionIndex=0,aiDelay=0,age=0,elapsed=0,run=null,disposed=false,last=null,moveAnim=null,terminal=null,axis='',repeat=0,turnLock=false;
 const sound=id=>{try{onSound(id);}catch{}};
 let cacheGame=null,cacheCursor=-1,cacheDraw=null,cacheStatus=null,hintGame=null,hintCursor=-1,hintSelected=-1,hintMoves=[];
 const status=()=>{if(cacheGame!==g||cacheCursor!==g.cursor||cacheDraw!==g.draw){cacheGame=g;cacheCursor=g.cursor;cacheDraw=g.draw;cacheStatus=g.status;}return cacheStatus;};
 const players=()=>versus==='ai'?1:2,flipped=()=>players()===2&&g.position.turn==='b';
 const state=()=>({mode,title:'CHESS',visualTheme:visual,chessMode:versus,chessLevel:mode==='title'?difficulty:g.level,chessDifficulty:LEVEL_LABELS[mode==='title'?difficulty:g.level],chessRival:CHESS_RIVALS[mode==='title'?difficulty:g.level].name,players:players(),wizardUnlocked:stats.wizard,score:versus==='ai'?stats.streak:0,highScore:stats.best,wins:stats.wins,losses:stats.losses,draws:stats.draws,streak:stats.streak,bestStreak:stats.best,time:elapsed,moves:g.cursor,captures:g.moves.slice(0,g.cursor).filter(m=>m.capture).length,turn:g.position.turn,check:!!status().check,resultTitle:terminal?.title||'',resultAction:terminal?.kind==='win'?'NEW MATCH':'TRY AGAIN',winner:terminal?.winner??null,resultDetail:terminal?.detail||''});
 const notify=()=>{try{onStateChange(state());}catch{}};
 function begin(){if(disposed)return false;g=new WildboundChess({level:difficulty});mode='playing';selected=-1;cursor=52;promote=[];promotionIndex=0;elapsed=0;run=runId();aiDelay=0;last=moveAnim=terminal=null;axis='';repeat=0;turnLock=false;if(!stats.wizard)visual='classic';sound('select');notify();return true;}
 function setPlayerCount(n){if(mode!=='title'&&!['won','lost'].includes(mode))return false;versus=n===2?'joined':'ai';notify();return true;}
 function cycleMode(){if(mode!=='title'||versus==='joined')return false;versus=versus==='hotseat'?'ai':'hotseat';notify();return true;}
 function cycleDifficulty(){if(mode!=='title'||versus!=='ai')return false;difficulty=(difficulty+1)%CHESS_RIVALS.length;g=new WildboundChess({level:difficulty});writeDifficulty(hero,difficulty,storage);notify();return true;}
 function cycleSet(){if(mode!=='title'||!stats.wizard)return false;visual=visual==='classic'?'wizard':'classic';notify();return true;}
 function setPaused(on){if(disposed)return false;if(on&&mode==='playing'){mode='paused';axis='';turnLock=true;}else if(!on&&mode==='paused'){mode='playing';turnLock=true;}notify();return true;}
 function finish(status){if(terminal||!status.outcome)return;
  const winner=status.winner||null,kind=winner==='w'?'win':winner==='b'?'loss':'draw';terminal={kind,winner,title:players()===2?(winner?(winner==='w'?'WHITE':'BLACK')+' WINS':'DRAW'):(kind==='win'?'CHECKMATE!':kind==='loss'?'DEFEAT':'DRAW'),detail:String(status.outcome).toUpperCase()};
  if(versus==='ai')stats=recordResult(hero,run,kind,visual,storage,stats);
  // Draw and black victory use the regular result menu, but only true AI wins add streak.
  mode=kind==='win'||players()===2&&winner?'won':'lost';sound(kind==='win'?'win':kind==='loss'?'loss':'draw');notify();
 }
 function move(request){const from=g.position.board[request.from],capt=g.position.board[request.to]||null,m=g.move(request);if(!m)return false;
  last=m;moveAnim={from:m.from,to:m.to,piece:from,capture:m.capture||capt,age:0,duration:visual==='wizard'?.36:.19};
  sound(m.capture?(visual==='wizard'?'wizardCapture':'capture'):(visual==='wizard'?'wizardMove':'move'));if(status().check)sound('check');
  selected=-1;promote=[];promotionIndex=0;cursor=players()===2?g.position.board.indexOf(g.position.turn==='w'?'K':'k'):m.to;axis='';turnLock=players()===2;
  aiDelay=.42;if(status().outcome)finish(status());notify();return true;
 }
 function choose(s){if(mode!=='playing'||s<0||s>63||moveAnim&&moveAnim.age<moveAnim.duration||versus==='ai'&&g.position.turn!=='w')return false;cursor=s;
  const piece=g.position.board[s],own=piece&&(piece===piece.toUpperCase())===(g.position.turn==='w');
  if(selected>=0){const choices=legalChessMoves(g.position,selected).filter(m=>m.to===s);if(choices.length>1&&choices.every(m=>m.promote)){promote=choices;promotionIndex=0;sound('select');notify();return true;}if(choices.length)return move(choices[0]);}
  if(own){selected=selected===s?-1:s;sound('select');notify();return true;}return false;
 }
 function update(dt,input={}){if(disposed)return false;dt=Math.min(.10,Math.max(0,Number(dt)||0));age+=dt;if(mode!=='playing')return true;elapsed+=dt;
  if(moveAnim){moveAnim.age+=dt;if(moveAnim.age>=moveAnim.duration)moveAnim=null;}
  if(versus==='ai'&&g.position.turn==='b'){aiDelay-=dt;if(aiDelay<=0&&!moveAnim){if(status().claim){g.claimDraw();finish(status());}else{const m=chooseChessMove(g.position,g.level);if(m)move(m);else finish(status());}}return true;}
  // Controller two owns black; hotseat deliberately reuses the same surface and controls.
  const inp=versus==='joined'&&g.position.turn==='b'?(input.p2||{}):input;
  const pointer=(versus!=='joined'||g.position.turn==='w')&&input.pointerTap;
  if(turnLock){if(!inp.action&&!inp.secondary&&Math.hypot(inp.x||0,inp.y||0)<.3)turnLock=false;else if(!pointer)return true;}
  if(moveAnim)return true;
  if(promote.length){if(pointer){const i=Math.floor((input.pointerY-56)/29);if(input.pointerX>=290&&i>=0&&i<promote.length){move(promote[i]);return true;}}if(inp.secondary){promotionIndex=(promotionIndex+1)%promote.length;return true;}if(inp.action){move(promote[promotionIndex]);return true;}return true;}
  if(pointer){choose(arcadeChessSquareAt(input.pointerX,input.pointerY,flipped()));return true;}
  const x=Number(inp.x)||0,y=Number(inp.y)||0,dir=Math.abs(x)>Math.abs(y)?Math.abs(x)>.4?Math.sign(x)+'x':'':Math.abs(y)>.4?Math.sign(y)+'y':'';
  repeat-=dt;if(dir&&(dir!==axis||repeat<=0)){const i=flipped()?63-cursor:cursor,dx=dir.endsWith('x')?Math.sign(x):0,dy=dir.endsWith('y')?Math.sign(y):0,xx=Math.max(0,Math.min(7,i%8+dx)),yy=Math.max(0,Math.min(7,Math.floor(i/8)+dy));cursor=flipped()?63-(yy*8+xx):yy*8+xx;repeat=dir===axis?.12:.30;sound('select');}axis=dir;
  if(inp.secondary){if(selected>=0)selected=-1;else if(status().claim){g.claimDraw();finish(status());}notify();return true;}
  if(inp.action)choose(cursor);return true;
 }
 function drawTitle(){rect(ctx,0,0,384,216,'#182829');for(let j=0;j<11;j++)for(let k=0;k<20;k++)if((j+k)%2===0)rect(ctx,k*20-8,j*20,20,20,'#21393a');
  line(ctx,12,12,360,192,'#d5af70');line(ctx,16,16,352,184,'#566c58');
  text(ctx,'FELIX’S ARCADE',192,22,'#aec8ad',9,'center');text(ctx,'CHESS',192,38,'#f7dfa3',31,'center');
  text(ctx,versus==='ai'?CHESS_RIVALS[difficulty].name.toUpperCase()+' · '+LEVEL_LABELS[difficulty].toUpperCase():'LOCAL 2P',192,76,'#b9d2af',9,'center');
  ctx.save();ctx.translate(76,142);ctx.scale(3,3);carving(ctx,'K',0,0,1);ctx.restore();ctx.save();ctx.translate(307,142);ctx.scale(3,3);carving(ctx,'q',0,0,1);ctx.restore();
  if(stats.wizard){text(ctx,'WIZARD’S CHESS UNLOCKED',192,93,'#d4a8ff',10,'center');ctx.save();ctx.translate(116,122);ctx.scale(1.65,1.65);visualPiece(ctx,'K',0,0,'wizard',age);ctx.restore();ctx.save();ctx.translate(268,122);ctx.scale(1.65,1.65);visualPiece(ctx,'k',0,0,'wizard',age);ctx.restore();}
  else text(ctx,'Win a standard AI match to unlock Wizard’s Chess',192,94,'#c9c7ac',6,'center');
  for(let i=0;i<5;i++){const x=36+i*76,y=57+Math.sin(age*1.7+i)*9;rect(ctx,x,y,1,4,'#f4c677');rect(ctx,x-1,y+1,3,1,'#f4c677');}
  text(ctx,'BEST STREAK '+stats.best,192,177,'#e8cf9b',9,'center');
 }
 function drawBoard(){const flip=flipped(),p=g.position;rect(ctx,0,0,384,216,'#1d3031');rect(ctx,X-6,Y-6,SIZE+12,SIZE+12,'#774b35');line(ctx,X-5,Y-5,SIZE+10,SIZE+10,'#d1ae75');
  if(hintGame!==g||hintCursor!==g.cursor||hintSelected!==selected){hintGame=g;hintCursor=g.cursor;hintSelected=selected;hintMoves=selected>=0?legalChessMoves(p,selected):[];}const hints=new Set(hintMoves.map(m=>m.to)),king=p.board.indexOf(p.turn==='w'?'K':'k');
  for(let i=0;i<64;i++){const s=flip?63-i:i,x=X+(i%8)*TILE,y=Y+Math.floor(i/8)*TILE;rect(ctx,x,y,TILE,TILE,(Math.floor(i/8)+i%8)%2?'#899380':'#dfcda2');
   if(last&&[last.from,last.to].includes(s))rect(ctx,x+1,y+1,TILE-2,TILE-2,'#c1a465');
   if(status().check&&s===king)rect(ctx,x+1,y+1,TILE-2,TILE-2,'#ad6350');
   if(hints.has(s)){if(p.board[s])line(ctx,x+2,y+2,TILE-4,TILE-4,'#b24d3f');else rect(ctx,x+9,y+9,4,4,'#426e5c');}
   if(selected===s)line(ctx,x+1,y+1,TILE-2,TILE-2,'#ffe495');if(cursor===s)line(ctx,x+2,y+2,TILE-4,TILE-4,'#275d66');
   if(p.board[s]&&!(moveAnim&&moveAnim.to===s))visualPiece(ctx,p.board[s],x+11,y+19,visual,age,flip);
  }
  if(moveAnim){const f=moveAnim,a=Math.min(1,f.age/f.duration),e=a*a*(3-2*a),[x0,y0]=squareCenter(f.from,flip),[x1,y1]=squareCenter(f.to,flip);if(f.capture&&visual==='wizard')visualPiece(ctx,f.capture,x1,y1+8,visual,age,flip,{fall:a});visualPiece(ctx,f.piece,x0+(x1-x0)*e,y0+(y1-y0)*e+8,visual,age,flip,visual==='wizard'?{clip:'walk',phase:a}:null);}
  for(let i=0;i<8;i++){text(ctx,'abcdefgh'[flip?7-i:i],X+i*TILE+11,201,'#e2cb9d',7,'center');text(ctx,flip?i+1:8-i,X-10,Y+i*TILE+6,'#e2cb9d',7,'center');}
  text(ctx,visual==='wizard'?'WIZARD':'CHESS',48,14,'#f1d89a',13,'center');if(visual==='wizard')text(ctx,'CHESS',48,29,'#f1d89a',10,'center');
  text(ctx,players()===1?CHESS_RIVALS[g.level].name.toUpperCase()+' / AI':'LOCAL 2P',48,48,'#9fbcaa',8,'center');text(ctx,p.turn==='w'?'WHITE TURN':'BLACK TURN',48,64,'#efe2b7',8,'center');
  text(ctx,status().check?'CHECK!':mode==='playing'&&versus==='ai'&&p.turn==='b'?'THINKING...':'',48,78,'#f4b384',8,'center');
  text(ctx,'WIN STREAK',48,108,'#aebcab',8,'center');text(ctx,stats.streak,48,119,'#f3dc9a',15,'center');text(ctx,'BEST '+stats.best,48,140,'#e2c995',9,'center');
  text(ctx,'MOVES '+Math.ceil(g.cursor/2),332,16,'#dfd0ad',8,'center');text(ctx,'CAPTURES '+g.moves.slice(0,g.cursor).filter(m=>m.capture).length,332,28,'#dfd0ad',8,'center');
  text(ctx,g.cursor?g.moves[g.cursor-1].notation:'START',332,44,'#b8d4bf',11,'center');
  if(promote.length){text(ctx,'PROMOTE',332,43,'#ffdd90',8,'center');for(let i=0;i<promote.length;i++){const p=promote[i];rect(ctx,291,56+i*29,82,26,i===promotionIndex?'#826943':'#334b47');text(ctx,{q:'QUEEN',r:'ROOK',b:'BISHOP',n:'KNIGHT'}[p.promote],332,64+i*29,'#ffe8bb',8,'center');}}
  else{ text(ctx,selected<0?'A PICK':'A MOVE',332,80,'#e7d1a0',8,'center');text(ctx,'X CANCEL',332,93,'#bdc9b5',8,'center');text(ctx,'B EXIT',332,106,'#bdc9b5',8,'center');text(ctx,chessSquare(cursor),332,153,'#f0dcb1',13,'center');if(status().claim)text(ctx,'X CLAIM DRAW',332,175,'#e1c79a',7,'center');}
 }
 function draw(){if(!ctx||disposed)return false;ctx.imageSmoothingEnabled=false;if(mode==='title'){drawTitle();return true;}drawBoard();if(mode!=='playing'){rect(ctx,58,46,268,124,'#142d30ee');line(ctx,58,46,268,124,'#caa970');text(ctx,mode==='paused'?'PAUSED':terminal?.title||'MATCH OVER',192,56,'#ffe0a1',19,'center');
  if(mode!=='paused'){text(ctx,terminal?.detail||'',192,83,'#d4cbab',9,'center');text(ctx,'W '+stats.wins+'   L '+stats.losses+'   D '+stats.draws,192,99,'#dfc99d',10,'center');text(ctx,'STREAK '+stats.streak+'   BEST '+stats.best,192,113,'#dfc99d',9,'center');text(ctx,'MOVES '+g.cursor+'   CAPTURES '+g.moves.filter(m=>m.capture).length,192,125,'#bbcdb8',8,'center');if(stats.wizard)text(ctx,'WIZARD’S CHESS AVAILABLE',192,138,'#c8a9ef',8,'center');}}
  return true;
 }
 function exportSave(){if(versus!=='ai'||!['playing','paused'].includes(mode))return null;return {kind:ARCADE_CHESS_ID,v:1,mode:'paused',visual,run,elapsed,cursor,game:g.save()};}
 function validateSave(s){if(!s||s.kind!==ARCADE_CHESS_ID||s.v!==1||!['playing','paused'].includes(s.mode)||!['classic','wizard'].includes(s.visual)||s.visual==='wizard'&&!stats.wizard||typeof s.run!=='string'||s.run.length<1||s.run.length>100||stats.resolved.includes(s.run)||!Number.isFinite(s.elapsed)||s.elapsed<0||!Number.isInteger(s.cursor)||s.cursor<0||s.cursor>63||!Array.isArray(s.game?.moves)||!validLevel(savedLevel(s.game))||s.game.moves.length>1200||s.game.cursor!==s.game.moves.length)return false;
  try{const m=new WildboundChess({...s.game,level:savedLevel(s.game),passAndPlay:false});return m.moves.length===s.game.moves.length&&!m.status.outcome;}catch{return false;}}
 function importSave(s){if(!validateSave(s))return false;g=new WildboundChess({...s.game,level:savedLevel(s.game),passAndPlay:false});visual=s.visual;versus='ai';run=s.run;elapsed=s.elapsed;cursor=s.cursor;mode='paused';selected=-1;promote=[];moveAnim=null;terminal=null;aiDelay=.42;turnLock=true;notify();return true;}
 return Object.freeze({start:begin,restart:begin,setPlayerCount,cycleMode,cycleDifficulty,cycleSet,setPaused,update,draw,getState:state,validateSave,exportSave,importSave,dispose(){disposed=true;ctx=null;},inspect:()=>clone({state:state(),position:g.position,moves:g.moves,cursor,selected,promote,stats,flip:flipped()})});
}
