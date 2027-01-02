import {showArcadeInsertCoin,clearArcadeInsertCoin} from './felix-arcade-insert-coin.mjs';
import {expeditionPlayers} from './expedition-player-layers.mjs';

export const ARCADE_GOLD_COST=1;
export const arcadeGold=owner=>Number.isFinite(Number(owner?.coins))?Math.max(0,Math.floor(Number(owner.coins))):0;
const pending=new WeakSet();

// Transaction is synchronous and keyed to the actual adventure owner, never
// controller index or a copied profile. Save the new purse immediately after
// the paid transition; false/throw from the transition refunds its reservation.
export function paidArcadeStart(world,owner,begin,{onDenied=()=>{},onPaid=()=>{},creditAnchor=null}={}){
 if(!owner||!expeditionPlayers(world).includes(owner)||owner.hp<=0||owner.spectator||owner.device?.startsWith('net:')||pending.has(owner))return false;
 const gold=arcadeGold(owner);
 if(gold<ARCADE_GOLD_COST){showArcadeInsertCoin(world,owner,creditAnchor);onDenied('NOT ENOUGH GOLD - 1 GOLD PER CREDIT');return false;}
 pending.add(owner);owner.coins=gold-ARCADE_GOLD_COST;
 let accepted=false;
 try{accepted=begin()!==false;return accepted;}
 finally{
  pending.delete(owner);
  if(!accepted)owner.coins=arcadeGold(owner)+ARCADE_GOLD_COST;
  else {clearArcadeInsertCoin(owner);try{world.persist?.();}finally{onPaid(owner.coins);}}
 }
}
