import {carriageProgress} from './museum-rescue.mjs';
import {COURT,ROOF} from './museum-plan.mjs';
import {drawCastleRunner,drawCastleWindingStair,drawCastleFlagstones} from './wild-castle-interior-art.mjs';
import {armillary,chartDesk,nightWindow,hangingBanner} from './hogwarts-astronomy-tower-art.mjs';
import {drawMuseumArch,drawGalleryLantern} from './museum-gallery-art.mjs';
import {paintInteriorMaterial} from './interior-materials.mjs';
import {drawRefinedFurniture} from './furniture-art.mjs';
import {streetLamp} from './diagon-street-lights.mjs';
import {drawAlleyCargoCrate} from './alley-perimeter-art.mjs';
import {drawGreyhavenFixture} from './wild-castle-furniture-stacks.mjs';
import {drawCostumeDisplay} from './case-characters.mjs';
import {rect as b,oval as o,line as l,glow,star,wheel} from './case-pixels.mjs';

const cache=new Map(),gold='#ebbd65',ink='#161528',light='#fff2be';
function at(c,x,y,draw){
 c.save();c.translate(x,y);draw();c.restore();
}
function skyline(c){
 const sky=c.createLinearGradient(0,0,0,420);
 sky.addColorStop(0,'#10162e');sky.addColorStop(.58,'#514474');sky.addColorStop(1,'#bd7669');
 b(c,0,0,880,580,sky);
 for(let i=1;i<215;i++)b(c,i*317%880,i*i*17%262,1+i%2,1,'#dfd7fcad');
 glow(c,650,81,100,'#ffda9399');
 o(c,650,81,34,34,'#ffe9b9');
 for(let i=0;i<3;i++)for(let x=-32;x<880;x+=31+i*14){
  const y=232+91*i+Math.floor(Math.cos(x*17)*66),w=31+i*14,tone=['#504068','#302e50','#181c36'][i];
  b(c,x,y,w,580-y,tone);
  b(c,x+4,y-7,w-8,7,tone);b(c,x+6,y-18,5,14,tone);
  for(let j=0;j<w-8;j+=10)for(let z=9;z<154;z+=17)
   if(Math.sin(j+x*z)>.4)b(c,x+j+5,y+z,4,7,'#ffe29874');
 }
}
import {drawBush} from './forest.mjs';
function garden(c,room){
 b(c,0,0,880,580,'#19343a');
 for(let i=0;i<6500;i++)b(c,i*419%880,(i*37+Math.floor(i/29)*21)%580,3,2,i%2?'#23524b':'#122f35');
 for(let x=20;x<870;x+=34)for(const y of [542,574,103])hedge(c,x,y+(x%7));
 for(let y=134;y<535;y+=27)for(const x of [36,852])hedge(c,x,y);
 for(const f of room.walk)b(c,f.x-5,f.y-5,f.w+10,f.h+10,'#9b8b68');
 c.save();c.beginPath();for(const f of room.walk)c.rect(f.x,f.y,f.w,f.h);c.clip();
 drawCastleFlagstones(c,74,110,736,390);
 for(const [x,y,w,h] of [[117,305,166,155],[596,305,165,155],[181,459,510,34]]){
  b(c,x,y,w,h,'#305441');
  for(let i=0;i<w*h/19;i++){
   const u=x+i*97%w,v=y+(i*37+Math.floor(i/17)*7)%h;
   b(c,u,v,3,2,i%2?'#47704c':'#264937');
   if(i%29===0)b(c,u+2,v-2,2,2,'#f6c77a');
  }
 }
 for(let y=314;y<452;y+=28)for(const x of [118,760])hedge(c,x,y);
 for(let x=143;x<272;x+=28)hedge(c,x,452);
 b(c,70,100,750,400,'#20405c52');
 drawCastleRunner(c,{x:393,y:128,w:86,h:135,kind:'runner'});
 c.restore();
 paintInteriorMaterial(c,{x:85,y:23,w:710,h:96},'masonry');
 for(let x=123;x<794;x+=78)at(c,x,113,()=>nightWindow(c,x%3));
 for(const x of [102,277,350,514,593,774])drawGalleryLantern(c,x,94);
 for(const x of [117,149,181,213,245,277,309,547,579,611,643,675,707,739])hedge(c,x,163);
 for(const x of [132,163,711,744])hedge(c,x,486);
 for(const x of [100,742])hedge(c,x,424);
 at(c,431,148,()=>{c.scale(2,2);drawMuseumArch(c,0,0);});
}
function hedge(c,x,y){
 drawBush(c,{x,y,rootY:y,size:43},0);
 for(let i=0;i<7;i++){
  const u=x+i*13%34-16,v=y-9-i*17%21;
  b(c,u,v,4,3,'#a74964');b(c,u+1,v-1,2,2,'#ffb29f');
 }
}
function raster(room,edges){
 if(cache.has(room.layer))return cache.get(room.layer);
 const canvas=document.createElement('canvas');canvas.width=880;canvas.height=580;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 if(room.layer===COURT)garden(c,room);
 else{
  const roof=room.layer===ROOF;
  if(roof)skyline(c);else b(c,0,0,880,580,ink);
  for(const f of room.walk)paintInteriorMaterial(c,{...f,y:f.y+13},'masonry');
  for(const f of room.walk){
   if(roof)drawCastleFlagstones(c,f.x,f.y,f.w,f.h);
   else paintInteriorMaterial(c,f,'wood');
  }
  for(const {x,y,length} of edges.north){
   const h=roof?14:y>150?17:68;
   paintInteriorMaterial(c,{x,y:y-h,w:length,h},'masonry');
   b(c,x,y-h,length,2,'#c2a484');b(c,x,y,length,5,'#160f304d');
  }
  for(const {x,y,length} of edges.south)b(c,x,y,length,3,'#bd9b68');
  for(const {x,y,length,right} of edges.sides)b(c,x+(right?-3:0),y,3,length,'#917960');
  if(roof){
   for(const x of [367,512])at(c,x,125,()=>hangingBanner(c));
   drawCastleRunner(c,{x:391,y:109,w:98,h:181,kind:'crest'});
   for(const x of [138,287,588,742])drawGalleryLantern(c,x,214);
  }else{
   for(const x of [115,222,306,440,574,670,763])at(c,x,x===440?78:108,()=>nightWindow(c,1));
   for(const x of [99,325,555,783])drawGalleryLantern(c,x,104);
   drawCastleRunner(c,{x:178,y:381,w:520,h:49,kind:'runner'});
   for(const x of [208,440,666])drawCastleRunner(c,{x:x-55,y:187,w:110,h:109,kind:'arcaneRug'});
  }
 }
 cache.set(room.layer,canvas);return canvas;
}
export function museumBackdrop(c,room,state,t,animator,edges){
 c.drawImage(raster(room,edges),0,0);
 if(room.layer!==ROOF)return;
 const r=state?.rescue;
 for(const dx of [-3,3]){
  l(c,438+dx,140,438+dx,259,ink,3);
  l(c,438,259+dx,655,259+dx,ink,3);
  l(c,655+dx,259,655+dx,322,ink,3);
  l(c,438,259+dx,655,259+dx,gold);
 }
 for(const x of [438,655])wheel(c,x,259,9,r?.brake?0:t,gold);
 if(r?.bell){
  const progress=carriageProgress(r,t);
  const travel=Math.round(194*(1-(1-progress)**2));
  at(c,438+Math.max(0,travel-111),146+Math.min(111,travel),()=>{
   b(c,-15,-2,30,4,ink);
   for(const x of [-10,10])wheel(c,x,2,3,travel/4,gold);
   drawCostumeDisplay(c,animator,room,t,'roof');
  });
 }
}
export function plaque(c,text,y,blue=false){
 c.save();c.font='bold 10px system-ui';c.textAlign='center';
 const w=Math.ceil(c.measureText(text).width/2)+6;
 b(c,-w,y-12,w*2,16,blue?'#85e6ff':gold);b(c,-w+1,y-11,w*2-2,14,blue?'#154a75':ink);
 c.fillStyle=light;c.fillText(text,0,y);c.restore();
}
export function museumSite(c,s,room,state,t){
 const id=s.id.slice(7),r=state?.rescue;
 c.translate(s.x-room.origin.x,s.y-room.origin.y);
 if(s.express){
  if(carriageProgress(r,t)===1)plaque(c,'D - Ride down',-46,true);
  return;
 }
 if(s.to){
  if(id==='outside')drawMuseumArch(c,0,0);
  // Keep the gallery treads clear of the grease clue on the west lip.
  else if(id!=='inside')at(c,id==='up' ? 5 : 0,id==='up' ? -1 : 0,()=>{
   const scale=id==='up' ? .50 : .66;
   c.scale(scale,scale);
   drawCastleWindingStair(c,id==='up'||id==='roof');
  });
  plaque(c,({outside:'A · Garden',inside:'A · Gallery',up:'B · Level 2',down:'B · Level 1',roof:'C · Roof',hatch:'C · Level 2'})[id],-46);
 }else if(id==='plan'){
  o(c,2,0,11,3,'#201e3066');
  b(c,-3,-28,6,28,ink);b(c,-1,-26,2,25,gold);
  b(c,-8,-4,16,5,ink);b(c,-6,-4,12,2,'#ad7651');b(c,-4,-6,8,2,gold);
  plaque(c,'PLAN',-21,true);
 }else if(id==='trail'){
  drawRefinedFurniture(c,{kind:'chest',x:-16,y:-10,w:32,h:16});
  b(c,-7,-22,14,7,ink);b(c,-5,-20,10,4,'#bc8055');
  b(c,-13,-14,26,10,'#8a482d');b(c,-12,-5,24,1,'#dd9956');b(c,-2,-7,4,6,gold);
  if(r?.trail){b(c,12,-4,11,7,light);b(c,15,-3,2,5,'#9a4040');}
  for(let i=1;i<=4;i++)o(c,i*11,-i*3+(i%2)*6,3,2,r?.trail?gold:'#d8e6c4');
 }else if(id==='brake'){
  wheel(c,0,-4,14,r?.brake?0:t*1.8,r?.brake?'#85eed6':gold);
  plaque(c,r?.bell?'Released':r?.brake?'Locked':'Brake',-32);
 }
 if(!(id==='false'&&r?.decoy)&&!(id==='brake'&&r?.bell)&&!r?.[id]&&!s.to&&id!=='plan')star(c,0,-16+Math.sin(t*3)*3,4,light);
}
export function museumProp(c,m,state,t){
 const {kind,x,w,d}=m,r=state?.rescue;
 o(c,0,1,Math.round(w*.55),Math.ceil(d*.48),'#130e224a');
 switch(kind){
 case 'statue':drawGreyhavenFixture(c,{x:-17,y:-23,w:34,h:23},'knight',0);break;
 case 'lamp':streetLamp(c,0,0,'diagon',t);glow(c,0,-23,49,'#ffd17550');break;
 case 'bench':case 'shelf':drawRefinedFurniture(c,{kind:kind==='bench'?'bench':'bookcase',x:-w/2,y:-d/2,w,h:d});break;
 case 'cargo':drawAlleyCargoCrate(c,-w/2,0,w,d);break;
 case 'desk':chartDesk(c);break;
 case 'armillary':armillary(c,false,t);break;
 case 'closet':{
  const real=x<210;
  drawRefinedFurniture(c,{kind:'dresser',x:-26,y:-13,w:52,h:26});
  const open=real?r?.closet:r?.decoy;
  b(c,-24,-48,48,50,ink);
  for(const side of [-1,1]){
   const u=open?(side<0?-33:22):side<0?-22:1,v=open?11:21;
   b(c,u,-47,v,48,'#794632');b(c,u+1,-46,v-2,45,'#bb7950');
   for(const y of [-44,-16]){
    b(c,u+2,y,v-4,y===-44?26:14,'#593028');
    b(c,u+3,y+1,v-6,y===-44?23:11,'#8c503a');
   }
   b(c,u+(side<0?v-6:3),-24,3,4,gold);
  }
  if(open){
   b(c,-20,-43,40,2,'#ad7d4c');
   for(let i=-14;i<=14;i+=7){
    l(c,i,-42,i-5,-36,gold);l(c,i,-42,i+5,-36,gold);b(c,i-5,-36,10,1,gold);
    if(real&&i)b(c,i-3,-35,6,28+i%3,i>0?'#56304e':'#293956');
   }
   glow(c,0,-15,22,'#ffba5766');
   if(!real)wheel(c,Math.round(18*Math.sin(t*4)),-4,4,t*6,gold);
  }
  plaque(c,real?'13':'31',-49);
  if(real&&r?.trail&&!r.closet&&t%2<.55)star(c,16,-18,5,light);
  break;
 }
 case 'mirror':o(c,0,-26,21,31,ink);o(c,0,-26,19,29,gold);o(c,0,-26,16,26,'#51657e');star(c,4,-26+12*Math.sin(t),5,light);break;
 case 'basin':
  for(const [y,rx,ry,color] of [[1,54,29,ink],[-3,52,28,'#948a80'],[-9,52,27,'#dbcaac'],[-10,46,23,'#286278'],[-11,42,21,'#398da0'],[-15,16,9,ink],[-19,15,8,'#ded4bd']])o(c,0,y,rx,ry,color);
  drawGreyhavenFixture(c,{x:-12,y:-36,w:24,h:19},'knight',1);
  for(let i=0;i<32;i++){
   const a=(t+i/16)%1;
   b(c,(i%2?1:-1)*(7+26*a),-46+36*a*a-10*Math.sin(a*3),2,4,i%3?'#b3f6fa':'#65d6ff');
  }break;
 case 'bell':
  for(const x of [-31,26]){b(c,x,-78,7,80,ink);b(c,x+2,-78,3,78,'#996243');}
  b(c,-36,-79,74,8,ink);b(c,-34,-77,70,3,gold);
  c.translate(0,-72);c.rotate(Math.sin(t*3)*(r?.bell ? .28 : .04));
  o(c,0,46,6,7,ink);
  for(let i=0;i<40;i++){
   const half=9+Math.floor(Math.sqrt(i)+i*i/200);
   b(c,-half-2,i,half*2+4,1,ink);b(c,-half,i,half*2,1,i>34?gold:'#ac6936');b(c,-half+4,i,4,1,light);
  }break;
 }
}
