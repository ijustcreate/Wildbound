import {ITEMS,SLOTS,equip,unequip,refreshVitals,take,fitsSlot} from './items.mjs';
import {equipmentNeighbor,gridNeighbor,defaultFeetPackColumn} from './equipment-navigation.mjs';

export const OUTFIT_COUNT=3;
export const OUTFIT_COST='legendary_essence';
const blankGear=()=>Object.fromEntries(SLOTS.map(slot=>[slot,null]));
const emptyMaps=()=>({equipment:blankGear(),equipmentSockets:{},equipmentRolls:{}});
const record=(i,unlocked=i===0)=>({unlocked,name:'Set '+(i+1),...emptyMaps()});
const snapshot=p=>({equipment:structuredClone(p.equipment||blankGear()),equipmentSockets:structuredClone(p.equipmentSockets||{}),equipmentRolls:structuredClone(p.equipmentRolls||{})});
const hasGear=r=>!!r&&Object.values(r.equipment||{}).some(Boolean);
const validIndex=i=>Number.isInteger(i)&&i>=0&&i<OUTFIT_COUNT;
export function ensureOutfits(p){
  if(!p.outfits){p.outfits=Array.from({length:OUTFIT_COUNT},(_,i)=>record(i));p.activeOutfit=0;}
  if(!Array.isArray(p.outfits)||p.outfits.length!==OUTFIT_COUNT||!validIndex(p.activeOutfit)||!p.outfits[p.activeOutfit]?.unlocked||!p.outfits[0]?.unlocked)return false;
  // In a valid save the active outfit owns no second copy of any equipment.
  if(hasGear(p.outfits[p.activeOutfit]))return false;
  return p.outfits.every(r=>r&&typeof r.unlocked==='boolean'&&typeof r.name==='string'&&r.equipment&&r.equipmentSockets&&r.equipmentRolls&&(!r.unlocked?!hasGear(r):true)&&validGear(r));
}
export function outfitGear(p,index){
  if(!ensureOutfits(p)||!validIndex(index)||!p.outfits[index].unlocked)return null;
  return index===p.activeOutfit?(p.controlMainLoadout||p):p.outfits[index];
}
export function outfitAvailable(p){
  return p.hp>0&&!p.fate&&!p.controlMainLoadout&&!p.controlledFollowerId&&!p.broomMount&&!p.vehicle&&!p.vehicleId&&!p.mount&&!p.mountId&&!p.swimming&&!p.diveDepth&&!p.jumpHeight&&!p.nothingDesktop;
}
function validGear(r){
  for(const slot of SLOTS){const type=r.equipment?.[slot];if(!type)continue;
    if(type==='occupied'){if(slot!=='hand2'||!ITEMS[r.equipment.hand1]?.twoHanded)return false;continue;}
    if(!fitsSlot(type,slot))return false;
  }
  return !ITEMS[r.equipment?.hand1]?.twoHanded||r.equipment.hand2==='occupied';
}
export function activateOutfit(p,index){
  if(!outfitAvailable(p)||!ensureOutfits(p)||!validIndex(index)||!p.outfits[index]?.unlocked)return false;
  if(index===p.activeOutfit)return true;
  const current=p.outfits[p.activeOutfit],next=p.outfits[index];
  if(!validGear(next)||!validGear(p))return false;
  const original=snapshot(p),target=snapshot(next);
  Object.assign(current,original);Object.assign(next,emptyMaps());Object.assign(p,target);
  p.activeOutfit=index;
  p.charge=0;p.attack=0;p.spin=0;p.bowAiming=false;p.bowAimBlend=0;p.energyBladeActive=false;
  refreshVitals(p);return true;
}
export function unlockOutfit(p,index){
  if(!outfitAvailable(p)||!ensureOutfits(p)||!validIndex(index)||p.outfits[index]?.unlocked)return false;
  const pack=structuredClone(p.inventory||[]);
  if(!take(pack,OUTFIT_COST,1))return false;
  p.inventory=pack;Object.assign(p.outfits[index],record(index,true));return true;
}
export function renameOutfit(p,index,name){
  if(!ensureOutfits(p)||!validIndex(index)||!p.outfits[index].unlocked)return false;
  const value=String(name||'').normalize('NFKC').trim().replace(/\s+/g,' ');
  if(!value||value.length>20||/[\u0000-\u001f\u007f]/.test(value))return false;
  p.outfits[index].name=value;return true;
}
export function outfitEdit(p,index,kind,packIndex,slot){
  if(!outfitAvailable(p)||!ensureOutfits(p)||!validIndex(index)||!p.outfits[index]?.unlocked||!SLOTS.includes(slot))return false;
  const source=outfitGear(p,index);
  if(!validGear(source))return false;
  // Reuse actual equip/unequip transactions on disposable maps and pack. Their
  // slot, two-hand, socket, roll, and capacity rules govern inactive sets too.
  const working={...p,...snapshot(source),inventory:structuredClone(p.inventory||[])};
  const ok=kind==='store'?Number.isInteger(packIndex)&&equip(working,packIndex,slot):
    kind==='withdraw'&&!!working.equipment[slot]&&unequip(working,slot);
  if(!ok||!validGear(working))return false;
  p.inventory=working.inventory;Object.assign(source,snapshot(working));
  if(index===p.activeOutfit)refreshVitals(p);
  return true;
}
const safeOwner=(g,p)=>p.ui?.ownerDevice===p.device&&g.players?.includes(p)&&g.players.filter(q=>q.device===p.device).length===1&&outfitAvailable(p);
const notify=(g,p,ok,text)=>{p.ui.notice=text;if(ok){p.outfitVisualRevision=(p.outfitVisualRevision||0)+1;p.outfitVisualIndex=p.ui.outfitIndex??p.activeOutfit;g.persist?.();g.onSound?.('loot',p);}else g.onSound?.('menuError',p);g.uiRevision=(g.uiRevision||0)+1;return ok;};
const editState=p=>Object.assign(p.ui,{shop:'outfit',outfitIndex:p.activeOutfit,outfitFocus:'tabs',outfitGearIndex:0,outfitPackIndex:0,outfitActionIndex:0,outfitSource:'pack',outfitConfirm:null,outfitRenaming:false});
export function openOutfitKeeper(g,p){
  if(!p.room||g.shopOwner(p)!==p||!outfitAvailable(p)||!ensureOutfits(p)){g.message?.("Visit your own storage to speak to Hemming.");return false;}
  g.openInventory(p);Object.assign(p.ui,{shop:'outfit-intro',outfitIndex:p.activeOutfit,outfitFocus:'actions',outfitActionIndex:0});return true;
}
function chooseIndex(p,index){
  if(!validIndex(index))return false;Object.assign(p.ui,{outfitIndex:index,outfitFocus:'tabs',outfitConfirm:null,outfitRenaming:false});return true;
}
export function outfitInventoryAction(g,p,action){
 if(typeof action!=='string'||!p.ui)return false;
 const u=p.ui,isEditor=u.shop==='outfit',isIntro=u.shop==='outfit-intro',isOutfit=action.startsWith('outfit');
 // The ordinary inventory switcher has no edit, unlock, or rename controls.
 if(!isEditor&&!isIntro){
   const canSwitch=safeOwner(g,p)&&ensureOutfits(p)&&!u.shop&&u.storage==null&&!u.loot&&!u.bag&&!u.socket&&!u.split&&!u.wizardCards&&!u.carry;
   // Real vertical order is the head slot, the outfit strip, then Pets.
   // The free set is always focusable; locked sets are visually present but
   // not traversable until purchased at Hemming.
   if(canSwitch&&u.outfitSwitchFocus){
     if(['up','down','close','panel','pet-care'].includes(action)||action.startsWith('panel:')||action.startsWith('select:')){
       delete u.outfitSwitchFocus;delete u.outfitSwitchIndex;
       if(action==='up'){u.petCareSelected=true;return true;}
       if(action==='down'){delete u.petCareSelected;u.panel='gear';u.index=SLOTS.indexOf('head');return true;}
       return false;
     }
     if(['next','prev'].includes(action)){
       const i=u.outfitSwitchIndex??p.activeOutfit,step=action==='next'?1:-1;
       for(let candidate=i+step;candidate>=0&&candidate<OUTFIT_COUNT;candidate+=step){
         if(p.outfits[candidate].unlocked){u.outfitSwitchIndex=candidate;break;}
       }
       return true;
     }
     if(action==='use'){const i=u.outfitSwitchIndex??p.activeOutfit;const ok=activateOutfit(p,i);notify(g,p,ok,ok?p.outfits[i].name+' equipped.':'Cannot equip that set right now.');return true;}
     if(!isOutfit)return true;
   }
   if(canSwitch&&(u.petCareSelected&&action==='down'||!u.petCareSelected&&action==='up'&&u.panel==='gear'&&SLOTS[u.index]==='head')){
      delete u.petCareSelected;u.outfitSwitchFocus=true;u.outfitSwitchIndex=p.activeOutfit;return true;
   }
   if(!isOutfit)return false;
   if(!safeOwner(g,p)||!ensureOutfits(p)||u.shop||u.storage!=null||u.loot||u.bag||u.socket||u.split||u.wizardCards||u.carry)return true;
   let i=action==='outfitCycle'?((p.activeOutfit+1)%OUTFIT_COUNT):Number(action.split(':')[1]);
   if(action==='outfitCycle'){for(let n=0;n<OUTFIT_COUNT&&!p.outfits[i]?.unlocked;n++)i=(i+1)%OUTFIT_COUNT;}
   if(action==='outfitCycle'||action.startsWith('outfitSwitch:')){
    const ok=activateOutfit(p,i);if(ok&&u.outfitSwitchFocus)u.outfitSwitchIndex=i;notify(g,p,ok,ok?p.outfits[i].name+' equipped.':'This outfit is locked or cannot be equipped right now.');
   }
   return true;
 }
 if(!safeOwner(g,p)||!ensureOutfits(p)||!p.room||g.shopOwner(p)!==p){p.ui=null;return true;}
 if(isIntro){
   if(action==='outfitContinue'||action==='use'){editState(p);g.uiRevision=(g.uiRevision||0)+1;}
   else if(['close','outfitBack'].includes(action))p.ui=null;
   return true;
 }
 const back=()=>{if(u.outfitConfirm!=null){u.outfitConfirm=null;return;}if(u.outfitRenaming){u.outfitRenaming=false;return;}p.ui=null;};
 if(['close','outfitBack'].includes(action)){back();return true;}
 if(u.outfitConfirm!=null){
   if(['prev','next','up','down'].includes(action)){u.outfitActionIndex=1-(u.outfitActionIndex||0);return true;}
   if(action==='outfitUnlockConfirm'||action==='use'&&u.outfitActionIndex===0){
    const i=u.outfitConfirm;u.outfitConfirm=null;const ok=unlockOutfit(p,i);notify(g,p,ok,ok?'Outfit slot unlocked.':'You need 1 Legendary Essence.');return true;
   }
   if(action==='use')u.outfitConfirm=null;
   return true;
 }
 if(u.outfitRenaming&&!action.startsWith('outfitRename:'))return true;
 const index=u.outfitIndex,selected=p.outfits[index],slot=SLOTS[u.outfitGearIndex];
 if(action.startsWith('outfitSelect:')){chooseIndex(p,Number(action.split(':')[1]));return true;}
 if(action.startsWith('outfitGear:')){const i=Number(action.split(':')[1]);if(Number.isInteger(i)&&i>=0&&i<SLOTS.length)Object.assign(u,{outfitGearIndex:i,outfitFocus:'gear',outfitSource:'gear'});return true;}
 if(action.startsWith('outfitPack:')){const i=Number(action.split(':')[1]);if(Number.isInteger(i)&&i>=0&&i<32)Object.assign(u,{outfitPackIndex:i,outfitFocus:'pack',outfitSource:'pack'});return true;}
 if(action==='outfitUnlock'||!selected.unlocked&&action==='use'){if(!selected.unlocked){u.outfitConfirm=index;u.outfitActionIndex=0;}return true;}
 if(action==='outfitRenameOpen'){if(selected.unlocked)u.outfitRenaming=true;return true;}
 if(action.startsWith('outfitRename:')){const ok=renameOutfit(p,index,action.slice('outfitRename:'.length));if(ok)u.outfitRenaming=false;notify(g,p,ok,ok?'Outfit renamed.':'Use a name from 1 to 20 characters.');return true;}
 if(!selected.unlocked&&!['prev','next','up','down','panel'].includes(action))return true;
 if(action==='outfitEquip'){const ok=activateOutfit(p,index);notify(g,p,ok,ok?selected.name+' equipped.':'Cannot equip that set right now.');return true;}
 if(action==='outfitStore'||action==='outfitWithdraw'){
   const type=p.inventory[u.outfitPackIndex]?.type;const destination=action==='outfitStore'&&u.outfitSource==='pack'&&!fitsSlot(type,slot)?ITEMS[type]?.slot:slot;const ok=outfitEdit(p,index,action==='outfitStore'?'store':'withdraw',u.outfitPackIndex,destination);if(ok&&destination)u.outfitGearIndex=SLOTS.indexOf(destination);notify(g,p,ok,ok?'Outfit updated.':'Wrong equipment slot or backpack full.');return true;
 }
 if(action==='panel'){const order=selected.unlocked?['tabs','gear','pack','actions']:['tabs','actions'];u.outfitFocus=order[(order.indexOf(u.outfitFocus)+1)%order.length];if(u.outfitFocus==='pack'||u.outfitFocus==='gear')u.outfitSource=u.outfitFocus;return true;}
 if(action==='use'){
   if(u.outfitFocus==='tabs'){u.outfitFocus='gear';u.outfitSource='gear';return true;}
   if(u.outfitFocus==='actions'){
    return outfitInventoryAction(g,p,[u.outfitSource==='gear'?'outfitWithdraw':'outfitStore','outfitEquip','outfitRenameOpen','outfitBack'][u.outfitActionIndex||0]);
   }
   if(u.outfitFocus==='pack'){const item=p.inventory[u.outfitPackIndex];if(item&&ITEMS[item.type]?.slot){u.outfitGearIndex=SLOTS.indexOf(ITEMS[item.type].slot);return outfitInventoryAction(g,p,'outfitStore');}return true;}
   if(u.outfitFocus==='gear')return outfitInventoryAction(g,p,'outfitWithdraw');
 }
 if(['prev','next','up','down'].includes(action)){
  const horizontal=action==='prev'||action==='next',delta=action==='prev'||action==='up'?-1:1;
  if(u.outfitFocus==='tabs'){
    if(horizontal)chooseIndex(p,gridNeighbor(index,action,OUTFIT_COUNT,OUTFIT_COUNT));
    else if(delta>0){u.outfitFocus=selected.unlocked?'gear':'actions';u.outfitGearIndex=SLOTS.indexOf('head');u.outfitActionIndex=0;u.outfitSource='gear';}
  }else if(u.outfitFocus==='gear'){
    const current=SLOTS[u.outfitGearIndex];
    if(action==='up'&&current==='head')u.outfitFocus='tabs';
    else if(action==='down'&&current==='feet'){
      u.outfitFocus='pack';u.outfitPackIndex=u.outfitPackEntryColumn??defaultFeetPackColumn;u.outfitSource='pack';
    }else {u.outfitGearIndex=SLOTS.indexOf(equipmentNeighbor(current,action));u.outfitSource='gear';}
  }else if(u.outfitFocus==='pack'){
    if(action==='up'&&u.outfitPackIndex<8){
      u.outfitPackEntryColumn=u.outfitPackIndex;u.outfitFocus='gear';u.outfitGearIndex=SLOTS.indexOf('feet');u.outfitSource='gear';
    }else if(action==='down'&&u.outfitPackIndex>=24){
      u.outfitFocus='actions';u.outfitActionIndex=Math.min(3,Math.floor((u.outfitPackIndex%8)/2));u.outfitActionEntryIndex=u.outfitActionIndex;u.outfitSource='pack';
    }else {u.outfitPackIndex=gridNeighbor(u.outfitPackIndex,action,8,32);u.outfitSource='pack';}
  }else if(u.outfitFocus==='actions'){
    if(!selected.unlocked){if(action==='up')u.outfitFocus='tabs';}
    else if(horizontal)u.outfitActionIndex=gridNeighbor(u.outfitActionIndex||0,action,4,4);
    else if(delta<0){u.outfitFocus='pack';u.outfitSource='pack';if(u.outfitActionIndex!==u.outfitActionEntryIndex)u.outfitPackIndex=24+u.outfitActionIndex*2;}
  }
  return true;
 }
 return true;
}