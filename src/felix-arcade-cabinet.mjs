import {mountArcadeMarquee,updateArcadeMarquee,placeArcadeOptics,drawArcadeDeckReflection} from './felix-arcade-optics.mjs';
import {handheldPadText,handheldProfile} from './handheld-profile.mjs';
import {arcadeManaged,registerArcadeView,arcadePlayerPane,prepareArcadeWindow,blockingArcadeDialog} from './felix-arcade-session-view.mjs';
import {observeArcadeResult,arcadeResultPending,expireArcadeResult,payArcadeContinuation,mountArcadeResult,mountArcadeTerminal,refreshArcadeResult,arcadeResultActions,selectArcadeResultAction,activateArcadeResultAction} from './felix-arcade-results.mjs';
import {skyThemeTitle} from './felix-arcade-sky-theme.mjs';
import {createArcadeFoley,ARCADE_FOLEY_GAMES} from './felix-arcade-audio.mjs';
import {applyCelShading} from './cel-shading.mjs';
import {mapCabinetPlayInput,cabinetPlayVector,cabinetActionLabel,cabinetSecondaryLabel,reversedPinballPad} from './felix-arcade-cabinet-input.mjs';
import {createArcadeQuestion,isActiveArcadeRound,isArcadeExitRequest} from './felix-arcade-question.mjs';
import {closeFelixAirHockey,isFelixAirHockeyOpen,felixAirHockeyOwnsPad,felixAirHockeyPartnerCanMove,felixAirHockeyWorldCanSleep,tickFelixAirHockey} from './felix-arcade-air-hockey.mjs';
import {showArcadeProfileEditor} from './felix-arcade-profile.mjs';
import {readArcadeSave,writeArcadeSave,readArcadeBest,recordArcadeScore,displayArcadeSlot,beginArcadeRecordRun,restoreArcadeRecordRun,arcadeRecordRun,recordArcadeCompletedRun,recordMidnightSurvival,arcadeContinuationSlots,freshArcadeSaveSlot,rememberArcadeInitials,arcadeResumable,arcadeDisplayedSaveCode} from './felix-arcade-persistence.mjs';
import {closeFelixArcadeLeaderboard,isFelixArcadeLeaderboardOpen,felixLeaderboardOwnsPad,felixLeaderboardPartnerCanMove,felixLeaderboardWorldCanSleep,tickFelixArcadeLeaderboard} from './felix-arcade-leaderboard.mjs';
import {createArcadeChessGame} from './felix-arcade-chess.mjs';
import {createSurvivorGame} from './felix-arcade-survivor.mjs';
import {playMidnightEffect,stopMidnightEffects,playFrogEffect,updateFrogAmbience,stopFrogEffects,playDuelEffect,stopDuelEffects,playStarEffect,stopStarEffects,createGhostEffects,playBurrowEffect,stopBurrowEffects,createSkyEffects} from './felix-arcade-audio.mjs';
import {makeHuntUpgradeHitTarget,setHuntUpgradeSelection} from './felix-arcade-survivor-upgrade-ui.mjs';
import {createStarRunnerGame} from './felix-arcade-star-runner.mjs';
import {createWildWestPinballGame,createJungleTemplePinballGame} from './felix-arcade-pinball.mjs';
import {createPinballEffects} from './felix-arcade-audio.mjs';
import {createEmberVanguardGame} from './felix-arcade-ember-vanguard.mjs';
import {createLegendaryFrontierGame} from './felix-arcade-legendary-frontier.mjs';
import {createFrontierEffects} from './felix-arcade-frontier-audio.mjs';
import {createEmberEffects} from './felix-arcade-ember-audio.mjs';
import {createSkySquadronGame} from './felix-arcade-sky-squadron.mjs';
import {createCrystalStackGame} from './felix-arcade-crystal-stack.mjs';
import {createIronwoodSiegeGame} from './felix-arcade-ironwood-siege.mjs';
import {createUnderholdGame} from './felix-arcade-underhold.mjs';
import {createBurrowBlitzGame} from './felix-arcade-burrow-blitz.mjs';
import {createBubbleBurrowGame} from './felix-arcade-bubble-burrow.mjs';
import {createFrogCrossingGame} from './felix-arcade-frog-crossing.mjs';
import {drawDuelAttract} from './felix-arcade-title-art.mjs';
import {createGhostMazeGame} from './felix-arcade-ghost-maze.mjs';
import {createWildsDuelGame,WILDS_DUEL_ATTACKS} from './felix-arcade-wilds-duel.mjs';
import {WILDS_DUEL_MODERN,duelControlButtons} from './felix-arcade-wilds-duel-controls.mjs';
import {createWildboundRallyGame} from './felix-arcade-rally.mjs';
import {createClawGame} from './felix-arcade-claw.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {createArcadeParty} from './felix-arcade-party.mjs';
import {paidArcadeStart,arcadeGold} from './felix-arcade-credit.mjs';
import {stationaryChess} from './chess-suspension.mjs';
import {
  FELIX_ARCADE_DIALOG,FELIX_ARCADE_MOVE_KEYS,
  cabinetKeyVector,cabinetPadVector,cabinetMenuDirection,cabinetStrongestVector,
  cabinetJoystickVector,cabinetOwnerPane,cabinetLayout,handheldCabinetLayout,paintCabinetStick,
} from './felix-arcade-cabinet-input.mjs';

const GAMES=Object.freeze({
  'midnight-hunt':{title:'Midnight Hunt',serial:'013',factory:createSurvivorGame,move:'8-WAY MOVE',secondary:'DASH',titleResume:true,localProfiles:true},
  'star-runner':{title:'Star Runner',serial:'014',factory:createStarRunnerGame,move:'LEFT / RIGHT',action:'FIRE',fire:true,secondary:'PULSE'},
  'crystal-stack':{title:'Crystal Stack',serial:'015',factory:createCrystalStackGame,move:'UP SLOW / DOWN SOFT',action:'ROTATE',secondary:'HOLD',hardDrop:true,titleResume:true},
  'ironwood-siege':{title:'Ironwood Siege',serial:'016',factory:createIronwoodSiegeGame,move:'8-WAY MOVE',action:'ATTACK',fire:true,secondary:'SPELL',secondaryHelp:'X class spell / directional dodge',titleSelect:true,titleResume:true,localProfiles:true,classProfile:true},
  'underhold':{title:'Underhold',serial:'017',factory:createUnderholdGame,move:'CURSOR',action:'USE',secondary:'TOOL',canvasPointer:true,titleResume:true,localProfiles:true},
  'burrow-blitz':{title:'Burrow Blitz',serial:'018',factory:createBurrowBlitzGame,move:'4-WAY MOVE',action:'PUMP',fire:true,secondary:'LADDER',secondaryHeld:true},
  'bubble-burrow':{title:'Bubble Burrow',serial:'019',factory:createBubbleBurrowGame,move:'MOVE / AIM',action:'JUMP',fire:true,secondary:'BUBBLE',secondaryHelp:'Aim then X bubble',secondaryHeld:true,swapJumpBubble:true,titleResume:true},
  'frog-crossing':{title:'Frog Crossing',serial:'020',factory:createFrogCrossingGame,move:'4-WAY HOP',action:'TONGUE',titleResume:true},
  'wilds-duel':{title:'Wilds Duel',serial:'021',factory:createWildsDuelGame,move:'MOVE / GUARD',action:'LIGHT KICK',secondary:'LIGHT PUNCH',versus:true,duel:true},
  'wildbound-rally':{title:'Wildbound Rally',serial:'022',factory:createWildboundRallyGame,move:'STEER',action:'GAS',fire:true,secondary:'BRAKE/REV',secondaryHelp:'Hold X to brake, then reverse',secondaryHeld:true,titleSelect:true},
  'ghost-maze':{title:'Ghost Maze',serial:'024',factory:createGhostMazeGame,move:'4-WAY MOVE',secondary:'HEDGES',secondaryHelp:'X toggles low or taller hedges'},
  'sky-squadron':{title:'Dragon Riders',serial:'025',factory:options=>createSkySquadronGame({...options,campaignMap:true}),canvasPointer:true,move:'8-WAY FLIGHT',action:'FIRE',fire:true,secondary:'BOMB',secondaryHelp:'X drop bomb / double-tap side to roll',titleResume:true},
  'wildwest-pinball':{title:'Wild West Pinball',serial:'026',factory:options=>createWildWestPinballGame({...options,onSound:createPinballEffects()}),move:'DOWN PLUNGER',action:'LEFT FLIPPER',fire:true,secondary:'RIGHT FLIPPER',secondaryHeld:true,titleResume:true,pinball:true},
  'jungle-temple-pinball':{title:'Jungle Temple Pinball',serial:'027',factory:options=>createJungleTemplePinballGame({...options,onSound:createPinballEffects()}),move:'DOWN PLUNGER',action:'LEFT FLIPPER',fire:true,secondary:'RIGHT FLIPPER',secondaryHeld:true,titleResume:true,pinball:true},
  'ember-vanguard':{title:'Ember Vanguard',serial:'029',factory:createEmberVanguardGame,move:'MOVE / AIM',action:'FIRE',fire:true,secondary:'JUMP',secondaryHelp:'X jump / down + X drop through',titleResume:true,localProfiles:true},
  'legendary-frontier':{title:'Legendary Frontier',serial:'030',factory:options=>createLegendaryFrontierGame({...options,onSound:createFrontierEffects()}),move:'SELECT / CURSOR',action:'USE',secondary:'TACTICS',secondaryHelp:'X toggles tactical cursor',canvasPointer:true,titleResume:true,localProfiles:true},
  'arcade-chess':{title:'Chess',serial:'031',factory:createArcadeChessGame,move:'SELECT SQUARE',action:'SELECT / MOVE',secondary:'CANCEL / PROMOTE',canvasPointer:true,titleResume:true,localProfiles:true,versus:true,chess:true},
  'prize-claw':{title:'Prize Claw',serial:'023',factory:createClawGame,move:'AIM CLAW',action:'DROP',secondary:'CLAIM / AIM',secondaryHelp:'X precision aim / claim reserved prize',canvasPointer:true,single:true},
});

const cabinets=new Set();
const currentCabinet=()=>[...cabinets].at(-1);
const element=(tag,className='',text='')=>{
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text)el.textContent=text;
  return el;
};
function button(className,text,label,fn){
  const el=element('button',className,text);el.type='button';
  if(label)el.setAttribute('aria-label',label);
  if(fn)el.addEventListener('click',fn);
  return el;
}
const labelScore=score=>Math.max(0,Math.floor(Number(score)||0)).toString().padStart(6,'0');
const isOwner=(state,device)=>state?.hero?.device===device;
const modalOpen=state=>!!state?.dialog?.open&&!state.closed;

export function isFelixArcadeOpen(playerId){
  if(isFelixAirHockeyOpen(playerId)||isFelixArcadeLeaderboardOpen(playerId))return true;
  const state=currentCabinet();
  return [...cabinets].some(state=>modalOpen(state)&&(playerId==null||state.hero.id===playerId||state.party?.hasPlayer(playerId)));
}
export function felixArcadePartnerCanMove(world,dialog,device){
  if(isFelixAirHockeyOpen())return felixAirHockeyPartnerCanMove(world,dialog,device);
  if(isFelixArcadeLeaderboardOpen())return felixLeaderboardPartnerCanMove(world,dialog,device);
  const state=currentCabinet();
  return modalOpen(state)&&state.world===world&&dialog===state.dialog&&
    !isOwner(state,device)&&!state.party?.hasDevice(device)&&expeditionPlayers(world).some(p=>p.device===device&&!p.spectator&&p.hp>0);
}
export function felixArcadeWorldCanSleep(world,dialog){
  if(isFelixAirHockeyOpen())return felixAirHockeyWorldCanSleep(world,dialog);
  if(isFelixArcadeLeaderboardOpen())return felixLeaderboardWorldCanSleep(world,dialog);
  const state=currentCabinet();
  return modalOpen(state)&&state.world===world&&dialog===state.dialog&&
    expeditionRoom(world,state.hero)===state.room&&expeditionReality(world,state.hero)===state.reality&&
    stationaryChess(world,state.hero,'felix-arcade');
}
function sessionValid(state,world){
  const hero=state.hero;
  return state.world===world&&expeditionPlayers(world).includes(hero)&&hero.hp>0&&!hero.spectator&&
    world.phase==='play'&&expeditionRoom(world,hero)===state.room&&expeditionReality(world,hero)===state.reality&&
    hero.device===state.ownerDevice;
}
export function closeFelixArcadeCabinet(reason='leave'){
  if(reason==='screen-changed'||reason==='adventure-pause'){let closed=false;if(isFelixAirHockeyOpen())closed=closeFelixAirHockey(reason)||closed;if(isFelixArcadeLeaderboardOpen())closed=closeFelixArcadeLeaderboard(reason)||closed;for(const state of [...cabinets])closed=closeCabinet(state,reason)||closed;return closed;}
  if(isFelixAirHockeyOpen())return closeFelixAirHockey(reason);
  if(isFelixArcadeLeaderboardOpen())return closeFelixArcadeLeaderboard(reason);
  return closeCabinet(currentCabinet(),reason);
}
function closeCabinet(state,reason){
  if(!state)return false;
  if(isArcadeExitRequest(reason)&&isActiveArcadeRound(state.engine?.getState()?.mode)){if(!state.question)askExit(state,state.ownerDevice,()=>closeCabinet(state,'confirmed-exit'));return true;}
  const dialog=state.dialog;
  state.question?.close();state.question=null;
  state.finish(reason);
  if(dialog.open)dialog.close();
  dialog.remove();
  return true;
}
export function felixArcadeOwnsPad(index){
  if(isFelixAirHockeyOpen()&&felixAirHockeyOwnsPad(index))return true;
  if(isFelixArcadeLeaderboardOpen()&&felixLeaderboardOwnsPad(index))return true;
  return [...cabinets].some(s=>modalOpen(s)&&(isOwner(s,'pad:'+index)||s.party?.hasPad(index)));
}
export function handleFelixArcadePadDisconnect(index){
  if(isFelixAirHockeyOpen()&&felixAirHockeyOwnsPad(index))return closeFelixAirHockey('controller-disconnected');
  if(isFelixArcadeLeaderboardOpen()&&felixLeaderboardOwnsPad(index))return closeFelixArcadeLeaderboard('controller-disconnected');
  const state=[...cabinets].find(s=>modalOpen(s)&&(isOwner(s,'pad:'+index)||s.party?.hasPad(index)));
  if(!modalOpen(state))return false;
  if(isOwner(state,'pad:'+index))return closeCabinet(state,'controller-disconnected');
  return !!state.party?.disconnectPad(index);
}
function askExit(state,device,yes,help=false){if(state.question)return true;clearMotion(state);state.party?.quiet?.();const reset=()=>{state.question=null;clearMotion(state);state.padNeedsRelease=state.ownerDevice.startsWith('pad:');state.party?.quiet?.();};state.question=createArcadeQuestion(state.dialog,{device,help,yes:()=>{reset();yes?.();},no:reset});return true;}
function ownInputs(state){
  // A player's controller and physical cabinet joystick both work. Keep the
  // world controls out of this loop; native app keyboard/claim routes own them.
  return cabinetStrongestVector(cabinetKeyVector(state.keys),state.padVector,state.pointerVector);
}
function visibleViewport(){
  const view=globalThis.visualViewport;
  return {left:view?.offsetLeft||0,top:view?.offsetTop||0,width:view?.width||globalThis.innerWidth||640,height:view?.height||globalThis.innerHeight||480};
}
function place(state,renderer){
  const viewport=visibleViewport(),count=state.config.versus?1:1+(state.party?.count()||0),inviting=!!state.party?.pendingCount();
  const pane=arcadePlayerPane(state.world,state.hero.id,viewport)||cabinetOwnerPane(renderer,state.hero.id,viewport);
  let layout=cabinetLayout(pane);
  if(count>1||state.party?.count()||inviting&&!arcadeManaged(state.world)){
    const w=viewport.width-14,h=viewport.height-14,portrait=viewport.height>viewport.width;
    const columns=portrait&&count===2?1:(!portrait&&h<500?Math.min(count,4):2),rows=Math.ceil(count/columns);
    const chrome=inviting?225:155;
    const boardChrome=64;
    const maxW=Math.max(228,((h-chrome)/Math.max(1,rows)-boardChrome)*16/9*columns+50);
    const width=Math.floor(Math.min(1120,w,count>1?maxW:Math.max(layout.width,Math.min(w,470))));
    layout={width,height:Math.floor(h),left:viewport.left+viewport.width/2,top:viewport.top+viewport.height/2,compact:true,tiny:w<355||h<350,split:false};
    state.dialog.dataset.raceColumns=String(columns);
  }

  const coop=expeditionPlayers(state.world).filter(p=>!p.spectator&&p.hp>0).length>1;
  const d=state.dialog,phase=d.dataset.phase;
  // Do not change title selection, shared/score-race boards, touch versus,
  // or split-screen cabinet ownership. Keep the large frame through pause
  // and results so gameplay does not jump in and out of a small viewport.
  const soloPlay=!!handheldProfile()&&!coop&&!pane.split&&count===1&&!state.party?.count()&&!inviting
    &&d.dataset.duelTwo!=='true'&&['playing','paused','upgrade','map','won','lost'].includes(phase);
  if(soloPlay)layout=handheldCabinetLayout(pane)||layout;
  const key=[layout.width,layout.height,Math.round(layout.left),Math.round(layout.top),layout.compact,layout.tiny,layout.split,coop,count,inviting,!!layout.handheldPlay,state.config.duel?[phase,d.dataset.duelTwo,d.dataset.duelScheme,d.dataset.duelP2Scheme].join('/'):null].join('|');
  if(key===state.placementKey)return;
  state.placementKey=key;
  d.dataset.coop=String(coop);d.dataset.compact=String(layout.compact);
  d.dataset.tiny=String(layout.tiny);d.dataset.split=String(layout.split);
  d.classList.toggle('handheld-arcade-play',!!layout.handheldPlay);
  const crt=state.canvas.parentElement;
  if(layout.handheldPlay){crt.style.width=layout.screenWidth+'px';crt.style.height=layout.screenHeight+'px';}
  else {crt.style.removeProperty('width');crt.style.removeProperty('height');}

  d.style.setProperty('--cab-width',layout.width+'px');
  d.style.setProperty('--cab-height',layout.height+'px');
  d.style.left=Math.round(layout.left)+'px';d.style.top=Math.round(layout.top)+'px';
  placeArcadeOptics(state,layout,{count,inviting});
}
function updateJoystick(state,vector){paintCabinetStick(state.joystick,vector);
  const x=Math.round(vector.x*100),y=Math.round(vector.y*100);
  if(state.visualX===x&&state.visualY===y)return;
  state.visualX=x;state.visualY=y;
  state.joystick.style.setProperty('--stick-x',x/100);
  state.joystick.style.setProperty('--stick-y',y/100);
  state.joystick.dataset.active=String(Math.hypot(x,y)>3);
}
function frontTitle(state,model=state.engine?.getState()){return model?.mode==='title'&&!model.heroChoosing&&(!state.config.duel||!state.duelChoosing);}
function supportsCheckpoint(state){return state.gameId!=='crystal-stack'&&!state.config.single&&typeof state.engine?.importSave==='function'&&typeof state.engine?.exportSave==='function';}
function continuationSlots(state){if(state.gameId==='burrow-blitz')return [];if(state.config.single||state.config.versus&&(state.party?.count()||state.party?.pendingCount()))return [];if(!supportsCheckpoint(state))return [];return arcadeContinuationSlots(state.gameId,state.hero,state.engine.validateSave);}
function prepareFreshSlot(state){if(!supportsCheckpoint(state)){state.profileSlot='legacy';state.noCheckpoint=false;return;}state.profileSlot=freshArcadeSaveSlot(state.gameId,state.hero,{preferLegacy:!state.config.localProfiles});state.noCheckpoint=state.profileSlot==null;state.pendingSoloSave=null;}
function saveNotice(state){return !supportsCheckpoint(state)?'BEST · LOCAL':state.noCheckpoint?'SAVE SLOTS FULL · PLAYING UNSAVED':state.profileSlot?'SAVE · '+arcadeDisplayedSaveCode(state.gameId,state.hero,state.profileSlot):'SAVE · LOCAL';}
function drawState(state){if(frontTitle(state)&&state.config.duel)drawDuelAttract(state.canvas.getContext('2d'),state.titleTime||0);else state.engine.draw();applyCelShading(state.canvas.getContext('2d'));drawArcadeDeckReflection(state);}
function selectedButton(state){return state.choiceButtons[state.selection];}
function navigateMenu(state,direction,vector){
  if(state.profileEditor&&state.engine?.getState()?.mode==='title'){state.profileEditor.navigate(direction,vector);return;}
  const model=state.engine?.getState();if(!(model?.mode==='upgrade'||frontTitle(state,model))||!state.choiceButtons.length)return;
  do{state.selection=(state.selection+direction+state.choiceButtons.length)%state.choiceButtons.length;}while(state.choiceButtons[state.selection]?.disabled&&state.choiceButtons.some(b=>!b.disabled));
  state.choiceButtons.forEach((b,i)=>{
    b.classList.toggle('cab-selected',i===state.selection);
    b.setAttribute('aria-current',i===state.selection?'true':'false');
  });
  if(model.mode==='upgrade')state.engine.setUpgradeSelection?.(state.selection);
  selectedButton(state)?.focus({preventScroll:true});
}
function restoreCheckpoint(state,saved){
  if(!saved||typeof state.engine?.importSave!=='function')return false;
  try{if(!restoreArcadeRecordRun(state,saved,()=>state.engine.importSave(saved)))return false;if(state.engine.getState().mode==='playing')state.engine.setPaused(true);return true;}catch{return false;}
}
function startCredit(state,begin){
 if(state.config.single)return begin()!==false; // Prize Claw pays per actual drop.
 return paidArcadeStart(state.world,state.hero,()=>beginArcadeRecordRun(state,begin),{creditAnchor:state.canvas.parentElement,onDenied:message=>{state.screenAccess.textContent=message;},onPaid:()=>{state.creditDenied=false;state.coin.querySelector('.cab-coin-light').textContent='1 GOLD';state.saveStatus.textContent=saveNotice(state);}});
}
function startEngine(state){
 const m=state.engine.getState();
 // Entering Ironwood's hero picker is not a run; confirmation is.
 if(state.engine.confirmStart&&(m.freeStart??!m.heroChoosing))return state.engine.confirmStart()!==false;
 return startCredit(state,()=>state.engine.confirmStart?state.engine.confirmStart():state.engine.start());
}
function showContinue(state){if(!frontTitle(state)||!continuationSlots(state).length)return false;state.profileEditing=true;state.lastMenuKey='';state.sync(true);return true;}
function duelScheme(state,side=0){return state.engine?.getState()?.controlSchemes?.[side]||'classic';}
function toggleDuelScheme(state,side=state.duelSelectSide||0){if(!state.engine?.setControlScheme?.(side,duelScheme(state,side)==='modern'?'classic':'modern'))return false;state.sync(true);return true;}
function continueDuel(state){return state.config.duel&&showContinue(state);}
function finishResult(state){
 const r=state.result;if(!r)return false;r.ending=true;checkpoint(state,true);
 if(r.mode==='won'&&(state.engine.getState().campaignWon||state.engine.getState().mapAvailable)&&state.engine.returnToMap){state.engine.returnToMap();state.sync(true);checkpoint(state);return true;}
 clearMotion(state);state.engine.dispose?.();state.engine=null;state.result=null;state.recordRunId=null;state.creditDenied=false;state.profileEditing=false;state.duelChoosing=false;
 state.titleTime=0;state.lastMenuKey='';state.engine=state.createEngine();state.engine.setControlLayout?.(state.ownerDevice);state.saveStatus.textContent='GOLD '+arcadeGold(state.hero)+' · READY TO PLAY';
 state.padNeedsRelease=state.ownerDevice.startsWith('pad:');state.sync(true);return true;
}
function buyResultCredit(state){
 if(!state.result?.payable)return false;
 return payArcadeContinuation(state,state.world,state.hero,()=>{},()=>{state.creditDenied=false;clearMotion(state);state.padNeedsRelease=state.ownerDevice.startsWith('pad:');state.sync(true);checkpoint(state);},state.canvas.parentElement);
}
function confirm(state,terminalAction=false){
  const mode=state.engine?.getState()?.mode;
  if(!terminalAction&&arcadeResultActions(state).length){activateArcadeResultAction(state);return;}
  if(state.result){if(!state.result.payable)finishResult(state);return;}
  if(state.config.versus&&mode==='title'&&state.party?.pendingCount())return;
  switch(mode){
    case 'title': {
      if(frontTitle(state)){
        if(state.profileEditing){state.profileEditor?.activate();return;}
        if(state.gameId==='crystal-stack'&&state.selection===1){askExit(state,state.ownerDevice,null,true);return;}
        if(state.selection===1&&continuationSlots(state).length){showContinue(state);return;}
        if(state.config.chess){const model=state.engine.getState(),offset=continuationSlots(state).length?2:1;let index=offset;if(model.chessMode!=='joined'){if(state.selection===index){state.engine.cycleMode();state.sync(true);return;}index++;}if(model.chessMode==='ai'){if(state.selection===index){state.engine.cycleDifficulty();state.sync(true);return;}index++;}if(model.wizardUnlocked&&state.selection===index){state.engine.cycleSet();state.sync(true);return;}}
        if(state.engine.cycleTheme&&state.selection===(continuationSlots(state).length?2:1)){state.engine.cycleTheme();state.sync(true);return;}
        prepareFreshSlot(state);
        // Duel has an interactive roster after the illustrated title. Stage
        // and hero selection remain free until the actual round starts.
        if(state.config.duel){state.duelChoosing=true;state.lastMenuKey='';state.sync(true);return;}
      }
      if(!startEngine(state))return;
      if(state.engine.getState().mode==='playing'||state.gameId==='underhold'&&state.engine.getState().mode==='map')checkpoint(state);
      break;
    }
    case 'paused':state.engine.setPaused(false);break;
    case 'upgrade':if(state.engine.chooseUpgrade(state.selection))checkpoint(state);break;
    case 'map':if(!state.engine.confirmMap?.())return;checkpoint(state);break;
    case 'won':if((state.engine.getState().campaignWon||state.engine.getState().mapAvailable)&&state.engine.returnToMap){state.engine.returnToMap();checkpoint(state);break;}
    case 'lost':if(state.config.duel&&state.engine.returnToTitle){checkpoint(state);state.pendingSoloSave=null;state.duelChoosing=false;state.engine.returnToTitle();break;}if(state.engine.getState().freeRestart){if(beginArcadeRecordRun(state,()=>state.engine.restart())===false)return;}else if(!startCredit(state,()=>state.engine.restart()))return;break;
    default:return;
  }
  state.sync(true);
  if(['title','lost','won'].includes(mode)&&state.engine.getState().mode==='playing')checkpoint(state);
}
function pauseOrStart(state){
  if(state.result?.payable)return buyResultCredit(state);
  const mode=state.engine?.getState()?.mode;
  if(mode==='title'||mode==='lost'||mode==='won'||mode==='map')return confirm(state);
  if(mode==='playing'||mode==='paused'){
    state.engine.setPaused(mode==='playing');state.sync(true);
  }
}
function setAction(state,source,held){
  if(!state.config.action)return;
  if(held){
    if(!state.actionHeld.has(source))state.pendingAction=true;
    state.actionHeld.add(source);
  }else state.actionHeld.delete(source);
  state.start.classList.toggle('cab-held',state.actionHeld.size>0);
}
function clearActions(state){state.pendingDuelAttack=null;if(state.duelTouch){state.duelTouch.attack=null;state.duelTouch.vector={x:0,y:0};}
  state.actionHeld.clear();state.secondaryHeld.clear();state.pendingAction=false;state.pendingDrop=false;state.pendingSecondary=false;state.pendingPointer=null;
  state.start.classList.remove('cab-held');
}
function clearMotion(state){
  clearActions(state);
  state.keys.clear();state.padVector={x:0,y:0};state.pointerVector={x:0,y:0};
  state.padDirection=0;state.pointerDirection=0;
  if(state.pointerId!=null&&state.joystick.hasPointerCapture?.(state.pointerId)){
    try{state.joystick.releasePointerCapture(state.pointerId);}catch{}
  }
  state.pointerId=null;updateJoystick(state,{x:0,y:0});
}
function checkpoint(state,finalize=false){
  if(!state.engine)return;
  const model=state.engine.getState(),runId=arcadeRecordRun(state,model.mode),completed=['won','lost'].includes(model.mode);
  // A shared versus round is never imported as a solo round. Preserve any prior solo save.
  if(state.config.versus&&(state.party?.count()||state.engine.getState().players>1)){
    if(['won','lost'].includes(model.mode)&&Array.isArray(model.playerScores)){
      recordArcadeScore(state.gameId,state.hero,model.playerScores[0]);recordArcadeCompletedRun(state.gameId,state.hero,model.playerScores[0],runId);
      const opponent=state.party?.versusOpponent?.();if(opponent){recordArcadeScore(state.gameId,opponent,model.playerScores[1]);recordArcadeCompletedRun(state.gameId,opponent,model.playerScores[1],runId);}
    }
    return;
  }
  if(model.mode!=='title'&&state.gameId!=='prize-claw')state.best=Math.max(state.best,recordArcadeScore(state.gameId,state.hero,model.score));
  else if(state.gameId==='prize-claw')state.best=Math.max(state.best,recordArcadeScore(state.gameId,state.hero,model.score));
  if(arcadeResultPending(state)&&!finalize)return;
  if(completed)recordArcadeCompletedRun(state.gameId,state.hero,model.score,runId,state.profileSlot??'legacy');
  if(state.gameId==='midnight-hunt'&&model.mode!=='title')recordMidnightSurvival(state.hero,model.time,runId,state.profileSlot??'legacy',completed);
  if(state.noCheckpoint||state.gameId==='crystal-stack'){state.saveStatus.textContent=saveNotice(state);return;}
  try{
    if(typeof state.engine.exportSave!=='function'){state.saveStatus.textContent='GOLD '+arcadeGold(state.hero)+' · BEST · LOCAL';return;}
    if(model.mode==='title')return;
    const exported=state.engine.exportSave(),snapshot=completed&&!state.config.single&&!arcadeResumable(state.gameId,exported)?null:exported;
    if(snapshot!=null||['won','lost'].includes(model.mode))state.saveOK=writeArcadeSave(state.gameId,state.hero,snapshot,state.profileSlot??'legacy',runId);
    if(state.saveOK&&state.profileSlot!=='legacy')rememberArcadeInitials(state.gameId,state.hero,state.profileSlot);
    if(state.saveStatus&&!state.creditDenied)state.saveStatus.textContent=state.saveOK?'GOLD '+arcadeGold(state.hero)+' · '+(completed&&!snapshot&&!state.config.single?'BEST · LOCAL':saveNotice(state)):'SAVE UNAVAILABLE';
  }catch{if(state.saveStatus)state.saveStatus.textContent='SAVE UNAVAILABLE';}
}
function newRun(state){
  if(state.engine.getState().mode!=='paused')return;
  const old=state.profileSlot,oldFull=state.noCheckpoint;prepareFreshSlot(state);
  if(!startCredit(state,()=>state.engine.restart())){state.profileSlot=old;state.noCheckpoint=oldFull;return;}state.sync(true);checkpoint(state);
}
function checkVisibility(state){
  if(!modalOpen(state))return;
  if(state.question)return;
  if(state.engine.getState()?.mode==='playing'){
    state.engine.setPaused(true);state.sync();
  }
  checkpoint(state);clearMotion(state);state.party?.clear();
}
function menuSignature(model){
  return model.mode+'|'+(model.mode==='upgrade'?(model.choices||[]).map(o=>o.id).join(',')+'|'+(model.rewardSource||'')+'|'+(model.pendingChestRewards||0)+'|'+(model.level||0):model.heroChoosing?'hero-select':'')+'|'+(model.titleStage||'')+'|'+(model.visualTheme||'')+'|'+(model.chessMode||'')+'|'+(model.chessDifficulty||'')+'|'+(model.wizardUnlocked||false);
}
function makeMenu(state,model){
  const {menu,screenAccess,dialog}=state;
  const gameTitle=state.gameId==='sky-squadron'?skyThemeTitle(model.visualTheme):state.config.title;
  state.resultActions=[];state.resultSelected=null;menu.replaceChildren();menu.style.pointerEvents='';menu.removeAttribute('aria-label');
  state.choiceButtons=[];state.selection=0;state.profileEditor=null;state.profileChangeIndex=-1;
  menu.hidden=model.mode==='playing'||model.mode==='map';
  menu.className='cab-screen-menu cab-mode-'+model.mode;
  screenAccess.textContent='';
  if(menu.hidden){
    // This is the only focusable game surface; tab still reaches the deck.
    state.canvas.focus({preventScroll:true});return;
  }
  if(state.result){mountArcadeResult(state,menu,{ack:()=>finishResult(state),insert:()=>buyResultCredit(state),end:()=>finishResult(state),device:state.ownerDevice,gameId:state.gameId});screenAccess.textContent=state.result.mode==='won'?'Victory. View final stats, then continue.':state.result.payable?'Game over. Select Continue for one gold or End Run.':'Game over. Return to title.';return;}
  if(model.mode==='upgrade'){
    menu.classList.add('cab-native-upgrade-menu');
    menu.setAttribute('aria-label',model.rewardSource==='chest'?'Treasure reward choices':'Level upgrade choices');
    for(const [i,choice] of (model.choices||[]).entries()){
      const select=index=>{state.selection=index;setHuntUpgradeSelection(state.engine,state.choiceButtons,index);};
      const b=makeHuntUpgradeHitTarget(choice,i,select,()=>confirm(state));
      state.choiceButtons.push(b);menu.append(b);
    }
    setHuntUpgradeSelection(state.engine,state.choiceButtons,0);
    selectedButton(state)?.focus({preventScroll:true});
    screenAccess.textContent=model.rewardSource==='chest'?'Treasure chest. Choose one reward.':'Level '+model.level+'. Choose one upgrade.';
    return;
  }
  // Keep the actual low-resolution attract, pause and results cards drawn
  // by the game. A transparent DOM hit target makes the pixel-art "Press
  // Start" action accessible without replacing the native Alpine artwork.
  if(model.mode==='title'){
    if(frontTitle(state,model)){
      menu.classList.add('cab-title-front');
      const slots=continuationSlots(state);
      if(state.profileEditing&&slots.length){
        state.profileEditor=showArcadeProfileEditor({container:menu,gameId:state.gameId,hero:state.hero,current:slots[0],purpose:'continue',allowedSlots:slots,onChoose:slot=>{
          const save=readArcadeSave(state.gameId,state.hero,slot);
          if(!arcadeResumable(state.gameId,save,state.engine.validateSave))return false;
          const previous=state.profileSlot,previousFull=state.noCheckpoint;state.profileSlot=slot;state.noCheckpoint=false;
          if(!restoreCheckpoint(state,save)){state.profileSlot=previous;state.noCheckpoint=previousFull;return false;}
          state.profileEditing=false;state.pendingSoloSave=null;if(state.engine.getState().mode==='paused')state.engine.setPaused(false);
          state.lastMenuKey='';state.sync(true);checkpoint(state);return true;
        },onBack:()=>{state.profileEditing=false;state.lastMenuKey='';state.sync(true);}});
        screenAccess.textContent='Choose three letters for an existing save belonging to this player and this game.';return;
      }
      state.profileEditing=false;
      const choices=element('div','cab-front-choices');
      const labels=state.gameId==='crystal-stack'?['New Game','How to Play']:slots.length?['New Game','Continue']:['New Game'];
      if(state.config.chess){if(model.chessMode!=='joined')labels.push('Mode: '+(model.chessMode==='hotseat'?'Local 2P / Hotseat':'Solo vs '+model.chessRival));if(model.chessMode==='ai')labels.push('Difficulty: '+model.chessDifficulty);if(model.wizardUnlocked)labels.push('Set: '+(model.visualTheme==='wizard'?'Wizard’s Chess':'Standard Chess'));choices.classList.add('cab-themed-choices');}
      if(state.engine.cycleTheme){labels.push('Skin: '+(state.gameId==='wildbound-rally'?(model.visualTheme==='brooms'?'Wildbound Broomstick Rally':'Wildbound Rally'):(model.visualTheme==='dragons'?'Dragon Riders':'Sky Squadron')));choices.classList.add('cab-themed-choices');}
      for(const [i,label] of labels.entries()){
        const isTheme=!!state.engine.cycleTheme&&i===labels.length-1||state.config.chess&&(label.startsWith('Mode:')||label.startsWith('Difficulty:')||label.startsWith('Set:'));
        const b=button(isTheme?'cab-theme-choice':'cab-start-choice cab-front-choice',label,label+' '+gameTitle,()=>{state.selection=i;confirm(state);});
        b.classList.toggle('cab-selected',i===0);b.setAttribute('aria-current',String(i===0));
        b.addEventListener('focus',()=>{state.selection=i;state.choiceButtons.forEach((v,k)=>{v.classList.toggle('cab-selected',i===k);v.setAttribute('aria-current',String(i===k));});});
        state.choiceButtons.push(b);choices.append(b);
      }
      menu.append(choices);selectedButton(state)?.focus({preventScroll:true});screenAccess.textContent=slots.length?'New Game selected. Continue opens a save-code selector.':'New Game selected.';return;
    }
    if(state.config.duel){menu.style.pointerEvents='none';screenAccess.textContent='Select either fighter, then stage and Start New. Continue saved match is a separate choice.';return;}
    menu.append(element('h2','cab-sr-only',gameTitle.toUpperCase()));
    menu.append(button('cab-menu-confirm',model.startLabel||(model.heroChoosing?'BEGIN':'PLAY'),model.startLabel||(model.heroChoosing?'Begin adventure with selected hero':'Start '+gameTitle),()=>confirm(state)));

  }else if(model.mode==='paused'){
    menu.append(element('h2','cab-sr-only','PAUSED'));
    menu.append(button('cab-menu-confirm','RESUME','Resume '+gameTitle,()=>confirm(state)));
    if(supportsCheckpoint(state))menu.append(button('cab-new-run','X · NEW RUN','Start a new run (keep any previous checkpoint)',()=>newRun(state)));
  }else if(model.mode==='won'||model.mode==='lost'){
    mountArcadeTerminal(state,menu,{gameId:state.gameId,model,ack:()=>confirm(state,true),device:state.ownerDevice,legacyClass:'cab-menu-confirm',secondary:state.gameId==='wildbound-rally'?()=>{state.engine.returnToTitle?.();state.sync(true);}:null});
  }
  menu.querySelector('button')?.focus({preventScroll:true});
  dialog.setAttribute('aria-label','Felix’s Arcade — '+gameTitle);
  screenAccess.textContent=model.resultTitle&&['won','lost'].includes(model.mode)?model.resultTitle+'. '+model.resultAction:model.mode==='lost'?'Game over.':model.mode==='won'?'You won.':model.mode==='title'?'Press Start to play '+gameTitle+'.':'Game paused.';
}
function setupInput(state){
  const {dialog,joystick,abort}=state,signal=abort.signal;
  function inputKey(e){
    if(e.defaultPrevented||!modalOpen(state))return;
    if(state.ownerDevice!=='keyboard'&&state.party?.routeKey(e))return;
    if(e.code==='Escape'||e.code==='Backspace'){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat&&state.profileEditor?.back())return;
      if(arcadeResultActions(state).length>1){if(!e.repeat)selectArcadeResultAction(state,0,{last:true,focus:true});return;}
      if(!e.repeat)closeCabinet(state,'keyboard-exit');
      return;
    }
    // Pad-owned cabinet never steals the partner's keyboard. Mouse/taps are
    // deliberate cabinet controls; Escape remains an emergency exit.
    if(state.ownerDevice!=='keyboard')return;
    if(arcadeResultActions(state).length){const move=FELIX_ARCADE_MOVE_KEYS[e.code];if(move||['KeyP','Enter','Space','KeyZ','KeyX'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat){if(move)selectArcadeResultAction(state,move[1]||move[0],{focus:true});else if(e.code==='KeyX'&&arcadeResultActions(state).length>1)selectArcadeResultAction(state,0,{last:true,focus:true});else if(e.code!=='KeyX')activateArcadeResultAction(state);}return;}}
    const move=FELIX_ARCADE_MOVE_KEYS[e.code],mode=state.engine.getState()?.mode;
    if(['won','lost'].includes(mode)&&e.target?.classList?.contains('cab-result-secondary')&&['Enter','Space'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat)e.target.click();return;}
    if(state.profileEditor&&mode==='title'&&/^Key[A-Z]$/.test(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat)state.profileEditor.type(e.code.slice(3));return;}
    if(state.config.duel&&!frontTitle(state)){const attack=duelControlButtons(duelScheme(state),WILDS_DUEL_ATTACKS).find(a=>a.key===e.code);if(mode==='playing'&&attack){e.preventDefault();e.stopPropagation();if(!e.repeat)state.pendingDuelAttack=attack.id;return;}if(mode==='title'&&e.code==='KeyT'){e.preventDefault();e.stopPropagation();if(!e.repeat)toggleDuelScheme(state);return;}if(mode==='title'&&e.code==='KeyX'){e.preventDefault();e.stopPropagation();if(!e.repeat){state.engine.cycleStage();state.sync(true);}return;}if(mode==='title'&&['KeyV','KeyC'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat){if(e.code==='KeyV')continueDuel(state);else{state.duelSelectSide=state.duelSelectSide?0:1;state.sync(true);}}return;}}
    if(move){
      e.preventDefault();e.stopPropagation();
      if(mode==='upgrade'||frontTitle(state)){
        if(!e.repeat)navigateMenu(state,move[1]||move[0],{x:move[0],y:move[1]});
      }else if(mode==='playing'||mode==='map'||(mode==='title'&&(state.config.versus||state.config.titleSelect)))state.keys.add(e.code);
      return;
    }
    if(state.config.hardDrop&&e.code==='Space'&&mode==='playing'){e.preventDefault();e.stopPropagation();if(!e.repeat)state.pendingDrop=true;return;}
    if(['Enter','KeyZ','Space'].includes(e.code)){
      if(state.profileEditor&&['Enter','Space'].includes(e.code)&&!e.repeat&&state.profileEditor.keyboardNext(e.code==='Enter')){e.preventDefault();e.stopPropagation();return;}
      if(mode!=='playing'&&e.target?.matches?.('button')&&['Enter','Space'].includes(e.code)&&!state.menu.contains(e.target))return;
      e.preventDefault();e.stopPropagation();
      if(mode==='playing'&&state.config.action){if(!e.repeat){if(state.config.duel)state.pendingDuelAttack=duelScheme(state)==='modern'?'modernLight':'lightKick';else setAction(state,e.code,true);}return;}
      if(!e.repeat){
        if((mode==='upgrade'||frontTitle(state))&&state.choiceButtons.includes(e.target))state.selection=state.choiceButtons.indexOf(e.target);
        confirm(state);
      }
    }else if(e.code==='KeyX'&&mode==='paused'&&supportsCheckpoint(state)){e.preventDefault();e.stopPropagation();if(!e.repeat)newRun(state);
    }else if(e.code==='KeyX'&&state.config.secondary&&(mode==='playing'||state.config.titleSelect&&!frontTitle(state)&&['title','won','lost'].includes(mode))){
      e.preventDefault();e.stopPropagation();if(!e.repeat){if(state.config.titleSelect&&['won','lost'].includes(mode)){state.engine.returnToTitle?.();state.sync(true);}else{state.pendingSecondary=true;if(state.config.secondaryHeld)state.secondaryHeld.add('KeyX');}}
    }else if(e.code==='KeyP'){
      e.preventDefault();e.stopPropagation();if(!e.repeat)pauseOrStart(state);
    }
  }
  state.canvas.addEventListener('click',e=>{
    const mode=state.engine.getState()?.mode;
    if(mode==='map'&&state.engine.mapAt){const r=state.canvas.getBoundingClientRect();if(r.width&&r.height&&state.engine.mapAt((e.clientX-r.left)*384/r.width,(e.clientY-r.top)*216/r.height)){state.sync(true);checkpoint(state);}return;}
    if(mode==='title'&&state.config.duel&&!frontTitle(state)){const r=state.canvas.getBoundingClientRect();if(state.engine.selectFighterAt((e.clientX-r.left)*384/r.width,(e.clientY-r.top)*216/r.height,state.duelSelectSide||0))state.sync(true);return;}
    if(mode==='title'&&state.engine.getState().heroChoosing&&state.engine.selectHeroAt){const r=state.canvas.getBoundingClientRect();if(r.width&&r.height&&state.engine.selectHeroAt((e.clientX-r.left)*384/r.width,(e.clientY-r.top)*216/r.height)){state.sync(true);return;}}if(['title','paused','lost','won'].includes(mode)){if(!state.profileEditing)confirm(state);return;}
    if(mode==='playing'&&state.config.canvasPointer){
      const r=state.canvas.getBoundingClientRect();
      if(!r.width||!r.height)return;
      state.pendingPointer={pointerX:Math.max(0,Math.min(383,(e.clientX-r.left)*384/r.width)),pointerY:Math.max(0,Math.min(215,(e.clientY-r.top)*216/r.height)),pointerTap:true};
    }
  },{signal});
  dialog.addEventListener('keydown',inputKey,{signal});
  dialog.addEventListener('keyup',e=>{
    if(state.ownerDevice!=='keyboard'&&state.party?.routeKey(e,true))return;
    if(e.code==='KeyX')state.secondaryHeld.delete('KeyX');
    if(['Enter','KeyZ','Space'].includes(e.code)&&state.config.action){setAction(state,e.code,false);if(state.ownerDevice==='keyboard')e.stopPropagation();}
    if(FELIX_ARCADE_MOVE_KEYS[e.code]){
      state.keys.delete(e.code);if(state.ownerDevice==='keyboard')e.stopPropagation();
    }
  },{signal});
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeCabinet(state,'cancel');},{signal});
  function movePointer(e){
    if(e.pointerId!==state.pointerId)return;
    e.preventDefault();
    const vector=cabinetJoystickVector(e.clientX,e.clientY,joystick.getBoundingClientRect());
    state.pointerVector=vector;updateJoystick(state,ownInputs(state));
    if(state.engine.getState()?.mode==='upgrade'||frontTitle(state)){
      const direction=cabinetMenuDirection(vector);
      if(direction&&direction!==state.pointerDirection)navigateMenu(state,direction,vector);
      state.pointerDirection=direction;
    }
  }
  joystick.addEventListener('pointerdown',e=>{
    if(state.pointerId!=null||e.button!==0)return;
    e.preventDefault();e.stopPropagation();
    state.pointerId=e.pointerId;
    try{joystick.setPointerCapture(e.pointerId);}catch{}
    // Preserve the current screen focus when steering via touch; the game
    // cannot receive a second native keyboard action from the pointer.
    movePointer(e);
  },{signal});
  joystick.addEventListener('pointermove',movePointer,{signal});
  const releasePointer=e=>{
    if(state.pointerId!==e.pointerId)return;
    state.pointerId=null;state.pointerDirection=0;state.pointerVector={x:0,y:0};
    try{if(joystick.hasPointerCapture(e.pointerId))joystick.releasePointerCapture(e.pointerId);}catch{}
    updateJoystick(state,ownInputs(state));
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(event,releasePointer,{signal});
  // Pointer capture keeps a held fire button active until its exact release,
  // including when the finger drifts off the deck. Pointer presses in title
  // are left to the native button click; do not shoot accidentally on start.
  if(state.config.secondaryHeld&&state.secondary){
    const release=e=>state.secondaryHeld.delete('pointer:'+e.pointerId);
    state.secondary.addEventListener('pointerdown',e=>{if(state.engine.getState().mode==='playing'){e.preventDefault();try{state.secondary.setPointerCapture(e.pointerId);}catch{}state.secondaryHeld.add('pointer:'+e.pointerId);state.pendingSecondary=true;}},{signal});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])state.secondary.addEventListener(event,release,{signal});
  }
  if(state.config.action){
    const release=e=>setAction(state,'pointer:'+e.pointerId,false);
    state.start.addEventListener('pointerdown',e=>{
      if(e.button!==0||state.engine.getState().mode!=='playing')return;
      e.preventDefault();e.stopPropagation();
      try{state.start.setPointerCapture(e.pointerId);}catch{}
      setAction(state,'pointer:'+e.pointerId,true);
    },{signal});
    for(const evt of ['pointerup','pointercancel','lostpointercapture'])state.start.addEventListener(evt,release,{signal});
  }
  globalThis.addEventListener?.('blur',()=>checkVisibility(state),{signal});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')checkVisibility(state);},{signal});
  globalThis.addEventListener?.('pagehide',()=>{checkpoint(state,true);state.party?.checkpoint?.(true);},{signal});
  dialog.acceptsFelixArcadePad=index=>!!state.party?.hasPad(index);
  dialog.stepFelixArcadeController=(pad,previous=[],mapping={confirm:0,back:1})=>{
    if(!modalOpen(state))return false;
    if(state.question)return state.question.routePad(pad,previous,mapping);
    if(state.ownerDevice!=='pad:'+pad.index)return !!state.party?.routePad(pad,previous,mapping);
    const edge=index=>!!pad.buttons[index]?.pressed&&!previous[index];
    const vector=cabinetPadVector(pad);
    if(state.padNeedsRelease){
      // The interact button which opened the cabinet is not a coin press.
      // Prevent held menu buttons and drift from becoming a phantom start.
      if(!pad.buttons.some(b=>b.pressed)&&Math.hypot(vector.x,vector.y)<.24)state.padNeedsRelease=false;
      else return true;
    }
    state.padVector=vector;
    const mode=state.engine.getState()?.mode;
    if(state.config.duel&&mode==='playing'){if(edge(mapping.back??1)||edge(8)){closeCabinet(state,'controller-exit');return true;}if(edge(9)){pauseOrStart(state);return true;}const attack=duelControlButtons(duelScheme(state),WILDS_DUEL_ATTACKS,mapping).find(a=>edge(a.pad));if(attack)state.pendingDuelAttack=attack.id;updateJoystick(state,ownInputs(state));return true;}
    if(arcadeResultActions(state).length){const dir=cabinetMenuDirection(vector);if(dir&&dir!==state.padDirection)selectArcadeResultAction(state,dir,{focus:true});state.padDirection=dir;
      if(edge(mapping.back??1)){if(arcadeResultActions(state).length>1)selectArcadeResultAction(state,0,{last:true,focus:true});else closeCabinet(state,'controller-exit');return true;}
      if(edge(mapping.confirm??0)||edge(9)||edge(8))activateArcadeResultAction(state);return true;}
    if(edge(mapping.back??1)||state.config.duel&&edge(8)){if(state.profileEditor?.back())return true;closeCabinet(state,'controller-exit');return true;}
    if(state.config.duel&&mode==='title'&&!frontTitle(state)&&edge(2)){state.engine.cycleStage();state.sync(true);return true;}
    if(state.config.duel&&mode==='title'&&!frontTitle(state)&&edge(3)){continueDuel(state);return true;}
    if(state.config.duel&&mode==='title'&&!frontTitle(state)&&edge(7)){toggleDuelScheme(state);return true;}
    if(state.config.duel&&mode==='title'&&!frontTitle(state)&&edge(4)){state.duelSelectSide=state.duelSelectSide?0:1;state.sync(true);return true;}
    if(state.result)return true;
    if(edge(9)){pauseOrStart(state);return true;}
    if(mode==='upgrade'||frontTitle(state)){
      const dir=cabinetMenuDirection(vector);
      if(dir&&dir!==state.padDirection)navigateMenu(state,dir,vector);
      state.padDirection=dir;
    }
    const confirmIndex=mapping.confirm??0;
    if(mode==='playing'){
      setAction(state,'pad',!!pad.buttons[confirmIndex]?.pressed);
      if(state.config.hardDrop&&edge(3))state.pendingDrop=true;
      // X is button index 2 on standard browser gamepads.
      if(state.config.secondary&&edge(2))state.pendingSecondary=true;
      if(state.config.secondaryHeld){if(pad.buttons[2]?.pressed)state.secondaryHeld.add('pad');else state.secondaryHeld.delete('pad');}
    }else {if(mode==='paused'&&edge(2)&&supportsCheckpoint(state)){newRun(state);return true;}if(state.config.titleSelect&&!frontTitle(state)&&edge(2)){if(mode==='title')state.pendingSecondary=true;else if(['won','lost'].includes(mode)){state.engine.returnToTitle?.();state.sync(true);}}if(edge(confirmIndex))confirm(state);}

    updateJoystick(state,ownInputs(state));
    return true;
  };
}

export function openFelixArcadeCabinet({game,playerId,controllerIndex,onClose,seed,gameId='midnight-hunt'}={}){
  if(typeof document==='undefined'||!game||game.phase!=='play'||isFelixArcadeOpen(playerId)||blockingArcadeDialog()||(!arcadeManaged(game)&&isFelixArcadeOpen())||[...cabinets].some(s=>s.world===game&&s.gameId===gameId))return false;
  const config=GAMES[gameId];if(!config)return false;
  const hero=expeditionPlayers(game).find(p=>p.id===playerId);
  if(!hero||hero.hp<=0||hero.spectator||hero.device?.startsWith('net:'))return false;
  const ownerDevice=hero.device||'keyboard';
  if(controllerIndex!=null&&ownerDevice!=='pad:'+controllerIndex)return false;
  const dialog=element('dialog','wb-felix-arcade-cabinet');prepareArcadeWindow(dialog,game,FELIX_ARCADE_DIALOG,playerId);
  dialog.dataset.ownerDevice=ownerDevice;dialog.dataset.game=gameId;dialog.dataset.action=String(!!config.action);dialog.dataset.secondary=String(!!config.secondary);
  dialog.setAttribute('aria-labelledby',dialog.id+'-title');
  const shell=element('div','cab-shell');
  const marquee=element('header','cab-marquee');
  const strip=element('span','cab-marquee-stripe');
  const brand=element('div','cab-brand');
  brand.append(element('span','cab-marquee-brand','FELIX’S ARCADE  ·  WILDBOUND'),element('strong','cab-marquee-name',config.title.toUpperCase()));
  brand.id=dialog.id+'-title';
  const display=element('div','cab-serial');
  display.append(element('span','cab-serial-light'),element('small','','NO. '+config.serial));
  marquee.append(strip,brand,display);
  const marqueeArt=mountArcadeMarquee(marquee,gameId);

  const bezel=element('div','cab-bezel');
  const frame=element('div','cab-tube-frame');
  const crt=element('div','cab-crt');
  const canvas=element('canvas','cab-game-screen');canvas.width=384;canvas.height=216;canvas.tabIndex=0;
  canvas.setAttribute('aria-label',config.title+' screen. Move with WASD, arrow keys, controller stick or joystick.');
  const glass=element('span','cab-glass');
  const menu=element('div','cab-screen-menu');menu.hidden=true;
  crt.append(canvas,glass,menu);frame.append(crt);bezel.append(frame);

  const deck=element('div','cab-control-deck');
  const left=element('div','cab-joystick-column');
  const joystick=element('div','cab-joystick');
  joystick.setAttribute('role','group');joystick.setAttribute('aria-label','Arcade joystick. Drag toward a direction to move.');
  const base=element('span','cab-stick-base'),stem=element('span','cab-stick-stem'),knob=element('span','cab-stick-knob');
  joystick.append(base,stem,knob);
  for(const [text,dir] of [['▲','north'],['▼','south'],['◀','west'],['▶','east']]){
    const arrow=element('span','cab-stick-arrow '+dir,text);arrow.setAttribute('aria-hidden','true');joystick.append(arrow);
  }
  left.append(joystick,element('span','cab-control-caption',config.move));

  const center=element('div','cab-coin-column');
  const coin=button('cab-coin','', 'One gold per credit; pause or start',()=>pauseOrStart(state));
  coin.append(element('span','cab-coin-light',config.single?'1G / DROP':'1 GOLD'));
  center.append(coin,element('span','cab-control-caption','COIN / PAUSE'));

  const right=element('div','cab-face-buttons');
  const startCol=element('div','cab-face-column cab-face-start-column'),exitCol=element('div','cab-face-column cab-face-exit-column');
  const start=button('cab-face cab-start',handheldPadText('A',ownerDevice),'Start or select',e=>{
    if(state.engine.getState().mode==='playing'&&config.action){
      if(e?.detail===0)state.pendingAction=true;
    }else confirm(state);
  });
  const exit=button('cab-face cab-exit','B','Exit cabinet',()=>closeCabinet(state,'cabinet-exit'));
  const actionCaption=element('span','cab-control-caption','START / OK');startCol.append(start,actionCaption);
  exitCol.append(exit,element('span','cab-control-caption','EXIT'));
  right.append(startCol);
  let secondary=null,secondaryCaption=null;
  if(config.secondary){
    const column=element('div','cab-face-column cab-face-secondary-column');
    secondary=button('cab-face cab-secondary',handheldPadText('X',ownerDevice),config.secondaryHelp||config.secondary,e=>{if(state.result)return;const mode=state.engine.getState().mode;if(mode==='playing'&&config.secondaryHeld&&e.detail!==0)return;if(config.titleSelect&&['won','lost'].includes(mode)){state.engine.returnToTitle?.();state.sync(true);}else if(mode==='playing'||mode==='title'&&config.titleSelect&&!frontTitle(state))state.pendingSecondary=true;});
    secondaryCaption=element('span','cab-control-caption',config.secondary);column.append(secondary,secondaryCaption);right.append(column);
  }
  let dropButton=null;
  if(config.hardDrop){const column=element('div','cab-face-column');dropButton=button('cab-face cab-hard-drop','Y','Hard drop',()=>{if(state.engine.getState().mode==='playing')state.pendingDrop=true;});column.append(dropButton,element('span','cab-control-caption','DROP'));right.append(column);}
  right.append(exitCol);deck.append(left,center,right);
  let duelControls=null,duelTouchDeck=null,duelTouchToggle=null,duelPickToggle=null,duelContinue=null,duelSchemeToggle=null;
  if(config.duel){
    const makeAttacks=(side)=>{const grid=element('div','cab-duel-attacks');grid.dataset.side=String(side);
      for(const [scheme,buttons]of [['classic',WILDS_DUEL_ATTACKS],['modern',WILDS_DUEL_MODERN]])for(const a of buttons){
       const invoke=()=>{if(state.engine.getState().mode!=='playing'||duelScheme(state,side)!==scheme)return;if(side===0)state.pendingDuelAttack=a.id;else state.duelTouch.attack=a.id;};
       const b=button('cab-duel-attack',a.label,a.name,e=>{if(!e?.detail)invoke();});
       // Activate on pointer-down for touch responsiveness; keyboard and
       // assistive click retain accessible activation (no double input).
       b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();invoke();});b.dataset.attack=a.id;b.dataset.side=String(side);b.dataset.scheme=scheme;b.dataset.label=a.label;b.dataset.key=a.key;grid.append(b);}
      return grid;};
    duelControls=makeAttacks(0);right.append(duelControls);
    duelTouchToggle=button('cab-duel-option','2P TOUCH','Enable second touch player',()=>{if(state.engine.getState().mode!=='title'||state.party?.count())return;state.duelTouch.enabled=!state.duelTouch.enabled;state.engine.setPlayerCount(state.duelTouch.enabled?2:1);state.duelSelectSide=state.duelTouch.enabled?1:0;state.sync(true);});
    duelPickToggle=button('cab-duel-option','SELECT P2 / CPU','Choose which fighter to select by tapping',()=>{state.duelSelectSide=state.duelSelectSide?0:1;state.sync(true);});
    duelSchemeToggle=button('cab-duel-option','MODERN','Toggle Modern / Classic for selected fighter side',()=>toggleDuelScheme(state));
    const stageToggle=button('cab-duel-option','STAGE','Cycle stage',()=>{state.engine.cycleStage();state.sync(true);});
    duelContinue=button('cab-duel-option','CONTINUE','Continue saved solo match without spending gold',()=>continueDuel(state));duelContinue.hidden=true;
    const titleTools=element('div','cab-duel-title-tools');titleTools.append(duelTouchToggle,duelPickToggle,duelSchemeToggle,stageToggle,duelContinue);center.append(titleTools);
    duelTouchDeck=element('div','cab-duel-touch2');const p2Stick=element('div','cab-duel-stick','P2 ↔');p2Stick.setAttribute('role','group');p2Stick.setAttribute('aria-label','Player two movement');let id=null;
    const move=e=>{if(id!==e.pointerId)return;e.preventDefault();state.duelTouch.vector=cabinetJoystickVector(e.clientX,e.clientY,p2Stick.getBoundingClientRect());paintCabinetStick(p2Stick,state.duelTouch.vector);};
    p2Stick.addEventListener('pointerdown',e=>{if(id!=null)return;id=e.pointerId;try{p2Stick.setPointerCapture(id);}catch{}move(e);});p2Stick.addEventListener('pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])p2Stick.addEventListener(type,e=>{if(e.pointerId===id){id=null;state.duelTouch.vector={x:0,y:0};paintCabinetStick(p2Stick,state.duelTouch.vector);}});
    duelTouchDeck.append(p2Stick,makeAttacks(1));deck.append(duelTouchDeck);
  }

  const footer=element('footer','cab-footer');
  const hint=element('span','cab-hint','WASD / arrows · Enter · P · Esc');
  const high=element('strong','cab-high','BEST '+labelScore(readArcadeBest(gameId,hero)));
  const leg=element('span','cab-footer-badge','1 PLAYER');
  const saveStatus=element('span','cab-save-status','GOLD '+arcadeGold(hero));saveStatus.setAttribute('aria-label','Local character save status');
  footer.append(leg,hint,high,saveStatus);
  const screenAccess=element('p','cab-sr-only');screenAccess.setAttribute('aria-live','polite');
  const invites=element('div','cab-invites');invites.hidden=true;
  const stage=element('div','cab-race-stage');const primaryBoard=element('section','cab-primary-board');const ownerHeader=element('header','cab-party-header cab-owner-header');ownerHeader.append(element('strong','',hero.name||'Player '+hero.id));const ownerScore=element('span','cab-party-score','SCORE 0');ownerHeader.append(ownerScore);primaryBoard.append(ownerHeader,bezel);stage.append(primaryBoard);
  // Frontier's native 384x216 command strip remains the controller/desktop
  // surface. Phone portrait gets generous accessible mirrors of the exact
  // same canvas commands, not a second game or a separate state machine.
  let frontierTouch=null;
  if(gameId==='legendary-frontier'){
    frontierTouch=element('section','cab-frontier-touch');frontierTouch.setAttribute('aria-label','Legendary Frontier touch orders');
    const add=(row,label,aria,x,y)=>{const b=button('cab-frontier-touch-button',label,aria,()=>{if(state.engine.getState().mode!=='playing')return;state.pendingPointer={pointerX:x,pointerY:y,pointerTap:true};});row.append(b);return b;};
    const lanes=element('div','cab-frontier-lanes');for(let i=0;i<3;i++){const b=add(lanes,'Lane '+(i+1),'Set recruitment lane '+(i+1),45,67+42*i);b.dataset.frontierLane=String(i);}frontierTouch.append(lanes);
    const commands=element('div','cab-frontier-orders');for(const [i,label] of ['One','Same Type','All','Advance','Hold','Retreat','Spread','Power'].entries()){const b=add(commands,label,'Order: '+label,24+48*i,175);b.dataset.frontierOrder=String(i);}frontierTouch.append(commands);
    const recruits=element('div','cab-frontier-recruits');for(const [i,label] of ['Vanguard 25','Guard 42','Bow 38','Mage 65','Miner 24'].entries())add(recruits,label,'Recruit '+label+' gems',39+76*i,199);frontierTouch.append(recruits);
  }
  shell.append(marquee,invites,stage);if(frontierTouch)shell.append(frontierTouch);shell.append(deck,footer,screenAccess);dialog.append(shell);
  document.body.append(dialog);
  const previousFocus=document.activeElement;
  const state={
    world:game,hero,room:expeditionRoom(game,hero),reality:expeditionReality(game,hero),ownerDevice,
    dialog,canvas,menu,screenAccess,joystick,coin,start,secondary,exit,hint,high,saveStatus,marquee,marqueeArt,controlDeck:deck,saveClock:0,saveOK:true,onClose,previousFocus,config,gameId,actionCaption,actionHeld:new Set(),secondaryHeld:new Set(),pendingAction:false,pendingDrop:false,pendingSecondary:false,pendingPointer:null,pendingDuelAttack:null,duelTouch:config.duel?{enabled:false,attack:null,vector:{x:0,y:0}}:null,duelSelectSide:0,
    keys:new Set(),padVector:{x:0,y:0},pointerVector:{x:0,y:0},padDirection:0,pointerDirection:0,pointerId:null,
    padNeedsRelease:ownerDevice.startsWith('pad:'),choiceButtons:[],selection:0,abort:new AbortController(),
    lastMenuKey:'',titleTime:0,duelChoosing:false,profileSlot:'legacy',best:readArcadeBest(gameId,hero),closed:false,engine:null,
  };
  cabinets.add(state);state.unregister=registerArcadeView({world:game,dialog,ownsPlayer:id=>id===hero.id||state.party?.hasPlayer(id),ownsDevice:device=>device===state.ownerDevice||state.party?.hasDevice(device)});
  state.finish=reason=>{
    if(state.closed)return;state.closed=true;state.question?.close();state.question=null;
    cabinets.delete(state);state.unregister?.();
    checkpoint(state,true);clearMotion(state);state.party?.dispose();state.abort.abort();if(state.gameId==='midnight-hunt')stopMidnightEffects();if(state.gameId==='frog-crossing')stopFrogEffects();if(state.gameId==='wilds-duel')stopDuelEffects();if(state.gameId==='star-runner')stopStarEffects();if(state.gameId==='burrow-blitz')stopBurrowEffects();
    state.engine?.dispose?.();
    hero.consumeInput=true;hero.interactUsed=true;hero.moving=false;hero.charge=0;
    hero.previousInput={};
    try{state.onClose?.(reason);}finally{
      // Never focus an old interact prompt once another native modal owns the
      // keyboard. Removing a modal naturally returns native dialog focus.
      if(previousFocus?.isConnected&&previousFocus!==document.body&&!document.querySelector('dialog[open]'))previousFocus.focus?.({preventScroll:true});
    }
  };
  state.sync=(force=false)=>{
    if(state.closed||!state.engine)return;
    const model=state.engine.getState();if(!model)return;
    const priorResult=state.result;observeArcadeResult(state,gameId,model,state.engine);if(state.result&&state.result!==priorResult){state.padNeedsRelease=state.ownerDevice.startsWith('pad:');clearMotion(state);}
    if(gameId==='sky-squadron'&&state.lastSkyTitle!==model.visualTheme){state.lastSkyTitle=model.visualTheme;const title=skyThemeTitle(model.visualTheme);brand.querySelector('.cab-marquee-name').textContent=title.toUpperCase();dialog.setAttribute('aria-label','Felix’s Arcade - '+title);canvas.setAttribute('aria-label',title+' screen.');updateArcadeMarquee(state,model.visualTheme);}
    if(config.chess){dialog.dataset.chessTurn=model.turn;dialog.dataset.chessMode=model.chessMode;canvas.setAttribute('aria-label','Chess. '+(model.turn==='b'?'Black':'White')+' to move. '+(model.check?' Check.':''));}
    if(gameId==='ghost-maze'&&state.lastAccessibleLives!==model.lives){state.lastAccessibleLives=model.lives;canvas.setAttribute('aria-label',config.title+' screen. '+model.lives+' lives remaining. Arrows or joystick move; X toggles hedge height.');}
    if(frontierTouch){dialog.dataset.frontierPhase=model.phase;for(const b of frontierTouch.querySelectorAll('[data-frontier-lane]'))b.setAttribute('aria-pressed',String(Number(b.dataset.frontierLane)===model.lane));for(const b of frontierTouch.querySelectorAll('[data-frontier-order]'))if(Number(b.dataset.frontierOrder)<3)b.setAttribute('aria-pressed',String(['one','type','all'][Number(b.dataset.frontierOrder)]===model.scope));}
    dialog.dataset.phase=model.mode;dialog.dataset.frontTitle=String(frontTitle(state,model));if(model.heroClass){dialog.dataset.heroClass=model.heroClass;dialog.dataset.heroChoosing=String(!!model.heroChoosing);}
    if(gameId==='wildbound-rally'){brand.querySelector('.cab-marquee-name').textContent=model.title;if(dialog.dataset.rallySkin!==model.visualTheme)updateArcadeMarquee(state,model.visualTheme);dialog.dataset.rallySkin=model.visualTheme;dialog.dataset.rallyStage=model.titleStage||'';dialog.dataset.countdown=String(Math.ceil((model.countdown||0)*10)/10);dialog.dataset.speed=String(Math.floor(model.speed||0));
        const pad=ownerDevice.startsWith('pad:'),ride=model.visualTheme==='brooms'?'BROOM':'CAR';const accessKey=model.visualTheme+'|'+model.titleStage+'|'+model.carName;if(state.lastAccessibleRally!==accessKey){state.lastAccessibleRally=accessKey;canvas.setAttribute('aria-label',model.title+' screen. '+(model.titleStage==='garage'?model.carName+' selected. ':'')+'Move with WASD, arrow keys, controller stick or joystick.');}hint.textContent=model.mode==='title'&&model.titleStage==='intro'?'A / Z / TAP START NEW RACE':model.mode==='title'&&model.titleStage==='format'?'LEFT / RIGHT FORMAT / A CONTINUE':model.mode==='title'?(pad?'STICK/D-PAD '+ride+' · X COURSE · A RACE':'ARROWS '+ride+' · X COURSE · Z RACE'):['won','lost'].includes(model.mode)?('A '+(model.resultAction||'RACE AGAIN')+' · X GARAGE'):(pad?'STICK STEER · A GAS · X BRAKE/REVERSE':'ARROWS STEER · Z GAS · X BRAKE/REVERSE');
      }
    const score=Math.max(model.highScore||0,model.score||0);
    if((model.mode==='lost'||model.mode==='won')&&score>state.best&&!state.config.versus)state.best=recordArcadeScore(state.gameId,state.hero,model.score);
    const best='BEST '+labelScore(Math.max(state.best,model.highScore||0));
    if(high.textContent!==best)high.textContent=best;ownerScore.textContent='SCORE '+(model.score||0);
    const key=menuSignature(model)+'|'+frontTitle(state,model);
    if(key!==state.lastMenuKey){
      state.lastMenuKey=key;
      if(['won','lost'].includes(model.mode)&&!['won','lost'].includes(state.previousMenuMode))state.padNeedsRelease=state.ownerDevice.startsWith('pad:');state.previousMenuMode=model.mode;
      state.padDirection=0;state.pointerDirection=0;
      // Movement may resume in the next frame only after a fresh direction
      // in keyboard/touch; a stick remains physically held by its owner.
      state.keys.clear();clearActions(state);
      makeMenu(state,model);
      if(['paused','upgrade','won','lost','map'].includes(model.mode))checkpoint(state);
    }
    const canSelect=['title','upgrade','paused','won','lost','map'].includes(model.mode);if(model.mode==='map')screenAccess.textContent='Journey map. '+model.mapStageName+'. '+model.mapStory+(state.gameId==='underhold'&&model.mapCanEnter===false?'. Select the current target to enter.':'. Move direction and press A to enter.');
    start.disabled=!canSelect&&!config.action;
    const playing=model.mode==='playing';
    if(dropButton)dropButton.disabled=!playing;
    if(config.duel){dialog.dataset.duelP1Attack=model.attackKinds?.[0]||'';dialog.dataset.duelP2Attack=model.attackKinds?.[1]||'';dialog.dataset.duelSelection=model.selection?.join(',')||'';dialog.dataset.duelStage=model.stageName||'';const p1scheme=duelScheme(state),p2scheme=duelScheme(state,1),p2device=state.party?.versusOpponent()?.device||'touch';
     if(dialog.dataset.duelScheme!==p1scheme||dialog.dataset.duelP2Scheme!==p2scheme||dialog.dataset.duelP2Device!==p2device){
      dialog.dataset.duelScheme=p1scheme;dialog.dataset.duelP2Scheme=p2scheme;dialog.dataset.duelP2Device=p2device;
      for(const b of dialog.querySelectorAll('.cab-duel-attack')){const side=Number(b.dataset.side),device=side?p2device:ownerDevice;b.hidden=b.dataset.scheme!==duelScheme(state,side);
       if(b.dataset.scheme==='modern'){const label=b.dataset.label,role=label.slice(label.indexOf(' ')+1);b.textContent=device==='keyboard'?b.dataset.key.replace('Key','')+' '+role:handheldPadText(label,device);}}
     }
     duelSchemeToggle.textContent=(state.duelSelectSide?'P2 ':'P1 ')+duelScheme(state,state.duelSelectSide||0).toUpperCase()+(ownerDevice.startsWith('pad:')?' · '+handheldPadText('RT',ownerDevice):' · T');duelControls.hidden=!playing;startCol.hidden=playing;secondary?.parentElement&&(secondary.parentElement.hidden=playing);duelTouchDeck.hidden=!playing||model.players!==2;dialog.dataset.duelTwo=String(model.players===2);duelTouchToggle.textContent=state.duelTouch.enabled?'2P TOUCH ON':'2P TOUCH';duelPickToggle.textContent=state.duelSelectSide?'TAP: P2/CPU':'TAP: P1';duelTouchToggle.disabled=!!state.party?.count();duelContinue.hidden=true;leg.textContent=model.players===2?'2P VERSUS':'1 PLAYER';if(model.mode==='title'){actionCaption.textContent='START NEW';hint.textContent=frontTitle(state,model)?'Choose New Game or a saved run':ownerDevice.startsWith('pad:')?'Stick select / LB side / RT controls / X stage / A fight':'Arrows select / C side / T controls / X stage / Enter fight';}else if(playing){hint.textContent=duelScheme(state)==='modern'?(ownerDevice.startsWith('pad:')?'X L / A M / Y H / RB S / LB dash / RT throw / ↓+S rise':'Z L / X M / C H / V S / J dash / K throw / ↓+S rise'):'Back guard / Up jump / Down crouch / D, DF, F + hit / LB special';}}
    actionCaption.textContent=playing&&config.action?cabinetActionLabel(config,ownerDevice):config.duel&&model.mode==='title'?'START NEW':state.gameId==='underhold'&&model.mode==='map'?'ENTER':'START / OK';
    start.setAttribute('aria-label',playing&&config.action?cabinetActionLabel(config,ownerDevice):state.gameId==='underhold'&&model.mode==='map'?'Enter selected kingdom territory':'Start or select');
    if(secondary){const label=model.holdLabel|| (config.titleSelect&&model.mode==='title'?'NEXT CAR':config.titleSelect&&['won','lost'].includes(model.mode)?'GARAGE':cabinetSecondaryLabel(config,ownerDevice));secondary.disabled=!!state.result||!playing&&!(config.titleSelect&&!frontTitle(state,model)&&['title','won','lost'].includes(model.mode));secondaryCaption.textContent=label;secondary.setAttribute('aria-label',label===config.secondary?(config.secondaryHelp||label):label);}
    coin.disabled=model.mode==='upgrade';
    coin.setAttribute('aria-label',model.mode==='playing'?'Pause cabinet':model.mode==='paused'?'Resume cabinet':'Insert coin and play');
    if(force)drawState(state);
  };
  dialog.addEventListener('close',()=>{state.finish('native-close');dialog.remove();},{once:true});
  try{
    const gameSeed=seed??Math.floor(Math.random()*0x7fffffff);
    state.createEngine=()=>config.factory({canvas,seed:gameSeed,highScore:state.best,...(config.single||config.chess?{game,hero}:gameId==='wildbound-rally'?{hero}:{}),...(gameId==='midnight-hunt'?{onSound:playMidnightEffect}:gameId==='frog-crossing'?{onSound:playFrogEffect,onAmbience:updateFrogAmbience}:gameId==='wilds-duel'?{onSound:playDuelEffect}:gameId==='ghost-maze'?{onSound:createGhostEffects()}:gameId==='sky-squadron'?{onSound:createSkyEffects()}:gameId==='ember-vanguard'?{onSound:createEmberEffects()}:gameId==='star-runner'?{onSound:playStarEffect}:gameId==='burrow-blitz'?{onSound:playBurrowEffect}:ARCADE_FOLEY_GAMES.includes(gameId)?{onSound:createArcadeFoley(gameId)}:{}),onStateChange:()=>state.sync()});
    state.engine=state.createEngine();
    state.engine.setControlLayout?.(ownerDevice);
    // Opening a cabinet never imports a prior game until an explicit code
    // selection. Prize Claw's stock/claim ledger is owned by the expedition.
    saveStatus.textContent=continuationSlots(state).length?'SAVED RUNS · ENTER CODE':supportsCheckpoint(state)?'READY TO PLAY':'BEST · LOCAL';
    state.party=createArcadeParty({softInvites:arcadeManaged(game),isOccupied:p=>[...cabinets].some(s=>s!==state&&modalOpen(s)&&(s.hero.id===p.id||s.party?.hasPlayer(p.id))),world:game,hero,dialog,stage,invites,config,gameId,ownerEngine:()=>state.engine,ownerConfirm:()=>confirm(state),onVersusLeave:()=>closeCabinet(state,'versus-player-left'),askLeave:(device,yes)=>askExit(state,device,yes),askHelp:device=>askExit(state,device,null,true),changed:()=>{state.placementKey='';state.lastMenuKey='';const n=Number(dialog.dataset.playerCount)||1;leg.textContent=n===1?'1 PLAYER':config.versus?'2P VERSUS':n+'P RACE';},readScore:player=>readArcadeBest(gameId,player),writeScore:(player,value)=>recordArcadeScore(gameId,player,value),readSave:(player,slot)=>readArcadeSave(gameId,player,slot),writeSave:(player,snapshot,slot,runId)=>writeArcadeSave(gameId,player,snapshot,slot,runId),seed:gameSeed});
    setupInput(state);
    hint.textContent=config.hardDrop?(ownerDevice.startsWith('pad:')?'Up slow / Down soft / A rotate / Y drop / X hold / B exit':'Up slow / Down soft / Z rotate / Space drop / X hold / Esc'):config.action?(ownerDevice.startsWith('pad:')?'Stick · A '+config.action.toLowerCase()+(config.secondary?' · X '+(state.engine.getState()?.holdLabel||config.secondary).toLowerCase():'')+' · Start · B exit':'Arrows · Z '+config.action.toLowerCase()+(config.secondary?' · X '+(state.engine.getState()?.holdLabel||config.secondary).toLowerCase():'')+' · P · Esc'):(ownerDevice.startsWith('pad:')?'Stick / D-pad · A select'+(config.secondary?' · X '+(state.engine.getState()?.holdLabel||config.secondary).toLowerCase():'')+' · Start pause · B exit':'WASD / arrows · Enter'+(config.secondary?' · X '+(state.engine.getState()?.holdLabel||config.secondary).toLowerCase():'')+' · P pause · Esc');
    if(reversedPinballPad(config,ownerDevice))hint.textContent='Pad L → right / R → left · A right · X left · Down plunger';
    hero.consumeInput=true;hero.moving=false;hero.interactUsed=true;hero.charge=0;
    // Prize Claw is the physical machine itself, not a separate arcade run.
    // Opening goes straight to the free aiming/tray view. Only prepDrop in
    // the claw engine charges a gold for a valid drop.
    if(dialog.dataset.arcadeManaged)dialog.show();else dialog.showModal();place(state,null);
    if(gameId==='prize-claw')startEngine(state);
    state.sync(true);
    return true;
  }catch(error){
    state.finish('open-failed');if(dialog.open)dialog.close();dialog.remove();
    console.error('Felix’s Arcade could not start',error);
    return false;
  }
}

// Single native host frame. The game engine never installs its own listeners
// or runs its own RAF, and no elapsed world time is charged on return.
export function tickFelixArcadeCabinet(game,renderer,dt=0,elapsed=dt){
  let active=false;if(isFelixAirHockeyOpen())active=tickFelixAirHockey(game,renderer,dt)||active;if(isFelixArcadeLeaderboardOpen())active=tickFelixArcadeLeaderboard(game,renderer,dt)||active;for(const state of [...cabinets])active=tickCabinet(state,game,renderer,dt,elapsed)||active;return active;
}
function tickCabinet(state,game,renderer,dt,elapsed=dt){
  if(!state)return false;
  if(!modalOpen(state)||!sessionValid(state,game)){closeCabinet(state,'world-changed');return false;}
  place(state,renderer);
  // A system dialog (controller recovery, defeat, etc.) must hide and pause
  // the mini-game behind it rather than keep killing a player.
  const top=blockingArcadeDialog();
  if((top&&top!==state.dialog)||document.visibilityState==='hidden'){
    checkVisibility(state);return true;
  }
  if(state.question)return true;
  const vector=ownInputs(state);updateJoystick(state,vector);
  // The engine also animates its 80s attract mode with the host frame.
  let p2=state.party?.tick(Math.min(.05,Math.max(0,Number(dt)||0)));
  if(state.closed)return false;
  if(state.config.duel&&state.engine.getState().players===2){const touch=state.duelTouch,hasMove=Math.hypot(touch.vector.x,touch.vector.y)>.01;p2={...(p2||{x:0,y:0}),...(hasMove?touch.vector:{}),attack:touch.attack||p2?.attack||null,attackPulse:!!touch.attack||!!p2?.attackPulse};touch.attack=null;}
  const profileTitle=frontTitle(state);
  const playVector=state.config.pinball?cabinetPlayVector(state.config,state.ownerDevice,cabinetKeyVector(state.keys),state.padVector,state.pointerVector):vector;
  const input={...(profileTitle?{x:0,y:0}:playVector),...(p2?{p2}:{}),...(state.config.duel?{selectSide:state.duelSelectSide}:{}),fire:state.config.fire&&(state.actionHeld.size>0||state.pendingAction),attack:state.pendingDuelAttack,attackPulse:!!state.pendingDuelAttack,action:state.pendingAction,drop:state.pendingDrop,secondary:state.pendingSecondary||state.secondaryHeld.size>0,...(state.pendingPointer||{})};
  if(profileTitle){input.fire=false;input.action=false;input.secondary=false;input.pointerTap=false;}
  state.pendingAction=false;state.pendingDrop=false;state.pendingSecondary=false;state.pendingPointer=null;state.pendingDuelAttack=null;
  // Duel keeps its own bounded 60 Hz combat substeps. Do not discard real
  // elapsed time at a 20 FPS host clamp; that produces slow-motion combat.
  // All other cabinet engines retain the existing capped host duration.
  const gameDt=state.config.duel?Math.min(.15,Math.max(0,Number(elapsed)||0)):Math.min(.05,Math.max(0,Number(dt)||0));
  state.engine.update(gameDt,mapCabinetPlayInput(state.config,input,state.ownerDevice));
  state.titleTime=(state.titleTime||0)+Math.min(.05,Math.max(0,Number(dt)||0));
  state.sync();if(expireArcadeResult(state,dt,()=>finishResult(state)))return true;refreshArcadeResult(state);drawState(state);
  state.saveClock+=Math.min(.05,Math.max(0,Number(dt)||0));
  if(state.saveClock>=5){state.saveClock=0;if(['playing','map'].includes(state.engine.getState().mode))checkpoint(state);}
  return true;
}



export function joinFelixArcadeCabinet(game,p,id){const s=[...cabinets].find(s=>s.world===game&&s.gameId===id&&modalOpen(s));if(!s)return null;if(s.config.single)return 'busy';return s.party?.requestJoin(p)?'joined':'next';}
