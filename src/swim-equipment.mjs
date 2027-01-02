// Heat/light and visual gear share the same surface/dive boundary.
export const submergedEquipment=actor=>!!(actor?.underWildIce||actor?.swimming&&(actor.diveDepth||0)>.12);
export const swimHeldSlot=(actor,slot)=>{const id=actor?.equipment?.[slot];return id&&id!=='occupied'?id:null;};
export const surfaceArmedSwim=actor=>!!(actor?.swimming&&!submergedEquipment(actor)&&
 (swimHeldSlot(actor,'hand1')||swimHeldSlot(actor,'hand2')));
