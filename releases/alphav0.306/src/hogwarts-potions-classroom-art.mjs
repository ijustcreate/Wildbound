import {POTIONS_CLASSROOM as room} from './hogwarts-potions-classroom.mjs';
import {forestHash as hash} from './forest-landscape.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const ink='#252430',stone=['#393941','#4e4b54','#65646a','#838086'];
const wood=['#3c2c2c','#563d34','#704e3d','#886349','#a67e56'];
const copper=['#582f2c','#844932','#aa6742','#cd8754','#e3af73'];
const iron=['#242b36','#35404b','#4b545b','#768080','#a3a398'];
const reagent=[
 ['#34564e','#51867a','#81a68b','#b9d2a2'],
 ['#68455f','#986b89','#b782a1','#e1b0c4'],
 ['#715438','#a97c49','#c48c4f','#ecbc78'],
 ['#33586d','#52768f','#7a9eac','#b0cbd0'],
];
const fire=['#824836','#b6653b','#e79d53','#ffd38a','#fff0bb'];

function rect(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
function poly(c,points,color){
 pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
}
function line(c,x,y,x2,y2,color,size=1){
 pixelLine(c,{x,y},{x:x2,y:y2},color,size);
}
function oval(c,x,y,rx,ry,color){
 for(let dy=-ry;dy<=ry;dy++){
  const width=Math.floor(rx*Math.sqrt(1-(dy/ry)**2));
  rect(c,x-width,y+dy,width*2+1,1,color);
 }
}
function glow(c,x,y,r,color){
 const light=c.createRadialGradient(x,y,1,x,y,r);
 light.addColorStop(0,color);light.addColorStop(1,'#00000000');
 rect(c,x-r,y-r,r*2,r*2,light);
}
function shade(c,x,y,w,h){
 rect(c,x-w/2+1,y+1,w,Math.max(2,h*.25),'#22212e75');
}
function boards(c,x,y,w,h){
 rect(c,x-1,y-1,w+2,h+1,ink);
 for(let row=0;row<Math.ceil(h/4);row++){
  const py=y+row*4,depth=Math.min(4,y+h-py),t=hash(x+23,row+y);
  rect(c,x,py,w,depth,wood[2+Math.floor(t*3)]);
  rect(c,x+Math.floor(t*3),py,Math.max(1,w-3),1,'#dfb27967');
  if(w>9)rect(c,x+Math.floor(t*(w-7)),py+2,4+row%3,1,'#3e2e2a9e');
 }
}
function bottle(c,x,y,shadeIndex,size=1){
 const a=reagent[shadeIndex%reagent.length],w=size===2?6:4,h=size===2?7:5;
 rect(c,x-w/2,y-h,w,Math.max(2,h),ink);
 rect(c,x-w/2+1,y-h+1,w-2,h-2,a[1]);
 rect(c,x-1,y-h-2,2,3,a[2]);rect(c,x-1,y-h-3,2,1,wood[4]);
 rect(c,x-w/2+1,y-h+1,1,h-3,a[3]);rect(c,x-w/2+1,y-2,w-2,1,a[0]);
}
function openBook(c,x,y){
 poly(c,[[x-5,y-3],[x-1,y-3],[x,y-2],[x+1,y-3],[x+5,y-3],[x+6,y+3],[x-6,y+3]],wood[0]);
 rect(c,x-4,y-3,4,5,'#d5bb83');rect(c,x+1,y-3,4,5,'#e1c793');
 rect(c,x,y-2,1,4,'#826648');
 for(const py of [y-1,y+1]){
  rect(c,x-3,py,2,1,'#80664d');rect(c,x+2,py,2,1,'#977955');
 }
}
function mortar(c,x,y){
 oval(c,x,y,4,2,ink);oval(c,x,y-1,3,2,stone[2]);oval(c,x,y-1,2,1,stone[0]);
 line(c,x,y-1,x+3,y-5,copper[3],1);
}
function balance(c,x,y){
 rect(c,x-5,y+2,10,1,wood[0]);rect(c,x-3,y+1,6,2,copper[1]);
 rect(c,x,y-7,1,8,copper[3]);rect(c,x-5,y-6,11,1,copper[3]);
 for(const dx of [-4,4]){
  rect(c,x+dx,y-5,1,3,copper[2]);rect(c,x+dx-2,y-2,5,1,copper[4]);
  rect(c,x+dx-1,y-1,3,1,copper[1]);
 }
}
function stove(c,x,y,time){
 rect(c,x-6,y+1,12,3,ink);
 oval(c,x,y,6,2,iron[2]);
 for(let i=-4;i<=4;i+=3){
  const flick=Math.sin(time*12+i*2.2)>0;
  rect(c,x+i,y-3-Number(flick),2,4+Number(flick),fire[1]);
  rect(c,x+i,y-1,2,2,fire[flick?3:2]);
 }
}
function pot(c,x,y,time,w=1,active=false){
 const area=active?reagent[1]:reagent[0];
 stove(c,x,y+4,time);
 oval(c,x,y-1,6*w,4,ink);oval(c,x,y-2,5*w,3,iron[1]);
 rect(c,x-3*w,y-1,w,2,iron[2]);oval(c,x,y-5,6*w,2,iron[2]);
 oval(c,x,y-5,5*w,1,area[1]);
 rect(c,x+1,y-5,2,1,area[3]);rect(c,x-6*w,y-4,1,2,iron[3]);rect(c,x+6*w,y-4,1,2,iron[3]);
 for(let i=0;i<(active?5:2);i++){
  const t=((time*(active?.77:.36)+i*.49)%1+1)%1;
  const dx=Math.round(Math.sin(time*2.8+i)*4*t);
  c.globalAlpha=(1-t)*(active?.5:.22);
  rect(c,x+dx,y-7-t*(active?12:8),t>.4?3:2,1,area[3]);
 }
 c.globalAlpha=1;
}
function table(c,x,y,w,h){
 shade(c,x,y+h/2,w,h);
 for(const dx of [-w/2+2,w/2-4]) {
  rect(c,x+dx,y+h/2-4,3,8,wood[0]);rect(c,x+dx,y+h/2-3,1,6,wood[3]);
 }
 boards(c,x-w/2,y-h/2-6,w,h);
 rect(c,x-w/2,y+h/2-6,w,4,wood[1]);rect(c,x-w/2+2,y+h/2-5,w-4,1,wood[3]);
 for(const dx of [-w/2+2,w/2-4])rect(c,x+dx,y+h/2-6,1,1,copper[3]);
}
function shelf(c,x,y,w,variant){
 shade(c,x,y+5,w,10);
 rect(c,x-w/2-1,y-18,w+2,24,ink);
 boards(c,x-w/2,y-17,w,23);
 rect(c,x-w/2+2,y-15,w-4,16,wood[0]);
 for(const yOffset of [-4,3]){
  for(let i=0;i<(variant?2:3);i++)bottle(c,x-w/2+4+i*4,y+yOffset,i+variant+Number(yOffset===3),i===1?2:1);
  rect(c,x-w/2+1,y+yOffset,w-2,1,wood[4]);
 }
 rect(c,x-w/2+2,y+4,w-4,1,copper[0]);
}
function hood(c,x,y){
 poly(c,[[x-20,y+2],[x-20,y-12],[x-16,y-21],[x-9,y-26],[x,y-28],[x+8,y-26],
  [x+15,y-21],[x+20,y-12],[x+20,y+2]],stone[0]);
 poly(c,[[x-18,y+1],[x-18,y-12],[x-14,y-20],[x-8,y-24],[x,y-26],[x+8,y-24],
  [x+14,y-20],[x+18,y-12],[x+18,y+1],[x+14,y+1],[x+14,y-11],[x+10,y-16],
  [x+5,y-21],[x,y-22],[x-6,y-21],[x-11,y-17],[x-14,y-11],[x-14,y+1]],stone[2]);
 for(const dx of [-19,16])for(const yy of [y-9,y-3])rect(c,x+dx,yy,3,1,stone[0]);
 poly(c,[[x-15,y-6],[x-12,y-15],[x-8,y-20],[x-3,y-24],[x-3,y-28],[x+3,y-28],
  [x+3,y-24],[x+8,y-20],[x+12,y-15],[x+15,y-6]],ink);
 poly(c,[[x-14,y-7],[x-12,y-14],[x-7,y-20],[x-2,y-23],[x+2,y-23],[x+8,y-19],
  [x+12,y-14],[x+14,y-7]],copper[1]);
 poly(c,[[x-12,y-9],[x-10,y-15],[x-5,y-20],[x-2,y-22],[x-4,y-14],[x-4,y-9]],copper[2]);
 rect(c,x-2,y-28,4,7,copper[2]);rect(c,x-1,y-28,1,7,copper[4]);
 rect(c,x-14,y-8,28,2,copper[3]);rect(c,x-13,y-6,26,1,copper[0]);
 for(let dx=-11;dx<=11;dx+=5)rect(c,x+dx,y-8,1,1,copper[4]);
 for(let dy=-19;dy<=-11;dy+=2){
  const start=Math.floor((dy+19)*.28)-5;
  rect(c,x+start,y+dy,8+Math.floor(hash(x,dy)*6),1,'#e1a97631');
 }
}
function chalk(c,x,y,w){
 rect(c,x-w/2+2,y-3,2,9,wood[0]);rect(c,x+w/2-3,y-3,2,9,wood[0]);
 boards(c,x-w/2,y-18,w,17);
 rect(c,x-w/2+2,y-16,w-4,13,'#384648');
 rect(c,x-w/2+3,y-15,w-6,1,'#5b6258');
 const chalk='#b9be9b';
 line(c,x-5,y-13,x-1,y-13,chalk);line(c,x-3,y-12,x-3,y-10,chalk);
 line(c,x-3,y-10,x-6,y-6,chalk);line(c,x-6,y-6,x,y-6,chalk);line(c,x,y-6,x-3,y-10,chalk);
 rect(c,x+3,y-12,6,1,chalk);rect(c,x+3,y-9,4,1,'#9da18a');rect(c,x+3,y-6,5,1,'#a5ae95');
 rect(c,x+4,y-2,5,1,'#ddd1a5');
}
function windowArch(c,x,y){
 poly(c,[[x-7,y+1],[x-7,y-12],[x-4,y-19],[x,y-22],[x+4,y-19],[x+7,y-12],[x+7,y+1]],stone[0]);
 poly(c,[[x-5,y-1],[x-5,y-12],[x-3,y-17],[x,y-20],[x+3,y-17],[x+5,y-12],[x+5,y-1]],'#486364');
 rect(c,x-1,y-20,1,19,stone[0]);rect(c,x-4,y-9,8,1,stone[1]);
 poly(c,[[x-3,y-15],[x-1,y-18],[x-1,y-10],[x-4,y-10]],'#86a898');
 rect(c,x+1,y-8,3,5,'#638c80');rect(c,x-7,y,14,2,stone[3]);
}
function sink(c,x,y){
 shade(c,x,y,13,10);rect(c,x-6,y-6,12,10,stone[0]);rect(c,x-5,y-7,10,8,stone[2]);
 rect(c,x-4,y-6,8,5,'#364c56');rect(c,x-3,y-4,6,1,'#789494');
 rect(c,x+2,y-10,1,4,copper[3]);rect(c,x,y-10,3,1,copper[4]);rect(c,x-1,y-9,1,1,copper[2]);
 rect(c,x-5,y,10,1,stone[3]);
}
function lamp(c,x,y,time){
 rect(c,x-1,y-7,2,10,ink);rect(c,x-3,y-4,6,2,copper[2]);
 poly(c,[[x-2,y-4],[x-2,y-7],[x,y-10-Number(Math.sin(time*9+x)>0)],[x+2,y-6],[x+2,y-4]],fire[2]);
 rect(c,x,y-7,1,3,fire[4]);rect(c,x-3,y-3,6,1,copper[3]);
}
function basket(c,x,y){
 shade(c,x,y,11,8);boards(c,x-5,y-5,10,9);
 rect(c,x-4,y-5,8,2,wood[0]);
 for(let i=0;i<5;i++){
  const px=x-4+i*2;line(c,px,y-5,px-1+(i%2)*2,y-8,'#846b48');
 }
}

export function paintPotionsClassroomFloor(c){
 const {x1,y1,x2,y2}=room.bounds;
 rect(c,x1+6,y1+7,x2-x1-13,y2-y1-13,'#2a273a25');
 poly(c,[[x1+29,y1+30],[x2-22,y1+30],[x2-26,y1+39],[x1+33,y1+39]],stone[0]);
 poly(c,[[x1+27,y1+28],[x2-20,y1+28],[x2-22,y1+34],[x1+30,y1+34]],stone[2]);
 rect(c,x1+34,y1+35,x2-x1-62,1,stone[3]);
 const r=room.bounds;
 rect(c,r.x1+23,r.y2-12,33,6,'#694b4c');
 rect(c,r.x1+24,r.y2-12,31,1,'#9a754e');
 rect(c,r.x1+24,r.y2-7,31,1,'#a27a52');
 for(let i=0;i<5;i++)rect(c,r.x1+26+i*6,r.y2-10,2,1,'#b28a64');
 oval(c,518,778,6,4,stone[0]);oval(c,518,777,5,3,stone[2]);oval(c,518,777,4,2,stone[1]);
 for(let i=-2;i<=2;i+=2)rect(c,518+i,776,1,3,stone[0]);
 glow(c,510,725,22,'#e9975546');glow(c,480,714,17,'#ffc47239');
 glow(c,532,716,16,'#e5b16337');glow(c,488,806,17,'#d6a45b29');
 poly(c,[[451,722],[454,724],[464,754],[456,749]],'#83bca32b');
}

export function paintPotionsClassroomSubject(c,f,time,active){
 const {kind,variant,w,h}=f;
 if(!kind.startsWith('potions-'))return false;
 const x=f.x+w/2,y=f.y+h/2;
 switch(kind){
  case 'potions-hood':hood(c,x,y);break;
  case 'potions-shelf':shelf(c,x,y,w,variant);break;
  case 'potions-window':windowArch(c,x,y);break;
  case 'potions-sink':sink(c,x,y);break;
  case 'potions-board':chalk(c,x,y,w);break;
  case 'potions-lamp':lamp(c,x,y,time);break;
  case 'potions-baskets':basket(c,x,y);break;
  case 'potions-teacher':
   table(c,x,y,w,h);pot(c,x,y-8,time,1.45,active);
   openBook(c,x-14,y-4);balance(c,x+14,y-7);bottle(c,x+17,y-1,0,2);mortar(c,x+6,y-1);
   break;
  case 'potions-brew':
   table(c,x,y,w,h);pot(c,x+1,y-6,time,1,active);
   openBook(c,x-9,y-4);bottle(c,x+12,y-3,3,2);bottle(c,x+6,y+2,0);
   break;
  case 'potions-student':
   table(c,x,y,w,h);pot(c,x,y-5,time+variant,1);
   bottle(c,x-4,y-9,variant,2);bottle(c,x+3,y-9,2+variant);
   openBook(c,x-1,y+8);mortar(c,x+5,y+4);break;
  case 'potions-trolley':
   table(c,x,y,w,h);bottle(c,x-2,y-6,variant,2);
   bottle(c,x+2,y-1,variant+1,2);mortar(c,x-2,y+2);break;
 }
 return true;
}
