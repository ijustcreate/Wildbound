// Shellreef Archipelago: original Wildbound coastal insect habitat.
// Position matches the marked northeast channel, without modifying rail/ship routes.
export const OLTHOI_ISLANDS=Object.freeze([
 {id:'watch-islet',x:16480,y:-2140,points:[[16030,-2130],[16092,-2340],[16275,-2440],[16490,-2475],[16700,-2412],[16850,-2240],[16900,-2040],[16730,-1850],[16490,-1800],[16200,-1870],[16040,-2000]]},
 {id:'hive-islet',x:17675,y:-2080,points:[[17205,-2200],[17340,-2430],[17580,-2510],[17820,-2460],[18060,-2330],[18115,-2140],[18040,-1900],[17810,-1780],[17580,-1755],[17370,-1845],[17210,-2010]]},
 {id:'brood-rock',x:17270,y:-1510,points:[[17080,-1495],[17130,-1640],[17320,-1675],[17480,-1560],[17445,-1420],[17275,-1358],[17130,-1406]]},
 {id:'shelf-rock',x:18004,y:-1080,points:[[17580,-1120],[17678,-1300],[17888,-1430],[17935,-1514],[18039,-1500],[18168,-1375],[18233,-1210],[18300,-1040],[18260,-870],[18098,-735],[17905,-695],[17692,-795],[17585,-950]]},
 {id:'tidal-rock',x:18315,y:-1300,points:[[18250,-1310],[18277,-1368],[18354,-1365],[18386,-1290],[18338,-1240],[18266,-1260]]},
]);
export const OLTHOI_ISLAND_BOUNDS=Object.freeze({left:15770,top:-2770,right:18645,bottom:-430});
export const OLTHOI_SITE=Object.freeze({id:'shellreef-archipelago',name:'Shellreef Archipelago',x:17675,y:-2080,kind:'landmark',approach:{x:17720,y:-1848}});
export const CLASSIC_OLTHOI_SITE=Object.freeze({id:'scythe-reef',name:'Scythe Reef',x:18020,y:-1080,kind:'landmark',approach:{x:18020,y:-795}});
const coasts=OLTHOI_ISLANDS.map(({points,...isle})=>{
 const p=points.flatMap(([x,y],i)=>{const [nx,ny]=points[(i+1)%points.length];return [[.8*x+.2*nx,.8*y+.2*ny],[.2*x+.8*nx,.2*y+.8*ny]];});
 return {...isle,left:Math.min(...p.map(v=>v[0])),right:Math.max(...p.map(v=>v[0])),top:Math.min(...p.map(v=>v[1])),bottom:Math.max(...p.map(v=>v[1])),edges:p.map(([x,y],i)=>{const [nx,ny]=p[(i+1)%p.length],dx=nx-x,dy=ny-y;return {x,y,dx,dy,ny,inv:1/(dx*dx+dy*dy||1)};})};
});
export const olthoiIslandIntersects=(l,t,r,b)=>l<OLTHOI_ISLAND_BOUNDS.right&&r>OLTHOI_ISLAND_BOUNDS.left&&t<OLTHOI_ISLAND_BOUNDS.bottom&&b>OLTHOI_ISLAND_BOUNDS.top;
function margin(c,x,y){if(x<c.left-210||x>c.right+210||y<c.top-210||y>c.bottom+210)return -Infinity;let inside=false,near=Infinity;for(const e of c.edges){const dx=x-e.x,dy=y-e.y;if((e.y>y)!==(e.ny>y)&&dx<dy*e.dx/e.dy)inside=!inside;const u=Math.max(0,Math.min(1,(dx*e.dx+dy*e.dy)*e.inv));near=Math.min(near,(dx-u*e.dx)**2+(dy-u*e.dy)**2);}return (inside?1:-1)*Math.sqrt(near);}
export function olthoiIslandUnjitteredMargin(x,y){if(!olthoiIslandIntersects(x,y,x+1,y+1))return -Infinity;let best=-Infinity;for(const c of coasts)best=Math.max(best,margin(c,x,y));return best;}
export function olthoiIslandMargin(x,y){return olthoiIslandUnjitteredMargin(x,y)+18*Math.sin(x*.012+y*.01)+11*Math.sin(x*.047-y*.03)+4*Math.sin(x*.093+y*.073);}
export function olthoiIslandAt(x,y,pad=0){if(!olthoiIslandIntersects(x-pad,y-pad,x+pad+1,y+pad+1))return null;for(const c of coasts)if(margin(c,x,y)+18*Math.sin(x*.012+y*.01)+11*Math.sin(x*.047-y*.03)+4*Math.sin(x*.093+y*.073)>=-pad)return c.id;return null;}
export const OLTHOI_BEACH_WIDTH=95;
export const olthoiIslandSurface=(x,y)=>{const m=olthoiIslandMargin(x,y);return m>=0?'grass':m>-112?'shallow':undefined;};
export const OLTHOI_RETIRED_CASTES=Object.freeze({"olthoi_worker":{"replacement":"olthoi_classic_worker","hp":72},"olthoi_soldier":{"replacement":"olthoi_classic_soldier","hp":125},"olthoi_acid":{"replacement":"olthoi_classic_soldier","hp":92},"olthoi_queen":{"replacement":null,"hp":340}});
export const OLTHOI_RETIRED_HOME_KEYS=Object.freeze({"olthoi:watch-worker-1":{"replacement":"olthoi_classic_worker","hp":72},"olthoi:watch-worker-2":{"replacement":"olthoi_classic_worker","hp":72},"olthoi:watch-soldier":{"replacement":"olthoi_classic_soldier","hp":125},"olthoi:watch-acid":{"replacement":"olthoi_classic_soldier","hp":92},"olthoi:watch-soldier-2":{"replacement":"olthoi_classic_soldier","hp":125},"olthoi:hive-worker-1":{"replacement":"olthoi_classic_worker","hp":72},"olthoi:hive-worker-2":{"replacement":"olthoi_classic_worker","hp":72},"olthoi:hive-soldier-1":{"replacement":"olthoi_classic_soldier","hp":125},"olthoi:hive-soldier-2":{"replacement":"olthoi_classic_soldier","hp":125},"olthoi:hive-acid-1":{"replacement":"olthoi_classic_soldier","hp":92},"olthoi:hive-acid-2":{"replacement":"olthoi_classic_soldier","hp":92},"olthoi:hive-queen":{"replacement":null,"hp":340},"olthoi:brood-worker":{"replacement":"olthoi_classic_worker","hp":72}});
export const isRetiredOlthoiKind=kind=>Object.hasOwn(OLTHOI_RETIRED_CASTES,kind);
export const isOlthoiKind=kind=>Object.hasOwn(OLTHOI_FIELDS,kind);
export const OLTHOI_FIELDS=Object.freeze({
 olthoi_classic_worker:{name:'Olthoi Worker · Classic',hp:85,speed:97.5,damage:9,range:38,detection:152,radius:9,scale:1,wcid:3,gold:3},
 olthoi_classic_soldier:{name:'Olthoi Soldier · Classic',hp:142,speed:102.5,damage:15,range:47,detection:182,radius:11,scale:1.08,wcid:214,gold:5},
 olthoi_classic_guard:{name:'Olthoi Eviscerator',hp:215,speed:90,damage:19,range:60,detection:175,radius:14,scale:1.18,wcid:11478,gold:6},
 olthoi_classic_scout:{name:'Olthoi Winged Scout',hp:76,speed:127.5,damage:8,range:120,detection:218,radius:8,scale:.9,wcid:35734,gold:3},
 olthoi_classic_queen:{name:'Olthoi Royal Queen',hp:460,speed:68.75,damage:25,range:76,detection:216,radius:19,scale:1.28,wcid:72427,gold:12},
});
const member=(key,kind,x,y)=>({key:'olthoi:'+key,kind,positions:[{x,y},{x:x+20,y:y-18},{x:x-20,y:y+18}]});
export const OLTHOI_COLONIES=Object.freeze([
 {key:'olthoi:watch-1',members:[member('watch-worker-1','olthoi_classic_worker',16350,-2220),member('watch-worker-2','olthoi_classic_worker',16500,-2305),member('watch-soldier','olthoi_classic_soldier',16650,-2120)]},
 {key:'olthoi:watch-2',members:[member('watch-acid','olthoi_classic_soldier',16480,-1980),member('watch-soldier-2','olthoi_classic_soldier',16600,-1990)]},
 {key:'olthoi:hive-entrance',members:[member('hive-worker-1','olthoi_classic_worker',17435,-1945),member('hive-worker-2','olthoi_classic_worker',17515,-2120),member('hive-soldier-1','olthoi_classic_soldier',17730,-1900)]},
 {key:'olthoi:hive-guard',members:[member('hive-soldier-2','olthoi_classic_soldier',17900,-2110),member('hive-acid-1','olthoi_classic_soldier',17865,-2230),member('hive-acid-2','olthoi_classic_soldier',17650,-2295)]},
 {key:'olthoi:brood-ledge',members:[member('brood-worker','olthoi_classic_worker',17272,-1505)]},
 {key:'olthoi:classic-shelf-patrol',members:[member('classic-shelf-worker-a','olthoi_classic_worker',17745,-1080),member('classic-shelf-worker-b','olthoi_classic_worker',17810,-930),member('classic-shelf-soldier','olthoi_classic_soldier',17910,-1005)]},
 {key:'olthoi:classic-shelf-defenders',members:[member('classic-shelf-guard','olthoi_classic_guard',18020,-1205),member('classic-shelf-scout','olthoi_classic_scout',18175,-1080),member('classic-shelf-soldier-b','olthoi_classic_soldier',18160,-905)]},
]);
// Explicit burrow mouths, rock clefts and egg clusters, with small ground contact.
// All walkable seaward approaches remain intentionally clear.
const prop=(id,kind,x,rootY,size,variant=0)=>({id:'shellreef:'+id,kind,x,y:kind==='palm'?rootY-size*.35:rootY,rootY,size,variant,procedural:true,nativeSource:'forest',_biome:'forest',coastal:true,beachFootprint:kind==='olthoi_burrow'?[size*.38,size*.22]:kind==='rock'?[size*.25,size*.12]:kind==='palm'?[size*.075,10]:undefined});
export const OLTHOI_PROPS=Object.freeze([
 prop('watch-burrow','olthoi_burrow',16450,-2380,96,1),
 prop('watch-nest','olthoi_egg_clutch',16285,-2160,42,1),
 prop('watch-ledge','rock',16780,-2270,58),
 prop('watch-stone','rock',16220,-1940,47),
 prop('queen-burrow','olthoi_burrow',17675,-2390,138,2),
 prop('hive-west-burrow','olthoi_burrow',17355,-2240,78,0),
 prop('hive-east-burrow','olthoi_burrow',17972,-2310,82,1),
 prop('egg-west','olthoi_egg_clutch',17445,-2310,54,0),
 prop('egg-east','olthoi_egg_clutch',17970,-1985,48,2),
 prop('hive-stone','rock',17890,-1840,57),
 prop('brood-shelf','olthoi_egg_clutch',17194,-1540,40,1),
 prop('classic-shelf-burrow','olthoi_burrow',18020,-1300,108,2),
 prop('classic-shelf-nest-west','olthoi_egg_clutch',17720,-1178,56,1),
 prop('classic-shelf-nest-east','olthoi_egg_clutch',18182,-1160,48,0),
 prop('classic-shelf-palm-west','palm',17680,-1020,116,1),
 prop('classic-shelf-palm-east','palm',18220,-960,110,0),
 prop('classic-shelf-rock-west','rock',17740,-865,52,0),
 prop('classic-shelf-rock-east','rock',18223,-1040,58,1),
 prop('classic-shelf-shells','olthoi_shell_scatter',17990,-1155,36,1),
 prop('watch-palm-nw','palm',16255,-2320,112),prop('watch-palm-ne','palm',16738,-2308,104),
 prop('watch-palm-sw','palm',16250,-2010,102),prop('watch-palm-se','palm',16748,-1945,94),
 prop('hive-palm-nw','palm',17400,-2370,117),prop('hive-palm-ne','palm',17910,-2356,92),
 prop('hive-palm-sw','palm',17380,-1910,110),prop('hive-palm-se','palm',18002,-2040,96),
 prop('watch-boulders-west','rock',16170,-2240,45),prop('watch-boulders-east','rock',16800,-2060,54),
 prop('hive-boulders-west','rock',17310,-2160,48),prop('hive-boulders-east','rock',18020,-2170,51),
 prop('hive-boulders-north','rock',17845,-2415,56),prop('brood-stone','rock',17370,-1510,42),
 ...[[16220,-2310],[16305,-2350],[16570,-2340],[16720,-2210],[16180,-2050],[16408,-1898],[16605,-1868],
 [17470,-2410],[17555,-2425],[17790,-2380],[17990,-2260],[17425,-2025],[17565,-1850],[17870,-1890],
 [17090,-1502],[17370,-1450],[18020,-1385]].map(([x,y],i)=>prop('shore-tuft-'+i,'beach_grass',x,y,32+(i%3)*7,i)),
 ...[[16460,-2330],[16315,-2190],[16582,-2180],[16435,-1895],[17630,-2302],[17735,-2350],[17422,-2190],[17890,-2160],
 [17645,-2011],[17540,-1940],[17792,-1920],[17218,-1508]].map(([x,y],i)=>prop('shell-bed-'+i,'olthoi_shell_scatter',x,y,24+(i%3)*7,i)),

]);
