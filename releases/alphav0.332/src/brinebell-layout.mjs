import {brinebellArchLift,brinebellArchRailBlocked} from './brinebell-stone-arch.mjs';
import {northernCoastMargin,northernSurface} from './wild-north-geography.mjs';
import {fitHarborRoom} from './brinebell-room-plans.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {BRINEBELL_REFERENCE as frame,BRINEBELL_DETAILS} from './brinebell-reference-plan.mjs';
import {roomSurvey,lanes,shore,brook,orchardRoots,polygon,props} from './brinebell-survey.mjs';


export const townScale=frame.w/960;
export const surveyPoint=(u,v)=>({x:frame.x+u*townScale,y:frame.y+v*townScale});
const rect=([u,v,w,h])=>({...surveyPoint(u,v),w:w*townScale,h:h*townScale});
const inRect=(r,x,y,pad=0)=>x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;
export const BRINEBELL={id:'brinebell',name:'Brinebell',...surveyPoint(486,268),kind:'landmark',approach:surveyPoint(485,294)};
export const BRINEBELL_FIELD=rect([4,-92,144,79]);
export const BRINEBELL_GATE=surveyPoint(76,-12);
export const BRINEBELL_APPLES=surveyPoint(142,82);
export const BRINEBELL_LOST=surveyPoint(-137,-71);
const berth=(id,name,u,v,uu,vv)=>{const sea=surveyPoint(uu,vv);return {id,name,...surveyPoint(u,v),seaX:sea.x,seaY:sea.y};};
export const OWNED_PIER=berth('skell','Skell Boatworks',210,539,260,554);
export const BRINEBELL_DOCKS=[berth('brinebell','Brinebell Harbor',440,545,496,557),
 {id:'westhaven',name:'Westhaven Landing',x:6450,y:-3730,pierX:6800,pierY:-3730,seaX:6820,seaY:-3660},
 {id:'islebell',name:'Islebell Jetty',x:9080,y:-3910,pierX:9520,pierY:-3910,seaX:9575,seaY:-3815},
 {id:'southbank',name:'Southbank Quay',x:13550,y:880,pierX:13550,pierY:230,seaX:13625,seaY:230}];
const names={orchard:'Orchard Farmhouse',bakery:'Emberloaf Bakery',herbs:'Sedge & Salve',hall:'Town Hall',inn:'The Copper Gull',cooper:'Cooperage',nets:'Net Loft',forge:'Harbor Forge',boats:'Skell Boatworks',fish:'Fish Smokehouse',chapel:'Tide Chapel',beacon:'Beacon Tower',croft:'Upland Croft',marsh:'Marsh Hut',ferry:'Arlo Cottage'};
const outskirts={croft:{floor:[13,-138,71,44],door:49},marsh:{floor:[1001,119,62,41],door:1031},ferry:{floor:[-80,555,62,45],door:-49}};
const roofs={croft:'orchard',marsh:'herbs',ferry:'fish'};
export const BRINEBELL_SITES=Object.entries(names).map(([key,name])=>{
 const survey=roomSurvey[key]||outskirts[key],f=rect(survey.floor),door=surveyPoint(survey.door,survey.floor[1]+survey.floor[3]);
 const detail=BRINEBELL_DETAILS.find(d=>d.owner===key&&['building','crofthome','marshhome','ferryhome'].includes(d.kind));
 return {id:'brinebell-'+key,key,name,...door,w:f.w,h:f.h,base:f,roof:'roof-'+(roofs[key]||key),referenceId:detail.id};
});
export const CROFT_GATE_X=BRINEBELL_SITES.find(h=>h.key==='croft').x;
export const brinebellSite=key=>BRINEBELL_SITES.find(s=>s.key===key);
export const brinebellAt=(x,y,pad=0)=>inRect(frame,x,y,pad);
const fieldLand=rect([-155,-151,315,240]);
const marshLand=rect([973,95,112,94]);
const island=surveyPoint(-49,585);
export const brinebellClearing=(x,y)=>brinebellAt(x,y,55)||inRect(fieldLand,x,y,10)||inRect(marshLand,x,y,20)||Math.hypot(x-island.x,y-island.y)<135||BRINEBELL_DOCKS.some(d=>Math.abs(d.x-x)<125&&Math.abs(d.y-y)<125);
const worldLine=points=>points.map(([u,v])=>surveyPoint(u,v));
// Cut the sharp bends once, using the same centerline for painting and placement.
function roundLane(points){
 const result=[points[0]];
 for(let i=1;i<points.length-1;i++){
  const p=points[i];
  for(const q of [points[i-1],points[i+1]]){
   const t=Math.min(.28,14/Math.hypot(q.x-p.x,q.y-p.y));
   result.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});
  }
 }
 result.push(points.at(-1));
 return result;
}
const worldRoads=lanes.map(worldLine).map(roundLane);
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
// Continue from the east bridge landing around the beacon to the garden seat.
spurs.push(roundLane(roundLane(worldLine([[816,434],[815,454],[821,461],[832,462],[853,462],[871,464]]))));
spurs.push(worldLine([[854,452],[854,462]]));
for(const s of BRINEBELL_SITES.filter(s=>!['beacon','ferry','marsh','croft'].includes(s.key))){
 const start={x:s.x,y:s.y+4},q=closestPoint(s.x,s.y+22,worldRoads);
 spurs.push([start,{x:s.x,y:Math.max(start.y,q.y)},q]);
}
const marshLane=worldLine([[946,130],[962,140],[977,158],[990,169],[1005,174],[1020,174],[1031,170],[1031,162]]);
export const BRINEBELL_ROADS=[...worldRoads,...spurs,roundLane(worldLine([[49,-94],[49,-72],[52,-62],[61,-49],[69,-39],[76,-25],[76,-13],[78,-7],[86,-4],[94,0],[100,6],[102,15],[103,28]])),worldLine([[706,462],[734,440],[748,432],[778,430],[808,430],[816,434]]),roundLane(roundLane(marshLane))];
// User-traced upper lane contour, registered against real hall/orchard entry feet.
export const BRINEBELL_UPPER_PATH=worldLine([[72.114,63.454],[72.114,79.554],[72.845,94.191],[76.139,109.559],[81.261,122.366],[84.189,131.513],[90.409,142.491],[85.652,147.248],[74.675,153.468],[65.527,158.591],[55.648,166.275],[51.989,174.325],[41.011,183.473],[50.891,192.62],[60.404,180.911],[67.723,173.959],[75.773,169.202],[83.457,164.445],[92.97,159.323],[102.85,155.298],[109.07,155.298],[116.023,158.957],[124.439,161.884],[148.955,167.739],[174.568,171.032],[196.523,175.057],[210.427,177.252],[211.159,194.45],[211.525,212.379],[209.696,227.748],[207.134,238.359],[205.671,253.727],[203.109,272.023],[200.182,294.709],[197.986,318.859],[209.33,318.859],[214.086,286.659],[217.746,268.364],[221.039,250.068],[223.234,231.773],[224.698,213.477],[223.966,191.523],[223.6,173.593],[236.041,170.3],[252.873,166.275],[277.389,159.323],[298.977,156.761],[319.468,155.664],[334.105,153.102],[348.375,151.273],[348.375,135.904],[331.177,140.661],[314.346,144.686],[294.587,147.614],[277.023,150.175],[255.068,154.932],[236.773,159.323],[223.6,160.786],[223.234,135.538],[210.427,135.538],[209.696,160.42],[194.693,160.786],[177.861,159.323],[160.664,157.859],[143.466,154.2],[133.22,152.004],[129.927,148.711],[128.83,144.32],[129.195,137.368],[130.293,131.148],[128.83,128.952],[124.073,128.22],[121.145,131.513],[119.316,135.904],[117.486,139.198],[113.095,141.027],[108.339,140.661],[104.314,136.27],[99.923,129.684],[96.264,122.366],[93.336,113.584],[89.677,104.07],[88.214,92.727],[88.945,80.286],[89.677,63.454]]);
export const BRINEBELL_UPPER_EDIT=worldLine([[60.404,71.87],[101.386,71.87],[103.948,113.218],[144.564,118.707],[170.909,132.977],[198.352,131.148],[233.114,131.148],[336.666,129.318],[336.666,165.543],[241.53,187.132],[238.602,304.955],[188.473,304.955],[187.375,189.693],[123.341,187.132],[50.159,187.864],[50.159,156.395],[72.114,140.295],[60.404,112.486]]);
const upperBounds={left:Math.min(...BRINEBELL_UPPER_EDIT.map(p=>p.x)),right:Math.max(...BRINEBELL_UPPER_EDIT.map(p=>p.x)),top:Math.min(...BRINEBELL_UPPER_EDIT.map(p=>p.y)),bottom:Math.max(...BRINEBELL_UPPER_EDIT.map(p=>p.y))};
function polyInside(x,y,poly){
 let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;
}
export function brinebellUpperPathEditAt(x,y){return x>=upperBounds.left&&x<=upperBounds.right&&y>=upperBounds.top&&y<=upperBounds.bottom&&polyInside(x,y,BRINEBELL_UPPER_EDIT);}
export function brinebellUpperPathDistance(x,y){
 if(!brinebellUpperPathEditAt(x,y))return Infinity;
 let nearest=Infinity;for(let i=0,j=BRINEBELL_UPPER_PATH.length-1;i<BRINEBELL_UPPER_PATH.length;j=i++)nearest=Math.min(nearest,distance2(x,y,BRINEBELL_UPPER_PATH[j],BRINEBELL_UPPER_PATH[i]));
 const d=Math.sqrt(nearest);return Math.max(0,23+(polyInside(x,y,BRINEBELL_UPPER_PATH)?-d:d));
}
export const BRINEBELL_HALL_JUNCTION=surveyPoint(204,331.2667);
const hallJunctionSegments=[worldRoads[3],worldRoads[4]].map(line=>line.slice(1).map((b,i)=>[line[i],b]).filter(([a,b])=>distance2(BRINEBELL_HALL_JUNCTION.x,BRINEBELL_HALL_JUNCTION.y,a,b)<140**2));
export function brinebellHallJunctionDistance(x,y){
 const j=BRINEBELL_HALL_JUNCTION,range=Math.hypot(x-j.x,y-j.y);if(range>=78)return Infinity;
 const near=line=>{let d=Infinity;for(const [a,b] of line)d=Math.min(d,distance2(x,y,a,b));return Math.sqrt(d);};
 const da=near(hallJunctionSegments[0]),db=near(hallJunctionSegments[1]),k=28*Math.min(1,(78-range)/25),h=Math.max(0,k-Math.abs(da-db))/Math.max(.01,k);return Math.max(0,Math.min(da,db)-h*h*k*.25);
}
// A small spatial index keeps classification local, including while baking terrain chunks.
const segments=new Map(),bin=128;
for(const line of BRINEBELL_ROADS)for(let i=1;i<line.length;i++){
 const a=line[i-1],b=line[i],pad=104;
 for(let j=Math.floor((Math.min(a.y,b.y)-pad)/bin);j<=Math.floor((Math.max(a.y,b.y)+pad)/bin);j++)for(let k=Math.floor((Math.min(a.x,b.x)-pad)/bin);k<=Math.floor((Math.max(a.x,b.x)+pad)/bin);k++){
  const key=k+','+j;if(!segments.has(key))segments.set(key,[]);segments.get(key).push([a,b]);
 }
}
function brinebellStockRoadDistance(x,y){
 if(x<frame.x-500||x>frame.x+frame.w+400||y<frame.y-430||y>frame.y+frame.h)return Infinity;
 let best=Infinity;
 for(const [a,b] of segments.get(Math.floor(x/bin)+','+Math.floor(y/bin))||[])best=Math.min(best,distance2(x,y,a,b));
 // Match the oval cobble apron so lane edging stays inside the paving.
 return Math.min(Math.sqrt(best),Math.max(0,Math.hypot(x-BRINEBELL.x,(y-BRINEBELL.y)*1.12)-95));
}
export function brinebellRoadDistance(x,y){
 const upper=brinebellUpperPathDistance(x,y);if(Number.isFinite(upper))return upper;
 return Math.min(brinebellStockRoadDistance(x,y),brinebellHallJunctionDistance(x,y));
}
export const brinebellRoadAt=(x,y)=>brinebellRoadDistance(x,y)<18;
// The visible split-rail paddock is built from short panels; collision and
// painting share the exact panel endpoints, including the missing road gate.
const pasture=[[150,86],[133,74],[109,80],[99,94],[98,119],[111,141],[140,150],[175,153],[191,150]];
export const BRINEBELL_ORCHARD_FENCE=Object.freeze(pasture.slice(1).flatMap((point,i)=>{
 const a=surveyPoint(...pasture[i]),z=surveyPoint(...point),n=Math.ceil(Math.hypot(z.x-a.x,z.y-a.y)/31);
 return Array.from({length:n},(_,j)=>{
  const start={x:a.x+(z.x-a.x)*j/n,y:a.y+(z.y-a.y)*j/n};
  const end={x:a.x+(z.x-a.x)*(j+1)/n,y:a.y+(z.y-a.y)*(j+1)/n};
  return Object.freeze({id:'orchard-'+i+'-'+j,a:start,b:end,width:3.5,height:16,open:brinebellStockRoadDistance(start.x,start.y)<26});
 });
}));
const side=(x,y,w,h)=>Object.freeze({x,y,w,h,kind:'fence'});
const croftFront=brinebellSite('croft').base,CROFT_FRONT_LEFT=croftFront.x,CROFT_FRONT_RIGHT=croftFront.x+croftFront.w;
export const BRINEBELL_FIELD_FENCES=Object.freeze((f=>[
 side(f.x,f.y,CROFT_FRONT_LEFT-f.x,6),side(CROFT_FRONT_RIGHT,f.y,f.x+f.w-CROFT_FRONT_RIGHT,6),
 side(f.x,f.y,6,f.h),side(f.x+f.w-6,f.y,6,f.h),
 side(f.x,f.y+f.h,f.w/2-35,6),side(f.x+f.w/2+35,f.y+f.h,f.w/2-35,6)
])(BRINEBELL_FIELD));
const fieldSections=BRINEBELL_FIELD_FENCES.map((f,i)=>{
 // Native house-wall paint uses this ground axis for its rail and post feet.
 const horizontal=f.w>=f.h,a=horizontal?{x:f.x,y:f.y+f.h-4}:{x:f.x+f.w/2,y:f.y};
 return {id:'croft-'+i,a,b:{x:a.x+(horizontal?f.w:0),y:a.y+(horizontal?0:f.h)},width:4,height:20};
});
const solidFenceSections=[...BRINEBELL_ORCHARD_FENCE.filter(f=>!f.open),...fieldSections];
export function brinebellPatioFenceSection(f){
 // paintCourtyard uses rounded native raster dimensions and an inset rail
 // along y=h-6, not the full decorative flower-bed bounding rectangle.
 const x=Math.round(f.x),y=Math.round(f.y-(f.artLift||0))+Math.round(f.h+(f.artLift||0))-6;
 return {id:f.id,a:{x:x+5,y},b:{x:x+Math.round(f.w)-6,y},width:3.5,height:19};
}
export function brinebellFenceSections(design){
 return [...solidFenceSections,...brinebellBuildings(design).flatMap(h=>h.furniture)
  .filter(f=>f.brinebellPart==='patiofence'&&!f.destroyed).map(brinebellPatioFenceSection)];
}
function fenceBlocks(f,x,y,r,overFence,from){
 // The normal stock held jump reaches ~31 world pixels. Low rail tops
 // (16-20) can be cleared, while a short tap or ground approach cannot.
 if(overFence||(from?.jumpHeight||0)>=f.height)return false;
 const reach=f.width+r;
 if(x<Math.min(f.a.x,f.b.x)-reach||x>Math.max(f.a.x,f.b.x)+reach||
    y<Math.min(f.a.y,f.b.y)-reach||y>Math.max(f.a.y,f.b.y)+reach)return false;
 const next=distance2(x,y,f.a,f.b);
 if(next>=reach*reach)return false;
 // An old save or descending jump may start overlapping a rail. Allow
 // movement out (not deeper in) rather than pinning the actor inside it.
 if(from){
  const previous=distance2(from.x,from.y,f.a,f.b);
  if(previous<reach*reach&&next>previous+1e-6)return false;
 }
 return true;
}

function inside(x,y,pts){
 let result=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const a=pts[i],b=pts[j];
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)result=!result;
 }
 return result;
}
const peninsula=worldLine([[-3,-8],...shore,[-3,-8]]);
const eastBank=worldLine(polygon('918,-8 963,-8 963,348 946,341 927,339 910,328 899,310 905,289 916,266 919,246 911,220 893,195 880,176 873,149 878,125 884,99 896,75 908,50 915,26'));
export const beaconIslet=worldLine(polygon('816,394 841,373 863,373 884,389 909,426 923,463 910,500 881,540 841,561 802,560 780,544 794,517 807,486 796,463 809,435'));
export const BRINEBELL_STREAM=worldLine(brook);
const shoreline=peninsula.slice(1,-1);
export const eastShore=eastBank.slice(2);
const waterEdges=[shoreline,beaconIslet,eastShore];
export const COTTAGE_JETTY=[-26,608,14,41];
// Footprints shared by travel, terrain water mask and the raised timber art.
export const BRINEBELL_WOOD_PIERS=Object.freeze([[191,482,38,80],[419,484,46,87],COTTAGE_JETTY].map((r,i)=>Object.freeze({...rect(r),id:["boatworks","harbor-forge","arlo-jetty"][i],height:10})));
export const brinebellWoodPierAt=(x,y,pad=0)=>BRINEBELL_WOOD_PIERS.find(r=>inRect(r,x,y,pad))||null;
// The stone arch retains its walkable deck independently of the tidal bed.
const decks=[[740,417,72,27],[819,116,79,24]].map(rect);
export const stoneBridgeDeck=decks[1];
export const brinebellStoneDeckAt=(x,y)=>inRect(stoneBridgeDeck,x,y)?brinebellArchLift(stoneBridgeDeck,x):0;
// The two surveyed banks formerly pinched into one another under the arch.
// A narrow deeper channel and a stepped shallow margin keep the water continuous.
const crossingChannel=[[75,887],[90,883],[112,874],[130,872],[145,868],[160,875],[175,878],[195,884],[220,896],[245,907]];
function crossingDepth(u,v){if(v<75||v>245)return 0;let i=1;while(i<crossingChannel.length-1&&v>crossingChannel[i][0])i++;const [a,x]=crossingChannel[i-1],[b,z]=crossingChannel[i],center=x+(z-x)*(v-a)/(b-a),fade=Math.min(1,(v-75)/13,(245-v)/13),gap=Math.abs(u-center);return gap<7*fade?2:gap<11*fade?1:0;}
const waterGrid=new Int8Array(480*320);
const shelfDepth=new Uint8Array(waterGrid.length);
export function harborDepth(x,y){
 if(!brinebellAt(x,y))return null;
 const col=Math.min(479,Math.floor((x-frame.x)/(townScale*2)));
 const row=Math.min(319,Math.floor((y-frame.y)/(townScale*2)));
 const depth=shelfDepth[row*480+col];
 if(!depth)return null;
 // The narrow tidal channel reaches blue water more quickly than the open beach.
 const channel=Math.max(0,Math.min(1,(180-row)/40,(col-370)/40));
 const local=Math.min(1,depth/(85-53*channel));
 const blend=Math.min(1,(x-frame.x)/90,(y-frame.y)/90,(frame.x+frame.w-x)/90,(frame.y+frame.h-y)/90);
 if(blend===1)return local;
 const sea=Math.min(1,Math.abs(northernCoastMargin(x,y))/110);
 return sea+(local-sea)*blend;
}
for(let y=0;y<320;y++)for(let x=0;x<480;x++){
 const p=surveyPoint(2*x+1,2*y+1);
 const creek=crossingDepth(2*x+1,2*y+1);
 const dry=!creek&&(inside(p.x,p.y,peninsula)||inside(p.x,p.y,eastBank)||inside(p.x,p.y,beaconIslet));
 let distance=Infinity;
 if(!dry)for(const edge of waterEdges)for(let i=1;i<edge.length;i++)distance=Math.min(distance,distance2(p.x,p.y,edge[i-1],edge[i]));
 if(!dry)shelfDepth[y*480+x]=creek?creek===2?90:18:Math.max(1,Math.min(255,Math.round(Math.sqrt(distance))));
 waterGrid[y*480+x]=creek?creek===2?0:1:dry?2:distance<85*85?1:0;
}
export function outlyingPierAt(x,y,pad=0){
 const r=23+pad;
 for(let i=1;i<BRINEBELL_DOCKS.length;i++){
  const d=BRINEBELL_DOCKS[i];
  if(y<Math.min(d.y,d.pierY)-r||y>Math.max(d.y,d.pierY)+r||
     x<Math.min(d.x,d.pierX)-r||x>Math.max(d.x,d.pierX)+r)continue;
  if(distance2(x,y,d,{x:d.pierX,y:d.pierY})<r*r)return true;
 }
 return false;
}
export const beaconDeck=decks[0];
function brinebellSurfaceRaw(x,y,underDeck=false){
 if(!underDeck&&brinebellWoodPierAt(x,y))return 'grass';
 const islandMargin=Math.hypot((x-island.x)*.8,y-island.y);
 if(islandMargin<134)return 'grass';if(islandMargin<166)return 'shallow';
 // The tiny cottage's true outer shelf continues past the survey boundary.
 if(islandMargin<240)return 'water';
 if(x<14100||x>18400||y<fieldLand.y||y>frame.y+frame.h+25)return outlyingPierAt(x,y)?'grass':null;
 if(inRect(fieldLand,x,y)||inRect(marshLand,x,y))return 'grass';
 if(!brinebellAt(x,y))return null;
 if(!underDeck&&decks.some(f=>inRect(f,x,y)))return 'grass';
 // The estuary is the gap between the two banks. Follow the surrounding
 // coast at its mouth rather than filling land up to the survey boundary.
 if(x>frame.x+townScale*760&&y<frame.y+townScale*80){
  const coast=northernCoastMargin(x,y);
  if(coast<0)return northernSurface(coast);
 }
 const u=Math.min(479,Math.max(0,Math.floor((x-frame.x)/townScale/2))),v=Math.min(319,Math.max(0,Math.floor((y-frame.y)/townScale/2)));
 return ['water','shallow','grass'][waterGrid[v*480+u]];
}
// The legacy circular cut-out meets the northern coast at sharp staircase
// intersections. Soften only the small mainland apron around Arlo Cottage.
// Cache signed native terrain distances, not a visual-only mask: boats,
// swimmers, floor painting and wave edges read the same continuous bank.
const arloContourRadius=440,arloContourStep=4;
const arloContourLeft=Math.floor((island.x-590)/arloContourStep)*arloContourStep;
const arloContourTop=Math.floor((island.y-480)/arloContourStep)*arloContourStep;
const arloContourCols=298,arloContourRows=243;
let arloContours;
const arloRaw=(x,y)=>brinebellSurfaceRaw(x,y,true)??northernSurface(northernCoastMargin(x,y));
function arloContourGrid(){
 if(arloContours)return arloContours;
 const w=arloContourCols,h=arloContourRows,s=arloContourStep,diag=s*Math.SQRT2,n=w*h;
 const dry=new Float32Array(n),wet=new Float32Array(n);dry.fill(4096);wet.fill(4096);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i;
  if(arloRaw(arloContourLeft+i*s,arloContourTop+j*s)==='grass')dry[k]=0;else wet[k]=0;
 }
 function distance(raster){
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x;let v=raster[i];
   if(x)v=Math.min(v,raster[i-1]+s);
   if(y){v=Math.min(v,raster[i-w]+s);if(x)v=Math.min(v,raster[i-w-1]+diag);if(x+1<w)v=Math.min(v,raster[i-w+1]+diag);}
   raster[i]=v;
  }
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
   const i=y*w+x;let v=raster[i];
   if(x+1<w)v=Math.min(v,raster[i+1]+s);
   if(y+1<h){v=Math.min(v,raster[i+w]+s);if(x)v=Math.min(v,raster[i+w-1]+diag);if(x+1<w)v=Math.min(v,raster[i+w+1]+diag);}
   raster[i]=v;
  }
 }
 distance(dry);distance(wet);
 // A 36px triangular smoothing kernel rounds the two mainland bank
 // corners and removes narrow bites. The island perimeter/landing stay exact.
 const raw=new Float32Array(n),pass=new Float32Array(n),smooth=new Float32Array(n);
 for(let i=0;i<n;i++)raw[i]=wet[i]-dry[i];
 const r=9,weight=(r+1)**2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let k=-r;k<=r;k++)v+=raw[y*w+Math.max(0,Math.min(w-1,x+k))]*(r+1-Math.abs(k));pass[y*w+x]=v/weight;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let k=-r;k<=r;k++)v+=pass[Math.max(0,Math.min(h-1,y+k))*w+x]*(r+1-Math.abs(k));smooth[y*w+x]=v/weight;}
 return arloContours={raw,smooth};
}
export function arloCottageTerrainMargin(x,y,known=null){
 const r=Math.hypot((x-island.x)*.8,y-island.y);
 if(r>=arloContourRadius)return null;
 if(r<178)return 134-r; // original smooth ellipse, never change its physical shore
 const {raw,smooth}=arloContourGrid(),w=arloContourCols,fx=(x-arloContourLeft)/arloContourStep,fy=(y-arloContourTop)/arloContourStep,ix=Math.floor(fx),iy=Math.floor(fy),ux=fx-ix,uy=fy-iy,i=iy*w+ix;
 const sample=f=>(f[i]*(1-ux)+f[i+1]*ux)*(1-uy)+(f[i+w]*(1-ux)+f[i+w+1]*ux)*uy;
 const t=Math.max(0,Math.min(1,(arloContourRadius-r)/74,(r-178)/24)),a=t*t*(3-2*t);
 // Near both feather ends keep the original dry/wet sign; away from the
 // fixture this is the same continuous field as the smoother bank.
 if(a>=.999)return sample(smooth);
 const old=(known??arloRaw(x,y))==='grass'?1:-1,rawD=sample(raw);
 const signed=old*Math.max(.25,Math.abs(rawD));
 return signed*(1-a)+sample(smooth)*a;
}
export function brinebellSurface(x,y,underDeck=false){
 if(!underDeck&&brinebellWoodPierAt(x,y))return 'grass';
 const r=Math.hypot((x-island.x)*.8,y-island.y);
 if(r<178||r>=arloContourRadius)return brinebellSurfaceRaw(x,y,underDeck);
 const old=arloRaw(x,y),m=arloCottageTerrainMargin(x,y,old);
 if(m>=0)return 'grass';
 return old==='grass'?(-m<32?'shallow':'water'):old;
}
export const brinebellLandMargin=(x,y)=>brinebellSurface(x,y)==='grass'?1:-1;
// Arlo Cottage inherits a legacy coastline which runs through the authored
// island's cut-out. The wet/dry classifier is unchanged; only the visible
// ocean shelf follows the actual dry banks of the cottage and mainland.
const arloShelfRadius=500,arloShelfStep=8;
const arloMargin=(x,y)=>Math.hypot((x-island.x)*.8,y-island.y);
export function arloCottageWaterVisualAt(x,y,pad=0){
 const r=arloShelfRadius+pad;
 return Math.abs(x-island.x)*.8<=r&&Math.abs(y-island.y)<=r&&arloMargin(x,y)<=r;
}
function arloUnderPierSurface(x,y){
 return brinebellSurface(x,y,true)??northernSurface(northernCoastMargin(x,y));
}
export function arloCottageSaltwater(x,y){
 if(!arloCottageWaterVisualAt(x,y))return null;
 return arloUnderPierSurface(x,y)!=='grass';
}
// Small, deterministic, lazily built shore-distance raster. Sampling the
// authored under-deck terrain rather than the original polygon keeps the
// sandy shelf connected at both banks without modifying boat/swim collision.
// Bilinear interpolation produces smooth depth bands on the native 4px grid.
const arloShelfLeft=Math.floor((island.x-660)/arloShelfStep)*arloShelfStep;
const arloShelfTop=Math.floor((island.y-540)/arloShelfStep)*arloShelfStep;
const arloShelfCols=167,arloShelfRows=137;
let arloShelfDistances;
function arloDistanceField(){
 if(arloShelfDistances)return arloShelfDistances;
 const w=arloShelfCols,h=arloShelfRows,s=arloShelfStep,diag=s*Math.SQRT2,raster=new Float32Array(w*h);
 raster.fill(8192);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(arloUnderPierSurface(arloShelfLeft+x*s,arloShelfTop+y*s)==='grass')raster[y*w+x]=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;let v=raster[i];
  if(x)v=Math.min(v,raster[i-1]+s);
  if(y){v=Math.min(v,raster[i-w]+s);if(x)v=Math.min(v,raster[i-w-1]+diag);if(x+1<w)v=Math.min(v,raster[i-w+1]+diag);}
  raster[i]=v;
 }
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
  const i=y*w+x;let v=raster[i];
  if(x+1<w)v=Math.min(v,raster[i+1]+s);
  if(y+1<h){v=Math.min(v,raster[i+w]+s);if(x)v=Math.min(v,raster[i+w-1]+diag);if(x+1<w)v=Math.min(v,raster[i+w+1]+diag);}
  raster[i]=v;
 }
 return arloShelfDistances=raster;
}
export function arloCottageVisualDepth(x,y,base){
 if(!arloCottageWaterVisualAt(x,y))return base;
 const f=arloDistanceField(),w=arloShelfCols,fx=(x-arloShelfLeft)/arloShelfStep,fy=(y-arloShelfTop)/arloShelfStep,ix=Math.floor(fx),iy=Math.floor(fy),ux=fx-ix,uy=fy-iy,i=iy*w+ix;
 const d=(f[i]*(1-ux)+f[i+1]*ux)*(1-uy)+(f[i+w]*(1-ux)+f[i+w+1]*ux)*uy;
 const local=Math.max(0,Math.min(1,(d-4)/54));
 const fade=Math.max(0,Math.min(1,(arloShelfRadius-arloMargin(x,y))/135)),blend=fade*fade*(3-2*fade);
 return Math.min(1,base)*(1-blend)+local*blend;
}
export function arloCottageVisualSurface(x,y,kind){
 // Only the rendering mask receives the extended shallow shelf. Preserve all
 // original land, wet coverage, normals and gameplay surface classifications.
 return kind==='water'&&arloCottageWaterVisualAt(x,y)&&arloCottageVisualDepth(x,y,1)<.96?'shallow':kind;
}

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
 approach:{x:witchFire.x,y:witchFire.y+11},landing:{x:witchFire.x,y:witchFire.y+32}};
export const IRI_TWILIGHT_HEARTH_ID='brinebell-sedge-salve-twilight';
export function iriTwilightHearth(design){return {...brinebellHearth(design),id:IRI_TWILIGHT_HEARTH_ID,name:'Twilight Realm · Iri’s Refuge',twilight:true};}
export function brinebellHearth(design){
 const item=design?.wildLands&&!design.activeRoom&&brinebellBuildings(design).find(h=>h.key==='herbs')?.furniture.find(f=>f.brinebellPart==='witchHearth');
 if(!item)return SEDGE_HEARTH;
 const x=item.x+item.w/2,y=item.y+item.h;
 return {...SEDGE_HEARTH,x,y,approach:{x,y:y+11},landing:{x,y:y+32}};
}
const retiredHallBenchPlantBox=(()=>{const b=rect([48,286,58,29]),h=Math.min(b.h*.47,32);return {...b,y:b.y+b.h-h,h};})();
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
  const box=rect([left+(d.kind==='boulders'?30:0),top,Math.max(...xs)-left,Math.max(...ys)-top]),house=houses.find(h=>h.key===(d.owner||'hall'));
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
 // Space on the apron for the player's split schooner, its bow, and
 // a second, smaller clinker-built skiff beyond the shipwright's door.
 const nets=houses.find(h=>h.key==='nets'),rack=nets.furniture.find(f=>f.brinebellPart==='netrack');
 Object.assign(rack,{x:nets.x-145,y:nets.y+55,w:108,h:12,artLift:42});
 nets.furniture.push({...rack,id:rack.id+'-east',x:nets.x+44,w:146});
 Object.assign(nets.furniture.find(f=>f.brinebellPart==='ropecoils'),{x:nets.x+203,y:nets.y+44,w:43,h:14,artLift:12});
 Object.assign(nets.furniture.find(f=>f.brinebellPart==='floats'),{x:nets.x-129,y:nets.y+76,w:53,h:6,artLift:21});
 const fish=houses.find(h=>h.key==='fish');
 Object.assign(fish.furniture.find(f=>f.brinebellPart==='fishrack'),{x:fish.x-164,y:fish.y+64,w:126,h:14,artLift:44});
 Object.assign(fish.furniture.find(f=>f.brinebellPart==='fishtub'),{x:fish.x-96,y:fish.y+99,w:48,h:20,artLift:18});
 const forge=houses.find(h=>h.key==='forge');
 forge.furniture.filter(f=>f.brinebellPart==='anvil').forEach((f,i)=>
  Object.assign(f,{x:forge.x+(i?66:34),y:forge.y+(i?72:31),w:39,h:15,artLift:22}));
 const yard=houses.find(h=>h.key==='boats');
 const frame=yard.furniture.find(f=>f.brinebellPart==='boatframe');
 Object.assign(frame,{x:yard.base.x+271,y:yard.base.y+297,w:110,h:26,artLift:30});
 const inn=houses.find(h=>h.key==='inn'),patio=inn.furniture.find(f=>f.brinebellPart==='patiotables');
 for(let i=0;i<3;i++){
  const f=i?{...patio,id:patio.id+'-'+i}:patio;
  Object.assign(f,{x:inn.base.x+277+i*76,y:inn.base.y+290+i%2*35,w:54,h:25,artLift:18});
  if(i)inn.furniture.push(f);
 }
 // The canvas canopy is above head height. Only the two posts touch the floor.
 inn.furniture.find(f=>f.brinebellPart==='awning').solid=false;
 // Park the morning pear cart on the green above Bell Square, out of
 // the three-way junction. Plant the two verges framing that approach.
 const hall=houses.find(h=>h.key==='hall'),cart=surveyPoint(486,215);
 Object.assign(hall.furniture.find(f=>f.brinebellPart==='handcart'),
  {x:cart.x-37,y:cart.y-10,w:74,h:21,artLift:37});
 for(const [i,[u,v]] of [[447,183],[526,183],[194,307],[550,300],[72,350],[592,418],[318,118],[726,149],[786,310],[916,186],[-10,36]].entries()){
  const p=surveyPoint(u,v);
  if(!brinebellPlacementClear(p.x,p.y,10)||houses.some(h=>Math.abs(h.x-p.x)<40&&Math.abs(h.y-p.y)<85||
     h.furniture.some(f=>!f.brinebellHouse&&inRect(f,p.x,p.y,10))))continue;
  hall.furniture.push({id:'brinebell-tide-lamp-'+i,kind:'lamp',lightHeight:57,lightRadius:192,brinebellPart:'tideLamp',
   x:p.x-9,y:p.y-8,w:18,h:11,artLift:64,solid:true});
 }
 const bell=houses.find(h=>h.key==='hall').furniture.find(f=>f.brinebellPart==='bell');
 bell.x+=(bell.w-72)/2;bell.y+=5;Object.assign(bell,{w:72,h:22,artLift:49});
 const addFitting=(key,part,u,v,w,h,lift,ground=false)=>{
  const house=houses.find(h=>h.key===key),p=surveyPoint(u,v);
  house.furniture.push({id:house.id+'-'+part,kind:'brinebell_'+part,brinebellPart:part,brinebellHouse:house.id,x:p.x-w/2,y:p.y-h,w,h,artLift:lift,solid:!ground,ground});
 };
 addFitting('herbs','lavenderRunner',671,111,37,85,0,true);
 addFitting('herbs','witchHearth',690,75,50,10,43);
 // The Floo body uses the shared fireplace footprint through the front lip.
 // This follows the witch's hearth when moved in Live Edit.
 const herbs=houses.find(h=>h.key==='herbs');
 const fitting=k=>herbs.furniture.find(f=>f.brinebellPart===k);
 Object.assign(fitting('witchHearth'),{solid:false,h:36,y:witchFire.y-36,artLift:17});
 fitting('mortar').x=herbs.base.x+32;
 // Keep each original detail ID on the first of the individual planters.
 for(const [part,count] of [['herbbeds',4],['herbpots',3]]){
  const item=fitting(part),beds=part==='herbbeds';
  for(let i=0;i<count;i++){
   const f=i?{...item,id:item.id+'-'+i}:item;
   Object.assign(f,{plantIndex:i,w:beds?80:23,h:beds?60:10,artLift:beds?38:31,
    x:herbs.base.x+(beds?335+i%2*110:193+i*36),
    y:herbs.base.y+(beds?108+Math.floor(i/2)*89:236)});
   if(i)herbs.furniture.push(f);
  }
 }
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
 for(const home of houses)fitHarborRoom(home);
 for(const [i,[u,v]] of orchardRoots.entries()){
  const origin=surveyPoint(u,v);
  houses[0].trees.push({id:'apple-'+i,kind:'tree',treeType:'oak',procedural:true,x:origin.x,y:origin.y,rootY:origin.y,size:77+i%4*5,seed:394+i,
   referenceId:'brinebell-detail-018'});
 }
 // Pocket gardens belong to their nearest home so Live Edit can move each planting.
 const pocketSeeds=[[55,202],[77,268],[100,187],[169,214],[184,287],[235,188],[291,173],[363,169],[503,189],[540,208],[564,109],[677,178],[680,238],[743,188],[594,307],[619,305],[741,310],[446,335],[224,337],[822,363],[44,362],[320,36],[545,45],[755,79],[204,199],[211,261],[92,183],[316,87],[540,53],[779,24],[593,230],[719,187],[74,351],[93,403],[739,382],[722,420],[592,407],[956,63],[940,93],[574,91],[31,148],[44,71],[135,46],[68,298],[198,307],[808,75],[91,371],[28,341],[561,307],[791,314],[-70,42],[47,36],[845,12],[880,78],[932,187],[913,203]];
 const placed=[];
 for(const [i,[u,v]] of pocketSeeds.entries()){
  for(let j=0;j<3;j++){
   const shrub=j>0,xoff=j===1?-10:j===2?11:0;
   const p=surveyPoint(u+xoff,v+(shrub?5:0)),pad=shrub?12:21;
   if((i!==24||j!==0)&&!brinebellPlacementClear(p.x,p.y,pad)||placed.some(a=>Math.hypot(p.x-a.x,p.y-a.y)<20)||inRect(retiredHallBenchPlantBox,p.x,p.y,pad))continue;
   if(houses.some(h=>Math.hypot(h.x-p.x,h.y+20-p.y)<65||h.furniture.some(f=>!f.brinebellHouse&&inRect(f,p.x,p.y,pad))))continue;
   const h=houses.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
   h.trees.push({id:'garden-'+i+'-'+j,kind:shrub?'bush':'tree',procedural:!shrub,treeType:i%4?'oak':'maple',seed:5303+i*17+j,size:shrub?43+i%3*6:82+i%4*9,...p,rootY:p.y});
   placed.push(p);
  }
 }
 plantMargins(houses);
 cache.set(design,houses);return houses;
}
export function brinebellPlacementClear(x,y,radius=14,design=null){
 // The railway curves through the western verge before the croft.
 if(y>-5100&&y<-4550&&Math.abs(x-(14936+.24*(y+4864)))<52+radius)return false;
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
   for(const tree of house.trees)if(!tree.harborPlant)add(tree,{x:tree.x-13,y:tree.rootY-13,w:26,h:26},'tree');
  }
  collisionBuckets.set(design,buckets);
 }
 return buckets.get(Math.floor(x/bin)+','+Math.floor(y/bin))||[];
}
function itemBlocks(item,x,y,r,from,overFence){
 if(item.destroyed)return false;
 if(item.brinebellPart==='patiofence')return fenceBlocks(brinebellPatioFenceSection(item),x,y,r,overFence,from);
 if(item.brinebellPart==='awning')return [10,item.w-10].some(dx=>Math.abs(item.x+dx-x)<4+r&&Math.abs(item.y+item.h-5-y)<5+r);
 if(item.brinebellPart==='witchHearth')return hearthBlocks({x:item.x+item.w/2,y:item.y+item.h},x,y,r,from);
 return item.solid&&inRect(item,x,y,r);
}
export function brinebellBlocked(design,x,y,r=0,overFence=false,from=null){
 if(!brinebellClearing(x,y)&&!design?.liveEditPlacements)return false;
 if(design?.wildLands&&!design.activeRoom&&brinebellArchRailBlocked(stoneBridgeDeck,x,y,r,overFence,from))return true;
 if(design?.wildLands&&!design.activeRoom&&!design.liveEditPlacements&&r<=indexedPadding){
  for(const {shape,kind} of brinebellCollisionBucket(design,x,y)){
   if(kind==='tree'){
    if(!shape.depleted&&Math.hypot(shape.x-x,shape.rootY-y)<13+r)return true;
   }else if(kind==='item'?itemBlocks(shape,x,y,r,from,overFence):!shape.destroyed&&inRect(shape,x,y,r))return true;
  }
 }else{
  for(const h of brinebellBuildings(design)){
   for(const b of h.walls)if(!b.destroyed&&inRect(b,x,y,r))return true;
   for(const b of h.furniture)if(itemBlocks(b,x,y,r,from,overFence))return true;
   for(const tree of h.trees)if(!tree.harborPlant&&!tree.depleted&&Math.hypot(tree.x-x,tree.rootY-y)<13+r)return true;
  }
 }
 return solidFenceSections.some(f=>fenceBlocks(f,x,y,r,overFence,from));
}

// Build planting drifts once, then give each world independent editable copies.
// Check the entire root cluster against lanes, doors, fixtures and the shore.
let margins;
function plantMargins(houses){
 if(!margins){
  margins=[];
  const borders=[[449,175],[440,193],[535,176],[537,195],[474,211],[501,214],[544,295],[568,302],
   [84,304],[93,309],[176,302],[258,313],[299,317],[311,318],[396,313],[649,309],[683,311],
   [74,407],[78,424],[97,429],[733,408],[713,462],[769,405],[107,141],[794,110],[-70,601],[-80,594]];
  const exterior=[...houses.flatMap(h=>h.furniture.filter(f=>!f.brinebellHouse)),retiredHallBenchPlantBox];
  for(const [i,[u,v]] of borders.entries()){
   const p=surveyPoint(u,v);
   if(!brinebellPlacementClear(p.x,p.y,24)||exterior.some(f=>inRect(f,p.x,p.y,9)))continue;
   margins.push([3,{id:'public-bed-'+i,...p,rootY:p.y,seed:i,kind:['shell_poppy','tide_lavender','amber_bellflower'][i%3],harborPlant:true,size:57}]);
  }
  for(let j=-7;j<54;j++)for(let i=-10;i<76;i++){
   const seed=((i+11)*163+j+9)*127,n=(Math.imul(seed,1597334677)>>>0)/4294967296;
   const u=i*14+Math.sin(seed)*6,v=j*10+n*9+Math.sin(seed*1.73)*4;
   if(u<0&&v<75)continue;
   if(v>432&&u>102&&u<713||v>467&&u>0)continue;
   const p=surveyPoint(u,v);
   if(!brinebellClearing(p.x,p.y)||brinebellSurface(p.x,p.y)!=='grass')continue;
   const band=Math.sin(u/38-v/23)+Math.sin(u/16+v/31);
   if(band<-.45&&n<.8)continue;
   const h=houses.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
   const color=['herbs','inn','marsh','nets'].includes(h.key)?'tide_lavender':
     ['orchard','bakery','cooper','croft','forge'].includes(h.key)?'amber_bellflower':'shell_poppy';
   const dune=u>780&&v<360&&northernCoastMargin(p.x,p.y)<155||u<160&&v>445;
   const roll=(Math.imul(seed,1103515245)>>>0)/4294967296;
   const kind=dune?(roll<.24?'forest_moss_rock_scatter':'short_grass'):n>.95?'forest_moss_rock_scatter':n>.85?'forest_round_shrub_medium':
     band>.2&&n>.45?color:n>.22?'tall_grass':'short_grass';
   if(dune&&n<.66)continue;
   const pad=kind===color?32:19;
   const size=kind==='short_grass'?22+Math.round(roll*18):32+Math.round(roll*24);
   // Leave a dry footprint under every clump, including overhanging foliage.
   const reach=size*.78;
   if([-1,0,1].some(dx=>[-1,0,1].some(dy=>brinebellSurface(p.x+dx*reach,p.y+dy*reach*.6)!=='grass')))continue;
   if(kind===color&&margins.some(([,other])=>other.kind===color&&Math.hypot((p.x-other.x)*.8,p.y-other.y)<48))continue;
   if(!brinebellPlacementClear(p.x,p.y,pad)||exterior.some(f=>inRect(f,p.x,p.y,pad*.7)))continue;
   if(Math.abs(p.x-h.x)<pad+23&&Math.abs(p.y-h.y)<90||Math.hypot(p.x-BRINEBELL_GATE.x,p.y-BRINEBELL_GATE.y)<50)continue;
   margins.push([houses.indexOf(h),{id:'verge-'+i+'-'+j,...p,kind,harborPlant:true,rootY:p.y,seed,tuftSeed:seed,size}]);
  }
 }
 for(const [i,plant] of margins)houses[i].trees.push({...plant});
}
