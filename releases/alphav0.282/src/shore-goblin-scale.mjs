/** Stable per-spawn scale, mean 82%, with a 14.6% total spread. */
export function shoreGoblinScale(actor){
 if(!['shore_goblin','bullywug'].includes(actor?.kind)||actor.rigOverride)return 1;
 const id=String(actor.wildSpawnKey??actor.wildSpawnId??actor.id??'default');
 let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 return .76+.12*((h>>>0)/4294967295);
}