import {BRINEBELL_REFERENCE as frame,BRINEBELL_DETAILS} from './brinebell-reference-plan.mjs';
import {roomSurvey,lanes,shore,brook,orchardRoots,polygon,props} from './brinebell-survey.mjs';


export const townScale=frame.w/960;
export const surveyPoint=(u,v)=>({x:frame.x+u*townScale,y:frame.y+v*townScale});
const rect=([u,v,w,h])=>({...surveyPoint(u,v),w:w*townScale,h:h*townScale});
const inRect=(r,x,y,pad=0)=>x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;
export const BRINEBELL={id:'brinebell',name:'Brinebell',...surveyPoint(486,268),kind:'landmark',approach:surveyPoint(485,294)};
export const BRINEBELL_FIELD=rect([-74,-60,144,79]);
export const BRINEBELL_GATE=surveyPoint(-2,20);
export const BRINEBELL_APPLES=surveyPoint(142,82);
export const BRINEBELL_LOST=surveyPoint(-137,-71);
const berth=(id,name,u,v,uu,vv)=>{const sea=surveyPoint(uu,vv);return {id,name,...surveyPoint(u,v),seaX:sea.x,seaY:sea.y};};
export const OWNED_PIER=berth('skell','Skell Boatworks',210,539,260,554);
export const BRINEBELL_DOCKS=[berth('brinebell','Brinebell Harbor',440,545,496,557),
 {id:'westhaven',name:'Westhaven Landing',x:6450,y:-3730,pierX:6800,pierY:-3730,seaX:6820,seaY:-3660},
 {id:'islebell',name:'Islebell Jetty',x:9080,y:-3910,pierX:9520,pierY:-3910,seaX:9575,seaY:-3815},
 {id:'southbank',name:'Southbank Quay',x:13550,y:880,pierX:13550,pierY:230,seaX:13625,seaY:230}];
const names={orchard:'Orchard Farmhouse',bakery:'Emberloaf Bakery',herbs:'Sedge & Salve',hall:'Town Hall',inn:'The Copper Gull',cooper:'Cooperage',nets:'Net Loft',forge:'Harbor Forge',boats:'Skell Boatworks',fish:'Fish Smokehouse',chapel:'Tide Chapel',beacon:'Beacon Tower',croft:'Upland Croft',marsh:'Marsh Hut',ferry:'Arlo Cottage'};
const outskirts={croft:{floor:[-65,-106,71,44],door:-29},marsh:{floor:[1001,119,62,41],door:1031},ferry:{floor:[-80,555,62,45],door:-49}};
const roofs={croft:'orchard',marsh:'herbs',ferry:'fish'};
export const BRINEBELL_SITES=Object.entries(names).map(([key,name])=>{
 const survey=roomSurvey[key]||outskirts[key],f=rect(survey.floor),door=surveyPoint(survey.door,survey.floor[1]+survey.floor[3]);
 const detail=BRINEBELL_DETAILS.find(d=>d.owner===key&&['building','crofthome','marshhome','ferryhome'].includes(d.kind));
 return {id:'brinebell-'+key,key,name,...door,w:f.w,h:f.h,base:f,roof:'roof-'+(roofs[key]||key),referenceId:detail.id};
});
export const brinebellSite=key=>BRINEBELL_SITES.find(s=>s.key===key);
export const brinebellAt=(x,y,pad=0)=>inRect(frame,x,y,pad);
const fieldLand=rect([-155,-120,244,209]);
const marshLand=rect([930,0,165,195]);
const island=surveyPoint(-49,585);
export const brinebellClearing=(x,y)=>brinebellAt(x,y,55)||inRect(fieldLand,x,y,10)||inRect(marshLand,x,y,20)||Math.hypot(x-island.x,y-island.y)<135||BRINEBELL_DOCKS.some(d=>Math.abs(d.x-x)<125&&Math.abs(d.y-y)<125);
const worldLine=points=>points.map(([u,v])=>surveyPoint(u,v));
const worldRoads=lanes.map(worldLine);
function distance2(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return (x-a.x-t*dx)**2+(y-a.y-t*dy)**2;
}
function closestPoint(x,y,paths){
 let near,best=Infinity;
 for(const line of paths)for(const q of line){const d=(q.x-x)**2+(q.y-y)**2;if(d<best){near=q;best=d;}}
 return near;
}
const spurs=[];
for(const s of BRINEBELL_SITES.filter(s=>!['beacon','ferry','marsh','croft'].includes(s.key))){
 const start={x:s.x,y:s.y+4},q=closestPoint(s.x,s.y+22,worldRoads);
 spurs.push([start,{x:s.x,y:Math.max(start.y,q.y)},q]);
}
export const BRINEBELL_ROADS=[...worldRoads,...spurs,worldLine([[-29,-62],[-105,-50],[-113,-2],[-78,31],[-2,29],[45,36],[87,49]]),worldLine([[706,462],[734,440],[748,432],[778,430],[808,430],[816,434]]),worldLine([[961,76],[988,91],[998,146],[1031,167]])];
// A small spatial index keeps classification local, including while baking terrain chunks.
const segments=new Map(),bin=128;
for(const line of BRINEBELL_ROADS)for(let i=1;i<line.length;i++){
 const a=line[i-1],b=line[i],pad=104;
 for(let j=Math.floor((Math.min(a.y,b.y)-pad)/bin);j<=Math.floor((Math.max(a.y,b.y)+pad)/bin);j++)for(let k=Math.floor((Math.min(a.x,b.x)-pad)/bin);k<=Math.floor((Math.max(a.x,b.x)+pad)/bin);k++){
  const key=k+','+j;if(!segments.has(key))segments.set(key,[]);segments.get(key).push([a,b]);
 }
}
export function brinebellRoadDistance(x,y){
 if(x<frame.x-500||x>frame.x+frame.w+400||y<frame.y-430||y>frame.y+frame.h)return Infinity;
 let best=Infinity;
 for(const [a,b] of segments.get(Math.floor(x/bin)+','+Math.floor(y/bin))||[])best=Math.min(best,distance2(x,y,a,b));
 return Math.min(Math.sqrt(best),Math.max(0,Math.hypot(x-BRINEBELL.x,y-BRINEBELL.y)-99));
}
export const brinebellRoadAt=(x,y)=>brinebellRoadDistance(x,y)<18;
function inside(x,y,pts){
 let result=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const a=pts[i],b=pts[j];
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)result=!result;
 }
 return result;
}
const peninsula=worldLine([[-3,-8],...shore,[-3,-8]]);
const eastBank=worldLine(polygon('908,-8 963,-8 963,348 919,333 900,311 911,275 922,250 911,213 890,186 879,156 881,124 886,91 899,63 915,37'));
const beaconIslet=worldLine(polygon('816,394 841,373 863,373 884,389 909,426 923,463 910,500 881,540 841,561 802,560 780,544 794,517 807,486 796,463 809,435'));
export const BRINEBELL_STREAM=worldLine(brook);
const shoreline=peninsula.slice(1,-1);
export const COTTAGE_JETTY=[-26,608,14,41];
const jetty=rect(COTTAGE_JETTY);
const decks=[[187,481,42,82],[416,483,53,92],[740,417,72,27],[819,116,79,39]].map(rect);
const waterGrid=new Int8Array(480*320);
for(let y=0;y<320;y++)for(let x=0;x<480;x++){
 const p=surveyPoint(2*x+1,2*y+1);
 const dry=inside(p.x,p.y,peninsula)||inside(p.x,p.y,eastBank)||inside(p.x,p.y,beaconIslet);
 let distance=Infinity;
 if(!dry)for(let i=1;i<shoreline.length;i++)distance=Math.min(distance,distance2(p.x,p.y,shoreline[i-1],shoreline[i]));
 waterGrid[y*480+x]=dry?2:distance<85*85?1:0;
}
export function brinebellSurface(x,y){
 if(x<14100||x>18400||y<frame.y-410||y>frame.y+frame.h+25){
  for(const d of BRINEBELL_DOCKS.slice(1)){if(distance2(x,y,d,{x:d.pierX,y:d.pierY})<23**2)return 'grass';}
  return null;
 }
 if(inRect(fieldLand,x,y)||inRect(marshLand,x,y)||inRect(jetty,x,y))return 'grass';
 const islandMargin=Math.hypot((x-island.x)*.8,y-island.y);
 if(islandMargin<134)return 'grass';if(islandMargin<166)return 'shallow';
 if(!brinebellAt(x,y))return null;
 if(decks.some(f=>inRect(f,x,y)))return 'grass';
 if(x>frame.x+frame.w*.80&&BRINEBELL_STREAM.some((p,i,line)=>i>0&&distance2(x,y,line[i-1],p)<15**2))return 'water';
 const u=Math.min(479,Math.max(0,Math.floor((x-frame.x)/townScale/2))),v=Math.min(319,Math.max(0,Math.floor((y-frame.y)/townScale/2)));
 return ['water','shallow','grass'][waterGrid[v*480+u]];
}
export const brinebellLandMargin=(x,y)=>brinebellSurface(x,y)==='grass'?1:-1;
function walls(h){
 const f=h.base,door=h.x,th=8,gap=23;
 const pieces=[],part=(key,x,y,w,height,kind='wall')=>{if(w>0&&height>0)pieces.push({id:h.id+'-'+key,kind,x,y,w,h:height,brinebellHouse:h.id});};
 const panes=(key,x,y,width)=>{
  let prev=x;
  for(const at of [.2,.8]){const mid=x+width*at;part(key+at,prev,y,mid-15-prev,th);part(key+'-glass-'+at,mid-15,y,30,th,'window');prev=mid+15;}
  part(key+'-end',prev,y,x+width-prev,th);
 };
 panes('north',f.x,f.y,f.w);part('west',f.x,f.y+th,th,f.h-th);
 const south=f.y+f.h-th;
 if(h.key==='inn'){
  const corner=surveyPoint(...roomSurvey.inn.wing);
  part('east-upper',f.x+f.w-th,f.y+th,th,corner.y-f.y-th);
  part('court-north',corner.x,corner.y-th,f.x+f.w-corner.x,th);
  part('court-west',corner.x-th,corner.y,th,south-corner.y);
  part('south-right',door+gap,south,corner.x-door-gap,th);
 }else{part('east',f.x+f.w-th,f.y+th,th,f.h-th);part('south-right',door+gap,south,f.x+f.w-door-gap,th);}
 part('south-left',f.x,south,door-gap-f.x,th);return pieces;
}
const witchFire=surveyPoint(690,75);
export const SEDGE_HEARTH={id:'brinebell-sedge-salve',room:null,name:'Brinebell · Sedge & Salve',...witchFire,
 approach:{x:witchFire.x,y:witchFire.y+9},landing:{x:witchFire.x,y:witchFire.y+32}};
export function brinebellHearth(design){
 const item=design?.wildLands&&!design.activeRoom&&brinebellBuildings(design).find(h=>h.key==='herbs')?.furniture.find(f=>f.brinebellPart==='witchHearth');
 if(!item)return SEDGE_HEARTH;
 const x=item.x+item.w/2,y=item.y+item.h;
 return {...SEDGE_HEARTH,x,y,approach:{x,y:y+9},landing:{x,y:y+32}};
}
const cache=new WeakMap();
export function brinebellBuildings(design){
 if(!design?.wildLands||design.activeRoom)return [];
 if(cache.has(design))return cache.get(design);
 const houses=BRINEBELL_SITES.map(site=>{
  const f={...site.base,material:'wood'},floors=[f];
  if(site.key==='inn'){
   const corner=surveyPoint(...roomSurvey.inn.wing);
   floors.push({x:f.x,y:corner.y,w:corner.x-f.x,h:f.y+f.h-corner.y,material:'wood'});f.h=corner.y-f.y;
  }
  return {...site,brinebell:true,floors,origin:{x:f.x,y:f.y},floorZones:[],paths:[],pools:[],trees:[],vehicles:[],rooms:[],doors:[],walls:walls(site),furniture:[],
   apertures:[{kind:'door',open:true,x:site.x-23,y:site.y-8,w:46,h:8}]};
 });
 for(const d of BRINEBELL_DETAILS){
  const outline=props[d.number];if(!outline)continue;
  const points=polygon(outline),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...ys);
  const box=rect([left,top,Math.max(...xs)-left,Math.max(...ys)-top]),house=houses.find(h=>h.key===(d.owner||'hall'));
  const ground=['steps','kelp','starfish','watersteps','shellmosaic','chapelflowers','footbridge','stonebridge','workapron','flowers','isletgarden','patiofence','sunflowers'].includes(d.kind);
  const height=ground?box.h:Math.min(box.h*.47,32),lift=box.h-height;
  house.furniture.push({id:d.id,kind:'brinebell_'+d.kind,brinebellPart:d.kind,referenceId:d.id,brinebellHouse:d.interior&&d.kind!=='workapron'?house.id:null,
   x:box.x,y:box.y+lift,w:box.w,h:height,artLift:lift,ground,solid:!ground&&!['bottles','banner','hangingherbs','stainedglass','hullplan','shackles','workapron','floats','peel','twine','sawrack'].includes(d.kind)});
 }
 // Size interior furniture against the standing explorer; preserve the surveyed anchors.
 for(const house of houses)for(const f of house.furniture){
  if(!f.brinebellHouse)continue;
  const pair=['twinbeds','bunks'].includes(f.brinebellPart);
  const bed=pair||['quilt','bluebed','redbed','yellowbed'].includes(f.brinebellPart);
  const w=bed?(pair?71:37):Math.min(f.w,86),ht=bed?57:Math.min(f.h+f.artLift,55);
  const foot=f.y+f.h;
  f.x+=(f.w-w)/2;f.w=w;f.h=bed?Math.round(ht*.7):Math.min(f.h,ht*.52);f.y=foot-f.h;f.artLift=ht-f.h;
 }
 const bell=houses.find(h=>h.key==='hall').furniture.find(f=>f.brinebellPart==='bell');
 bell.x+=(bell.w-72)/2;bell.y+=5;Object.assign(bell,{w:72,h:22,artLift:49});
 const addFitting=(key,part,u,v,w,h,lift,ground=false)=>{
  const house=houses.find(h=>h.key===key),p=surveyPoint(u,v);
  house.furniture.push({id:house.id+'-'+part,kind:'brinebell_'+part,brinebellPart:part,brinebellHouse:house.id,x:p.x-w/2,y:p.y-h,w,h,artLift:lift,solid:!ground,ground});
 };
 addFitting('herbs','lavenderRunner',671,111,37,85,0,true);
 addFitting('herbs','witchHearth',690,75,50,10,43);
 addFitting('orchard','graftingKit',257,112,33,10,21);
 addFitting('inn','musicStand',345,204,24,10,29);
 addFitting('boats','caulkingBox',383,378,38,13,16);
 // A sleeping place and a trade bench also furnish the three outlying homes.
 for(const [key,bed,trade] of [['croft','quilt','twine'],['marsh','yellowbed','hangingherbs'],['ferry','bluebed','toolrack']]){
  const home=houses.find(h=>h.key===key),f=home.base;
  for(const [part,side,w,h,lift] of [[bed,.21,36,20,24],[trade,.78,42,12,25]]){
   home.furniture.push({id:home.id+'-'+part,kind:'brinebell_'+part,brinebellPart:part,brinebellHouse:home.id,
    x:f.x+f.w*side-w/2,y:f.y+f.h*.33,w,h,artLift:lift,solid:true});
  }
 }
 for(const [i,[u,v]] of orchardRoots.entries()){
  const origin=surveyPoint(u,v);
  houses[0].trees.push({id:'apple-'+i,kind:'tree',treeType:'oak',procedural:true,x:origin.x,y:origin.y,rootY:origin.y,size:54,seed:394+i,
   referenceId:'brinebell-detail-018'});
 }
 // Pocket gardens belong to their nearest home so Live Edit can move each planting.
 const pocketSeeds=[[55,202],[77,268],[100,187],[169,214],[184,287],[235,188],[291,173],[363,169],[503,189],[540,208],[571,178],[677,178],[680,238],[743,188],[594,307],[619,305],[741,310],[446,335],[224,337],[822,363],[44,362],[320,36],[545,45],[755,79]];
 const placed=[];
 for(const [i,[u,v]] of pocketSeeds.entries()){
  for(let j=0;j<3;j++){
   const shrub=j>0,xoff=j===1?-10:j===2?11:0;
   const p=surveyPoint(u+xoff,v+(shrub?5:0)),pad=shrub?12:21;
   if(!brinebellPlacementClear(p.x,p.y,pad)||placed.some(a=>Math.hypot(p.x-a.x,p.y-a.y)<20))continue;
   if(houses.some(h=>Math.hypot(h.x-p.x,h.y+20-p.y)<65||h.furniture.some(f=>!f.brinebellHouse&&inRect(f,p.x,p.y,pad))))continue;
   const h=houses.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
   h.trees.push({id:'garden-'+i+'-'+j,kind:shrub?'bush':'tree',treeType:i%4?'oak':'maple',seed:5303+i*17+j,size:shrub?32+i%3*4:41+i%4*4,...p,rootY:p.y});
   placed.push(p);
  }
 }
 cache.set(design,houses);return houses;
}
export function brinebellPlacementClear(x,y,radius=14,design=null){
 if(!brinebellClearing(x,y))return true;
 if(brinebellSurface(x,y)!=='grass'||brinebellRoadDistance(x,y)<=radius+24)return false;
 const floors=design?brinebellBuildings(design).flatMap(h=>h.floors):BRINEBELL_SITES.map(s=>s.base);
 return !floors.some(f=>inRect(f,x,y,radius));
}
const collisionBuckets=new WeakMap();
const indexedPadding=16;
function brinebellCollisionBucket(design,x,y){
 let buckets=collisionBuckets.get(design);
 if(!buckets){
  buckets=new Map();
  const add=(shape,box,kind)=>{
   const maxX=Math.floor((box.x+box.w+indexedPadding)/bin),maxY=Math.floor((box.y+box.h+indexedPadding)/bin);
   for(let by=Math.floor((box.y-indexedPadding)/bin);by<=maxY;by++)for(let bx=Math.floor((box.x-indexedPadding)/bin);bx<=maxX;bx++){
    const key=bx+','+by;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push({shape,kind});
   }
  };
  for(const house of brinebellBuildings(design)){
   for(const wall of house.walls)add(wall,wall,'wall');
   for(const item of house.furniture)add(item,item,'item');
   for(const tree of house.trees)add(tree,{x:tree.x-13,y:tree.rootY-13,w:26,h:26},'tree');
  }
  collisionBuckets.set(design,buckets);
 }
 return buckets.get(Math.floor(x/bin)+','+Math.floor(y/bin))||[];
}
export function brinebellBlocked(design,x,y,r=0){
 if(!brinebellClearing(x,y)&&!design?.liveEditPlacements)return false;
 if(design?.wildLands&&!design.activeRoom&&!design.liveEditPlacements&&r<=indexedPadding){
  for(const {shape,kind} of brinebellCollisionBucket(design,x,y)){
   if(kind==='tree'){
    if(!shape.depleted&&Math.hypot(shape.x-x,shape.rootY-y)<13+r)return true;
   }else if(!shape.destroyed&&(kind==='wall'||shape.solid)&&inRect(shape,x,y,r))return true;
  }
 }else{
  for(const h of brinebellBuildings(design)){
   for(const b of h.walls)if(!b.destroyed&&inRect(b,x,y,r))return true;
   for(const b of h.furniture)if(b.solid&&!b.destroyed&&inRect(b,x,y,r))return true;
   for(const tree of h.trees)if(!tree.depleted&&Math.hypot(tree.x-x,tree.rootY-y)<13+r)return true;
  }
 }
 const f=BRINEBELL_FIELD;
 if(inRect(f,x,y,r+4)&&!inRect(f,x,y,-r-6))return !(Math.abs(x-BRINEBELL_GATE.x)<32-r&&y>f.y+f.h-16);
 return false;
}
