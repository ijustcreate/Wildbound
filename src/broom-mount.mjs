import {horseUrgeSpeed} from './horse-urge.mjs';
import {ITEMS,clearSlot} from './items.mjs';
import {broomSpeedPotionMultiplier} from './broom-speed-potion.mjs';
export const BROOM_HOVER_HEIGHT=38;
const ASTRAL_STEED_JUMP_HOLD=.13;
const ASTRAL_STEED_FLAP_IMPULSE=420;
export const isAstralSteed=p=>p.broomMount?.kind==='astral-steed';
export const isAstralSteedFlying=p=>isAstralSteed(p)&&p.broomMount.longJump===true&&p.jumpHeight>0;
const carriedCupBonus=(p,key)=>{
 const types=[...(p?.inventory||[]).map(item=>item?.type),p?.equipment?.hand1,p?.equipment?.hand2];
 return types.reduce((sum,type)=>sum+(ITEMS[type]?.quidditchCup?Number(ITEMS[type][key])||0:0),0);
};
export const broomFlightSpeed=p=>isAstralSteed(p)?horseUrgeSpeed((p.broomMount.spurredUntil||0)-p.broomMount.time,isAstralSteedFlying(p)?155:92,246):
 (ITEMS[p.broomMount?.item?.type]?.broomSpeed||210)*(1+carriedCupBonus(p,'broomSpeedBonus'))*broomSpeedPotionMultiplier(p);
export const broomDashCooldownMultiplier=p=>ITEMS[p.broomMount?.item?.type]?.broomDashCooldownMultiplier??1;
export const broomDashCooldownReduction=p=>p.broomMount?carriedCupBonus(p,'broomDashCooldownReduction'):0;
export function summonAstralSteed(g,p,itemType){
 if(isAstralSteed(p))return dismountBroom(g,p);
 const outdoors=g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom&&!p.wildLandsRoom;
 const maple=g.trainTest?.finalGame?.neighborhood&&!g.trainTest.finalGame.opened;
 const mountObstructed=maple&&g.blocked?.(p.x,p.y,8,false,false,false,0,0,false,{...p,broomMount:{kind:'astral-steed'}});
 if(!outdoors||mountObstructed||p.hp<=0||p.room||p.nothingDesktop||p.trainRide||p.pirateRide||p.broomMount||p.swimming||p.underBridge||
    p.vehicleId||p.stableHorseId||p.controlledFollowerId||p.redwoodTier>0||g.openingBoard){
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
  wingHover:false});
 g.message?.('Astral Steed summoned. Hold Jump to fly. Release to land. Tap the left face button or F to gallop.');
 g.onSound?.('mount',p);
 return true;
}

function dismissAstralSteed(g,p){
 delete p.broomMount;delete p.broomPet;
 Object.assign(p,{dashTime:0,dashRecovery:0,dashGhosts:[],jumpVelocity:p.jumpHeight>0?-20:0,wingHover:false,broomReleaseLatch:true});
 g.message?.('The Astral Steed returns to the stars.');
 g.onSound?.('dismount',p);
 return true;
}
export function useBroom(g,p,index){const item=p.inventory?.[index];if(!ITEMS[item?.type]?.mount&&item?.type!=='mounted_broom')return false;if(p.broomMount){dismountBroom(g,p);return true;}if(item.type==='mounted_broom'){p.inventory[index]={type:ITEMS[item.broomType]?.mount?item.broomType:'flying_broom',qty:1};return true;}if(p.hp<=0||p.room||g.interiorWorld||p.trainRide||p.pirateRide||p.vehicleId||p.stableHorseId||p.controlledFollowerId||g.openingBoard||!['play','won'].includes(g.phase)){p.ui.notice='Use the broom outdoors during an expedition.';return true;}if(item.qty!==1){p.ui.notice='Split out one broom before riding.';return true;}p.broomMount={item:structuredClone(item),time:0};p.inventory[index]={type:'mounted_broom',qty:1,...(item.type!=='flying_broom'?{broomType:item.type}:{})};p.ui=null;p.attack=p.charge=p.dashTime=p.dashRecovery=0;p.bowAiming=p.swimming=false;p.diveDepth=0;p.jumpHeight=Math.max(1,p.jumpHeight||0);p.jumpVelocity=0;g.message?.('Broom mounted. Move to fly; B / loot button to dismount.');g.onSound?.('mount',p);g.persist?.();return true;}
export function dismountBroom(g,p){if(!p.broomMount)return false;if(isAstralSteed(p))return dismissAstralSteed(g,p);const index=p.inventory.findIndex(i=>i?.type==='mounted_broom');if(index<0){g.message?.('Make space to return your broom before dismounting.');g.onSound?.('menuError',p);return false;}p.inventory[index]=structuredClone(p.broomMount.item);delete p.broomMount;delete p.broomPet;p.dashTime=p.dashRecovery=0;p.dashGhosts=[];p.jumpVelocity=-20;p.wingHover=false;p.broomReleaseLatch=true;g.message?.('Broom returned to your inventory.');g.onSound?.('dismount',p);g.persist?.();return true;}
export function tickBroomFlight(g,p,dt,hoverHeight=BROOM_HOVER_HEIGHT){
 if(!p.broomMount)return false;
 if(p.hp<=0||p.room||g.interiorWorld||p.pirateRide||p.vehicleId){dismountBroom(g,p);return false;}
 const mount=p.broomMount;
 if(isAstralSteed(p)){
  const design=g.trainTest?.design;
  if(!design?.wildLands||design.activeRoom||p.wildLandsRoom||p.swimming||!p.inventory?.some(item=>item?.type===mount.item.type)){
   dismissAstralSteed(g,p);
   return false;
  }
  mount.time+=dt;
  if(!(p.jumpHeight>0))mount.longJump=false;
  else if(!mount.longJump&&p.jumpHeld&&!p.jumpCut&&p.jumpVelocity>0&&p.jumpAge>=ASTRAL_STEED_JUMP_HOLD){
   mount.longJump=true;
   p.jumpVelocity=Math.max(p.jumpVelocity,ASTRAL_STEED_FLAP_IMPULSE);
   g.onSound?.('flight',p);
  }
  // Keep the launch arc, then sustain the wingbeat until the rider releases Jump.
  if(mount.longJump&&p.jumpHeld&&p.jumpVelocity<=0){
   const target=(p.jumpSupportHeight||0)+64,step=90*dt;
   p.jumpHeight+=Math.max(-step,Math.min(step,target-p.jumpHeight));p.jumpAge+=dt;p.jumpVelocity=0;
   return true;
  }
  return false;
 }
 mount.time+=dt;p.jumpHeight+=(hoverHeight-(p.jumpHeight||0))*(1-Math.exp(-dt*7));p.groundHeight=0;p.jumpVelocity=0;p.jumpAge=1;p.landTime=0;p.swimming=false;p.diveDepth=0;p.wingHover=false;return true;
}
export function broomProfileInventory(p){return (p.inventory||[]).map(i=>i?.type==='mounted_broom'?structuredClone(p.broomMount?.item||{type:ITEMS[i.broomType]?.mount?i.broomType:'flying_broom',qty:1}):structuredClone(i));}
