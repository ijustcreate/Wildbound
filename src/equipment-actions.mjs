import {ITEMS,SLOTS,unequip,refreshVitals} from './items.mjs';
import {protectedItem} from './field-systems.mjs';
import {canDropInventoryItem,dropInventoryItem} from './inventory-world.mjs';
import {nothingUseItem} from './wildbound-desktop-portal.mjs';
import {MOONWALKER_SHOES} from './wildbound-desktop-items.mjs';
export function equipmentAction(g,p,action){
 const u=p.ui;
 if(!u||u.panel!=='gear'||u.socket||u.bag||u.split||u.shop||!['use','equip','drop','store','moonwalk','unequip','offhand'].includes(action))return false;
 let slot=SLOTS[u.index%SLOTS.length];if(p.equipment[slot]==='occupied')slot='hand1';
 const type=p.equipment[slot],def=ITEMS[type];
 if(type===MOONWALKER_SHOES&&nothingUseItem(g,p,action,type,true))return true;
 if(['moonwalk','unequip','offhand'].includes(action)&&type!==MOONWALKER_SHOES)return false;
 if(!def){u.notice='This equipment slot is empty.';return true;}
 if(['use','equip','unequip','offhand'].includes(action)){
  u.notice=unequip(p,slot)?def.name+' unequipped.':'Backpack full — free one slot to unequip'+(canDropInventoryItem(g,p)?', or choose Drop equipped.':'.');
 }else{
  if(!canDropInventoryItem(g,p)){u.notice='Free a backpack slot to unequip here.';return true;}
  if(protectedItem(p,type)){u.notice='Unlock this item in Field Kit before dropping it.';return true;}
  if(!dropInventoryItem(g,p,type,1,{sockets:[...(p.equipmentSockets?.[slot]||[])]}))return true;
  p.equipment[slot]=null;if(p.equipmentSockets)delete p.equipmentSockets[slot];
  if(def.twoHanded)p.equipment.hand2=null;
  refreshVitals(p);if(!p.nothingDesktop)u.notice=def.name+' dropped on the ground.';
 }
 g.persist();g.uiRevision=(g.uiRevision||0)+1;return true;
}
