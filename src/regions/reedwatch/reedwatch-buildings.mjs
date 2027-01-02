import {box,cut,line,oval,glow,relief,pick,basalt as s,brass as b,jade,gem,candle,skull,vigil,pennant} from '../sister-temple/sister-pixels.mjs';
import {moss} from './reedwatch-marsh.mjs';
import {fixture,timber as t,red} from './reedwatch-shrine.mjs';

function beam(c,x,y,w,h){
 relief(c,x,y,w,h,t,3);
 box(c,x+2,y+1,1,h-3,t[5]);
 for(let i=4;i<h-3;i+=10)box(c,x+2+pick(w-4,x,i),y+i,1,4,t[2]);
 for(const v of [y+4,y+h-8]){
  box(c,x-1,v,w+2,3,t[0]);box(c,x,v,w-1,1,b[4]);box(c,x+2,v+1,1,1,b[5]);
 }
}
function jar(c,x,y,ramp){
 oval(c,x,y,5,2,t[0]);oval(c,x,y-4,5,5,t[0]);oval(c,x,y-5,4,4,ramp[2]);
 oval(c,x-1,y-6,3,2,ramp[3]);box(c,x-2,y-7,2,2,ramp[5]);
 relief(c,x-3,y-12,7,5,ramp,3);box(c,x-2,y-12,5,1,b[4]);
}
function counter(c){
 for(let j=0;j<7;j++)relief(c,-24+j*7,-12,8,13,t,3+j%2);
 relief(c,-26,-17,53,8,t,4);
 for(const x of [-21,19])box(c,x,-12,3,11,t[1]);
 relief(c,-9,-15,19,16,red,3);gem(c,0,-8,6);
 jar(c,-13,-16,jade);jar(c,-20,-15,b);candle(c,-5,-16);skull(c,16,-15);
 box(c,6,-19,6,4,'#a98263');box(c,5,-20,7,2,'#e1c296');
}
export const lookout=fixture(118,122,99,c=>{
 // A low thatched hunting blind with a sight slit under the eaves.
 oval(c,0,-1,38,9,'#19162690');
 box(c,-30,-43,60,38,t[0]);
 for(let x=-29;x<30;x+=6)box(c,x,-36,5,26,t[1]);
 for(const k of [-1,1]){
  beam(c,k*28-3,-44,7,46);
  line(c,t[0],[[k*27,-18],[k*12,-35]],6);
  line(c,t[3],[[k*27,-18],[k*12,-35]],3);
 }
 for(let j=-3;j<=3;j++)relief(c,j*7-3,-12+Math.abs(j),8,14,t,3);
 relief(c,-26,-13,53,5,t,4);
 relief(c,-34,-41,69,8,t,3);
 pennant(c,22,0);jar(c,-16,-13,b);candle(c,-7,-14);
 for(const [r,color] of [[11,t[0]],[10,t[4]],[9,b[5]],[7,red[3]],[5,b[5]],[3,red[2]],[1,red[5]]])
  oval(c,12,-21,r,r,color);
 const straw=['#231e2a','#3a3532','#514937','#6d653f','#89804c','#a79c63','#d1b979'];
 for(let j=0;j<5;j++){
  const w=23+4*j,y=-68+j*6;
  for(let x=-w;x<=w;x++){
   const pitch=Math.abs(x)/w;
   const h=9+pick(4,Math.floor(x/3),j)+pick(2,x,j);
   const level=(pitch>.75?2:3)+(x<0?1:0)+pick(2,Math.floor(x/4),j);
   box(c,x,y,1,h,straw[0]);
   if(Math.abs(x)===w)continue;
   box(c,x,y+1,1,h-3,straw[level-1]);
   box(c,x,y+3,1,h-6,straw[level]);
   if(pick(5,x,j)===0)box(c,x,y+4,1,4,straw[level+1]);
  }
 }
 relief(c,-24,-71,49,7,t,4);
 for(const k of [-1,1]){
  line(c,t[1],[[k*13,-67],[k*28,-39]],3);
  line(c,b[3],[[k*13,-67],[k*28,-39]]);
  for(let j=0;j<3;j++)box(c,k*15+j*2,-71,2,7,red[2+j]);
 }
 skull(c,0,-61);
});

export const camp=fixture(142,145,118,c=>{
 const half=41,peak=-89,eave=-44;
 oval(c,0,-1,half+6,9,'#19162690');
 cut(c,red[0],[[-half,-6],[-half,eave+3],[0,peak],[half,eave],[half,-6]]);
 box(c,-half+4,eave+1,2*half-8,-eave-4,t[1]);
 for(let x=-half+5;x<half-5;x+=6)box(c,x,eave+1,5,-eave-5,t[2]);
 glow(c,0,-22,38,'#f0943954');
 for(const k of [-1,1]){
  beam(c,k*(half-4)-3,eave-4,7,-eave+6);
  const x=half-9;
  c.save();c.scale(k,1);
  cut(c,red[0],[[3,eave],[x,eave],[x,0],[x-11,-5],[x-5,-21],[5,-34]]);
  cut(c,red[2],[[5,eave],[x-1,eave],[x-1,-2],[x-9,-6],[x-4,-21]]);
  line(c,red[4],[[6,eave],[x-4,-24],[x-6,-7]],2);
  box(c,x-8,-21,9,3,b[4]);box(c,x-6,-18,2,5,b[3]);
  c.restore();
 }
 beam(c,-3,peak-11,7,24);
 // Curved drape between the mast, the ribs and the low corner poles.
 for(let x=-half-4;x<=half+4;x++){
  const f=Math.abs(x)/(half+4),u=x/(half+4);
  const roof=peak+Math.round((eave-peak-6)*(1-(1-f)**1.65));
  const fold=Math.abs((u*3+3)%1-.5);
  const hem=eave+Math.round((1-f)*5+4*(1-4*fold**2));
  const face=f>.79?2:f>.6?3:f>.51?2:f>.34?3:f>.26?4:3;
  const level=face+(x<0?1:0);
  box(c,x,roof-1,1,hem-roof+3,red[0]);
  box(c,x,roof+1,1,hem-roof-1,red[level]);
  box(c,x,roof+1,1,2,red[Math.min(6,level+1)]);
  box(c,x,hem-6,1,5,red[1]);
  box(c,x,hem-5,1,1,b[4]);box(c,x,hem-2,1,1,red[4]);
  if(fold>.46){box(c,x,hem-2,1,6,b[3]);box(c,x,hem+2,1,2,b[5]);}
 }
 for(const k of [-1,1]){
  const u=k*(half+1);
  line(c,red[1],[[0,peak+1],[u*.29,peak+16],[u*.66,eave+4]],3);
  line(c,red[5],[[0,peak+1],[u*.29,peak+16],[u*.66,eave+4]]);
  box(c,u-2,eave-12,5,13,b[0]);box(c,u-1,eave-11,2,10,b[4]);
  line(c,b[1],[[u,eave-6],[k*(half+5),-7]],2);
  line(c,b[4],[[u,eave-6],[k*(half+5),-7]]);
 }
 gem(c,0,peak,6);skull(c,0,eave);
 for(const k of [-1,1])line(c,b[4],[[0,eave-5],[k*5,eave-11],[k*10,eave-12],[k*12,eave-18]],2);
 c.save();c.translate(-7,0);counter(c);c.restore();
 vigil(c,-40,2);
});

const millHouse=fixture(150,176,149,c=>{
 oval(c,0,0,47,11,'#12242b99');
 for(let i=0;i<5;i++)relief(c,-35+i*15,-12,12,22,t,2+i%2);
 for(let i=0;i<10;i++)relief(c,-35+i*7,-75,8,73,t,2+i%2);
 for(const x of [-36,-10,27])beam(c,x,-72,9,74);
 for(const y of [-64,-39,-7])relief(c,-38,y,77,8,t,3);
 for(let i=0;i<4;i++)relief(c,-28+i*5,-35,6,34,t,2);
 relief(c,-28,-36,21,5,t,4);
 box(c,-26,-30,17,1,b[1]);box(c,-24,-16,3,3,b[4]);
 for(let j=0;j<2;j++)relief(c,-30-j*2,-4+j*4,25+j*4,5,t,4);
 for(const x of [-19,12]){
  relief(c,x-10,-61,21,20,s,2);
  box(c,x-7,-59,15,14,'#a1482b');
  for(let i=-6;i<7;i+=5){
   box(c,x+i,-57,3,11,'#de7a35');box(c,x+i,-54,3,8,'#ffca6b');
   box(c,x+i,-52,3,1,t[1]);
  }
  glow(c,x,-51,21,'#ffa03462');
  relief(c,x-11,-44,23,5,t,4);
 }
 pennant(c,-6,-6);
 for(let i=0;i<6;i++)relief(c,-28,-121+i*6,13,7,s,3+i%2);
 relief(c,-30,-123,17,6,s,4);box(c,-27,-122,11,2,s[1]);
 // Stepped hipped roof with an uneven line of moss on the eaves.
 for(let j=0;j<8;j++){
  const half=29+2*j,y=-109+6*j;
  for(let u=-half;u<half;){
   const w=Math.min(half-u,8+pick(6,u,j)),h=9+pick(3,u,j),k=pick(3,j,u);
   box(c,u,y,w,h,s[0]);box(c,u+1,y,w-1,h-2,['#39404c','#3b4950','#48545a'][k]);
   box(c,u+1,y+1,1,h-4,'#657678');box(c,u+1,y+h-3,w-2,1,'#252e3a');
   if(k===2)box(c,u+2,y+2,3,1,'#637476');
   u+=w;
  }
 }
 relief(c,-31,-112,63,7,t,3);
 for(const k of [-1,1]){
  line(c,t[0],[[k*14,-111],[k*39,-62]],5);
  line(c,t[4],[[k*14,-112],[k*39,-63]],2);
  moss(c,k*30-8,-62,16,9);
  moss(c,k*24-4,-78,10,6);
 }
 relief(c,-10,-96,21,22,t,3);
 for(let i=0;i<4;i++)box(c,-8,-91+i*4,16,2,s[0]);
 cut(c,t[1],[[-16,-93],[0,-109],[17,-93]]);
 line(c,t[5],[[-15,-94],[0,-107],[15,-94]],2);
 gem(c,0,-99);moss(c,-11,-73,14,5);
});
const spokes=Array.from({length:12},(_,i)=>fixture(72,80,40,c=>{
 const point=(j,r,z=0)=>[Math.round(Math.cos((j+i/12)*Math.PI/4)*r)+z,Math.round(Math.sin((j+i/12)*Math.PI/4)*r)];
 for(const z of [-5,0]){
  const rim=Array.from({length:33},(_,n)=>point(n/4,24,z));
  line(c,t[0],rim,6);line(c,z?t[2]:t[3],rim,3);
  for(let j=0;j<8;j++){
   line(c,t[0],[[z,0],point(j,26,z)],6);
   line(c,z?t[2]:t[4],[[z,0],point(j,25,z)],3);
   if(!z)line(c,t[5],[[z,-1],point(j,24,z)]);
   line(c,t[0],[point(j-.23,27,z),point(j+.23,27,z)],6);
   line(c,t[4],[point(j-.23,27,z),point(j+.23,27,z)],3);
   box(c,...point(j,24,z),2,2,b[5]);
  }
 }
 oval(c,0,0,8,8,t[0]);oval(c,0,0,6,6,b[3]);gem(c,0,0);
}));
export function mill(c,x,y,time){
 millHouse(c,x,y);
 const frame=Math.floor(time*6);
 spokes[frame%spokes.length](c,x+27,y-17);
 for(let j=0;j<16;j++){
  const u=x+8+pick(37,j,frame),v=y+8+pick(10,frame,j);
  box(c,u,v,2+pick(6,j,frame),1,j%3?'#9ac6a1':'#dbd8b6');
  if(j%3===0)box(c,u,v-6,1,2,'#a6c2a9');
 }
}
