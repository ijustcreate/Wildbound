import {arenaLeagueMatch,leagueProgress,leagueComplimentary} from './diagon-arena-league.mjs';
import {LEAGUE_RULES} from './diagon-arena-league-data.mjs';
import {drawGuildArches} from './guild-challenge-art.mjs';
import {ARENA_OUTER,ARENA_PIT,ARENA_DECK_HEIGHT,arenaFloorHeight,arenaFloorProjection} from './diagon-arena-layout.mjs';
import {arenaPracticeLoan,arenaPracticePose} from './diagon-arena-practice.mjs';
import {ARENA_BOUNDS,ARENA_COUNTER,ARENA_FENCE_EDGES,ARENA_FURNITURE,ARENA_RACK,ARENA_RING,ARENA_RING_GATE,ARENA_RING_VERTICES,ARENA_SEATING,ARENA_STAIRS,ARENA_TORCHES,arenaFighter} from './diagon-arena-layout.mjs';
import {diagonArenaExchange,diagonArenaGuests,diagonArenaPrompt} from './diagon-arena.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawBowAim} from './bow-aim.mjs';
import {paintSwordCharge} from './sword-feel.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {pixelLine} from './pixel-shapes.mjs';
import {drawArenaSpectators} from './arena-spectators.mjs';
import {drawManaWardSparkles} from './diagon-garden-ward-art.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {speechMouth} from './dialogue-mouth.mjs';

const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
const tone=(x,y)=>((Math.imul(x+57,0x9e3779b1)^Math.imul(y-33,0x85ebca77))>>>28);
const stones=['#3c3f3b','#3e423c','#454742','#40403c','#484945'];
const trim='#c3a16c';
const lampPositions=[[7601,4516],[7957,4516],[8074,4503],[8296,4594],[7601,4878],[7968,4878],[7974,5052],[8090,5052]];
const fenceSlices=new WeakMap();
let torchHalo;

function octagon(c,offset,color){
 const mx=ARENA_RING.x+ARENA_RING.w/2,my=ARENA_RING.y+ARENA_RING.h/2;
 const fx=1+offset/ARENA_RING.w*2,fy=1+offset/ARENA_RING.h*2;
 c.beginPath();
 for(const [i,point]of ARENA_RING_VERTICES.entries()){
  const x=Math.round(mx+(point.x-mx)*fx),y=Math.round(my+(point.y-my)*fy);
  if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
 }
 c.closePath();c.fillStyle=color;c.fill();
}

function roomPath(c,shape,project=0,inset=0){
 const center={x:ARENA_RING.x+ARENA_RING.w/2,y:ARENA_RING.y+ARENA_RING.h/2};
 c.beginPath();for(const [i,o]of shape.entries()){
  const dx=o.x-center.x,dy=o.y-center.y,len=Math.hypot(dx,dy)||1;
  const x=Math.round(o.x-dx/len*inset),y=Math.round(o.y-dy/len*inset+project);
  if(i)c.lineTo(x,y);else c.moveTo(x,y);
 }c.closePath();
}
function outline(c,shape,color,width=1,project=0,inset=0){roomPath(c,shape,project,inset);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function stoneField(c,bounds,pit=false){
 const b=ARENA_BOUNDS,ramp=pit?['#333c3e','#384143','#394647','#303a3b','#404a4b']:stones;
 for(let y=Math.max(-2,Math.floor((bounds.top-b.y)/16));y<Math.min(b.h/16+2,(bounds.bottom-b.y)/16);y++)
  for(let x=Math.max(-1,Math.floor((bounds.left-b.x)/32)-1);x<Math.min(b.w/32+1,(bounds.right-b.x)/32+1);x++){
   const sx=b.x+x*32+(y%2?16:0),sy=b.y+y*16,shade=tone(x,y);
   rect(c,sx,sy,31,15,ramp[shade%ramp.length]);
   if(shade<7)rect(c,sx+3,sy+2,12+shade,1,pit?'#596463':'#53534a');
   if(shade<3)rect(c,sx+3+shade*5,sy+10,3,1,pit?'#283237':'#303332');
  }
}
let floorSurface;
function paintRecess(c,bounds){
 // Four contiguous stone terraces descend around the pit; their elevations
 // correspond to the continuous 24px physical support ramp. The lower central
 // stone floor is never drawn as black void or a fake impassable ring.
 for(const [inset,lift,color]of [[0,0,'#25292a'],[5,3,'#585c56'],[10,7,'#414b4b'],[17,10,'#3d4748'],[24,14,'#2a3437']]){
  roomPath(c,ARENA_PIT,lift,inset);c.fillStyle=color;c.fill();
  outline(c,ARENA_PIT,inset===0?'#171e22':'#7d8476',inset===0?3:1,lift,inset);
 }
 c.save();roomPath(c,ARENA_PIT,14,25);c.clip();stoneField(c,bounds,true);c.restore();
}
function ringGateRamp(c){
 // The stair noses must paint above the red aisle instead of disappearing
 // under a flat rug; the original gate stays the only ring access.
 const gate=ARENA_RING_GATE,step=6;
 for(let j=0;j<4;j++){
  const x=gate.x+j*step,y=gate.top+3+Math.round(j*ARENA_DECK_HEIGHT/4);
  rect(c,x,y,step+1,gate.bottom-gate.top-6,'#6d6354');
  rect(c,x+step-2,y+1,2,gate.bottom-gate.top-8,'#a18f71');
 }
}
function paintArenaFloor(c,bounds){
 c.save();roomPath(c,ARENA_OUTER);c.clip();c.fillStyle='#292e2c';c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
 stoneField(c,bounds);paintRecess(c,bounds);tavernGround(c);ringGateRamp(c);c.restore();
 outline(c,ARENA_OUTER,'#232a2a',13);outline(c,ARENA_OUTER,'#514b3d',7);outline(c,ARENA_OUTER,'#746650',1);
}
function floor(c,bounds){
 const b=ARENA_BOUNDS;
 rect(c,bounds.left,bounds.top,bounds.right-bounds.left+1,bounds.bottom-bounds.top+1,'#151b1c');
 if(!floorSurface){
  const left=b.x-22,top=b.y-40,right=b.x+b.w+24,bottom=b.y+b.h+20;
  const canvas=document.createElement('canvas');canvas.width=right-left;canvas.height=bottom-top;
  const pen=canvas.getContext('2d');pen.translate(-left,-top);paintArenaFloor(pen,{left,top,right,bottom});
  floorSurface={canvas,left,top};
 }
 c.drawImage(floorSurface.canvas,floorSurface.left,floorSurface.top);
}

function arch(c,x,y,w){
 rect(c,x,y+12,w,67,'#4d4940');
 rect(c,x+8,y+5,w-16,13,'#4d4940');
 rect(c,x+17,y,w-34,10,'#585247');
 rect(c,x+7,y+18,w-14,63,'#222b2b');
 rect(c,x+15,y+12,w-30,10,'#222b2b');
 rect(c,x+12,y+27,5,53,'#302f2c');
 rect(c,x+w-17,y+27,5,53,'#171d1f');
 rect(c,x+19,y+28,w-38,3,'#4b4840');
 rect(c,x+5,y+78,w-10,3,'#655c49');
}

function ringWear(c,cx,cy){
 // The ring allows free entry. Mark opposing stances without forcing spawns.
 for(const side of [-1,1]){
  const x=cx+side*107;
  for(let i=0;i<72;i++){
   const dx=tone(i,18+side)*5-38,dy=tone(i*i,29+side)*3-23;
   if(dx*dx+dy*dy*3>1400)continue;
   rect(c,x+dx,cy+dy,4+tone(i,4),1+i%3,i%4?'#94654e':'#71483e');
  }
  for(const dy of [-9,8]){
   const foot=x+side*dy;
   rect(c,foot-5,cy+dy,13,4,'#633f38');
   rect(c,foot-8,cy+dy+4,14,2,'#bc875e');
  }
 }
 for(const {a,b} of ARENA_FENCE_EDGES){
  const length=Math.hypot(b.x-a.x,b.y-a.y);
  const boards=Math.ceil(length/29);
  for(let j=0;j<boards;j++){
   const n=tone(j+a.x,b.y);
   for(let k=0;k<length/boards;k++){
    const u=(j+k*boards/length)/boards;
    const x=Math.round(cx+(a.x+(b.x-a.x)*u-cx)*.93),y=Math.round(cy+(a.y+(b.y-a.y)*u-cy)*.90);
    rect(c,x-2,y-2,5,5,k<4?'#51392e':n>6?'#95603d':'#845438');
    if(k>2&&k<18)rect(c,x-1,y-1,2,1,'#b47e53');
    if(k===5)rect(c,x-2,y-2,2,2,'#42352d');
   }
  }
  const steps=Math.ceil(length/5);
  for(let i=0;i<steps;i++){
   const n=tone(i+a.x,b.y);
   if(n<4)continue;
   const x=cx+(a.x+(b.x-a.x)*i/steps-cx)*.91;
   // Pull the southern scuffs above the near fence in the overhead view.
   const dy=a.y+(b.y-a.y)*i/steps-cy,y=cy+dy*(dy>0?.76:.89);
   rect(c,x-3,y,6,2,n>8?'#b78260':'#95634b');
   if(n>11)rect(c,x+2,y+3,3,2,'#70493b');
  }
 }
}

let ringSurface;
function ring(c){
 const {x,y,w,h}=ARENA_RING;
 if(!ringSurface){
  // Keep the static scuffs out of each camera's draw loop. The gate projects 15px.
  ringSurface=document.createElement('canvas');
  ringSurface.width=w+32;ringSurface.height=h+32;
  const pen=ringSurface.getContext('2d');
  pen.translate(16-x,16-y);
  paintRing(pen);
 }
 c.drawImage(ringSurface,x-16,y-16);
}
function paintRing(c){
 const {x,y,w,h}=ARENA_RING;
 octagon(c,9,'#242622');
 octagon(c,5,'#4a4036');
 octagon(c,2,'#aa7c59');
 octagon(c,-2,'#734d43');
 octagon(c,-8,'#80584a');
 c.save();c.clip();
 for(let row=0;row<Math.floor(h/12);row++)for(let column=0;column<Math.floor(w/17);column++){
  const mark=tone(column+62,row);
  if(mark<7)rect(c,x+6+column*17+(mark%3),y+7+row*12,6+mark,mark<3?2:1,mark<2?'#895e50':'#694841');
 }
 const cx=x+w/2,cy=y+h/2;
 const stains=[[-112,-54,16],[-49,32,22],[9,-17,21],[100,-57,16],[117,66,14],[16,70,11],[-131,45,10],[-51,-73,12],[72,31,13]];
 for(const [i,[dx,dy,size]]of stains.entries()){
  const sx=cx+dx,sy=cy+dy,ramp=i%3===0?['#724b41','#664239','#885848']:['#755047','#694642','#895951'];
  for(let row=0;row<7;row++){
   const n=tone(i,row+19),width=(row<2||row>5?.49:.8)*size+n%7;
   rect(c,sx-width/2+(n%5-2),sy+row*2,width,2,ramp[row===3||row===4?1:0]);
  }
  rect(c,sx-size*.5-4,sy+8,4,2,ramp[1]);
  rect(c,sx+size*.5+3,sy+3,3,2,ramp[2]);
 }
 ringWear(c,cx,cy);
 for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
  for(let row=0;row<26;row++){
   const px=cx+dx*(26+row*3),py=cy+dy*(26+row*2);
   if(row%3===0)rect(c,px,py,3,1,'#895d4e');
  }
 }
 for(const [dx,dy] of [[-24,0],[-14,-7],[-14,7],[14,-7],[14,7],[24,0]])rect(c,cx+dx-2,cy+dy-1,5,2,'#b18067');
 rect(c,cx-1,cy-9,2,18,'#b18067');
 c.restore();
 const gate=ARENA_RING_GATE;
 rect(c,gate.x-10,gate.top+2,25,gate.bottom-gate.top-4,'#977458');
 for(const xx of [gate.x-9,gate.x+9])rect(c,xx,gate.top+4,2,gate.bottom-gate.top-8,'#c1a077');
}

function fenceSections(edge){
 let result=fenceSlices.get(edge);
 if(result)return result;
 const {a,b}=edge,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),count=Math.ceil(length/15);
 const pieceCount=Math.ceil(count/3);
 result=[];
 for(let piece=0;piece<pieceCount;piece++){
  const i0=piece*3,i1=Math.min(count,i0+3);
  const ax=Math.round(a.x+dx*i0/count),ay=Math.round(a.y+dy*i0/count);
  const bx=Math.round(a.x+dx*i1/count),by=Math.round(a.y+dy*i1/count);
  const minX=Math.min(ax,bx)-7,minY=Math.min(ay,by)-35,w=Math.abs(bx-ax)+15,h=Math.abs(by-ay)+42;
  const art=document.createElement('canvas');art.width=w;art.height=h;
  const p=art.getContext('2d');
  const point=(i,z=0)=>({x:Math.round(a.x+dx*i/count)-minX,y:Math.round(a.y+dy*i/count)-minY-z});
  for(let i=i0;i<i1;i++){
   const aa=point(i),bb=point(i+1);
   const rail=(height,color,weight=1)=>pixelLine(p,point(i,height),point(i+1,height),color,weight);
   rail(1,'#252724',3);rail(5,'#514b42',2);rail(28,'#282e2b',4);rail(29,'#95907b',1);
   pixelLine(p,point(i,6),point(i+1,26),'#545a4e');
   pixelLine(p,point(i,26),point(i+1,6),'#474e43');
   rect(p,aa.x-1,aa.y-28,3,31,'#2e3630');
   rect(p,aa.x,aa.y-26,1,28,'#8b8b73');
   if(i===count-1){rect(p,bb.x-1,bb.y-29,3,32,'#2e3630');rect(p,bb.x,bb.y-26,1,28,'#8b8b73');}
  }
  if(piece===0||piece===pieceCount-1){
   const end=point(piece===0?0:count);
   rect(p,end.x-3,end.y-32,7,34,'#342e29');
   rect(p,end.x-1,end.y-30,3,29,'#77664b');
   rect(p,end.x-3,end.y-34,7,4,'#ae8958');
  }
  result.push({x:minX,y:minY,art,depth:(ay+by)/2+.5});
 }
 fenceSlices.set(edge,result);
 return result;
}

function torchGlow(c,x,y,time){
 if(!torchHalo){
  torchHalo=document.createElement('canvas');torchHalo.width=torchHalo.height=96;
  const p=torchHalo.getContext('2d'),glow=p.createRadialGradient(48,48,2,48,48,48);
  glow.addColorStop(0,'#f7b45b78');glow.addColorStop(.37,'#e3854340');glow.addColorStop(1,'#de6d3100');
  p.fillStyle=glow;p.fillRect(0,0,96,96);
 }
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=.84+Math.sin(time*7+x)*.11;
 c.drawImage(torchHalo,x-63,y-72,126,112);c.restore();
}

function torch(c,x,y,time){
 const sway=Math.round(Math.sin(time*11+x)*2),lift=Math.sin(time*8+y)>0?3:0;
 rect(c,x-8,y-2,16,5,'#2c2a26');
 rect(c,x-5,y-4,10,4,'#595042');rect(c,x-2,y-29,4,28,'#413b30');
 rect(c,x-1,y-24,1,22,'#b18a55');
 rect(c,x-6,y-33,12,5,'#58483a');rect(c,x-5,y-34,10,2,'#b38755');
 rect(c,x-4,y-42,8,8,'#c96d3f');
 rect(c,x-2+sway,y-47-lift,5,12+lift,'#efa95c');
 rect(c,x-1+sway,y-42,3,7,'#ffda89');
 rect(c,x+1+sway,y-40,1,4,'#fff0b4');
 if(lift)rect(c,x+sway+1,y-50-(Math.floor(time*8)%4),1,2,'#e3aa62');
}

function rack(c,{x,y,w=52,h=13}){
 const left=x-w/2;
 rect(c,left-3,y+2,w+6,Math.min(h,8),'#312b25');
 rect(c,left,y-30,w,34,'#493a30');
 rect(c,left+2,y-29,w-4,29,'#59463a');
 rect(c,left+1,y-31,w-2,4,'#98704a');
 rect(c,left+3,y-30,w-7,1,'#bb8d5c');
 for(const [i,dx]of [8,19,30,41].entries()){
  const sx=left+dx;
  pixelLine(c,{x:sx,y:y-2},{x:sx+2,y:y-25},'#3c3630',4);
  pixelLine(c,{x:sx+1,y:y-9},{x:sx+2,y:y-24},i===2?'#9a7c50':'#7e8b8a',2);
  rect(c,sx-2,y-9,8,2,'#b0905f');
  if(i===1||i===3){rect(c,sx-2,y-25,8,6,'#8d9790');rect(c,sx-2,y-25,7,2,'#bcc3af');}
 }
 rect(c,left+1,y-3,w-2,5,'#73563e');
 rect(c,left+2,y-2,w-4,1,'#a68055');
 rect(c,left+3,y+1,4,6,'#3c3028');rect(c,left+w-7,y+1,4,6,'#3c3028');
 // Brass-strapped practice chest under the real rack. Its menu never grants tradable gear.
 rect(c,left+7,y+1,w-14,11,'#352b25');rect(c,left+8,y+1,w-16,5,'#96714b');
 rect(c,left+8,y+7,w-16,5,'#6c4e36');rect(c,x-4,y+4,8,6,'#483a2a');rect(c,x-2,y+4,4,4,'#c4a26b');
 for(const dx of [12,w-16])rect(c,left+dx,y+3,2,8,'#a48556');
}

function aisle(c,x,y,w,h,color,thread){
 rect(c,x-2,y-2,w+4,h+4,'#292925');
 rect(c,x,y,w,h,color);
 const vertical=h>w;
 const span=vertical?w:h;
 for(const d of [3,7,span-5,span-9]){
  if(vertical)rect(c,x+d,y,2,h,thread);
  else rect(c,x,y+d,w,2,thread);
 }
 for(let i=0;i<w-5;i+=6)for(let j=0;j<h;j+=5)
  if(tone(i,j)<5)rect(c,x+i,y+j,4,1,'#251e242e');
}

function tavernGround(c){
 aisle(c,7776,4959,251,36,'#324b55','#758480');
 aisle(c,8023,4689,40,362,'#703c36','#a77b51');
 aisle(c,8009,4689,54,36,'#703c36','#a77b51');
 for(const y of [4770,4840,4910,5012]){
  for(let i=0;i<5;i++)for(const sign of [-1,1])rect(c,8042+sign*i*2,y+i*2,3,3,'#b18a5c');
 }
 for(let y=4960;y<4995;y+=4)rect(c,7771,y,6,2,'#a08c66');
 label(c,'‹ SEATS',7952,4981,10,'#e4c78f');
 label(c,'RING',8043,4981,9,'#edd49e');
 const b=ARENA_COUNTER;
 rect(c,b.x-20,b.y-108,b.w+44,159,'#53443b');
 for(let i=0;i<16;i++){
  const x=b.x-20+i*13;
  rect(c,x,b.y-108,12,159,['#674e40','#604a3e','#704f42','#57443b'][tone(i,4)%4]);
  rect(c,x,b.y-108+(i%3)*35,12,1,'#3e3231');
 }
 rect(c,b.x-20,b.y-108,b.w+44,2,'#a48662');
 const stair=ARENA_STAIRS;
 rect(c,stair.x-30,stair.y-31,60,56,'#222728');
 for(let i=0;i<7;i++){
  const w=51+i,top=stair.y-27+i*7;
  rect(c,stair.x-w/2,top,w,6,i%2?'#62594d':'#514b42');
  rect(c,stair.x-w/2,top,w,1,'#989075');
 }
 rect(c,stair.x-31,stair.y-28,3,53,'#92684a');
 rect(c,stair.x+29,stair.y-28,3,53,'#6e5544');
}

function drawTavernCounter(c){
 const {x,y,w,h}=ARENA_COUNTER;
 rect(c,x-4,y+3,w+9,h+3,'#342923');
 rect(c,x,y-3,w,h,'#694c3d');
 rect(c,x,y-5,w,10,'#887052');
 rect(c,x,y-5,w,2,'#b68861');
 rect(c,x+9,y+6,w-18,2,'#946846');
 rect(c,x+4,y+h-1,w-8,2,'#372b25');
 rect(c,x+9,y+h-5,w-18,2,'#a68351');
 rect(c,x+9,y+h-6,Math.floor((w-18)*.7),1,'#c29e65');
 for(let n=0;n<8;n++)rect(c,x+10+n*21,y+9,2,5,'#4d3832');
 for(const offset of [15,35,86,132,148]){
  bottle(c,x+offset,y-5,offset%3?'#74a28c':'#c48e60',11);
 }
}

function bottle(c,x,y,color,size){
 rect(c,x,y-size+3,6,size-3,'#3a3833');
 rect(c,x+1,y-size+3,4,size-4,color);
 rect(c,x+2,y-size,2,4,color);rect(c,x+2,y-size,2,1,'#d3ab79');
 rect(c,x+1,y-4,2,1,'#dab587');
}

function barBack(c){
 const {x,y,w}=ARENA_COUNTER;
 const top=y-94,left=x+9,shelfWidth=w-18;
 // The floor notch is the bar's masonry wall, not empty space. Its high
 // stones support the illuminated name plaque and bottle shelving.
 const cap=y-142,wallLeft=x+2,wallW=w-2;
 rect(c,wallLeft-5,cap+8,wallW+10,70,'#282d2c');
 rect(c,wallLeft,cap,wallW,70,'#46433a');
 for(let row=0;row<5;row++)for(let col=0;col<6;col++){
  const xx=wallLeft+3+col*27+(row%2?7:0);
  if(xx<wallLeft+wallW-2)rect(c,xx,cap+3+row*11,Math.min(25,wallLeft+wallW-xx-2),10,['#4b4840','#555044','#514b42'][tone(row,col)%3]);
 }
 rect(c,wallLeft-2,cap-3,wallW+4,5,'#72634c');
 rect(c,wallLeft-2,cap+1,wallW+4,2,'#8b7759');
 rect(c,wallLeft+6,cap+8,wallW-12,23,'#4b372c');
 rect(c,wallLeft+8,cap+10,wallW-16,19,'#6e5039');
 rect(c,wallLeft+8,cap+10,wallW-16,1,'#be9962');
 for(const sx of [wallLeft+7,wallLeft+wallW-10])rect(c,sx,cap+18,3,3,'#c6a875');
 // Small keg recess belongs to the same wall, not the empty outer void.
 rect(c,x+w+5,y-88,39,46,'#3a3933');rect(c,x+w+5,y-88,39,3,'#6a5c48');
 rect(c,left-5,top-4,shelfWidth+10,68,'#392b29');
 rect(c,left,top,shelfWidth,61,'#6a4e3e');
 rect(c,left+3,top+3,shelfWidth-6,55,'#363431');
 for(let section=0;section<5;section++){
  const sx=left+section*31;
  rect(c,sx+5,top+7,23,43,'#42403a');
  rect(c,sx+3,top+4,2,49,'#8a6649');
  for(let row=0;row<2;row++)for(let j=0;j<3;j++){
   const px=sx+7+j*7,py=top+24+row*23,n=tone(section*3+j,row+9);
   const color=['#6f9b80','#ad7960','#689490','#b4946f','#858069'][n%5];
   bottle(c,px,py,color,8+n%5);
  }
 }
 for(const rise of [24,47]){
  rect(c,left+2,top+rise,shelfWidth-4,4,'#644936');
  rect(c,left+2,top+rise,shelfWidth-4,1,'#a5825c');
 }
 rect(c,left-2,top-1,shelfWidth+4,3,'#a5835e');
 rect(c,left-1,top+56,shelfWidth+2,3,'#937556');
 for(let i=0;i<4;i++){
  const dx=x+w+10+i%2*17,kegY=y-75+Math.floor(i/2)*18;
  rect(c,dx,kegY,16,16,'#3c2f2b');rect(c,dx+1,kegY+1,13,12,'#866447');
  rect(c,dx+2,kegY+2,9,2,'#ad885c');rect(c,dx+3,kegY+9,10,2,'#4c3d31');
  rect(c,dx+8,kegY+10,3,3,'#b19163');
 }
}

function arenaSeating(c,{x,y,w,h,axis,face}){
 const left=x-w/2,top=y-h/2;
 rect(c,left-5,top+5,w+10,h+5,'#272825');
 rect(c,left,top,w,h,'#4b3a31');
 if(axis==='x'){
  for(const [dy,color]of [[1,'#675041'],[4,'#7c6048'],[7,'#95744e'],[12,'#5a4537'],[17,'#785c43']]){
   rect(c,left+2,top+dy,w-4,3,color);
  }
  for(let sx=left+14;sx<left+w;sx+=29){
   rect(c,sx,top+5,2,h-5,'#4a3a2e');rect(c,sx+1,top+6,1,10,'#796046');
  }
  rect(c,left-3,top+(face===0?1:h-5),w+6,3,'#ac8559');
  for(const sx of [left,left+w-5])rect(c,sx,top+1,5,h-1,'#5d4a38');
 }else{
  for(const [dx,color]of [[1,'#66513e'],[5,'#896a4d'],[10,'#9d7851'],[16,'#624d3a'],[22,'#7d6044']]){
   rect(c,left+dx,top+2,4,h-4,color);
  }
  for(let sy=top+8;sy<top+h;sy+=24){
   rect(c,left+3,sy,w-6,2,'#47392f');rect(c,left+3,sy+1,16,1,'#816449');
  }
  rect(c,left,top-2,3,h+4,'#aa8055');
 }
}

function furniture(c,o){
 const {x,y,w,h}=o;
 if(o.kind==='stool'){
  for(const dx of [2,11]){rect(c,x+dx,y,3,11,'#382923');rect(c,x+dx,y,1,8,'#a16d46');}
  rect(c,x-1,y-4,18,9,'#3f2c24');rect(c,x+1,y-6,14,10,'#613f31');
  rect(c,x,y-4,16,5,'#a8704d');rect(c,x+1,y-5,14,2,'#cb9669');rect(c,x+3,y,6,1,'#79503a');
  return;
 }
 if(o.kind==='post'){
  rect(c,x-3,y+15,w+6,7,'#252928');
  rect(c,x,y-32,w,h+28,'#564c40');
  rect(c,x+2,y-31,4,h+20,'#77644d');
  rect(c,x+w-5,y-30,5,h+19,'#3b372f');
  rect(c,x-1,y-34,w+2,4,'#88765a');
  rect(c,x-2,y+12,w+4,6,'#695c4a');
  return;
 }
 rect(c,x+2,y+h-7,w-1,5,'#4e3933');
 rect(c,x+6,y+h-9,4,8,'#2e2422');rect(c,x+w-11,y+h-9,4,8,'#2e2422');
 rect(c,x,y+3,w,h-12,'#614537');
 rect(c,x,y,w,5,'#9c744e');
 rect(c,x+2,y+5,w-4,h-16,'#805d46');
 rect(c,x+4,y+12,w-8,1,'#a57852');
 if(o.kind==='registration'){
  rect(c,x+20,y-4,30,15,'#402c24');
  for(const dx of [22,35]){
   rect(c,x+dx,y-3,12,12,'#d4b988');
   for(const dy of [0,3,6])rect(c,x+dx+2,y+dy,7,1,'#856b49');
  }
  bottle(c,x+8,y+6,'#475868',10);
  rect(c,x-3,y+12,w+6,13,'#422e26');
  rect(c,x-2,y+12,w+4,1,'#a78357');
  label(c,'REGISTRATION',x+w/2,y+22,9,'#edd49e');
  return;
 }
 rect(c,x+w-17,y+1,8,6,'#a68b64');
 rect(c,x+w-15,y+1,5,2,'#c7b08b');
 for(const [dx,dy] of [[10,7],[24,12],[37,5]]){
  rect(c,x+dx,y+dy,7,5,'#634732');rect(c,x+dx+2,y+dy+1,4,3,'#bf9863');
  rect(c,x+dx+1,y+dy,5,1,'#dec494');
 }
 for(const sx of [x-10,x+w+3]){rect(c,sx,y+14,7,11,'#563e31');rect(c,sx,y+14,7,2,'#887050');}
}

function lamp(c,x,y,time,visible){
 if(!visible({x,y},82))return;
 const pulse=.98+Math.sin(time*4.2+x*.09)*.05;
 c.save();
 const glow=c.createRadialGradient(x,y+11,1,x,y+11,67);
 glow.addColorStop(0,'#f3b76542');glow.addColorStop(1,'#ef9e4800');
 c.globalAlpha*=pulse;c.fillStyle=glow;c.fillRect(x-67,y-56,134,134);c.restore();
 rect(c,x-6,y-12,12,14,'#493632');
 rect(c,x-4,y-10,8,10,'#a97343');
 rect(c,x-2,y-9,4,7,'#f0b668');
 rect(c,x-1,y-8,2,4,'#ffe1a1');
 rect(c,x-8,y+2,16,2,'#51423a');
}

function label(c,text,x,y,size,color=trim){
 c.font=size+'px Georgia';c.textAlign='center';c.fillStyle=color;c.fillText(text,x,y);c.textAlign='start';
}

function dialogue(c,talks,guests,w,h,bounds,time){
 const zoom=w/(bounds.right-bounds.left),seen=new Set(),avoid=[];
 for(const talk of talks){
  const actor=guests.find(guest=>talk.id?guest.id===talk.id:guest.name===talk.speaker);
  if(!actor||seen.has(actor.id))continue;
  const anchorX=(actor.x-bounds.left)*zoom;
  const anchorY=(actor.y-bounds.top-(actor.role==='bartender'?22:38))*zoom;
  if(anchorX<0||anchorX>w||anchorY<0||anchorY>h)continue;
  const page=Number.isFinite(talk.until)?Math.floor(Math.max(0,time-(talk.until-5))/2.5):0;
  const bubble=drawWorldSpeech(c,{text:talk.line,name:actor.name,anchorX,anchorY,width:w,height:h,
   maxWidth:184,maxLines:4,topInset:52,bottomInset:36,avoid,page});
  if(bubble)avoid.push(bubble);
  seen.add(actor.id);
 }
}

export function drawDiagonArena(renderer,g,w,h,bounds){
 const c=renderer.ctx,arena=g.trainTest.arena;
 const visible=(o,pad=100)=>o.x+pad>bounds.left&&o.x-pad<bounds.right&&o.y+pad>bounds.top&&o.y-pad<bounds.bottom;
 floor(c,bounds);
 // The three rear alcoves lead to their labeled challenge rooms.
 for(const x of [7591,7708,7825])if(visible({x,y:4414},128))arch(c,x,ARENA_BOUNDS.y-17,109);
 drawGuildArches(c,g,visible);
 for(const x of [7578,7966])if(visible({x,y:4407},60))arch(c,x-16,ARENA_BOUNDS.y-25,32);
 if(visible({x:ARENA_RING.x+ARENA_RING.w/2,y:ARENA_RING.y+ARENA_RING.h/2},245))ring(c);
 const barX=ARENA_COUNTER.x+ARENA_COUNTER.w/2;
 if(visible({x:barX,y:ARENA_COUNTER.y-50},136))barBack(c);
 label(c,'WEAPON RACK',ARENA_RACK.x,ARENA_RACK.y-42,9);
 label(c,'THE LAMPLIT VAULT',barX,ARENA_COUNTER.y-119,13,'#e6c089');
 label(c,'MERIDIAN HALL',ARENA_STAIRS.x,ARENA_STAIRS.y+29,10);
 for(const [x,y] of lampPositions)lamp(c,x,y,g.time,visible);
 for(const [x,y]of ARENA_TORCHES)if(visible({x,y},70))torchGlow(c,x,y+arenaFloorProjection(x,y),g.time);
 renderer.drawWorldLoot(g,w,h);
 for(const p of g.players)if(arenaFighter(g,p)){
  const actor=arenaPracticePose(p);paintSwordCharge(c,actor,g.time,0);drawBowAim(c,actor,1,g.time,g);
 }
 const queue=[{depth:ARENA_COUNTER.y+ARENA_COUNTER.h,paint:()=>drawTavernCounter(c)}];
 if(visible(ARENA_RACK,70))queue.push({depth:ARENA_RACK.y+9,paint:()=>rack(c,ARENA_RACK)});
 for(const bench of ARENA_SEATING)if(visible(bench,Math.max(bench.w,bench.h)/2+38))
  queue.push({depth:bench.y-9,paint:()=>arenaSeating(c,{...bench,y:bench.y+arenaFloorProjection(bench.x,bench.y)})});
 drawArenaSpectators(renderer,g,bounds,queue);
 for(const [x,y]of ARENA_TORCHES)if(visible({x,y},70))queue.push({depth:y,paint:()=>torch(c,x,y+arenaFloorProjection(x,y),g.time)});
 for(const edge of ARENA_FENCE_EDGES){
  const {a,b}=edge;
  if(!visible({x:(a.x+b.x)/2,y:(a.y+b.y)/2},Math.hypot(b.x-a.x,b.y-a.y)/2+44))continue;
  for(const part of fenceSections(edge))if(visible({x:part.x,y:part.y},100))
   queue.push({depth:part.depth,paint:()=>c.drawImage(part.art,part.x,part.y)});
 }
 for(const o of ARENA_FURNITURE)if(visible(o))queue.push({depth:o.y+o.h,paint:()=>furniture(c,{...o,y:o.y+arenaFloorProjection(o.x+o.w/2,o.y+o.h/2)})});
 const guests=diagonArenaGuests(g),match=arenaLeagueMatch(g);
 const local=g.players.filter(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
 const talks=local.map(p=>arena?.talk[p.id]).filter(talk=>talk?.until>g.time);
 if(!talks.length){
  const exchange=local.map(p=>diagonArenaExchange(g,p)).find(Boolean);
  if(exchange)talks.push(exchange);
 }
 if(match?.phase==='active'&&match.telegraph){
  const k=match.telegraph,alpha=.18+.18*Math.sin(g.time*9);c.save();c.globalAlpha=alpha;c.strokeStyle='#efab69';c.lineWidth=3;
  c.beginPath();c.moveTo(k.x,k.y);c.lineTo(k.x+k.dx*k.range,k.y+k.dy*k.range);c.stroke();c.restore();
 }
 for(const p of [...guests,...g.players])if(visible(p)){
  queue.push({depth:p.y,paint:()=>{
   const talk=guests.includes(p)&&talks.find(line=>line.id?line.id===p.id:line.speaker===p.name);
   const elapsed=talk&&(talk.until!=null?g.time-talk.until+5:(g.time-(arena?.enteredAt||0))%57-talk.at);
   const actor=arenaPracticePose(p),height=arenaFloorHeight(p.x,p.y);
   renderer.animator.draw(c,{...actor,y:p.y+ARENA_DECK_HEIGHT+(p.role==='bartender'&&!p.moving&&!p.leagueEngaged&&!p.recovery?12:0),groundHeight:p.jumpHeight?0:height,kind:p.kind||'player',
    speechMouth:talk?speechMouth(talk.line,elapsed):undefined},g.time,PLAYER_RENDER_SIZE);
   drawManaWardSparkles(c,p,g.time);
   if(match?.actor===p&&match.phase==='active'){
    const y=p.y-51,ratio=Math.max(0,Math.min(1,p.hp/p.maxHp));rect(c,p.x-27,y,54,5,'#252421');rect(c,p.x-26,y+1,52*ratio,3,'#d79965');
   }
   if(p.recovery&&local.some(a=>Math.hypot(a.x-p.x,a.y-p.y)<106)){
    const y=p.y+arenaFloorProjection(p.x,p.y)-45,ratio=Math.max(0,Math.min(1,p.hp/p.maxHp));rect(c,p.x-22,y,44,4,'#252421');rect(c,p.x-21,y+1,42*ratio,2,'#9dbb88');
    if(p.leagueDrinking){const sx=p.x+5,sy=p.y+arenaFloorProjection(p.x,p.y)-20+Math.round(Math.sin(g.time*5)*2);rect(c,sx,sy,7,6,'#95663b');rect(c,sx+1,sy,5,2,'#f1d08a');rect(c,sx+7,sy+2,2,3,'#b89562');}
   }

  }});
 }
 for(const subject of queue.sort((a,b)=>a.depth-b.depth))subject.paint();
 if(match?.bolts)for(const shot of match.bolts){c.fillStyle=shot.style==='arrow'?'#e8cc91':'#f0bc7c';c.beginPath();c.arc(shot.x,shot.y-21,shot.style==='arrow'?2.4:4,0,Math.PI*2);c.fill();c.strokeStyle='#d7985f';c.beginPath();c.moveTo(shot.x,shot.y-21);c.lineTo(shot.x-shot.dx*12,shot.y-21-shot.dy*12);c.stroke();}
 c.save();c.translate(0,ARENA_DECK_HEIGHT);renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);c.restore();
 c.restore();
 drawTwilightWorld(renderer,g,w,h);
 const fighting=local.some(p=>arenaFighter(g,p));
 rect(c,14,13,143,33,'#232321e8');
 c.font='bold 11px system-ui';c.fillStyle=fighting?'#f5b485':'#d7c79d';
 c.fillText(match?'DUELLING LEAGUE':fighting?'RING · PVP ACTIVE':'GALLERY · SAFE',24,32);
 if(match){
  const relevant=local.some(p=>p.id===match.ownerId),text=match.phase==='countdown'?String(Math.max(1,Math.ceil(match.countdown))):match.phase==='approach'?'MEET IN THE RING':'DUEL · '+match.actor.name.toUpperCase();
  const subtitle=match.phase==='countdown'?match.actor.name+' · '+LEAGUE_RULES[match.tuning.rule].label:match.phase==='approach'?match.actor.name+' · '+LEAGUE_RULES[match.tuning.rule].label:relevant?LEAGUE_RULES[match.tuning.rule].label:'Spectating · safe';
  c.textAlign='center';c.font=match.phase==='countdown'?'bold 38px Georgia':'bold 14px system-ui';c.fillStyle='#eac695';c.fillText(text,w/2,25+(match.phase==='countdown'?18:0));c.font='11px system-ui';c.fillStyle='#ece0c7';c.fillText(subtitle,w/2,match.phase==='countdown'?58:40);c.textAlign='start';
 }
 const loan=local.map(arenaPracticeLoan).find(Boolean);if(loan){rect(c,14,49,178,17,'#232321e8');c.fillStyle='#d7c79d';c.font='10px system-ui';c.fillText('PRACTICE · '+loan.label,22,61);}
 dialogue(c,talks,guests,w,h,bounds,g.time);
 for(const p of local){
  const prompt=diagonArenaPrompt(g,p);
  if(!prompt)continue;
  c.font='bold 11px system-ui';c.textAlign='center';c.fillStyle='#f0d8a7';
  c.fillText(actionInputLabel(g,p,'interact')+' · '+prompt,w/2,h-23);
  c.textAlign='start';break;
 }
 drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
}
