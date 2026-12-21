import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {realmHash as hash} from './realm-layout.mjs';
import {denFloor,denTile,DECK_HALF,bridgeBend,DEN_BOUNDS} from './spider-den.mjs';
import {deckPoint} from './silkfall-webs.mjs';

const poly=(c,points,ink)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),ink);
const line=(c,x,y,u,v,color,w=1)=>pixelLine(c,{x,y},{x:u,y:v},color,w);
const slate=['#10131e','#1c2130','#2a3140','#414657','#55596a','#737079'];
const shale=['#16161e','#24232d','#34333c','#50494a','#675956','#907964'];
const lower=['#090e1b','#0f182c','#192641','#24314c','#32405e','#475470'];

function stone(c,x,y,w,h,seed,pal){
 const l=x-w,r=x+w,t=y-h,b=y+h,k=x+Math.round((hash(seed,8)-.5)*w);
 const shoulder=t+Math.round(h*(.26+hash(seed,7)*.57)),lip=y+Math.round(h*.47);
 poly(c,[[l,y],[l+3,shoulder],[k-3,t],[r-4,t+2],[r,y+2],[r-5,b],[k-5,b-1],[l+2,lip]],pal[0]);
 poly(c,[[l+2,y],[l+4,shoulder],[k-3,t+1],[r-5,t+3],[r-2,y+2],[r-6,b-2],[k,b-3],[l+4,lip]],pal[2]);
 poly(c,[[k,lip],[r-5,t+3],[r-2,y+2],[r-6,b-2],[k,b-3]],pal[1]);
 poly(c,[[l+2,y],[l+4,shoulder],[k-3,t+1],[r-5,t+3],[k+3,y-1],[k-3,lip-1]],pal[3]);
 line(c,l+4,shoulder,k-2,t+2,pal[4],2);
 line(c,k-2,t+2,r-6,t+4,pal[4]);
 if(seed%3===0){
  line(c,k,t+1,k-3,y-2,pal[1]);
  line(c,k-3,y-2,l+4,y+2,pal[1]);
  line(c,k-1,t+2,k-4,y-3,pal[5]);
 }
 for(let i=0;i<6;i++){
  c.fillStyle=pal[i%2?2:4];
  c.fillRect(Math.round(x+(hash(seed,i)-.5)*w),Math.round(y-h*.6+hash(i,seed)*h*.5),i%3+1,1);
 }
}

// Rim normals point out of the walkable cell, away from the player.
export const rim=[];
const {left,top,right,bottom}=DEN_BOUNDS;
for(let ty=top/32;ty<bottom/32;ty++)for(let tx=left/32;tx<right/32;tx++){
 if(!denFloor(tx,ty))continue;
 for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
  if(denTile(tx+dx,ty+dy)!=='cave_void')continue;
  const x=tx*32+16+dx*16,y=ty*32+16+dy*16;
  const seed=Math.floor(hash(x,y)*9000);
  rim.push({x,y,dx,dy,seed});
 }
}
export function wallAt(x,y){
 let best=null,score=Infinity;
 for(const q of rim){
  if(denTile((q.x+q.dx*40)>>5,(q.y+q.dy*40)>>5)!=='cave_void')continue;
  const cost=Math.hypot(q.x-x,q.y-y)+(q.dy===1?64:0);
  if(cost<score){score=cost;best=q;}
 }
 return best;
}
function root(c,x,y,seed){
 for(let j=0;j<2+seed%3;j++){
  let a=x+j*3,b=y-11,drift=j*2-3;
  const segments=5+Math.floor(hash(seed,j)*7);
  for(let i=0;i<segments;i++){
   drift=.57*drift+(hash(seed+j,i)-.5)*9;
   const u=a+Math.round(drift),v=b+5+Math.floor(hash(i,j+seed)*6);
   const w=Math.max(1,4-Math.floor(i*.6));
   line(c,a+1,b+1,u+1,v+1,'#0b101bba',w+2);
   line(c,a,b,u,v,'#392a26',w+1);line(c,a-1,b,u-1,v,i<5?'#846044':'#594237',w);
   if(i===2||i===5){
    const side=j%2?1:-1;
    line(c,a,b,a+side*10,b+8,'#694733',2);
    line(c,a+side*10,b+8,a+side*8,b+15,'#715033');
   }
   a=u;b=v;
  }
 }
}
export function paintWalls(c,x,y){
 // A tall, recessed face behind the north rim gives the queen real holds.
 if(x<8470&&x+256>7590&&y<3370&&y+256>2760){
  for(const sign of [-1,1]){
   for(let i=0;i<6;i++){
    const a=8030+sign*(94+i*34),b=2770+Math.floor(hash(i,11)*130);
    for(let j=0;j<12;j++){
     const s=50*i+j,u=a+Math.round(hash(s,4)*28),v=b+j*34;
     if(v>3230||v<y-55||v>y+311)continue;
     stone(c,u,v,32+s%12,32+s%17,s,lower);
    }
   }
  }
  for(let row=0;row<18;row++){
   const py=2800+row*25;
   if(py<y-160||py>y+286)continue;
   for(let col=-3-row%2;col<=3+(row%3===0?1:0);col++){
    const seed=320+row*11+col;
    const px=8030+col*38+Math.floor(hash(seed,2)*20-10);
    const lip=py+Math.floor(hash(seed,3)*21);
    stone(c,px,lip,24+seed%7,20+seed%6,seed,Math.abs(col)>2||row<9?lower:slate);
    if(seed%5===1)line(c,px-12,lip-5,px+5,lip-11,'#828399');
    if(seed%7===2&&Math.abs(col)>1)root(c,px,lip,seed);
   }
  }
 }
 const nearby=rim.filter(q=>q.x>x-96&&q.x<x+352&&q.y>y-160&&q.y<y+352);
 for(const q of nearby){
  const {dx,dy,seed:s}=q;
  for(let i=3;i>=0;i--){
   const d=i*15+12,px=q.x+dx*d+Math.round(hash(s,i)*14-7),py=q.y+dy*d;
   stone(c,px,py,17+Math.floor(hash(i,s)*12),11+Math.floor(hash(s,i)*11),s+i,i>1?lower:s%4?slate:shale);
   if(i>1){
    c.fillStyle='#090e1c22';c.fillRect(px-4,py-3,7,3);
   }
  }
 }
 for(const q of nearby){
  const {dx,dy,seed:s}=q;
  if(s%6===1)root(c,q.x+dx*26,q.y+dy*26,s);
 }
}

export function fallingSlate(c,x,y,r,seed){
 stone(c,Math.round(x),Math.round(y),r,Math.ceil(r*.86),seed,seed%3?slate:shale);
}
export function rimChips(c,x,y){
 for(const q of rim){
  if(q.x<x-48||q.x>x+304||q.y<y-48||q.y>y+304)continue;
  const {dx,dy,seed:s}=q;
  for(let i=0;i<8;i++){
   const d=hash(s,i)*24,u=hash(i,s)*36-18;
   const px=Math.round(q.x-dx*d+dy*u),py=Math.round(q.y-dy*d-dx*u);
   if(i<2)stone(c,px,py,5+i*3,4+i*2,s+i,s%3?shale:slate);
   else{
    c.fillStyle='#1a1d28';c.fillRect(px,py,4,3);
    c.fillStyle=s%2?'#786e61':'#535969';c.fillRect(px,py,3,1);
   }
  }
 }
}

export function paintCrossing(c,deck){
 c.save();c.translate(deck.x,deck.y);c.rotate(deck.angle);
 const half=DECK_HALF;
 for(let u=0;u<deck.span;u++){
  const y=Math.round(bridgeBend(deck,u));
  c.fillStyle='#251c1a';c.fillRect(u,y-half,1,2*half);
  for(const side of [-1,1]){
   c.fillStyle='#493428';c.fillRect(u,y+side*(half-2)-2,1,5);
   c.fillStyle='#9e7850';c.fillRect(u,y+side*(half-2)-1,1,1);
  }
 }
 for(let i=0,u=0;u<deck.span;i++){
  const n=hash(deck.span,i),w=Math.min(deck.span-u,5+Math.floor(n*5));
  const y=Math.round(bridgeBend(deck,u+w/2)),a=y-half+4+Math.floor(hash(i,4)*4),b=y+half-4-Math.floor(hash(i,7)*3);
  c.fillStyle=['#785b42','#846348','#957351','#6e523d','#81694e'][Math.floor(n*5)];
  c.fillRect(u,a,w-1,b-a);
  c.fillStyle='#b39469';c.fillRect(u,a,1,b-a-1);
  c.fillStyle='#493729';c.fillRect(u+w-2,a,1,b-a);
  for(let j=0;j<4;j++){
   c.fillStyle=j%2?'#c2a37777':'#402e256b';
   c.fillRect(u+1+Math.floor(hash(j,i)*(w-2)),a+Math.floor(hash(i,j)*28),1,4+Math.floor(hash(i,3)*8));
  }
  if(i%4===1)line(c,u+2,a,u+3,a+9,'#372b24');
  if(i%5===3){c.fillStyle='#302420';c.fillRect(u+2,b-6,2,7);}
  for(const end of [a+2,b-4]){
   c.fillStyle='#38291e';c.fillRect(u+2,end,2,2);c.fillStyle='#af9974';c.fillRect(u+2,end,1,1);
  }
  u+=w;
 }
 c.restore();
}
export function landing(c,deck,u,sign){
 for(let j=0;j<6;j++)for(let i=-2;i<=2;i++){
  const n=hash(deck.span+i,j),v=i*13+Math.round(n*6-3);
  const p=deckPoint(deck,u+sign*(j*11+5),v);
  if((j>2&&n<.37)||!denFloor(p.x>>5,p.y>>5))continue;
  c.save();c.globalAlpha=1-j*.105;c.translate(p.x,p.y);c.rotate(deck.angle);
  const w=5+Math.floor(n*3);
  poly(c,[[-5,-4],[2,-6],[6,-3],[5,w],[-3,w+1],[-6,2]],'#302c2d');
  poly(c,[[-5,-3],[2,-5],[5,-2],[4,w-1],[-3,w-1],[-5,2]],n>.48?'#71685d':'#615a54');
  line(c,-4,-3,2,-5,'#a29881');c.restore();
 }
}


// The lower gallery has its own scale, light and vanishing depth. Only this
// raster is softened. It never enters the collision or minimap tile grids.
let abyss;
function below(){
 const canvas=document.createElement('canvas'),scale=3;
 canvas.width=Math.ceil((right-left+512)/scale);canvas.height=Math.ceil((bottom-top+512)/scale);
 const pen=canvas.getContext('2d');
 pen.fillStyle='#060b18';pen.fillRect(0,0,canvas.width,canvas.height);
 pen.scale(1/scale,1/scale);pen.translate(256-left,256-top);
 const light=(x,y,r,color)=>{
  const g=pen.createRadialGradient(x,y,1,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'#0c1a3300');
  pen.fillStyle=g;pen.fillRect(x-r,y-r,r*2,r*2);
 };
 for(let i=0;i<110;i++){
  const x=left+hash(i,21)*(right-left),y=top+hash(i,42)*(bottom-top);
  light(x,y,100+hash(i,3)*280,'#18436f88');
  for(let j=0;j<16;j++)stone(pen,x+hash(i,j)*200,y+hash(j,i)*190,24,18,j,lower);
 }
 const trail=[[7040,5330],[7430,5030],[7660,5120],[7990,4850],[8110,4950],[8100,5190],[8300,5360],[8670,5540],
  [8840,4750],[8500,4490],[8015,4610],[7750,4380],[7440,3910],[7740,3700],[8700,3310]];
 const spans=trail.slice(1).map((end,i)=>[trail[i],end]);
 spans.push([[8015,4610],[7950,4850]],[[8100,5190],[7840,5080]]);
 for(const [i,[[x,y],[u,v]]] of spans.entries()){
  const d=Math.hypot(u-x,v-y);
  pen.save();pen.translate(x,y);pen.rotate(Math.atan2(v-y,u-x));
  for(const side of [-1,1]){
   pen.fillStyle='#0c1220';pen.fillRect(0,side*17-4,d,10);
   pen.fillStyle='#56617a';pen.fillRect(0,side*17-4,d,3);
   for(let j=0;j<d;j+=60){
    pen.fillStyle='#101628';pen.fillRect(j,side*21-5,9,23);
    pen.fillStyle='#7484a3';pen.fillRect(j,side*21-5,9,7);
   }
  }
  for(let j=0;j<d;j+=10){
   if(j>d*.34&&j<d*.46&&i%3===0)continue;
   pen.fillStyle=j%30?'#475a79':'#64759a';pen.fillRect(j,-19,8,39);
  }
  pen.restore();
 }
 for(const [x,y] of trail){
  for(let i=0;i<36;i++){
   const a=i*2.4,r=Math.sqrt(i)*15;
   stone(pen,x+Math.cos(a)*r,y+Math.sin(a)*r*.7,25,18,i,lower);
  }
  light(x,y,89,'#4072ab9c');light(x+36,y-9,45,'#f0964cce');
  pen.fillStyle='#f4ac52';pen.fillRect(x+32,y-14,8,9);
 }
 const blurred=document.createElement('canvas');blurred.width=canvas.width;blurred.height=canvas.height;
 const ctx=blurred.getContext('2d');
 ctx.filter='blur(1px)';ctx.drawImage(canvas,0,0);
 return blurred;
}
export function drawLowerCavern(c,bounds){
 abyss??=below();
 const mx=(bounds.left+bounds.right)/2,my=(bounds.top+bounds.bottom)/2;
 c.save();c.imageSmoothingEnabled=true;
 c.fillStyle='#070c17';c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
 c.globalAlpha*=.77;
 c.drawImage(abyss,left-256+(mx-8000)*.088,top-256+(my-4480)*.088,abyss.width*3,abyss.height*3);
 c.restore();
}

const flameCycle=[0,1,2,1,0,-1,1,0,2,3,1,-1];
export function candleFrame(x,time){
 const step=(Math.floor(time*12)+Math.abs(Math.floor(x)))%flameCycle.length;
 return {lift:flameCycle[step],lean:flameCycle[(step+4)%12]-1};
}
export function candles(c,p,time){
 const x=p.x,y=p.y;
 c.fillStyle='#1110198f';c.fillRect(x-13,y-2,26,6);
 for(const [dx,h] of [[-7,9],[0,17],[6,6]]){
  const u=x+dx,v=y-h;
  const {lift,lean}=candleFrame(u,time);
  const glow=c.createRadialGradient(u,v,1,u,v,dx===0?96+lift*5:31+lift*3);
  glow.addColorStop(0,'#ffe398b0');glow.addColorStop(.22,'#ff9c414d');glow.addColorStop(1,'#ed742300');
  c.fillStyle=glow;c.fillRect(u-120,v-120,240,240);
  c.fillStyle='#9c6435';c.fillRect(u-3,v,6,h);
  c.fillStyle='#edc783';c.fillRect(u-2,v,3,h-1);c.fillRect(u-4,y-1,9,1);
  c.fillStyle='#fff0b8';c.fillRect(u-2,v,4,1);c.fillRect(u+1,v,1,4);
  c.fillStyle='#493021';c.fillRect(u,v-2,1,3);
  c.fillStyle='#f57c26';c.fillRect(u-2,v-6,5,4);c.fillRect(u-1+lean,v-9-lift,3,5+lift);
  c.fillStyle='#fff19c';c.fillRect(u-1,v-6,3,4);c.fillRect(u+lean,v-8-lift,1,5+lift);
  c.fillStyle='#fffde5';c.fillRect(u,v-5,1,3);
 }
}

