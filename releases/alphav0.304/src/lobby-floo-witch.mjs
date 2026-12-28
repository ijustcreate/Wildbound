import {carriesInnWand} from './hogsmeade.mjs';
import {give,take,ITEMS,BACKPACK_SLOTS} from './items.mjs';
import {discoverFloo} from './floo-knowledge.mjs';
import {flooHearths} from './floo-travel.mjs';
import {ALLEY_SHOP_HEARTH} from './diagon-alley.mjs';
import {FLOO_MOUSE} from './lobby-floo-mouse.mjs';
export const FLOO_WITCH=FLOO_MOUSE;
export const flooWitchActor=()=>({...FLOO_WITCH,sprite:'wizard_mouse',kind:'wizard_mouse',hp:1,faceX:0,faceY:1,equipment:{head:'witch_hat_slate'}});
// Some older edible/bait/meal items predate the general food flag.
// Respect explicit food metadata, and include the actual older kitchen items;
// no vague name matching, captured live fauna, gear, essences or potion-only supplies.
const olderFood=new Set(['fruit','meat','coconut','cup_of_tea','christmas_chocolate','easter_chocolate','tofurkey','herb_stuffing','mushroom_gravy','scooby_snack']);
export function mouseFood(type){const def=ITEMS[type];return !!def&&!def.slot&&(def.food===true||olderFood.has(type));}
export function foodOffers(p){return [...new Set((p.inventory||[]).filter(i=>i?.qty>0&&mouseFood(i.type)).map(i=>i.type))];}
export function witchView(p,tradeMenu=false){
 const wand=carriesInnWand(p),food=foodOffers(p);
 if(tradeMenu)return {text:food.length?"Splendid! A morsel of your choice for a pinch of Floo Powder.":"Oh dear, no food? Bring me a spare morsel, and I'll gladly trade it for a pinch of Floo Powder.",
 choices:[...food.map(type=>({label:'Swap 1 '+ITEMS[type].name+' for Floo Powder',action:'trade:'+type})),{label:'Back to our chat',action:'trade-back'}]};
 return {text:"Psst! Over here, dear friend. Did you know we can travel by fireplace? "+(wand?"I can show you how.":"Find a wand in the lobby chest and I'll show you."),
 choices:[{label:'Trade for Floo Powder',action:'trade-menu'},...(wand?[{label:'Teach me all Floo locations',action:'teach'},...(!p.field?.flooGift?[{label:'A little starter powder?',action:'gift'}]:[])]:[])]};
}
export function exchangeMouseFood(g,p,type){
 if(!mouseFood(type))return "Oh dear, that isn't a morsel I can eat.";
 // Prepare the entire exchange on a copy. A full backpack may accept
 // powder if the last food in a stack creates the required free slot.
 const next=structuredClone(p.inventory||[]);
 if(!take(next,type,1))return "You haven't any of that left, I’m afraid.";
 if(!give(next,'floo_powder',1,BACKPACK_SLOTS))return 'There’s no room for powder in your backpack, dear friend. Let’s leave your food where it is.';
 p.inventory=next;g.persist?.();return 'Splendid! Thank you ever so much. Here is your pinch of Floo Powder. *His whiskers twitch with delight.*';
}
export function witchAction(g,p,action){
 if(action?.startsWith('trade:'))return exchangeMouseFood(g,p,action.slice(6));
 if(!carriesInnWand(p))return witchView(p).text;
 if(action==='teach'){
  for(const h of flooHearths(null,ALLEY_SHOP_HEARTH))discoverFloo(null,p,h.id);
  discoverFloo(null,p,'lobby');(p.field??={}).debugFlooAll=true;g.persist?.();return 'The linked hearths are in your journal, dear friend. Look for the little green rune and speak your destination clearly.';
 }
 if(action==='gift'&&!p.field?.flooGift){
  if(!give(p.inventory,'floo_powder',3))return 'A little room in your backpack first, if you please.';
  (p.field??={}).flooGift=true;g.persist?.();return 'Three pinches to get you started, my friend. One pinch for each journey. Mind the soot!';
 }
 return '';
}

