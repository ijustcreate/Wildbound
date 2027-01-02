import {vegetationWind,vegetationWindStrength} from './vegetation-motion.mjs';

const ink='#142526';
const roseRows=[
 '  drddd  ',
 ' drhrrrd ',
 'dhrddhrrd',
 'drdrhrdrd',
 ' rdrddrh ',
 '  rrhrd  ',
 '   ddd   ',
];
const petals={d:'#6b1938',r:'#cc3149',h:'#ff9079'};
function rose(c,x,y){
 for(const [j,row] of roseRows.entries())for(let i=0;i<row.length;i++){
  const color=petals[row[i]];
  if(color){c.fillStyle=color;c.fillRect(x+i-4,y+j-3,1,1);}
 }
}
export function paintRoseItem(c){
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 for(let n=0;n<13;n++){
  const x=13-Math.floor(n/2);
  r(x,9+n,3,2,ink);r(x+1,9+n,1,1,'#8cb65b');
 }
 for(const [x,y,side] of [[11,15,-1],[12,18,1]]){
  for(let i=0;i<7;i++){
   const h=Math.min(i+2,8-i,5);
   r(x+i*side,y-i,2,h,ink);r(x+i*side,y-i,1,h-1,'#498455');
   if(i>2)r(x+i*side,y-i,1,1,'#b2c96a');
  }
 }
 rose(c,15,6);
}

const leafRamps=[
 ['#203e33','#376047','#628550','#a2af5b'],
 ['#1b3433','#31574a','#517666','#91a975'],
 ['#282f36','#40463c','#667348','#a09e5d'],
];
function leaf(c,x,y,side,ramp,light){
 const r=(a,b,w,h,color)=>{c.fillStyle=color;c.fillRect(x+(side<0?1-a-w:a),y+b,w,h);};
 r(0,-1,5,3,ink);r(2,-3,5,4,ink);r(5,-4,3,2,ink);
 r(1,-1,4,2,ramp[0]);r(3,-2,4,2,ramp[1]);
 r(2,-2,3,1,ramp[2]);r(5,-3,2,1,ramp[light?3:2]);
}
export function drawBriar(c,p,time,g){
 const seed=p.variant||0,ramp=leafRamps[p.rose?0:1+seed%2];
 const wind=vegetationWind(p.x,p.y,time,Math.min(1.6,vegetationWindStrength(g||{})));
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const gust=(h,i)=>Math.round((wind*1.9+.34*Math.sin(2.7*time+i+seed))*h/24);
 // Root, dark interior, then overlapping fans from back to front.
 r(-12,-2,25,5,'#10232190');r(-10,-8,21,9,ink);r(-7,-13,15,6,ramp[0]);
 const stems=[];
 for(let i=0;i<5;i++){
  const x=(i-2)*(p.rose?3:5);
  const h=p.rose?[17,21,26,20,18][i]+(seed*3+i)%4:17-Math.abs(i-2)*2+(seed*7+i*3)%6;
  const reach=p.rose?x:x+Math.round(Math.sin(seed+i*7)*3);
  for(let j=0;j<h;j+=2){
   const u=Math.round(reach*j/h)+gust(j,i);
   r(u-1,-j,3,3,ink);r(u,-j,1,2,ramp[2]);
   if(j%6===4)r(u+(i%2?-2:1),-j-1,2,1,'#897655');
  }
  stems.push({x:reach+gust(h,i),h});
 }
 for(let band=0;band<4;band++)for(let i=0;i<5;i++){
  const h=stems[i].h-3-band*5;
  if(h<1)continue;
  const x=Math.round((i-2)*(p.rose?3.6:5))+gust(h,i);
  leaf(c,x,-h,(i+band+seed)%2?1:-1,ramp,band<2);
  if(band===2||band===0)leaf(c,x,-h+2,(i+band+seed)%2?-1:1,ramp,false);
 }
 for(const [i,{x,h}] of stems.entries()){
  if(p.rose){
   if(i%2!==0||p.picked)leaf(c,x,-h+1,i<2?1:-1,ramp,true);
  }else{
   const u=x+(i%2?2:-2);
   r(x,-h-2,1,4,'#837453');r(Math.min(x,u),-h-2,3,1,'#635043');
   if((i+seed)%3===0){
    r(u-2,-h-4,5,4,'#402a43');r(u-1,-h-4,3,3,'#965172');r(u-1,-h-4,1,1,'#ffb297');
   }else r(u,-h-4,1,3,'#baa377');
  }
 }
 if(p.rose)for(const i of [0,4,2]){
  const {x,h}=stems[i],y=-h;
  if(!p.picked){rose(c,x,y);continue;}
  if(!p.roseBud)continue;
  // Closed petals sit inside a fork of green sepals.
  if(p.roseBud===2){
   r(x-2,y-3,5,4,petals.d);r(x-1,y-4,3,6,petals.d);
   r(x-1,y-3,3,3,petals.r);r(x-1,y-3,1,2,petals.h);
   r(x-2,y-1,1,2,ramp[2]);r(x+2,y-1,1,2,ramp[1]);
  }else{
   r(x-1,y-2,3,3,petals.d);r(x,y-2,1,2,petals.h);
  }
  r(x-1,y,1,2,ramp[3]);r(x,y+1,2,2,ramp[1]);r(x+1,y,1,1,ramp[2]);
 }
}
