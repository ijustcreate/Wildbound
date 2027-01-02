import {carriesInnWand} from './hogsmeade.mjs';
import {give,take,itemKind,ITEMS,BACKPACK_SLOTS} from './items.mjs';
import {discoverFloo,knownFloo} from './floo-knowledge.mjs';
import {characterWildsUnlocked} from './classic-discovery.mjs';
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
// The trade consumes top-level backpack stacks only (the same list passed to take).
export function mouseFoodCount(p,type){return mouseFood(type)?(p.inventory||[]).reduce((n,i)=>n+(i?.type===type&&i.qty>0?i.qty:0),0):0;}
export function foodOffers(p){return [...new Set((p.inventory||[]).filter(i=>i?.qty>0&&mouseFood(i.type)).map(i=>i.type))];}
// Existing profile/session journal flag is the durable receipt. Never infer
// a gift from powder in a bag, a wand, a debug lesson or travel discoveries.
const starterClaimed=p=>!!p.field?.flooGift;
export const starterGiftAvailable=p=>!starterClaimed(p)&&(carriesInnWand(p)||p.field?.debugFlooAll===true);
// Refer to the item the selected character actually carries. Starter wand
// is a model name, not proof that it came from the chest: transfer deliberately
// strips starterStock. Never fabricate an acquisition history.
const isWand=type=>itemKind(type)==='wand';
export const ashwickCarriedWand=p=>[p.equipment?.hand1,p.equipment?.hand2,...(p.inventory||[]).filter(i=>i?.qty>0).map(i=>i.type)].find(isWand);
const storedWand=p=>(p.chests||[]).flatMap(chest=>chest||[]).find(i=>i?.qty>0&&isWand(i.type))?.type;
const learnedHearths=p=>{const linked=new Set(flooHearths(null,ALLEY_SHOP_HEARTH).map(h=>h.id));return new Set(knownFloo(p).filter(id=>linked.has(id))).size;};
function ashwickGreeting(p){
 const wand=ashwickCarriedWand(p),learned=learnedHearths(p),travelled=characterWildsUnlocked(p)||(p.level||1)>1;
 const intro=travelled?"Oh, hello! A fellow traveller. I'm Professor Ashwick.":"Hey, hi there. Oh! You surprised me! I'm Professor Ashwick, the Hearth Mouse.";
 const detail=wand?(" I see a "+ITEMS[wand].name+"!"):learned?(" You know "+learned+" linked "+(learned===1?'hearth':'hearths')+" already."): " I look after the Floo Network.";
 const help=starterGiftAvailable(p)?" Would you like a little starter powder?":learned?" Need a hand with the fireplaces?":!travelled&&!wand?" My friend Frodo by the Gameboard helps new explorers. I can help you with fireplaces.":" Need help with a fireplace, or would you like to barter for powder?";
 return intro+detail+help;
}
function ashwickWandAdvice(p){
 const wand=ashwickCarriedWand(p),stored=storedWand(p);
 let line=wand?("Oh! You're carrying a "+ITEMS[wand].name+". That's just right for the inn's wand rule."):stored?("No wand on you just now, but there's a "+ITEMS[stored].name+" in your personal storage. Bring it with you."):Array.isArray(p.starterChest)&&p.starterChest.some(i=>i?.type==='starter_wand'&&i.qty>0)?"Your Starter chest along the lower-right wall has a Starter wand waiting.":"The Starter chest along the lower-right wall supplies a Starter wand. If you've taken it, check your equipment or storage.";
 line+=" Carry or equip a wand to visit the Three Broomsticks normally.";
 return line+(starterClaimed(p)?" You've already had my starter powder; I'm happy to barter for more.":starterGiftAvailable(p)?" Would you like a little starter powder?":" I can also barter for Floo Powder.");
}
function ashwickFlooAdvice(p){
 const learned=learnedHearths(p);
 const first=learned?"Your journal has "+learned+" linked "+(learned===1?'hearth':'hearths')+" already.": "Walk up to a linked fireplace to learn its address.";
 const next=p.field?.debugFlooAll?" Your testing lesson also opens lobby Floo trips.":characterWildsUnlocked(p)?" You're ready to start journeys from the lobby.":" Lobby Floo journeys normally unlock after you complete Wildbound or enter its board portal.";
 return first+" At a lit hearth, use Floo Powder and choose a known address. One pinch per trip!"+next;
}
export function witchView(p,tradeMenu=false){
 const wand=carriesInnWand(p),food=foodOffers(p);
 if(tradeMenu)return {text:food.length?"Splendid! A morsel of your choice for a pinch of Floo Powder.":"Oh dear, no food? Bring me a spare morsel, and I'll gladly trade it for a pinch of Floo Powder.",
 choices:[...food.map(type=>({label:'Swap 1 '+ITEMS[type].name+' for Floo Powder ('+mouseFoodCount(p,type)+' owned)',action:'trade:'+type})),{label:'Back to our chat',action:'trade-back'}]};
 return {text:ashwickGreeting(p),
 choices:[{label:'How does Floo travel work?',action:'floo-how'},{label:wand?'What can I do with my wand?':'Where can I find a wand?',action:'wand-where'},{label:'Trade for Floo Powder',action:'trade-menu'},...(starterGiftAvailable(p)?[{label:'A little starter powder?',action:'gift'}]:[]),{label:'Teach me all Floo locations (debug)',action:'teach'}]};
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
 if(action==='floo-how')return ashwickFlooAdvice(p);
 if(action==='wand-where')return ashwickWandAdvice(p);
 if(action?.startsWith('trade:'))return exchangeMouseFood(g,p,action.slice(6));
 // Debug lessons are an intentional opt-in shortcut, not an automatic unlock.
 if(action==='teach'){
  for(const h of flooHearths(null,ALLEY_SHOP_HEARTH))if(h?.id)discoverFloo(null,p,h.id);
  discoverFloo(null,p,'lobby');(p.field??={}).debugFlooAll=true;g.persist?.();return 'Every linked hearth is in your journal, dear friend. Use Floo Powder beside a lit fireplace. This testing lesson also lets you start a Floo trip before completing Wildbound.';
 }
 if(action==='gift'){
  // Recheck at action time: an old dialogue button must not grant again.
  if(starterClaimed(p))return "You've already had your starter powder, dear friend. I'm happy to barter for more.";
  if(!starterGiftAvailable(p))return "Bring your wand when you travel. I'm happy to barter for powder.";
  const next=structuredClone(p.inventory||[]);
  if(!give(next,'floo_powder',3,BACKPACK_SLOTS))return 'A little room in your backpack first, if you please.';
  // Commit both the reward and its receipt together, before persistence.
  p.inventory=next;(p.field??={}).flooGift=true;g.persist?.();
  return 'Three pinches to get you started, my friend. One pinch for each journey. After that, we can barter for more. Mind the soot!';
 }
 return !carriesInnWand(p)&&!p.field?.debugFlooAll?witchView(p).text:'';
}

