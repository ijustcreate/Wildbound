import {drawCastleFlagstones} from '../../wild-castle-interior-art.mjs';
import {drawInteriorFace} from '../../interior-materials.mjs';
import {axis,halls,hallWidth,hallDepth,causeway,sealY} from '../../sister-layout.mjs';
import {basalt as s,brass,box,cut,line,noise,oval,pick,raster,relief,glow,gem,vigil,pennant,skull} from './sister-pixels.mjs';

const paving=['#353647','#525369','#5a596d','#616074','#69677b','#606173'];
const spanPalette=['#242639','#43475c','#494e61','#4e5167','#565469'];
const wall=['#121424','#292b41','#30344b','#383b51','#656881','#1b1f34'];
const grout='#1a1b2e';
function slab(c,x,y,w,h){
 relief(c,x,y,w,h);
 box(c,x+2,y+1,w-4,1,s[5]);box(c,x+2,y+2,w-4,2,s[4]);
 box(c,x+2,y+2,pick(w-5,x,y)+1,1,s[6]);
 box(c,x+3,y+h-3,w-5,1,s[2]);
 if(pick(3,x,y))box(c,x+4,y+4,3,1,s[4]);
}
function pavingWear(c,w,h,seed){
 for(let n=0;n<w*h/88;n++){
  const x=pick(w,n,seed),y=pick(h,seed+6,n);
  const color=noise(x,y)>.55?'#c7bfd321':'#2425422b';
  box(c,x,y,1+n%5,1,color);
  if(n%5===0)box(c,x-2,y+1,3,1,color);
  if(n%33===0){
   const left=pick(2,n,5)?1:-1;
   const count=4+pick(5,seed,n);
   let u=x,v=y;
   for(let k=0;k<count;k++){
    const end=u+left*(pick(6,n,k)-1),dy=pick(4,k,n);
    line(c,'#9392a45e',[[u+1,v],[end+1,v+dy]]);
    line(c,'#303043a1',[[u,v],[end,v+dy]]);
    if(k===3)line(c,'#313143a0',[[u,v],[u-3*left,v+1],[u-6*left,v+5]]);
    u=end;v+=dy;
   }
  }
 }
}
function pave(c,i){
 const w=hallWidth(i),d=hallDepth(i,0),y=halls[i];
 const floor=raster(2*w,2*d);
 drawCastleFlagstones(floor,0,0,w*2,d*2,paving,26,21);
 pavingWear(floor,w*2,d*2,203+i);
 // Low ambient light in the aisles, pooled reflected light down the centre.
 box(floor,0,0,w*2,d*2,'#14152630');
 glow(floor,w,d-13,184,'#beb6ec26',.88);
 for(const side of [-1,1]){
  glow(floor,w+side*w,d,84,'#0d102a99',3);
  glow(floor,w,d+side*d,136,'#0b0c1d71',.54);
  for(const row of [-1,1]){
   const dx=w+side*(w-65),b=d+row*(d-42);
   glow(floor,dx,b,112,'#0b0c1d93',1);
  }
 }
 // The cut follows the exact walkable plan. Integer columns retain the
 // chipped lip of each flagstone through the two diagonal corner courses.
 for(let x=0;x<w*2;x++){
  const depth=Math.round(hallDepth(i,Math.abs(x+.5-w)));
  c.drawImage(floor.canvas,x,d-depth,1,2*depth,axis+x-w,y-depth,1,2*depth);
 }
}
function brickFace(w,height,back){
 const face=raster(w*2,height+20);
 drawInteriorFace(face,{x:0,y:height+19,w:w*2,height:height+9,material:'masonry',
  palette:wall,trim:[s[0],s[3],s[5]]});
 box(face,0,12,w*2,5,'#0b0c1c91');
 for(let x=0;x<w*2;x+=20)slab(face,x,0,21,13);
 if(back){
  box(face,0,16,w*2,2,s[4]);box(face,0,18,w*2,2,s[1]);
  box(face,0,height+4,w*2,1,s[2]);
 }
 return face.canvas;
}
function edge(c,i,back){
 const w=hallWidth(i),cy=halls[i],cross=i===1;
 const height=back?(cross?5:52):(cross?38:26),lip=back&&!cross?19:15;
 const masonry=brickFace(w,height,back);
 const gap=back?i!==2:i!==0;
 for(let x=-w;x<w;x++){
  if(gap&&Math.abs(x+.5)<causeway+1)continue;
  const dx=Math.abs(x+.5),d=hallDepth(i,dx);
  const y=cy+Math.round(d)*(back?-1:1);
  const side=dx>w-24;
  const h=back&&!cross&&side?Math.round(height-(dx-w+24)*1.25):height;
  const top=back?y-h-lip:y;
  c.drawImage(masonry,x+w,0,1,h+19,axis+x,top,1,h+19);
  if(back){
   box(c,axis+x,y,1,3,'#0d102192');
   box(c,axis+x,y+3,1,back&&!cross?12:4,'#0d102137');
   if(!cross)box(c,axis+x,y+15,1,8,'#171a2c17');
  }else{
   box(c,axis+x,y-4,1,4,'#0e10223a');
   box(c,axis+x,y+13,1,5,'#0a0b1e82');
   if(cross)box(c,axis+x,y+height+9,1,9,'#0d201b88');
  }
 }
}
function buttress(c,x,y,h=58){
 box(c,x-11,y-h-5,22,h+8,s[0]);
 for(let j=0;j<h-4;j+=11)relief(c,x-9,y-j-10,18,12,s,j%2?3:4);
 slab(c,x-12,y-h-7,24,11);slab(c,x-11,y-6,22,10);
 box(c,x-6,y-h+5,1,h-14,s[4]);
 box(c,x+5,y-h+5,2,h-14,s[1]);
}
function alcove(c,x,y){
 c.save();c.translate(x,y);
 for(let j=0;j<4;j++){
  const half=[17,15,12,10][j],tone=[s[0],s[4],s[1],'#0a0916'][j];
  for(let k=-half;k<=half;k++){
   const height=28+Math.round(Math.sqrt(half**2-k*k)*.72);
   box(c,k,-height,1,height-1,tone);
  }
 }
 for(const sign of [-1,1]){
  for(let i=0;i<3;i++)relief(c,sign*14-3,-10-9*i,7,10);
  slab(c,sign*14-4,-29,9,5);
  line(c,s[5],[[sign*14,-31],[sign*10,-36],[sign*5,-38]]);
  line(c,s[1],[[sign*6,-39],[sign*4,-35]]);
 }
 relief(c,-3,-43,7,8,brass);
 box(c,-1,-34,2,19,'#764044');
 for(const sign of [-1,1])line(c,'#874a48',[[0,-28],[sign*6,-22],[0,-16]]);
 slab(c,-16,-5,32,7);vigil(c,0,-5);
 glow(c,0,-11,47,'#fa95394f');
 c.restore();
}
function flanks(c,i){
 const w=hallWidth(i),cy=halls[i],extent=hallDepth(i,w),cross=i===1;
 for(const sign of [-1,1]){
  const x=axis+sign*w,left=sign>0?x:x-17;
  const y=cy-extent-18;
  box(c,left,y-6,18,extent*2+36,s[0]);
  for(let b=y;b<cy+extent;b+=18){
   slab(c,left,b,18,19);
   box(c,left+3,b+3,11,11,s[pick(2,b,x)+3]);
   box(c,left+3,b+2,10,1,s[5]);
   box(c,left+4,b+6,3,1,s[5]);
   box(c,left+(sign>0?12:2),b+1,2,16,s[2]);
  }
  if(!cross){
   box(c,x-(sign>0?14:0),cy-extent,14,2*extent,'#14142637');
   box(c,x-(sign>0?4:0),cy-extent,4,2*extent,'#0c0d1e63');
   for(const r of [-1,0,1]){
    const b=cy+r*(extent-3);
    buttress(c,left+9,b,24);
    if(!r){skull(c,left+9,b-12);vigil(c,left+9,b-26);}
   }
  }else{
   for(let j=0;j<3;j++)relief(c,left+j*2,cy+extent+j*6+1,18-j*4,8,s,3-j%2);
   box(c,left+(sign>0?16:0),cy-extent,2,extent*2,'#62f99979');
   for(const b of [cy-79,cy,cy+79]){
    slab(c,left-4,b-11,26,22);gem(c,left+9,b-2,8);
    glow(c,left+9,b,24,'#3cdb7f66');
   }
  }
 }
}
function rearOrnaments(c,i){
 for(const sign of [-1,1]){
  for(const dx of [49,97,148,194]){
   const x=axis+dx*sign,y=halls[i]-hallDepth(i,dx);
   buttress(c,x,Math.round(y),dx===194?46:58);
   if(dx===97||dx===194)gem(c,x,y-37,6);
   else pennant(c,x,y-16);
  }
  for(const dx of [73,123,171]){
   if(i===2&&dx===73)continue;
   alcove(c,axis+sign*dx,Math.round(halls[i]-hallDepth(i,dx)));
  }
  for(const dx of [116,174]){
   const x=axis+dx*sign,y=halls[i]+hallDepth(i,dx);
   slab(c,x-11,y-5,23,16);vigil(c,x,y+2);
  }
 }
}
function rubble(c,i){
 const y=halls[i],w=hallWidth(i);
 for(let k=0;k<155;k++){
  const dx=pick(w*2,k,i+3)-w;
  if(Math.abs(dx)<46)continue;
  const dy=(k%2?-1:1)*(hallDepth(i,Math.abs(dx))-pick(15,k,8)-2);
  const x=axis+dx,b=y+Math.round(dy),size=1+k%4;
  box(c,x,b,size+1,2,s[1]);
  box(c,x,b-1,size,2,s[3]);box(c,x+1,b-1,size-1,1,s[5]);
 }
}
export function hall(c,i){
 pave(c,i);edge(c,i,true);edge(c,i,false);flanks(c,i);
 const y=halls[i];
 rubble(c,i);
 if(i!==1)rearOrnaments(c,i);
 else for(const side of [-1,1]){
  glow(c,axis+side*195,y,69,'#41ed891f',2);
  for(const r of [-1,1])glow(c,axis+side*167,y+126*r,74,'#4aeb9028');
 }
}

export function bridge(c,index){
 const start=halls[index+1]+hallDepth(index+1,0),end=halls[index]-hallDepth(index,0);
 const left=axis-causeway,w=causeway*2;
 box(c,left-16,start,w+32,end-start,s[0]);
 drawCastleFlagstones(c,left,start,w,end-start,spanPalette,23,16);
 for(const sign of [-1,1]){
  const x=axis+sign*(causeway+6);
  box(c,x-6,start-8,12,end-start+16,s[1]);
  for(let j=start-8;j<end;j+=16){
   slab(c,x-6,j,13,17);box(c,x-sign*8,j,2,16,s[5]);
  }
  box(c,x-(sign===1?14:-6),start,8,end-start,'#10111e5d');
  box(c,x-(sign===1?16:-9),start,1,end-start,brass[3]);
  for(let j=0;j<=4;j++){
   const b=start+Math.round((end-start)*j/4);
   slab(c,x-9,b-12,18,16);slab(c,x-8,b-15,16,13);
   if(j!==3)vigil(c,x,b-5);
   else gem(c,x,b-9,6);
  }
 }
 for(const y of [start,end-2]){
  box(c,left,y,w,3,s[1]);box(c,left,y,w,1,s[6]);
 }
}

export function seal(c,index){
 const y=sealY(index);
 glow(c,axis,y,68,'#3de77c44',.6);
 for(const sign of [-1,1]){
  const x=axis+sign*39;
  buttress(c,x,y,35);vigil(c,x,y-40);gem(c,x,y-19,6);
 }
 for(let i=-3;i<=3;i++){
  const x=axis+i*10;
  box(c,x-2,y-34,5,35,s[0]);
  box(c,x-1,y-33,2,34,'#388372');
  box(c,x-1,y-32,1,29,'#70cf8f');
  cut(c,'#b0fb99',[[x-3,y-9],[x,y-15],[x+3,y-9],[x,y-2]]);
 }
 for(const b of [y-34,y-10])relief(c,axis-35,b,71,6);
 gem(c,axis,y-19,12);glow(c,axis,y-19,23,'#4af68571');
}
