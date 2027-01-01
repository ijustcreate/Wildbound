import {box,cut,line,oval,glow,relief} from './regions/sister-temple/sister-pixels.mjs';
import {MOONBLOSSOM_BOUNDS,MOONBLOSSOM_HEARTH,SANCTUM_FLOOR,SANCTUM_FIXTURES,SANCTUM_RUNE} from './moonblossom-sanctum-layout.mjs';
import {drawFlooFlame} from './floo-art.mjs';
import {drawFlooRune} from './floo-knowledge.mjs';
import {STALKER_HOLES} from './moonblossom-stalker-holes.mjs';

// A fixed native palette. Stone goes through blue-violet, not dingy grey;
// the warmer magenta foliage and pale gold metal make the cool light legible.
const ink='#101228',shadow='#171832',slate=['#15172e','#252443','#363251','#51456f','#70618b','#8980a4','#b0a4c6','#d1c4de'];
const lavender=['#332353','#4b2c78','#7650ad','#a479eb','#cfb8ff','#f2e6ff'];
const bloom=['#391f4e','#542363','#772c79','#a53b9e','#d55cb9','#f98bce','#ffd1ec'];
const gold=['#553344','#83614a','#b78b60','#ecc795','#ffedbc'];
const moss=['#233442','#31534f','#4f6860','#647d78'];
const TWOPI=Math.PI*2;
const rand=(a,b=0)=>{const n=Math.sin(a*127.1+b*311.7+17.77)*43758.5453;return n-Math.floor(n);};
const choose=(arr,a,b)=>arr[Math.min(arr.length-1,Math.floor(rand(a,b)*arr.length))];
const strokePoly=(c,pts,color,w=1)=>line(c,color,[...pts,pts[0]],w);
function canvas(w,h){const image=document.createElement('canvas');image.width=w;image.height=h;const ctx=image.getContext('2d');ctx.imageSmoothingEnabled=false;return {image,ctx};}
const r=(c,x,y,w,h,a)=>box(c,x,y,w,h,a);
function clipped(c,pts,fn){c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();fn();c.restore();}
function rings(c,x,y,rx,ry,color,width=1){
 const pts=[];for(let k=0;k<68;k++){const t=k/68*TWOPI;pts.push([x+Math.cos(t)*rx,y+Math.sin(t)*ry]);}strokePoly(c,pts,color,width);
}
function diamond(c,x,y,h,w,a){cut(c,a,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]]);}
function star(c,x,y,size=2,tint='#f3dbff'){
 r(c,x-size,y,2*size+1,1,tint);r(c,x,y-size,1,2*size+1,tint);r(c,x,y,1,1,'#fffaff');
}
function stone(c,x,y,w,h,seed=0,shade=3){
 relief(c,x,y,w,h,slate,shade);
 if(h>5)for(let j=0;j<2;j++){
  const px=x+3+Math.floor(rand(seed+j,x)*(w-5)),py=y+3+Math.floor(rand(y+j,seed)*(h-5));
  r(c,px,py,2,1,slate[Math.max(1,shade-1)]);}
 if(w>10&&rand(x,y+seed)>.65){const px=x+Math.floor(w*.44);line(c,slate[shade-1],[[px,y+2],[px-2,y+5],[px,y+7]],1);}
}
function ringArt(c){
 const {x,y,rx,ry}=SANCTUM_RUNE;
 oval(c,x,y+6,rx+4,ry+4,ink);oval(c,x,y+4,rx+3,ry+2,slate[2]);oval(c,x,y,rx+2,ry+2,slate[5]);
 oval(c,x,y,rx,ry,slate[3]);oval(c,x,y,rx-5,ry-4,'#5b4c7d');oval(c,x,y,rx-9,ry-7,'#30294e');
 glow(c,x,y,rx+7,'#a06fec82',.68);
 rings(c,x,y,rx-6,ry-4,'#8a69ad',2);rings(c,x,y,rx-10,ry-8,'#c9a3fa',1);rings(c,x,y,rx-19,ry-14,'#b38cf0',1);rings(c,x,y,rx-31,ry-21,'#7e59c4',1);
 const pts=[];for(let k=0;k<8;k++){const a=k*Math.PI/4;pts.push([Math.round(x+Math.cos(a)*34),Math.round(y+Math.sin(a)*22)]);}
 strokePoly(c,pts,'#dfc5ff',1);
 for(let k=0;k<8;k++){
  const a=k*Math.PI/4,b=pts[(k+3)%8];line(c,'#9670d9',[pts[k],b],1);
  const u=x+Math.cos(a)*(rx-15),v=y+Math.sin(a)*(ry-11);
  diamond(c,Math.round(u),Math.round(v),4,3,'#c6a4fb');
  diamond(c,Math.round(u),Math.round(v),1,1,'#efe7ff');
  const qx=x+Math.cos(a+.2)*(rx-25),qy=y+Math.sin(a+.2)*(ry-16);
  r(c,qx-1,qy-1,3,1,'#c7a8fb');r(c,qx,qy,1,3,'#ad8be9');
 }
 diamond(c,x,y,9,13,'#d7bfff');diamond(c,x,y,6,9,'#46396c');diamond(c,x,y,2,3,'#f1dfff');
 // tesserae breaks in the outer bezel
 for(let k=0;k<32;k++){let a=k*TWOPI/32;const u=x+Math.cos(a)*(rx+1),v=y+Math.sin(a)*(ry+1);
  r(c,u-1,v,3,1,k%4===0?'#e6d5e9':slate[2]);}
}
function masonryEdge(c,pts){
 const p=pts.map(([x,y])=>[x,y+6]);cut(c,'#12182c',p);cut(c,slate[2],pts);strokePoly(c,pts,slate[4],3);
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/17);for(let j=0;j<n;j++){const t=j/n,u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t;diamond(c,Math.round(u),Math.round(v),2,4,j%3?slate[4]:slate[5]);}}
}
function darkWoodland(c){
 r(c,0,0,560,520,'#0d162b');
 for(let y=0;y<520;y+=8)for(let x=0;x<560;x+=8){const n=rand(x,y);if(n>.44)r(c,x,y,8,8,n>.85?'#1e2640':n>.65?'#19233b':'#141e34');}
 // Distant foliage silhouettes, never active collision or false trails.
 for(let k=0;k<37;k++){
  const side=k%4,base=k*23,rx=20+Math.floor(rand(k,8)*17),ry=12+Math.floor(rand(k,3)*8);
  const x=side===0?10+rand(k,7)*22:side===1?525+rand(k,7)*33:rand(k,8)*560;
  const y=side<2?rand(k,9)*520:side===2?12+rand(k,3)*32:500+rand(k,3)*20;
  oval(c,x,y+8,rx,ry,'#10192c');oval(c,x,y,rx,ry,'#1d2641');
  for(let j=0;j<8;j++)oval(c,x+(rand(k,j)-.5)*rx*1.6,y+(rand(j,k)-.5)*ry*1.7,5+rand(k,j+10)*8,4+rand(j+4,k)*4,choose(['#232841','#28304d','#2b2b47'],k,j));
 }
}
function northRetainingWall(c){
 // Visual top edge is behind actual floor edge, with carved alcoves.
 const wall=[[112,99],[183,72],[377,72],[448,100],[430,116],[374,105],[186,105],[132,119]];
 cut(c,shadow,wall);
 cut(c,slate[2],[[113,99],[180,66],[380,66],[447,99],[444,104],[378,87],[182,87],[116,106]]);
 line(c,slate[5],[[109,100],[177,65],[383,65],[451,100]],3);
 for(let y=80;y<110;y+=9)for(let x=145+(y%2)*7;x<420;x+=17)if((x>180&&x<380)||y>97)stone(c,x,y,16,8,x+y,2);
 for(const x of [150,410]){r(c,x-7,51,14,50,shadow);r(c,x-5,54,10,45,slate[3]);r(c,x-6,51,12,6,slate[5]);}
}
function floorArt(c){
 darkWoodland(c);
 masonryEdge(c,SANCTUM_FLOOR);
 const inset=SANCTUM_FLOOR.map(([x,y])=>[280+(x-280)*.972,280+(y-280)*.972]);
 cut(c,slate[3],inset);
 clipped(c,inset,()=>{
  // Weathered ashlar with alternating offsets, carefully colored seams.
  for(let y=68;y<=494;y+=17){
   const row=Math.floor((y-68)/17),offset=(row%2)*14;
   for(let x=21-offset;x<=540;x+=28){
    const n=rand(x,y),shade=n>.84?4:n>.12?3:2;
    r(c,x,y,28,17,slate[1]);r(c,x+1,y+1,26,15,slate[shade]);
    r(c,x+1,y+1,25,1,slate[shade+1]);
    r(c,x+1,y+2,1,13,slate[Math.min(5,shade+1)]);
    r(c,x+2,y+15,24,1,slate[shade-1]);
    if(n>.78){line(c,slate[shade-1],[[x+20,y+15],[x+15,y+10],[x+16,y+7]],1);r(c,x+4,y+4,3,1,slate[shade+1]);if(n>.94){line(c,slate[shade-1],[[x+15,y+10],[x+8,y+8],[x+3,y+11]],1);r(c,x+4,y+11,3,1,moss[2]);}}
    else {r(c,x+3+Math.floor(rand(y,x)*15),y+5+Math.floor(rand(x,y+11)*7),2,1,slate[shade+1]);}
   }
  }
  // Processional borders: laid tesserae mark deliberate paths; no collision.
  for(const x of [233,327]){
   r(c,x-2,102,5,371,slate[1]);r(c,x-1,103,3,369,'#746683');
   for(let y=105;y<473;y+=13){r(c,x-1,y,3,3,slate[5]);r(c,x,y+6,1,2,lavender[1]);}
  }
  for(const y of [202,346]){
   r(c,85,y-1,390,4,slate[1]);r(c,85,y,390,1,slate[5]);
   for(let x=96;x<472;x+=17)diamond(c,x,y+1,2,3,slate[6]);
  }
  // A short, visibly accessible stair skirt joins the dais, and a smaller
  // radial floor accent points to the south from the travel hearth.
  for(let row=0;row<6;row++){
   const width=92-row*4,y=152-row*5;
   r(c,280-width/2,y,width,5,slate[1]);r(c,280-width/2+1,y,width-2,2,slate[5]);r(c,280-width/2+1,y+2,width-2,2,slate[3]);}
  for(let j=0;j<3;j++){const y=471+j*5;diamond(c,280,y,3,10+j*4,j%2?gold[2]:slate[5]);}
  // Fallen blossom petals and low moss at irregular edges.
  for(let k=0;k<190;k++){
   const side=k%2?0:1,x=(side?70:490)+(rand(k,11)-.5)*110,y=110+rand(k,29)*365;
   if(rand(k,7)>.32){r(c,x,y,2+(k%3===0),1,choose([bloom[2],bloom[3],bloom[4],bloom[5]],k,8));if(k%9===0)r(c,x+1,y+1,1,1,bloom[5]);}
   else r(c,x,y,rand(k,6)*4+2,2,choose(moss,k,3));
  }
  for(let k=0;k<42;k++){const x=200+rand(k,35)*160,y=180+rand(k,12)*218;if(Math.hypot(x-280,y-269)>79)r(c,x,y,2,1,choose([bloom[3],bloom[4],slate[6]],k,5));}
  // Small, intentional garden pockets at the feet of each tree. Leave a
  // clear central stride; foliage and scattered blossoms fade at the edges.
  for(const o of SANCTUM_FIXTURES.filter(v=>v.kind==='tree')){
   for(let k=0;k<10;k++){
    const x=o.x+(rand(k,o.seed)-.5)*54,y=o.y+5+rand(o.seed,k)*15;
    if(k%3===0){r(c,x-3,y,6,2,moss[1]);r(c,x-1,y-2,2,3,moss[2]);r(c,x+1,y-3,1,3,moss[3]);}
    else {r(c,x-2,y,3,1,moss[2]);r(c,x-1,y-2,1,3,moss[1]);r(c,x-2,y-3,3,2,bloom[3+k%2]);r(c,x-1,y-4,1,1,bloom[6]);}
   }
  }
  // Old engraved, flat medallions in the quiet west/east alcoves. They are
  // deliberately smaller and dimmer than the primary illuminated ritual.
  for(const x of [99,461]){
   const y=269;oval(c,x,y,13,8,slate[2]);rings(c,x,y,11,6,slate[5],1);diamond(c,x,y,4,6,lavender[1]);diamond(c,x,y,2,3,slate[5]);
  }
  // Deep blue-violet cast shadows distinguish open moonlight from canopy;
  // local warm lantern spills and rune glow are painted after this wash.
  for(const [x,y,rx] of [[48,208,126],[512,211,126],[65,434,116],[495,434,115],[280,86,113]])glow(c,x,y,rx,'#161f576b',.75);
  glow(c,278,216,135,'#a080c52a',.7);
  // Ambient gradients painted once onto native-resolution ground.
  for(const o of SANCTUM_FIXTURES){
   if(o.kind==='tree')oval(c,o.x,o.y+3,23*o.scale,8*o.scale,'#12182799');
   else if(o.kind==='lantern')glow(c,o.x,o.y-5,37,'#f8a34b66',.79);
   else if(o.kind==='column'||o.kind==='offering')oval(c,o.x+6,o.y+5,o.rx+9,o.ry-1,'#14172c8b');
  }
  ringArt(c);
  glow(c,280,143,66,'#b06be76b',.76);
  glow(c,280,438,30,'#3ca89159',.8);
 });
 northRetainingWall(c);
}
function pillar(c,o){
 const {x,y,seed}=o,wide=o.rx>12,W=wide?26:22,H=wide?69:55;
 oval(c,x+4,y+4,W*.78,5,'#15162d91');
 // squared base and cap; inset face, light-catching carved edges.
 stone(c,x-W/2-5,y-9,W+10,10,seed,3);
 stone(c,x-W/2-3,y-17,W+6,9,seed+2,4);
 r(c,x-W/2,y-H,W,H-17,ink);r(c,x-W/2+1,y-H+1,W-2,H-19,slate[3]);
 r(c,x-W/2+2,y-H+2,3,H-20,slate[5]);r(c,x-W/2+5,y-H+2,2,H-20,slate[4]);
 r(c,x+W/2-5,y-H+2,3,H-20,slate[2]);
 r(c,x-W/2+8,y-H+10,W-16,H-37,slate[2]);
 r(c,x-W/2+9,y-H+11,W-18,H-39,lavender[1]);r(c,x-W/2+10,y-H+12,1,H-41,lavender[3]);
 for(let j=0;j<3;j++){diamond(c,x,y-H+17+j*9,3,3,lavender[2+j%2]);r(c,x,y-H+17+j*9,1,1,lavender[4]);}
 stone(c,x-W/2-4,y-H-8,W+8,9,seed+3,4);stone(c,x-W/2-2,y-H-13,W+4,6,seed,5);
 r(c,x-W/2+3,y-H-10,W-6,1,gold[2]);
 if(seed%2){r(c,x-3,y-H-10,6,2,gold[3]);r(c,x-1,y-H-12,2,2,gold[3]);}
}
function banner(c,o){
 const {x,y,seed}=o,dir=seed%2?1:-1;
 oval(c,x,y,7,3,'#15162b80');r(c,x-2,y-53,4,54,ink);r(c,x-1,y-53,1,53,slate[5]);
 r(c,x-10,y-57,20,3,gold[0]);r(c,x-9,y-57,18,1,gold[3]);r(c,x-1,y-62,3,5,gold[3]);
 // Shaped lower points, a pendulous fabric silhouette and highlight folds.
 cut(c,ink,[[x-10,y-54],[x+10,y-54],[x+10,y-17],[x,y-11],[x-10,y-17]]);
 cut(c,seed%2?'#663078':'#45295e',[[x-8,y-53],[x+8,y-53],[x+8,y-19],[x,y-14],[x-8,y-19]]);
 r(c,x-7,y-53,1,31,gold[2]);r(c,x+6,y-53,1,31,'#a57f9b');r(c,x+dir*3,y-52,2,31,'#b760ad55');
 line(c,gold[2],[[x-7,y-21],[x,y-16],[x+7,y-21]],1);
 diamond(c,x,y-37,8,5,gold[2]);diamond(c,x,y-37,5,3,lavender[2]);diamond(c,x,y-37,2,1,gold[4]);r(c,x-1,y-28,3,1,gold[2]);
 r(c,x-4,y-2,8,4,slate[4]);
}
function statue(c,o){
 const {x,y}=o;
 // Deep arched niche and carved crown, separate platform reads as masonry.
 oval(c,x,y+3,51,10,'#151629b3');
 cut(c,ink,[[x-48,y-28],[x-48,y-105],[x-38,y-119],[x-16,y-129],[x+16,y-129],[x+38,y-119],[x+48,y-105],[x+48,y-28]]);
 cut(c,slate[3],[[x-43,y-30],[x-43,y-103],[x-33,y-115],[x-17,y-123],[x+17,y-123],[x+33,y-115],[x+43,y-103],[x+43,y-30]]);
 cut(c,'#211a3c',[[x-36,y-34],[x-36,y-101],[x-26,y-111],[x-13,y-116],[x+13,y-116],[x+26,y-111],[x+36,y-101],[x+36,y-34]]);
 line(c,slate[6],[[x-42,y-32],[x-42,y-103],[x-32,y-114],[x-15,y-121],[x+15,y-121],[x+32,y-114],[x+42,y-103],[x+42,y-32]],2);
 line(c,lavender[1],[[x-38,y-35],[x-38,y-101],[x-28,y-112],[x-15,y-117],[x+15,y-117],[x+29,y-112],[x+38,y-101]],1);
 diamond(c,x,y-126,5,9,gold[2]);diamond(c,x,y-126,3,4,lavender[4]);
 // Pedestal reliefs and front limestone steps.
 for(let j=0;j<3;j++)stone(c,x-40+j*6,y-6-j*7,80-j*12,7,j+30,4);
 stone(c,x-25,y-34,50,14,9,3);r(c,x-23,y-34,46,2,slate[6]);
 stone(c,x-19,y-39,38,7,10,4);diamond(c,x,y-27,5,7,lavender[2]);
 // Hand-painted original figure: carved hood, cloak, shaped sleeves, moon orb.
 cut(c,'#15142b',[[x-24,y-42],[x-22,y-66],[x-16,y-96],[x-10,y-107],[x,y-112],[x+11,y-106],[x+16,y-95],[x+20,y-69],[x+25,y-42]]);
 cut(c,'#5c4e80',[[x-22,y-43],[x-21,y-65],[x-15,y-92],[x-10,y-105],[x,y-109],[x+9,y-105],[x+14,y-91],[x+17,y-66],[x+23,y-43]]);
 cut(c,'#786694',[[x-20,y-45],[x-14,y-66],[x-12,y-88],[x-3,y-94],[x-4,y-68],[x-9,y-45]]);
 cut(c,'#43385f',[[x+4,y-94],[x+12,y-88],[x+16,y-61],[x+23,y-43],[x+10,y-45],[x+8,y-61]]);
 cut(c,'#a794b9',[[x-13,y-92],[x-12,y-101],[x-6,y-108],[x+5,y-108],[x+11,y-101],[x+12,y-92],[x+1,y-87]]);
 cut(c,'#2b2545',[[x-8,y-100],[x-5,y-104],[x+5,y-104],[x+9,y-99],[x+8,y-93],[x+2,y-90],[x-5,y-93]]);
 r(c,x-4,y-98,2,1,lavender[4]);r(c,x+3,y-98,2,1,lavender[4]);r(c,x-1,y-94,3,1,slate[5]);
 // Arms ease around orb rather than merge into it.
 cut(c,'#9a86af',[[x-14,y-86],[x-20,y-82],[x-21,y-71],[x-12,y-66],[x-2,y-72],[x-6,y-78],[x-10,y-74]]);
 cut(c,'#6a5d86',[[x+14,y-86],[x+20,y-82],[x+21,y-70],[x+12,y-66],[x+2,y-72],[x+6,y-78],[x+10,y-74]]);
 line(c,'#b09ccb',[[x-11,y-62],[x-12,y-50],[x-17,y-44]],2);
 line(c,'#8f7da7',[[x-2,y-64],[x-3,y-45]],2);
 line(c,'#ad99bb',[[x+8,y-63],[x+9,y-51],[x+15,y-44]],1);
 glow(c,x,y-77,27,'#a368f995',.9);oval(c,x,y-77,11,11,'#291c4d');oval(c,x,y-78,9,9,'#9061c9');oval(c,x,y-79,7,7,'#c59dfa');
 oval(c,x-1,y-80,5,5,'#ece0ff');r(c,x-3,y-83,4,2,'#fff7ff');r(c,x+3,y-74,2,1,'#e2d1ff');
}
function lantern(c,o){
 const {x,y,seed}=o;
 oval(c,x,y,10,4,'#15162f99');stone(c,x-8,y-4,16,5,seed,4);stone(c,x-5,y-13,10,9,seed,3);
 r(c,x-5,y-22,10,10,'#33213b');r(c,x-4,y-21,8,8,'#a34b46');
 r(c,x-3,y-20,5,7,'#ffc07a');r(c,x-2,y-20,3,5,'#ffe6a0');
 r(c,x-7,y-24,14,3,gold[1]);r(c,x-6,y-24,12,1,gold[3]);r(c,x-1,y-27,3,3,gold[1]);
 r(c,x-4,y-22,1,9,gold[0]);r(c,x+3,y-22,1,9,gold[0]);
}
function lanternGlow(c,o,time){const {x,y,seed}=o,flicker=.65+.32*Math.sin(time*5.9+seed);c.save();c.globalAlpha*=flicker;glow(c,x,y-18,19,'#ffad5558',1.1);r(c,x-1+Math.round(Math.sin(time*6+seed)),y-18,2,3,'#fff4ba');c.restore();}
function offering(c,o){
 const {x,y,seed}=o;
 oval(c,x+4,y+3,20,7,'#13152599');stone(c,x-17,y-9,34,12,seed,3);stone(c,x-20,y-16,40,7,seed,4);
 r(c,x-12,y-17,24,2,'#b18bc6');oval(c,x,y-19,8,3,gold[1]);oval(c,x,y-20,7,2,gold[3]);
 for(let i=0;i<5;i++){const a=(i-2)*4;r(c,x+a,y-24-i%2,2,4,['#d7baff','#8d5ed9','#d4a4f0'][i%3]);}
 for(const a of [-12,12]){r(c,x+a-1,y-26,3,9,'#ded1aa');r(c,x+a,y-29,1,3,'#fff1ad');r(c,x+a-1,y-28,3,1,'#f4b462');}
}
function lowwall(c,o){
 const {x,y,seed}=o;
 oval(c,x,y+3,25,4,'#17182daa');
 for(let j=0;j<3;j++)stone(c,x-21+j*14,y-14,14,15,seed+j,3);
 stone(c,x-23,y-18,46,4,seed,4);
 // moss/flowers in the old stone joints
 r(c,x-15,y-19,9,2,moss[1]);r(c,x+10,y-19,4,2,moss[2]);
 for(let j=0;j<3;j++){r(c,x-17+j*4,y-20,2,2,bloom[4]);r(c,x-16+j*4,y-21,1,1,bloom[5]);}
}
function tree(c,o){
 // Branches first, then an irregular canopy of connected indexed clusters.
 // All coordinates are rounded to the world pixel grid, not soft vector art.
 const {x,y,seed,scale:s=1}=o;
 const tx=u=>x+u*s,ty=v=>y+v*s;
 const local=(points)=>points.map(([u,v])=>[tx(u),ty(v)]);
 cut(c,'#23182e',local([[-15,2],[-8,-6],[-7,-33],[-19,-53],[-18,-58],[-5,-48],[-2,-62],[7,-64],[8,-51],[21,-60],[24,-54],[9,-35],[9,-5],[17,2],[4,3],[0,-1],[-5,3]]));
 cut(c,'#694359',local([[-10,0],[-5,-8],[-4,-32],[-16,-52],[-13,-53],[-1,-43],[2,-60],[6,-59],[6,-43],[20,-55],[19,-53],[6,-31],[6,-8],[12,0],[3,1],[0,-4],[-4,1]]));
 cut(c,'#9e6d75',local([[-6,-6],[-2,-11],[-2,-34],[-9,-44],[-8,-48],[2,-38],[3,-52],[5,-45],[4,-23],[2,-10],[5,-4],[0,-7],[-2,-4]]));
 line(c,'#32243d',local([[2,-4],[1,-18],[5,-28],[4,-34]]),2);
 const lobes=[[-34,-60,17,14],[-18,-79,20,18],[7,-84,22,18],[30,-69,20,17],[39,-49,15,14],[15,-57,28,22],[-12,-57,27,23],[-35,-44,18,16],[-1,-39,23,14],[17,-36,18,13]];
 // Layered dark fringe makes every crown silhouette intentionally asymmetric.
 for(const [i,b] of lobes.entries()){
  const [u,v,rx,ry]=b,du=(rand(seed,i)-.5)*9,dv=(rand(i,seed)-.5)*8;
  oval(c,tx(u+du),ty(v+dv),Math.round(rx*s),Math.round(ry*s),bloom[0]);
  oval(c,tx(u+du-1),ty(v+dv-2),Math.round((rx-2)*s),Math.round((ry-2)*s),i%4===0?'#603267':bloom[1]);
  for(let j=0;j<4;j++){
   const a=(i*.84+j*1.72+seed*.14),px=tx(u+du+Math.cos(a)*rx*.83),py=ty(v+dv+Math.sin(a)*ry*.77);
   oval(c,px,py,3+rand(i+j,seed)*6,3+rand(seed,i+j)*4,bloom[(j%2)+1]);
  }
 }
 // Clusters built from flowers in dark-to-light order. Selection depends on
 // height and left illumination so the canopy has depth, not white noise.
 for(let k=0;k<180;k++){
  const b=lobes[Math.floor(rand(seed,k+80)*lobes.length)],u=(rand(k,seed+40)-.5)*b[2]*1.65+b[0],
   v=(rand(seed+80,k)-.5)*b[3]*1.65+b[1],px=tx(u),py=ty(v);
  const shade=Math.max(1,Math.min(5,Math.floor(4-((v+80)/70)*2+(rand(k,seed)>.69?1:0)+(u<-10?.5:0)+(seed%3===0?.32:seed%3===1?-.27:0))));
  const size=Math.max(2,Math.round((3+rand(k,seed+1)*4)*s));
  if(k%5!==0){
   oval(c,px,py,size,Math.max(2,Math.floor(size*.74)),bloom[shade]);
   r(c,px-2,py-2,Math.max(2,size-1),1,bloom[Math.min(6,shade+1)]);
   if(k%7===0){r(c,px-1,py-3,2,2,bloom[Math.min(6,shade+2)]);r(c,px+2,py,2,1,bloom[Math.min(6,shade+1)]);}
  }else{
   const a=Math.max(1,Math.round(s*2)),tint=bloom[Math.min(6,shade+1)];r(c,px-a,py,2*a+1,1,tint);r(c,px,py-a,1,2*a+1,tint);
   r(c,px,py,1,1,k%3===0?'#fff0c6':bloom[6]);
  }
 }
 // A few overhanging blossom clusters with visible twigs at the very bottom.
 for(let k=0;k<5;k++){const px=tx(-36+k*18+(rand(k,seed)-.5)*7),py=ty(-29+rand(seed,k)*7);line(c,'#53314e',[[px,py-9],[px+2,py-2]],1);r(c,px-2,py-2,5,3,bloom[4]);r(c,px-1,py-3,2,1,bloom[6]);}
}
let cache;
function build(){
 const ground=canvas(MOONBLOSSOM_BOUNDS.w,MOONBLOSSOM_BOUNDS.h);floorArt(ground.ctx);
 const fixtures=new Map();
 for(const o of SANCTUM_FIXTURES){
  const art=canvas(o.kind==='tree'?160:130,o.kind==='statue'?166:o.kind==='tree'?155:110);
  const anchor={x:art.image.width/2,y:art.image.height-12};
  art.ctx.translate(anchor.x-o.x,anchor.y-o.y);
  ({tree,pillar,column:pillar,banner,statue,lantern,offering,'low-wall':lowwall}[o.kind]||offering)(art.ctx,o);
  fixtures.set(o,{image:art.image,x:o.x-anchor.x,y:o.y-anchor.y});
 }
 return {ground:ground.image,fixtures};
}
function artCache(){return cache??=build();}
export function drawMoonblossomGround(c){c.drawImage(artCache().ground,0,0);}
export function moonblossomFixtureEntries(c,actors,time,creepImage=null){
 return SANCTUM_FIXTURES.map(o=>{
  const a=artCache().fixtures.get(o);
  const fade=o.kind==='tree'&&actors.some(p=>p.y<o.y+o.ry&&p.y>o.y-102*(o.scale||1)&&Math.abs(p.x-o.x)<48*(o.scale||1))||
   ['statue','column','banner'].includes(o.kind)&&actors.some(p=>p.y<o.y+o.ry&&p.y>o.y-(o.kind==='statue'?126:65)&&Math.abs(p.x-o.x)<o.rx+6);
  return {depth:o.y+o.ry,paint:()=>{c.save();if(fade)c.globalAlpha=.38;c.drawImage(creepImage?.(o,a)||a.image,Math.round(a.x),Math.round(a.y));if(o.kind==='lantern')lanternGlow(c,o,time);c.restore();}};
 });
}
export function drawMoonblossomHearth(c,time,known=true,lit=true,tint=false){
 const o=MOONBLOSSOM_HEARTH,x=o.x,y=o.y;
 oval(c,x,y+2,30,7,'#12172bb3');
 // Distinct moon-shaped hearth that reads as a usable fireplace, not portal.
 stone(c,x-29,y-8,58,12,4,3);stone(c,x-25,y-16,50,9,7,4);
 cut(c,ink,[[x-24,y-16],[x-24,y-32],[x-15,y-47],[x-5,y-51],[x+5,y-51],[x+15,y-47],[x+24,y-32],[x+24,y-16]]);
 cut(c,slate[3],[[x-21,y-15],[x-21,y-31],[x-13,y-44],[x-4,y-47],[x+4,y-47],[x+13,y-44],[x+21,y-31],[x+21,y-15]]);
 cut(c,'#232037',[[x-15,y-15],[x-15,y-30],[x-9,y-38],[x-3,y-41],[x+3,y-41],[x+9,y-38],[x+15,y-30],[x+15,y-15]]);
 line(c,slate[5],[[x-20,y-17],[x-20,y-31],[x-12,y-43],[x-4,y-47],[x+4,y-47],[x+12,y-43],[x+20,y-31]],2);
 r(c,x-20,y-15,4,9,slate[5]);r(c,x+16,y-15,4,9,slate[3]);r(c,x-11,y-13,22,4,'#51433b');
 diamond(c,x,y-48,4,5,gold[3]);drawFlooRune(c,x+27,y-24,known);
 if(lit){c.save();c.translate(x,y-11);drawFlooFlame(c,time,tint||true);c.restore();}
}
export function drawMoonblossomAmbient(c,time,{handheld=false}={}){
 const {x,y,rx,ry}=SANCTUM_RUNE;
 // Modest emissive highlights move in the existing drawing, no full-screen
 // compositing, no per-frame sprite generation or large intermediate surfaces.
 const phase=(time*.15)%1;
 c.save();c.globalAlpha=.48+.25*Math.sin(time*2.1);
 for(let k=0;k<4;k++){const a=(phase+k/4)*TWOPI;star(c,Math.round(x+Math.cos(a)*(rx-11)),Math.round(y+Math.sin(a)*(ry-8)),2,lavender[4]);}
 c.globalAlpha=.65+.22*Math.sin(time*2.6);star(c,283,75,2,lavender[4]);
 c.restore();
 const count=handheld?14:27;
 const trees=SANCTUM_FIXTURES.filter(o=>o.kind==='tree');
 for(let k=0;k<count;k++){
  const p=(rand(k,6)+time*(.045+rand(k,7)*.025))%1,tree=trees[k%trees.length],
   px=tree.x+(rand(k,8)-.5)*82+Math.sin(p*6+k)*7,py=tree.y-65+p*71;
  c.globalAlpha=.7*Math.sin(p*Math.PI);
  r(c,px,py,k%3===0?3:2,1,bloom[4+(k%2)]);if(k%5===0)r(c,px+1,py-1,1,2,bloom[5]);
 }
 c.globalAlpha=1;
}
export function drawMoonblossomMap(c){
 // Exact footprint topology. Use continuous paths for this scaled HUD map,
 // not one-pixel world-art scanlines (those gap when the radar raster ratio
 // is noninteger). Mark each blocked wall mouth as a dark violet aperture.
 const ellipse=(x,y,rx,ry,fill,stroke=false)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}};
 r(c,0,0,560,520,'#10182a');
 c.beginPath();SANCTUM_FLOOR.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle='#807596';c.fill();c.strokeStyle='#b2a3c5';c.lineWidth=3;c.stroke();
 const {x,y,rx,ry}=SANCTUM_RUNE;ellipse(x,y,rx,ry,'#655487','#e3c0ff');
 c.beginPath();c.moveTo(x,y-9);c.lineTo(x+12,y);c.lineTo(x,y+9);c.lineTo(x-12,y);c.closePath();c.fillStyle='#f1d4ff';c.fill();
 for(const o of SANCTUM_FIXTURES){if(o.kind==='tree')ellipse(o.x,o.y,o.rx+8,o.ry+5,'#ce75b6');else if(o.kind==='lantern')ellipse(o.x,o.y,5,5,'#eec593');else r(c,o.x-o.rx,o.y-o.ry,o.rx*2,o.ry*2,o.kind==='statue'?'#e1cfdd':'#493b5b');}
 for(const h of STALKER_HOLES){const f=h.foot;r(c,f.left,f.top,f.right-f.left,f.bottom-f.top,'#302341');ellipse(h.x,h.y-8,10,7,'#9675b1');ellipse(h.x,h.y-8,7,5,'#21152e');r(c,h.x-1,h.y-7,2,2,'#bda1d6');}
 const h=MOONBLOSSOM_HEARTH;r(c,h.x-13,h.y-8,26,16,'#67d3ac');r(c,h.x-7,h.y-3,14,6,'#164d47');
}
