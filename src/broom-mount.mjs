import {ITEMS,clearSlot} from './items.mjs';
import {broomSpeedPotionMultiplier} from './broom-speed-potion.mjs';
export const BROOM_HOVER_HEIGHT=38;
export const ASTRAL_STEED_HOVER=82;
export const ASTRAL_STEED_CLIMB=138;
export const isAstralSteed=p=>p.broomMount?.kind==='astral-steed';
export const broomFlightSpeed=p=>isAstralSteed(p)?256:(ITEMS[p.broomMount?.item?.type]?.broomSpeed||210)*broomSpeedPotionMultiplier(p);
export const broomDashCooldownMultiplier=p=>ITEMS[p.broomMount?.item?.type]?.broomDashCooldownMultiplier??1;
export function summonAstralSteed(g,p,itemType){
 if(isAstralSteed(p))return dismountBroom(g,p);
 const outdoors=g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom&&!p.wildLandsRoom;
 if(!outdoors||p.hp<=0||p.room||p.nothingDesktop||p.trainRide||p.pirateRide||p.broomMount||p.swimming||p.underBridge||
    p.vehicleId||p.controlledFollowerId||p.redwoodTier>0||g.openingBoard){
  const notice='Use the Astral Bridle on foot in the open Wild Lands.';
  if(p.ui)p.ui.notice=notice;
  else g.message?.(notice);
  g.onSound?.('menuError',p);
  return true;
 }
 const equipped=p.inventory?.some(item=>item?.type===itemType);
 if(!equipped)return false;
 p.broomMount={kind:'astral-steed',item:{type:itemType,qty:1},time:0};
 Object.assign(p,{ui:null,attack:0,charge:0,dashTime:0,dashRecovery:0,bowAiming:false,swimming:false,diveDepth:0,
  wingHover:false,jumpHeight:Math.max(1,p.jumpHeight||0),jumpVelocity:0});
 g.message?.('Astral Steed summoned. Hold Jump to climb or use your Loot button to dismount.');
 g.onSound?.('mount',p);
 return true;
}

function dismissAstralSteed(g,p){
 delete p.broomMount;delete p.broomPet;
 Object.assign(p,{dashTime:0,dashRecovery:0,dashGhosts:[],jumpVelocity:-20,wingHover:false,broomReleaseLatch:true});
 g.message?.('The Astral Steed returns to the stars.');
 g.onSound?.('dismount',p);
 return true;
}
export function useBroom(g,p,index){const item=p.inventory?.[index];if(!ITEMS[item?.type]?.mount&&item?.type!=='mounted_broom')return false;if(p.broomMount){dismountBroom(g,p);return true;}if(item.type==='mounted_broom'){p.inventory[index]={type:ITEMS[item.broomType]?.mount?item.broomType:'flying_broom',qty:1};return true;}if(p.hp<=0||p.room||g.interiorWorld||p.trainRide||p.pirateRide||p.vehicleId||p.controlledFollowerId||g.openingBoard||!['play','won'].includes(g.phase)){p.ui.notice='Use the broom outdoors during an expedition.';return true;}if(item.qty!==1){p.ui.notice='Split out one broom before riding.';return true;}p.broomMount={item:structuredClone(item),time:0};p.inventory[index]={type:'mounted_broom',qty:1,...(item.type!=='flying_broom'?{broomType:item.type}:{})};p.ui=null;p.attack=p.charge=p.dashTime=p.dashRecovery=0;p.bowAiming=p.swimming=false;p.diveDepth=0;p.jumpHeight=Math.max(1,p.jumpHeight||0);p.jumpVelocity=0;g.message?.('Broom mounted. Move to fly; B / loot button to dismount.');g.onSound?.('mount',p);g.persist?.();return true;}
export function dismountBroom(g,p){if(!p.broomMount)return false;if(isAstralSteed(p))return dismissAstralSteed(g,p);const index=p.inventory.findIndex(i=>i?.type==='mounted_broom');if(index<0){g.message?.('Make space to return your broom before dismounting.');g.onSound?.('menuError',p);return false;}p.inventory[index]=structuredClone(p.broomMount.item);delete p.broomMount;delete p.broomPet;p.dashTime=p.dashRecovery=0;p.dashGhosts=[];p.jumpVelocity=-20;p.wingHover=false;p.broomReleaseLatch=true;g.message?.('Broom returned to your inventory.');g.onSound?.('dismount',p);g.persist?.();return true;}
export function tickBroomFlight(g,p,dt,hoverHeight=BROOM_HOVER_HEIGHT){if(!p.broomMount)return false;if(p.hp<=0||p.room||g.interiorWorld||p.pirateRide||p.vehicleId){dismountBroom(g,p);return false;}if(isAstralSteed(p)&&(!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom||p.wildLandsRoom||!p.inventory?.some(item=>item?.type===p.broomMount.item.type))){dismissAstralSteed(g,p);return false;}p.broomMount.time+=dt;p.jumpHeight+=(hoverHeight-(p.jumpHeight||0))*(1-Math.exp(-dt*7));p.groundHeight=0;p.jumpVelocity=0;p.jumpAge=1;p.landTime=0;p.swimming=false;p.diveDepth=0;p.wingHover=false;return true;}
export function broomProfileInventory(p){return (p.inventory||[]).map(i=>i?.type==='mounted_broom'?structuredClone(p.broomMount?.item||{type:ITEMS[i.broomType]?.mount?i.broomType:'flying_broom',qty:1}):structuredClone(i));}
