import {drawInteriorFace,paintInteriorMaterial} from './interior-materials.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const wood=['#372931','#55404a','#795754','#a87864','#c49a75','#dfb48b'];
const stone=['#393344','#53485a','#675a6b','#8b7787','#b398a1'];
const gold=['#835353','#b46755','#d48c61','#e4af79','#ffdea5'];
const lantern=['#9d666a','#d08a82','#fbc3a4'];
const pane=['#6d5d7d','#987fab','#d2a4bf'];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,x,y,bx,by,color,w=1)=>pixelLine(c,{x:x+.5,y:y+.5},{x:bx+.5,y:by+.5},color,w);

function paneInWall(c,x,y,w,h,chapel){
 const arch=(rx,ry)=>[[x-rx,y],[x-rx,y-ry*.58],[x-rx*.61,y-ry*.84],[x,y-ry],
  [x+rx*.61,y-ry*.84],[x+rx,y-ry*.58],[x+rx,y]];
 const tint=chapel?pane:lantern;
 poly(c,arch(w/2+2,h+3),stone[0]);poly(c,arch(w/2,h),stone[3]);poly(c,arch(w/2-2,h-4),tint[0]);
 poly(c,arch(w/2-4,h-8),tint[1]);rect(c,x-1,y-h+5,1,h-6,stone[2]);rect(c,x-w/2+1,y-h*.4,w-2,1,stone[2]);
 rect(c,x-w/2+4,y-h*.66,2,h*.30,tint[2]);rect(c,x-w/2-3,y-1,w+6,3,stone[1]);rect(c,x-w/2-2,y-1,w+4,1,stone[4]);
}

function pointLight(c,x,y,time,shade=0){
 const phase=Math.sin(time*7+x*.17+shade*8),wax=shade?pane:gold;
 rect(c,x-1,y+1,3,7,wood[3]);rect(c,x,y+1,1,6,wood[5]);rect(c,x-2,y+7,5,2,wood[1]);
 rect(c,x-1,y-1,3,2,wax.at(-2));rect(c,x,y-(phase>.45?4:3),1,4,wax.at(-1));
}

function lightPool(c,x,y,chapel){
 poly(c,[[x-7,y],[x+6,y],[x+16,y+18],[x+11,y+25],[x-5,y+21],[x-15,y+15]],chapel?'#d495d72b':'#ffc5832b');
 line(c,x,y,x+1,y+21,chapel?'#674e782b':'#925d432b');
}

export function drawHalloweenBuildingInterior(c,b,time){
 const {x,y,halfWidth:w,back,front,doorHalf,kind}=b;
 const chapel=kind==='bell-chapel',workshop=kind==='lantern-workshop';
 const floor={x:x-w,y:y+back,w:w*2,h:front-back+2};
 rect(c,floor.x-2,floor.y,floor.w+4,floor.h+5,'#231a2b73');
 paintInteriorMaterial(c,floor,b.material,b.floor);
 const aisle={x:x-(chapel?11:9),y:y+back+10,w:chapel?22:18,h:front-back-10};
 paintInteriorMaterial(c,aisle,'carpet',chapel?['#4d445f','#5c4b67','#7b5f79','#8f6a87','#bb8a9a','#655876']:
  ['#593948','#78515c','#9b676e','#ab7e7b','#c89283','#83535f']);
 for(let cy=aisle.y+7;cy<y+front-3;cy+=11){
  poly(c,[[x-3,cy],[x,cy-3],[x+3,cy],[x,cy+3]],chapel?'#b18da3':'#bd8b76');rect(c,x,cy,1,1,gold[3]);
 }
 for(const dx of [-25,26])lightPool(c,x+dx,y+back+4,chapel);
 const height=chapel?52:38;
 drawInteriorFace(c,{x:x-w+1,y:y+back+4,w:w*2-2,height,material:chapel?'masonry':workshop?'panel':'plaster',
  palette:b.wall,trim:chapel?['#4c4358','#796879','#ae8e9c']:['#503b42','#98705e','#c69a80']});
 for(const dx of [-25,26])paneInWall(c,x+dx,y+back-7,20,chapel?35:23,chapel);
 rect(c,x-w+2,y+back+2,w*2-4,4,'#2c20323f');
 for(const dx of [-w+1,w-5]){
  rect(c,x+dx,y+back,4,front-back,stone[0]);rect(c,x+dx+1,y+back+1,2,front-back-1,stone[3]);
  for(let a=y+back+7;a<y+front-5;a+=8)rect(c,x+dx,a,4,1,stone[1]);
 }
 rect(c,x-doorHalf,y+front-2,doorHalf*2,6,stone[3]);rect(c,x-doorHalf+1,y+front-2,doorHalf*2-2,1,stone[4]);
 rect(c,x-doorHalf+1,y+front+3,doorHalf*2-2,1,stone[1]);
 if(chapel){
  paneInWall(c,x,y+back-12,14,26,true);
  for(const dx of [-12,12])pointLight(c,x+dx,y+back-8,time,1);
 }else{
  for(const dx of [-8,8])pointLight(c,x+dx,y+back-10,time);
  rect(c,x-12,y+back-8,24,2,wood[2]);rect(c,x-11,y+back-8,23,1,wood[4]);
 }
}

function furnitureBase(c,x,y,w,d,theme){
 const pal=theme==='wood'?wood:stone;
 rect(c,x-w/2-2,y-d+4,w+5,d+1,'#2b1c304d');
 rect(c,x-w/2,y-d,w,d,pal[0]);rect(c,x-w/2+1,y-d+1,w-2,d-3,pal[2]);
 rect(c,x-w/2+1,y-d+1,w-2,1,pal[4]);rect(c,x-w/2+1,y-4,w-2,1,pal[1]);
}

function drawFixture(c,b,f,time){
 const x=b.x+f.x,y=b.y+f.y,w=f.w,d=f.d,lo=x-w/2,hi=x+w/2;
 const forge=f.kind==='forge',oven=f.kind==='moon-oven',pew=f.kind==='choir-pew',altar=f.kind==='altar';
 furnitureBase(c,x,y,w,d,pew||!forge&&!oven&&!altar?'wood':'stone');
 if(forge||oven){
  rect(c,lo+3,y-d-12,w-6,13,stone[0]);rect(c,lo+4,y-d-10,w-8,10,stone[2]);
  poly(c,[[x-8,y-3],[x-8,y-11],[x-6,y-15],[x+5,y-15],[x+8,y-11],[x+8,y-3]],stone[0]);
  rect(c,x-6,y-7,12,3,gold[1]);
  for(let i=0;i<3;i++){
   const h=3+Math.round(2*Math.sin(time*9+f.x+i*2));
   rect(c,x-5+i*4,y-5-h,3,h,gold[2+i%2]);rect(c,x-4+i*4,y-4-h,1,h-1,gold[4]);
  }
  rect(c,lo+1,y-d-12,w-3,2,stone[4]);
  if(oven){rect(c,x-8,y-6,16,1,wood[0]);rect(c,x-5,y-8,8,2,'#f1bc82');}
  return;
 }
 if(pew){
  rect(c,lo,y-d-5,w,5,wood[1]);rect(c,lo+1,y-d-5,w-2,1,wood[5]);
  rect(c,lo,y-5,3,6,wood[0]);rect(c,hi-2,y-5,3,6,wood[0]);
  return;
 }
 if(altar){
  rect(c,x-6,y-d+1,12,d-4,'#8e586f');rect(c,x-6,y-4,12,1,'#ba8c9b');
  for(const delta of [-9,9])pointLight(c,x+delta,y-d-8,time,1);
  rect(c,x-5,y-11,10,6,wood[1]);rect(c,x-4,y-12,9,5,'#d7b28f');rect(c,x,y-12,1,5,wood[3]);
  return;
 }
 for(let i=0;i<4;i++){
  const px=lo+4+i*(w-7)/4;
  if(f.kind==='lamp-rack'){
   rect(c,px-2,y-13,5,2,wood[0]);rect(c,px-2,y-11,5,7,gold[1]);rect(c,px-1,y-10,3,4,gold[3+i%2]);
   rect(c,px-3,y-4,7,2,wood[1]);
  }else if(f.kind==='bakery-shelves'||f.kind==='tea-counter'){
   const col=[gold[3],wood[5],gold[2],pane[1]][i];
   rect(c,px-2,y-7,6,3,wood[1]);rect(c,px-1,y-9,4,4,col);rect(c,px-1,y-9,2,1,gold[4]);
  }else{
   rect(c,px-1,y-9,2,6,i%2?stone[4]:wood[5]);rect(c,px-2,y-9,3,2,stone[3]);
  }
 }
}

export function halloweenInteriorSubjects(b,time){
 const {x,y,halfWidth,front,doorHalf}=b;
 const wall=(left,right)=>({x:(left+right)/2,y:y+front,depth:y+front+2,paint(c){
  rect(c,left,y+front-10,right-left,14,stone[0]);rect(c,left+1,y+front-8,right-left-2,10,stone[2]);
  rect(c,left+1,y+front-9,right-left-2,2,stone[4]);rect(c,left+1,y+front-3,right-left-2,1,stone[1]);
 }});
 return [...b.furniture.map(f=>({x:b.x+f.x,y:b.y+f.y,paint:c=>drawFixture(c,b,f,time)})),
  wall(x-halfWidth,x-doorHalf),wall(x+doorHalf,x+halfWidth)];
}
