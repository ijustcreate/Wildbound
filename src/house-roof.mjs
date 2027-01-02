import {prefetchHomesteadRoofRasters,bakedHomesteadRoof} from './homestead-roof-rasters.mjs';
import {daylight} from './night-cycle.mjs';
import {roofDamage,drawRoofFragments,clipRoofDamage,paintBrokenEdges} from './house-roof-damage.mjs';
const cache=new Map();let pixels=0;
const MAX_PIXELS=4*1024*1024;
const inside=(f,p)=>!p.room&&p.hp>0&&p.x>=f.x&&p.x<f.x+f.w&&p.y>=f.y&&p.y<f.y+f.h;
function garageExitOccupied(house,floor){
 const bottom=floor.y+floor.h;
 return house.doors?.some(door=>{
  if(door.kind!=='garage'||!door.open||Math.abs(door.y+door.h-bottom)>16||
   door.x<floor.x||door.x+door.w>floor.x+floor.w)return false;
  return house.vehicles?.some(v=>{
   if(v.sink>=1)return false;
   const angle=v.heading||0,s=Math.abs(Math.sin(angle)),c=Math.abs(Math.cos(angle));
   const halfWidth=(c*(v.w||96)+s*(v.h||144))/2,halfLength=(s*(v.w||96)+c*(v.h||144))/2;
   return v.x+halfWidth>door.x&&v.x-halfWidth<door.x+door.w&&
    v.y+halfLength>=door.y&&v.y-halfLength-24<bottom;
  });
 });
}
export function houseRoofSections(g){
 return !g.house||g.house.temple?[]:(g.house.floors||[]).map(f=>({
  floor:f,visible:!(g.players||[]).some(p=>inside(f,p))&&!garageExitOccupied(g.house,f),
 }));
}
function poly(c,points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
export function houseRoofGeometry(f,eave=24){
 const x=f.x-12,y=f.y-12,w=f.w+24,h=f.h+24,rise=Math.min(80,Math.min(w,h)*.24),hip=eave===24?Math.min(w,h)*.22:Math.min(h*.32,Math.max(rise+22,Math.min(w,h)*.22)),cx=x+w/2;
 const nw=[x,y-eave],ne=[x+w,y-eave],se=[x+w,y+h-eave],sw=[x,y+h-eave],a=[cx,y+hip-rise-eave],b=[cx,y+h-hip-rise-eave];
 return {bounds:{x:x-4,y:y-eave-4,w:w+8,h:h+8},perimeter:[nw,ne,se,sw,nw],planes:[[nw,ne,a],[nw,a,b,sw],[a,ne,se,b],[sw,b,se]],ridge:[a,b]};
}
// Split each straight eave at adjoining visible wings. Both render passes
// use these runs so a wire or fascia cannot cross another roof face.
export function visibleRoofGeometry(g){
 const roofs=houseRoofSections(g).filter(s=>s.visible).map(({floor})=>({floor,...houseRoofGeometry(floor,42)}));
 for(const roof of roofs){
  roof.damage=roofDamage(g.house,roof.floor);
  roof.eaves=[];
  for(let i=0;i<4;i++){
   const a=roof.perimeter[i],b=roof.perimeter[i+1],axis=i%2,cross=1-axis;
   let runs=[[Math.min(a[axis],b[axis]),Math.max(a[axis],b[axis])]];
   for(const other of roofs){
    if(other===roof)continue;
    const [lo,,hi]=other.perimeter;
    if(a[cross]<lo[cross]||a[cross]>hi[cross])continue;
    runs=runs.flatMap(([start,end])=>[[start,Math.min(end,lo[axis])],[Math.max(start,hi[axis]),end]])
     .filter(([l,r])=>r>l);
   }
   for(const run of runs)roof.eaves.push(run.map(t=>axis?[a[0],t]:[t,a[1]]));
  }
 }
 return roofs.sort((a,b)=>a.floor.w*a.floor.h-b.floor.w*b.floor.h);
}
// Courses follow the eave. On the two side pitches the tile seams
// climb towards the ridge at the same rise/run as the rafters.
function tiles(c,roof,i){
 const [[left,top],,[right,bottom]]=roof.perimeter;
 const [[cx,ry],[,sy]]=roof.ridge,side=i===1||i===2;
 const run=side?cx-left:i===0?ry-top:bottom-sy;
 const span=side?bottom-top:right-left;
 const rows=Math.max(1,Math.round(run/(side?14:i===0?9:16)));
 const step=run/rows,shift=side?((ry+sy-top-bottom)/2)/run:0;
 if(side)c.transform(0,1,i===1?1:-1,shift,i===1?left:right,top);
 else c.transform(1,0,0,i===0?1:-1,left,i===0?top:bottom);
 for(let row=0;row<rows;row++){
  const y=Math.round(row*step),h=Math.round((row+1)*step)-y;
  for(let x=-(row%2)*13;x<span;x+=26){
   const seed=Math.imul(x+row*311,2654435761)>>>0;
   c.fillStyle=['#fff5bb0b','#172c3011','#14273308','#efefd010'][seed%4];
   c.fillRect(x,y,26,h);
   c.fillStyle='#192e345c';c.fillRect(x,y,26,2);c.fillRect(x,y+2,1,h-2);
   c.fillStyle='#efebc137';c.fillRect(x+1,y+2,24,1);
   if(seed%7===0)c.fillRect(x+3,y+4,6,1);
  }
 }
}
// Cedar gables with leaded attic lights, painted into the cached roof so
// the same damage mask cuts through the trim and the tiles.
function dormers(f,paint){
 if(f.roofColors||f.w<180||f.h<180)return;
 for(const u of f.w>=460?[.23,.5,.77]:[.5])
  paint(Math.round(f.x+f.w*u),f.y+f.h-45,u===.5&&f.w>=300);
}
function attic(c,x,y,wide){
 const r=(a,b,w,h,color)=>{c.fillStyle=color;c.fillRect(x+a,y+b,w,h);};
 const span=wide?46:31;
 for(let i=0;i<15;i++)r(-span+i*2,-35+i*3,span*2,3,'#18253455');
 r(1-span,-35,span*2-2,36,'#322c30');
 for(let j=0;j<5;j++){
  r(4-span,-34+j*6,span*2-8,6,'#925b39');
  r(4-span,-33+j*6,span*2-8,4,'#d49a5d');
 }
 for(let j=0;j<=span;j+=2){
  const v=-35+Math.round((j-span)*.8);
  r(-j-7,v,2*j+14,5,'#282935');
  r(-j-4,v,j+4,3,j%8?'#56817a':'#34545b');
  r(0,v,j+4,3,j%8?'#35505a':'#283941');
  r(-j-5,v,4,3,'#ffda93');r(j+1,v,4,3,'#bb7650');
  r(-1,v,2,3,'#a1b69a');
 }
 const n=wide?5:3;
 r(-n*6-3,-31,n*12+6,25,'#432e2a');
 for(let i=0;i<n;i++)for(let j=0;j<2;j++){
  const a=i*12-n*6+1,b=-29+j*11;
  r(a,b,10,9,'#234356');r(a,b+2,10,7,'#578591');
  r(a+1,b+2,3,4,'#b1d4c3');r(a+4,b+2,2,2,'#8bb5ae');
 }
 r(-span+2,-6,2*span-4,4,'#6e402a');r(-span+2,-6,2*span-4,2,'#f4c582');
 if(!wide){
  r(-21,-4,42,8,'#442f2c');r(-19,-3,38,5,'#ad5a3e');
  for(let j=0;j<7;j++){
   const a=-21+j*6,b=-6-(j*7%5);
   r(a,b,7,6,'#264837');r(a+1,b,4,3,'#71974c');
   if(j%2){r(a,b-2,5,4,'#dd7053');r(a+1,b-2,2,2,'#ffdf89');}
  }
 }
}
function paintRoof(c,geometry){
 const colors=geometry.floor.roofColors||['#223846','#38585c','#507472','#739081'];
 for(const [i,plane]of geometry.planes.entries()){
  poly(c,plane,colors[i]);c.save();c.beginPath();plane.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
  tiles(c,geometry,i);
  c.restore();
 }
 c.strokeStyle='#293d3d';c.lineWidth=3;c.beginPath();for(const [a,b] of geometry.eaves){c.moveTo(...a);c.lineTo(...b);}c.stroke();
 if(geometry.floor.roofColors||geometry.floor.w>=160){
  c.strokeStyle='#352f37';c.lineWidth=7;
  for(let j=0;j<4;j++){c.beginPath();c.moveTo(...geometry.perimeter[j]);c.lineTo(...geometry.ridge[j<2?0:1]);c.stroke();}
 }
 c.strokeStyle='#b2ad8a';c.lineWidth=3;c.beginPath();c.moveTo(...geometry.ridge[0]);c.lineTo(...geometry.ridge[1]);c.stroke();
 c.strokeStyle=geometry.floor.roofColors?'#efd29d':'#81907a';c.lineWidth=geometry.floor.roofColors?3:2;for(const [from,to]of [[geometry.perimeter[0],geometry.ridge[0]],[geometry.perimeter[1],geometry.ridge[0]],[geometry.perimeter[2],geometry.ridge[1]],[geometry.perimeter[3],geometry.ridge[1]]]){c.beginPath();c.moveTo(...from);c.lineTo(...to);c.stroke();}
 dormers(geometry.floor,(x,y,wide)=>attic(c,x,y,wide));
}
export function drawRoofChristmasLights(c,geometry){
 const colors=['#d76350','#e9c575','#71a874','#78aeb3'];let serial=0;
 c.save();c.strokeStyle='#293f37';c.lineWidth=1;
 const edges=geometry.eaves||geometry.perimeter.slice(1).map((b,i)=>[geometry.perimeter[i],b]);
 for(const [a,b] of edges){
  const distance=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.max(1,Math.floor(distance/25));
  c.beginPath();c.moveTo(a[0],a[1]+3);c.lineTo(b[0],b[1]+3);c.stroke();
  for(let i=0;i<count;i++){const t=(i+.5)/count,x=Math.round(a[0]+(b[0]-a[0])*t),y=Math.round(a[1]+(b[1]-a[1])*t+5);c.fillStyle='#263c34';c.fillRect(x,y-3,1,3);c.fillStyle=colors[serial++%4];c.fillRect(x-1,y,3,4);c.fillStyle='#ffe7ac';c.fillRect(x,y,1,1);}
 }c.restore();
}
export function houseRoofCacheStats(){return {surfaces:cache.size,pixels,limit:MAX_PIXELS};}
// World-depth of a roof is its ground-level front wall, not its raised eave.
export const houseRoofDepth=f=>f.y+f.h+.5;
export function houseRoofSubjects(g,visible=()=>true){
 prefetchHomesteadRoofRasters(g.house);
 return visibleRoofGeometry(g).filter(({floor})=>visible({x:floor.x+floor.w/2,y:floor.y+floor.h/2},Math.hypot(floor.w,floor.h)/2+120))
  .map(geometry=>({geometry,depth:houseRoofDepth(geometry.floor)}));
}
export function drawHouseRoofGeometry(c,geometry,lights=false){
 const {floor}=geometry;
 const b=geometry.bounds,key=JSON.stringify([b,geometry.eaves,floor.roofColors]);let entry=cache.get(key);const baked=!entry&&bakedHomesteadRoof(key);
 if(!entry&&!baked&&typeof document!=='undefined'&&b.w*b.h<=MAX_PIXELS){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(b.w);canvas.height=Math.ceil(b.h);const p=canvas.getContext('2d');p.translate(-b.x,-b.y);paintRoof(p,geometry);entry={canvas,pixels:canvas.width*canvas.height};
  while(cache.size&&(cache.size>=8||pixels+entry.pixels>MAX_PIXELS)){const first=cache.keys().next().value;pixels-=cache.get(first).pixels;cache.delete(first);}cache.set(key,entry);pixels+=entry.pixels;
 }
 c.save();clipRoofDamage(c,geometry);c.imageSmoothingEnabled=false;if(entry)c.drawImage(entry.canvas,b.x,b.y);else if(baked)c.drawImage(baked,b.x,b.y);else paintRoof(c,geometry);if(lights)drawRoofChristmasLights(c,geometry);c.restore();
 paintBrokenEdges(c,geometry);
}
export function drawHouseRoofLightGeometry(c,g,geometry){
 c.save();clipRoofDamage(c,geometry);
 drawRoofChristmasLights(c,geometry);
 const dusk=1-daylight(g);
 if(dusk>0){
  c.globalAlpha*=dusk;
  dormers(geometry.floor,(x,y,wide)=>{
   const count=wide?5:3;
   for(let i=0;i<count;i++)for(let row=0;row<2;row++){
    const a=x+i*12-count*6+1,b=y-29+row*11;
    c.fillStyle='#e69a50';c.fillRect(a,b,10,9);
    c.fillStyle='#ffdf8e';c.fillRect(a+1,b+2,8,6);
    c.fillStyle='#fff4bd';c.fillRect(a+2,b+4,5,4);
   }
  });
 }
 c.restore();
}
export function drawHouseRoof(c,g,visible=()=>true,lights=true){
 drawRoofFragments(c,g,true,visible);
 for(const {geometry} of houseRoofSubjects(g,visible))drawHouseRoofGeometry(c,geometry,lights);
}
export function drawHouseRoofLights(c,g,visible=()=>true){
 for(const {geometry} of houseRoofSubjects(g,visible))drawHouseRoofLightGeometry(c,g,geometry);
}
// Exempt visible opaque roof surfaces from the interior exploration mask
// without repainting them above foreground actors. Broken roof holes stay dark.
export function maskHouseRoofFog(c,geometries){
 for(const geometry of geometries){
  c.save();clipRoofDamage(c,geometry);
  poly(c,geometry.perimeter,'#000');
  c.restore();
 }
}
