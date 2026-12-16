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
function paintRoof(c,geometry){
 const colors=geometry.floor.roofColors||['#344a4b','#49615e','#65766a','#778171'];
 for(const [i,plane]of geometry.planes.entries()){
  poly(c,plane,colors[i]);c.save();c.beginPath();plane.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
  tiles(c,geometry,i);
  c.restore();
 }
 c.strokeStyle='#293d3d';c.lineWidth=3;c.beginPath();for(const [a,b] of geometry.eaves){c.moveTo(...a);c.lineTo(...b);}c.stroke();
 if(geometry.floor.roofColors){
  c.strokeStyle='#352f37';c.lineWidth=7;
  for(let j=0;j<4;j++){c.beginPath();c.moveTo(...geometry.perimeter[j]);c.lineTo(...geometry.ridge[j<2?0:1]);c.stroke();}
 }
 c.strokeStyle='#b2ad8a';c.lineWidth=3;c.beginPath();c.moveTo(...geometry.ridge[0]);c.lineTo(...geometry.ridge[1]);c.stroke();
 c.strokeStyle=geometry.floor.roofColors?'#efd29d':'#81907a';c.lineWidth=geometry.floor.roofColors?3:2;for(const [from,to]of [[geometry.perimeter[0],geometry.ridge[0]],[geometry.perimeter[1],geometry.ridge[0]],[geometry.perimeter[2],geometry.ridge[1]],[geometry.perimeter[3],geometry.ridge[1]]]){c.beginPath();c.moveTo(...from);c.lineTo(...to);c.stroke();}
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
export function drawHouseRoof(c,g,visible=()=>true,lights=true){
 drawRoofFragments(c,g,true,visible);
 for(const geometry of visibleRoofGeometry(g)){
  const {floor}=geometry;
  if(!visible({x:floor.x+floor.w/2,y:floor.y+floor.h/2},Math.hypot(floor.w,floor.h)/2+120))continue;
  const b=geometry.bounds,key=JSON.stringify([b,geometry.eaves,floor.roofColors]);let entry=cache.get(key);
  if(!entry&&typeof document!=='undefined'&&b.w*b.h<=MAX_PIXELS){
   const canvas=document.createElement('canvas');canvas.width=Math.ceil(b.w);canvas.height=Math.ceil(b.h);const p=canvas.getContext('2d');p.translate(-b.x,-b.y);paintRoof(p,geometry);entry={canvas,pixels:canvas.width*canvas.height};
   while(cache.size&&(cache.size>=8||pixels+entry.pixels>MAX_PIXELS)){const first=cache.keys().next().value;pixels-=cache.get(first).pixels;cache.delete(first);}cache.set(key,entry);pixels+=entry.pixels;
  }
  c.save();clipRoofDamage(c,geometry);c.imageSmoothingEnabled=false;if(entry)c.drawImage(entry.canvas,b.x,b.y);else paintRoof(c,geometry);if(lights)drawRoofChristmasLights(c,geometry);c.restore();
  paintBrokenEdges(c,geometry);
 }
}
export function drawHouseRoofLights(c,g,visible=()=>true){
 for(const geometry of visibleRoofGeometry(g)){
  const {floor}=geometry;
  if(visible({x:floor.x+floor.w/2,y:floor.y+floor.h/2},Math.hypot(floor.w,floor.h)/2+120)){c.save();clipRoofDamage(c,geometry);drawRoofChristmasLights(c,geometry);c.restore();}
 }
}
