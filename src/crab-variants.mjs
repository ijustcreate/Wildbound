/** The hostile shoreline crab's native rig keeps its original motion and
 * outline. Stable home key drives independent shell pigmentation/body scale;
 * the tiny coastal scenery critter is intentionally not affected. */
export const CRAB_FORMS=Object.freeze([
 {key:'purple',palette:null},
 {key:'rust',palette:{body:'#a75345',shade:'#633c37',light:'#d88462',face:'#bc6752',eye:'#e9c686',outline:'#372a2b',claw:'#c76d52',belly:'#d3a48c'}},
 {key:'copper',palette:{body:'#b67e48',shade:'#765137',light:'#e6b17a',face:'#bf8b55',eye:'#45635c',outline:'#403128',claw:'#cc8b49',belly:'#ddc19b'}},
 {key:'sand-brown',palette:{body:'#8b7354',shade:'#564939',light:'#c2a477',face:'#a38861',eye:'#e3bf83',outline:'#383127',claw:'#a78a5f',belly:'#c7b391'}},
 {key:'dusky',palette:{body:'#777969',shade:'#474a43',light:'#acac8b',face:'#96947d',eye:'#d9c483',outline:'#30332d',claw:'#9a937a',belly:'#c3bba0'}},
].map(f=>Object.freeze({...f,palette:f.palette&&Object.freeze(f.palette)})));
const neutral=Object.freeze({key:'purple',palette:null,scale:1}),cache=new Map();
function hash(str){let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^h>>>16)>>>0;}
export function crabForm(actor){
 if(actor?.kind!=='crab'||actor.rigOverride||(!actor.wildSpawnKey&&actor.wildlifePackKind!=='crab'))return neutral;
 const identity=String(actor.wildSpawnKey??actor.id??'default');let form=cache.get(identity);if(form)return form;
 const color=hash(identity+'|shell')/4294967295,index=color<.34?0:color<.54?1:color<.72?2:color<.89?3:4;
 // Mean .85, total +/-7% spread around that mean (14% overall).
 const scale=.85*(.93+.14*(hash(identity+'|size')/4294967295));
 form=Object.freeze({...CRAB_FORMS[index],scale});
 if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(identity,form);return form;
}
export const crabScale=actor=>crabForm(actor).scale;
export const crabPalette=(actor,base)=>{const armor=actor?.kind==='crab'&&!actor.rigOverride?actor.crabArmor:null;const pal=armor==='conch'?CRAB_FORMS[1].palette:armor==='spiral'?CRAB_FORMS[2].palette:crabForm(actor).palette;return pal?{...base,...pal}:base;};
// Scale extension from crab center but not the target's own body allowance.
export function crabPincerRanges(actor){const scale=crabScale(actor);return {approach:12+40*scale,hit:12+42*scale};}
