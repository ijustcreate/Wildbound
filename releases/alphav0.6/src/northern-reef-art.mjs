import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawNorthernReefAsset,northernReefBounds,northernReefShelfTop} from './northern-reef-assets.mjs';
import {paintReefCaustic} from './northern-reef-caustics.mjs';

import {NORTHERN_REEF_ORIGIN as origin,NORTHERN_REEF_SCENERY} from './northern-reef-layout.mjs';
const floorSize={w:2200,h:1260};
const water='#1a3e4b';
const basinTones=['#1a3e4b','#1b424e','#214852','#275155','#30565a','#365e5d'];
const pigments=['#244853','#2c5059','#365b5c','#42635f'];
const sand=['#405e5b','#566d62','#6c7a62','#8b8f70'];
const shelves=[
 {at:[190,215],form:[[-190,35],[-155,-58],[-78,-119],[15,-104],[41,-122],[120,-80],[167,-20],[153,47],[86,63],[23,103],[-91,91]],tone:0},
 {at:[519,305],form:[[-140,-18],[-89,-96],[25,-109],[86,-75],[164,-70],[195,-23],[125,24],[114,55],[15,65],[-46,39],[-104,40]],tone:1},
 {at:[919,376],form:[[-230,-17],[-166,-99],[-61,-118],[67,-145],[129,-141],[194,-102],[239,-54],[230,-21],[154,25],[101,19],[60,74],[-37,93],[-102,61],[-152,70]],tone:2},
 {at:[1344,448],form:[[-146,-31],[-113,-97],[-28,-128],[22,-103],[108,-118],[166,-71],[200,-9],[134,35],[68,20],[17,75],[-59,60],[-124,20]],tone:1},
 {at:[1730,478],form:[[-172,-19],[-125,-74],[-71,-87],[-41,-113],[45,-138],[95,-95],[167,-67],[191,-13],[166,23],[91,66],[-36,59],[-98,67]],tone:2},
 {at:[731,726],form:[[-235,-9],[-165,-66],[-37,-50],[16,-80],[98,-87],[168,-48],[204,-6],[172,74],[105,114],[-26,147],[-122,115],[-181,73]],tone:1},
 {at:[1210,866],form:[[-210,-37],[-164,-87],[-89,-125],[-6,-98],[55,-121],[116,-101],[141,-54],[220,-19],[200,63],[152,114],[49,140],[-22,120],[-93,140],[-158,83]],tone:2},
 {at:[1605,955],form:[[-136,-42],[-90,-107],[-5,-102],[76,-152],[128,-98],[181,-66],[200,2],[142,54],[40,49],[-36,82],[-90,34]],tone:1},
 {at:[1980,825],form:[[-145,-12],[-115,-58],[-54,-78],[48,-109],[119,-67],[215,-63],[228,0],[192,57],[37,71],[-54,78],[-97,39]],tone:0},
];

const sandbars=[
 [[345,449],[394,416],[456,421],[532,391],[591,392],[652,413],[671,447],[624,465],[561,471],[491,509],[436,494],[393,502]],
 [[608,552],[650,506],[727,492],[759,479],[813,483],[858,505],[942,515],[978,547],[916,583],[849,576],[799,609],[746,611],[696,596],[665,608]],
 [[496,810],[546,777],[620,761],[677,781],[747,772],[794,798],[845,818],[871,849],[813,876],[737,863],[698,888],[613,877],[562,846]],
 [[981,470],[1034,443],[1085,419],[1160,429],[1261,465],[1322,463],[1425,485],[1477,506],[1456,539],[1370,560],[1297,527],[1217,538],[1150,505],[1057,511]],
 [[897,743],[957,708],[1006,710],[1049,681],[1116,697],[1164,719],[1115,748],[1058,753],[987,781],[933,775]],
 [[1371,771],[1445,736],[1518,743],[1561,709],[1641,737],[1740,736],[1802,768],[1756,799],[1653,832],[1556,822],[1485,848],[1427,823]],
 [[1750,598],[1787,553],[1871,538],[1925,563],[2054,543],[2159,592],[2100,646],[2035,652],[1976,633],[1887,663],[1796,643]],
];

const drifts=[
 [[552,631],[626,608],[667,602],[727,610],[770,628],[810,625],[827,641],[785,665],[731,660],[663,670],[615,651],[554,658]],
 [[865,586],[921,568],[978,574],[1020,572],[1086,585],[1165,578],[1201,600],[1140,617],[1081,625],[1024,611],[963,627],[906,610]],
 [[1117,650],[1187,619],[1252,627],[1307,616],[1380,638],[1439,624],[1491,643],[1528,666],[1467,685],[1415,677],[1369,696],[1294,674],[1235,690],[1179,678]],
 [[1472,583],[1532,553],[1591,556],[1678,581],[1738,572],[1796,593],[1822,619],[1771,635],[1712,625],[1659,646],[1588,624],[1519,622]],
 [[1512,730],[1576,693],[1620,689],[1692,675],[1758,686],[1818,675],[1875,696],[1905,725],[1814,740],[1742,723],[1684,742],[1605,740]],
];

const hollows=[
 [[563,631],[596,561],[695,545],[776,577],[862,593],[908,629],[839,687],[773,707],[682,685],[624,706],[575,670]],
 [[951,632],[1006,608],[1055,634],[1120,621],[1197,654],[1245,697],[1203,746],[1126,754],[1061,710],[1011,721],[948,694]],
 [[1284,573],[1419,535],[1484,553],[1500,573],[1481,608],[1427,618],[1371,599],[1328,610]],
 [[1482,727],[1518,678],[1636,667],[1734,694],[1844,682],[1914,722],[1881,763],[1794,779],[1746,761],[1680,788],[1538,768]],
];

const spots=[
 [391,360,153,95],[686,452,173,95],[915,415,177,114],[1144,500,166,105],
 [1410,512,171,117],[1751,528,163,87],[844,716,181,116],[678,814,149,101],[1118,804,166,95],
 [1461,814,170,94],[1778,844,116,74],
];

const caustics=[
 [385,389,96,53,.36],[602,425,103,59,.52],[795,492,124,68,.79],[979,468,99,52,.58],
 [1087,583,102,59,.71],[1209,634,111,63,.65],[1379,640,126,63,.8],[1519,574,92,52,.66],
 [1618,702,122,83,.54],[1784,570,123,69,.63],[791,715,107,62,.56],[875,813,123,74,.71],
 [1044,773,111,72,.74],[1206,840,120,66,.7],[1420,828,120,63,.66],[1691,855,119,75,.62],
];

const hash=(x,y)=>{
 const value=Math.imul(x,374761393)^Math.imul(y,668265263);
 const mix=Math.imul(value^(value>>>13),1274126177);
 return ((mix^(mix>>>16))>>>0)/4294967296;
};
const polygon=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const overlaps=(bounds,l,t,r,b)=>bounds.left<r&&bounds.right>l&&bounds.top<b&&bounds.bottom>t;
const reefScenery=NORTHERN_REEF_SCENERY.map(asset=>({asset,bounds:northernReefBounds(asset)}));
const mix=(a,b,t)=>a+(b-a)*t;
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const edge=(c,a,b,color,width=1)=>pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,width);

function noise(x,y,seed){
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
 const sx=u*u*(3-2*u),sy=v*v*(3-2*v);
 return mix(mix(hash(a+seed,b),hash(a+seed+1,b),sx),mix(hash(a+seed,b+1),hash(a+seed+1,b+1),sx),sy);
}

function paintBasin(c){
 const {w,h}=floorSize;
 c.fillStyle=water;c.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=7)for(let x=0;x<w;x+=7){
  const edge=Math.min(x,y,w-x,h-y);
  if(edge<8)continue;
  const falloff=Math.min(1,edge/106);
  const gravel=noise(x*.057,y*.085,127),silt=noise(x*.014,y*.022,491);
  const pool=noise(x*.0053,y*.0073,149),ridge=Math.sin(y*.032+Math.sin(x*.019)*1.2+silt*2.8);
  const intensity=(gravel*1.1+silt*1.7+pool*3.2+ridge*.28-1)*falloff;
  const tone=Math.min(basinTones.length-1,Math.max(0,Math.round(intensity)));
  c.fillStyle=basinTones[tone];c.fillRect(x,y,7,7);
  if(gravel>.73&&silt>.52){
   c.fillStyle=basinTones[Math.min(basinTones.length-1,tone+1)];
   c.fillRect(x+1+Math.floor(gravel*3),y+Math.floor(silt*6),1+Math.floor(silt*3),1);
  }
 }
}

function inside(points,x,y){
 let contained=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[i],[bx,by]=points[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)contained=!contained;
 }
 return contained;
}

function naturalEdge(shape,seed){
 return shape.flatMap(([x,y],i)=>{
  const [toX,toY]=shape[(i+1)%shape.length],dx=toX-x,dy=toY-y,length=Math.hypot(dx,dy)||1;
  return [[x,y],...[.32,.67].map((part,j)=>{
   const offset=(hash(seed+i,j)-.5)*16;
   return [x+dx*part+dy/length*offset,y+dy*part-dx/length*offset];
  })];
 });
}

function shell(c,x,y,wide){
 rect(c,x-2,y+2,wide+4,2,'#3b5755');
 polygon(c,[[x,y+2],[x+1,y],[x+wide*.48,y-3],[x+wide-2,y-1],[x+wide,y+1],[x+wide-2,y+3]],'#b0ae8a');
 edge(c,[x+1,y+1],[x+wide*.49,y-2],'#d0c7a1');
 rect(c,x+Math.round(wide*.5),y+1,Math.max(1,wide-5),1,'#887c66');
 rect(c,x+2,y+2,Math.max(1,wide-3),1,'#939783');
}

function spiral(c,x,y,offset){
 polygon(c,[[x-5,y+3],[x-3,y-2],[x+3,y-4],[x+7,y-1],[x+8,y+3],[x+3,y+5],[x-2,y+5]],'#55665d');
 polygon(c,[[x-3,y+1],[x-2,y-2],[x+3,y-3],[x+6,y-1],[x+6,y+3],[x+2,y+3],[x-2,y+2]],offset?'#a8967b':'#b6b294');
 edge(c,[x-2,y],[x+3,y-3],'#d1c6a2');
 rect(c,x+2,y,3,2,'#7d7c66');rect(c,x+3,y,1,1,'#d0c39e');
 rect(c,x+5,y+2,3,1,'#a19d79');
}

function fleckField(c,shape,seed,detail,bright){
 const l=Math.floor(Math.min(...shape.map(p=>p[0]))),t=Math.floor(Math.min(...shape.map(p=>p[1])));
 const r=Math.ceil(Math.max(...shape.map(p=>p[0]))),b=Math.ceil(Math.max(...shape.map(p=>p[1])));
 for(let i=0;i<detail;i++){
  const px=l+Math.round(hash(i,seed+547)*(r-l)),py=t+Math.round(hash(seed+933,i)*(b-t));
  if(!inside(shape,px,py))continue;
  const light=noise(px*.045,py*.063,seed+31);
  if(i%13===0&&light>.34){
   rect(c,px-1,py+1,6,2,'#3d58566c');
   polygon(c,[[px,py],[px+2,py-2],[px+5,py-1],[px+6,py+1],[px+3,py+2]],bright?'#7a886e':'#56726a');
   rect(c,px+2,py-1,2,1,bright?'#a29b7a':'#768a74');
  }else{
   const color=light>.58?(bright?'#a49a776e':'#7891805b'):(bright?'#435b575c':'#1d46516b');
   rect(c,px,py,1+i%6,1+(i%23===0),color);
   if(i%5===0)rect(c,px+i%5+3,py+1,1,1,bright?'#c5b99072':'#73908767');
  }
  if(bright&&i%41===0){
   shell(c,px,py,5+i%4);
   if(i%2===0)spiral(c,px+12,py+3,i%3===0);
   rect(c,px+7,py+4,2,1,'#b0a286');
  }
 }
}

function paintBed(c,contour,seed,bright){
 const shape=naturalEdge(contour,seed*19+173);
 const midX=contour.reduce((sum,p)=>sum+p[0],0)/contour.length;
 const midY=contour.reduce((sum,p)=>sum+p[1],0)/contour.length;
 const core=shape.map(([x,y],i)=>[midX+(x-midX)*.88+(hash(seed,i)-.5)*7,midY+(y-midY)*.7-3]);
 polygon(c,shape,bright?sand[0]:'#315a5b');
 polygon(c,core,bright?sand[seed%2+1]:'#466760');
 const high=core.map(([x,y],i)=>[midX+(x-midX)*.74+7,midY+(y-midY)*.49-5+Math.sin(i*.74)*3]);
 polygon(c,high,bright?'#7b83683d':'#7a8b6a26');
 fleckField(c,shape,seed,bright?360:310,bright);
 const l=Math.min(...core.map(p=>p[0])),r=Math.max(...core.map(p=>p[0]));
 const top=Math.min(...core.map(p=>p[1])),bottom=Math.max(...core.map(p=>p[1]));
 for(let y=top,row=0;y<bottom;y+=3+row%5,row++){
  for(let x=l+hash(seed,row)*15,step=0;x<r;x+=11+hash(seed+89,step)*13,step++){
   const fold=y+Math.sin(x*.065+seed+row*.24)*2.9;
   if(!inside(core,x,fold)||!inside(core,x+8,fold+1)||hash(row+seed,step)>.73)continue;
   const len=4+Math.round(hash(step,row+seed+8)*9);
   edge(c,[x,fold],[x+len,fold+1],bright?'#9e9b754e':'#80938244');
   edge(c,[x+3,fold+2],[x+len-1,fold+3],bright?'#415e5662':'#33565a7a');
  }
 }
}

let floorImage;
function paintSubstrate(c){
 paintBasin(c);
 for(const [seed,shape] of hollows.entries()){
  const form=naturalEdge(shape,seed*31+64);
  polygon(c,form.map(([x,y],i)=>[x+(hash(i,seed)-.5)*16,y+13]),'#1236425d');
  polygon(c,form,'#1a3b496c');
  const rim=form.filter((_,i)=>i%3!==1);
  for(let i=1;i<rim.length;i++){
   const a=rim[i-1],b=rim[i];
   if(i%3!==0)edge(c,[a[0],a[1]+12],[b[0],b[1]+12],'#4d686254',2);
   if(i%4===0)edge(c,[a[0]+4,a[1]+18],[b[0]-4,b[1]+18],'#4866633b');
  }
 }
 for(const [seed,{at:[x,y],form:contour,tone}] of shelves.entries()){
  const form=naturalEdge(contour,seed*13);
  polygon(c,form.map(([dx,dy])=>[x+dx*1.18,y+dy*1.18+18]),'#173743');
  polygon(c,form.map(([dx,dy])=>[x+dx,y+dy]),pigments[tone]);
  polygon(c,form.map(([dx,dy])=>[x-15+dx*.78,y-11+dy*.69]),pigments[tone+1]);
  for(let i=0;i<190;i++){
   const dx=Math.round((hash(i,x)-.5)*470),dy=Math.round((hash(y,i)-.5)*268);
   if(!inside(form,dx,dy))continue;
   c.fillStyle=i%4===0?'#71928549':'#16344560';
   c.fillRect(x+dx,y+dy,2+i%11,1+(i%5===0));
  }
 }
 for(const [index,contour] of drifts.entries())paintBed(c,contour,index+31,false);
 for(const [index,contour] of sandbars.entries())paintBed(c,contour,index,true);
 // Diffuse illumination and suspended sediment soften the long shelf breaks.
 for(const [x,y,rx,ry] of spots){
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  const glow=c.createRadialGradient(0,0,0,0,0,rx);
  glow.addColorStop(0,'#c6d8a72a');glow.addColorStop(.62,'#83c6ac11');glow.addColorStop(1,'#83c6ac00');
  c.fillStyle=glow;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore();
 }
}

function drawShelfCaustic(c,asset,time){
 if(asset.seed%4===1)return;
 const x=asset.x-11*asset.scale,y=asset.y-28*asset.scale;
 const top=northernReefShelfTop(asset);
 c.save();c.beginPath();
 top.forEach(([sx,sy],index)=>index?c.lineTo(sx,sy):c.moveTo(sx,sy));
 c.closePath();c.clip();
 paintReefCaustic(c,{x,y,rx:65*asset.scale,ry:38*asset.scale,seed:asset.seed,strength:.84},time);
 c.restore();
}

export function drawNorthernReefFloor(c,bounds,time){
 if(!floorImage){
  floorImage=typeof OffscreenCanvas==='function'?new OffscreenCanvas(floorSize.w,floorSize.h):document.createElement('canvas');
  floorImage.width=floorSize.w;floorImage.height=floorSize.h;paintSubstrate(floorImage.getContext('2d'));
 }
 c.fillStyle=water;c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
 c.drawImage(floorImage,origin.x,origin.y);
 for(const [index,[sx,sy,rx,ry,strength]] of caustics.entries()){
  const x=sx+origin.x,y=sy+origin.y;
  if(!overlaps(bounds,x-rx,y-ry,x+rx,y+ry))continue;
  paintReefCaustic(c,{x,y,rx,ry,strength,seed:index*5+7},time);
 }
}

export function northernReefSubjects(bounds){
 return reefScenery.filter(({bounds:area})=>overlaps(bounds,area.left,area.top,area.right,area.bottom)).map(({asset})=>asset);
}

export function drawNorthernReefSubject(c,asset,time){
 drawNorthernReefAsset(c,asset,time);
 if(asset.kind==='shelf')drawShelfCaustic(c,asset,time);
}
