// Authored Frostmere lake, surveyed against both stock rail services and the
// existing jungle-to-Frostmere trail. This single signed shoreline is shared by
// collision, melt depth, scenery, and artwork. It is land while frozen; rail
// water and ordinary surface masks are deliberately unchanged.
const points=[
 [8160,2575],[8230,2360],[8410,2200],[8620,2170],[8770,2020],[9000,2060],
 [9210,2205],[9310,2370],[9470,2500],[9420,2690],[9285,2790],[9340,2900],
 [9140,3040],[8880,3090],[8700,2980],[8540,3020],[8340,2900],[8210,2780],
];
// Ease the more angular survey points into low, naturally scalloped banks.
export const FROSTMERE_FROZEN_LAKE=Object.freeze({
 id:'frostmere-north-lake',name:'Frostmere Lake',x:8790,y:2570,
 shoreWidth:64,outline:Object.freeze(points.flatMap(([x,y],i)=>{
  const [nx,ny]=points[(i+1)%points.length];
  return [Object.freeze([x*.8+nx*.2,y*.8+ny*.2]),Object.freeze([x*.2+nx*.8,y*.2+ny*.8])];
 }))
});
const outline=FROSTMERE_FROZEN_LAKE.outline;
export const FROSTMERE_FROZEN_LAKE_BOUNDS=Object.freeze({
 left:Math.floor(Math.min(...outline.map(p=>p[0])))-20,
 top:Math.floor(Math.min(...outline.map(p=>p[1])))-20,
 right:Math.ceil(Math.max(...outline.map(p=>p[0])))+20,
 bottom:Math.ceil(Math.max(...outline.map(p=>p[1])))+20,
});
const edges=outline.map(([x,y],i)=>{
 const [nx,ny]=outline[(i+1)%outline.length],dx=nx-x,dy=ny-y;
 return {x,y,dx,dy,ny,reciprocal:1/(dx*dx+dy*dy)};
});
// World-space distance from the organic shoreline. Positive is under ice,
// negative is snow on the shore. Keep local irregularity small compared with
// the 64-unit wading shelf (no isolated deep or shallow pockets).
export function frostmereFrozenLakeDepthAt(x,y,pad=96){
 const b=FROSTMERE_FROZEN_LAKE_BOUNDS;
 if(x<b.left-pad||x>b.right+pad||y<b.top-pad||y>b.bottom+pad)return -Infinity;
 let inside=false,nearest=Infinity;
 for(const {x:ax,y:ay,dx,dy,ny,reciprocal} of edges){
  const px=x-ax,py=y-ay;
  if((ay>y)!==(ny>y)&&px<py*dx/dy)inside=!inside;
  const u=Math.max(0,Math.min(1,(px*dx+py*dy)*reciprocal));
  nearest=Math.min(nearest,(px-u*dx)**2+(py-u*dy)**2);
 }
 const scallop=8*Math.sin(x*.013+y*.009)+4*Math.sin(x*.032-y*.027)+2*Math.sin(x*.067+y*.043);
 return (inside?1:-1)*Math.sqrt(nearest)+scallop;
}

