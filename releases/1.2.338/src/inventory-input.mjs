import {SLOTS} from './items.mjs';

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
