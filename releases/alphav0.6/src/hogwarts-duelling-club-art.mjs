import {forestHash as hash} from './forest-landscape.mjs';
import {HOGWARTS_PLAN_SCALE as scale,hogwartsLocalPoint} from './hogwarts-coordinates.mjs';
import {HOGWARTS_DUELLING_CLUB as club} from './hogwarts-duelling-club-layout.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const ink='#222331',oak=['#443032','#513a35','#614435','#6c4f3a','#886246'];
const brass=['#766247','#9b784f','#b78f56','#dab471','#e8c585'];
const blue=['#273944','#315b66','#488494','#75b2b9','#cbe2d9'];
const red=['#422f42','#744052','#a45556','#ca7d6a','#ebc5a1'];
const slate=['#363b44','#414752','#4b5159','#595c60','#697071'];

function plan(value){
 const {x,y}=hogwartsLocalPoint(value);
 return {x:x/scale,y:y/scale};
}
const bank=plan(club.ring);
const ring={...bank,w:club.ring.w/scale,h:club.ring.h/scale};
const west=plan(club.west),east=plan(club.east),mid={x:(west.x+east.x)/2,y:(west.y+east.y)/2};

function fixture(kind,x,y,w,h,{id,blocks=true,variant=0}={}){
 return {id:id||`duelling-club-${kind}:${x}:${y}`,kind:'duelling-club-'+kind,x:x-w/2,y:y-h/2,w,h,blocks,dynamic:true,variant};
}

export function duellingClubFixtures(){
 const d=plan(club.desk),r=plan(club.reward),b=plan(club.eventBoard);
 return [
  fixture('desk',d.x,d.y,22,10,{id:club.deskId}),
  fixture('chest',r.x,r.y,13,8,{id:club.rewardId}),
  fixture('board',b.x,b.y,24,8,{id:club.eventBoardId}),
  fixture('banner',43,777,16,6,{blocks:false}),
  fixture('banner',118,777,16,6,{blocks:false,variant:1}),
  fixture('bars',228,767,8,6,{blocks:false}),
  fixture('sconce',26,780,6,6,{blocks:false}),
  fixture('sconce',140,777,6,6,{blocks:false}),
  fixture('sconce',229,777,6,6,{blocks:false}),
  fixture('brazier',33,835,12,9),
  fixture('brazier',218,849,12,9,{variant:1}),
  ...[47,87,137,177].map((x,i)=>fixture('bench',x,886,25,7,{variant:i%2})),
 ];
}

function rect(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
function poly(c,points,color){
 pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
}
function notch(x,y,w,h,cut){
 return [[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],
  [x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut],[x,y+cut]];
}
function disc(c,x,y,rx,ry,color){
 for(let dy=-ry;dy<=ry;dy++){
  const half=Math.floor(rx*Math.sqrt(1-(dy/ry)**2));
  rect(c,x-half,y+dy,half*2+1,1,color);
 }
}
function glint(c,x,y,color){
 rect(c,x-2,y,5,1,color);rect(c,x,y-2,1,5,color);
}
function line(c,x,y,toX,toY,color,width=1){
 pixelLine(c,{x,y},{x:toX,y:toY},color,width);
}
function mutedGlow(c,x,y,r,color){
 const gradient=c.createRadialGradient(x,y,2,x,y,r);
 gradient.addColorStop(0,color);gradient.addColorStop(1,'#00000000');
 rect(c,x-r,y-r,r*2,r*2,gradient);
}

function stoneApron(c){
 // Tint the existing flagstones so their continuous joints carry through the room.
 poly(c,notch(23,789,203,106,6),'#222d4630');
 poly(c,notch(28,872,195,20,5),'#4e3a443f');
 for(const y of [789,894]){
  rect(c,23,y,206,2,'#38374190');rect(c,24,y,204,1,'#a4977568');
  for(let x=28;x<228;x+=13)rect(c,x,y,1,2,'#272c37b0');
 }
 const approach=plan(club.deskApproach);
 poly(c,notch(approach.x-16,approach.y-9,32,20,4),'#454037');
 poly(c,notch(approach.x-14,approach.y-8,28,17,3),'#5e5145');
 for(let i=-11;i<=11;i+=5)rect(c,approach.x+i,approach.y+5,3,1,'#9d805d');
}

function pedestal(c,x,y,ramp,face){
 disc(c,x,y+2,15,11,'#222735');
 disc(c,x,y,15,11,brass[1]);
 disc(c,x,y,13,9,ramp[0]);
 disc(c,x,y,11,8,ramp[1]);
 for(const diff of [-1,1]){
  rect(c,x-9,y+diff*5,18,1,ramp[2]);
  rect(c,x+diff*9,y-4,1,9,ramp[2]);
 }
 line(c,x-4*face,y-3,x+3*face,y,ramp[3],2);
 line(c,x+3*face,y,x-4*face,y+3,ramp[3],2);
 rect(c,x+3*face,y,1,1,ramp[4]);
 for(const dx of [-8,8])rect(c,x+dx,y+6,2,1,brass[3]);
}

function paintRing(c){
 const {x,y,w,h}=ring;
 poly(c,notch(x+1,y+4,w+4,h+5,10),'#24222e8c');
 poly(c,notch(x,y+4,w,h,9),'#342934');
 const rim=notch(x,y,w,h,10);
 poly(c,rim,oak[0]);poly(c,notch(x+1,y+1,w-2,h-2,9),brass[0]);
 poly(c,notch(x+3,y+3,w-6,h-6,8),oak[2]);
 for(let row=0;row<6;row++){
  const py=y+4+row*7,left=x+(row===0||row===5?13:7),right=x+w-(row===0||row===5?12:7);
  const seam=left+Math.round((right-left)*(.24+.56*hash(row,77)));
  rect(c,left,py,seam-left,6,oak[1+Math.floor(hash(row,90)*4)]);
  rect(c,seam+1,py,right-seam-1,6,oak[1+Math.floor(hash(row,29)*4)]);
  rect(c,left+2,py+1,right-left-4,1,'#d8a36c30');
  for(let i=0;i<4;i++){
   const gx=left+Math.floor((right-left-14)*hash(row,i+4));
   rect(c,gx,py+3+(i%2),4+Math.floor(hash(gx,py)*9),1,i%2?'#c98d5c35':'#281f2d68');
  }
 }
 const runner=notch(x+12,y+10,w-24,h-20,7);
 poly(c,runner,'#202c3c');poly(c,notch(x+13,y+11,w-26,h-22,6),'#516273');
 poly(c,notch(x+15,y+12,w-30,h-24,5),'#354a59');
 for(let i=0;i<7;i++){
  const px=x+24+i*17;
  rect(c,px,y+13,12,1,'#77808b8c');rect(c,px+1,y+h-14,12,1,'#263544');
 }
 for(const px of [x+12,x+32,x+w-33,x+w-13]){
  for(const py of [y+5,y+h-7]){
   rect(c,px,py,3,2,brass[1]);rect(c,px,py,2,1,brass[4]);
  }
 }
 for(const py of [y+2,y+h-4]){
  rect(c,x+12,py,w-24,1,brass[2]);rect(c,x+14,py,w*.62,1,brass[3]);
 }
 for(const px of [x+15,x+38,x+w-37,x+w-17]){
  rect(c,px,y+h+2,4,2,'#744936');rect(c,px+1,y+h+2,2,1,'#b27c51');
 }
 pedestal(c,west.x,west.y,blue,1);pedestal(c,east.x,east.y,red,-1);
 disc(c,mid.x,mid.y,15,11,'#293541');disc(c,mid.x,mid.y,14,10,'#937b5d');
 disc(c,mid.x,mid.y,12,8,'#384653');
 line(c,mid.x-7,mid.y+5,mid.x+7,mid.y-5,'#cfa76a',2);
 line(c,mid.x-6,mid.y-5,mid.x+6,mid.y+5,'#dec18a',1);
 for(const dx of [-1,1])glint(c,mid.x+dx*12,mid.y-6,brass[4]);
 for(const [sx,sy] of rim.slice(0,4))rect(c,sx+1,sy+1,2,1,brass[2]);
}

export function paintDuellingClubFloor(c){
 // All ground-level details share the B1 plan transform and native floor cache.
 stoneApron(c);
 const {x,y,w,h}=ring;
 for(const side of [-1,1]){
  const yy=side<0?y-8:y+h+6;
  for(let i=0;i<9;i++){
   const xx=x+6+i*17;
   rect(c,xx,yy,6,1,'#ad98688c');rect(c,xx+1,yy+1,4,1,'#282d38');
  }
 }
 paintRing(c);
 mutedGlow(c,33,831,28,'#e8a36142');mutedGlow(c,218,846,25,'#dda26938');
 mutedGlow(c,west.x,west.y,21,'#77c5d017');mutedGlow(c,east.x,east.y,21,'#ce776518');
 mutedGlow(c,191,783,27,'#e6be753a');
}

function plank(c,x,y,w,h){
 rect(c,x-1,y,w+2,h,ink);rect(c,x,y,w,h-1,oak[2]);rect(c,x,y,w,1,oak[4]);
 rect(c,x+1,y+h-3,w-2,2,oak[1]);rect(c,x+2,y+2,Math.max(2,w-4),1,'#a4785e');
}

function desk(c,x,y,w,h){
 disc(c,x,y+3,14,6,'#28273394');
 for(const dx of [-9,7]){
  rect(c,x+dx,y-1,3,8,ink);rect(c,x+dx,y-1,1,8,oak[3]);
 }
 plank(c,x-w/2,y-7,w,13);
 rect(c,x-9,y-6,18,7,'#354943');rect(c,x-8,y-5,16,5,'#607b60');
 rect(c,x-5,y-9,11,5,'#5a4138');rect(c,x-4,y-9,9,4,'#dfc999');
 rect(c,x,y-9,1,4,'#816548');rect(c,x+6,y-6,2,3,'#c69762');
 rect(c,x-4,y+1,8,2,brass[1]);rect(c,x-2,y+1,4,1,brass[4]);
}

function eventBoard(c,x,y){
 rect(c,x-10,y-4,2,11,oak[0]);rect(c,x+9,y-4,2,11,oak[0]);
 rect(c,x-11,y-15,22,16,ink);rect(c,x-10,y-14,20,14,oak[3]);
 rect(c,x-8,y-12,16,10,'#3a5051');rect(c,x-8,y-12,16,1,brass[2]);
 rect(c,x-6,y-10,7,6,'#d7bd8a');rect(c,x+2,y-8,4,5,'#a8bbaf');
 rect(c,x-5,y-8,5,1,'#8e6c4e');rect(c,x-5,y-6,4,1,'#8e6c4e');
 glint(c,x+5,y-12,brass[4]);
}

function rewardChest(c,x,y){
 disc(c,x,y+3,8,3,'#28273394');
 poly(c,[[x-7,y-5],[x-5,y-8],[x+5,y-8],[x+7,y-5],[x+7,y+5],[x-7,y+5]],ink);
 rect(c,x-6,y-5,12,9,'#355a5e');rect(c,x-4,y-7,8,2,'#709093');
 rect(c,x-6,y-2,12,2,oak[0]);rect(c,x-5,y-5,1,9,brass[2]);rect(c,x+4,y-5,1,9,brass[2]);
 rect(c,x-2,y-2,4,4,brass[3]);rect(c,x,y-1,1,2,ink);
}

function banner(c,x,y,ramp){
 rect(c,x-10,y-13,20,2,oak[1]);rect(c,x-11,y-13,2,3,brass[3]);rect(c,x+9,y-13,2,3,brass[3]);
 poly(c,[[x-7,y-12],[x+7,y-12],[x+7,y+5],[x+3,y+4],[x,y+9],[x-3,y+4],[x-7,y+5]],ink);
 poly(c,[[x-6,y-11],[x+6,y-11],[x+6,y+3],[x+2,y+3],[x,y+7],[x-6,y+3]],ramp[1]);
 rect(c,x-5,y-11,1,14,ramp[3]);rect(c,x+4,y-11,1,14,ramp[0]);
 poly(c,[[x,y-8],[x+4,y-4],[x,y+2],[x-4,y-4]],brass[1]);
 line(c,x-2,y-5,x+2,y-3,brass[4]);glint(c,x,y-4,brass[3]);
}

function flame(c,x,y,time,ramp){
 const lean=Math.sin(time*7+x*.51)>0?1:-1,tip=y-5-Math.floor((1+Math.sin(time*9+y))*1.5);
 poly(c,[[x-4,y],[x-3,y-4],[x-1,y-3],[x+lean,tip],[x+3,y-3],[x+4,y]],ramp[1]);
 poly(c,[[x-2,y],[x-1,y-3],[x+lean,y-6],[x+2,y-2],[x+2,y]],ramp[2]);
 rect(c,x-1,y-2,2,3,ramp[3]);rect(c,x,y-4,1,2,ramp[4]);
 if(Math.sin(time*5+x)>.36)rect(c,x+2*lean,tip-2,1,1,ramp[3]);
}

function brazier(c,x,y,time,variant){
 const fire=variant?['#743e37','#ab6943','#eea35b','#f9c877','#fff1b5']:['#71443c','#c1784a','#f2a963','#f8d784','#fff2bc'];
 disc(c,x,y+2,8,4,'#24243580');
 rect(c,x-4,y,8,3,ink);rect(c,x-2,y-4,4,5,brass[1]);rect(c,x-1,y-4,1,4,brass[3]);
 poly(c,[[x-7,y-9],[x+7,y-9],[x+5,y-5],[x+3,y-3],[x-3,y-3],[x-6,y-6]],oak[0]);
 rect(c,x-6,y-9,12,2,brass[2]);rect(c,x-5,y-9,10,1,brass[4]);
 flame(c,x,y-9,time,fire);
}

function sconce(c,x,y,time){
 rect(c,x-2,y-8,4,10,ink);rect(c,x-1,y-6,2,8,brass[1]);
 rect(c,x-4,y-4,8,2,brass[2]);rect(c,x-3,y-4,6,1,brass[4]);
 flame(c,x,y-4,time,['#634443','#be6d4e','#eb9d5a','#f6ce7b','#fff5cc']);
}

function bench(c,x,y,w,variant){
 rect(c,x-w/2-2,y+2,w+4,4,'#28273788');
 for(const dx of [-w/2+2,w/2-3]){
  rect(c,x+dx,y-2,2,7,oak[0]);rect(c,x+dx,y-1,1,6,oak[3]);
 }
 plank(c,x-w/2-1,y-6,w+2,7);
 rect(c,x-w/2+2,y-5,w-4,3,variant?'#786156':'#4c6255');
 for(const dx of [-w/2+3,w/2-4])rect(c,x+dx,y-4,2,1,brass[2]);
}

export function paintDuellingClubSubject(c,fixture,time){
 const {kind,variant,w,h}=fixture;
 if(!kind.startsWith('duelling-club-'))return false;
 const x=fixture.x+w/2,y=fixture.y+h/2;
 switch(kind){
  case 'duelling-club-desk':desk(c,x,y,w,h);break;
  case 'duelling-club-chest':rewardChest(c,x,y);break;
  case 'duelling-club-board':eventBoard(c,x,y);break;
  case 'duelling-club-bench':bench(c,x,y,w,variant);break;
  case 'duelling-club-banner':banner(c,x,y,variant?red:blue);break;
  case 'duelling-club-brazier':brazier(c,x,y,time,variant);break;
  case 'duelling-club-sconce':sconce(c,x,y,time);break;
  case 'duelling-club-bars':
   rect(c,x-5,y-7,10,9,ink);rect(c,x-4,y-6,8,2,slate[4]);
   for(let k=-4;k<=4;k+=3)rect(c,x+k,y-5,1,7,slate[3]);
   break;
 }
 return true;
}
