import {railwayStations,stationPoint} from './railway-station.mjs';
import {give,take,count,clearSlot} from './items.mjs';
export {claimEmporiumOwl as summonEmporiumOwl} from './owl-companions.mjs';
import {expeditionPlayers} from './expedition-player-layers.mjs';
import {ownStationOwl,ownsCompanionVariant,migrateStationOwl,recordPreviewCompanions} from './hunter-pets.mjs';
import {STATION_OWL} from './owl-emporium.mjs';
import {clearShot} from './navigation.mjs';
export const STATION_OWL_TREAT='meat',STATION_OWL_FEED_REACH=48;
export function stationOwlCages(g){const t=g.trainTest;if(!t||t.design.activeRoom)return [];return railwayStations(t.design).flatMap(w=>w.station.props.filter(p=>p.kind==='owl_crate').map(p=>({...stationPoint(w,p),id:p.id})));}
// A station cage no longer spawns its own independent follower. All owned
// bird flight, perching and travel use the permanent companion actor.
export const stationOwlFor=()=>undefined;
function nearbyCage(g,p){
 if(!g.trainTest||p.room||p.trainRide||p.hp<=0||p.spectator||p.controlledFollowerId||p.swimming||p.vehicleId||p.broomMount||p.wingHover||(p.jumpHeight||0)>8)return null;
 return stationOwlCages(g).find(c=>{
  if(g.trainTest.openOwlCages?.has(c.id))return false;
  const dx=p.x-c.x,dy=p.y-c.y,n=Math.hypot(dx,dy);
  if(n>STATION_OWL_FEED_REACH)return false;
  // Trace to the near bars, not through the solid cage center.
  const outside=Math.min(23,n);return clearShot(g,p,{x:c.x+dx/(n||1)*outside,y:c.y+dy/(n||1)*outside},1);
 })||null;
}
export function owlPrompt(g,p){return nearbyCage(g,p)?'FEED OWL · 1 MEAT':'';}
function tell(g,p,message){if(p.ui)p.ui.notice=message;else g.message?.(message);}
function previewHasTreat(g,p){
 const t=g.trainTest,original=t?.returnPlayers?.find(a=>a.id===p.id);
 if(!original)return true;
 const delta=t.alleyPurchases?.[p.id]?.delta?.[STATION_OWL_TREAT]||0;
 return count(original,STATION_OWL_TREAT)+delta>0;
}
function noteOwned(g,p,origin){p.npcQuests??={};p.npcQuests.snowy_owl={...p.npcQuests.snowy_owl,active:false,migrated:true,name:STATION_OWL.name,origin};g.uiRevision=(g.uiRevision||0)+1;}
export function openOwlCage(g,p){
 const cage=nearbyCage(g,p);if(!cage)return false;
 migrateStationOwl(p);
 if(ownsCompanionVariant(p,STATION_OWL.variant)){tell(g,p,'Your Spectacled Owl is already in Companion care. Leave this owl for another explorer.');return true;}
 if(!previewHasTreat(g,p)||!take(p.inventory,STATION_OWL_TREAT)){tell(g,p,'Offer one piece of meat through the bars first.');return true;}
 if(!ownStationOwl(p)){give(p.inventory,STATION_OWL_TREAT,1);return true;}
 (g.trainTest.openOwlCages??=new Set()).add(cage.id);g.trainTest.distantStations?.clear();
 noteOwned(g,p,cage.id);const receipt=recordPreviewCompanions(g,p);if(receipt)receipt.delta[STATION_OWL_TREAT]=(receipt.delta[STATION_OWL_TREAT]||0)-1;
 g.effects?.push({x:cage.x,y:cage.y-32,text:'♥',color:'#ff9eaf',life:1.5});g.onSound?.('heal',p);
 tell(g,p,p.hunterPet?.owlVariant===STATION_OWL.variant?'The Spectacled Owl accepts the treat and joins you!':'The Spectacled Owl accepts the treat. It is waiting in Companion care.');
 g.persist?.();return true;
}
export function tickStationOwls(g){
 const party=expeditionPlayers(g);let changed=false;
 for(const p of party)if(migrateStationOwl(p)){changed=true;recordPreviewCompanions(g,p);}
 // Remove only the former station-rescue actors; the active menu owl
 // lives in hunterPet and other bird species are untouched.
 if(g.stationOwls?.length)g.stationOwls=g.stationOwls.filter(a=>!(a.kind==='snowy_owl'&&!a.owlVariant));
 if(changed){g.uiRevision=(g.uiRevision||0)+1;g.persist?.();}
}
export const catchStationOwl=()=>false;
export function releaseStationOwl(g,p,index){
 const item=p.inventory[index];if(item?.type!=='caught_snowy_owl')return false;
 if(p.room||p.trainRide||p.hp<=0||p.controlledFollowerId){tell(g,p,'Release your rescued station owl outdoors.');return true;}
 const original=g.trainTest?.returnPlayers?.find(a=>a.id===p.id),delta=g.trainTest?.alleyPurchases?.[p.id]?.delta?.caught_snowy_owl||0;
 if(original&&count(original,'caught_snowy_owl')+delta<=0){tell(g,p,'Bring your rescued owl cage from your expedition.');return true;}
 const copy=structuredClone(p.inventory);if(--copy[index].qty===0)clearSlot(copy,index);
 if(!give(copy,'critter_cage',1)){tell(g,p,'Make room for the empty cage.');return true;}
 p.inventory=copy;migrateStationOwl(p);ownStationOwl(p,{name:p.npcQuests?.snowy_owl?.name});
 noteOwned(g,p,p.npcQuests?.snowy_owl?.origin);
 const receipt=recordPreviewCompanions(g,p);if(receipt){receipt.delta.caught_snowy_owl=(receipt.delta.caught_snowy_owl||0)-1;receipt.delta.critter_cage=(receipt.delta.critter_cage||0)+1;}
 tell(g,p,'Your rescued Spectacled Owl is in Companion care.');g.persist?.();return true;
}
export function transferStationOwls(g,t){
 let changed=false;for(const original of t.returnPlayers){const p=g.players.find(p=>p.id===original.id);if(!p)continue;
  if(p.npcQuests?.snowy_owl){original.npcQuests??={};original.npcQuests.snowy_owl=structuredClone(p.npcQuests.snowy_owl);changed=migrateStationOwl(original)||changed;}
  for(const [type,n]of Object.entries(t.owlDeltas?.[p.id]||{})){if(n<0)take(original.inventory,type,-n);else if(n>0){original.npcQuests??={};const q=original.npcQuests.train_students??={received:{},pending:[]};q.pending??=[];if(!give(original.inventory,type,n))q.pending.push({type,qty:n});}changed=true;}
 }
 return changed;
}
