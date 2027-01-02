const rect=(x,y,w,h)=>Object.freeze({x,y,w,h});
const point=(x,y)=>Object.freeze({x,y});
const contains=(r,x,y,pad=0)=>x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;

export const REEDWATCH_CAMP=Object.freeze({
 id:'bayou-camp',name:'Reedwatch Camp',x:13200,y:2400,kind:'reedwatch',
 item:'fruit',qty:4,reach:42,approach:point(13170,2449),
});
export const REEDWATCH_BOUNDS=rect(13100,2260,690,468);
// The outer marsh is wider than the quest trigger and spawn exclusion area.
export const REEDWATCH_BASIN=rect(12950,2030,1000,864);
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
 point(13298,2425),point(13464,2589),point(13588,2390),
]);
export const REEDWATCH_TREES=Object.freeze([
 {x:13245,y:2602,size:133,kind:'mangrove'},
 {x:13489,y:2327,size:151,kind:'old_cypress'},
 {x:13640,y:2565,size:94,kind:'old_cypress'},
 // Leave both the road into camp and the steps down from the cabin open.
 {x:13038,y:2363,size:164,kind:'old_cypress'},
 {x:13099,y:2313,size:126,kind:'mangrove'},
 {x:13170,y:2278,size:151,kind:'old_cypress'},
 {x:13372,y:2319,size:128,kind:'mangrove'},
 {x:13538,y:2238,size:178,kind:'old_cypress'},
 {x:13604,y:2192,size:131,kind:'mangrove'},
 {x:13737,y:2262,size:161,kind:'mangrove'},
 {x:13802,y:2370,size:136,kind:'old_cypress'},
 {x:13858,y:2464,size:176,kind:'mangrove'},
 {x:13793,y:2561,size:153,kind:'old_cypress'},
 {x:13835,y:2613,size:121,kind:'mangrove'},
 {x:13711,y:2714,size:145,kind:'mangrove'},
 {x:13639,y:2730,size:122,kind:'old_cypress'},
 {x:13212,y:2724,size:156,kind:'old_cypress'},
 {x:13151,y:2602,size:156,kind:'mangrove'},
 {x:13067,y:2566,size:125,kind:'old_cypress'},
].map(Object.freeze));
export const REEDWATCH_STONES=Object.freeze([
 {x:13083,y:2416,h:52},{x:13089,y:2490,h:35},
 {x:13320,y:2320,h:31},{x:13562,y:2271,h:43},{x:13743,y:2308,h:36},
 {x:13749,y:2478,h:56},{x:13749,y:2595,h:27},{x:13306,y:2652,h:50},
 {x:13558,y:2711,h:30},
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
export const inReedwatchBasin=(x,y,pad=0)=>contains(REEDWATCH_BASIN,x,y,pad);
// The settlement has a counterpart in both realities. Only the ordinary
// quest state, duel and temple progression use reedwatchActive.
export const reedwatchSceneActive=t=>Boolean(t?.design?.wildLands&&!t.design.activeRoom);
export const reedwatchActive=t=>reedwatchSceneActive(t)&&!t.activeTwilightReality;
const twilightCampState=Object.freeze({wards:0,parting:0,complete:false});
export const reedwatchSceneQuest=t=>t?.activeTwilightReality?twilightCampState:t?.reedwatch;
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
 ...REEDWATCH_TREES.map(p=>rect(p.x-8,p.y-10,16,12)),
 ...REEDWATCH_STONES.map(p=>rect(p.x-8,p.y-7,16,10))];

// Wading channels. Cross sections are [centre x, centre y, radius].
// Rasterize once on the same two-unit grid used for native shoreline runs.
let basinGrid;
const decks=[...REEDWATCH_PLANKS,REEDWATCH_RETURN,...REEDWATCH_BANKS];
const surfaces=[undefined,'shallow','water','grass'];
function makeShoals(){
 const {x,y,w,h}=REEDWATCH_BASIN,cols=w/2,mask=new Uint8Array(cols*h/2);
 const channels=[
  [[13038,2289,15],[13069,2320,30],[13127,2328,18],[13183,2307,31],[13218,2311,12]],
  [[13068,2324,18],[13046,2375,22],[13015,2397,10]],
  [[13263,2535,38],[13209,2566,34],[13152,2537,39],[13095,2555,32],[13032,2523,20]],
  [[13145,2541,19],[13101,2603,30],[13135,2654,36],[13196,2679,15]],
  [[13236,2604,19],[13287,2693,31],[13357,2687,37],[13415,2731,42],[13480,2727,34],[13522,2680,40]],
  [[13433,2711,35],[13372,2752,20],[13301,2758,12]],
  [[13485,2720,23],[13533,2781,31],[13601,2789,15]],
  [[13596,2662,39],[13604,2700,30],[13669,2696,24],[13742,2663,37],[13792,2675,20]],
  [[13727,2617,23],[13797,2598,31],[13834,2542,25],[13815,2483,25],[13775,2461,29]],
  [[13816,2502,20],[13777,2414,31],[13824,2354,25],[13795,2305,35]],
  [[13303,2358,18],[13345,2331,26],[13402,2289,38],[13478,2292,43],[13552,2266,47]],
 ];
 for(const chain of channels)for(let i=1;i<chain.length;i++){
  const [a,b,r]=chain[i-1],[u,v,s]=chain[i],n=Math.ceil(Math.hypot(u-a,v-b)/3);
  for(let j=0;j<=n;j++){
   const t=j/n,cx=(a+(u-a)*t-x)/2,cy=(b+(v-b)*t-y)/2,rad=(r+(s-r)*t)/2;
   for(let row=Math.ceil(cy-rad);row<=cy+rad;row++){
    const dx=Math.sqrt(rad*rad-(row-cy)**2);
    const offset=row*cols+Math.round(2*Math.sin(row*.28)+1.5*Math.cos(row*.43));
    mask.fill(1,offset+Math.ceil(cx-dx),offset+Math.floor(cx+dx)+1);
   }
  }
 }
 // Natural water and rooted islets share a two-unit grid with the shallows.
 // Exact deck and bank edges stay in world units for feet and collision.
 function ellipse(cx,cy,rx,ry,kind){
  for(let row=Math.ceil((cy-ry-y-1)/2);row<(cy+ry-y-1)/2;row++){
   const v=(y+2*row+1-cy)/ry,span=rx*Math.sqrt(1-v*v);
   mask.fill(kind,row*cols+Math.ceil((cx-span-x-1)/2),row*cols+Math.ceil((cx+span-x-1)/2));
  }
 }
 ellipse(13504,2489,297,217,1);
 ellipse(13504,2489,297*.92,217*.92,2);
 for(const tree of REEDWATCH_TREES){
  ellipse(tree.x,tree.y,31,24,1);
  ellipse(tree.x,tree.y,31*.8,24*.8,3);
 }
 return mask;
}

export function reedwatchSurface(x,y){
 const basin=REEDWATCH_BASIN;
 if(!inReedwatchBasin(x,y)||x>=basin.x+basin.w||y>=basin.y+basin.h)return undefined;
 if(inReedwatch(x,y))for(const deck of decks)if(contains(deck,x,y))return 'grass';
 basinGrid??=makeShoals();
 return surfaces[basinGrid[Math.floor((y-basin.y)/2)*(basin.w/2)+Math.floor((x-basin.x)/2)]];
}

export function reedwatchWaterGrid(){
 const {x,y,w}=REEDWATCH_BASIN,cols=w/2;
 const water=(basinGrid??=makeShoals()).slice();
 for(const r of decks){
  const left=Math.floor((r.x-x)/2),right=Math.ceil((r.x+r.w-x)/2);
  for(let j=Math.floor((r.y-y)/2);j<Math.ceil((r.y+r.h-y)/2);j++)
   water.fill(3,j*cols+left,j*cols+right);
 }
 return water;
}

export function reedwatchClearsScenery(prop){
 const y=prop.rootY??prop.y;
 if(reedwatchSurface(prop.x,y))return true;
 if(inReedwatchBasin(prop.x,y,-55)&&y>2220&&y<2780&&
    ['bayou_landing','old_cypress','mangrove','marsh_fern','marsh_reeds','bayou_lily','cypress_knee','moss_log','peat_boulder'].includes(prop.kind))return true;
 return prop.kind==='bayou_shrine'&&inReedwatch(prop.x,y,24);
}

export function reedwatchBlocked(t,x,y,radius,height=0){
 if(!reedwatchSceneActive(t)||!inReedwatchBasin(x,y,35))return false;
 const q=reedwatchSceneQuest(t);
 if(height<30&&!q?.complete&&contains(REEDWATCH_GATE,x,y,radius))return true;
 const offset=(q?.parting||0)*36;
 return height<65&&(contains(REEDWATCH_ALTAR,x+offset,y,radius)||footprints.some(r=>contains(r,x,y,radius)));

}
