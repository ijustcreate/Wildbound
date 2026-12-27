import {pixelLine} from './pixel-shapes.mjs';
import {fallingSlate} from './silkfall-stone.mjs';
import {realmHash as hash} from './realm-layout.mjs';

const line=(c,x,y,u,v,ink,w=1)=>pixelLine(c,{x,y},{x:u,y:v},ink,w);
function puff(c,x,y,r,ink){
 c.fillStyle=ink;
 const step=Math.max(1,Math.round(r*.23));
 for(let i=-2;i<=2;i++){
  const half=Math.round(r*[.46,.83,1,.88,.54][i+2]);
  c.fillRect(Math.round(x)-half,Math.round(y)+i*step,half*2,step);
 }
}

// A braided dragline terminates behind the abdomen. The player and the
// warning remain in front of the trailing silk after the queen touches down.
export function dragline(c,x,y,t,release=0){
 const end=Math.round(y-46-release*release*680);
 const start=y-950;
 c.save();
 c.globalAlpha*=1-release;
 line(c,x,start,x,end,'#16182a',5);
 line(c,x,start,x,end,'#8f8fa8',3);
 line(c,x-1,start,x-1,end,'#f3eef2');
 for(let j=0;j<end-start;j+=12){
  line(c,x+1,end-j,x-1,end-j-6,'#e1dfed');
  if(j%60===0){
   c.fillStyle='#f7f6ff';c.fillRect(x-2,end-j-3,2,3);
  }
 }
 for(const side of [-1,1]){
  const bend=side*(4+Math.round(2*Math.sin(t*9)));
  line(c,x,end-136,x+bend,end-40,'#c8cbe1a1');
  line(c,x+bend,end-40,x+side*9,end+12,'#d2d4e9d4');
 }
 c.restore();
}

// Triggered by contact, independent of the queen's subsequent position.
export function rockfall(hit){
 const rocks=[];
 for(const b of hit.rocks||[]){
  const after=hit.age-b.lands;
  if(hit.age<b.warning||after>.83)continue;
  const progress=Math.min(1,(hit.age-b.warning)/b.flight);
  rocks.push({...b,after,progress,height:340*(1-progress**2)});
 }
 return rocks;
}

function rockShadow(c,{x,y,radius,progress,after}){
 // A stable outer edge marks the hit area. The umbra sharpens as the
 // stone approaches, with a brief warm rim for the last quarter second.
 c.save();
 for(let layer=0;layer<5;layer++){
  const r=radius*(1-layer*(.18-.12*progress));
  c.globalAlpha=.15+progress*.14;
  c.fillStyle='#08071a';
  for(let dy=-Math.floor(r);dy<=r;dy++){
   const w=Math.floor(Math.sqrt(r*r-dy*dy));
   c.fillRect(x-w,y+dy,2*w+1,1);
  }
 }
 c.restore();
 c.fillStyle=after>-.25?'#ffc477':'#b2a8bda6';
 for(let d=-4;d<=4;d++){
  const rim=Math.round(Math.sqrt(radius*radius-d*d));
  for(const side of [-1,1]){
   c.fillRect(x+side*rim-(side>0?1:0),y+d,2,1);
   c.fillRect(x+d,y+side*rim-(side>0?1:0),1,2);
  }
 }
}

export function impactFloor(c,hit){
 const {x,y,age}=hit;
 if(age<.55){
  const t=age/.55;
  c.save();c.globalAlpha*=1-t;
  puff(c,x,y,84+22*t,'#090c1bba');
  for(let i=0;i<42;i++){
   const a=i*2.4,r=44+(1-(1-t)**3)*(60+hash(i,3)*42);
   const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r*.64;
   puff(c,u,v-12*t,6+t*15,i%3?'#ada19999':'#716d80a0');
   line(c,u,v,u-11*Math.cos(a),v-7*Math.sin(a),'#e6d6bbc0',2);
  }
  c.restore();
 }
 for(const b of rockfall(hit)){
  if(b.after<0)rockShadow(c,b);
  else if(b.after<.38){
   c.save();c.globalAlpha*=1-b.after/.38;
   puff(c,b.x,b.y,b.r+45*b.after,'#c1af9c99');c.restore();
  }
 }
}

export function impactSubjects(add,hit){
 if(hit.age<.24)add(hit.y-1,c=>dragline(c,Math.round(hit.x),hit.y,0,hit.age/.24));
 for(const b of rockfall(hit))add(b.y+b.height,c=>{
  if(b.after<0){
   fallingSlate(c,b.x,b.y-b.height,b.r,b.seed);
   return;
  }
  c.save();c.globalAlpha*=Math.min(1,(.83-b.after)*4);
  for(let i=0;i<8;i++){
   const a=i*2.4+b.seed,speed=hash(b.seed,i);
   const t=b.after/(.28+.18*speed),dist=(13+speed*32)*Math.min(1,t*.79);
   const h=t<1?4*t*(1-t)*(9+speed*24):Math.max(0,16*(t-1)*(1.5-t));
   const x=Math.round(b.x+Math.cos(a)*dist),y=Math.round(b.y+Math.sin(a)*dist*.56-h);
   c.fillStyle='#191927';c.fillRect(x-2,y-1,5,4);
   c.fillStyle=i%2?'#898290':'#aa9782';c.fillRect(x-2,y-2,4,2);
   c.fillStyle='#56536a';c.fillRect(x-1,y,3,2);
  }
  c.restore();
 });
}
