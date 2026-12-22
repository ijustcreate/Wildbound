import {carriesInnWand} from './hogsmeade.mjs';
import {give} from './items.mjs';
import {discoverFloo} from './floo-knowledge.mjs';
import {flooHearths} from './floo-travel.mjs';
import {ALLEY_SHOP_HEARTH} from './diagon-alley.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
export const FLOO_WITCH=Object.freeze({id:'floo-witch',x:335,y:139,reach:36,name:'Professor Ashwick'});
export const flooWitchActor=()=>({...FLOO_WITCH,sprite:'player',kind:'player',hp:1,faceX:0,faceY:1,
 equipment:{head:'witch_hat_slate',chest:'hogwarts_student_robes',pants:'hogwarts_trousers',feet:'hogwarts_shoes'},
 appearance:{...DEFAULT_APPEARANCE,hair:'waves',hairColor:'#aba7a4',skin:'#c59a7c'}});
export function witchView(p){
 const wand=carriesInnWand(p);
 return {text:wand?'A wand! I can teach you the Floo network. Discover a hearth by visiting it or learning its name. Its little rune will stay lit for you.':
  'If you get a wand, I can teach you something cool. There is one in the chest here in the lobby!',
 choices:wand?[{label:'Teach me all Floo locations',action:'teach'},...(!p.field?.flooGift?[{label:'May I have some Floo powder?',action:'gift'}]:[]),{label:'Buy Floo powder · 10 coins',action:'buy'}]:[]};
}
export function witchAction(g,p,action){
 if(!carriesInnWand(p))return witchView(p).text;
 if(action==='teach'){
  for(const h of flooHearths(null,ALLEY_SHOP_HEARTH))discoverFloo(null,p,h.id);
  discoverFloo(null,p,'lobby');g.persist?.();return 'The linked fireplaces are in your journal. Find the little rune on the right, beneath each mantel.';
 }
 if(action==='gift'&&!p.field?.flooGift){
  if(!give(p.inventory,'floo_powder',3))return 'Make room in your backpack first.';
  (p.field??={}).flooGift=true;g.persist?.();return 'Three pinches to start you off. One pinch carries you on each journey.';
 }
 if(action==='buy'){
  if((p.coins||0)<10)return 'A pinch costs 10 coins.';
  if(!give(p.inventory,'floo_powder',1))return 'Make room in your backpack first.';
  p.coins-=10;g.persist?.();return 'One pinch of Floo powder. Speak clearly when you travel!';
 }
 return '';
}
