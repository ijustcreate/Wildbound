import { ITEMS, give, sellValue, take } from "./items.mjs";
import {activeLocationDesign,locationMarker,locationFloorBlocked} from './location-designs.mjs';
import {OUTFIT_BENCH} from './outfit-keeper-station.mjs';
export const ROOM_STATIONS={get robot(){const m=locationMarker('storage','robot',{x:51,y:197});return {...(m.x===65&&m.y===184?{...m,x:51,y:197}:m),r:12};},get vending(){const m=locationMarker('storage','vending',{x:285,y:137});return {...((m.x===255&&m.y===158||(m.x===282||m.x===285)&&m.y===117)?{...m,x:285,y:137}:m),halfW:16,halfH:10};}};
export const storageChestPoints=()=>{const all=activeLocationDesign('storage')?.markers?.filter(m=>m.role==='storage_chest')||[];return [60,160,260].map((x,index)=>all.find(m=>m.index===index)||{x,y:70,index});};
export function roomBlocked(x, y) {
  if(locationFloorBlocked('storage',x,y))return true;
  return (
    Math.hypot(x - ROOM_STATIONS.robot.x, y - ROOM_STATIONS.robot.y) < 20 ||
    (Math.abs(x - ROOM_STATIONS.vending.x) < 24 && Math.abs(y - (ROOM_STATIONS.vending.y-2)) < 17) ||
    (Math.abs(x-OUTFIT_BENCH.x)<OUTFIT_BENCH.halfW+4&&Math.abs(y-OUTFIT_BENCH.y)<OUTFIT_BENCH.halfH+4) ||
    storageChestPoints().some(p=>Math.abs(x-p.x)<17&&y>p.y-18&&y<p.y+3)
  );
}
export function vendingStock() {
  return [['potion',10,1],['stamina_potion',15,1],['arrow',10,8],['trap',8,2],['fruit',4,3],['cartridge',8,6],['empty_jar',4,1],['critter_cage',8,1],['torch',12,1],['lantern',16,1],['barricade',10,1],['mosquito_charm',35,1]].map(([type,price,bundle])=>({type,price,bundle,qty:type==='mosquito_charm'?1:5}));
}
export function ensureVendingStock(owner){
  if(!owner.vendingStock)owner.vendingStock=vendingStock();
  if(owner.vendingVersion!==2){
    const old=owner.vendingStock;
    if(old.length===12&&old.every((s,i)=>s.type===(i%3===1?'stamina_potion':'potion')&&s.price===(i%3===1?15:10)))owner.vendingStock=vendingStock().map((s,i)=>({...s,qty:Math.min(s.qty,Math.max(0,old[i].qty||0))}));
    owner.vendingVersion=2;
  }
  return owner.vendingStock;
}
export function purchaseVending(p, owner, index) {
  ensureVendingStock(owner);
  p.vendingOrders ||= [];
  const slot = owner.vendingStock[index];
  if (!slot || slot.qty < 1) return "Sold out.";
  if ((p.coins || 0) < slot.price) return "Not enough gold.";
  if (p.vendingOrders.length >= 6)
    return "Collect your purchases before buying more.";
  p.coins -= slot.price;
  slot.qty--;
  p.vendingOrders.push({
    id: (p.nextVendingId = (p.nextVendingId || 0) + 1),
    owner: owner.profileId || owner.id,
    slot: index,
    type: slot.type,
    qty: Math.max(1,Math.floor(slot.bundle||1)),
    elapsed: 0,
    ready: false,
  });
  return "Dispensing… collect your item from the tray.";
}
export function collectVending(p, id) {
  const order = p.vendingOrders?.find((o) => o.id === id);
  if (!order?.ready) return false;
  if (!give(p.inventory, order.type,Math.max(1,Math.floor(order.qty||1)))) return false;
  p.vendingOrders = p.vendingOrders.filter((o) => o !== order);
  return true;
}
export function useStamina(p) {
  if (p.hp <= 0 || !take(p.inventory, "stamina_potion")) return false;
  if (!(p.staminaBoost > 0)) p.dodge = (p.dodge || 0) * 0.5;
  p.staminaBoost = 30;
  return true;
}
