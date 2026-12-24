import {drawNorthernBeacon} from './northern-beacon-art.mjs';
import {drawSchooner} from './brinebell-schooner.mjs';
import {drawNativeBeachProp} from './beach-props.mjs';
import {drawWaterGlints} from './wild-water-art.mjs';
import {drawMuseumArch,drawGalleryLantern} from './museum-gallery-art.mjs';
import {drawVelvetDrape,drawWovenRug} from './hogwarts-divination-art.mjs';
import {hangingBanner,nightWindow} from './hogwarts-astronomy-tower-art.mjs';
import {drawAlleyCargoCrate} from './alley-perimeter-art.mjs';
import {drawCostumeDisplay} from './case-characters.mjs';
import {paintInteriorMaterial} from './interior-materials.mjs';
import {rect as b,oval,line,star,glow,wheel} from './case-pixels.mjs';
import {revealMotion,falseCue} from './case-circuits.mjs';
import {plaque} from './museum-rooms-art.mjs';

const ink='#201930',gold='#e8b761',mint='#87ffe5';
const masks=new Map();
function at(c,x,y,paint,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);paint();c.restore();
}
export function dressCircuit(c,room){
 if(room.theme==='harbor'){
  const land=new Path2D(),water=new Path2D();
  for(const f of room.walk)land.rect(f.x,f.y,f.w,f.h);
  for(let y=0;y<580;y+=4){
   let start=0;
   for(let x=0;x<=880;x+=4){
    if(x===880||c.isPointInPath(land,x+2,y+2)){
     if(start<x)water.rect(start,y,x-start,4);
     start=x+4;continue;
    }
    const a=Math.sin(x*.04+y*.16)+Math.sin(.13*y-.013*x)+Math.cos(y*.27);
    b(c,x,y,4,4,a<-.6?'#122d41':a>1.4?'#265967':'#1c4354');
    if(a>2.45)b(c,x,y,4,1,'#6c989a');
   }
  }
  masks.set(room.layer,water);
  for(const [x,y] of [[62,127],[813,82],[14,164],[834,131],[69,549],[816,551],[865,481]]){
   drawNativeBeachProp(c,{kind:'rock',coastal:true,x,y,rootY:y,size:83,seed:x});
   drawNativeBeachProp(c,{kind:'beach_grass',coastal:true,x,y,rootY:y-9,size:45,seed:x});
  }
  b(c,0,0,880,580,'#142c4954');
  for(const x of [140,273,609,740]){
   const y=room.walk[0].y+room.walk[0].h;
   b(c,x-5,y,11,18,ink);b(c,x-3,y,4,16,'#956047');b(c,x-10,y+18,22,1,'#89babb');
  }
  if(room.stop===1)at(c,170,116,()=>drawSchooner(c,{x:0,y:0,heading:.14,dock:true},0),.79);
  for(const x of [148,739])glow(c,x,395,77,'#ffbe5342');
 }else{
  const y=room.walk[0].y;
  for(const x of [133,216,292,586,670,745]){
   at(c,x,y,()=>nightWindow(c,x%4));
   if(x===216||x===670)continue;
   drawGalleryLantern(c,x+24,y);
  }
  for(const x of [327,552])at(c,x,room.stop===2?153:145,()=>hangingBanner(c));
  if(room.stop===1)for(const x of [200,670])drawWovenRug(c,x,318,107,104,['#251530','#5d2850','#bb795a','#f1c681']);
  if(room.stop===2){
   for(const x of [206,671])drawWovenRug(c,x,295,82,153,['#162439','#234557','#479c9a','#bbf4ed']);
  }
  if(room.stop===3)for(const x of [196,664]){
   paintInteriorMaterial(c,{x:x-49,y:234,w:98,h:145},'wood');
   for(const dx of [-46,44])for(let j=0;j<145;j+=6)b(c,x+dx,234+j,3,4,gold);
  }
  drawWovenRug(c,440,304,174,76,['#15182d','#383462','#927366','#f7ca72']);
  b(c,0,0,880,580,'#1e143439');
  for(const x of [133,292,586,745])glow(c,x,y,60,'#ffbc6557');

 }
}
function curtains(c,open){
 for(const side of [-1,1]){
  const width=105-70*open;
  drawVelvetDrape(c,side<0?331:549-width,78,width,139,{pinch:open>.5,flip:side===1,shade:1});
 }
 drawVelvetDrape(c,328,72,224,24,{shade:1});
}
export function circuitMotion(c,room,state,t,animator){
 const key=room.beat[0],r=state?.rescue,done=r?.[key+'Done'];
 const p=done?revealMotion(r,t):0,miss=falseCue(room,r,t);
 if(miss){
  const x=room.beat[5]===1?389:491;
  glow(c,x,300,54*miss,'#ff7f5577');
  for(let i=0;i<5;i++)star(c,x+Math.sin(i*5)*23,291-i*10*miss,2,gold);
 }
 const ghost=(x,y,id)=>at(c,x,y,()=>drawCostumeDisplay(c,animator,room,t,id),1.5);
 if(room.theme==='harbor')drawWaterGlints(c,{left:0,top:0,width:880,height:580},masks.get(room.layer),t,true);
 switch(key){
 case 'rope':
  for(const x of [386,491])line(c,x,268,439,210,'#c59466',2);
  for(const side of [-1,1]){
   const x=440+side*(18+41*p)+Math.round(miss*6*Math.sin(t*32));
   drawAlleyCargoCrate(c,x-35,221,70,46);
   at(c,x,203,()=>plaque(c,'47',0));
  }
  if(done){glow(c,440,198,48,'#7dfcec83');wheel(c,440,206,15,t,mint);}
  break;
 case 'wick':
  at(c,440,181,()=>drawNorthernBeacon(c,!done,t),.51);
  if(miss)glow(c,440,60,140*miss,'#ffbb40db');
  if(done)line(c,491,168,543,175,'#be7649',3);
  c.save();c.beginPath();c.rect(543,0,174,184);c.clip();
  if(done){
   const y=253-p*48+Math.sin(t*3)*2;
   line(c,543,175,626,163,'#be7649',3);
   line(c,627,163,631,y-44,'#be7649',3);
   for(let i=0;i<4;i++)oval(c,634,183,14+i*6,1,i%2?mint:'#376473');
   glow(c,633,y-25,57,'#4cffb9a1');ghost(633,y,'diver');
   for(let i=0;i<9;i++)oval(c,612+i*11%45,y-((t*32+11*i)%60),2,2,mint);
  }
  c.restore();break;
 case 'hawser':{
  const x=905-466*(1-(1-p)**2);
  if(miss)line(c,440,253,440+Math.round(100*miss),210-Math.round(92*miss),gold,2);
  if(done){
   line(c,440,253,x,165,'#eac696',2);
   drawSchooner(c,{x,y:161,heading:.06,dock:true},t);
   at(c,x,183,()=>plaque(c,'47  ·  GULLWATCH',0));
  }
  for(let i=0;i<13;i++){
   const u=((i*113+t*24)%1050)-114;
   glow(c,u,100+(i*37)%85,90,'#ccedff44');
  }break;
 }
 case 'chalk':
  drawMuseumArch(c,440,204);
  glow(c,440,165,80,'#fbbc6f73');
  curtains(c,p);
  if(miss)drawVelvetDrape(c,470,89,31,Math.ceil(161*miss),{pinch:true,shade:1});
  break;
 case 'echo':
  for(const side of [-1,1]){
   const x=440+side*56;
   at(c,x,226,()=>drawMuseumArch(c,0,0),1.5);
   glow(c,x,193,59,'#abe6fb77');
   c.save();c.globalAlpha=1-(side===1?p:miss);
   ghost(x,219+4*Math.sin(t*3),side<0?'left':'right');c.restore();
   if(side===-1&&miss)drawVelvetDrape(c,x-42,121,85,111*miss,{shade:1});
   if(side===1&&p>0)drawVelvetDrape(c,x-42,121,85,111*p,{shade:1});
  }
  break;
 case 'pedal':{
  const v=Math.round(-66+178*p);
  c.save();c.beginPath();c.rect(331,58,218,183);c.clip();
  for(const x of [367,511]){line(c,x,52,x,v+82,gold,2);wheel(c,x,78,12,p*7-miss*4,gold);}
  paintInteriorMaterial(c,{x:355,y:v,w:170,h:108},'masonry');
  for(let i=0;i<4;i++){
   const x=370+i*36,y=v+27+i%2*10;
   b(c,x,y,27,41,'#eddaae');b(c,x+4,y+4,19,3,ink);
   for(let j=0;j<5;j++)b(c,x+4,y+12+j*4,12+j%3*3,1,'#997155');
   oval(c,x+19,y+34,4,4,'#993f46');
  }
  c.restore();curtains(c,1);break;
 }
 }
}
export function circuitSite(c,s,room,state,t){
 c.translate(s.x-room.origin.x,s.y-room.origin.y);
 if(s.to){
  if(room.theme==='harbor'){
   for(const x of [-22,18]){
    b(c,x,-36,5,39,ink);b(c,x+1,-34,3,36,'#996440');
    drawGalleryLantern(c,x+2,-33);
   }
   for(let i=0;i<4;i++)b(c,-15,-3-i*6,31,2,'#ffd79d');
  }else drawMuseumArch(c,0,0);
  glow(c,0,-24,35,'#82e8e754');plaque(c,s.letter+' · '+s.sign,-54);return;
 }
 const r=state?.rescue,key=room.beat[0];
 if(s.pet){
  if(key==='pedal'||key==='wick')wheel(c,0,-13,12,r?.[key]?1:t,gold);
  if(key==='rope'||key==='hawser'){
   for(let i=0;i<4;i++){
    oval(c,0,-4-i*4,15,5,gold);oval(c,0,-4-i*4,11,3,'#69462e');
   }
  }
  const active=r?.[key];
  glow(c,0,-7,36,active?'#85ede084':'#ffda7045');
  for(let j=0;j<4;j++){
   const x=j*10-14,y=(j%2)*6-8;
   oval(c,x,y,3,2,active?mint:gold);
   for(let k=-1;k<=1;k++)b(c,x+k*3,y-4,2,2,active?mint:gold);
  }
  if(!active)star(c,0,-16+3*Math.sin(t*4),4,gold);
  return;
 }
 const done=r?.[key+'Done'],correct=room.beat[5]===s.cue;
 wheel(c,0,-7,10,done&&correct?t:0,done&&correct?mint:gold);
 plaque(c,s.label,-26,!!r?.[key]);
}
