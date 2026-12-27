import {REEDWATCH_BASIN as area,REEDWATCH_TREES as trees,REEDWATCH_STONES as stones,reedwatchWaterGrid} from '../../reedwatch-layout.mjs';
import {wildLandsSurfaceAt} from '../../wild-lands-world.mjs';
import {drawBayouPlant} from '../../bayou-detail.mjs';
import {box,oval,line,glow,noise,pick,raster} from '../sister-temple/sister-pixels.mjs';

// The bed uses the native shoreline grid. Roots, plants and highlights use
// the finer one-unit prop grid over it.
const cols=area.w/2,rows=area.h/2;
const at=(x,y)=>Math.floor((y-area.y)/2)*cols+Math.floor((x-area.x)/2);
const clamp=x=>Math.max(0,Math.min(1,x));
const wave=(x,y)=>Math.sin(.038*x+.025*y)+.75*Math.sin(.072*y-.018*x)+.45*Math.cos(.092*x+.046*y);
const rough=(x,y)=>4*Math.sin(.099*x+.075*y)+3*Math.cos(.163*y-.135*x);
function trail(x,y){
 const west=x<13177?Math.abs(y-2450+9*Math.sin((x-12992)*.026)+.04*(13170-x)):150;
 const cabin=y>2225&&y<2380?Math.abs(x-13271+(y-2245)*.33+4*Math.sin(y*.074)):150;
 return Math.min(west,cabin+4);
}
function blend(x,y){
 // Fade into the painted road, the railway embankment and the cabin yard.
 const edge=Math.min(x-12955,13943-x,y-2038,2885-y,(x-13525)*.58+y-1960);
 const yard=Math.max(Math.abs(x-13268)-82,y-2208);
 return clamp((Math.min(edge,yard+8)+wave(x,y)*9)/69);
}

function* shoreline(design){
 const water=reedwatchWaterGrid(),dist=new Uint8Array(cols*rows).fill(90);
 // Sample the adjoining northern lake in blocks. Resolve mixed blocks on
 // the native grid so that only the bank needs individual world queries.
 const lake=(u,v)=>{
  const tile=wildLandsSurfaceAt(design,area.x+2*u+1,area.y+2*v+1);
  return tile==='water'?2:tile==='shallow'?1:0;
 };
 for(let j=0;j<168;j+=8){
  yield;
  for(let i=192;i<cols;i+=8){
   const kind=lake(i,j),same=kind===lake(i+7,j)&&kind===lake(i,j+7)&&kind===lake(i+7,j+7);
   for(let v=j;v<j+8;v++)for(let u=i;u<Math.min(cols,i+8);u++){
    const k=v*cols+u;
    if(!water[k])water[k]=same?kind:lake(u,v);
   }
  }
 }
 for(let i=0;i<water.length;i++)if(water[i]===3)water[i]=0;
 // Two passes measure distance to the wet edge on both sides, including
 // little islands, bends and the spaces between the bridge piles.
 for(const dir of [1,-1]){
  for(let v=1;v<rows-1;v++)for(let u=1;u<cols-1;u++){
   if(u===1&&v%48===0)yield;
   const k=dir===1?v*cols+u:water.length-1-(v*cols+u),a=k-dir,b=k-dir*cols;
   if(!!water[k]!==!!water[a]||!!water[k]!==!!water[b])dist[k]=0;
   else dist[k]=Math.min(dist[k],2+Math.min(dist[a],dist[b]),3+Math.min(dist[b+1],dist[b-1]));
  }
 }
 return {water,dist};
}

const paintRamp=hex=>hex.split(' ').map(color=>[0,2,4].map(i=>parseInt(color.slice(i,i+2),16)));
const pool=paintRamp('102d36 143b42 18464a 1c5151 255e57 36715f 4a8066 618a69');
const peat=paintRamp('243e35 324e3b 405e40 4f6b43 607847 748650 899255 9b9d62');
const mud=paintRamp('635c3e 746846 82754d 91815a a08f65');
function* paintBed(c,water,dist){
 const pen=raster(cols,rows),img=pen.createImageData(cols,rows),data=img.data;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  if(i===0&&j%12===0)yield;
  const x=area.x+2*i,y=area.y+2*j,k=j*cols+i;
  const opacity=blend(x,y);
  if(!opacity)continue;
  const n=noise(i,j),d=dist[k],bump=wave(x,y),bit=rough(x,y)*.12+n*.45;
  let color;
  if(water[k]){
   const channel=Math.sin(x*.015+y*.029+Math.sin(x*.043)*.7)+Math.cos(y*.061+x*.008);
   const zone=water[k]===2?1.45:3.54;
   const light=zone+channel*.53+bump*.44+bit*.47+Math.max(0,1-d/19)*2.45;
   color=pool[Math.min(7,Math.max(0,Math.floor(light)))];
   if(d===0)color=pool[1];
  }else{
   const path=trail(x,y)+rough(x,y)*.77;
   const soil=3.9+bump*.82+bit*.72+Math.sin(x*.021-y*.023)-Math.max(0,1-d/21)*2;
   color=peat[Math.max(0,Math.min(7,Math.floor(soil)))];
   if(path<18+n*3)color=mud[Math.min(4,Math.max(0,Math.floor(3.6-path/9+bump*.53+bit)))];
   if(d===0)color=peat[1];
   if(d===2&&n>.28)color=peat[5];
  }
  const p=k*4;
  data[p]=color[0];data[p+1]=color[1];data[p+2]=color[2];
  data[p+3]=Math.round(opacity*(water[k]?244:249));
 }
 pen.putImageData(img,0,0);
 c.drawImage(pen.canvas,area.x,area.y,area.w,area.h);
}

function wetEdge(c,x,y,seed){
 const h=3+pick(5,x,y),w=4+pick(9,y,x);
 box(c,x,y,w,h,'#162f32');
 box(c,x,y,w,h-2,'#384738');
 box(c,x,y-1,w,2,'#627148');
 box(c,x+1,y-2,w-2,2,seed%3?'#859456':'#a1a364');
 box(c,x+1,y+h+1,w-3,1,'#619781a1');
 if(seed%3===0){
  line(c,'#223935',[[x+1,y],[x+2,y+5],[x+6,y+9]],2);
  box(c,x+1,y,1,6,'#837449');box(c,x+3,y+6,2,1,'#675f42');
 }
}
function tread(c,x,y,n){
 const w=7+pick(9,x,n),h=4+pick(4,n,y);
 box(c,x+1,y+1,w-1,h+1,'#353f37');box(c,x,y,w,h,'#4a5444');
 box(c,x+1,y-1,w-2,h,n%3?'#747e63':'#88886b');
 box(c,x+1,y-1,w-4,1,'#acaa82');
 if(n%3)box(c,x+3,y+2,3,1,'#5c6d50');
}
// Keep a small selection of the native seeded plant shapes. Repainting the
// per-pixel polygons for every tuft is costly on an entire lake.
const plantsByKind=new Map();
export function plant(c,kind,x,y,seed){
 const variant=seed%12,key=kind+variant;
 let sprite=plantsByKind.get(key);
 if(!sprite){
  const pen=raster(32,40);
  drawBayouPlant(pen,kind,16,30,variant);
  sprite=pen.canvas;plantsByKind.set(key,sprite);
 }
 c.drawImage(sprite,x-16,y-30);
}
function* plants(c,water,dist){
 for(let y=area.y+16;y<area.y+area.h-14;y+=4){
  if((y-area.y)%32===0)yield;
  for(let x=area.x+12;x<area.x+area.w-16;x+=5){
   const i=at(x,y),n=noise(x,y),k=pick(1000,y,x);
   if(n>blend(x,y))continue;
   if(!water[i]&&water[i+cols]&&n<.84)wetEdge(c,x,y,k);
   if(water[i]){
    if(n<.056)box(c,x,y,3+k%12,1,k%3?'#76b99e50':'#183d4390');
    if(n<.15&&dist[i]<7&&k%4===1)plant(c,k%11<3?'reeds':'sedge',x,y,k);
    continue;
   }
   const path=trail(x,y);
   if(path<18){
    if(n<.17)box(c,x,y,1+k%4,1,k%3?'#b8a372':'#5d5b42');
    continue;
   }
   const thicket=wave(x,y);
   if(n<.034+Math.max(0,thicket)*.10){
    const kind=k%16;
    plant(c,kind===0?'iris':kind<3?'fern':kind===3?'arrowhead':'sedge',x,y,k);
   }else if(n<.27){
    box(c,x,y,2+k%5,1,k%2?'#a6ab6765':'#1f4d3e70');
    if(k%3===0)box(c,x+2,y-2,2,1,'#b3b36c85');
   }
  }
 }
}

export function paintMarshPaths(c){
 // Broken causeway from the bayou road. Leave the centre of the fork bare.
 for(let n=0;n<11;n++){
  const x=13002+n*14,y=2450-9*Math.sin((x-12992)*.026)-.04*(13170-x);
  for(let j=-1;j<=1;j++)if(pick(5,n,j)>0)tread(c,x,y+8*j+pick(4,j,n)-2,n+j);
 }
 for(let n=0;n<10;n++)tread(c,13265-n*4+pick(6,n,5),2252+n*11,n);
}

function lilyBed(c,x,y,r,n,water){
 for(let j=0;j<n;j++){
  const a=j*2.4,d=r*Math.sqrt(j/n);
  const u=Math.round(x+d*Math.cos(a)),v=Math.round(y+.51*d*Math.sin(a));
  if(!water[at(u,v)])continue;
  const seed=pick(1000,u,v);
  if(j%4===0)oval(c,u,v+3,11,4,'#102c357d');
  plant(c,j%4===0?'lily':'duckweed',u,v,seed);
 }
}
function groves(c,water){
 for(const {x,y,size} of trees){
  glow(c,x-9,y-1,size*.69,'#0c272acc',.51);
  glow(c,x,y,size*.36,'#111c28c9',.36);
  for(let j=0;j<28;j++){
   const u=x+Math.round(Math.cos(j*2.4)*(14+j%20)),v=y+Math.round(Math.sin(j*2.4)*(8+j%16));
   if(water[at(u,v)])plant(c,j%4?'duckweed':'reeds',u,v,j);
   else plant(c,j%4?'sedge':'fern',u,v,j);
  }
  for(let j=0;j<42;j++){
   const v=y+13+pick(48,j,x),u=x+pick(35,j,y)-17;
   if(water[at(u,v)])box(c,u,v,3+pick(14,v,j),1+j%2,j%4?'#142e3499':'#528b68aa');
  }
 }
 for(const p of stones)glow(c,p.x,p.y,34,'#0c2229da',.42);
 for(const [x,y,r,n] of [
  [13046,2370,31,16],[13080,2326,32,12],[13195,2301,35,13],[13086,2550,27,19],
  [13173,2542,34,18],[13123,2649,27,14],[13211,2574,36,24],[13294,2517,44,19],
  [13345,2561,25,12],[13353,2697,52,29],[13420,2732,44,18],[13472,2666,54,31],
  [13526,2761,30,17],[13527,2559,18,9],[13626,2628,30,11],[13662,2679,30,19],
  [13712,2576,53,25],[13680,2506,20,11],[13791,2433,44,22],[13827,2546,46,23],
  [13712,2200,49,31],[13806,2277,45,22],[13513,2184,60,26],[13545,2248,38,16],
  [13436,2285,48,24],[13335,2342,41,19],[13474,2426,28,14],
 ])lilyBed(c,x,y,r,n,water);
}
export function* paintWetland(c,design){
 const {water,dist}=yield* shoreline(design);
 yield* paintBed(c,water,dist);
 yield* plants(c,water,dist);
 yield;
 groves(c,water);
}
