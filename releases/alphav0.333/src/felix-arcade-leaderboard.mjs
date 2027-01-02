import {arcadePlayerPane,prepareArcadeWindow,registerArcadeView,blockingArcadeDialog} from './felix-arcade-session-view.mjs';
import {readArcadeLeaderboard,readArcadeRankings,readMidnightSurvivalRankings,formatArcadeSurvival} from './felix-arcade-persistence.mjs';
import {FELIX_ARCADE_ROOM,nearArcadeLeaderboard,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE} from './felix-arcade-layout.mjs';
import {drawArcadeCabinet,drawArcadeFurniture} from './felix-arcade-room-art.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {FELIX_ARCADE_DIALOG,cabinetOwnerPane,cabinetPadVector} from './felix-arcade-cabinet-input.mjs';
import {stationaryChess} from './chess-suspension.mjs';

// Native owner-scoped modal, deliberately routed via the cabinet's existing
// controller/touch isolation, held-button latch, and retained solo backdrop.
// There is never a second gamepad poll or asynchronous gameplay loop here.
let active;
const isOpen=state=>!!state?.dialog?.open&&!state.closed;
const element=(tag,name='',text='')=>{
 const el=document.createElement(tag);if(name)el.className=name;if(text)el.textContent=text;return el;
};
function button(name,label,fn){
 const el=element('button',name,label);el.type='button';el.addEventListener('click',fn);return el;
}
const scoreText=score=>score==null?'—':new Intl.NumberFormat().format(Math.floor(score));
function machineThumb(id){
 const cv=element('canvas','slate-machine');cv.width=64;cv.height=74;cv.setAttribute('aria-hidden','true');
 const c=cv.getContext('2d');if(!c)return cv;c.imageSmoothingEnabled=false;
 const model=FELIX_ARCADE_CABINETS.find(v=>v.id===id)||FELIX_ARCADE_FURNITURE.find(v=>v.id===id);
 if(model?.kind==='cabinet')drawArcadeCabinet(c,{...model,x:32,y:64,dir:0},0);
 else if(model)drawArcadeFurniture(c,{...model,x:32,y:49});
 return cv;
}
function recordBadge(){
 const cv=element('canvas','slate-machine');cv.width=36;cv.height=36;cv.setAttribute('aria-hidden','true');const c=cv.getContext('2d');if(!c)return cv;
 const px=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 px(4,6,28,18,'#26282d');px(6,7,24,12,'#ad7541');px(7,8,22,9,'#deb879');px(9,10,18,10,'#62442e');
 px(9,5,18,6,'#f5d5a1');px(11,11,14,10,'#bc8347');px(14,21,8,3,'#a96e39');px(16,24,4,6,'#c49959');
 px(10,30,16,3,'#674e3d');px(11,29,14,2,'#d7b374');px(14,9,2,7,'#f8dc9f');px(22,13,2,5,'#76b8b2');return cv;
}
export function isFelixArcadeLeaderboardOpen(playerId){
 return isOpen(active)&&(playerId==null||active.hero.id===playerId);
}
export function felixLeaderboardOwnsPad(index){
 return isOpen(active)&&active.ownerDevice==='pad:'+index;
}
export function felixLeaderboardPartnerCanMove(world,dialog,device){
 return isOpen(active)&&active.world===world&&dialog===active.dialog&&device!==active.ownerDevice&&
 expeditionPlayers(world).some(p=>p.device===device&&!p.spectator&&p.hp>0);
}
export function felixLeaderboardWorldCanSleep(world,dialog){
 return isOpen(active)&&active.world===world&&dialog===active.dialog&&
 expeditionRoom(world,active.hero)===active.room&&expeditionReality(world,active.hero)===active.reality&&
 stationaryChess(world,active.hero,'felix-arcade-leaderboard');
}
function place(state,renderer){
 const viewport=globalThis.visualViewport,visible={left:viewport?.offsetLeft||0,top:viewport?.offsetTop||0,
 width:viewport?.width||globalThis.innerWidth||640,height:viewport?.height||globalThis.innerHeight||480};
 const pane=arcadePlayerPane(state.world,state.hero.id,visible)||cabinetOwnerPane(renderer,state.hero.id,visible),margin=pane.w<480||pane.h<520?7:14;
 const width=Math.max(180,Math.min(840,Math.floor(pane.w-margin*2)));
 const height=Math.max(180,Math.floor(pane.h-margin*2));
 const cx=Math.round(pane.x+pane.w/2),cy=Math.round(pane.y+pane.h/2);
 const key=[width,height,cx,cy,pane.split].join('|');
 if(key===state.placement)return;state.placement=key;
 state.dialog.style.setProperty('--cab-width',width+'px');
 state.dialog.style.setProperty('--cab-height',height+'px');
 state.dialog.style.left=cx+'px';state.dialog.style.top=cy+'px';
 state.dialog.dataset.slateCompact=String(width<670);
 state.dialog.dataset.slateTiny=String(width<350);
 state.dialog.dataset.slateShort=String(height<430);
 state.dialog.dataset.coop=String(expeditionPlayers(state.world).filter(p=>!p.spectator&&p.hp>0).length>1);
}
function focus(el){
 el?.focus({preventScroll:true});
 el?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function showOverview(state,returnFocus){
 state.mode='overview';
 state.detailGame=null;
 state.heading.textContent='Local Records';
 state.emblem.replaceChildren(recordBadge());
 state.subheading.textContent='High scores - This device only';
 state.body.classList.remove('slate-detail');
 const grid=element('div','slate-grid');
 const rows=readArcadeLeaderboard();
 state.subheading.textContent=rows.filter(record=>record.score!=null||record.survival).length+' of '+rows.length+' machines have a local record';
 for(const [index,record] of rows.entries()){
  const hunt=record.gameId==='midnight-hunt',top=hunt?record.survival:record;
  const item=button('slate-game','',()=>showRankings(state,record.gameId,hunt?'time':'score'));
  item.dataset.gameId=record.gameId;
  item.setAttribute('aria-label',record.title+': '+(top?.score==null?'No records.':top.playerName+', '+(hunt?formatArcadeSurvival(top.score):scoreText(top.score)))+' View local rankings');
  const pict=element('span','slate-pict');pict.append(machineThumb(record.gameId));
  item.append(pict,element('span','slate-num',String(index+1).padStart(2,'0')),element('strong','slate-title',record.title));
  const line=element('span','slate-record');
  line.append(element('span','slate-name',top?.score==null?'No records':top.house?top.initials:top.playerName),element('strong','slate-score',hunt?(top?formatArcadeSurvival(top.score):'-'):scoreText(top?.score)));
  item.append(line);
  grid.append(item);
 }
 state.body.replaceChildren(grid);
 state.back.hidden=true;
 state.close.textContent='Close';
 state.hint.textContent='Choose a machine | A / Enter: records | B / Esc: close';
 state.dialog.dataset.phase='overview';
 // A newly earned score is immediately visible on reopening. When returning
 // from a detail panel, restore focus to the exact card instead of the first.
 focus([...grid.children].find(el=>el.dataset.gameId===returnFocus)||grid.firstElementChild);
}
function showRankings(state,gameId,metric='score'){
 const game=readArcadeLeaderboard().find(r=>r.gameId===gameId);if(!game)return;
 state.mode='rankings';state.detailGame=gameId;
 state.heading.textContent=game.title;state.emblem.replaceChildren(machineThumb(gameId));state.subheading.textContent='Local standings - This device only';
 state.body.classList.add('slate-detail');
 const isTime=gameId==='midnight-hunt'&&metric==='time';
 const ranks=isTime?readMidnightSurvivalRankings():readArcadeRankings(gameId);
 state.subheading.textContent=(isTime?'Longest survival':'Highest score')+' | '+(ranks.length?ranks.length+' '+(ranks.length===1?'record':'records'):'No local records yet');
 if(!ranks.length){
  const empty=element('div','slate-empty');
  empty.append(element('strong','','The slate is clear.'),element('span','','Play this machine to put your name on the board.'));
  state.body.replaceChildren(empty);
 }else{
  const list=element('ol','slate-ranks');
  for(const [index,record] of ranks.entries()){
   const entry=element('li','slate-rank');
   const rank=element('span','slate-rank-index',String(index+1).padStart(2,'0'));
   const name=element('span','slate-rank-name',record.playerName);
   const details=[];if(record.house)details.push('House record · Resident Felix');if(record.initials)details.push(record.initials);
   if(record.achievedAt>0){const date=new Date(record.achievedAt);if(Number.isFinite(date.getTime()))details.push(date.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}));}
   if(record.legacy)details.push('Older shared-device record');else if(!record.completed&&!record.house)details.push('Personal best');
   if(details.length)name.append(element('small','slate-entry-meta',details.join(' | ')));
   entry.append(rank,name,element('strong','slate-rank-score',(isTime?formatArcadeSurvival(record.score):scoreText(record.score))));
   list.append(entry);
  }
  const labels=element('div','slate-rank-labels');labels.append(element('span','','Rank'),element('span','','Player'),element('span','',isTime?'Survival':'Score'));
  state.body.replaceChildren(labels,list);
  state.body.scrollTop=0;
 }
 if(gameId==='midnight-hunt'){const toggle=button('slate-back',isTime?'View highest score':'View longest survival',()=>showRankings(state,gameId,isTime?'score':'time'));toggle.classList.add('slate-metric');state.body.prepend(toggle);}
 state.back.hidden=false;state.close.textContent='Close';
 state.hint.textContent=gameId==='midnight-hunt'?'Left/right: choose metric | A: switch | Up/down: scroll | B: all games':'Swipe / stick / D-pad: scroll | B / Esc: all games';
 state.dialog.dataset.phase='rankings';
 focus(state.body.querySelector('.slate-metric')||state.back);
}
function goBack(state){
 if(state.mode==='rankings')showOverview(state,state.detailGame);
 else closeFelixArcadeLeaderboard('back');
}
function navigate(state,vector){
 if(state.mode==='rankings'){
  if(Math.abs(vector.y)>=Math.abs(vector.x))state.body.scrollBy({top:Math.sign(vector.y)*85,behavior:'auto'});
  else {const toggle=state.body.querySelector('.slate-metric');if(!toggle)focus(vector.x<0?state.back:state.close);else{const controls=[state.back,toggle,state.close],i=controls.indexOf(document.activeElement);focus(controls[Math.max(0,Math.min(2,i+Math.sign(vector.x)))]||toggle);}}
  return;
 }
 const controls=[...state.body.querySelectorAll('button')],current=document.activeElement;
 if(!controls.length)return;
 if(current===state.close){
  if(vector.y<0||vector.x<0)focus(controls.at(-1));
  return;
 }
 if(!controls.includes(current)){focus(controls[0]);return;}
 const r=current.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;
 const horiz=Math.abs(vector.x)>Math.abs(vector.y),signed=Math.sign(horiz?vector.x:vector.y);
 let best=null,metric=Infinity;
 for(const node of controls){
  if(node===current)continue;
  const d=node.getBoundingClientRect(),dx=d.x+d.width/2-cx,dy=d.y+d.height/2-cy;
  const forward=(horiz?dx:dy)*signed,across=Math.abs(horiz?dy:dx);
  if(forward<1)continue;
  const score=forward+across*3;
  if(score<metric){best=node;metric=score;}
 }
 if(best)focus(best);
 else if(vector.y>0||!best&&vector.x>0&&current===controls.at(-1))focus(state.close);
}
export function closeFelixArcadeLeaderboard(reason='leave'){
 const state=active;if(!state)return false;
 state.finish(reason);
 if(state.dialog.open)state.dialog.close();
 state.dialog.remove();return true;
}
export function openFelixArcadeLeaderboard({game,playerId,controllerIndex,onClose}={}){
 if(typeof document==='undefined'||!game||game.phase!=='play'||isOpen(active)||blockingArcadeDialog())return false;
 const hero=expeditionPlayers(game)?.find(p=>p.id===playerId);
 if(!hero||hero.hp<=0||hero.spectator||hero.device?.startsWith('net:')||!nearArcadeLeaderboard(hero)||expeditionRoom(game,hero)!==FELIX_ARCADE_ROOM)return false;
 const ownerDevice=hero.device||'keyboard';
 if(controllerIndex!=null&&ownerDevice!=='pad:'+controllerIndex)return false;
 const dialog=element('dialog','wb-felix-arcade-cabinet wb-felix-leaderboard');prepareArcadeWindow(dialog,game,FELIX_ARCADE_DIALOG,playerId);
 dialog.dataset.game='leaderboard';dialog.dataset.ownerDevice=ownerDevice;dialog.dataset.action='false';dialog.dataset.secondary='false';
 dialog.setAttribute('aria-labelledby','felix-arcade-slate-title');
 const frame=element('div','slate-frame'),slate=element('div','slate-surface');
 const heading=element('h2','slate-heading','High Scores');heading.id='felix-arcade-slate-title';
 const subheading=element('p','slate-desc'),head=element('header','slate-header');
 const close=button('slate-close','Close',()=>closeFelixArcadeLeaderboard('button-close'));
 close.setAttribute('aria-label','Close local arcade leaderboard');
 const back=button('slate-back','‹ All games',()=>goBack(state));back.hidden=true;
 const closeGroup=element('div','slate-nav');closeGroup.append(back,close);
 const titleGroup=element('div','slate-title-group');titleGroup.append(element('small','slate-kicker','FELIX’S ARCADE'),heading,subheading);
 const emblem=element('div','slate-emblem');emblem.setAttribute('aria-hidden','true');emblem.append(recordBadge());
 head.append(emblem,titleGroup,closeGroup);
 const body=element('div','slate-body');body.setAttribute('aria-label','Local arcade records');
 const footer=element('footer','slate-footer');const hint=element('span','slate-hint');
 footer.append(element('span','slate-chalk-sticks'),hint,element('span','slate-eraser'));
 slate.append(head,body,footer);frame.append(slate);dialog.append(frame);
 const previousFocus=document.activeElement;
 const state={world:game,hero,ownerDevice,room:expeditionRoom(game,hero),reality:expeditionReality(game,hero),dialog,heading,subheading,emblem,body,back,close,hint,previousFocus,onClose,closed:false,mode:'overview',detailGame:null,padDir:'',padRepeat:0,padNeedsRelease:ownerDevice.startsWith('pad:'),abort:new AbortController()};
 active=state;state.unregister=registerArcadeView({world:game,dialog,ownsPlayer:id=>id===hero.id,ownsDevice:device=>device===ownerDevice});const signal=state.abort.signal;
 state.finish=(reason)=>{
  if(state.closed)return;state.closed=true;if(active===state)active=undefined;state.unregister?.();
  state.abort.abort();hero.consumeInput=true;hero.interactUsed=true;hero.moving=false;hero.walking=false;hero.charge=0;hero.previousInput={};
  try{onClose?.(reason);}finally{
   if(previousFocus?.isConnected&&previousFocus!==document.body&&!blockingArcadeDialog())previousFocus.focus?.({preventScroll:true});
  }
 };
 dialog.addEventListener('cancel',e=>{e.preventDefault();goBack(state);},{signal});
 dialog.addEventListener('close',()=>{state.finish('native-close');dialog.remove();},{once:true});
 dialog.addEventListener('keydown',e=>{
  if(e.code==='Escape'||e.code==='Backspace'){
   e.preventDefault();e.stopPropagation();if(!e.repeat)goBack(state);return;
  }
  if(state.ownerDevice!=='keyboard')return;
  const v={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},KeyW:{x:0,y:-1},KeyS:{x:0,y:1},KeyA:{x:-1,y:0},KeyD:{x:1,y:0}}[e.code];
  if(v){e.preventDefault();e.stopPropagation();navigate(state,v);}
  // Let native focused buttons handle Enter / Space. Stop propagation so a
  // held arcade selection never leaks to the expedition keyboard.
  if(['Enter','Space'].includes(e.code))e.stopPropagation();
 },{signal});
 dialog.requestClose=()=>goBack(state);
 dialog.acceptsFelixArcadePad=index=>ownerDevice==='pad:'+index;
 dialog.stepFelixArcadeController=(pad,previous=[],mapping={confirm:0,back:1})=>{
  if(!isOpen(state)||state.ownerDevice!=='pad:'+pad.index)return false;
  const edge=index=>!!pad.buttons[index]?.pressed&&!previous[index],vector=cabinetPadVector(pad);
  if(state.padNeedsRelease){
   if(!pad.buttons.some(b=>b.pressed)&&Math.hypot(vector.x,vector.y)<.24)state.padNeedsRelease=false;
   else return true;
  }
  if(edge(mapping.back??1)){goBack(state);return true;}
  if(edge(mapping.confirm??0)){document.activeElement?.click?.();return true;}
  let dir='';
  if(Math.hypot(vector.x,vector.y)>.4)dir=Math.abs(vector.x)>Math.abs(vector.y)?'x'+Math.sign(vector.x):'y'+Math.sign(vector.y);
  const now=performance.now();
  if(dir&&(dir!==state.padDir||now>=state.padRepeat)){
   navigate(state,vector);state.padRepeat=now+(dir===state.padDir?130:340);
  }
  state.padDir=dir;
  return true;
 };
 try{
  document.body.append(dialog);hero.moving=false;hero.walking=false;hero.charge=0;hero.consumeInput=true;hero.interactUsed=true;
  if(dialog.dataset.arcadeManaged)dialog.show();else dialog.showModal();place(state,null);showOverview(state);return true;
 }catch(error){
  state.finish('open-failed');if(dialog.open)dialog.close();dialog.remove();
  return false;
 }
}
export function tickFelixArcadeLeaderboard(game,renderer,_dt=0){
 const state=active;if(!state)return false;
 const hero=state.hero;
 if(!isOpen(state)||state.world!==game||game.phase!=='play'||!expeditionPlayers(game).includes(hero)||hero.hp<=0||hero.spectator||hero.lobbyDisconnected||
 hero.device!==state.ownerDevice||expeditionRoom(game,hero)!==state.room||expeditionReality(game,hero)!==state.reality){
  closeFelixArcadeLeaderboard('world-changed');return false;
 }
 place(state,renderer);return true;
}
