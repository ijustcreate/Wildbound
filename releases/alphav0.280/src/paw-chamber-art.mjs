import {drawNorthernBeacon} from './northern-beacon-art.mjs';
import {drawGalleryLantern} from './museum-gallery-art.mjs';
import {drawVelvetDrape} from './hogwarts-divination-art.mjs';
import {nightWindow} from './hogwarts-astronomy-tower-art.mjs';
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
import armor from '../assets/pixel-recipes/museum-armor-display.pixel.json' with {type:'json'};
import {SCOOBY_PAW_LAYOUT as hub} from './scooby-paw-layout.mjs';
import {rect as b,oval,line,star,glow} from './case-pixels.mjs';

const knight=compilePixelRecipe(armor);
const ink='#171824',gold='#dcac5d',light='#ffe6a1';
const gates=[
 ['MUSEUM','#522d35','#c06835','#ffde90'],
 ['HARBOR','#123556','#26819c','#84faff'],
 ['KEEP','#342351','#8f5aaa','#ffd0fc'],
];
const icons=new Map();
function vignette(c,i){
 // Render the actual museum display, harbor beacon and stage fabrics once.
 if(!icons.has(i)){
  const canvas=document.createElement('canvas');canvas.width=88;canvas.height=122;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.scale(2,2);ctx.translate(22,61);
  if(i===0){
   for(const side of [-1,1])drawVelvetDrape(ctx,side<0?-21:11,-55,10,44,{pinch:true,flip:side>0});
   ctx.translate(0,-10);ctx.scale(.63,.63);drawPixelRecipe(ctx,knight,0);
  }else if(i===1){
   ctx.translate(0,-10);ctx.scale(.124,.124);drawNorthernBeacon(ctx,true,0);
  }else{
   ctx.save();ctx.translate(0,-9);ctx.scale(.63,.63);nightWindow(ctx,2);ctx.restore();
   for(const side of [-1,1])drawVelvetDrape(ctx,side<0?-19:4,-51,15,42,{pinch:true,flip:side>0});
   drawVelvetDrape(ctx,-18,-43,36,8,{shade:1});
   for(let j=-13;j<=13;j+=4)b(ctx,j,-9,2,2,light);
  }
  icons.set(i,canvas);
 }
 c.drawImage(icons.get(i),-22,-61,44,61);
}

export function paintSeal(c,lit,t=0){
 const {x,y}=hub.platform.plan;
 const edge=lit?'#69e0c2':'#c18a4a',shine=lit?'#dcfff0':light;
 for(const [r,h,color] of [[39,31,ink],[38,30,'#805539'],[37,29,gold],[36,28,'#523941'],[34,27,ink],[33,26,lit?'#164148':'#303044']])oval(c,x,y,r,h,color);
 for(let i=0;i<26;i++){
  const a=i*Math.PI/13;
  b(c,x+Math.cos(a)*35-1,y+Math.sin(a)*27-1,2,2,i%2?edge:shine);
 }
 const pad=(dx,dy,w,h)=>{
  oval(c,x+dx,y+dy+1,w+1,h+1,ink);
  oval(c,x+dx,y+dy,w,h,lit?'#298780':'#8a5638');
  oval(c,x+dx,y+dy-1,w,h-1,edge);
  b(c,x+dx-w+2,y+dy-h+2,w,1,shine);
 };
 for(const [u,v] of [[-19,-4],[-7,-13],[7,-13],[19,-4]])pad(u,v,5,7);
 pad(0,8,14,9);
 oval(c,x,y+3,9,6,edge);b(c,x-3,y-2,6,1,shine);
 if(lit){
  glow(c,x,y,46,'#46edcd45');
  for(let j=0;j<4;j++){
   const a=t*.62+j*Math.PI/2;
   star(c,x+Math.cos(a)*37,y+Math.sin(a)*29,2,shine);
  }
 }
}
function plate(c,i,y,open,status,focus){
 const [name,dark,,bright]=gates[i],accent=open?bright:'#c2ad88';
 b(c,-24,y-1,48,12,ink);b(c,-23,y,46,10,focus?light:'#93633f');b(c,-22,y+1,44,8,dark);
 b(c,-22,y+4,1,2,accent);b(c,21,y+4,1,2,accent);
 c.fillStyle=open?light:'#e9d6b5';c.font='bold 7px system-ui';c.textAlign='center';c.textBaseline='alphabetic';
 c.fillText((i+1)+'  '+name,0,y+7.5,37);
 if(!open){
  b(c,-4,-24,8,8,ink);b(c,-3,-23,6,6,gold);b(c,-2,-22,4,5,ink);
  b(c,-6,-19,12,10,ink);b(c,-5,-18,10,8,gold);b(c,-5,-18,10,1,light);b(c,-1,-16,2,4,ink);
 }else if(status==='Solved'){
  oval(c,0,-4,7,6,ink);oval(c,0,-4,6,5,'#276653');
  line(c,-4,-5,-1,-2,light);line(c,-1,-2,4,-7,light);
 }else if(status==='Reward'||status==='Resume'){
  const label=status==='Reward'?'PRIZE':'RESUME';
  b(c,-15,-9,30,9,ink);c.fillStyle=bright;c.fillText(label,0,-2,28);
 }
}
function gate(c,door,i,state,t,arch){
 const {x,y,width,rise}=door.art,r=width/2;
 const [,dark,mid,bright]=gates[i],open=state.open[i],focus=state.near===i||state.next===i;
 c.save();c.translate(x,y);
 if(open)glow(c,0,-16,48,mid+'90');
 c.save();c.beginPath();c.moveTo(-r,0);c.lineTo(-r,-rise);
 c.ellipse(0,-rise,r,r*.82,0,Math.PI,2*Math.PI);c.lineTo(r,0);c.closePath();c.clip();
 b(c,-r,-rise-r,width,rise+r,ink);
 glow(c,0,-21,34,mid+'dd');
 vignette(c,i);
 for(let j=0;j<3;j++){
  b(c,-r, -7+3*j,width,3,dark);b(c,-r,-7+3*j,width,1,open?mid:'#6b6361');
 }
 if(!open){
  b(c,-r,-rise-r,width,rise+r,'#15132480');
  for(let j=-14;j<=14;j+=7){
   b(c,j-1,-60,3,60,'#161925dd');b(c,j,-60,1,60,'#837875');
  }
  for(const v of [-15,-30]){b(c,-r,v,width,3,ink);b(c,-r,v,width,1,'#88716b');}
 }else{
  for(let j=0;j<9;j++){
   const h=(j*13+t*9)%35;
   b(c,-15+j*13%30,-h-3,1,1,j%2?bright:light);
  }
 }
 c.restore();
 arch(c,0,0,rise,width,[ink,dark,'#544652','#83685e','#c49869'],null);
 for(const side of [-1,1]){
  const u=(r+2)*side;
  for(const v of [-rise,-9,-4]){
   b(c,u-4,v,9,3,ink);b(c,u-3,v,7,2,'#9a643b');b(c,u-3,v,7,1,focus?light:gold);
  }
  b(c,u-1,-rise+4,2,rise-15,open?mid:'#624c45');
 }
 plate(c,i,-rise-13,open,state.stages?.[i],focus);
 if(open){
  b(c,-r,0,width,1,bright);
  if(focus)glow(c,0,2,22,mid+'86');
 }
 c.restore();
}
export function chamberLights(c,state,t,arch){
 c.save();
 if(state.ready||state.pawActive)paintSeal(c,true,t);
 for(const [i,door] of hub.doors.entries()){
  gate(c,door,i,state,t,arch);
  if(!state.open[i])continue;
  const {x,y}=door.art,dx=x-614,dy=y-222;
  const bright=gates[i][3];
  for(let j=0;j<4;j++){
   const f=.55+j*.12,u=614+dx*f,v=222+dy*f;
   oval(c,u,v,3,2,ink);b(c,u-1,v-1,3,2,bright);
  }
  if(i===state.next){
   const a=(t*.65)%1,f=.55+a*.42;
   star(c,614+dx*f,222+dy*f,2,light);
   glow(c,614+dx*f,222+dy*f,13,bright+'bb');
  }
 }
 for(const [x,y] of [[521,177],[702,177],[580,148],[640,148]]){
  glow(c,x,y-5,23+Math.sin(t*4+x)*2,'#ffb04172');
  drawGalleryLantern(c,x,y);
 }
 c.restore();
}
