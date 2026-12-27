import {box,cut,oval,glow,pick,raster} from '../sister-temple/sister-pixels.mjs';

// Small luminous flowers amid the native lily beds, kept away from the walking route.
export const marshBlooms=[
 [13052,2389],[13197,2300],[13122,2641],[13172,2518],[13288,2527],
 [13354,2692],[13414,2285],[13486,2668],[13526,2764],[13694,2572],
 [13676,2188],[13784,2400],[13824,2550],
];
const rings=[[13023,2395],[13119,2558],[13213,2552],[13278,2546],[13335,2501],
 [13335,2613],[13401,2679],[13524,2657],[13619,2517],[13694,2538],[13749,2515],
 [13347,2323],[13530,2213],[13752,2226],[13831,2510],[13490,2559]];
const visible=(bounds,x,y)=>x>bounds.left-40&&x<bounds.right+40&&y>bounds.top-40&&y<bounds.bottom+40;
const loop=24;
let petals,halos,waves;
function blossom(c,x,y,s){
 oval(c,x,y+2,7,2,'#102d34');oval(c,x,y+1,6,2,'#397154');
 oval(c,x-2,y,3,1,'#93ad62');
 for(const k of [-1,1]){
  cut(c,'#16544b',[[x,y],[x+k*s,y-3],[x+k*(s+1),y-8],[x,y-5]]);
  cut(c,'#47cc9e',[[x,y],[x+k*(s-1),y-3],[x+k*s,y-6],[x,y-4]]);
  box(c,x+k*(s-2),y-5,2,2,'#a0efa6');
 }
 cut(c,'#90fabe',[[x-3,y-3],[x,y-s-4],[x+3,y-3],[x,y-1]]);
 box(c,x-1,y-6,2,4,'#f0ffd1');box(c,x-2,y-2,5,1,'#5ac489');
}
function sprites(){
 petals=[];halos=[];
 for(let i=0;i<3;i++){
  const plant=raster(60,46),halo=raster(60,46);
  const x=30,y=25;
  glow(plant,x,y-4,16,'#4bec916b');glow(halo,x,y-4,22,'#55ffac8c');
  glow(halo,x,y-4,10,'#69ffbb93');glow(halo,x,y+3,18,'#26f9ac70',.35);
  if(i!==1)blossom(plant,x+(i===0?-10:10),y-3,4);
  blossom(plant,x,y,5+i);
  petals.push(plant.canvas);halos.push(halo.canvas);
 }
 waves=Array.from({length:loop},(_,frame)=>{
  const pen=raster(54,24),phase=frame/loop;
  const r=2+phase*20;
  pen.globalAlpha=Math.sin(phase*Math.PI)**1.4*.72;
  for(let n=0;n<52;n++){
   if((n+frame)%15<4||n>13&&n<18)continue;
   const a=n*Math.PI/26;
   box(pen,26+r*Math.cos(a),12+.36*r*Math.sin(a),2,1,n>27?'#579b89':'#8bc4aa');
  }
  if(frame<10)box(pen,26,11-frame*.4,1,2,'#b0dcb9');
  return pen.canvas;
 });
}

function reflection(c,x,y,frame,amber){
 // Broken, wandering rows below the mill windows and lit wards.
 for(let j=0;j<11;j++){
  const u=x+Math.round(Math.sin(frame*Math.PI/12+j*1.7)*3),v=y+j*2;
  const w=1+pick(7,j,x)+Math.round(2*Math.cos(j+frame*Math.PI/6));
  box(c,u-w,v,2*w,1,amber?'#fdad4757':'#5ce59066');
  if(j%3===0)box(c,u-1,v,3,1,amber?'#ffdc8995':'#b8ffab9b');
 }
}
export function drawMarshWater(c,time,bounds,wards=0){
 if(!waves)sprites();
 const frame=Math.floor(time*8)%loop;
 for(let i=0;i<rings.length;i++){
  const [x,y]=rings[i];
  if(visible(bounds,x,y))c.drawImage(waves[(frame+i*7)%loop],x-27,y-12);
 }
 for(let i=0;i<marshBlooms.length;i++){
  const [x,y]=marshBlooms[i];
  if(visible(bounds,x,y))c.drawImage(petals[i%3],x-30,y-25);
 }
 if(visible(bounds,13470,2559))reflection(c,13471,2551,frame,true);
 if(wards>=1&&visible(bounds,13311,2484))reflection(c,13311,2477,frame,false);
 if(wards>=2&&visible(bounds,13477,2654))reflection(c,13477,2643,frame,false);
}
export function drawMarshLights(c,time,bounds,dark){
 if(dark<.02||!halos)return;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<marshBlooms.length;i++){
  const [x,y]=marshBlooms[i];
  if(!visible(bounds,x,y))continue;
  c.globalAlpha=dark*(.68+.22*Math.sin(time*2+i*5));
  c.drawImage(halos[i%3],x-30,y-25);
  for(let j=0;j<3;j++){
   const a=i*3+j*7+time*.75;
   const u=x+Math.sin(1.7*a)*19,v=y-18+Math.sin(a)*10;
   c.globalAlpha=dark*Math.max(0,Math.cos(a*2));
   if(c.globalAlpha>.1)box(c,u,v,1+j%2,1,'#b0ffa1');
  }
 }
 c.restore();
}
