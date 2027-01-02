import {STRANGE_MUSHROOM} from './strange-mushroom.mjs';
import {ITEMS,SLOTS,socketCount} from './items.mjs';
import {protectedItem} from './field-systems.mjs';
import {salvageReason} from './salvage.mjs';
import {canDropInventoryItem,canTossBait} from './inventory-world.mjs';
import {hasCarvingKnife} from './pumpkins.mjs';
import {CRYSTAL_BALL_ID,MAGIC_MUSHROOM_ID} from './divination-content.mjs';
import {BROOM_SPEED_POTION} from './broom-speed-potion.mjs';
import {isFortescueIceCream} from './fortescue-ice-cream.mjs';
import {WIZARD_CARD_COLLECTION} from './wizard-card-collection.mjs';
import {SHRINKING_CANDY} from './shrinking-candy.mjs';
import {SCOOBY_SNACK,SCOOBY_WHISTLE,ownsScooby,scoobyIsSummoned} from './scooby-pet.mjs';
import {nothingItemAction} from './wildbound-desktop-portal.mjs';
import {EMPRESS_PEARL} from './wildbound-desktop-items.mjs';
import {HOLIDAY_ITEM_USE} from './holiday-items.mjs';
import {ASTRAL_BRIDLE,HOVER_BRIEFCASE,hasHoverFuel} from './museum-relic-items.mjs';
import {MYSTERY_MACHINE_KEY} from './mystery-machine-items.mjs';
import {hockeyPuckUse,PUCK_SUMMONER} from './hockey-items.mjs';

// Keep action order stable; stack-specific controls appear only when useful.
export function inventoryToolbar(game,p,pad){
  const u=p.ui,gear=u.panel==='gear',pack=u.panel==='pack';
  const slot=gear?SLOTS[u.index]:null,occupied=gear&&p.equipment[slot]==='occupied';
  const type=gear?p.equipment[occupied?'hand1':slot]:p.inventory[u.index]?.type;
  const item=gear?{type,qty:1}:p.inventory[u.index],def=ITEMS[type];
  const keyboard=p.device==='keyboard',carrying=!!u.carry,empty='Select an item first.';
  const christmas=['santa_letter','wrapped_present','christmas_bell','christmas_chocolate','toy_train'].includes(type);
  const customUse=hockeyPuckUse(type)?(type===PUCK_SUMMONER?'Summon puck':'Place puck'):['meat','fruit'].includes(type)?'Toss as bait':type===STRANGE_MUSHROOM?'Eat strange mushroom':type===SCOOBY_WHISTLE?(scoobyIsSummoned(p)?'Dismiss Scooby':'Call Scooby'):type==='zonko_firework'?'Launch firework':type==='flaming_footprints'||type===SHRINKING_CANDY?'Eat candy':type==='butterbeer'?'Drink Butterbeer':type==='floo_powder'?'Use Floo Powder':type===CRYSTAL_BALL_ID?'Ask the crystal ball':type===MAGIC_MUSHROOM_ID?'Eat magic mushroom':type===BROOM_SPEED_POTION?'Drink broom speed potion':type===WIZARD_CARD_COLLECTION?'Open card collection':isFortescueIceCream(type)?'Eat ice cream':['chocolate_frog','caught_chocolate_frog'].includes(type)?'Eat Chocolate Frog':null;
  const holidayUse=pack&&!u.shop?HOLIDAY_ITEM_USE[type]:null;
  const canUse=def&&(christmas||customUse||holidayUse||def.owlCage||def.mount||def.mountReservation||def.relic||def.slot||def.bag||def.recipe||type.startsWith('caught_')||['potion','stamina_potion','coconut','hot_chocolate','honeycomb','trap','trial_letter'].includes(type));
  const carving=pack&&!u.shop&&type==='pumpkin'&&hasCarvingKnife(p);
  const nothingUse=nothingItemAction(game,p,type,gear);
  const dropReason=!def?empty:!pack&&!gear?'Select an item in your bag or equipment.':!canDropInventoryItem(game,p)?'Items can only be dropped during an expedition.':type===EMPRESS_PEARL&&p.nothingDesktop?'Keep the pearl for the return trip.':protectedItem(p,type)?'Unlock this item in Field Kit first.':'';
  const option=(id,label,key,action,reason='')=>({id,label,key,action,reason:u.petCareSelected?'Select an item first.':carrying&&id!=='move-item'?'Place or cancel the held item first.':reason});
  const options=[
    option('use',type==='wrapped_present'?'Unwrap':type==='christmas_chocolate'?'Eat':type==='christmas_bell'?'Ring':type==='toy_train'?'Place train':['trial_letter','santa_letter'].includes(type)?'Read':carving?'Carve':gear?'Unequip':customUse|| (def?.parrotCage?'Call parrot':def?.owlCage?'Adopt owl':def?.mount?'Mount':def?.mountReservation?'Dismount':def?.bag?'Open bag':def?.relic?'Store in bag':def?.recipe?'Learn recipe':def?.slot?'Equip':'Use'),keyboard?'Enter':pad[0],type==='trial_letter'||customUse||def?.owlCage?'use':carving?'carve':gear?'use':'equip',!def?empty:!gear&&!carving&&!canUse?type==='pumpkin'?'Equip a knife in either hand to carve this pumpkin.':type==='arrow'?'Arrows are used automatically when you fire a bow.':'This item has no direct use yet.':''),
    option('offhand',def?.slot==='hand2'&&def.eitherHand?'Hand 1':'Hand 2',keyboard?'2':pad[3],'equipOffhand',!pack||(def?.slot!=='hand1'&&!def?.eitherHand)||def?.twoHanded?'Select a one-handed weapon.':item.qty>1?'Split this stack first; the top face button splits stacks.':''),
    option('sockets-'+u.panel,'Sockets',keyboard?'T':pad[6]+'+'+pad[3],'sockets',!def||!socketCount(type)||occupied?'Select equipment with trinket sockets.':''),
    option('salvage-hold',type==='wrapped_present'?'Unwrap':'Salvage',keyboard?'V':pad[7],'salvage',type==='wrapped_present'?(protectedItem(p,type)?'Unlock this item in Field Kit first.':''):salvageReason(p)),
    option('move-item',carrying?'Place':'Move',keyboard?'M':'LS','pick',carrying?'':!def||occupied?'Select an item to move.':''),
    option('split','Split',keyboard?'2':pad[3],'split',!pack||!(item?.qty>1)?'Select a stack of at least two items.':''),
    option('dropOne','Drop one',keyboard?'Shift+Del':pad[6]+'+'+pad[2],'dropOne',!pack?'Select an item in your backpack.':dropReason),
    option('drop',gear?'Drop gear':item?.qty>1?'Drop stack':'Drop',keyboard?'Del':pad[2],'drop',dropReason),
  ];
  if(pack&&!u.shop&&def?.libraryBook){options[0]=option('use','Read',keyboard?'Enter':pad[0],'use');options[6]=option('dropOne','Return',keyboard?'Shift+Del':pad[6]+'+'+pad[2],'dropOne');options[7]=option('drop','Return',keyboard?'Del':pad[2],'drop');}
  if(pack&&!u.shop&&def?.libraryCard)options[0]=option('use','Library membership',keyboard?'Enter':pad[0],'use');
  if(pack&&!u.shop&&['meat','fruit'].includes(type))options[0]=option('use','Toss as bait',keyboard?'Enter':pad[0],'use',canTossBait(game,p)?'':'Bait can only be tossed on expedition ground.');
  if(holidayUse)options[0]=option('use',holidayUse,keyboard?'Enter':pad[0],'use');
  if(pack&&!u.shop&&type==='tick_tock_clock')options[0]=option('use','Wind',keyboard?'Enter':pad[0],'use');
  if(pack&&!u.shop&&type==='christmas_train_ticket')options[0]=option('use','Call train',keyboard?'Enter':pad[0],'use');
  if(pack&&!u.shop&&type===SCOOBY_SNACK&&ownsScooby(p))options[0]=option('use','Give a Scooby Snack to Scooby',keyboard?'Enter':pad[0],'use');
  if(pack&&!u.shop&&type===HOVER_BRIEFCASE)options[0]=option('use',hasHoverFuel(p)?'⏻ Power on':'Power on',keyboard?'Enter':pad[0],'use',
    hasHoverFuel(p)?'':'Carry blue Magic Essence to power the case.');
  if(pack&&!u.shop&&type===ASTRAL_BRIDLE)options[0]=option('use','Summon steed',keyboard?'Enter':pad[0],'summon-astral-steed');
  if(pack&&!u.shop&&type===MYSTERY_MACHINE_KEY)options[0]=option('use','Call or park van',keyboard?'Enter':pad[0],'use');
  if(nothingUse){
    options[0]=option('use',nothingUse.label,keyboard?'Enter':pad[0],nothingUse.action,nothingUse.reason);
    if(gear)options[1]=option('unequip','Unequip',keyboard?'2':pad[3],'unequip');
  }
  if(pack&&!u.shop&&p.nothingDesktop&&!p.inventory?.some(item=>item?.type===EMPRESS_PEARL))options.push(option('nothing-shore','Return to shore','','nothing-shore'));
  return {item,def,gear,options};
}
