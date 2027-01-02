import {hostileEnemy} from './enemy-systems.mjs';
// Commands are intentionally outside actor/save objects. Only a player's
// actual equipped hunter pet can receive this temporary native AI override.
const orders=new WeakMap();
export function assignPointCompanionOrder(g,p,pet,order){
 if(!pet||p.hunterPet!==pet||pet.hp<=0||p.hp<=0||p.room||p.vehicleId||p.trainRide)return false;
 orders.set(pet,{owner:p,game:g,world:g.trainTest?.design,at:g.time||0,...order});return true;
}
export function clearPointCompanionOrder(pet){if(pet)orders.delete(pet);}
export function pointCompanionOrder(g,p,pet){
 const o=orders.get(pet);if(!o)return null;
 if(o.game!==g||o.owner!==p||p.hunterPet!==pet||o.world!==g.trainTest?.design||p.hp<=0||pet.hp<=0||p.room||p.ui||p.vehicleId||p.trainRide||Math.hypot(p.x-pet.x,p.y-pet.y)>205||(g.time||0)-o.at>12||
    o.enemy&&(!g.enemies.includes(o.enemy)||!hostileEnemy(o.enemy)||o.enemy.unattackable)){orders.delete(pet);return null;}
 return o;
}
