import {block as b,shape as p,line as l,casework} from './diagon-shop-brush.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {HOGSMEADE_BUILDINGS,HOGSMEADE_PROPS,HOGSMEADE_LANE,HOGSMEADE_SHACK,hogsmeadeDoor,inHogsmeadeBuilding} from './hogsmeade-layout.mjs';
import {HOGSMEADE_NPCS,hogsmeadeDoors} from './hogsmeade.mjs';
import {lupinNpc} from './remus-lupin.mjs';
import {BOGGART_CABINET,shackBoggartState} from './hogsmeade-boggart.mjs';
import {boggartBunnyPoint,drawBoggartBunny,drawBoggartCabinet,drawBoggartRelease,drawShackTrapdoor} from './hogsmeade-boggart-art.mjs';
import {flooFireTint} from './floo-travel.mjs';
import {drawThreeBroomsticksFacade,drawThreeBroomsticksHearth,drawThreeBroomsticksRoof,drawThreeBroomsticksThreshold,drawThreeBroomsticksWalls,paintThreeBroomsticksFloor,paintThreeBroomsticksProp} from './three-broomsticks-art.mjs';
import {TAROT_WITCH} from './tarot-reading.mjs';
import {drawTavernPatronStool,tavernPatrons,tavernSpeech} from './three-broomsticks-patrons.mjs';
import {speechMouth} from './dialogue-mouth.mjs';

const materials={
 oak:['#3a2c24','#5e4330','#855c3d','#ab8253','#dcc18a'],rust:['#402c2b','#694542','#975d4b','#bc7f63','#e9b586'],
 brass:['#40362b','#645438','#998054','#c4a86c','#f2d89b'],amber:['#3f3029','#70503a','#a26d35','#ca9748','#ffe0a0'],
 moss:['#353832','#535747','#747861','#959578','#c2c2a2'],green:['#303a35','#486051','#618766','#8aa472','#c7dda0'],
 plum:['#3c2f3c','#61465d','#82556f','#ac7790','#d8b2bc'],blue:['#29353f','#405769','#5f7f91','#8dadb6','#c7dad7'],
};
const fronts={
 inn:{wall:'#5c463c',plaster:'#a68a69',trim:'#4b342b',roof:['#40555b','#526c6f','#6b8485'],glass:'#e5b76c',floor:'#8e674a'},
 joke:{wall:'#573e54',plaster:'#a37787',trim:'#432f43',roof:['#424051','#585a70','#746d88'],glass:'#d89899',floor:'#8a6970'},
 shack:{wall:'#484843',plaster:'#797364',trim:'#3f3930',roof:['#414648','#565753','#646764'],glass:'#43565a',floor:'#625a4c'},
};
const lit=(g,site)=>g.players.some(a=>a.hp>0&&!a.room&&inHogsmeadeBuilding(site,a.x,a.y,-2));
const visibleSite=(site,bounds)=>site.x+site.w/2+110>bounds.left&&site.x-site.w/2-110<bounds.right&&site.y+site.h/2+100>bounds.top&&site.y-site.h/2-140<bounds.bottom;
const floorCache=new Map(),roofCache=new Map(),propCache=new Map();
const countertopDepth={
 'butterbeer-tankards':-19.9,'mince-pie-tray':-19.8,'ceramic-plates':37.1,
 'nose-biting-teacup-tray':-23.9,'brass-packet-scales':-23.8,
};

function text(c,value,x,y,tone='#efdab5'){
 drawPixelChatText(c,value,x-pixelChatTextWidth(value)/2,y,tone);
}

function paintFloor(c,z,f){
 if(z.tone==='inn'){paintThreeBroomsticksFloor(c,z);return;}
 const x=z.x-z.w/2,y=z.y-z.h/2;
 b(c,x,y,z.w,z.h,f.floor);
 for(let row=0;row<z.h;row+=9){
  b(c,x,y+row,z.w,1,'#42383366');b(c,x,y+row+1,z.w,1,'#ccaa7b42');
  for(let i=16+row%27;i<z.w-2;i+=29){b(c,x+i,y+row+2,1,Math.min(7,z.h-row-1),'#493f3655');b(c,x+i+3,y+row+5,6+(i%7),1,'#dabc8847');}
 }
 if(z.tone!=='shack'){
  const color=z.tone==='inn'?'#694853':'#553c61';
  b(c,z.x-30,z.y+29,60,40,'#4b3941');b(c,z.x-27,z.y+31,54,35,color);
  for(let i=-18;i<=18;i+=12){b(c,z.x+i-2,z.y+48,5,2,'#b99362');b(c,z.x+i,z.y+46,1,6,'#baa16a');}
  b(c,z.x-25,z.y+34,50,1,'#a07c68');b(c,z.x-25,z.y+62,50,1,'#a07c68');
 }else{
  for(let i=0;i<13;i++){const x=z.x-79+(i*37)%152,y=z.y-61+(i*43)%120;b(c,x,y,6+i%7,2,'#35362f66');}
 }
}

function cachedArt(c,cache,site,rect,paint){
 if(typeof document==='undefined'){paint(c);return;}
 let surface=cache.get(site.id);
 if(!surface){
  surface=document.createElement('canvas');surface.width=rect.w;surface.height=rect.h;
  const pen=surface.getContext('2d');pen.translate(-rect.x,-rect.y);paint(pen);cache.set(site.id,surface);
 }
 c.drawImage(surface,rect.x,rect.y);
}

export function drawHogsmeadeGround(c,g,bounds){
 if(!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return;
 const {left,right,top,bottom}=HOGSMEADE_LANE;
 if(bounds.right<left-20||bounds.left>right+20||bounds.bottom<3920||bounds.top>bottom+20)return;
 p(c,'#b4cbd0',[[left-8,top+17],[left+40,top-4],[right-11,top+2],[right+3,top+27],[right-17,bottom-6],[left+31,bottom-3]]);
 p(c,'#747d77',[[left+5,top+22],[left+41,top+7],[right-17,top+12],[right-7,top+29],[right-24,bottom-14],[left+34,bottom-11]]);
 for(let y=top+20;y<bottom-14;y+=11)for(let x=left+28+(y%9);x<right-16;x+=21){
  if(x<bounds.left-30||x>bounds.right+30)continue;
  const shade=['#858b83','#929a92','#9da49b','#7e8985'][(x+y)%4];
  p(c,shade,[[x,y+2],[x+2,y],[x+16,y],[x+19,y+2],[x+17,y+8],[x+2,y+8]]);b(c,x+3,y+1,12,1,'#c3c9bf66');
 }
 for(const site of HOGSMEADE_BUILDINGS){
  if(!visibleSite(site,bounds))continue;
  const x=site.x-site.w/2,y=site.y-site.h/2,f=fronts[site.tone],door=hogsmeadeDoor(site);
  p(c,'#73828566',[[x-10,y-3],[x+site.w+10,y-3],[x+site.w+14,door.y+9],[x+site.w-10,door.y+17],[x-5,door.y+12]]);
  const path=Math.max(18,top+31-door.y);
  b(c,door.x-23,door.y-2,46,path,'#adbdba');
  for(let i=3;i<path-1;i+=8){b(c,door.x-20,door.y+i,40,6,'#8f9690');b(c,door.x-17,door.y+i,34,1,'#bfc3b6');}
  if(lit(g,site)){
   cachedArt(c,floorCache,site,{x,y,w:site.w,h:site.h},pen=>paintFloor(pen,site,f));
   if(site===HOGSMEADE_SHACK)drawShackTrapdoor(c);
  }
 }
}

function window(c,x,y,w,h,f,boarded){
 b(c,x-w/2-3,y-h-2,w+6,h+5,f.trim);
 b(c,x-w/2,y-h,w,h,boarded?'#394448':f.glass);
 b(c,x-w/2+1,y-h+2,w-3,2,boarded?'#545e5b':'#ffe1aa');
 b(c,x-1,y-h,3,h,f.trim);b(c,x-w/2,y-h*.5,w,2,f.trim);
 b(c,x-w/2-4,y+1,w+8,3,'#d0d9cb');
 if(boarded){l(c,'#40372d',x-w*.64,y-2,x+w*.57,y-h-2,6);l(c,'#857159',x-w*.6,y-3,x+w*.55,y-h-2,4);l(c,'#78674e',x-w*.6,y-h+2,x+w*.6,y-7,4);}
}

function entrance(c,g,z,f){
 const {x,y,half}=hogsmeadeDoor(z),s=hogsmeadeDoors(g,z),open=s.open||s.broken;
 b(c,x-half-3,y-41,half*2+6,43,f.trim);b(c,x-half,y-38,half*2,39,'#292c30');
 if(!open){
  b(c,x-half+2,y-36,half*2-4,36,z.tone==='shack'?'#695843':f.wall);
  for(let i=-10;i<=12;i+=7){b(c,x+i,y-33,1,31,'#493b31');b(c,x+i+1,y-33,1,29,'#a4806466');}
  b(c,x+8,y-19,4,3,'#e1b879');
 }else if(!s.broken){p(c,f.trim,[[x-half,y],[x-half-17,y-7],[x-half-17,y-40],[x-half,y-37]]);l(c,'#bc9564',x-half-13,y-12,x-half-13,y-37,2);}
 b(c,x-half-3,y+1,half*2+6,3,'#b9b5a2');
 if(z.tone==='shack'&&!s.unboarded){
  const colors=['#6b5947','#928066','#705d46'];
  for(let i=0;i<3;i++){
   const y1=y-32+i*10,y2=y1+4-i*3;
   l(c,'#3b352d',x-half-4,y1,x+half+3,y2,8);l(c,colors[i],x-half-3,y1-1,x+half+2,y2-1,5);
   b(c,x-half+1,y1-2,2,2,'#b0a48f');b(c,x+half-3,y2-1,2,2,'#b4a993');
  }
  if(s.boardDamage)l(c,'#3e362c',x-2,y-25,x+4,y-17,2);
 }
 if(s.broken){for(let i=0;i<6;i++)b(c,x-19+(i*11)%40,y+3+(i*5)%9,4+i%4,2,'#75614b');}
}

function facade(c,g,z,f,interior){
 if(z.tone==='inn'){
  if(interior)drawThreeBroomsticksWalls(c,z);
  else {drawThreeBroomsticksFacade(c,z);entrance(c,g,z,f);}
  return;
 }
 const x=z.x-z.w/2,y=z.y-z.h/2,front=z.y+z.h/2;
 if(interior){
  b(c,x,y-39,z.w,40,f.wall);b(c,x+4,y-36,z.w-8,29,f.plaster);
  for(let i=10;i<z.w-2;i+=31)b(c,x+i,y-35,3,34,f.trim);
  b(c,x,y-6,z.w,6,f.trim);b(c,x,y,5,z.h,f.trim);b(c,x+z.w-5,y,5,z.h,f.trim);
  b(c,x,front-4,z.w/2-18,4,f.trim);b(c,z.x+18,front-4,z.w/2-18,4,f.trim);
  return;
 }
 b(c,x,front-54,z.w,55,f.wall);b(c,x+4,front-50,z.w-8,41,f.plaster);
 for(let i=9;i<z.w-1;i+=33)b(c,x+i,front-54,5,51,f.trim);
 // Weathered infill, upright timber edges and grounded sill details.
 if(z.tone==='shack'){
  for(let row=0;row<4;row++)for(let i=0;i<7;i++){
   const u=x+11+i*29+(row%2)*6,v=front-45+row*9;
   if(u<x+z.w-8){b(c,u,v,10+(i*3+row)%9,1,'#554e4566');if((i+row)%3===0)b(c,u+2,v+1,5,1,'#b1a58b66');}
  }
  for(const side of [-1,1]){const u=z.x+side*z.w*.43;l(c,'#3b362e',u-6,front-48,u+side*3,front-5,6);l(c,'#97816a',u-7,front-46,u+side*3-1,front-8,2);}
 }else{
  b(c,x+6,front-48,z.w-12,3,'#d3aaa5');b(c,x+6,front-8,z.w-12,2,'#c49d94');
  for(const side of [-1,1]){const u=z.x+side*z.w*.44;b(c,u-4,front-43,8,37,'#4c354b');b(c,u-3,front-42,2,31,'#ba879e');b(c,u-6,front-10,12,4,'#777a78');}
 }
 b(c,x,front-6,z.w,6,f.trim);
 for(const i of [-1,1])window(c,z.x+i*z.w*.286,front-11,z.tone==='inn'?36:29,24,f,z.tone==='shack');
 const label=z.name.toUpperCase(),width=pixelChatTextWidth(label)+14;
 b(c,z.x-width/2,front-65,width,14,f.trim);b(c,z.x-width/2+2,front-63,width-4,10,f.wall);
 text(c,label,z.x,front-61,z.tone==='shack'?'#c7b599':'#f2d7a9');
 if(z.tone==='joke'){
  b(c,z.x-width/2+3,front-64,width-6,1,'#d0ae83');b(c,z.x-width/2+4,front-52,width-8,1,'#906548');
  for(const side of [-1,1]){const u=z.x+side*27,v=front-31;b(c,u-3,v-1,6,7,'#483b46');b(c,u-2,v,4,5,'#e3b472');b(c,u-1,v+1,2,3,'#ffe3aa');b(c,u-4,v-2,8,1,'#705344');}
 }
 entrance(c,g,z,f);
}

function roof(c,z,f){
 if(z.tone==='inn'){drawThreeBroomsticksRoof(c,z);return;}
 const shack=z.tone==='shack',x=z.x,w=z.w/2+10,front=z.y+z.h/2-61,back=z.y-z.h/2-35,peak=z.y-z.h/2-76;
 const ridge=x+(shack?16:0),foot=x+(shack?10:0),a=x-w,d=x+w;
 const outline=[[a,front],[a+2,back],[ridge,peak],[d-2,back+2],[d,front+3]];
 const L=shack?['#484440','#625751','#75665b','#544944','#8b7661']:['#4c4258','#6c5b76','#88748c','#53445e','#9e839a'];
 const R=shack?['#383b39','#514e45','#6b6053','#45443c','#7f6e58']:['#3d394b','#544961','#6b5b76','#473e56','#826d83'];
 const rand=(i,j)=>((Math.imul(i+93,73856093)^Math.imul(j+51,19349663))>>>0)%997/997;
 p(c,'#26343b',outline);
 p(c,L[1],[[a+4,front-5],[a+6,back+4],[ridge,peak+4],[foot,front-4]]);
 p(c,R[1],[[ridge,peak+4],[d-6,back+5],[d-4,front-1],[foot,front-4]]);
 // Independent slate courses, stepped across the bent roof projection. Each
 // tile is a few native pixels, with staggered joints and a lower overlap lip.
 const shingle=(side,ramp)=>{
  const e=side<0?a+5:d-5,lip=side<0?-3:1;
  c.save();c.beginPath();[[ridge,peak+4],[e,back+4],[e,front-2+lip],[foot,front-3]].forEach(([qx,qy],i)=>i?c.lineTo(qx,qy):c.moveTo(qx,qy));c.closePath();c.clip();
  const rowH=shack?10:9, tileW=shack?17:15;
  for(let row=0,y=peak+3;y<front+5;y+=rowH,row++){
   const u=Math.max(0,Math.min(1,(y-peak)/(front-peak))),center=ridge+(foot-ridge)*u;
   for(let col=0;col<Math.ceil(w/tileW)+2;col++){
    const k=(col-(row%2)*.53)*tileW,xx=Math.round(center+side*k),xx2=xx+side*tileW;
    const slant=side<0?Math.round(2+k*.018):Math.round(2+k*.015);
    const top1=y+Math.round(k/w*slant),top2=y+Math.round((k+tileW)/w*slant);
    const r=rand(row,col+(side<0?11:89)),shade=ramp[r<.1?2:r<.32?3:1];
    p(c,ramp[0],[[xx,top1],[xx2,top2],[xx2,top2+rowH],[xx,top1+rowH]]);
    p(c,shade,[[xx+side,top1+1],[xx2-side,top2+1],[xx2-side,top2+rowH-2],[xx+side,top1+rowH-2]]);
    l(c,ramp[2],xx+side*2,top1+rowH-3,xx2-side*2,top2+rowH-3,1);
    if(r>.77)b(c,Math.min(xx,xx2)+4,top1+4,3+Math.floor(r*3),1,ramp[4]);
   }
  }c.restore();
 };shingle(-1,L);shingle(1,R);
 // Worn ridge flashing, left highlight and cool right drop shadow.
 l(c,'#302d36',ridge,peak+4,foot,front-3,7);l(c,shack?'#756659':'#95839b',ridge-1,peak+5,foot-1,front-5,3);
 // The damaged roof opens into a dark attic, not a painted stain or
 // transparent patch. Jagged slate ends and broken timber reveal the framing.
 if(shack){
  const hx=x+48,hy=back+49;
  const hole=[[hx-27,hy-35],[hx-8,hy-39],[hx-4,hy-31],[hx+15,hy-34],[hx+23,hy-21],[hx+31,hy-16],[hx+24,hy-2],[hx+28,hy+10],[hx+12,hy+12],[hx+10,hy+26],[hx-6,hy+22],[hx-21,hy+26],[hx-18,hy+12],[hx-31,hy+5],[hx-25,hy-9],[hx-34,hy-14]];
  p(c,'#332c27',hole.map(([u,v])=>[u+(u<hx?-3:3),v+(v<hy?-3:3)]));p(c,'#161d21',hole);
  c.save();c.beginPath();hole.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath();c.clip();
  p(c,'#222a2d',[[hx-34,hy-32],[hx+22,hy-35],[hx+29,hy-19],[hx-29,hy+4]]);
  // Under-roof braces cross the opening, with torn tips and warm raw timber.
  for(const q of [-22,1,23]){l(c,'#171715',hx-42,hy+q-6,hx+36,hy+q+1,7);l(c,'#806a50',hx-42,hy+q-8,hx+36,hy+q-1,4);l(c,'#ae9270',hx-34,hy+q-10,hx+24,hy+q-5,1);}
  l(c,'#4c3e30',hx-11,hy-44,hx-4,hy+28,6);l(c,'#9d8462',hx-13,hy-39,hx-6,hy+24,2);
  c.restore();for(const [u,v] of [[-28,-34],[-5,-30],[22,-21],[18,12],[-19,22],[-33,-12]]){b(c,hx+u,hy+v,3,6,'#ae9677');b(c,hx+u+2,hy+v,2,3,'#49392e');}
 }
 // Irregular accumulated snow drifts along each high shoulder. Separate
 // powder, compacted body and blue-gray underside rather than a thin outline.
 const snow=(pts)=>{
  p(c,'#8faab8',pts.map(([u,v])=>[u,v+3]));p(c,'#c8dbe0',pts);
  p(c,'#e7eff0',pts.map(([u,v],i)=>i<Math.ceil(pts.length/2)?[u,v]:[u,v-3]));
 };
 const lx=a+4,rx=d-4;
 snow([[lx,back+2],[lx+13,back-1],[ridge-34,peak+15],[ridge-13,peak+4],[ridge,peak+2],[ridge+8,peak+10],[ridge-5,peak+18],[ridge-18,peak+19],[ridge-28,peak+29],[ridge-43,peak+27],[lx+18,back+15],[lx+7,back+15]]);
 snow([[ridge,peak+2],[ridge+21,peak+10],[ridge+49,peak+19],[rx,back+3],[rx-2,back+15],[rx-16,back+15],[ridge+47,peak+31],[ridge+34,peak+28],[ridge+20,peak+25],[ridge+12,peak+17],[ridge+4,peak+14]]);
 // Drift tongues follow the near slate face, one bank deeper in the lee;
 // snow breaks into little compact patches at the slope rather than a ruler line.
 snow([[ridge-46,peak+23],[ridge-28,peak+18],[ridge-12,peak+17],[ridge-13,peak+32],[ridge-23,peak+34],[ridge-26,peak+43],[ridge-35,peak+39],[ridge-48,peak+41],[ridge-56,peak+35]]);
 const dx=a+23,dy=front-34;
 snow([[dx-9,dy-4],[dx+2,dy-9],[dx+15,dy-7],[dx+23,dy+1],[dx+15,dy+6],[dx+5,dy+3],[dx-3,dy+7],[dx-12,dy+3]]);
 if(!shack){const sx=x+w*.57,sy=front-45;snow([[sx-8,sy-2],[sx+2,sy-6],[sx+10,sy-2],[sx+16,sy+4],[sx+5,sy+9],[sx-3,sy+6]]);}
 // Scattered slab edges at the eave have actual overhang and thin icicles.
 const eave=[];for(let u=a+1,n=0;u<d;u+=10,n++){const j=rand(n,127);eave.push([u,front-8-Math.floor(j*7)]);}eave.push([d-1,front-7]);
 const lower=[...eave].reverse().map(([u,v],i)=>[u,front+Math.round((u-a)/(2*w)*3)+Math.floor(rand(i,157)*3)]);
 snow([...eave,...lower]);
 for(let n=0;n<12;n++){const u=Math.round(a+7+(n+.35)*w*2/12);if(rand(n,48)<.62){const q=3+Math.floor(rand(n,64)*8);p(c,'#98b8c3',[[u-2,front-1],[u+3,front-1],[u+1,front+q]]);b(c,u,front,1,q-1,'#e1edf0');}}
 // Chimney retains familiar site geometry but gains individual stonework,
 // a shadowed opening and an actual soft snow cap.
 const lean=shack?4:0,chimney=x-w*.62;
 p(c,'#554c48',[[chimney-11,back+3],[chimney-10+lean,back-32],[chimney+10+lean,back-32],[chimney+11,back+3]]);
 p(c,shack?'#81715e':'#937a79',[[chimney-9,back],[chimney-8+lean,back-30],[chimney+4+lean,back-30],[chimney+5,back]]);
 for(let i=-27;i<0;i+=7){b(c,chimney-8+lean,back+i,16,1,'#534d48');b(c,chimney-6+lean+(i&3),back+i+1,8,1,'#a39083');}
 b(c,chimney-13+lean,back-35,26,7,'#647781');p(c,'#e3edef',[[chimney-13+lean,back-35],[chimney+13+lean,back-35],[chimney+11+lean,back-30],[chimney-12+lean,back-31]]);
 b(c,chimney-7+lean,back-34,13,2,'#454951');
}

function propPaint(c,prop){
 if(prop.building.tone==='inn'&&paintThreeBroomsticksProp(c,prop))return;
 if(prop.id==='clawed-wardrobe'){drawBoggartCabinet(c);return;}
 const x=prop.x+prop.building.x,y=prop.y+prop.building.y,w=prop.w,h=prop.h,r=materials[prop.palette],left=x-w/2;
 const [edge,shadow,body,lit,shine]=r;
 if(prop.id==='nose-biting-teacup-tray'){
  b(c,left,y-3,w,3,'#3b3740');
  for(const offset of [-7,3]){
   p(c,'#b6c9c5',[[x+offset-4,y-12],[x+offset+4,y-12],[x+offset+3,y-4],[x+offset-3,y-4]]);
   b(c,x+offset+3,y-10,3,4,'#879c9a');b(c,x+offset-3,y-12,7,2,'#373545');
   b(c,x+offset-2,y-10,1,2,'#f1e3bf');b(c,x+offset+1,y-10,1,2,'#f1e3bf');
  }
 }else if(prop.id==='fanged-frisbee-stack'){
  for(let i=0;i<3;i++){
   const at=y-i*4;
   p(c,'#482c32',[[x-11,at-2],[x-5,at-5],[x+6,at-5],[x+11,at-2],[x+7,at+1],[x-7,at+1]]);
   b(c,x-8,at-3,16,2,i===2?'#d58964':'#a05f52');
   for(const dx of [-7,-3,3,7])b(c,x+dx,at,1,2,'#dfc4a0');
  }
 }else if(prop.id==='dungbomb-crates'){
  casework(c,left,y,w,h,6,r);
  for(const offset of [-11,-3,5,11]){
   p(c,'#5d4737',[[x+offset-3,y-18],[x+offset-1,y-24],[x+offset+2,y-24],[x+offset+4,y-19],[x+offset+2,y-17]]);
   b(c,x+offset-1,y-23,2,2,'#a37d5d');
  }
 }else if(prop.id==='wildfire-firework-cabinet'){
  casework(c,left,y,w,h,8,r);b(c,left+5,y-h+9,w-10,h-16,'#463438');
  for(let i=7;i<w-6;i+=8){const color=['#bf6a4f','#b79957','#748e7e'][i%3],top=y-h+7+(i*3)%12;
   p(c,color,[[left+i,top+4],[left+i+3,top],[left+i+5,top+4],[left+i+4,y-8],[left+i+1,y-8]]);
   b(c,left+i+1,top+7,3,2,'#ddbc8b');b(c,left+i+2,y-9,1,5,'#bda27d');
  }
 }else if(prop.id==='frog-spawn-soap-tub'){
  casework(c,left,y,w,h,7,r);
  for(const [u,v] of [[-6,-21],[3,-22],[-1,-17],[7,-18]]){
   b(c,x+u,y+v,5,4,'#a3bd80');b(c,x+u,y+v-1,1,1,'#d7e7b4');b(c,x+u+4,y+v-1,1,1,'#d7e7b4');
  }
 }else if(prop.kind==='brooms'){
  b(c,x-27,y-h-12,54,16,edge);b(c,x-25,y-h-10,50,12,shadow);text(c,'INN',x,y-h-8,shine);
  for(const [i,a] of [-13,0,13].entries()){l(c,shadow,x-a,y-h+3,x+a,y-10,3);l(c,lit,x-a,y-h+3,x+a,y-10,1);p(c,shine,[[x+a-3,y-13],[x+a+3,y-13],[x+a+7,y-4],[x+a-6,y-4]]);b(c,x+a-3,y-10,6,2,body);}
 }else if(prop.kind==='hearth'){
  casework(c,left,y,w,h,5,r);p(c,'#332c29',[[x-13,y],[x-12,y-17],[x-8,y-25],[x+8,y-25],[x+12,y-17],[x+13,y]]);
  p(c,'#e08442',[[x-8,y-3],[x-8,y-10],[x-4,y-8],[x+1,y-20],[x+4,y-10],[x+9,y-14],[x+8,y-3]]);b(c,x-4,y-6,9,3,'#ffd687');
 }else if(prop.kind==='food'||prop.kind==='display'||prop.kind==='bottles'){
  b(c,left,y-3,w,3,edge);
  for(let i=3;i<w-4;i+=6){const rise=prop.kind==='bottles'?8+(i%11)+3:4+(i%5),top=y-rise;
   b(c,left+i,top,5,rise,shadow);b(c,left+i+1,top+1,3,rise-3,body);b(c,left+i+1,top+2,1,Math.max(1,rise-4),shine);
   if(prop.kind==='bottles')b(c,left+i+1,top-2,3,3,lit);else b(c,left+i+4,top+3,2,3,lit);
  }
 }else if(prop.kind==='table'){
  for(const dx of [-w*.33,w*.31]){b(c,x+dx-2,y-11,5,12,edge);b(c,x+dx-1,y-11,2,10,body);}
  p(c,edge,[[left,y-12],[left+3,y-h+4],[x-w*.3,y-h],[x+w*.3,y-h],[left+w-3,y-h+4],[left+w,y-12],[x+w*.29,y-8],[x-w*.29,y-8]]);
  p(c,lit,[[left+3,y-12],[left+5,y-h+5],[x-w*.28,y-h+2],[x+w*.28,y-h+2],[left+w-5,y-h+5],[left+w-3,y-12],[x+w*.27,y-10],[x-w*.27,y-10]]);
  b(c,x-w*.28,y-12,w*.56,1,shine);
 }else if(prop.kind==='bench'){
  b(c,left+3,y-7,4,8,edge);b(c,left+w-8,y-7,4,8,edge);
  b(c,left+3,y-h,w-6,h-4,edge);b(c,left+5,y-h+2,w-10,h-6,body);
  b(c,left+5,y-h+3,w-10,2,shine);
  p(c,lit,[[left+4,y-9],[left+w-4,y-9],[left+w,y-5],[left+w-3,y-3],[left+3,y-3],[left,y-5]]);
  b(c,left+3,y-5,w-6,2,shadow);b(c,left,y-h+3,4,h-5,edge);b(c,left+w-4,y-h+3,4,h-5,edge);
 }else if(prop.id==='butterbeer-keg'){
  p(c,edge,[[x-10,y],[x-13,y-7],[x-12,y-20],[x-7,y-27],[x+7,y-27],[x+12,y-22],[x+13,y-7],[x+9,y]]);
  p(c,body,[[x-9,y-2],[x-11,y-8],[x-10,y-20],[x-6,y-25],[x+6,y-25],[x+10,y-20],[x+10,y-7],[x+8,y-2]]);
  for(const row of [-21,-8]){b(c,x-11,y+row,22,3,edge);b(c,x-10,y+row,14,1,shine);}
  b(c,x-3,y-13,7,3,shine);b(c,x+2,y-11,2,4,shadow);
 }else if(prop.kind==='mirror'||prop.kind==='picture'){
  b(c,left,y-h,w,h,edge);b(c,left+2,y-h+2,w-4,h-4,lit);b(c,left+4,y-h+4,w-8,h-8,body);
  if(prop.kind==='mirror')for(const end of [[-7,-2],[7,-5],[8,-18],[-9,-25]])l(c,shadow,x,y-h*.55,x+end[0],y+end[1],1);
  else{b(c,x-4,y-h*.68,8,10,shine);b(c,x-5,y-h*.41,11,5,shadow);}
 }else if(prop.kind==='scars'||prop.kind==='debris'){
  for(let i=0;i<8;i++){const u=left+2+(i*17)%(w-5),v=y-3-(i*5)%h;l(c,i%2?shadow:lit,u,v,u+3+i%4,v-2,1);}
 }else if(prop.kind==='lamp'){
  b(c,x-2,y-h,4,h,edge);b(c,x-6,y-h+2,12,11,shadow);b(c,x-4,y-h+3,8,8,prop.building.tone==='shack'?body:shine);b(c,x-7,y-3,14,3,body);
 }else if(prop.kind==='fabric'||prop.kind==='rack'){
  b(c,left,y-h,w,3,edge);
  for(let i=3;i<w-4;i+=6){b(c,left+i,y-h+3,4,h-5-i%7,i%3?body:lit);b(c,left+i+1,y-h+4,1,h-9-i%7,shine);}
 }else{
  casework(c,left,y,w,h,Math.max(4,Math.round(h*.28)),r);
  if(['case','cabinet','crate','piano'].includes(prop.kind))for(let i=9;i<w-3;i+=11){b(c,left+i,y-h*.61,1,h*.56,shadow);b(c,left+i+2,y-h*.35,3,2,shine);}
  if(prop.kind==='piano')for(let i=7;i<w-6;i+=3){b(c,left+i,y-11,2,5,shine);if(i%2)b(c,left+i+1,y-13,1,3,edge);}
  if(prop.kind==='bed'){b(c,left+8,y-h+6,w-16,8,shine);b(c,left+5,y-h+16,w-10,19,body);b(c,left+8,y-h+18,w-17,2,lit);}
  if(prop.kind==='cauldron'){b(c,left+4,y-h+3,w-8,5,edge);b(c,left+6,y-h+3,w-12,2,shine);}
 }
}

export function hogsmeadeSubjects(g,visible){
 if(!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return [];
 const result=[];
 for(const site of HOGSMEADE_BUILDINGS){
  if(!visible(site,site.w/2+110))continue;
  const inside=lit(g,site),f=fronts[site.tone],door=hogsmeadeDoor(site);
  if(inside){
   result.push({depth:site.y-site.h/2,paint:c=>facade(c,g,site,f,true)});
   result.push({depth:door.y,paint:c=>{
    if(site.tone==='inn')drawThreeBroomsticksThreshold(c,door.x,door.y,hogsmeadeDoors(g,site).open);
    else entrance(c,g,site,f);
   }});
  }else{
   result.push({depth:door.y,paint:c=>{
    const x=site.x-site.w/2-16,y=site.y-site.h/2-82;
    cachedArt(c,roofCache,site,{x,y,w:site.w+32,h:site.h+85},pen=>roof(pen,site,f));
    facade(c,g,site,f,false);
   }});
  }
  for(const prop of HOGSMEADE_PROPS)if(prop.building===site&&(inside?!prop.outside:prop.outside)){
   if(prop.id==='stone-hearth'){
    const x=site.x+prop.x,y=site.y+prop.y,time=g.time,green=flooFireTint(g,site.id);
    if(visible({x,y},72))result.push({depth:y,paint:c=>drawThreeBroomsticksHearth(c,x,y,time,green)});
    continue;
   }
   const width=prop.w+(prop.outside?78:32),height=prop.h+48;
   const rect={x:site.x+prop.x-Math.ceil(width/2),y:site.y+prop.y-height+19,w:width,h:height};
   result.push({depth:site.y+(countertopDepth[prop.id]??prop.y),paint:c=>cachedArt(c,propCache,prop,rect,pen=>propPaint(pen,prop))});
  }
  if(inside&&site===HOGSMEADE_SHACK)queueShackBoggart(result,g);
  if(inside&&site.tone==='inn')queueTavernPatrons(result,g,visible);
  if(inside)for(const npc of HOGSMEADE_NPCS)if(npc.building===site.id)result.push({depth:npc.y,npc});
 }
 for(const npc of HOGSMEADE_NPCS)if(!npc.building&&visible(npc,75))result.push({depth:npc.y,npc});
 const lupin=lupinNpc(g);
 if(lupin&&visible(lupin,75)&&(!lupin.building||lit(g,HOGSMEADE_BUILDINGS.find(site=>site.id===lupin.building))))result.push({depth:lupin.y,npc:lupin});
 return result.map(o=>({depth:o.depth,hogsmeade:o}));
}

function queueTavernPatrons(result,g,visible){
 const party=g.players.filter(player=>player.hp>0&&!player.room&&!player.trainRide);
 const visitors=tavernPatrons(g),speech=tavernSpeech(g);
 const readerSeat={x:HOGSMEADE_BUILDINGS[0].x-54,y:HOGSMEADE_BUILDINGS[0].y+25};
 result.push({depth:readerSeat.y-1,paint:c=>drawTavernPatronStool(c,readerSeat)});
 for(const base of [...visitors,TAROT_WITCH]){
  const npc=speech?.npc===base?{...base,speechMouth:speechMouth(speech.text,speech.elapsed)}:base;
  if(!visible(npc,64))continue;
  // The reader’s face-up spread is painted on the actual cached tabletop.
  if(!npc.moving&&npc.seat!=='bench'&&npc.seat!=='table-stool'&&npc.seat!=='reader-stool')result.push({depth:npc.y-1,paint:c=>drawTavernPatronStool(c,npc)});
  result.push({depth:npc.y,npc});
  if(speech?.npc===base&&party.some(player=>Math.hypot(player.x-npc.x,player.y-npc.y)<115)){
   result.push({depth:HOGSMEADE_BUILDINGS[0].y+HOGSMEADE_BUILDINGS[0].h/2+2,paint:c=>{const inn=HOGSMEADE_BUILDINGS[0],w=pixelChatTextWidth(speech.text)+12,left=inn.x-inn.w/2+5,right=inn.x+inn.w/2-5,x=Math.round(Math.max(left,Math.min(right-w,npc.x-w/2))),y=Math.round(npc.y-55);c.fillStyle='#302b29ed';c.fillRect(x,y,w,15);c.fillStyle='#b99a6c';c.fillRect(x,y,w,1);c.fillRect(x,y+14,w,1);const pointer=Math.max(x+3,Math.min(x+w-4,Math.round(npc.x)));c.fillRect(pointer-1,y+15,3,2);c.fillRect(pointer,y+17,1,2);text(c,speech.text,x+w/2,y+4,'#f4e4c3');}});
  }
  if(party.some(player=>Math.hypot(player.x-npc.x,player.y-npc.y)<25)){
   result.push({depth:npc.y+.2,paint:c=>text(c,npc.name,npc.x,npc.y-36,'#f1dbb0')});
  }
 }
}

function queueShackBoggart(result,g){
 const state=shackBoggartState(g),now=g.trainTest.time;
 if(!state)return;
 const elapsed=now-state.openedAt;
 if(elapsed>=0&&elapsed<.9)result.push({depth:BOGGART_CABINET.y+.2,paint:c=>drawBoggartRelease(c,elapsed)});
 if(now<state.bunnyUntil){
  const point=boggartBunnyPoint(elapsed);
  result.push({depth:point.y+.1,paint:c=>{
   drawBoggartBunny(c,point,elapsed);text(c,'Boggart',point.x,point.y-27,'#e5c1f0');
  }});
 }
 if(state.activeId===undefined)return;
 const actor=g.enemies.find(e=>e.id===state.activeId&&e.shackBoggart&&e.hp>0);
 if(actor)result.push({depth:actor.y+.2,paint:c=>text(c,actor.name,actor.x,actor.y-(actor.shackBoggart==='spider'?44:actor.boggartSize+6),'#e5c1f0')});
}
