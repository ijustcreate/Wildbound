/** Charon's public ferry: the paid crossing never alters the private deed,
 * combat captain or player-owned skiff. Saved state lives with the beacon. */
import {TWILIGHT_LIGHTHOUSE} from './wildbound-twilight-edge.mjs';
import {enableExpeditionLayers,expeditionReality,expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {requestPartyTravel} from './party-travel.mjs';
import {take} from './items.mjs';
import {spellTransition} from './portal-transition.mjs';
import {MOONWALKER_SHOES} from './wildbound-desktop-items.mjs';
export const CHARON_FERRY_SECONDS=5.6;
const id='charon-ferry-service';
const dock=twilight=>({x:TWILIGHT_LIGHTHOUSE.x+(twilight?254:170),y:TWILIGHT_LIGHTHOUSE.y-118});
const landing=(twilight,i=0)=>({x:TWILIGHT_LIGHTHOUSE.x+(twilight?239:151)-i*14,y:TWILIGHT_LIGHTHOUSE.y-77});
const ready=(g,p)=>p.hp>0&&!p.room&&!expeditionRoom(g,p)&&!p.nothingDesktop&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.wingHover&&!p.jumpHeight&&!p.vehicleId;
const fare=p=>(p.inventory||[]).reduce((n,s)=>n+(s?.type==='dark_essence'?s.qty||0:0),0);
const progress=g=>g.trainTest?.twilightLighthouse;
const near=(p,at,r=65)=>Math.hypot(p.x-at.x,p.y-at.y)<r;
export function tickCharonFerry(g,dt){
 const light=progress(g);if(light?.lit!==true||!g.trainTest?.design.wildLands||g.trainTest.preparing||!['play','won'].includes(g.phase))return;
 const ferry=light.ferry??={elapsed:0,docked:false};
 if(ferry.docked)return;
 // Wait for the first actual approach to the pier; lighting the lamp upstairs
 // must not spend the visible arrival while everyone is still in the tower.
 if(!expeditionPlayers(g).some(p=>p.hp>0&&!expeditionRoom(g,p)&&!expeditionReality(g,p)&&near(p,dock(false),440)))return;
 const old=ferry.elapsed||0;ferry.elapsed=Math.min(CHARON_FERRY_SECONDS,old+Math.max(0,dt));
 if(ferry.elapsed>=CHARON_FERRY_SECONDS){ferry.docked=true;g.message?.('Charon has arrived at the lighthouse pier.');g.persist?.();}
 else if(old===0)g.persist?.();
}
export function charonFerryVehicle(g,twilight=expeditionReality(g)){
 const light=progress(g),state=light?.ferry;if(!light?.lit||!state||g.trainTest.design.activeRoom)return null;
 if(twilight&&!state.docked)return null;
 const at=dock(twilight),u=state.docked?1:Math.max(0,Math.min(1,(state.elapsed||0)/CHARON_FERRY_SECONDS)),smooth=u*u*(3-2*u);
 // Follow an open-water arc into berth, settling into the existing hull heading.
 const x=at.x+240*(1-smooth),y=at.y-260*(1-smooth)-40*Math.sin(Math.PI*u);
 const heading=state.docked?-Math.PI/2:-2.34+(.77*smooth);
 return {id,name:'Charon',x,y,heading,w:44,h:98,voidSkiff:true,ferryService:true,claimed:false,twilight,hover:true,occupiable:state.docked,speed:state.docked?0:50,seats:{},wake:state.docked?[]:Array.from({length:6},(_,i)=>{const age=(i+1)*.17,q=Math.max(0,u-age/CHARON_FERRY_SECONDS),t=q*q*(3-2*q);return {x:at.x+240*(1-t),y:at.y-260*(1-t)-40*Math.sin(Math.PI*q),at:(g.time||0)-age,heading:-2.34+.77*t};}),fading:state.docked?undefined:.2+.8*Math.min(1,u*3)};
}
export function charonFerryPrompt(g,p){return expeditionReality(g,p)?'Charon · Return to the lighthouse':'Charon · Ferry to the Void';}
export function openCharonFerry(g,p){
 const v=charonFerryVehicle(g,expeditionReality(g,p));
 if(!v?.occupiable||!ready(g,p)||!near(p,v))return false;
 p.ui={shop:'npc-dialogue',npcId:id,charonFerry:true,index:0};p.consumeInput=true;p.moving=false;
 return true;
}
export function charonFerryView(g,p){
 if(!p.ui?.charonFerry)return null;
 const reverse=expeditionReality(g,p),v=charonFerryVehicle(g,reverse);
 const npc={id,name:'Charon',kind:'skeleton_wizard',hp:1,faceX:0,faceY:1,equipment:{head:'warlock_hood',chest:'warlock_robe'}};
 const warning=p.equipment?.feet!==MOONWALKER_SHOES?' Without Moonwalker Shoes, the Void swiftly consumes the living. You can return here for free.':'';
 return {npc,title:'Charon · Ferryman of the Veil',text:reverse?'The beacon still burns on the living shore. I will carry you home without a second fare.':'A single Dark Essence, and I shall ferry you beyond the veil.'+warning,
  choices:[{label:reverse?'Return to the lighthouse':'Pay 1 Dark Essence and cross',action:'charon-cross',disabled:!v?.occupiable||(!reverse&&fare(p)<1),detail:reverse?'Free return':fare(p)+' Dark Essence carried'},{label:'Leave',action:'close'}]};
}
function cross(g,p,travellers,fromTwilight){
 if(!progress(g)?.ferry?.docked||travellers.some(q=>!ready(g,q)||expeditionReality(g,q)!==fromTwilight||!near(q,dock(fromTwilight),145)))return false;
 // Revalidate the exact fare immediately after all party votes. No partial
 // charge, no travel on a failed/expired request, no debit for the free return.
 if(!fromTwilight&&!take(p.inventory,'dark_essence',1)){g.message?.('Charon asks for one Dark Essence.');return false;}
 enableExpeditionLayers(g);
 for(const [i,q] of travellers.entries()){
  Object.assign(q,landing(!fromTwilight,i),{twilightReality:!fromTwilight,wildLandsRoom:null,room:null,ui:null,swimming:false,moving:false,moveSpeed:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,charge:0,attack:0,dashTime:0,consumeInput:true});
  delete q.twilightConsumption;
 }
 spellTransition(g,travellers);g.message?.(fromTwilight?'Charon returns you to the northern lighthouse.':'Charon carries you through the veil into Twilight.');g.persist?.();
 return true;
}
export function charonFerryAction(g,p,action){
 if(!p.ui?.charonFerry)return false;
 const view=charonFerryView(g,p),choices=view.choices;
 if(['next','down','prev','up'].includes(action)){p.ui.index=(p.ui.index+1)%choices.length;return true;}
 if(action==='use')action=choices[p.ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(action!=='charon-cross')return true;
 if(choices[0].disabled){p.ui.notice='One Dark Essence is required for the outward fare.';return true;}
 const reverse=expeditionReality(g,p);
 p.ui=null;
 const canJoin=q=>ready(g,q)&&expeditionReality(g,q)===reverse&&near(q,dock(reverse),145);
 if(requestPartyTravel(g,p,'charon-ferry:'+Number(reverse),reverse?'return with Charon':'take Charon into the Void',travellers=>cross(g,p,travellers,reverse),{canJoin}))return true;
 cross(g,p,[p],reverse);return true;
}
