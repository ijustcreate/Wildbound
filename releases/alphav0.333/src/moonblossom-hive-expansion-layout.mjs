// The old sanctum is retained verbatim to the east-wall opening. Beyond it,
// an irregular brood vault and a deeper chitin chamber share wide passages.
// These are actual floor vertices; not decorative rooms over unwalkable void.
export const HIVE_EXPANDED_BOUNDS=Object.freeze({x:0,y:0,w:1000,h:720,left:0,top:0,right:1000,bottom:720});
export const HIVE_EXPANDED_EAST_EDGE=Object.freeze([
 [518,219],[518,252],[558,238],[590,206],[590,144],[632,94],[710,68],[808,82],[866,116],[891,187],[873,247],[835,287],[783,306],[777,350],[810,384],[868,382],[924,416],[950,478],[943,552],[905,614],[867,644],[794,656],[726,625],[693,574],[686,522],[654,485],[600,430],[554,394],[518,380],[518,401]
].map(Object.freeze));
const vent=(id,x,y,sx,sy,ex,ey,facing)=>Object.freeze({id,x,y,facing,spawn:Object.freeze({x:sx,y:sy}),exit:Object.freeze({x:ex,y:ey}),rx:facing==='left'?10:20,ry:facing==='left'?20:9});
export const HIVE_VENTS=Object.freeze([
 vent('brood-crown',710,88,710,113,710,143,'down'),
 vent('brood-east',873,183,846,183,816,183,'left'),
 vent('chitin-east',930,489,904,489,875,489,'left'),
 vent('chitin-root',794,638,794,610,794,581,'up'),
]);
export const HIVE_EXPANSION_FIXTURES=Object.freeze([
 {kind:'hive-rock',x:632,y:253,rx:17,ry:12,seed:103},
 {kind:'hive-rock',x:741,y:297,rx:23,ry:17,seed:125},
 {kind:'hive-rock',x:677,y:410,rx:20,ry:15,seed:148},
 {kind:'hive-rock',x:830,y:450,rx:18,ry:13,seed:173},
 {kind:'hive-rock',x:853,y:575,rx:18,ry:15,seed:192},
].map(Object.freeze));
// Six new pods, two loose skitterlings and one adult patrol. Old identities
// and seeds are unchanged. Most skitterlings begin in independently hatched eggs.
export const HIVE_EXPANSION_SEEDS=Object.freeze([
 {key:'brood-vault-a',kind:'hive_brood_egg',x:657,y:138},
 {key:'brood-vault-b',kind:'hive_brood_egg',x:759,y:132},
 {key:'brood-vault-c',kind:'hive_brood_egg',x:806,y:218},
 {key:'brood-chitin-a',kind:'hive_brood_egg',x:730,y:489},
 {key:'brood-chitin-b',kind:'hive_brood_egg',x:781,y:548},
 {key:'brood-chitin-c',kind:'hive_brood_egg',x:895,y:543},
 {key:'skitter-vault',kind:'hive_skitterling',x:681,y:205},
 {key:'skitter-chitin',kind:'hive_skitterling',x:827,y:526},
 {key:'hive-expansion-patrol',kind:'xeno_stalker',x:764,y:410},
].map(Object.freeze));
export function hiveVentBlocked(x,y,r=0){
 return HIVE_VENTS.some(v=>Math.hypot((x-v.x)/(v.rx+r),(y-v.y)/(v.ry+r))<1);
}
