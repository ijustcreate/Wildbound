import {SLOTS} from './items.mjs';

// Shop and dialogue panels use physical directions independently of remapped
// gameplay actions. Stick movement belongs to the same menu while it is open.
export function npcPanelPadInput(pad){
 const pressed=index=>!!pad.buttons[index]?.pressed;
 const [x=0,y=0]=pad.axes;
 const vertical=pressed(12)||pressed(13)||!pressed(14)&&!pressed(15)&&Math.abs(y)>=Math.abs(x);
 const dpad=pressed(12)||pressed(13)||pressed(14)||pressed(15);
 return {
  next:pressed(15)||!dpad&&!vertical&&x>.5,prev:pressed(14)||!dpad&&!vertical&&x<-.5,
  up:pressed(12)||!dpad&&vertical&&y<-.5,down:pressed(13)||!dpad&&vertical&&y>.5,
  panel:pressed(4)||pressed(5),use:pressed(0),close:pressed(1),interact:pressed(3),
  offhand:pressed(3)&&!pressed(6),sockets:pressed(3)&&pressed(6),
  store:pressed(2)&&!pressed(6),dropOne:pressed(2)&&pressed(6),pick:pressed(10),salvage:pressed(7),
 };
}

// A dialogue borrows menu buttons and the stick directions while open. On
// close movement is returned immediately, even if the stick stays deflected.
// Suppress only physical buttons that were actually held in the menu until
// their individual release, so selecting Farewell cannot jump/attack/reopen.
export function npcPanelReleasePad(heldByPad,pad,panelOpen){
 const index=pad.index;
 if(panelOpen){
  heldByPad.set(index,new Set(Array.from(pad.buttons,(b,i)=>b.pressed?i:-1).filter(i=>i>=0)));
  return pad;
 }
 const held=heldByPad.get(index);
 if(!held)return pad;
 for(const i of held)if(!pad.buttons[i]?.pressed)held.delete(i);
 if(!held.size){heldByPad.delete(index);return pad;}
 return {...pad,index:pad.index,id:pad.id,mapping:pad.mapping,connected:pad.connected,axes:pad.axes,
  buttons:Array.from(pad.buttons,(b,i)=>held.has(i)?{pressed:false,value:0}:b)};
}

// Panel ownership is captured when opened, not inherited from global DOM focus.
export function playerInput(players,p,inputs){
 if(players.find(q=>q.device===p.device)!==p)return {};
 if(p.ui?.ownerDevice!==undefined&&p.ui.ownerDevice!==p.device)return {};
 return inputs[p.device]||{};
}
export function guardInventoryKeys(event){
 const owner=event.target.closest?.('[data-owner-device]')?.dataset.ownerDevice;
 if(owner&&owner!=='keyboard'&&['Enter',' ','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();event.stopPropagation?.();}
}

export function inventoryPetCareAvailable(ui){
 return !!ui&&!ui.shop&&!ui.loot&&ui.storage==null&&!ui.carry&&!ui.socket&&!ui.split&&!ui.bag&&!ui.wizardCards;
}

export function inventoryPetCareAction(ui,action){
 if(!inventoryPetCareAvailable(ui))return false;
 if(action==='pet-care'||ui.petCareSelected&&action==='use'){
  ui.petCareSelected=true;
  ui.petCareRequested=true;
  return true;
 }
 if(ui.petCareSelected){
  if(action==='down'||action==='panel'||action==='close'||action.startsWith('panel:')||action.startsWith('select:')){
   delete ui.petCareSelected;
   return action==='down';
  }
  return true;
 }
 if(action==='up'&&ui.panel==='gear'&&SLOTS[ui.index]==='head'){
  ui.petCareSelected=true;
  return true;
 }
 return false;
}
