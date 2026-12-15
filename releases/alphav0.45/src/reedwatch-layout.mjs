const rect=(x,y,w,h)=>Object.freeze({x,y,w,h});
const point=(x,y)=>Object.freeze({x,y});
const contains=(r,x,y,pad=0)=>x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;

export const REEDWATCH_CAMP=Object.freeze({
 id:'bayou-camp',name:'Reedwatch Camp',x:13200,y:2400,kind:'reedwatch',
 item:'fruit',qty:4,approach:point(13170,2449),
});
export const REEDWATCH_BOUNDS=rect(13100,2260,690,468);
export const REEDWATCH_BANKS=Object.freeze([
 rect(13114,2337,166,155),rect(13380,2325,92,65),rect(13542,2292,211,192),
]);
export const REEDWATCH_LANDING=rect(13542,2372,175,112);
export const REEDWATCH_PLANKS=Object.freeze([
 {...rect(13256,2419,179,48),axis:'x'},
 {...rect(13387,2394,48,223),axis:'y'},
 {...rect(13387,2583,206,48),axis:'x'},
 {...rect(13545,2442,48,189),axis:'y'},
 {...rect(13387,2361,48,52),axis:'y'},
]);
export const REEDWATCH_RETURN=Object.freeze({...rect(13270,2368,280,34),axis:'x'});
export const REEDWATCH_GATE=rect(13318,2367,12,36);
export const REEDWATCH_CAMP_SHELTER=rect(13129,2356,77,42);
export const REEDWATCH_BLIND=rect(13390,2339,62,34);
export const REEDWATCH_MILL=rect(13454,2473,71,69);
export const REEDWATCH_SHRINE=rect(13573,2306,143,43);
export const REEDWATCH_ALTAR=rect(13628,2333,36,18);
export const REEDWATCH_WARDS=Object.freeze([
 point(13312,2430),point(13464,2607),point(13588,2390),
]);
export const REEDWATCH_TREES=Object.freeze([
 {x:13245,y:2602,size:133,kind:'mangrove'},
 {x:13489,y:2327,size:151,kind:'old_cypress'},
 {x:13640,y:2565,size:152,kind:'old_cypress'},
].map(Object.freeze));
export const REEDWATCH_TROOPER=point(13640,2421);
export const REEDWATCH_CAST=Object.freeze([
 {id:'talia',name:'Talia',title:'Reedwatch sentry',x:13226,y:2417},
 {id:'archer',name:'Nightsister Archer',title:'Lookout',x:13405,y:2391},
 {id:'spirit',name:'Nightsister Spirit',title:'The lantern keeper',x:13570,y:2541},
 {id:'ventress',name:'Asajj Ventress',title:'Duelist',x:13599,y:2455},
 {id:'daka',name:'Old Daka',title:'Keeper of the last flame',x:13575,y:2484},
 {id:'talzin',name:'Mother Talzin',title:'Nightsister matriarch',x:13647,y:2365},
 {id:'merrin',name:'Merrin',title:'Spirit guide',x:13538,y:2602},
 {id:'aktropaw',name:'Aktropaw',title:'Great Mother',x:13593,y:2341},
 {id:'klothow',name:'Klothow',title:'Great Mother',x:13616,y:2328},
 {id:'lakesis',name:'Lakesis',title:'Great Mother',x:13692,y:2339},
].map(Object.freeze));

export const inReedwatch=(x,y,pad=0)=>contains(REEDWATCH_BOUNDS,x,y,pad);
export const reedwatchActive=t=>Boolean(t?.design.wildLands&&!t.design.activeRoom&&!t.activeTwilightReality);
export const reedwatchArenaAt=(x,y,pad=0)=>contains(REEDWATCH_LANDING,x,y,pad);
export const reedwatchSafePoint=(x,y)=>inReedwatch(x,y,14)&&
 (REEDWATCH_BANKS.some(r=>contains(r,x,y,12))||REEDWATCH_PLANKS.some(r=>contains(r,x,y,8))||contains(REEDWATCH_RETURN,x,y,8));
export function reedwatchSpawnAlternates(p){
 if(!reedwatchSafePoint(p.x,p.y))return [p];
 const south=REEDWATCH_BOUNDS.y+REEDWATCH_BOUNDS.h;
 return [48,94,132].flatMap(offset=>[
  {x:p.x,y:south+offset},{x:p.x-64,y:south+offset},{x:p.x+64,y:south+offset},
 ]);
}
const footprints=[REEDWATCH_CAMP_SHELTER,REEDWATCH_BLIND,REEDWATCH_MILL,
 rect(13573,2306,143,12),rect(13573,2318,10,31),rect(13706,2318,10,31),
 ...REEDWATCH_TREES.map(p=>rect(p.x-8,p.y-10,16,12))];

export function reedwatchSurface(x,y){
 if(!inReedwatch(x,y))return undefined;
 if(REEDWATCH_PLANKS.some(r=>contains(r,x,y))||contains(REEDWATCH_RETURN,x,y)||REEDWATCH_BANKS.some(r=>contains(r,x,y)))return 'grass';
 for(const p of REEDWATCH_TREES){
  const soil=Math.hypot((x-p.x)/31,(y-p.y)/24);
  if(soil<1)return soil<.8?'grass':'shallow';
 }
 const edge=Math.hypot((x-13504)/297,(y-2489)/217);
 return edge<.92?'water':edge<1?'shallow':undefined;
}

export function reedwatchClearsScenery(prop){
 const y=prop.rootY??prop.y;
 if(reedwatchSurface(prop.x,y))return true;
 return prop.kind==='bayou_shrine'&&inReedwatch(prop.x,y,24);
}

export function reedwatchBlocked(t,x,y,radius,height=0){
 if(!reedwatchActive(t)||!inReedwatch(x,y,35))return false;
 if(height<30&&!t.reedwatch?.complete&&contains(REEDWATCH_GATE,x,y,radius))return true;
 const offset=(t.reedwatch?.parting||0)*36;
 return height<65&&(contains(REEDWATCH_ALTAR,x+offset,y,radius)||footprints.some(r=>contains(r,x,y,radius)));

}
