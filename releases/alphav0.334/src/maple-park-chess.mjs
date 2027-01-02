import {onCourt,parkChess} from './maple-court.mjs';
import {residents} from './maple-court-people.mjs';
import {CHESS_RIVALS,WildboundChess} from './wildbound-chess.mjs';
import {openWildboundChess} from './wildbound-chess-ui.mjs';
import {MAPLE_CHESS_NPC,MAPLE_CHESS_NAME} from './maple-park-chess-config.mjs';
export {MAPLE_CHESS_NPC,MAPLE_CHESS_NAME,MAPLE_CHESS_START,MAPLE_CHESS_END} from './maple-park-chess-config.mjs';
const clampLevel=v=>Math.max(0,Math.min(CHESS_RIVALS.length-1,Number.isInteger(v)?v:0));
const levelName=v=>['Beginner','Intermediate','Expert'][clampLevel(v)];
export function mapleChessGuest(g){
 if(!onCourt(g.trainTest)||g.trainTest.finalGame.western)return null;
 return residents(g).find(a=>a.id===MAPLE_CHESS_NPC&&a.courtSeat===parkChess.chairs[0].id&&!a.indoors)||null;
}
export function mapleChessSeat(g,p){
 const s=parkChess.chairs[1];
 return mapleChessGuest(g)&&!g.players.some(q=>q!==p&&q.courtSeat===s.id)?s:null;
}
const near=(p)=>Math.hypot(p.x-parkChess.x,p.y-parkChess.y)<86;
export function validMapleChessTalk(g,p){return !!(p.ui?.mapleChess&&p.ui.ownerDevice===p.device&&g.players.includes(p)&&g.players.filter(q=>q.device===p.device).length===1&&p.hp>0&&!p.room&&near(p)&&mapleChessGuest(g));}
export function openMapleChessTalk(g,p){
 if(!mapleChessGuest(g)||!near(p)||p.ui||p.hp<=0||p.room)return false;
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,mapleChess:true,index:0};p.consumeInput=true;p.charge=0;p.interactUsed=true;p.menuRepeat=0;g.onSound?.('ui',p);return true;
}
function savedRival(p){return p.field?.mapleParkChess||null;}
export function mapleChessLedger(p){return savedRival(p)||{serial:0,level:0,wins:0,losses:0,draws:0,history:[]};}
function ensureRival(p){p.field??={};return p.field.mapleParkChess??={serial:0,level:0,wins:0,losses:0,draws:0,history:[]};}
export function prepareMapleChessMatch(p,resume=false){
 const r=mapleChessLedger(p);
 if(resume&&r.active)return {id:r.active.id,save:structuredClone(r.active.save)};
 return {id:(r.serial||0)+1,save:new WildboundChess({level:clampLevel(r.level)}).save()};
}
export function commitMapleChessMatch(g,p,match){
 const r=ensureRival(p);if(match.id!==r.active?.id&&match.id!==(r.serial||0)+1)return false;
 r.serial=Math.max(r.serial||0,match.id);r.active={id:match.id,save:structuredClone(match.save)};g.persist?.();return true;
}
export function recordMapleChess(g,p,id,game){
 const r=savedRival(p);
 if(!r?.active||r.active.id!==id||game.passAndPlay)return false;
 r.active.save=game.save();const result=game.status;
 if(!result.outcome){g.persist?.();return true;}
 const kind=result.winner==='w'?'win':result.winner==='b'?'loss':'draw';
 const row={id,kind,outcome:result.outcome,level:game.level,plies:game.cursor,day:Math.floor((g.sky?.elapsed||0)/480)};
 r[kind==='win'?'wins':kind==='loss'?'losses':'draws']=(r[kind==='win'?'wins':kind==='loss'?'losses':'draws']||0)+1;
 r.history=[...(r.history||[]),row].slice(-80);r.feedbackPending=id;delete r.active;g.persist?.();return true;
}
export function mapleChessFeedback(g,p,feedback){
 const r=savedRival(p),row=r?.history?.find(v=>v.id===r.feedbackPending);
 if(!row||!['easy','right','hard'].includes(feedback))return false;
 row.feedback=feedback;r.level=clampLevel(row.level+(feedback==='easy'?1:feedback==='hard'?-1:0));delete r.feedbackPending;g.persist?.();return true;
}
function resultAdvice(r){
 const row=r.history?.at(-1);if(!row)return 'Would you like to play a game of chess against me?';
 return row.kind==='win'?'You found the winning combination. Keep looking for forcing checks and threats.':
  row.kind==='loss'?'After a loss, look at the final position and ask which king escape squares were covered. Check for threats before every move.':
  'A draw is a real result. When ahead, keep active pieces and look for a safe way to improve the position.';
}
export function mapleChessDialogueView(g,p){
 const r=mapleChessLedger(p),npc=mapleChessGuest(g),last=r.history?.at(-1),feedback=last&&r.feedbackPending===last.id;
 const choices=feedback?[{label:'Too easy',action:'maple-chess:easy'},{label:'Just right',action:'maple-chess:right'},{label:'Too hard',action:'maple-chess:hard'}]:
  [...(r.active?[{label:'Resume our unfinished game',action:'maple-chess:resume'}]:[]),{label:r.active?'Abandon unfinished game & start fresh':'Play chess · '+levelName(r.level),action:'maple-chess:new',disabled:!mapleChessSeat(g,p)}];
 choices.push({label:'Maybe later',action:'close'});
 return {npc,title:MAPLE_CHESS_NAME+' · Park chess',text:p.ui?.notice||(feedback?resultAdvice(r)+' How did that match feel?':resultAdvice(r)+' '+(last?' Another game?':'')+' Record: '+(r.wins||0)+' W / '+(r.losses||0)+' L / '+(r.draws||0)+' D. Difficulty: '+levelName(r.level)+'.'),choices};
}
export function mapleChessDialogueAction(g,p,action){
 if(action==='close'||!validMapleChessTalk(g,p)){p.ui=null;p.consumeInput=true;return true;}
 if(['maple-chess:easy','maple-chess:right','maple-chess:hard'].includes(action)){mapleChessFeedback(g,p,action.slice(12));p.ui.index=0;p.ui.notice='All right. Next game: '+levelName(mapleChessLedger(p).level)+'.';return true;}
 if(!['maple-chess:new','maple-chess:resume'].includes(action))return true;
 const s=mapleChessSeat(g,p);if(!s||mapleChessLedger(p).feedbackPending)return true;
 const resume=action==='maple-chess:resume';if(resume&&!mapleChessLedger(p).active)return true;
 const match=prepareMapleChessMatch(p,resume),previous={x:p.x,y:p.y,courtSeat:p.courtSeat,faceX:p.faceX,faceY:p.faceY,ui:p.ui};
 Object.assign(p,{courtSeat:s.id,x:s.x,y:s.y,faceX:-s.side,faceY:0,moving:false,walking:false,dashTime:0});
 if(openWildboundChess(g,p,'maple-park',{mapleMatch:match})){commitMapleChessMatch(g,p,match);}
 else{Object.assign(p,previous);p.ui.notice='The chess table is not free right now.';}
 return true;
}
