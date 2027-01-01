import {handheldPadText} from './handheld-profile.mjs';
import {observeArcadeResult,arcadeResultPending,expireArcadeResult,payArcadeContinuation,mountArcadeResult,mountArcadeTerminal,setArcadeResultNotice,refreshArcadeResult,arcadeResultActions,selectArcadeResultAction,activateArcadeResultAction} from './felix-arcade-results.mjs';
import {isActiveArcadeRound} from './felix-arcade-question.mjs';
import {skyThemeTitle} from './felix-arcade-sky-theme.mjs';
import {createArcadeFoley,ARCADE_FOLEY_GAMES} from './felix-arcade-audio.mjs';
import {createEmberEffects} from './felix-arcade-ember-audio.mjs';
import {makeHuntUpgradeHitTarget,setHuntUpgradeSelection} from './felix-arcade-survivor-upgrade-ui.mjs';
import {displayArcadeSlot,beginArcadeRecordRun,restoreArcadeRecordRun,arcadeRecordRun,recordArcadeCompletedRun,recordMidnightSurvival,arcadeContinuationSlots,freshArcadeSaveSlot,rememberArcadeInitials,arcadeResumable,arcadeDisplayedSaveCode} from './felix-arcade-persistence.mjs';
import {showArcadeProfileEditor} from './felix-arcade-profile.mjs';
import {playMidnightEffect,playFrogEffect,playDuelEffect,playStarEffect,createGhostEffects,playBurrowEffect,createSkyEffects} from './felix-arcade-audio.mjs';
// Native local arcade invitations and independently clocked score-attack boards.
// Never shares an uninvited player's controller or identity with a game.
import {WILDS_DUEL_ATTACKS} from './felix-arcade-wilds-duel.mjs';
import {duelControlButtons} from './felix-arcade-wilds-duel-controls.mjs';
import {paidArcadeStart,arcadeGold} from './felix-arcade-credit.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {FELIX_ARCADE_MOVE_KEYS,cabinetKeyVector,cabinetPadVector,cabinetJoystickVector,cabinetStrongestVector,cabinetMenuDirection,mapCabinetPlayInput,paintCabinetStick,cabinetPlayVector,cabinetActionLabel,cabinetSecondaryLabel} from './felix-arcade-cabinet-input.mjs';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const btn=(cls,text,fn)=>{const e=el('button',cls,text);e.type='button';e.addEventListener('click',fn);return e;};
const neutral=()=>({x:0,y:0});
const activeMode=m=>['title','playing','upgrade','paused','won','lost'].includes(m);
export function arcadeInvitationCandidates(world,owner,limit=4){
 const seen=new Set([owner.device||'keyboard']);
 return expeditionPlayers(world).filter(p=>{
  const device=p.device||'keyboard';
  if(p===owner||p.id===owner.id||p.hp<=0||p.spectator||p.lobbyDisconnected||p.ui||device.startsWith('net:')||seen.has(device))return false;
  if(expeditionRoom(world,p)!==expeditionRoom(world,owner)||expeditionReality(world,p)!==expeditionReality(world,owner))return false;
  seen.add(device);return true;
 }).slice(0,Math.max(0,limit-1));
}
function restore(p){p.consumeInput=true;p.interactUsed=true;p.moving=false;p.walking=false;p.charge=0;p.previousInput={};}
function consume(p){p.consumeInput=true;p.interactUsed=true;p.moving=false;p.walking=false;p.charge=0;}
export function createArcadeParty({world,hero,dialog,stage,invites,config,gameId,ownerEngine,ownerConfirm,onVersusLeave,askLeave,askHelp,changed,readScore,writeScore,readSave,writeSave,seed,softInvites=false,isOccupied=()=>false}){
 const pending=new Map(),joined=new Map(),until=Date.now()+15000;
 const candidates=config.single?[]:arcadeInvitationCandidates(world,hero,config.versus?2:4);
 let closed=false,saveClock=0;
 const front=(r,m=r.engine?.getState())=>m?.mode==='title'&&!m.heroChoosing;
 const supports=r=>gameId!=='crystal-stack'&&typeof r.engine?.importSave==='function'&&typeof r.engine?.exportSave==='function';
 const slots=r=>gameId!=='burrow-blitz'&&supports(r)?arcadeContinuationSlots(gameId,r.player,r.engine.validateSave):[];
 const fresh=r=>{r.profileSlot=supports(r)?freshArcadeSaveSlot(gameId,r.player,{preferLegacy:!config.localProfiles}):'legacy';r.noCheckpoint=r.profileSlot==null;r.pendingResume=null;};

 function checkpoint(r,finalize=false){if(!r.engine||r.versus)return;const m=r.engine.getState();if(m.mode==='title')return;const runId=arcadeRecordRun(r,m.mode);if(m.mode!=='title')writeScore(r.player,m.score||0);if(arcadeResultPending(r)&&!finalize)return;if(['won','lost'].includes(m.mode))recordArcadeCompletedRun(gameId,r.player,m.score,runId,r.profileSlot??'legacy');if(gameId==='midnight-hunt')recordMidnightSurvival(r.player,m.time,runId,r.profileSlot??'legacy',['won','lost'].includes(m.mode));if(r.noCheckpoint||gameId==='crystal-stack')return;try{const exported=r.engine.exportSave?.(),saved=['won','lost'].includes(m.mode)&&!arcadeResumable(gameId,exported)?null:exported;if(saved!=null||['won','lost'].includes(m.mode))writeSave?.(r.player,saved??null,r.profileSlot??'legacy',runId);if(r.profileSlot&&r.profileSlot!=='legacy')rememberArcadeInitials(gameId,r.player,r.profileSlot);}catch{}}
 function valid(p){return expeditionPlayers(world).includes(p)&&p.hp>0&&!p.spectator&&!p.lobbyDisconnected&&expeditionRoom(world,p)===expeditionRoom(world,hero)&&expeditionReality(world,p)===expeditionReality(world,hero)&&p.device===((pending.get(p.id)||joined.get(p.id))?.device);}
 function clear(r){r.keys.clear();r.pad=neutral();r.pointer=neutral();r.fire=false;r.action=false;r.drop=false;r.duelAttack=null;r.secondary=false;r.secondaryDown=false;r.actionDown=false;r.pointerTap=null;r.direction=0;}
 function select(r,n,v){if(r.profileEditor){r.profileEditor.navigate(n,v);return;}if(!r.choices.length)return;do{r.selection=(r.selection+n+r.choices.length)%r.choices.length;}while(n&&r.choices[r.selection]?.disabled&&r.choices.some(b=>!b.disabled));if(r.engine.getState().mode==='upgrade')setHuntUpgradeSelection(r.engine,r.choices,r.selection);else r.choices.forEach((b,i)=>b.classList.toggle('cab-selected',i===r.selection));}
 function pay(r,begin){return paidArcadeStart(world,r.player,()=>beginArcadeRecordRun(r,begin),{creditAnchor:r.canvas.parentElement,onDenied:()=>{},onPaid:()=>{r.creditDenied=false;}});}
 function begin(r){const m=r.engine.getState();if(r.engine.confirmStart&&(m.freeStart??!m.heroChoosing))return r.engine.confirmStart()!==false;return pay(r,()=>r.engine.confirmStart?r.engine.confirmStart():r.engine.start());}
 function restart(r){const old=r.profileSlot,full=r.noCheckpoint;if(r.engine.getState().mode==='paused')fresh(r);if(r.engine.getState().freeRestart){if(beginArcadeRecordRun(r,()=>r.engine.restart())===false){r.profileSlot=old;r.noCheckpoint=full;return false;}}else if(!pay(r,()=>r.engine.restart())){r.profileSlot=old;r.noCheckpoint=full;return false;}sync(r);checkpoint(r);return true;}
 function finishResult(r){const result=r.result;if(!result)return false;result.ending=true;checkpoint(r,true);if(result.mode==='won'&&r.engine.getState().campaignWon&&r.engine.returnToMap){r.engine.returnToMap();sync(r);checkpoint(r);return true;}clear(r);r.engine.dispose?.();r.engine=null;r.result=null;r.recordRunId=null;r.creditDenied=false;r.profileEditing=false;r.key='';r.engine=r.createEngine();r.engine.setControlLayout?.(r.device);r.needsRelease=true;sync(r);return true;}
 function buyResultCredit(r){return payArcadeContinuation(r,world,r.player,()=>{},()=>{r.creditDenied=false;clear(r);r.needsRelease=true;sync(r);checkpoint(r);},r.canvas.parentElement);}
 function confirm(r,terminalAction=false){
  const mode=r.engine.getState().mode;
  if(!terminalAction&&arcadeResultActions(r).length){activateArcadeResultAction(r);return;}
  if(r.result){if(!r.result.payable)finishResult(r);return;}
  if(mode==='title'){
   if(front(r)){
    if(r.profileEditing){r.profileEditor?.activate();return;}
    if(gameId==='crystal-stack'&&r.selection===1){askHelp?.(r.device);return;}
    if(r.selection===1&&slots(r).length){r.profileEditing=true;r.key='';sync(r);return;}
    if(r.engine.cycleTheme&&r.selection===(slots(r).length?2:1)){r.engine.cycleTheme();sync(r);return;}
    fresh(r);
   }
   if(!begin(r))return;
   if(r.engine.getState().mode==='playing')checkpoint(r);
  }
  else if(mode==='paused')r.engine.setPaused(false);
  else if(mode==='upgrade'){if(r.engine.chooseUpgrade(r.selection))checkpoint(r);}
  else if(mode==='map'){if(!r.engine.confirmMap?.())return;checkpoint(r);}
  else if(mode==='won'&&r.engine.getState().campaignWon&&r.engine.returnToMap){r.engine.returnToMap();checkpoint(r);}
  else if(mode==='won'||mode==='lost'){if(config.duel&&r.engine.returnToTitle){checkpoint(r);r.pendingResume=null;r.engine.returnToTitle();}else if(!restart(r))return;}
  else if(mode==='playing')r.action=true;
  sync(r);
 }
 function pause(r){if(r.result?.payable)return buyResultCredit(r);const m=r.engine.getState().mode;if(m==='playing'||m==='paused'){r.engine.setPaused(m==='playing');clear(r);sync(r);}else confirm(r);}
 function sync(r){
  if(!r.engine||r.versus)return;
  const m=r.engine.getState(),priorResult=r.result;observeArcadeResult(r,gameId,m,r.engine);if(r.result&&r.result!==priorResult){r.needsRelease=true;clear(r);}const key=m.mode+'|'+(m.choices||[]).map(c=>c.id).join(',')+'|'+(m.rewardSource||'')+'|'+(m.pendingChestRewards||0)+'|'+(m.mode==='upgrade'?m.level||0:0)+'|'+(m.heroChoosing?'hero-select':'')+'|'+(m.titleStage||'')+'|'+(m.visualTheme||'')+'|'+front(r,m);if(m.titleStage&&r.panel)r.panel.dataset.rallyStage=m.titleStage;if(m.heroClass&&r.panel){r.panel.dataset.heroClass=m.heroClass;r.panel.dataset.heroChoosing=String(!!m.heroChoosing);}
  if(gameId==='sky-squadron'&&r.lastSkyTitle!==m.visualTheme){r.lastSkyTitle=m.visualTheme;r.canvas.setAttribute('aria-label',skyThemeTitle(m.visualTheme)+' for '+(r.player.name||'Player '+r.player.id));}
  r.score.textContent=r.creditDenied?'NEED 1 GOLD':'SCORE '+(m.score||0)+' / GOLD '+arcadeGold(r.player)+(r.noCheckpoint?' · UNSAVED':supports(r)&&r.profileSlot&&m.mode!=='title'?' · '+arcadeDisplayedSaveCode(gameId,r.player,r.profileSlot):'');
  if((m.mode==='won'||m.mode==='lost')&&m.score>readScore(r.player))writeScore(r.player,m.score);
  if(r.key!==key){
   r.key=key;if(['won','lost'].includes(m.mode)&&!['won','lost'].includes(r.previousMenuMode))r.needsRelease=r.device.startsWith('pad:');r.previousMenuMode=m.mode;r.resultActions=[];r.resultSelected=null;clear(r);if(['paused','won','lost','upgrade','map'].includes(m.mode))checkpoint(r);r.menu.replaceChildren();r.choices=[];r.selection=0;r.profileEditor=null;r.profileChangeIndex=-1;
   r.menu.classList.remove('cab-results-visible');r.menu.classList.toggle('cab-native-upgrade-menu',m.mode==='upgrade');r.menu.classList.toggle('cab-party-front',front(r,m));r.menu.removeAttribute('aria-label');r.menu.hidden=m.mode==='playing'||m.mode==='map';r.menu.style.pointerEvents=m.heroChoosing?'none':'';
   if(r.result){mountArcadeResult(r,r.menu,{ack:()=>finishResult(r),insert:()=>buyResultCredit(r),end:()=>finishResult(r),device:r.device,gameId});}
   else if(m.mode==='upgrade'){
    for(const [i,c] of (m.choices||[]).entries()){
      r.menu.setAttribute('aria-label',m.rewardSource==='chest'?'Treasure reward choices':'Level upgrade choices');const b=makeHuntUpgradeHitTarget(c,i,index=>{r.selection=index;setHuntUpgradeSelection(r.engine,r.choices,index);},()=>confirm(r));r.choices.push(b);r.menu.append(b);
    }
    select(r,0);
   }else if(front(r,m)){
    const saves=slots(r);
    if(r.profileEditing&&saves.length){
     r.profileEditor=showArcadeProfileEditor({container:r.menu,gameId,hero:r.player,current:saves[0],party:true,purpose:'continue',allowedSlots:saves,onChoose:slot=>{
      const saved=readSave?.(r.player,slot);if(!arcadeResumable(gameId,saved,r.engine.validateSave))return false;
      const old=r.profileSlot,full=r.noCheckpoint;r.profileSlot=slot;r.noCheckpoint=false;
      try{if(!restoreArcadeRecordRun(r,saved,()=>r.engine.importSave(saved))){r.profileSlot=old;r.noCheckpoint=full;return false;}}catch{r.profileSlot=old;r.noCheckpoint=full;return false;}
      r.profileEditing=false;if(r.engine.getState().mode==='paused')r.engine.setPaused(false);r.key='';sync(r);checkpoint(r);return true;
     },onBack:()=>{r.profileEditing=false;r.key='';sync(r);}});
    }else{
     r.profileEditing=false;
     const labels=gameId==='crystal-stack'?['New Game','How to Play']:saves.length?['New Game','Continue']:['New Game'];if(r.engine.cycleTheme)labels.push('Skin: '+(gameId==='wildbound-rally'?(m.visualTheme==='brooms'?'Wildbound Broomstick Rally':'Wildbound Rally'):(m.visualTheme==='dragons'?'Dragon Riders':'Sky Squadron')));
     for(const [i,label] of labels.entries()){const isTheme=!!r.engine.cycleTheme&&i===labels.length-1,b=btn(isTheme?'cab-party-theme-choice':'cab-party-choice cab-party-front-choice',label,()=>{r.selection=i;confirm(r);});r.choices.push(b);r.menu.append(b);}
     select(r,0);
    }
   }else if(['won','lost'].includes(m.mode)){
    mountArcadeTerminal(r,r.menu,{gameId,model:m,ack:()=>confirm(r,true),device:r.device,legacyClass:'cab-party-confirm',secondary:gameId==='wildbound-rally'?()=>{r.engine.returnToTitle?.();sync(r);}:null});
   }else if(!r.menu.hidden){
    const confirmButton=btn('cab-party-confirm',m.mode==='title'?(m.startLabel||(m.heroChoosing?'BEGIN':'PLAY')):m.mode==='paused'?'RESUME':'PLAY AGAIN',()=>confirm(r));if(m.heroChoosing)confirmButton.style.pointerEvents='auto';r.menu.append(confirmButton);
    if(m.mode==='paused'&&supports(r))r.menu.append(btn('cab-party-new','NEW RUN',()=>{restart(r);}));
   }
  }
  if(r.dropBtn)r.dropBtn.disabled=m.mode!=='playing';
  r.actionBtn.textContent=m.mode==='playing'?(config.swapJumpBubble?'A JUMP':cabinetActionLabel(config,r.device)||'A'):'A / OK';
  if(r.secondaryBtn){r.secondaryBtn.disabled=!!r.result||m.mode!=='playing'&&!(config.titleSelect&&['title','won','lost'].includes(m.mode));r.secondaryBtn.textContent=config.swapJumpBubble?'X BUBBLE':m.holdLabel||(config.titleSelect&&m.mode==='title'?'NEXT CAR':config.titleSelect&&['won','lost'].includes(m.mode)?'GARAGE':cabinetSecondaryLabel(config,r.device));}
 }
 function partyInput(r){
  const v=cabinetPlayVector(config,r.device,cabinetKeyVector(r.keys),r.pad,r.pointer);
  const out={...v,fire:!!config.fire&&(r.fire||r.action),attack:r.duelAttack,attackPulse:!!r.duelAttack,action:r.action,drop:r.drop,secondary:r.secondary||r.secondaryDown,...(r.pointerTap||{})};
  if(front(r))Object.assign(out,{x:0,y:0,fire:false,action:false,secondary:false,pointerTap:false});
  r.action=false;r.drop=false;r.duelAttack=null;r.secondary=false;r.pointerTap=null;return mapCabinetPlayInput(config,out,r.device);
 }
 function newBoard(r){
  const panel=el('section','cab-party-board'),header=el('header','cab-party-header');
  r.score=el('span','cab-party-score','SCORE 0');header.append(el('strong','',r.player.name||'Player '+r.player.id),r.score);
  const bezel=el('div','cab-party-viewport');r.canvas=el('canvas','cab-party-screen');r.canvas.width=384;r.canvas.height=216;
  r.canvas.setAttribute('aria-label',config.title+' for '+(r.player.name||'Player '+r.player.id));r.menu=el('div','cab-party-menu');bezel.append(r.canvas,r.menu);
  const deck=el('div','cab-party-deck');
  const stick=el('button','cab-party-stick','✥');stick.type='button';stick.setAttribute('aria-label','Move '+r.player.name);let pointer=null;
  const move=e=>{if(pointer!==e.pointerId)return;e.preventDefault();r.pointer=cabinetJoystickVector(e.clientX,e.clientY,stick.getBoundingClientRect());paintCabinetStick(stick,r.pointer);if(front(r)||r.engine?.getState().mode==='upgrade'){const d=cabinetMenuDirection(r.pointer);if(d&&d!==r.direction)select(r,d,r.pointer);r.direction=d;}};
  stick.addEventListener('pointerdown',e=>{if(pointer!=null)return;e.preventDefault();pointer=e.pointerId;try{stick.setPointerCapture(pointer);}catch{}move(e);});
  stick.addEventListener('pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,e=>{if(pointer!==e.pointerId)return;pointer=null;r.pointer=neutral();r.direction=0;paintCabinetStick(stick,r.pointer);});
  r.actionBtn=btn('cab-party-action','A / OK',e=>{if(r.engine.getState().mode!=='playing')confirm(r);else if(e.detail===0)r.action=true;});
  r.actionBtn.addEventListener('pointerdown',e=>{if(r.engine.getState().mode!=='playing')return;e.preventDefault();r.fire=true;r.action=true;try{r.actionBtn.setPointerCapture(e.pointerId);}catch{}});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])r.actionBtn.addEventListener(type,()=>{r.fire=false;});
  deck.append(stick,r.actionBtn);
  if(config.secondary){r.secondaryBtn=btn('cab-party-secondary',config.swapJumpBubble?'X BUBBLE':config.secondary,e=>{if(r.result)return;if(config.secondaryHeld&&r.engine.getState().mode==='playing'&&e.detail!==0)return;if(config.titleSelect&&['won','lost'].includes(r.engine.getState().mode)){r.engine.returnToTitle?.();sync(r);}else r.secondary=true;});if(config.secondaryHeld){r.secondaryBtn.addEventListener('pointerdown',e=>{if(r.engine.getState().mode==='playing'){e.preventDefault();r.secondaryDown=true;r.secondary=true;try{r.secondaryBtn.setPointerCapture(e.pointerId);}catch{}}});for(const t of ['pointerup','pointercancel','lostpointercapture'])r.secondaryBtn.addEventListener(t,()=>r.secondaryDown=false);}deck.append(r.secondaryBtn);}
  if(config.hardDrop){r.dropBtn=btn('cab-party-secondary','Y DROP',()=>{if(r.engine.getState().mode==='playing')r.drop=true;});deck.append(r.dropBtn);}
  deck.append(btn('cab-party-pause','Ⅱ',()=>pause(r)),btn('cab-party-leave','B',()=>requestLeave(r)));
  panel.append(header,bezel,deck);stage.append(panel);r.panel=panel;
  if(config.canvasPointer||config.titleSelect)r.canvas.addEventListener('click',e=>{const b=r.canvas.getBoundingClientRect(),model=r.engine.getState();if(model.mode==='map'&&r.engine.mapAt){if(r.engine.mapAt((e.clientX-b.x)*384/b.width,(e.clientY-b.y)*216/b.height))checkpoint(r);}else if(model.mode==='title'&&model.heroChoosing&&r.engine.selectHeroAt){r.engine.selectHeroAt((e.clientX-b.x)*384/b.width,(e.clientY-b.y)*216/b.height);sync(r);}else if(config.canvasPointer)r.pointerTap={pointerX:(e.clientX-b.x)*384/b.width,pointerY:(e.clientY-b.y)*216/b.height,pointerTap:true};});
  r.createEngine=()=>config.factory({canvas:r.canvas,seed,highScore:readScore(r.player),...(gameId==='wildbound-rally'?{hero:r.player}:{}),...(gameId==='midnight-hunt'?{onSound:playMidnightEffect}:gameId==='frog-crossing'?{onSound:playFrogEffect}:gameId==='wilds-duel'?{onSound:playDuelEffect}:gameId==='ghost-maze'?{onSound:createGhostEffects()}:gameId==='sky-squadron'?{onSound:createSkyEffects()}:gameId==='ember-vanguard'?{onSound:createEmberEffects()}:gameId==='star-runner'?{onSound:playStarEffect}:gameId==='burrow-blitz'?{onSound:playBurrowEffect}:ARCADE_FOLEY_GAMES.includes(gameId)?{onSound:createArcadeFoley(gameId)}:{}),onStateChange:()=>sync(r)});
  r.engine=r.createEngine();
  r.engine.setControlLayout?.(r.device);
  r.profileSlot='legacy';r.profileEditing=false;sync(r);r.engine.draw();
 }
 function refresh(){invites.hidden=!pending.size;dialog.dataset.raceCount=String(config.versus?1:1+joined.size);dialog.dataset.playerCount=String(1+joined.size);dialog.dataset.inviting=String(!!pending.size);changed();}
 function accept(id){
  const r=pending.get(id);if(!r||!valid(r.player)||isOccupied(r.player)||closed)return false;
  // Versus joins only before the owner begins a round.
  if(config.versus&&ownerEngine().getState().mode!=='title'){decline(id);return false;}
  pending.delete(id);r.row.remove();r.needsRelease=true;clear(r);joined.set(id,r);consume(r.player);
  try{
   if(config.versus){r.versus=true;ownerEngine().setPlayerCount?.(2);}
   else newBoard(r);
  }catch(error){joined.delete(id);restore(r.player);r.panel?.remove();refresh();return false;}
  refresh();return true;
 }
 function decline(id){const r=pending.get(id);if(!r)return false;pending.delete(id);r.row.remove();if(!softInvites)restore(r.player);refresh();return true;}
 function requestLeave(r){const m=(r.versus?ownerEngine():r.engine)?.getState()?.mode;if(isActiveArcadeRound(m)&&askLeave)return askLeave(r.device,()=>leave(r.player.id));return leave(r.player.id);}
 function leave(id){
  const r=joined.get(id);if(!r)return decline(id);
  if(r.versus){const m=ownerEngine().getState().mode;if(!closed&&m!=='title'&&m!=='lost'&&m!=='won'){joined.delete(id);restore(r.player);clear(r);refresh();onVersusLeave?.();return true;}else ownerEngine().setPlayerCount?.(1);}
  else if(r.engine){checkpoint(r,true);r.engine.dispose?.();}
  clear(r);restore(r.player);r.panel?.remove();joined.delete(id);refresh();return true;
 }
 function addCandidate(p){
 if(pending.has(p.id)||joined.has(p.id))return;
  const r={player:p,device:p.device||'keyboard',needsRelease:true,keys:new Set(),pad:neutral(),pointer:neutral(),choices:[],selection:0,key:'',direction:0,action:false,drop:false,fire:false,secondary:false,actionDown:false};
  const row=el('div','cab-invite-row');row.append(el('strong','',(p.name||'Player '+p.id)+': join '+(config.versus?'versus?':'score race?')),btn('cab-invite-yes','A · JOIN',()=>accept(p.id)),btn('cab-invite-no','B · NO',()=>decline(p.id)));invites.append(row);r.row=row;pending.set(p.id,r);if(!softInvites)consume(p);
 }
 if(!softInvites)for(const p of candidates)addCandidate(p);
 refresh();
 function member(device){return [...(softInvites?[]:pending.values()),...joined.values()].find(r=>r.device===device);}
 function routePad(pad,previous=[],mapping={confirm:0,back:1}){
  const r=member('pad:'+pad.index);if(!r)return false;
  const vec=cabinetPadVector(pad),edge=i=>!!pad.buttons[i]?.pressed&&!previous[i],a=mapping.confirm??0,b=mapping.back??1;
  if(r.needsRelease){if(!pad.buttons.some(b=>b.pressed)&&Math.hypot(vec.x,vec.y)<.24)r.needsRelease=false;return true;}
  if(pending.has(r.player.id)){
   if(edge(b))decline(r.player.id);else if(edge(a))accept(r.player.id);return true;
  }
  if(config.duel&&r.versus&&ownerEngine().getState().mode==='playing'){r.pad=vec;if(edge(b)||edge(8)){requestLeave(r);return true;}if(edge(9)){ownerEngine().setPaused(true);return true;}const attack=duelControlButtons(ownerEngine().getState().controlSchemes?.[1],WILDS_DUEL_ATTACKS,mapping).find(a=>edge(a.pad));if(attack)r.duelAttack=attack.id;return true;}
  if(!r.versus&&arcadeResultActions(r).length){const d=cabinetMenuDirection(vec);if(d&&d!==r.direction)selectArcadeResultAction(r,d);r.direction=d;if(edge(b)){if(arcadeResultActions(r).length>1)selectArcadeResultAction(r,0,{last:true});else requestLeave(r);}else if(edge(a)||edge(8)||edge(9))activateArcadeResultAction(r);return true;}
  if(edge(b)||config.duel&&edge(8)){if(r.profileEditor?.back())return true;requestLeave(r);return true;}
  r.pad=vec;
  if(r.versus){
   if(config.duel&&edge(7)&&ownerEngine().getState().mode==='title'){const scheme=ownerEngine().getState().controlSchemes?.[1];ownerEngine().setControlScheme?.(1,scheme==='modern'?'classic':'modern');return true;}
   if(edge(a))r.action=true;if(edge(2))r.secondary=true;r.fire=!!pad.buttons[a]?.pressed;return true;
  }
  const m=r.engine.getState().mode;
  if(r.result)return true;
  if(edge(9)){pause(r);return true;}
  if(m==='paused'&&edge(2)&&supports(r)){restart(r);return true;}
  if(m==='upgrade'||front(r)){const d=cabinetMenuDirection(vec);if(d&&d!==r.direction)select(r,d,vec);r.direction=d;}
  if(m==='playing'){if(config.hardDrop&&edge(3))r.drop=true;if(edge(a))r.action=true;r.fire=!!pad.buttons[a]?.pressed;if(edge(2))r.secondary=true;r.secondaryDown=!!config.secondaryHeld&&!!pad.buttons[2]?.pressed;}
  else {if(config.titleSelect&&!front(r)&&edge(2)){if(m==='title')r.secondary=true;else if(['won','lost'].includes(m)){r.engine.returnToTitle?.();sync(r);}}if(edge(a))confirm(r);}
  return true;
 }
 function routeKey(e,up=false){
  const r=member('keyboard');if(!r)return false;
  const code=e.code,move=FELIX_ARCADE_MOVE_KEYS[code],duelAttack=config.duel&&r.versus&&ownerEngine().getState().mode==='playing'?duelControlButtons(ownerEngine().getState().controlSchemes?.[1],WILDS_DUEL_ATTACKS).find(a=>a.key===code):null,a=['Enter','KeyZ','Space'].includes(code),b=['Escape','Backspace'].includes(code);
  if(!up&&r.profileEditor&&/^Key[A-Z]$/.test(code)){e.preventDefault();e.stopPropagation();if(!e.repeat)r.profileEditor.type(code.slice(3));return true;}
  if(!move&&!a&&!b&&!duelAttack&&code!=='KeyP'&&code!=='KeyX')return false;
  e.preventDefault();e.stopPropagation();
  if(up){r.keys.delete(code);if(a)r.fire=false;if(code==='KeyX')r.secondaryDown=false;r.needsRelease=false;return true;}
  if(e.repeat&&(!move||pending.has(r.player.id)))return true;
  if(pending.has(r.player.id)){if(a)accept(r.player.id);else if(b)decline(r.player.id);return true;}
  if(!r.versus&&arcadeResultActions(r).length){if(!e.repeat){if(move)selectArcadeResultAction(r,move[1]||move[0]);else if(b||code==='KeyX'){if(arcadeResultActions(r).length>1)selectArcadeResultAction(r,0,{last:true});else if(b)requestLeave(r);}else if(a||code==='KeyP')activateArcadeResultAction(r);}return true;}
  if(b){if(r.profileEditor?.back())return true;requestLeave(r);return true;}if(move){r.keys.add(code);if((r.engine?.getState().mode==='upgrade'||front(r))&&!e.repeat)select(r,move[1]||move[0],{x:move[0],y:move[1]});return true;}
  if(r.versus){if(duelAttack&&!e.repeat){r.duelAttack=duelAttack.id;return true;}if(code==='KeyP'&&!e.repeat&&config.duel){ownerEngine().setPaused(ownerEngine().getState().mode==='playing');return true;}if(a&&!e.repeat){r.action=true;r.fire=true;}if(code==='KeyX'&&!e.repeat)r.secondary=true;return true;}
  if(r.result){if(!e.repeat){if(code==='KeyP')pause(r);else if(a&&!r.result.payable)finishResult(r);else if(a&&e.target?.classList?.contains('cab-result-primary'))buyResultCredit(r);else if(a&&e.target?.classList?.contains('cab-result-end'))finishResult(r);}return true;}
  if(a&&!e.repeat){if(r.profileEditor&&['Enter','Space'].includes(code)&&r.profileEditor.keyboardNext(code==='Enter'))return true;if(r.engine.getState().mode==='playing'){if(config.hardDrop&&code==='Space')r.drop=true;else{r.fire=true;r.action=true;}}else confirm(r);}
  if(code==='KeyX'&&!e.repeat){if(r.engine.getState().mode==='paused'&&supports(r)){restart(r);return true;}if(config.titleSelect&&['won','lost'].includes(r.engine.getState().mode)){r.engine.returnToTitle?.();sync(r);}else{r.secondary=true;r.secondaryDown=!!config.secondaryHeld;}}
  if(code==='KeyP'&&!e.repeat)pause(r);return true;
 }
 function tick(dt){
  if(closed)return null;let second=null;saveClock+=dt;const due=saveClock>=5;if(due)saveClock=0;
  for(const [id,r] of pending)if(Date.now()>until||!valid(r.player))decline(id);
  for(const [id,r] of joined){
   if(!valid(r.player)){leave(id);continue;}
   const input=partyInput(r);
   if(r.versus)second=input;
   else {r.engine.update(dt,input);r.engine.draw();sync(r);expireArcadeResult(r,dt,()=>finishResult(r));refreshArcadeResult(r);if(due&&['playing','map'].includes(r.engine.getState().mode))checkpoint(r);}
  }
  return second;
 }
 return {versusOpponent:()=>[...joined.values()].find(r=>r.versus)?.player,requestJoin:p=>{if(config.single||isOccupied(p)||joined.size||closed)return false;addCandidate(p);return accept(p.id);},hasPlayer:id=>(!softInvites&&pending.has(id))||joined.has(id),hasDevice:device=>!!member(device),hasPad:i=>!!member('pad:'+i),count:()=>joined.size,pendingCount:()=>pending.size,routePad,routeKey,tick,disconnectPad(index){const r=member('pad:'+index);return r?leave(r.player.id):false;},
  quiet(){for(const r of joined.values()){clear(r);r.needsRelease=true;}},
  checkpoint(finalize=false){for(const r of joined.values())checkpoint(r,finalize);},
  clear(){for(const r of joined.values()){clear(r);if(!r.versus&&r.engine.getState().mode==='playing')r.engine.setPaused(true);checkpoint(r);}},
  dispose(){closed=true;for(const id of [...joined.keys()])leave(id);for(const id of [...pending.keys()])decline(id);},
 };
}
