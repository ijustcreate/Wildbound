import {paidArcadeStart} from './felix-arcade-credit.mjs';
import {arcadeResultTheme,drawArcadeResultBadge} from './felix-arcade-result-art.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
// Only games with a tested same-run recovery adapter are eligible for a
// new paid credit; physical, competitive and score-only cabinets keep their
// own result/credit flow. This list is intentionally explicit.
export const ARCADE_RESULT_GAMES=Object.freeze(['sky-squadron','ember-vanguard','star-runner','ironwood-siege','bubble-burrow','burrow-blitz','midnight-hunt','ghost-maze','frog-crossing']);
export const ARCADE_CONTINUE_SECONDS=10;
const terminal=m=>m==='won'||m==='lost';
export function observeArcadeResult(owner,gameId,model,engine){
 if(!ARCADE_RESULT_GAMES.includes(gameId)||!terminal(model.mode)){owner.result=null;return null;}
 if(owner.result?.mode===model.mode)return owner.result;
 return owner.result={gameId,mode:model.mode,payable:model.mode==='lost'&&typeof engine.continueRun==='function',remaining:ARCADE_CONTINUE_SECONDS,ending:false,busy:false,model:{...model}};
}
export function arcadeResultPending(owner){return !!owner.result?.payable&&!owner.result.ending&&owner.result.remaining>0;}
export function expireArcadeResult(owner,dt,finish){
 const r=owner.result;if(!r?.payable||r.busy||r.ending)return false;
 r.remaining=Math.max(0,r.remaining-Math.min(.10,Math.max(0,Number(dt)||0)));
 if(r.remaining>0){refreshArcadeResult(owner);return false;}
 r.ending=true;finish();return true;
}
export function payArcadeContinuation(owner,world,player,onDenied=()=>{},onPaid=()=>{},creditAnchor=null){
 const r=owner.result,engine=owner.engine;if(!arcadeResultPending(owner)||r.busy||engine?.getState()?.mode!=='lost'||typeof engine.continueRun!=='function')return false;
 r.busy=true;
 try{return paidArcadeStart(world,player,()=>{
  // Do not allocate a new run ID or save slot; all persistent stats remain
  // with the same started run. Engine continuation must be synchronous.
  return engine.continueRun()!==false&&engine.getState().mode==='playing';
 },{onDenied,onPaid,creditAnchor});}finally{r.busy=false;}
}
export function arcadeResultStats(m,id){
 const out=[],put=(label,value)=>{if(value!==undefined&&value!==null&&value!=='')out.push([label,String(value)]);},
 num=(label,n)=>{if(Number.isFinite(n)&&n>=0)put(label,Math.floor(n).toLocaleString('en-US'));},
 frac=(label,a,b)=>{if(Number.isFinite(a)&&a>=0)put(label,a+(Number.isFinite(b)&&b>0?'/'+b:''));},
 time=(label,n)=>{if(Number.isFinite(n)&&n>=0){const t=Math.floor(n);put(label,Math.floor(t/60)+':'+String(t%60).padStart(2,'0'));}},
 score=()=>{num('Score',m.score);num('Best',Math.max(m.score||0,m.highScore||0));},
 stage=(title='Stage',a=m.stage??m.level??m.wave,b=m.totalStages)=>frac(title,a,b);
 switch(id){
 case 'frog-crossing':score();stage('Stage',m.stage,m.totalStages);frac('Homes',m.homes,m.totalHomes);num('Bugs',m.bonusBugs);num('Friends',m.bonusCompanions);break;
 case 'sky-squadron':score();stage();num('Air',m.kills);num('Ground',m.groundKills);time('Time',m.time);break;
 case 'star-runner':score();stage('Stage',m.stage,m.totalStages||60);num('Defeated',m.kills);if(Number.isFinite(m.accuracy))put('Accuracy',m.accuracy+'%');time('Time',m.time);break;
 case 'midnight-hunt':time('Survived',m.time);time('Best time',Math.max(m.time||0,m.bestTime||0));num('Score',m.score);num('Defeated',m.kills);stage('Wave',m.wave,m.totalWaves);frac('Sigils',m.moonSigils,m.totalSigils);break;
 case 'ghost-maze':score();stage();if(Number.isFinite(m.totalPellets)&&Number.isFinite(m.pelletsRemaining))frac('Dots',m.totalPellets-m.pelletsRemaining,m.totalPellets);break;
 case 'ironwood-siege':score();stage();num('Defeated',m.kills);time('Time',m.time);put('Hero',m.heroClass);break;
 case 'ember-vanguard':score();stage();num('Defeated',m.kills);num('Cleared',m.cleared);time('Time',m.time);break;
 case 'burrow-blitz':score();stage('Wave',m.wave,m.totalWaves);num('Defeated',m.kills);num('Ore',m.oreCount);num('Treasures',m.treasures);break;
 case 'bubble-burrow':score();stage();frac('Relics',m.relics,m.totalRelics);num('Best combo',m.bestCombo);time('Time',m.time);break;
 case 'crystal-stack':score();num('Lines',m.lines);num('Level',m.level);num('Quads',m.quads);num('Best combo',m.bestCombo);break;
 case 'underhold':score();stage('Depth',m.depth,m.totalDepths||5);stage('Raid',m.wave,m.totalWaves);num('Defeated',m.kills);time('Time',m.time);break;
 case 'legendary-frontier':score();stage('Stage',m.stage,m.totalStages||10);num('Ore',m.resource);num('Keep HP',m.hp);time('Time',m.time);break;
 case 'wilds-duel':
  if(m.players===2){put(m.fighterNames?.[0]||'Player 1',m.wins?.[0]);put(m.fighterNames?.[1]||'Player 2',m.wins?.[1]);num('Round',m.round);time('Time',m.time);}
  else{score();put('Rounds won',m.wins?.[0]);put('CPU rounds',m.wins?.[1]);num('Round',m.round);time('Time',m.time);}break;
 case 'arcade-chess':
  if(m.chessMode==='ai'){num('Wins',m.wins);num('Losses',m.losses);num('Draws',m.draws);num('Streak',m.streak);num('Best streak',m.bestStreak);num('Moves',m.moves);}
  else{num('Moves',m.moves);num('Captures',m.captures);time('Time',m.time);}break;
 case 'wildbound-rally':score();frac('Place',m.finishPosition||m.position,m.totalRacers);if(m.finishTime>0)time('Finish',m.finishTime);if(m.bestLap>0)time('Best lap',m.bestLap);num('Collisions',m.collisions);break;
 case 'wildwest-pinball':case 'jungle-temple-pinball':score();break;
 case 'prize-claw':num('Attempts',m.attempts);num('Claimed',m.personalClaims);num('Remaining',m.remaining);num('In tray',m.reserved);break;
 default:
  score();const value=m.stage??m.level??m.wave;if(Number.isFinite(value)&&value>0)stage(m.wave!==undefined&&m.stage===undefined&&m.level===undefined?'Wave':'Stage',value,m.totalStages);
  num('Defeated',m.kills);time('Time',m.time);if(Number.isFinite(m.groundKills))num('Ground',m.groundKills);else if(Number.isFinite(m.lives))num('Lives',m.lives);if(Number.isFinite(m.relics))num('Relics',m.relics);
 }
 return out.slice(0,6);
}
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const safePixel=s=>String(s).replace(/[^\x20-\x7e]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
function pixel(node,text,color){
 text=String(text);node.replaceChildren(el('span','cab-results-sr',text));
 const label=safePixel(text),canvas=document.createElement('canvas');canvas.width=Math.max(1,pixelChatTextWidth(label)+1);canvas.height=7;
 drawPixelChatText(canvas.getContext('2d'),label,0,0,color);
 const img=el('img','cab-results-pixel');img.alt='';img.setAttribute('aria-hidden','true');img.src=canvas.toDataURL('image/png');node.append(img);return node;
}
const renderValue=(tag,cls,text,color)=>pixel(el(tag,cls),text,color);
function resultPresentation(id,m,paid){
 const mode=m.mode,won=mode==='won';
 let heading=paid?(won?'VICTORY':'GAME OVER'):m.resultTitle||(won?'VICTORY':'GAME OVER'),detail=m.resultDetail||m.stageName||'';
 if(id==='frog-crossing')detail=[m.stageName,m.resultDetail].filter(Boolean).join(' / ');
 if(id==='midnight-hunt')detail=m.region||'THE HOLLOW';
 if(id==='underhold'){heading=won?(m.depth<5?'DEPTH CLEARED':'UNDERHOLD SAVED'):'HEART SHATTERED';detail=m.depthName||'';}
 if(id==='crystal-stack'){heading=won?'PRISM MASTER':'STACK FULL';detail=m.stratum||'';}
 if(id==='wildbound-rally')detail=m.resultDetail||m.track||'';
 if(id==='wilds-duel')detail=[m.fighterNames?.join(' VS '),m.arenaName].filter(Boolean).join(' / ');
 if(id==='arcade-chess')detail=[String(m.resultDetail||'').replace(/!$/,'')===String(heading||'').replace(/!$/,'')?'':m.resultDetail,m.wizardUnlocked&&m.chessMode==='ai'?'WIZARD CHESS UNLOCKED':''].filter(Boolean).join(' / ');
 if(id==='prize-claw'){heading=won?'MACHINE EMPTY':'NO ACTIVE ADVENTURE';detail=won?'NEW ADVENTURE RESTOCKS':'RETURN TO WILDBOUND';}
 if(!detail&&paid&&m.resultTitle&&m.resultTitle!==heading)detail=m.resultTitle;
 const action=paid?'CONTINUE':id==='prize-claw'?'CHECK MACHINE':id==='underhold'&&won&&m.mapAvailable?'MAP':id==='underhold'&&won&&m.depth<5?'NEXT DEPTH':m.resultAction||'PLAY AGAIN';
 return {heading,detail,action};
}
function paintBadge(theme,mode){
 const canvas=document.createElement('canvas');canvas.width=56;canvas.height=34;drawArcadeResultBadge(canvas.getContext('2d'),theme,mode);
 const img=el('img','cab-results-emblem');img.src=canvas.toDataURL('image/png');img.alt='';img.setAttribute('aria-hidden','true');return img;
}
function resultButton(cls,label,cb){
 const b=renderValue('button',cls,label,cls.includes('cab-result-primary')?'#232f35':'#f1d7b8');
 b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',cb);return b;
}
export function setArcadeResultNotice(owner,text){
 if(owner.resultNotice?.isConnected)pixel(owner.resultNotice,text,'#ffda91');
}
// The button list is scoped to this cabinet/party board, never document focus.
// The selected action is rendered even for gamepads that do not trigger :focus-visible.
export function arcadeResultActions(owner){return owner.resultActions?.filter(b=>b.isConnected&&!b.disabled)||[];}
export function selectArcadeResultAction(owner,direction=0,{last=false,focus=false,index=null}={}){
 const list=arcadeResultActions(owner);if(!list.length)return false;
 const current=Math.max(0,list.indexOf(owner.resultSelected));
 const selected=list[last?list.length-1:index==null?(current+direction+list.length)%list.length:Math.max(0,Math.min(list.length-1,index))];
 owner.resultSelected=selected;
 for(const b of list){b.classList.toggle('cab-result-selected',b===selected);b.setAttribute('aria-current',String(b===selected));}
 if(focus)selected.focus({preventScroll:true});return true;
}
export function activateArcadeResultAction(owner){const list=arcadeResultActions(owner);if(!list.length)return false;const b=list.includes(owner.resultSelected)?owner.resultSelected:list[0];b.click();return true;}

function drawResultCard(owner,menu,{gameId,model,mode,payable=false,paid=false,ack,insert,end,secondary,device,legacyClass}={}){
 const theme=arcadeResultTheme(gameId,model),title=resultPresentation(gameId,model,paid);
 const neutral=!paid&&(gameId==='wildbound-rally'||gameId==='prize-claw'||gameId==='arcade-chess'&&!model.winner||gameId==='wilds-duel'&&model.players===2);const defeat=mode==='lost'&&!neutral;
 owner.resultClock=null;owner.resultNotice=null;owner.resultMeter=null;
 menu.classList.add('cab-results-visible');menu.style.pointerEvents='auto';menu.hidden=false;
 const card=el('section','cab-results-card');card.dataset.result=mode;card.dataset.tone=defeat?'defeat':neutral?'neutral':'success';card.dataset.theme=theme.key;card.setAttribute('aria-label',theme.title+' '+title.heading);
 for(const key of ['base','mid','light','gold'])card.style.setProperty('--result-'+key,theme[key]);
 const header=el('header','cab-results-banner');header.append(paintBadge(theme,neutral?'neutral':mode));
 const copy=el('div','cab-results-copy');copy.append(renderValue('p','cab-results-game',theme.title,theme.light),renderValue('h2','cab-results-heading',title.heading,defeat?'#ffbb9e':theme.gold));
 if(title.detail)copy.append(renderValue('p','cab-results-detail',title.detail,theme.light));
 header.append(copy);card.append(header);
 const rows=gameId==='wildbound-rally'?model.resultRows:null;
 if(Array.isArray(rows)&&rows.length){
  const ranking=el('ol','cab-results-ranking');
  for(const [i,row] of rows.entries()){
   const item=el('li','cab-results-rank');if(row.player)item.classList.add('cab-results-rank-you');
   const place=String(i+1),value=model.cupMode?row.points+' PT / '+row.average:Number.isFinite(row.time)?Math.floor(row.time/60)+':'+(row.time%60).toFixed(1).padStart(4,'0'):'DNF';
   item.append(renderValue('span','cab-results-place',place,theme.gold),renderValue('span','cab-results-driver',row.name,theme.light),renderValue('span','cab-results-finish',value,'#f5e5bd'));ranking.append(item);
  }
  card.append(ranking);
 }else{
  const stats=el('dl','cab-results-stats');
  for(const [k,v] of arcadeResultStats(model,gameId)){const item=el('div','cab-results-stat');item.append(renderValue('dt','',k,theme.light),renderValue('dd','',v,'#f6dfad'));stats.append(item);}
  if(stats.children.length)card.append(stats);
 }
 const action=el('div','cab-results-actions');
 if(payable){
  const strip=el('div','cab-results-continue-strip'),clock=renderValue('div','cab-results-clock',String(Math.ceil(owner.result.remaining)),'#ffd88b');
  clock.setAttribute('role','timer');clock.setAttribute('aria-label','Seconds remaining to continue');owner.resultClock=clock;
  const content=el('div','cab-results-credit-content');const credit=renderValue('div','cab-results-credit','INSERT 1 GOLD','#ffda91');credit.setAttribute('aria-live','polite');owner.resultNotice=credit;
  const meter=el('div','cab-results-meter');meter.setAttribute('aria-hidden','true');for(let i=0;i<ARCADE_CONTINUE_SECONDS;i++)meter.append(el('i'));owner.resultMeter=meter;
  content.append(credit,meter);strip.append(clock,content);card.append(strip);
  action.append(resultButton('cab-result-primary','CONTINUE 1 GOLD',insert),resultButton('cab-result-end','END RUN',end));
  card.append(action,renderValue('p','cab-results-hint',device?.startsWith('pad:')?'D-PAD: CHOOSE / OK: SELECT':'ARROWS: CHOOSE / ENTER: SELECT',theme.light));
 }else{
  action.append(resultButton('cab-result-primary'+(legacyClass?' '+legacyClass:''),paid?(mode==='won'?'CONTINUE':'RETURN TO TITLE'):title.action,ack));
  if(secondary)action.append(resultButton('cab-result-secondary','GARAGE',secondary));
  card.append(action);
 }
 menu.append(card);owner.resultActions=[...action.querySelectorAll('button')];owner.resultSelected=null;
 for(const [i,b] of owner.resultActions.entries())b.addEventListener('focus',()=>selectArcadeResultAction(owner,0,{index:i}));
 selectArcadeResultAction(owner,0,{focus:!menu.classList.contains('cab-party-menu')});return true;
}
export function mountArcadeResult(owner,menu,{ack,insert,end,device,gameId=owner.result?.gameId}={}){
 const r=owner.result;if(!r)return false;
 return drawResultCard(owner,menu,{gameId,model:r.model,mode:r.mode,payable:r.payable,paid:true,ack,insert,end,device});
}
// Non-continuation cabinets keep their original confirm/restart function and
// charge behavior. This only replaces the presented terminal card and hitbox.
export function mountArcadeTerminal(owner,menu,{gameId,model,ack,secondary,device,legacyClass}){
 if(!terminal(model.mode))return false;
 return drawResultCard(owner,menu,{gameId,model,mode:model.mode,ack,secondary,device,legacyClass});
}
export function refreshArcadeResult(owner){
 if(owner.resultClock?.isConnected&&owner.result){const next=String(Math.ceil(owner.result.remaining));if(owner.resultClock.textContent!==next)pixel(owner.resultClock,next,'#ffd88b');}
 if(owner.resultMeter?.isConnected&&owner.result){const count=Math.ceil(owner.result.remaining);if(owner.resultMeter.dataset.count!==String(count)){owner.resultMeter.dataset.count=String(count);for(const [i,s]of [...owner.resultMeter.children].entries())s.classList.toggle('cab-meter-empty',i>=count);}}
}
