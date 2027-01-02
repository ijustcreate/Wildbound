import {forestTrailAt} from './hogwarts-forest-layout.mjs';
import {olthoiIslandUnjitteredMargin,olthoiIslandAt,OLTHOI_BEACH_WIDTH} from './olthoi-island-layout.mjs';
import {HOGWARTS_ENTRY_BLUEPRINT,HOGWARTS_PLAN_SCALE} from './hogwarts-coordinates.mjs';

// Keep the original Wild Lands coordinates stable for characters, trains and saves.
export const WILD_NORTH_TOP=-8704;
export const wildLandsTop=d=>d.wildLands&&!d.activeRoom?WILD_NORTH_TOP:0;
export const HOGWARTS_APPROACH=Object.freeze({x:3380,y:-5250});

const northCoasts=[
 // Castle Island follows the west court and greenhouse lawns before curving
 // back to the original rail landing on the south and the crossing on the east.
 [[2260,-6300],[2350,-6575],[2440,-6705],[2640,-6740],[2910,-6750],[3140,-6810],[3430,-6830],
  [3680,-6780],[4130,-6720],[4440,-6745],[4780,-6730],[5110,-6735],[5440,-6680],
  [5700,-6460],[5950,-6200],[6250,-5960],[6610,-5400],[6780,-4720],[6640,-3940],[6180,-3280],
  [5610,-2990],[5230,-3270],[4710,-3430],[4190,-3060],[3700,-2540],[3080,-2280],[2380,-2370],
  [1730,-2680],[1090,-2850],[930,-3400],[1260,-3950],[1450,-4260],[1710,-4410],[1740,-4620],
  [1635,-4740],[1595,-4880],[1608,-5080],[1670,-5250],[1780,-5370],[2040,-5495],[2170,-5675],
  [2190,-5830],[2170,-6010],[2190,-6145]],
 [[11330,-7050],[11820,-7560],[12380,-7760],[12950,-7660],[13580,-7850],[14140,-7700],[14680,-7860],
  [15140,-7530],[15500,-6880],[16090,-6720],[16420,-6090],[16440,-5500],[16960,-5040],[17560,-5090],
  [17880,-4870],[18250,-4600],[18210,-4290],[18000,-4050],[17770,-3920],[17260,-3580],
  [16550,-3580],[15850,-3580],[15350,-3550],[15010,-3650],[14560,-3230],[13960,-2910],[13450,-3220],[13250,-3720],
  [12940,-4230],[13020,-4750],[12500,-5290],[11970,-5360],[11500,-5650],[11240,-6240]],
 [[7750,-4390],[8030,-4840],[8510,-5140],[8970,-4870],[9280,-4320],[9250,-3850],[8840,-3500],
  [8440,-3050],[8000,-3330],[7760,-3840]],
 [[7830,-6820],[8190,-7170],[8590,-7040],[8790,-6650],[8590,-6290],[8190,-6210],[7840,-6470]],
 [[6900,-2770],[7160,-2930],[7460,-2780],[7570,-2520],[7210,-2320],[6880,-2490]],
 [[4920,-2060],[5260,-2210],[5570,-2100],[5710,-1840],[5280,-1710],[5020,-1840]],
];

function roundCoast(points){
 const rounded=points.flatMap(([x,y],i)=>{
  const [nextX,nextY]=points[(i+1)%points.length];
  return [[.8*x+.2*nextX,.8*y+.2*nextY],[.2*x+.8*nextX,.2*y+.8*nextY]];
 });
 return {
  left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),
  top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1])),
  edges:rounded.map(([x,y],i)=>{
   const [nextX,nextY]=rounded[(i+1)%rounded.length],dx=nextX-x,dy=nextY-y;
   return {x,y,dx,dy,nextY,reciprocal:1/(dx*dx+dy*dy)};
  }),
 };
}
const coasts=northCoasts.map(roundCoast);
const hogwartsCoastBounds=coasts[0];
// Only the second authored northern landmass: no castle island, central
// islets, north-desert shore or southern mainland falls in this predicate.
export function northeasternContinentAt(x,y){const c=coasts[1];return x>=c.left-40&&x<=c.right+40&&y>=c.top-40&&y<=c.bottom+40&&northernCoastMargin(x,y)>=-35;}


export function castleIslandShoreRegion(x,y){
 const {left,right,top,bottom}=hogwartsCoastBounds;
 return x>=left-140&&x<=right+140&&y>=top-140&&y<=bottom+80&&!(x>4800&&y>-2280);
}

export function northernCoastMargin(x,y){
 let margin=olthoiIslandUnjitteredMargin(x,y);
 for(const {left,right,top,bottom,edges} of coasts){
  if(x<left-210||x>right+210||y<top-210||y>bottom+210)continue;
  let inside=false,nearest=Infinity;
  for(const {x:ax,y:ay,dx,dy,nextY,reciprocal} of edges){
   const px=x-ax,py=y-ay;
   if((ay>y)!==(nextY>y)&&px<py*dx/dy)inside=!inside;
   const t=Math.max(0,Math.min(1,(px*dx+py*dy)*reciprocal));
   const ox=px-t*dx,oy=py-t*dy;
   nearest=Math.min(nearest,ox*ox+oy*oy);
  }
  margin=Math.max(margin,(inside?1:-1)*Math.sqrt(nearest));
 }
 return margin+18*Math.sin(x*.012+y*.01)+11*Math.sin(x*.047-y*.03)+4*Math.sin(x*.093+y*.073);
}

export function northernSurface(margin){
 return margin>=0?'grass':margin>-112?'shallow':'water';
}

export function northernBeachMargin(x,y,coast=northernCoastMargin(x,y)){
 const width=olthoiIslandAt(x,y,160)?OLTHOI_BEACH_WIDTH:castleIslandShoreRegion(x,y)?103+13*Math.sin(x*.02-y*.026)+7*Math.sin(y*.064):135;
 return width-coast;
}

export function castleIslandSandEdge(x,y){
 return northernBeachMargin(x,y)+7*Math.sin(x*.083-y*.091)+4*Math.sin(x*.149+y*.155);
}

const castleGrassMargins=new Map();
export function castleIslandGrassAt(x,y,pad=0){
 const tx=Math.floor(x/32),ty=Math.floor(y/32),key=tx+ty*1024;
 let margin=castleGrassMargins.get(key);
 if(margin===undefined){
  margin=castleIslandSandEdge(tx*32+16,ty*32+16);
  castleGrassMargins.set(key,margin);
 }
 return Math.abs(margin+pad)<58?castleIslandSandEdge(x,y)<-pad:margin<-pad;
}

// Keep the three tents, fire and both log seats visible on the south bluff.
export function castleBeachCampClearing(x,y,pad=0){
 return Math.abs(x-3888)<110+pad&&Math.abs(y+3026)<104+pad&&
  ((x-3888)/(105+pad))**2+((y+3026)/(92+pad))**2<1;
}

const castleRoad=[
 [HOGWARTS_APPROACH.x,HOGWARTS_APPROACH.y],[3380,-5050],[3560,-4750],[3840,-4540],[3980,-4230],
 [3900,-3900],[3660,-3690],[3290,-3540],[3020,-3280],[2880,-2990],[3030,-2730],[3080,-2420],
];
export function northernRoad(x,y,padding=0){
 if(hogwartsCampusWalkAt(x,y,padding)||forestTrailAt(x,y,padding))return true;
 if(x<2780-padding||x>4080+padding||y<-5320-padding||y>-2340+padding)return false;
 for(let i=1;i<castleRoad.length;i++){
  const [ax,ay]=castleRoad[i-1],[bx,by]=castleRoad[i],dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  const width=48+padding+7*Math.sin(y*.031);
  if((x-ax-t*dx)**2+(y-ay-t*dy)**2<width*width)return true;
 }
 return false;
}

// Exterior plan points share world units with the playable floors.
export function hogwartsCampusPoint(x,y){
 return [(x-HOGWARTS_ENTRY_BLUEPRINT.x)*HOGWARTS_PLAN_SCALE,(y-HOGWARTS_ENTRY_BLUEPRINT.y)*HOGWARTS_PLAN_SCALE];
}
function wing(kind,x1,y1,x2,y2,h){
 const [x,y]=hogwartsCampusPoint(x1,y1);
 return {kind,x,y,w:(x2-x1)*HOGWARTS_PLAN_SCALE,d:(y2-y1)*HOGWARTS_PLAN_SCALE,h};
}
function tower(x,y,r,h,kind){
 const [px,py]=hogwartsCampusPoint(x,y);
 return {x:px,y:py,r:r*HOGWARTS_PLAN_SCALE,h,kind};
}
function fixture(kind,x,y,r,scale,variant){
 const [px,py]=hogwartsCampusPoint(x,y);
 return {id:`${kind}:${x}:${y}`,kind,x:px,y:py,r,scale,variant};
}

export const HOGWARTS_WINGS=Object.freeze([
 wing('library',607,123,890,491,155),
 wing('gallery',394,208,607,292,92),
 wing('gallery',394,292,482,438,84),
 wing('gallery',482,431,605,515,100),
 wing('staff',342,439,495,567,105),
 wing('clock',155,752,222,896,106),
 wing('training',267,679,533,934,112),
 wing('hall',604,492,911,619,130),
 wing('entrance',650,611,848,669,108),
 wing('stores',1117,1047,1232,1123,62),
 ...[[609,37,739,95],[761,37,891,95],[902,135,955,270],[977,135,1031,270],
  [901,290,956,422],[977,291,1030,423]].map(bounds=>wing('glasshouse',...bounds,32)),
]);
const boatWing=HOGWARTS_WINGS.find(w=>w.kind==='stores');
const clockWing=HOGWARTS_WINGS.find(w=>w.kind==='clock');
export const CAMPUS_SIDE_DOORS=[
 {id:'boathouse-exit',name:'Boathouse',x:boatWing.x+boatWing.w/2,y:boatWing.y+boatWing.d,dx:0,dy:1},
 {id:'clock-exit',name:'Clock Tower',x:clockWing.x,y:hogwartsCampusPoint(155,831)[1],dx:-1,dy:0},
];
export const HOGWARTS_TOWERS=Object.freeze([
 tower(548,445,31,174),tower(748,490,34,184),tower(187,815,29,160,'clock'),
 tower(264,693,19,102),tower(520,957,29,147),tower(251,492,24,126),
 tower(693,1139,25,115),
]);
export const HOGWARTS_GROUND_PROPS=Object.freeze([
 fixture('fountain',548,369,19),fixture('fountain',90,826,19),
 ...[[514,330],[580,330],[512,409],[583,407],[672,729],[821,731],[650,757],[843,762],
  [901,483],[939,442],[1046,345],[305,406],[52,784],[124,873],[602,971],[859,901]].map(([x,y],i)=>fixture('shrub',x,y,10,.59+i%3*.085,i%4)),
 ...[[712,685],[786,685],[711,728],[786,728],[633,771],[862,768],[78,795],[102,854]].map(([x,y])=>fixture('lantern',x,y,5)),
]);
export const HOGWARTS_ESTATE=Object.freeze({left:1720,top:-6730,right:4590,bottom:-4160});
export const HOGWARTS_COURTYARDS=Object.freeze([
 [[485,306],[606,306],[606,429],[485,429]],[[19,772],[154,772],[154,888],[19,888]],
].map(court=>court.map(([x,y])=>hogwartsCampusPoint(x,y))));

export const HOGWARTS_CAMPUS_WALKS=Object.freeze([
 {width:132,points:[[749,668],[749,717],[755,751],[764,778],[772,809]]},
 {width:55,points:[[772,809],[701,830],[588,823],[540,829]]},
 {width:45,points:[[772,809],[879,841],[948,903],[1016,1003],[1045,1048],[1060,1083],[1074,1113],[1086,1128],[1101,1138],[1121,1144],[1145,1145],[1159,1143],[1168,1138],[1174,1130],[1174,1123]]},
 {width:42,points:[[137,838],[264,831]]},
 // Join the turret to the west wall of the staff wing at ground level.
 {width:35,points:[[350,457],[317,457],[294,461],[251,492]]},
 {width:35,points:[[969,109],[967,452],[938,478],[892,484]]},
 {width:33,points:[[686,95],[686,114],[825,114],[969,109]]},
 {width:34,points:[[520,957],[609,954],[670,955],[710,993],[715,1104]]},
].map(path=>({...path,points:path.points.map(([x,y])=>hogwartsCampusPoint(x,y))})));

export function hogwartsCampusWalkAt(x,y,pad=0){
 if(!hogwartsEstateAt(x,y,pad))return false;
 const px=x-HOGWARTS_APPROACH.x,py=y-HOGWARTS_APPROACH.y;
 return HOGWARTS_CAMPUS_WALKS.some(({width,points})=>points.some(([bx,by],i)=>{
  if(!i)return false;
  const [ax,ay]=points[i-1],dx=bx-ax,dy=by-ay;
  const along=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(px-ax-along*dx,py-ay-along*dy)<width/2+pad;
 }));
}

export function hogwartsEstateAt(x,y,pad=0){
 return x>HOGWARTS_ESTATE.left-pad&&x<HOGWARTS_ESTATE.right+pad&&
  y>HOGWARTS_ESTATE.top-pad&&y<HOGWARTS_ESTATE.bottom+pad;
}

const editedCampusFixtures=new WeakMap();
export const hogwartsCampusFixtures=design=>editedCampusFixtures.get(design)||HOGWARTS_GROUND_PROPS;

function hogwartsCampusStructureBlocked(px,py,radius){
 return HOGWARTS_TOWERS.some(t=>Math.hypot(px-t.x,py-t.y)<t.r+radius)||
  HOGWARTS_WINGS.some(w=>Math.hypot(px-Math.max(w.x,Math.min(w.x+w.w,px)),
   py-Math.max(w.y,Math.min(w.y+w.d,py)))<=radius);
}

export function moveHogwartsCampusFixture(design,id,{x,y}){
 const original=HOGWARTS_GROUND_PROPS.find(item=>item.id===id);
 if(!design||!original||!Number.isFinite(x+y))return false;
 const fixtures=hogwartsCampusFixtures(design),px=x-HOGWARTS_APPROACH.x,py=y-HOGWARTS_APPROACH.y;
 const native=px===original.x&&py===original.y;
 const r=original.r;
 if(!native&&(!hogwartsEstateAt(x,y,-r)||northernCoastMargin(x,y)<r||
  hogwartsCampusWalkAt(x,y,r-12)||hogwartsCampusStructureBlocked(px,py,r)||
  fixtures.some(other=>other.id!==id&&Math.hypot(px-other.x,py-other.y)<r+other.r)))return false;
 editedCampusFixtures.set(design,fixtures.map(item=>item.id===id?native?original:{...item,x:px,y:py}:item));
 return true;
}

export function hogwartsExteriorBlocked(x,y,radius,design){
 if(!hogwartsEstateAt(x,y,radius))return false;
 const px=x-HOGWARTS_APPROACH.x,py=y-HOGWARTS_APPROACH.y;
 return hogwartsCampusStructureBlocked(px,py,radius)||
  hogwartsCampusFixtures(design).some(p=>Math.hypot(px-p.x,py-p.y)<p.r+radius);
}

export function hogwartsExteriorClearsScenery(x,y,pad=0){
 if(!hogwartsEstateAt(x,y,pad))return false;
 const px=x-HOGWARTS_APPROACH.x,py=y-HOGWARTS_APPROACH.y;
 return HOGWARTS_COURTYARDS.some(([[left,top],,[right,bottom]])=>
  px>left-pad&&px<right+pad&&py>top-pad&&py<bottom+pad)||
  hogwartsExteriorBlocked(x,y,pad)||hogwartsCampusWalkAt(x,y,pad);
}
