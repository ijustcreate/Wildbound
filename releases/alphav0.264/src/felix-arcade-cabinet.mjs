import {createSurvivorGame} from './felix-arcade-survivor.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {stationaryChess} from './chess-suspension.mjs';
import {
  FELIX_ARCADE_DIALOG,FELIX_ARCADE_MOVE_KEYS,
  cabinetKeyVector,cabinetPadVector,cabinetMenuDirection,cabinetStrongestVector,
  cabinetJoystickVector,cabinetOwnerPane,cabinetLayout,
} from './felix-arcade-cabinet-input.mjs';

const SCORE_KEY='wildbound-felix-arcade-midnight-hunt-high-score-v1';
const PALETTE=['#ffbf75','#67d5b7','#df8fb5'];
let activeCabinet=null;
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
function scoreRead(){
  try{return Math.max(0,Math.floor(Number(globalThis.localStorage?.getItem(SCORE_KEY))||0));}
  catch{return 0;}
}
function scoreWrite(value){
  try{const score=Math.max(scoreRead(),Math.floor(Number(value)||0));globalThis.localStorage?.setItem(SCORE_KEY,String(score));return score;}
  catch{return Math.floor(Number(value)||0);}
}
const labelScore=score=>Math.max(0,Math.floor(Number(score)||0)).toString().padStart(6,'0');
const isOwner=(state,device)=>state?.hero?.device===device;
const modalOpen=state=>!!state?.dialog?.open&&!state.closed;

export function isFelixArcadeOpen(playerId){
  const state=activeCabinet;
  return modalOpen(state)&&(playerId==null||state.hero.id===playerId);
}
export function felixArcadePartnerCanMove(world,dialog,device){
  const state=activeCabinet;
  return modalOpen(state)&&state.world===world&&dialog===state.dialog&&
    !isOwner(state,device)&&expeditionPlayers(world).some(p=>p.device===device&&!p.spectator&&p.hp>0);
}
export function felixArcadeWorldCanSleep(world,dialog){
  const state=activeCabinet;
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
  const state=activeCabinet;
  if(!state)return false;
  const dialog=state.dialog;
  state.finish(reason);
  if(dialog.open)dialog.close();
  dialog.remove();
  return true;
}
export function felixArcadeOwnsPad(index){
  return modalOpen(activeCabinet)&&isOwner(activeCabinet,'pad:'+index);
}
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
  const pane=cabinetOwnerPane(renderer,state.hero.id,visibleViewport());
  const layout=cabinetLayout(pane);
  const coop=expeditionPlayers(state.world).filter(p=>!p.spectator&&p.hp>0).length>1;
  const key=[layout.width,layout.height,Math.round(layout.left),Math.round(layout.top),layout.compact,layout.tiny,layout.split,coop].join('|');
  if(key===state.placementKey)return;
  state.placementKey=key;
  const d=state.dialog;d.dataset.coop=String(coop);d.dataset.compact=String(layout.compact);
  d.dataset.tiny=String(layout.tiny);d.dataset.split=String(layout.split);
  d.style.setProperty('--cab-width',layout.width+'px');
  d.style.setProperty('--cab-height',layout.height+'px');
  d.style.left=Math.round(layout.left)+'px';d.style.top=Math.round(layout.top)+'px';
}
function updateJoystick(state,vector){
  const x=Math.round(vector.x*100),y=Math.round(vector.y*100);
  if(state.visualX===x&&state.visualY===y)return;
  state.visualX=x;state.visualY=y;
  state.joystick.style.setProperty('--stick-x',x/100);
  state.joystick.style.setProperty('--stick-y',y/100);
  state.joystick.dataset.active=String(Math.hypot(x,y)>3);
}
function selectedButton(state){return state.choiceButtons[state.selection];}
function navigateMenu(state,direction){
  const model=state.engine?.getState();if(model?.mode!=='upgrade'||!state.choiceButtons.length)return;
  state.selection=(state.selection+direction+state.choiceButtons.length)%state.choiceButtons.length;
  state.choiceButtons.forEach((b,i)=>{
    b.classList.toggle('cab-selected',i===state.selection);
    b.setAttribute('aria-current',i===state.selection?'true':'false');
  });
  selectedButton(state)?.focus({preventScroll:true});
}
function confirm(state){
  const mode=state.engine?.getState()?.mode;
  switch(mode){
    case 'title':state.engine.start();break;
    case 'paused':state.engine.setPaused(false);break;
    case 'upgrade':state.engine.chooseUpgrade(state.selection);break;
    case 'lost':case 'won':state.engine.restart();break;
    default:return;
  }
  state.sync(true);
}
function pauseOrStart(state){
  const mode=state.engine?.getState()?.mode;
  if(mode==='title'||mode==='lost'||mode==='won')return confirm(state);
  if(mode==='playing'||mode==='paused'){
    state.engine.setPaused(mode==='playing');state.sync(true);
  }
}
function clearMotion(state){
  state.keys.clear();state.padVector={x:0,y:0};state.pointerVector={x:0,y:0};
  state.padDirection=0;state.pointerDirection=0;
  if(state.pointerId!=null&&state.joystick.hasPointerCapture?.(state.pointerId)){
    try{state.joystick.releasePointerCapture(state.pointerId);}catch{}
  }
  state.pointerId=null;updateJoystick(state,{x:0,y:0});
}
function checkVisibility(state){
  if(!modalOpen(state))return;
  if(state.engine.getState()?.mode==='playing'){
    state.engine.setPaused(true);state.sync();
  }
  clearMotion(state);
}
function menuSignature(model){
  return model.mode+'|'+(model.mode==='upgrade'?(model.choices||[]).map(o=>o.id).join(','):'');
}
function makeMenu(state,model){
  const {menu,screenAccess,dialog}=state;
  menu.replaceChildren();
  state.choiceButtons=[];state.selection=0;
  menu.hidden=model.mode==='playing';
  menu.className='cab-screen-menu cab-mode-'+model.mode;
  screenAccess.textContent='';
  if(menu.hidden){
    // This is the only focusable game surface; tab still reaches the deck.
    state.canvas.focus({preventScroll:true});return;
  }
  if(model.mode==='upgrade'){
    menu.append(element('p','cab-menu-kicker','LEVEL '+model.level),element('h2','cab-menu-title','CHOOSE YOUR POWER'));
    const choices=element('div','cab-choices');
    for(const [i,choice] of (model.choices||[]).entries()){
      const b=button('cab-choice','',choice.title+': '+(choice.description||''),()=>{
        state.selection=i;confirm(state);
      });
      b.style.setProperty('--choice-color',PALETTE[i%PALETTE.length]);
      const number=element('span','cab-choice-number',String(i+1).padStart(2,'0'));
      const content=element('span','cab-choice-copy');
      content.append(element('strong','',choice.title),element('small','',choice.description||''));
      b.append(number,content);
      b.classList.toggle('cab-selected',i===0);
      b.setAttribute('aria-current',String(i===0));
      b.addEventListener('focus',()=>{
        state.selection=i;
        state.choiceButtons.forEach((v,k)=>{v.classList.toggle('cab-selected',i===k);v.setAttribute('aria-current',String(i===k));});
      });
      state.choiceButtons.push(b);choices.append(b);
    }
    menu.append(choices);
    selectedButton(state)?.focus({preventScroll:true});
    screenAccess.textContent='Level '+model.level+'. Choose one upgrade.';
    return;
  }
  // Keep the actual low-resolution attract, pause and results cards drawn
  // by the game. A transparent DOM hit target makes the pixel-art "Press
  // Start" action accessible without replacing the native Alpine artwork.
  if(model.mode==='title'){
    menu.append(element('h2','cab-sr-only','MIDNIGHT HUNT'));
    menu.append(button('cab-menu-confirm','PLAY','Start Midnight Hunt',()=>confirm(state)));
  }else if(model.mode==='paused'){
    menu.append(element('h2','cab-sr-only','PAUSED'));
    menu.append(button('cab-menu-confirm','RESUME','Resume Midnight Hunt',()=>confirm(state)));
  }else if(model.mode==='won'||model.mode==='lost'){
    menu.append(element('h2','cab-sr-only',model.mode==='won'?'DAWN BREAKS':'GAME OVER'));
    menu.append(button('cab-menu-confirm','PLAY AGAIN','Restart Midnight Hunt',()=>confirm(state)));
  }
  menu.querySelector('button')?.focus({preventScroll:true});
  dialog.setAttribute('aria-label','Felix’s Arcade — Midnight Hunt');
  screenAccess.textContent=model.mode==='lost'?'Game over.':model.mode==='won'?'Hunter survived.':model.mode==='title'?'Press Start to play Midnight Hunt.':'Game paused.';
}
function setupInput(state){
  const {dialog,joystick,abort}=state,signal=abort.signal;
  function inputKey(e){
    if(e.defaultPrevented||!modalOpen(state))return;
    if(e.code==='Escape'||e.code==='Backspace'){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat)closeFelixArcadeCabinet('keyboard-exit');
      return;
    }
    // Pad-owned cabinet never steals the partner's keyboard. Mouse/taps are
    // deliberate cabinet controls; Escape remains an emergency exit.
    if(state.ownerDevice!=='keyboard')return;
    const move=FELIX_ARCADE_MOVE_KEYS[e.code],mode=state.engine.getState()?.mode;
    if(move){
      e.preventDefault();e.stopPropagation();
      if(mode==='upgrade'){
        if(!e.repeat)navigateMenu(state,move[1]||move[0]);
      }else if(mode==='playing')state.keys.add(e.code);
      return;
    }
    if(['Enter','KeyZ','Space'].includes(e.code)){
      if(e.target?.matches?.('button')&&['Enter','Space'].includes(e.code)&&!state.menu.contains(e.target))return;
      e.preventDefault();e.stopPropagation();
      if(!e.repeat){
        if(mode==='upgrade'&&state.choiceButtons.includes(e.target))state.selection=state.choiceButtons.indexOf(e.target);
        confirm(state);
      }
    }else if(e.code==='KeyP'){
      e.preventDefault();e.stopPropagation();if(!e.repeat)pauseOrStart(state);
    }
  }
  dialog.addEventListener('keydown',inputKey,{signal});
  dialog.addEventListener('keyup',e=>{
    if(FELIX_ARCADE_MOVE_KEYS[e.code]){
      state.keys.delete(e.code);if(state.ownerDevice==='keyboard')e.stopPropagation();
    }
  },{signal});
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeFelixArcadeCabinet('cancel');},{signal});
  function movePointer(e){
    if(e.pointerId!==state.pointerId)return;
    e.preventDefault();
    const vector=cabinetJoystickVector(e.clientX,e.clientY,joystick.getBoundingClientRect());
    state.pointerVector=vector;updateJoystick(state,ownInputs(state));
    if(state.engine.getState()?.mode==='upgrade'){
      const direction=cabinetMenuDirection(vector);
      if(direction&&direction!==state.pointerDirection)navigateMenu(state,direction);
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
  globalThis.addEventListener?.('blur',()=>checkVisibility(state),{signal});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')checkVisibility(state);},{signal});
  dialog.stepFelixArcadeController=(pad,previous=[],mapping={confirm:0,back:1})=>{
    if(!modalOpen(state)||state.ownerDevice!=='pad:'+pad.index)return false;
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
    if(edge(mapping.back??1)){closeFelixArcadeCabinet('controller-exit');return true;}
    if(edge(9)){pauseOrStart(state);return true;}
    if(mode==='upgrade'){
      const dir=cabinetMenuDirection(vector);
      if(dir&&dir!==state.padDirection)navigateMenu(state,dir);
      state.padDirection=dir;
    }
    if(edge(mapping.confirm??0))confirm(state);
    updateJoystick(state,ownInputs(state));
    return true;
  };
}

export function openFelixArcadeCabinet({game,playerId,controllerIndex,onClose,seed}={}){
  if(typeof document==='undefined'||!game||game.phase!=='play'||isFelixArcadeOpen()||document.querySelector('dialog[open]'))return false;
  const hero=expeditionPlayers(game).find(p=>p.id===playerId);
  if(!hero||hero.hp<=0||hero.spectator||hero.device?.startsWith('net:'))return false;
  const ownerDevice=hero.device||'keyboard';
  if(controllerIndex!=null&&ownerDevice!=='pad:'+controllerIndex)return false;
  const dialog=element('dialog','wb-felix-arcade-cabinet');dialog.id=FELIX_ARCADE_DIALOG;
  dialog.dataset.ownerDevice=ownerDevice;
  dialog.setAttribute('aria-labelledby','felix-arcade-title');
  const shell=element('div','cab-shell');
  const marquee=element('header','cab-marquee');
  const strip=element('span','cab-marquee-stripe');
  const brand=element('div','cab-brand');
  brand.append(element('span','cab-marquee-brand','FELIX’S ARCADE  ·  WILDBOUND'),element('strong','cab-marquee-name','MIDNIGHT HUNT'));
  brand.id='felix-arcade-title';
  const display=element('div','cab-serial');
  display.append(element('span','cab-serial-light'),element('small','','NO. 013'));
  marquee.append(strip,brand,display);

  const bezel=element('div','cab-bezel');
  const frame=element('div','cab-tube-frame');
  const crt=element('div','cab-crt');
  const canvas=element('canvas','cab-game-screen');canvas.width=384;canvas.height=216;canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Midnight Hunt screen. Move with WASD, arrow keys, controller stick or joystick.');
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
  left.append(joystick,element('span','cab-control-caption','8-WAY MOVE'));

  const center=element('div','cab-coin-column');
  const coin=button('cab-coin','', 'Insert coin / pause',()=>pauseOrStart(state));
  coin.append(element('span','cab-coin-light','1 CREDIT'));
  center.append(coin,element('span','cab-control-caption','COIN / PAUSE'));

  const right=element('div','cab-face-buttons');
  const startCol=element('div','cab-face-column'),exitCol=element('div','cab-face-column');
  const start=button('cab-face cab-start','A','Start or select upgrade',()=>confirm(state));
  const exit=button('cab-face cab-exit','B','Exit cabinet',()=>closeFelixArcadeCabinet('cabinet-exit'));
  startCol.append(start,element('span','cab-control-caption','START / OK'));
  exitCol.append(exit,element('span','cab-control-caption','EXIT'));
  right.append(startCol,exitCol);deck.append(left,center,right);

  const footer=element('footer','cab-footer');
  const hint=element('span','cab-hint','WASD / arrows · Enter · P · Esc');
  const high=element('strong','cab-high','BEST '+labelScore(scoreRead()));
  const leg=element('span','cab-footer-badge','1 PLAYER');
  footer.append(leg,hint,high);
  const screenAccess=element('p','cab-sr-only');screenAccess.setAttribute('aria-live','polite');
  shell.append(marquee,bezel,deck,footer,screenAccess);dialog.append(shell);
  document.body.append(dialog);
  const previousFocus=document.activeElement;
  const state={
    world:game,hero,room:expeditionRoom(game,hero),reality:expeditionReality(game,hero),ownerDevice,
    dialog,canvas,menu,screenAccess,joystick,coin,start,exit,hint,high,onClose,previousFocus,
    keys:new Set(),padVector:{x:0,y:0},pointerVector:{x:0,y:0},padDirection:0,pointerDirection:0,pointerId:null,
    padNeedsRelease:ownerDevice.startsWith('pad:'),choiceButtons:[],selection:0,abort:new AbortController(),
    lastMenuKey:'',best:scoreRead(),closed:false,engine:null,
  };
  activeCabinet=state;
  state.finish=reason=>{
    if(state.closed)return;state.closed=true;
    if(activeCabinet===state)activeCabinet=null;
    clearMotion(state);state.abort.abort();state.engine?.dispose?.();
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
    const score=Math.max(model.highScore||0,model.score||0);
    if((model.mode==='lost'||model.mode==='won')&&score>state.best)state.best=scoreWrite(score);
    const best='BEST '+labelScore(Math.max(state.best,model.highScore||0));
    if(high.textContent!==best)high.textContent=best;
    const key=menuSignature(model);
    if(key!==state.lastMenuKey){
      state.lastMenuKey=key;
      state.padDirection=0;state.pointerDirection=0;
      // Movement may resume in the next frame only after a fresh direction
      // in keyboard/touch; a stick remains physically held by its owner.
      state.keys.clear();
      makeMenu(state,model);
    }
    const canSelect=['title','upgrade','paused','won','lost'].includes(model.mode);
    start.disabled=!canSelect;
    coin.disabled=model.mode==='upgrade';
    coin.setAttribute('aria-label',model.mode==='playing'?'Pause cabinet':model.mode==='paused'?'Resume cabinet':'Insert coin and play');
    if(force)state.engine.draw();
  };
  dialog.addEventListener('close',()=>{state.finish('native-close');dialog.remove();},{once:true});
  try{
    state.engine=createSurvivorGame({canvas,seed:seed??Math.floor(Math.random()*0x7fffffff),highScore:state.best,onStateChange:()=>state.sync()});
    setupInput(state);
    hint.textContent=ownerDevice.startsWith('pad:')?'Stick / D-pad · A select · Start pause · B exit':'WASD / arrows · Enter · P pause · Esc';
    hero.consumeInput=true;hero.moving=false;hero.interactUsed=true;hero.charge=0;
    dialog.showModal();place(state,null);state.sync(true);
    return true;
  }catch(error){
    state.finish('open-failed');if(dialog.open)dialog.close();dialog.remove();
    console.error('Felix’s Arcade could not start',error);
    return false;
  }
}

// Single native host frame. The game engine never installs its own listeners
// or runs its own RAF, and no elapsed world time is charged on return.
export function tickFelixArcadeCabinet(game,renderer,dt=0){
  const state=activeCabinet;
  if(!state)return false;
  if(!modalOpen(state)||!sessionValid(state,game)){closeFelixArcadeCabinet('world-changed');return false;}
  place(state,renderer);
  // A system dialog (controller recovery, defeat, etc.) must hide and pause
  // the mini-game behind it rather than keep killing a player.
  const top=[...document.querySelectorAll('dialog[open]')].at(-1);
  if(top!==state.dialog||document.visibilityState==='hidden'){
    checkVisibility(state);return true;
  }
  const vector=ownInputs(state);updateJoystick(state,vector);
  // The engine also animates its 80s attract mode with the host frame.
  state.engine.update(Math.min(.05,Math.max(0,Number(dt)||0)),vector);
  state.sync();state.engine.draw();
  return true;
}
