// Shellreef's original continuous underground colony. Coordinates are local
// floor-space; visual, collision, map, entry and AI all use the same geometry.
export const OLTHOI_HIVE_ROOM='shellreef-hive';
export const OLTHOI_HIVE_NAME='Shellreef · Underhive';
export const OLTHOI_HIVE_BOUNDS=Object.freeze({x:0,y:0,w:1280,h:768,left:0,top:0,right:1280,bottom:768});
export const OLTHOI_HIVE_ENTRANCES=Object.freeze([
 {id:'watch',name:'Watch Islet',surface:{x:16450,y:-2344},mouth:{x:16450,y:-2380},inside:{x:100,y:387},landing:{x:132,y:393}},
 {id:'hive',name:'Hive Islet',surface:{x:17675,y:-2338},mouth:{x:17675,y:-2390},inside:{x:1183,y:388},landing:{x:1149,y:395}},
 {id:'scythe',name:'Scythe Reef',surface:{x:18020,y:-1235},mouth:{x:18020,y:-1300},inside:{x:1170,y:635},landing:{x:1137,y:635}},
]);
// The shafts are kept at their old exact coordinates. These irregular
// excavations track the topography of the Shellreef island cluster: dry
// basalt under each island, lower water-worn cuts under the channels.
const chamber=(id,name,tint,x,y,rx,ry,points)=>({id,name,tint,x,y,rx,ry,points});
export const HIVE_CHAMBERS=Object.freeze([
 chamber('watch-entry','Watch shaft','stone',112,391,80,76,[[43,370],[58,348],[82,339],[96,318],[128,321],[148,343],[164,350],[176,379],[163,417],[145,437],[109,444],[74,426],[53,409]]),
 chamber('sentry','Claw-cut junction','shell',302,389,114,102,[[204,363],[211,330],[236,319],[261,300],[286,319],[319,307],[347,324],[365,353],[400,365],[415,399],[389,433],[363,451],[340,448],[306,476],[272,451],[231,450],[205,414]]),
 chamber('scout','Salt Scouts’ Watch','wet',284,159,113,101,[[173,146],[185,112],[216,105],[234,75],[267,62],[289,87],[322,83],[346,100],[364,136],[391,152],[379,187],[353,206],[318,231],[284,245],[249,228],[225,220],[194,193]]),
 chamber('nursery','First brood','egg',325,626,142,108,[[181,612],[199,563],[231,547],[269,523],[302,539],[344,523],[381,546],[403,580],[451,594],[456,635],[426,659],[406,701],[363,731],[343,714],[301,736],[262,722],[228,689],[200,677]]),
 chamber('hub','Tide-cut Galleries','wet',592,393,129,113,[[460,356],[483,318],[526,303],[557,319],[594,296],[631,313],[664,295],[690,323],[715,359],[725,389],[706,417],[688,455],[646,473],[621,491],[586,475],[558,486],[525,461],[491,460],[469,431],[452,407]]),
 chamber('east-guard','Resin Bastion','shell',897,408,109,96,[[789,381],[807,345],[831,330],[853,314],[881,334],[917,313],[949,330],[975,362],[1033,391],[1030,424],[1008,449],[968,450],[948,468],[918,487],[880,481],[854,464],[818,462],[790,428]]),
 chamber('east-entry','Hive shaft','stone',1167,391,82,78,[[1087,352],[1111,325],[1142,321],[1157,307],[1186,321],[1203,346],[1230,354],[1243,381],[1231,414],[1211,438],[1183,449],[1147,439],[1118,423],[1091,407]]),
 chamber('royal','The Old Matron’s Vault','royal',939,169,208,120,[[729,153],[755,119],[789,101],[808,71],[849,54],[879,65],[906,44],[934,48],[953,36],[980,52],[1004,45],[1034,71],[1073,83],[1099,120],[1129,142],[1138,181],[1110,207],[1081,239],[1056,253],[1025,274],[992,259],[961,287],[931,270],[899,281],[862,255],[829,255],[798,220],[766,218],[742,191]]),
 chamber('brood','Lower egg vault','egg',889,631,152,104,[[753,599],[782,559],[808,553],[828,529],[861,535],[896,515],[924,539],[960,552],[984,583],[1015,594],[1039,623],[1012,654],[982,676],[969,706],[927,730],[894,717],[862,735],[829,714],[799,702],[774,670],[748,639]]),
 chamber('vent','Sea-breath fissure','wet',589,151,93,81,[[489,151],[507,121],[528,104],[548,80],[577,74],[604,82],[623,63],[645,85],[680,107],[688,138],[670,167],[641,177],[628,207],[596,227],[565,205],[544,216],[515,192]]),
 chamber('scythe-entry','Scythe shaft','stone',1163,637,81,76,[[1081,611],[1100,579],[1131,564],[1154,567],[1174,556],[1204,577],[1227,602],[1240,632],[1223,658],[1198,681],[1169,698],[1140,681],[1115,680],[1090,653]]),
 chamber('drowned-cut','Drowned excavation','wet',616,275,88,72,[[510,267],[536,232],[569,224],[591,209],[615,235],[638,225],[677,243],[698,274],[682,315],[653,332],[624,323],[597,342],[563,326],[538,311]]),
 chamber('blind-pocket','Collapsed claw pocket','stone',434,230,40,34,[[397,221],[410,204],[434,199],[455,210],[471,233],[454,252],[431,263],[408,251]]),
 chamber('miner-pocket','Abandoned prospect','wet',443,495,39,43,[[412,487],[420,466],[444,459],[463,471],[480,492],[470,520],[444,532],[418,517]]),
 chamber('old-gallery','Flooded haulway','wet',696,568,92,67,[[610,547],[628,513],[656,501],[681,513],[711,495],[744,517],[765,535],[798,560],[801,595],[770,617],[745,645],[707,641],[684,624],[658,622],[624,594]]),
]);
const tunnel=(id,points)=>({id,points});
export const HIVE_TUNNELS=Object.freeze([
 tunnel('watch-cut',[[112,391,39],[168,408,37],[214,399,30],[254,375,36],[302,389,39]]),
 tunnel('west-haul',[[302,389,42],[395,402,31],[436,389,25],[471,379,35],[538,391,39],[592,393,37]]),
 tunnel('dry-bypass',[[592,393,43],[653,418,35],[701,430,30],[752,409,26],[787,390,34],[850,394,42],[897,408,44]]),
 tunnel('east-shaft-cut',[[897,408,42],[977,392,34],[1026,382,28],[1074,403,38],[1117,396,32],[1167,391,38]]),
 tunnel('scout-claw-cut',[[302,389,40],[283,340,31],[292,292,31],[265,253,27],[278,202,37],[284,159,43]]),
 tunnel('blind-pocket-cut',[[378,170,28],[397,192,24],[413,210,23],[434,230,23]]),
 tunnel('prospect-crawl',[[474,586,30],[461,553,22],[446,532,20],[443,495,24]]),
 tunnel('scout-vent-cut',[[284,159,39],[372,151,25],[420,125,19],[470,128,23],[514,145,36],[589,151,38]]),
 tunnel('north-vent',[[589,151,38],[662,167,29],[700,190,22],[752,171,30],[807,168,39],[939,169,44]]),
 tunnel('drowned-spine',[[589,151,32],[605,219,39],[616,275,49],[598,332,34],[592,393,42]]),
 tunnel('royal-neck',[[897,408,41],[876,365,27],[897,320,28],[885,285,30],[874,241,38],[939,169,50]]),
 tunnel('nursery-cut',[[302,389,42],[309,467,28],[288,514,31],[307,565,40],[325,626,44]]),
 tunnel('nursery-haul',[[325,626,42],[398,594,36],[474,586,32],[523,569,23],[560,543,32],[590,556,40]]),
 tunnel('lower-dry-notch',[[590,556,36],[561,524,24],[566,487,30],[592,441,36],[592,393,40]]),
 tunnel('flooded-old-haul',[[590,556,39],[648,562,34],[696,568,45],[749,598,36],[817,621,40],[889,631,45]]),
 tunnel('brood-neck',[[897,408,39],[872,466,28],[884,513,32],[887,537,41],[889,631,45]]),
 tunnel('scythe-haul',[[889,631,43],[986,640,36],[1034,615,27],[1080,633,31],[1163,637,41]]),
]);
// Water levels are geological (not walls) and share exact geometry with
// render/map/physics. The old undersea routes remain optional swim paths.
// Outer 12–26 units are shallow; interiors are genuinely deep.
export const HIVE_POOLS=Object.freeze([
 {id:'scout-sump',name:'Salt seep',edge:11,points:[[189,133],[211,110],[242,114],[250,146],[236,176],[210,183],[194,160]]},
 {id:'sea-breath',name:'Sea-breath fissure',edge:18,points:[[537,97],[561,90],[582,99],[609,87],[638,105],[655,126],[642,148],[614,161],[588,152],[560,162],[538,142]]},
 {id:'drowned-cut',name:'Drowned excavation',edge:15,points:[[542,265],[565,240],[596,236],[620,243],[650,241],[677,266],[661,294],[641,318],[615,309],[589,324],[562,308],[544,289]]},
 {id:'old-haul',name:'Flooded haulway',edge:17,points:[[620,550],[648,528],[678,530],[703,514],[733,534],[760,551],[775,579],[751,611],[721,624],[692,613],[666,608],[641,587]]},
 {id:'miner-seep',name:'Prospect seep',edge:9,points:[[421,480],[436,470],[451,477],[455,491],[441,501],[426,497]]},
 {id:'brood-sump',name:'Brood sump',edge:9,points:[[956,685],[979,671],[998,653],[1006,675],[992,700],[970,713]]},
]);
export const HIVE_LORE=Object.freeze([
 {id:'wreck-iron',name:'Salt-crusted anchor',kind:'anchor',x:158,y:425,rx:12,ry:8,text:'The anchor is older than the Watch Islet lighthouse. Its shank is sealed in resin: a wreck trapped here before the reef rose above the sea.'},
 {id:'scout-score',name:'Claw-marked stone',kind:'claw',x:320,y:112,rx:13,ry:8,text:'Three long scores mark the dry routes. The smallest strokes bend toward the shafts. Scouts have used this stone to guide the colony through rising tides for generations.'},
 {id:'drowned-haul',name:'Lost haulway',kind:'ruin',x:670,y:326,rx:15,ry:9,text:'An abandoned winch and a broken cart lie beneath the salt. Islanders once mined here; when the sea broke through, the Olthoi sealed the upper galleries with resin.'},
 {id:'first-brood',name:'Old nursery shell',kind:'exuvia',x:230,y:657,rx:17,ry:10,text:'Empty husks of tiny workers lie beside warm eggs. The colony dug around these chambers rather than through them. The thick resin keeps the nursery above the tide.'},
 {id:'matron',name:'Matron’s ancient moult',kind:'carapace',x:860,y:97,rx:31,ry:14,text:'A colossal shell lies in the amber cradle. The old Matron is gone; the reigning Queen guards her brood and the three island shafts. The colony is defending its home, not hunting beyond it.'},
 {id:'collapsed-pocket',name:'Fresh excavation',kind:'claw',x:449,y:232,rx:10,ry:6,text:'Fresh chips are bright against the old basalt. The worker’s cut ends here: the next chamber will be carved into the dry rock, not toward the sea.'},
 {id:'prospect',name:'Broken survey stake',kind:'cache',x:458,y:508,rx:10,ry:7,text:'A rusted human survey marker stands in an abandoned prospect. The old miners followed the ore seam; the colony now excavates around the water instead.'},
 {id:'lower-gallery',name:'Tide-locked cache',kind:'cache',x:766,y:626,rx:14,ry:9,text:'Salt has closed the lowest cut. A shallow shelf leads back to the dry brood stair, while scouts take the higher passage to the royal gate. The reef is still being excavated.'},
]);
export const HIVE_DRIPS=Object.freeze([
 [205,129],[239,163],[559,112],[627,121],[638,145],[559,260],[594,287],[651,277],[648,294],[641,552],[685,570],[732,552],[747,598],[972,689],[437,483],
].map(([x,y],i)=>({x,y,phase:(i*.618)%1})));
export const HIVE_FIXTURES=Object.freeze([
 {id:'scout-root',kind:'pillar',x:238,y:119,rx:13,ry:10},
 {id:'scout-shell',kind:'shell',x:345,y:178,rx:17,ry:11},
 {id:'sentry-spire',kind:'pillar',x:303,y:322,rx:12,ry:11},
 {id:'sentry-cache',kind:'shell',x:260,y:441,rx:16,ry:10},
 {id:'nursery-eggs-a',kind:'eggs',x:251,y:591,rx:29,ry:16},
 {id:'nursery-eggs-b',kind:'eggs',x:390,y:653,rx:31,ry:18},
 {id:'nursery-eggs-c',kind:'eggs',x:319,y:689,rx:25,ry:14},
 {id:'hub-pillar',kind:'pillar',x:590,y:333,rx:14,ry:10},
 {id:'hub-shell',kind:'shell',x:630,y:447,rx:17,ry:12},
 {id:'vent-spire',kind:'pillar',x:587,y:98,rx:15,ry:9},
 {id:'east-shell',kind:'shell',x:942,y:451,rx:18,ry:13},
 {id:'royal-spire-left',kind:'royal',x:805,y:117,rx:19,ry:15},
 {id:'royal-spire-right',kind:'royal',x:1064,y:119,rx:19,ry:15},
 {id:'royal-eggs-l',kind:'eggs',x:803,y:212,rx:31,ry:17},
 {id:'royal-eggs-r',kind:'eggs',x:1074,y:218,rx:31,ry:17},
 {id:'brood-eggs-a',kind:'eggs',x:798,y:620,rx:30,ry:16},
 {id:'brood-eggs-b',kind:'eggs',x:968,y:647,rx:29,ry:16},
 {id:'brood-eggs-c',kind:'eggs',x:885,y:693,rx:27,ry:16},
]);
const spawn=(key,role,x,y,group)=>({key,kind:'olthoi_classic_'+role,role,x,y,group});
export const HIVE_SPAWNS=Object.freeze([
 spawn('scout-west','scout',278,202,'west'),spawn('worker-west','worker',348,405,'west'),
 spawn('soldier-west','soldier',328,365,'west'),spawn('guard-west','guard',395,393,'west'),
 spawn('nursery-a','worker',289,629,'nursery'),spawn('nursery-b','worker',361,602,'nursery'),
 spawn('nursery-soldier','soldier',474,586,'nursery'),
 spawn('scout-vent','scout',584,186,'vent'),spawn('hub-worker','worker',551,410,'hub'),
 spawn('hub-soldier','soldier',661,385,'hub'),spawn('guard-east','guard',852,383,'royal'),
 spawn('east-soldier','soldier',971,394,'east'),spawn('east-scout','scout',1005,420,'east'),
 spawn('brood-worker-a','worker',852,602,'brood'),spawn('brood-worker-b','worker',933,586,'brood'),
 spawn('brood-guard','guard',887,537,'brood'),
 spawn('royal-guard-a','guard',874,241,'royal'),spawn('royal-guard-b','guard',1009,244,'royal'),
 spawn('royal-soldier','soldier',752,171,'royal'),spawn('queen','queen',944,146,'royal')
]);
function outline(points){
 const edges=points.map(([x,y],i)=>{const [nx,ny]=points[(i+1)%points.length],dx=nx-x,dy=ny-y;return {x,y,dx,dy,ny,inv:1/(dx*dx+dy*dy||1)};});
 return {points,edges,left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1]))};
}
const chamberShapes=HIVE_CHAMBERS.map(q=>({...q,...outline(q.points)}));
const poolShapes=HIVE_POOLS.map(q=>({...q,...outline(q.points)}));
const segments=HIVE_TUNNELS.flatMap(q=>q.points.slice(1).map(([bx,by,br],i)=>{
 const [ax,ay,ar]=q.points[i],dx=bx-ax,dy=by-ay,r=Math.max(ar,br);
 return {ax,ay,ar,bx,by,br,dx,dy,inv:1/(dx*dx+dy*dy||1),left:Math.min(ax,bx)-r-45,right:Math.max(ax,bx)+r+45,top:Math.min(ay,by)-r-45,bottom:Math.max(ay,by)+r+45};
}));
// Geometry is static. Coarse spatial buckets keep both the native first
// raster and repeated movement/projectile clearance queries local.
const CELL=64,COLS=Math.floor(OLTHOI_HIVE_BOUNDS.w/CELL)+1,ROWS=Math.floor(OLTHOI_HIVE_BOUNDS.h/CELL)+1;
function bucket(items,pad){
 const cells=Array.from({length:COLS*ROWS},()=>[]);
 for(const item of items){
  const l=Math.max(0,Math.floor((item.left-pad)/CELL)),r=Math.min(COLS-1,Math.floor((item.right+pad)/CELL)),t=Math.max(0,Math.floor((item.top-pad)/CELL)),b=Math.min(ROWS-1,Math.floor((item.bottom+pad)/CELL));
  for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)cells[j*COLS+i].push(item);
 }
 return cells;
}
const chamberBuckets=bucket(chamberShapes,45),segmentBuckets=bucket(segments,0),poolBuckets=bucket(poolShapes,12);
const local=(grid,x,y)=>grid[Math.floor(y/CELL)*COLS+Math.floor(x/CELL)]||[];
function margin(q,x,y,pad=45){
 if(x<q.left-pad||x>q.right+pad||y<q.top-pad||y>q.bottom+pad)return -Infinity;
 let inside=false,near=Infinity;
 for(const e of q.edges){const dx=x-e.x,dy=y-e.y;if((e.y>y)!==(e.ny>y)&&dx<dy*e.dx/e.dy)inside=!inside;
  const u=Math.max(0,Math.min(1,(dx*e.dx+dy*e.dy)*e.inv));near=Math.min(near,(dx-e.dx*u)**2+(dy-e.dy*u)**2);}
 return (inside?1:-1)*Math.sqrt(near);
}
export function hiveFloorMargin(x,y){
 if(!Number.isFinite(x+y)||x<0||x>1280||y<0||y>768)return -Infinity;
 let m=-Infinity;
 for(const q of local(chamberBuckets,x,y))m=Math.max(m,margin(q,x,y));
 for(const q of local(segmentBuckets,x,y)){if(x<q.left||x>q.right||y<q.top||y>q.bottom)continue;
  const u=Math.max(0,Math.min(1,((x-q.ax)*q.dx+(y-q.ay)*q.dy)*q.inv));
  m=Math.max(m,q.ar+(q.br-q.ar)*u-Math.hypot(x-q.ax-q.dx*u,y-q.ay-q.dy*u));
 }
 // Chipped organic contours. Broad uneven bites mix with small claw scallops.
 return m+4.8*Math.sin(x*.073+y*.036)+2.9*Math.sin(x*.163-y*.095)+1.3*Math.sin(x*.38+y*.24);
}
export function hiveWaterMargin(x,y,m=hiveFloorMargin(x,y)){
 if(m<2)return {margin:-Infinity,edge:0};
 let best=-Infinity,edge=0,id=null;
 for(const q of local(poolBuckets,x,y)){const m=margin(q,x,y,12);if(m>best){best=m;edge=q.edge;id=q.id;}}
 return {margin:best+2.8*Math.sin(x*.098+y*.051)+1.7*Math.sin(x*.170-y*.13),edge,id};
}
export function hiveSurface(x,y){const q=hiveWaterMargin(x,y);return q.margin<0?'grass':q.margin<q.edge?'shallow':'water';}
const solidFixtures=[...HIVE_FIXTURES,...HIVE_LORE];
export function olthoiHiveBlocked(x,y,r=0){
 if(hiveFloorMargin(x,y)<r)return true;
 return solidFixtures.some(q=>Math.hypot((x-q.x)/(q.rx+r),(y-q.y)/(q.ry+r))<1);
}
export function hiveChamberAt(x,y){return local(chamberBuckets,x,y).find(q=>margin(q,x,y,0)>=0)?.id||'tunnel';}
export function hiveSafePoint(x,y,r=10,dry=false){
 const valid=(x,y)=>!olthoiHiveBlocked(x,y,r)&&(!dry||hiveSurface(x,y)==='grass');
 if(valid(x,y))return {x,y};
 for(let radius=8;radius<=160;radius+=8)for(let i=0;i<Math.max(8,radius/2);i++){
  const a=i*Math.PI*2/Math.max(8,radius/2),xx=x+Math.cos(a)*radius,yy=y+Math.sin(a)*radius;
  if(valid(xx,yy))return {x:xx,y:yy};
 }
 return null;
}
export const hiveRoom=room=>room===OLTHOI_HIVE_ROOM;
