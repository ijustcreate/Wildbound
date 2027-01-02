export function dropTempleLoot(g,p,type,qty=1,metadata={}){
 const item={...structuredClone(metadata),id:g.nextId++,room:p.room,x:p.roomX,y:p.roomY,type,qty,manualPickup:true,playerDropped:true,source:p.name+' dropped',scavengerRealm:p.twilightReality===true?'void':'ordinary'};
 (g.templeLoot??=[]).push(item);g.onSound?.('drop',p);return item;
}
