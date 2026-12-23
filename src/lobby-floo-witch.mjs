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
 if(tradeMenu)return {text:food.length?'What a lovely assortment! A single morsel for a single pinch of powder, if you please.':'Not a morsel today? No matter. Come back when you have a little something to spare.',
 choices:[...food.map(type=>({label:'Swap 1 '+ITEMS[type].name+' for Floo Powder',action:'trade:'+type})),{label:'Back to our chat',action:'trade-back'}]};
 return {text:"Oh, hello there! Did you know witches and wizards can use fireplaces to travel? "+(wand?"I can show you the linked hearths. If you've a spare morsel, I'd be delighted to swap it for a pinch of Floo Powder.":"You’ll need a wand for the lesson; there is one in the chest here in the lobby. If you've a spare morsel, I'd gladly swap it for a pinch of powder."),
 choices:[...(wand?[{label:'Teach me all Floo locations',action:'teach'},...(!p.field?.flooGift?[{label:'May I have some Floo powder?',action:'gift'}]:[])]:[]),{label:'Trade a spare morsel',action:'trade-menu'}]};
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
  discoverFloo(null,p,'lobby');g.persist?.();return '*He straightens his tiny hat.* All the linked fireplaces are in your journal. Look for the little green rune beneath each mantel, and speak your destination clearly.';
 }
 if(action==='gift'&&!p.field?.flooGift){
  if(!give(p.inventory,'floo_powder',3))return 'A little room in your backpack first, if you please.';
  (p.field??={}).flooGift=true;g.persist?.();return 'Three pinches to get you started, my friend. One pinch for each journey. Mind the soot!';
 }
 return '';
}

