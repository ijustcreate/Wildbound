import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {give,ITEMS} from './items.mjs';
import {equipmentIceHeatRadius} from './equipment-ice-heat.mjs';
import {iceHeatEligible} from './ice-thermal.mjs';
import {submergedEquipment} from './swim-equipment.mjs';
import {enableExpeditionLayers,expeditionRoom,expeditionPlayers,withExpeditionTravellers,switchPartitionedExpeditionLayer} from './expedition-player-layers.mjs';
import {spellTransition} from './portal-transition.mjs';
import {frostmereFrozenLakeDepthAt} from './frostmere-lake-layout.mjs';
import {BREATH_SECONDS} from './swimming.mjs';

export const ALIEN_CAVE_ROOM='frozen-alien-cave';
export const ALIEN_CAVE_ENTRY=Object.freeze({x:8780,y:2120});
export const ALIEN_CAVE_BOUNDS=Object.freeze({x:8470,y:1450,w:470,h:350,left:8470,top:1450,right:8940,bottom:1800});
export const ALIEN_CAVE_POOL=Object.freeze({x:8700,y:1716,rx:92,ry:61});
export const ALIEN_CAVE_RETURN=Object.freeze({x:8700,y:1746});
export const ALIEN_CAVE_ALIEN=Object.freeze({x:8750,y:1555});
export const ALIEN_CAVE_CHEST=Object.freeze({x:8596,y:1572});
const center={x:8705,y:1619,rx:202,ry:151};
const thawSeconds=3.8;
export const ALIEN_CAVE_THAW_SECONDS=thawSeconds;
export const inAlienCave=(g,p)=>expeditionRoom(g,p)===ALIEN_CAVE_ROOM;
// Both art and collision use this same scalloped ellipse for the cave and pool.
export function alienCaveFloorDepth(x,y){
 const t=Math.atan2((y-center.y)/center.ry,(x-center.x)/center.rx);
 return 1-Math.hypot((x-center.x)/center.rx,(y-center.y)/center.ry)+.045*Math.sin(t*7)+.027*Math.cos(t*11);
}
export function alienCavePoolDepth(x,y){
 const p=ALIEN_CAVE_POOL,t=Math.atan2((y-p.y)/p.ry,(x-p.x)/p.rx);
 return 1-Math.hypot((x-p.x)/p.rx,(y-p.y)/p.ry)+.05*Math.sin(t*5)+.025*Math.cos(t*9);
}
export function alienCaveSurface(x,y){
 if(alienCaveFloorDepth(x,y)<0)return 'blocked';
 const depth=alienCavePoolDepth(x,y);
 return depth>.21?'water':depth>0?'shallow':'grass';
}
export function alienCaveState(g){
 const t=g.trainTest;if(!t)return null;
 const s=t.alienCave??={thaw:0,thawed:false};
 s.thaw=s.thawed?thawSeconds:Math.max(0,Math.min(thawSeconds,Number(s.thaw)||0));
 return s;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function alienCaveBlocked(g,x,y,r=7,from=null){
 if(!Number.isFinite(x+y))return true;
 // The irregular wall is checked by the actor's whole contact disc.
 if([[0,0],[-r,0],[r,0],[0,-r],[0,r]].some(([dx,dy])=>alienCaveFloorDepth(x+dx,y+dy)<0))return true;
 const b=[{...ALIEN_CAVE_CHEST,r:13},{...ALIEN_CAVE_ALIEN,r:alienCaveState(g).thawed?7:18}];
 return b.some(o=>{const gap=Math.hypot(x-o.x,y-o.y);return gap<o.r+r&&(!from||gap<=dist(from,o));});
}
const surfaceActive=g=>!!(g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality&&!g.trainTest.wildLandsOverview);
const traveler=p=>p?.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.vehicleId&&!p.wingHover&&!(p.jumpHeight>5);
const submerged=p=>p.swimming&&(p.underWildIce||(p.diveDepth||0)>.12);
export const nearAlienEntrance=(g,p)=>surfaceActive(g)&&traveler(p)&&!p.ui&&submerged(p)&&dist(p,ALIEN_CAVE_ENTRY)<=30&&frostmereFrozenLakeDepthAt(p.x,p.y)>64;
function storedQuest(p){return p.npcQuests??={};}
function includesFish(v,depth=0){
 if(v==null||depth>6)return false;
 if(v==='babblefish'||v?.type==='babblefish'&&(v.qty??1)>0)return true;
 if(Array.isArray(v))return v.some(a=>includesFish(a,depth+1));
 if(typeof v==='object')return Object.values(v).some(a=>includesFish(a,depth+1));
 return false;
}
export function ownsBabblefish(p){
 const hero=p.controlMainLoadout||p;
 return [hero.inventory,hero.equipment,hero.equipmentSockets,p.chests,p.outfits,p.starterChest,p.field?.overflow].some(v=>includesFish(v));
}
// If an explorer dropped their translator, reclaim their old dropped copy
// only after the replacement fits. Never remove another character's fish.
export const babblefishOwnerKey=p=>String(p.profileId??p.id);
function reclaimDroppedFish(g,p){
 const owner=babblefishOwnerKey(p),lists=[g.loot,g.lobbyLoot,...Object.values(g.trainTest?.expeditionRoomActors||{}).map(v=>v.loot),...Object.values(g.storageRoomLoot||{}),...(g.portals||[]).map(d=>d.well?.drops)];
 for(const list of new Set(lists.filter(Array.isArray)))for(let i=list.length-1;i>=0;i--)
  if(list[i]?.type==='babblefish'&&list[i].babblefishOwner===owner)list.splice(i,1);
}
export function alienCaveChestOpen(p){return !!p?.npcQuests?.alienCaveChest;}
const CLOSE={label:'I must be going.',action:'close'};
export function alienCaveNPC(g){
 const s=alienCaveState(g),nearest=(expeditionPlayers(g)||[]).filter(p=>inAlienCave(g,p)&&p.hp>0).reduce((best,p)=>!best||dist(p,ALIEN_CAVE_ALIEN)<dist(best,ALIEN_CAVE_ALIEN)?p:best,null);
 const dx=nearest?nearest.x-ALIEN_CAVE_ALIEN.x:0,dy=nearest?nearest.y-ALIEN_CAVE_ALIEN.y:1;
 return {id:'frozen-alien',npcId:'frozen-alien',title:'A visitor from far away',name:'Little visitor',kind:'player',sprite:'explorer-teal',...ALIEN_CAVE_ALIEN,
 hp:1,maxHp:1,moving:false,walking:false,animationAction:'idle',playerFrame:s.thawed?undefined:0,faceX:s.thawed?dx:0,faceY:s.thawed?dy:1,
 appearance:{...DEFAULT_APPEARANCE,heightLevel:'1',skin:'#98aca8',shirt:'#a4aca9',pants:'#879b98',shoes:'#738c89',hair:'none',facialHair:'none'},
 equipment:{head:'grey_alien_head'}};
}
const nearNPC=(g,p)=>inAlienCave(g,p)&&traveler(p)&&!p.swimming&&dist(p,ALIEN_CAVE_ALIEN)<56&&alienCaveState(g).thawed;
function validTalk(g,p){return nearNPC(g,p)&&p.ui?.alienCaveVisitor&&p.ui.ownerDevice===p.device;}
export function alienCaveDialogueView(g,p){
 if(!validTalk(g,p))return {text:'The little visitor waits on the dry ledge.',choices:[CLOSE]};
 const has=ownsBabblefish(p),given=p.npcQuests?.babblefishReward;
 const message=p.ui.notice||'';
 if(p.ui.node==='rewarded')return {npc:alienCaveNPC(g),title:'A gift from the stars',text:"There! A Babblefish. Keep it with you and all the little creatures here will make perfect sense. Listen closely.",choices:[CLOSE],notice:message};
 const text=has?"Hello, warm friend! Can you hear what the small creatures are saying? My little fish loves your company.":
 given?"Oh! You've lost your little translator? Worry not, they are very good at swimming home. I've another for you.":
 "Thank you, warm friend! I thought I would be a little statue forever. On my world, every tiny creature has a story to tell. Here, take a Babblefish; you'll hear them too!";
 return {npc:alienCaveNPC(g),title:'A visitor from far away',text,choices:has?[CLOSE]:[{label:given?'May I have a replacement Babblefish?':'Thank you! I would love a Babblefish.',action:'alien:fish'},CLOSE],notice:message};
}
export function alienCaveDialogueAction(g,p,action){
 const u=p.ui;if(!u?.alienCaveVisitor)return false;
 if(action==='close'||!validTalk(g,p)){p.ui=null;p.consumeInput=true;return true;}
 const {choices}=alienCaveDialogueView(g,p);
 if(['up','prev','down','next'].includes(action)){u.index=((u.index||0)+choices.length+(['down','next'].includes(action)?1:-1))%choices.length;return true;}
 if(action==='use')action=choices[u.index||0]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(action!=='alien:fish'||!choices.some(c=>c.action===action)||ownsBabblefish(p))return true;
 if(!give(p.inventory,'babblefish',1)){u.notice='Your backpack is full. Make room and come back; the fish can wait.';u.revision=(u.revision||0)+1;return true;}
 reclaimDroppedFish(g,p);storedQuest(p).babblefishReward=true;u.node='rewarded';u.index=0;u.notice='';u.revision=(u.revision||0)+1;
 g.onSound?.('inventory',p);g.persist?.();return true;
}
export function alienCavePrompt(g,p){
 if(nearAlienEntrance(g,p))return 'Enter hidden underwater passage';
 if(!inAlienCave(g,p)||!traveler(p)||p.ui)return '';
 if(submerged(p)&&dist(p,ALIEN_CAVE_RETURN)<36)return 'Swim back through passage';
 if(!p.swimming&&dist(p,ALIEN_CAVE_CHEST)<44&&!alienCaveChestOpen(p))return 'Open frozen supplies chest';
 if(!p.swimming&&dist(p,ALIEN_CAVE_ALIEN)<49&&!alienCaveState(g).thawed)return 'Inspect frozen visitor';
 if(nearNPC(g,p))return 'Talk to little visitor';
 return '';
}
function arrival(g,p){
 const others=expeditionPlayers(g).filter(q=>q!==p&&inAlienCave(g,q));
 for(const [dx,dy] of [[0,0],[-23,0],[23,0],[0,-22],[-23,-22],[23,-22]]){
  const loc={x:ALIEN_CAVE_RETURN.x+dx,y:ALIEN_CAVE_RETURN.y+dy};
  if(alienCaveSurface(loc.x,loc.y)==='water'&&!others.some(q=>dist(q,loc)<16))return loc;
 }
 return ALIEN_CAVE_RETURN;
}
import {requestPartyTravel} from './party-travel.mjs';
function relocate(g,p,room,loc,agreed=false){
 if(!agreed&&requestPartyTravel(g,p,'alien-cave:'+room,room?'swim through the hidden passage':'swim back through the passage',party=>{
   if(room)alienCaveState(g);
   for(const [i,q] of party.entries())relocate(g,q,room,q===p?loc:room?arrival(g,q):{x:loc.x+i*16,y:loc.y},true);
 },{canJoin:q=>q.swimming}))return;

 if(room)alienCaveState(g);
 const breath=Number.isFinite(p.breath)?p.breath:BREATH_SECONDS,dive=Math.max(.65,p.diveDepth||0);
 enableExpeditionLayers(g);withExpeditionTravellers(g,[p],()=>switchPartitionedExpeditionLayer(g,room));
 Object.assign(p,{...loc,faceX:0,faceY:-1,ui:null,consumeInput:true,interactUsed:true,swimming:true,diveDepth:dive,breath,breathVisible:1,
  underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,wingHover:false,charge:0,attack:0,moving:false,walking:false,slideX:0,slideY:0,dashTime:0,dashRecovery:0});
 if(room){delete p.underWildIce;}else p.underWildIce=true;
 for(const k of ['trainRide','pirateRide','mountainDescent','peakFlight','redwoodTier','redwoodFall','trainPetHop','divingBoardSupport'])delete p[k];
 g.trainTest.wildLandsOverview=false;spellTransition(g,p);g.persist?.();
}
export function interactAlienCave(g,p){
 const prompt=alienCavePrompt(g,p);if(!prompt)return false;
 if(prompt==='Enter hidden underwater passage'){relocate(g,p,ALIEN_CAVE_ROOM,arrival(g,p));return true;}
 if(prompt==='Swim back through passage'){relocate(g,p,null,ALIEN_CAVE_ENTRY);return true;}
 if(prompt==='Open frozen supplies chest'){
  // Provide a real heat source in this room, even for explorers who arrive
  // without a torch. Recheck capacity before closing the personal chest.
  const pack=structuredClone(p.inventory||[]);
  if(!give(pack,'torch',1)||!give(pack,'potion',2)){g.message?.('Make room for the supplies first.');return true;}
  p.inventory=pack;storedQuest(p).alienCaveChest=true;g.message?.('Found a torch and two health potions.');g.onSound?.('inventory',p);g.persist?.();return true;
 }
 if(prompt==='Inspect frozen visitor'){g.message?.('Someone is alive in that ice! Hold a lit torch or another source of heat beside the block.');return true;}
 if(prompt==='Talk to little visitor'){
  p.ui={shop:'npc-dialogue',alienCaveVisitor:true,npcId:'frozen-alien',ownerDevice:p.device,node:'greeting',index:0};p.consumeInput=true;p.interactUsed=true;p.moving=false;return true;
 }
 return false;
}
export function tickAlienCaveThaw(g,dt){
 const s=alienCaveState(g);if(!s||s.thawed)return false;
 const heat=(expeditionPlayers(g)||[]).some(p=>inAlienCave(g,p)&&iceHeatEligible(p)&&!submergedEquipment(p)&&equipmentIceHeatRadius(p)>0&&dist(p,ALIEN_CAVE_ALIEN)<=equipmentIceHeatRadius(p)+12);
 if(!heat)return false;
 s.thaw=Math.min(thawSeconds,s.thaw+Math.max(0,Math.min(.1,dt)));
 if(s.thaw>=thawSeconds-1e-7){
  s.thaw=thawSeconds;s.thawed=true;
  g.message?.('The ice melts. The little visitor blinks and smiles.');g.onSound?.('heal');g.persist?.();return true;
 }
 return false;
}
