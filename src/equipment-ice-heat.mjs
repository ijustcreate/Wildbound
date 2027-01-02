import {ITEMS} from './items.mjs';

// Keep heat eligibility tied to the same extended-blade state as the
// actual sword renderer. Absent state is the existing "extended" default
// (NPCs and newly equipped blades); explicit false means a bare hilt.
// The caller enforces the existing surface/dive and actor eligibility gates.
export const ENERGY_BLADE_ICE_HEAT_RADIUS=48;
function itemIceHeat(actor,id){
 const item=ITEMS[id];
 if(item?.energyBlade)return actor.energyBladeActive!==false?ENERGY_BLADE_ICE_HEAT_RADIUS:0;
 return item?.fire?.meltRadius||0;
}
export function equipmentIceHeatRadius(actor){
 return Math.max(itemIceHeat(actor,actor.equipment?.hand1),itemIceHeat(actor,actor.equipment?.hand2));
}
