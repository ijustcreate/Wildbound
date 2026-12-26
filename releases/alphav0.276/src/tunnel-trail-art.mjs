import {drawTownBarrel as barrel} from './thanksgiving-town-art.mjs';
import {drawAlleyCargoCrate as crate} from './alley-perimeter-art.mjs';
import {drawCastleLily as lily} from './wild-castle-exterior-stacks.mjs';
import {drawGreyhavenFixture as fixture} from './wild-castle-furniture-stacks.mjs';
import {drawTownBell} from './brinebell-bell.mjs';
import {drawJungleFern as fern} from './fern-art.mjs';
import {drawWovenRug} from './hogwarts-divination-art.mjs';
import {armillary} from './hogwarts-astronomy-tower-art.mjs';
import {drawGalleryLantern as lantern} from './museum-gallery-art.mjs';
import {drawStarterChest} from './starter-chest.mjs';
import {wheel,glow,star,oval,rect,line} from './case-pixels.mjs';
import {stations} from './tunnel-secrets.mjs';

function paw(c,x,y,color){
 oval(c,x,y,4,3,color);
 for(const [dx,dy] of [[-5,-4],[-2,-7],[2,-7],[5,-4]])oval(c,x+dx,y+dy,1,2,color);
}
const damp=(x,y)=>x<1370&&!(x>1100&&y>380);
export function trailFloor(c,{routes},seed){
 // Broken stretches of the old stone road, clipped to the existing dry floor.
 for(const path of routes)for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[x,y]=path[i],d=Math.hypot(x-a,y-b);
  if(x>1340&&x<1700&&y>430||x<320||x===608)continue;
  for(let j=5;j<d;j+=10){
   const u=a+(x-a)*j/d,v=b+(y-b)*j/d;
   for(let k=-1;k<=1;k++){
    const n=seed(Math.floor(u)+k,Math.floor(v));
    if(n%7<(k?3:1))continue;
    const xx=Math.round(u-(y-b)*k*13/d)+(n&3)-2,yy=Math.round(v+(x-a)*k*13/d)+(n>>4&3)-2;
    const w=5+(n>>6&3),h=3+(n>>8&1);
    oval(c,xx,yy+1,w+1,h+1,'#19192773');
    oval(c,xx,yy,w,h,n%2?'#66595390':'#55515a99');
    rect(c,xx-w+3,yy-h,w,1,'#cba87b59');
    rect(c,xx-2,yy,w-2,1,'#362f3a55');
   }
  }
 }
}
function oreCartSign(c,x,y){
 oval(c,x,y,8,2,'#171321aa');
 rect(c,x-3,y-24,6,24,'#261e25');
 rect(c,x-2,y-23,3,21,'#82513a');
 rect(c,x-2,y-23,1,19,'#c18c58');
 for(let row=-6;row<=6;row++){
  const span=33-Math.abs(row);
  rect(c,x-15,y-17+row,span,1,'#271e25');
  if(Math.abs(row)<6)rect(c,x-14,y-17+row,span-3,1,
    row===-5?'#c89559':row===0?'#573329':row>0?'#74422d':'#895335');
 }
 // A loaded cart and a pale chevron remain legible at tunnel zoom.
 for(const u of [-9,-4]){
  oval(c,x+u,y-14,1,1,'#2b1b22');
  rect(c,x+u,y-14,1,1,'#ffe0a0');
 }
 rect(c,x-12,y-19,11,2,'#2b1b22');
 rect(c,x-11,y-17,9,2,'#2b1b22');
 rect(c,x-10,y-18,7,2,'#edbb78');
 rect(c,x-9,y-21,3,2,'#d8a8ff');
 rect(c,x-5,y-20,2,1,'#aa84e0');
 rect(c,x+2,y-18,10,2,'#ffe4a3');
 for(let i=-3;i<=3;i++)rect(c,x+11-Math.abs(i),y-17+i,2,1,'#fff0bb');
 for(const v of [-21,-14]){
  rect(c,x-14,y+v,2,2,'#3d2a29');
  rect(c,x-14,y+v,1,1,'#b9ad8b');
 }
 rect(c,x-3,y-6,6,2,'#4a4242');
 rect(c,x-2,y-6,3,1,'#9b9079');
}

export function dressTrail(c,scene,{seed,mineral,mineralColors,mushrooms,mineSupport,bookshelf}){
 const {gridWidth:w,gridHeight:h,step,left,cells,floor}=scene;
 for(let j=6;j<h-6;j+=3)for(let i=6;i<w-6;i+=3){
  const index=j*w+i,n=seed(i,j),x=left+i*step,y=j*step;
  if(x>2020&&y<326||cells[index]!==floor||x>470&&x<742&&y<290)continue;
  if([index-4,index+4,index-4*w,index+4*w].every(a=>cells[a]))continue;
  const wet=damp(x,y);
  for(let m=0;m<7;m++){
   const xx=x+(n>>(m*3)&15)-8,yy=y+(n>>(m*2)&7)-4;
   oval(c,xx,yy,2+(m%4),1+m%2,wet?'#35574785':'#251e3170');
   rect(c,xx-1,yy-1,2,1,wet?'#84995399':'#aa817777');
  }
  if(wet&&n%6===0)fern(c,{x,y,seed:n},0,0);
  if(n%21===2&&x<1720){
   if(wet)mushrooms(c,x,y,14+n%13);
   else mineral(c,x,y,9+n%15,mineralColors.violet);
  }
 }
 for(const [x,y,r] of [[378,341,62],[598,334,75],[467,561,92],[799,219,102],[929,182,85],[1264,174,87],[1338,320,85],[1115,541,80]]){
  glow(c,x,y,r,'#16aa9b44');
  for(let j=0;j<5;j++)fern(c,{x:x+j*8-15,y:y+12+(j%2)*6,seed:x+j},0,0);
  mineral(c,x-4,y+5,34,mineralColors.cyan);mineral(c,x+6,y+7,20,mineralColors.cyan);
  mushrooms(c,x-17,y+9,23);
 }
 for(const [x,y] of [[237,286],[348,282],[464,338],[564,593],[714,481],[1182,570],[1311,555],[1394,521],[1518,480],[1684,554]]){
  oval(c,x,y,25,6,'#14132188');crate(c,x-17,y-2,20,17);barrel(c,x+11,y,16);
  if(x%2===0){crate(c,x-13,y-22,14,12);lantern(c,x+9,y-28);}
  glow(c,x,y-22,45,'#ff993739');
 }
 for(const [x,y] of [[399,351],[658,353],[594,572],[1559,491]])mineSupport(c,x,y);
 oreCartSign(c,1267,572);
 // Lantern garlands follow the sag of the suspension bridge.
 const deck=scene.bridge;
 for(let i=1;i<deck.length;i++){
  const [a,b,r]=deck[i-1],[x,y,s]=deck[i];
  for(let j=0;j<x-a;j++){
   const t=j/(x-a),v=b-r-19+(y-s-b+r)*t+Math.sin(t*Math.PI)*8;
   rect(c,a+j,v,1,2,'#392734');rect(c,a+j,v,1,1,'#b88855');
   if(j%10===5){rect(c,a+j-1,v+2,3,4,'#ffac55');rect(c,a+j,v+2,1,3,'#fff1ae');}
  }
  glow(c,x,y-s,32,'#ffa73853');
 }
 for(const [x,y] of [[812,614],[908,643],[994,650],[1051,285]]){
  for(let i=0;i<5;i++)lily(c,x+(i*13)%28,y+i*5,4+i%3,i%2);
 }
 bookshelf(c,1463,153,36,44);bookshelf(c,1598,145,27,42);
 drawWovenRug(c,1546,143,89,44,['#321d35','#74344b','#ba7457','#f5bb62']);
 for(const x of [1510,1582])lantern(c,x,136);
 for(const [x,y] of [[1720,477],[1835,398],[1953,358]]){
  crate(c,x-14,y+2,25,10);
  fixture(c,{x:x-12,y:y-42,w:24,h:42},'knight',0);
  glow(c,x,y-20,44,'#718bfb45');
 }
 for(const [x,y] of [[1775,431],[1893,373],[2007,337],[2044,311],[2108,311],[556,377],[604,375]]){
  lantern(c,x,y-19);glow(c,x,y-15,38,'#ffac4166');
 }
 for(const [x,y] of [[540,401],[562,418],[594,417],[619,401],[635,378],[620,360],[627,337],[620,316],[626,295],[621,275]]){
  paw(c,x,y+1,'#342237');paw(c,x,y,'#efb961');glow(c,x,y-2,14,'#ffaa3f49');
 }
}

function ore(c,rail,t,time,mineral,palette){
 const k=Math.min(rail.length-2,Math.floor(t)),[x,y]=rail[k],[u,v]=rail[k+1];
 c.save();c.translate(Math.round(x+(u-x)*(t-k)),Math.round(y+(v-y)*(t-k)));
 oval(c,0,4,21,5,'#13122699');
 for(const dx of [-10,10])wheel(c,dx,0,5,t*8,'#b38862');
 for(const dx of [-10,0,9])mineral(c,dx,-14,dx===0?24:17,palette);
 crate(c,-17,-5,30,13);
 glow(c,0,-22,32,'#c071ff77');
 if(t>0&&t<rail.length-1)for(let i=0;i<9;i++)star(c,(i%2?10:-10)+Math.round(Math.sin(i+time*17)*6),i-6,1,'#ffcd71');
 c.restore();
}
const constellation=[[-34,3],[-25,-11],[-10,-7],[-4,6],[6,11],[18,1],[30,6]];
export function trailMotion(c,{time,pawState},west,east,rail,mineral,palette){
 const {state:s={},event,age,lit=0}=pawState?.trail??{};
 const elapsed=id=>event?.id===id?age:Infinity;
 for(const [id,x,y] of stations){
  if(x<west-60||x>east+60)continue;
  const done=id==='cache'?s.claimed:s[id];
  if(!done){
   glow(c,x,y,40,'#ffac4155');
   star(c,x+12,y-(id==='bell'?39:28)+Math.round(Math.sin(time*3)*3),3,'#fff4a2');
  }
  if(id==='cache'){
   c.save();c.translate(x,y-7);c.scale(.34,.34);drawStarterChest(c,{x:0,y:0},s.claimed?1:0);c.restore();
   for(let i=0;i<4;i++){
    const u=x-12+i*8;
    rect(c,u-3,y+2,6,5,'#241b31');rect(c,u-2,y+3,4,3,i<lit?'#fff093':'#756064');
    if(i<lit)glow(c,u,y+4,11,'#ffbc4988');
   }
  }else if(id==='bell'){
   const a=elapsed(id);
   oval(c,x,y+2,21,5,'#1b152378');
   c.save();c.translate(x,y);c.scale(.48,.48);
   drawTownBell(c,{x:0,y:0,w:0,h:0},time,a<3?Math.sin(a*11)*Math.exp(-a)*.65:0);
   c.restore();
   // The bell sits on the landing, but its echo still rises from the pool.
   if(done)for(let i=0;i<16;i++){
    const u=917+Math.round(Math.sin(i*23+time*.8)*97),v=559+(i*19)%63+Math.round(Math.cos(i+time)*5);
    const lift=a<3?Math.max(0,Math.sin(a*4-i*.6))*40:0;
    glow(c,u,v-lift,14,'#40ffe980');star(c,u,v-lift,2,'#b3ffec');
   }
  }else if(id==='pool'){
   for(let i=0;i<18;i++){
    const u=x+(i*53)%96-47,v=y+(i*31)%96,active=done&&elapsed(id)>i*.065;
    lily(c,u,v,5+i%4,active);
    if(active){
     const z=v-Math.round((time*10+i*17)%37);
     glow(c,u,z,15,'#aeff6599');star(c,u,z,1,'#ffffa2');
    }
   }
  }else if(id==='stars'){
   c.save();c.translate(x,y);armillary(c,true,elapsed(id)<3?time*10:time);c.restore();
   if(done)for(const [i,[dx,dy]] of constellation.entries()){
    if(elapsed(id)<i*.2)continue;
    const u=x+dx,v=215+dy;
    if(i)line(c,u,v,x+constellation[i-1][0],215+constellation[i-1][1],'#9be6ff');
    glow(c,u,v,15,'#53baffbb');star(c,u,v,3,'#edffff');
   }
  }else{
   rect(c,x-4,y-6,8,6,'#362a31');line(c,x,y-4,x+4,y-15,'#e1b470',2);
   oval(c,x+4,y-16,3,3,done?'#92ffce':'#f05f47');
  }
 }
 if(west<1710&&east>1320){
  const f=Math.min(1,elapsed('cart')/3);
  ore(c,rail,(s.east?f:1-f)*(rail.length-1),time,mineral,palette);
  if(s.cart)for(let i=0;i<10;i++){
   const u=1564+i*5,v=543-Math.round((time*14+i*13)%52);
   glow(c,u,v,16,'#cf6bff68');star(c,u,v,1,'#ffd8fe');
  }
 }
}
