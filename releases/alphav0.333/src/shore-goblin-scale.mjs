/** Stable per-spawn scale, mean 82%, with a 14.6% total spread. */
export function shoreGoblinScale(actor){
 if(!['shore_goblin','bullywug'].includes(actor?.kind)||actor.rigOverride)return 1;
 const id=String(actor.wildSpawnKey??actor.wildSpawnId??actor.id??'default');
 let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 return .76+.12*((h>>>0)/4294967295);
}

// The original continuous scale above remains the navigation and melee
// hit-radius authority. These appearance classes are draw-only.
export function bullywugVariationKey(actor){
 if(actor?.kind!=='bullywug'||actor.rigOverride||actor.boss||actor.elite||actor.alpha||actor.namedBoss||actor.reedwatchFighter)return null;
 const id=actor.wildSpawnKey??actor.wildSpawnId??actor.id;
 return id==null?null:String(id);
}
export function bullywugVariantIndex(actor){
 const id=bullywugVariationKey(actor);
 if(id===null)return -1; // editor/elite/unidentified: authored palette
 let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 return ((h>>>8)>>>0)%5;
}
export function shoreGoblinRenderScale(actor){
 const scale=shoreGoblinScale(actor);
 if(bullywugVariationKey(actor)===null)return scale;
 // Five visibly stable, restrained body sizes; exactly the existing
 // .76-.88 envelope around the original .82 mean.
 return [.76,.79,.82,.85,.88][Math.max(0,Math.min(4,Math.round((scale-.76)/.03)))];
}
