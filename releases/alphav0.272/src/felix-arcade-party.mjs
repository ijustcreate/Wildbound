// Native local arcade invitations and independently clocked score-attack boards.
// Never shares an uninvited player's controller or identity with a game.
import {WILDS_DUEL_ATTACKS} from './felix-arcade-wilds-duel.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {FELIX_ARCADE_MOVE_KEYS,cabinetKeyVector,cabinetPadVector,cabinetJoystickVector,cabinetStrongestVector,cabinetMenuDirection} from './felix-arcade-cabinet-input.mjs';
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
export function createArcadeParty({world,hero,dialog,stage,invites,config,gameId,ownerEngine,ownerConfirm,onVersusLeave,changed,readScore,writeScore,readSave,writeSave,seed}){
 const pending=new Map(),joined=new Map(),until=Date.now()+15000;
 const candidates=config.single?[]:arcadeInvitationCandidates(world,hero,config.versus?2:4);
 let closed=false,saveClock=0;
 function checkpoint(r){if(!r.engine||r.versus)return;const m=r.engine.getState();if(m.mode!=='title')writeScore(r.player,m.score||0);try{const saved=r.engine.exportSave?.();if(saved!=null||['won','lost'].includes(m.mode))writeSave?.(r.player,saved??null);}catch{}}
 function valid(p){return expeditionPlayers(world).includes(p)&&p.hp>0&&!p.spectator&&!p.lobbyDisconnected&&expeditionRoom(world,p)===expeditionRoom(world,hero)&&expeditionReality(world,p)===expeditionReality(world,hero)&&p.device===((pending.get(p.id)||joined.get(p.id))?.device);}
 function clear(r){r.keys.clear();r.pad=neutral();r.pointer=neutral();r.fire=false;r.action=false;r.duelAttack=null;r.secondary=false;r.secondaryDown=false;r.actionDown=false;r.pointerTap=null;r.direction=0;}
 function select(r,n){if(!r.choices.length)return;r.selection=(r.selection+n+r.choices.length)%r.choices.length;r.choices.forEach((b,i)=>b.classList.toggle('cab-selected',i===r.selection));}
 function confirm(r){
  const mode=r.engine.getState().mode;
  if(mode==='title'){if(r.engine.confirmStart)r.engine.confirmStart();else r.engine.start();}
  else if(mode==='paused')r.engine.setPaused(false);
  else if(mode==='upgrade')r.engine.chooseUpgrade(r.selection);
  else if(mode==='won'||mode==='lost')r.engine.restart();
  else if(mode==='playing')r.action=true;
  sync(r);
 }
 function pause(r){const m=r.engine.getState().mode;if(m==='playing'||m==='paused'){r.engine.setPaused(m==='playing');clear(r);sync(r);}else confirm(r);}
 function sync(r){
  if(!r.engine||r.versus)return;
  const m=r.engine.getState(),key=m.mode+'|'+(m.choices||[]).map(c=>c.id).join(',')+'|'+(m.heroChoosing?'hero-select':'');if(m.heroClass&&r.panel){r.panel.dataset.heroClass=m.heroClass;r.panel.dataset.heroChoosing=String(!!m.heroChoosing);}
  r.score.textContent='SCORE '+(m.score||0);
  if((m.mode==='won'||m.mode==='lost')&&m.score>readScore(r.player))writeScore(r.player,m.score);
  if(r.key!==key){
   r.key=key;clear(r);if(['paused','won','lost','upgrade'].includes(m.mode))checkpoint(r);r.menu.replaceChildren();r.choices=[];r.selection=0;
   r.menu.hidden=m.mode==='playing';r.menu.style.pointerEvents=m.heroChoosing?'none':'';
   if(m.mode==='upgrade'){
    for(const [i,c] of (m.choices||[]).entries()){
      const b=btn('cab-party-choice',c.title,()=>{r.selection=i;confirm(r);});r.choices.push(b);r.menu.append(b);
    }
    select(r,0);
   }else if(!r.menu.hidden){
    const confirmButton=btn('cab-party-confirm',m.mode==='title'?(m.heroChoosing?'BEGIN':'PLAY'):m.mode==='paused'?'RESUME':'PLAY AGAIN',()=>confirm(r));if(m.heroChoosing)confirmButton.style.pointerEvents='auto';r.menu.append(confirmButton);
    if(m.mode==='paused'&&r.engine.exportSave)r.menu.append(btn('cab-party-new','NEW RUN',()=>{r.engine.restart();sync(r);checkpoint(r);}));
   }
  }
  r.actionBtn.textContent=m.mode==='playing'?(config.action||'A'):'A / OK';
  if(r.secondaryBtn){r.secondaryBtn.disabled=m.mode!=='playing'&&!(config.titleSelect&&['title','won','lost'].includes(m.mode));r.secondaryBtn.textContent=m.holdLabel||(config.titleSelect&&m.mode==='title'?'NEXT CAR':config.titleSelect&&['won','lost'].includes(m.mode)?'GARAGE':config.secondary);}
 }
 function partyInput(r){
  const v=cabinetStrongestVector(cabinetKeyVector(r.keys),r.pad,r.pointer);
  const out={...v,fire:!!config.fire&&(r.fire||r.action),attack:r.duelAttack,action:r.action,secondary:r.secondary||r.secondaryDown,...(r.pointerTap||{})};
  r.action=false;r.duelAttack=null;r.secondary=false;r.pointerTap=null;return out;
 }
 function newBoard(r){
  const panel=el('section','cab-party-board'),header=el('header','cab-party-header');
  r.score=el('span','cab-party-score','SCORE 0');header.append(el('strong','',r.player.name||'Player '+r.player.id),r.score);
  const bezel=el('div','cab-party-viewport');r.canvas=el('canvas','cab-party-screen');r.canvas.width=384;r.canvas.height=216;
  r.canvas.setAttribute('aria-label',config.title+' for '+(r.player.name||'Player '+r.player.id));r.menu=el('div','cab-party-menu');bezel.append(r.canvas,r.menu);
  const deck=el('div','cab-party-deck');
  const stick=el('button','cab-party-stick','✥');stick.type='button';stick.setAttribute('aria-label','Move '+r.player.name);let pointer=null;
  const move=e=>{if(pointer!==e.pointerId)return;e.preventDefault();r.pointer=cabinetJoystickVector(e.clientX,e.clientY,stick.getBoundingClientRect());};
  stick.addEventListener('pointerdown',e=>{if(pointer!=null)return;e.preventDefault();pointer=e.pointerId;try{stick.setPointerCapture(pointer);}catch{}move(e);});
  stick.addEventListener('pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,e=>{if(pointer!==e.pointerId)return;pointer=null;r.pointer=neutral();});
  r.actionBtn=btn('cab-party-action','A / OK',e=>{if(r.engine.getState().mode!=='playing')confirm(r);else if(e.detail===0)r.action=true;});
  r.actionBtn.addEventListener('pointerdown',e=>{if(r.engine.getState().mode!=='playing')return;e.preventDefault();r.fire=true;r.action=true;try{r.actionBtn.setPointerCapture(e.pointerId);}catch{}});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])r.actionBtn.addEventListener(type,()=>{r.fire=false;});
  deck.append(stick,r.actionBtn);
  if(config.secondary){r.secondaryBtn=btn('cab-party-secondary',config.secondary,e=>{if(config.secondaryHeld&&r.engine.getState().mode==='playing'&&e.detail!==0)return;if(config.titleSelect&&['won','lost'].includes(r.engine.getState().mode)){r.engine.returnToTitle?.();sync(r);}else r.secondary=true;});if(config.secondaryHeld){r.secondaryBtn.addEventListener('pointerdown',e=>{if(r.engine.getState().mode==='playing'){e.preventDefault();r.secondaryDown=true;r.secondary=true;try{r.secondaryBtn.setPointerCapture(e.pointerId);}catch{}}});for(const t of ['pointerup','pointercancel','lostpointercapture'])r.secondaryBtn.addEventListener(t,()=>r.secondaryDown=false);}deck.append(r.secondaryBtn);}
  deck.append(btn('cab-party-pause','Ⅱ',()=>pause(r)),btn('cab-party-leave','B',()=>leave(r.player.id)));
  panel.append(header,bezel,deck);stage.append(panel);r.panel=panel;
  if(config.canvasPointer||config.titleSelect)r.canvas.addEventListener('click',e=>{const b=r.canvas.getBoundingClientRect(),model=r.engine.getState();if(model.mode==='title'&&model.heroChoosing&&r.engine.selectHeroAt){r.engine.selectHeroAt((e.clientX-b.x)*384/b.width,(e.clientY-b.y)*216/b.height);sync(r);}else if(config.canvasPointer)r.pointerTap={pointerX:(e.clientX-b.x)*384/b.width,pointerY:(e.clientY-b.y)*216/b.height,pointerTap:true};});
  r.engine=config.factory({canvas:r.canvas,seed,highScore:readScore(r.player),onStateChange:()=>sync(r)});
  const saved=readSave?.(r.player);try{if(saved&&r.engine.importSave?.(saved)&&r.engine.getState().mode==='playing')r.engine.setPaused(true);}catch{}sync(r);r.engine.draw();
 }
 function refresh(){invites.hidden=!pending.size;dialog.dataset.raceCount=String(config.versus?1:1+joined.size);dialog.dataset.playerCount=String(1+joined.size);dialog.dataset.inviting=String(!!pending.size);changed();}
 function accept(id){
  const r=pending.get(id);if(!r||!valid(r.player)||closed)return false;
  // Versus joins only before the owner begins a round.
  if(config.versus&&ownerEngine().getState().mode!=='title')return decline(id);
  pending.delete(id);r.row.remove();r.needsRelease=true;clear(r);joined.set(id,r);consume(r.player);
  try{
   if(config.versus){r.versus=true;ownerEngine().setPlayerCount?.(2);}
   else newBoard(r);
  }catch(error){joined.delete(id);restore(r.player);r.panel?.remove();refresh();return false;}
  refresh();return true;
 }
 function decline(id){const r=pending.get(id);if(!r)return false;pending.delete(id);r.row.remove();restore(r.player);refresh();return true;}
 function leave(id){
  const r=joined.get(id);if(!r)return decline(id);
  if(r.versus){const m=ownerEngine().getState().mode;if(!closed&&m!=='title'&&m!=='lost'&&m!=='won'){joined.delete(id);restore(r.player);clear(r);refresh();onVersusLeave?.();return true;}else ownerEngine().setPlayerCount?.(1);}
  else if(r.engine){checkpoint(r);r.engine.dispose?.();}
  clear(r);restore(r.player);r.panel?.remove();joined.delete(id);refresh();return true;
 }
 for(const p of candidates){
  const r={player:p,device:p.device||'keyboard',needsRelease:true,keys:new Set(),pad:neutral(),pointer:neutral(),choices:[],selection:0,key:'',direction:0,action:false,fire:false,secondary:false,actionDown:false};
  const row=el('div','cab-invite-row');row.append(el('strong','',(p.name||'Player '+p.id)+': join '+(config.versus?'versus?':'score race?')),btn('cab-invite-yes','A · JOIN',()=>accept(p.id)),btn('cab-invite-no','B · NO',()=>decline(p.id)));invites.append(row);r.row=row;pending.set(p.id,r);consume(p);
 }
 refresh();
 function member(device){return [...pending.values(),...joined.values()].find(r=>r.device===device);}
 function routePad(pad,previous=[],mapping={confirm:0,back:1}){
  const r=member('pad:'+pad.index);if(!r)return false;
  const vec=cabinetPadVector(pad),edge=i=>!!pad.buttons[i]?.pressed&&!previous[i],a=mapping.confirm??0,b=mapping.back??1;
  if(r.needsRelease){if(!pad.buttons.some(b=>b.pressed)&&Math.hypot(vec.x,vec.y)<.24)r.needsRelease=false;return true;}
  if(pending.has(r.player.id)){
   if(edge(b))decline(r.player.id);else if(edge(a))accept(r.player.id);return true;
  }
  if(config.duel&&r.versus&&ownerEngine().getState().mode==='playing'){r.pad=vec;if(edge(8)){leave(r.player.id);return true;}if(edge(9)){ownerEngine().setPaused(true);return true;}const attack=WILDS_DUEL_ATTACKS.find(a=>edge(a.pad));if(attack)r.duelAttack=attack.id;return true;}
  if(edge(b)||config.duel&&edge(8)){leave(r.player.id);return true;}
  r.pad=vec;
  if(r.versus){
   if(edge(a))r.action=true;if(edge(2))r.secondary=true;r.fire=!!pad.buttons[a]?.pressed;return true;
  }
  const m=r.engine.getState().mode;
  if(edge(9)){pause(r);return true;}
  if(m==='paused'&&edge(2)&&r.engine.exportSave){r.engine.restart();sync(r);checkpoint(r);return true;}
  if(m==='upgrade'){const d=cabinetMenuDirection(vec);if(d&&d!==r.direction)select(r,d);r.direction=d;}
  if(m==='playing'){if(edge(a))r.action=true;r.fire=!!pad.buttons[a]?.pressed;if(edge(2))r.secondary=true;r.secondaryDown=!!config.secondaryHeld&&!!pad.buttons[2]?.pressed;}
  else {if(config.titleSelect&&edge(2)){if(m==='title')r.secondary=true;else if(['won','lost'].includes(m)){r.engine.returnToTitle?.();sync(r);}}if(edge(a))confirm(r);}
  return true;
 }
 function routeKey(e,up=false){
  const r=member('keyboard');if(!r)return false;
  const code=e.code,move=FELIX_ARCADE_MOVE_KEYS[code],duelAttack=config.duel&&r.versus&&ownerEngine().getState().mode==='playing'?WILDS_DUEL_ATTACKS.find(a=>a.key===code):null,a=['Enter','KeyZ','Space'].includes(code),b=['Escape','Backspace'].includes(code);
  if(!move&&!a&&!b&&!duelAttack&&code!=='KeyP'&&code!=='KeyX')return false;
  e.preventDefault();e.stopPropagation();
  if(up){r.keys.delete(code);if(a)r.fire=false;if(code==='KeyX')r.secondaryDown=false;r.needsRelease=false;return true;}
  if(e.repeat&&(!move||pending.has(r.player.id)))return true;
  if(pending.has(r.player.id)){if(a)accept(r.player.id);else if(b)decline(r.player.id);return true;}
  if(b){leave(r.player.id);return true;}if(move){r.keys.add(code);if(r.engine?.getState().mode==='upgrade'&&!e.repeat)select(r,move[1]||move[0]);return true;}
  if(r.versus){if(duelAttack&&!e.repeat){r.duelAttack=duelAttack.id;return true;}if(code==='KeyP'&&!e.repeat&&config.duel){ownerEngine().setPaused(ownerEngine().getState().mode==='playing');return true;}if(a&&!e.repeat){r.action=true;r.fire=true;}if(code==='KeyX'&&!e.repeat)r.secondary=true;return true;}
  if(a&&!e.repeat){if(r.engine.getState().mode==='playing'){r.fire=true;r.action=true;}else confirm(r);}
  if(code==='KeyX'&&!e.repeat){if(r.engine.getState().mode==='paused'&&r.engine.exportSave){r.engine.restart();sync(r);checkpoint(r);return true;}if(config.titleSelect&&['won','lost'].includes(r.engine.getState().mode)){r.engine.returnToTitle?.();sync(r);}else{r.secondary=true;r.secondaryDown=!!config.secondaryHeld;}}
  if(code==='KeyP'&&!e.repeat)pause(r);return true;
 }
 function tick(dt){
  if(closed)return null;let second=null;saveClock+=dt;const due=saveClock>=5;if(due)saveClock=0;
  for(const [id,r] of pending)if(Date.now()>until||!valid(r.player))decline(id);
  for(const [id,r] of joined){
   if(!valid(r.player)){leave(id);continue;}
   const input=partyInput(r);
   if(r.versus)second=input;
   else {r.engine.update(dt,input);r.engine.draw();sync(r);if(due&&r.engine.getState().mode==='playing')checkpoint(r);}
  }
  return second;
 }
 return {versusOpponent:()=>[...joined.values()].find(r=>r.versus)?.player,hasPlayer:id=>pending.has(id)||joined.has(id),hasDevice:device=>!!member(device),hasPad:i=>!!member('pad:'+i),count:()=>joined.size,pendingCount:()=>pending.size,routePad,routeKey,tick,disconnectPad(index){const r=member('pad:'+index);return r?leave(r.player.id):false;},
  checkpoint(){for(const r of joined.values())checkpoint(r);},
  clear(){for(const r of joined.values()){clear(r);if(!r.versus&&r.engine.getState().mode==='playing')r.engine.setPaused(true);checkpoint(r);}},
  dispose(){closed=true;for(const id of [...joined.keys()])leave(id);for(const id of [...pending.keys()])decline(id);},
 };
}
