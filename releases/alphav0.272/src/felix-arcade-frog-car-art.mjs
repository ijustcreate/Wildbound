// Original top-down 1px road sprites: design proportions and palettes from
// Wildbound Rally's native 13-model atlas. No oblique art shrunk into the lane.
import {RALLY_CARS} from './felix-arcade-rally-car-art.mjs';
export const CROSSING_CARS=Object.freeze([...RALLY_CARS.map(c=>({id:c.id,color:c.color,width:c.native.w,length:c.native.h})),{id:'diesel-truck',color:'#6ba0a1',width:100,length:220}].map(Object.freeze));
const shade=(c,m)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*m)).toString(16).padStart(2,'0')).join('');
export function drawCrossingCar(c,o,screenX,y,time){
 const car=CROSSING_CARS[o.carIndex%14]||CROSSING_CARS[0],d=o.speed>0?1:-1,l=Math.round(o.len),px=Math.round(screenX),cy=Math.round(y)+8;
 const body=car.color,top=shade(body,1.19),lower=shade(body,.64),edge='#23313a',glass='#314c57',glint='#8bb4b8';
 const rect=(x,dy,w,h,col)=>{w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));c.fillStyle=col;c.fillRect(px+(d>0?Math.round(x):l-Math.round(x)-w),cy+Math.round(dy),w,h)};
 const model=car.id;
 const long=['rv','maple-sundae','diesel-truck'].includes(model);
 const narrow=model==='hover-car'?4:long?6:5;
 // Tire strips and a one-pixel contact shadow; actual body occupies lane hit rect.
 rect(2,narrow,l-4,1,'#252f36');
 if(model!=='hover-car'){
  for(const x of [Math.round(l*.18),Math.round(l*.68)]){rect(x,-narrow-1,5,2,'#17252e');rect(x,narrow-1,5,2,'#17252e');}
 }
 rect(0,-narrow+2,l,2*narrow-4,edge);rect(1,-narrow+1,l-2,narrow*2-2,edge);rect(3,-narrow,l-6,narrow*2,edge);rect(2,-narrow+2,l-4,2*narrow-4,body);rect(4,-narrow+1,l-8,2*narrow-2,body);
 rect(3,-narrow+1,l-6,1,top);rect(3,narrow-2,l-6,1,lower);
 const front=Math.round(l*.70),rear=Math.round(l*.15);
 if(model==='diesel-truck'){
   const cab=Math.round(l*.27),tr=l-cab-4;
   rect(3,-5,tr,10,'#c2aa7c');rect(4,-4,tr-2,1,'#f2d8a7');rect(4,3,tr-2,1,'#8e7b60');
   for(let i=6;i<tr;i+=5)rect(i,-3,1,6,'#9e8d73');
   rect(l-cab-1,-5,cab,10,'#518b91');rect(l-cab,-4,cab-3,1,'#9bd1c8');rect(l-7,-3,3,6,glass);rect(l-7,-2,1,4,glint);rect(l-cab-2,-4,1,8,'#39454a');
   for(let i=1;i<=3;i++){const phase=(time*3+i*.31)%1;const w=2+Math.floor(phase*3);c.globalAlpha=(1-phase)*.27;c.fillStyle='#a9afa9';c.fillRect(Math.round((d>0?px:px+l)-d*(5+i*5+phase*8)),cy+Math.round((i%2)-phase*2),w,w);c.globalAlpha=1;}
 }else if(model==='pickup'||model==='pickup-red'){
   rect(3,-4,Math.round(l*.43),8,'#1d3039');rect(4,-3,Math.round(l*.40),6,'#475751');
   for(let i=5;i<l*.4;i+=4)rect(i,-3,1,6,'#2e3c40');
   rect(Math.round(l*.51),-4,Math.round(l*.20),8,body);rect(front-3,-3,4,6,glass);rect(front-3,-2,1,4,glint);
 }else if(model==='rv'||model==='maple-sundae'){
   const cream='#e8d3af';rect(3,-5,l-10,10,cream);rect(4,-4,l-12,1,'#fff0d1');
   rect(l-11,-4,5,8,glass);rect(l-10,-3,1,6,glint);
   if(model==='maple-sundae'){
    rect(4,3,l-15,2,'#d86873');rect(rear,-3,5,5,'#b77b68');rect(rear+1,-2,3,3,'#fff0c5');
    for(let i=4;i<l-14;i+=5)rect(i,-5,2,1,'#c36470');
   }else {rect(7,-3,8,6,'#bfae98');rect(8,-2,6,4,'#d8c6ab');rect(Math.round(l*.55),-3,5,5,'#a79f87');rect(4,3,l-14,1,'#71978c');}
 }else if(model==='mystery-machine'){
   rect(3,-4,l-10,8,'#77b9cf');rect(3,2,l-9,2,'#9dc05b');rect(l-11,-3,5,6,glass);
   const flower=Math.floor(l*.35);rect(flower,-2,4,4,'#e5a04c');rect(flower+1,-3,2,6,'#e5a04c');rect(flower+1,-1,2,2,'#e8d38b');
 }else if(model==='time-machine'){
   rect(3,-3,l-6,6,'#b5c0c6');rect(5,-3,8,6,'#39454d');rect(6,-2,6,1,'#c3a26a');rect(front-4,-3,5,6,glass);
   rect(3,-4,l-7,1,'#7dc3c9');rect(5,3,l-11,1,'#b9d6cf');
 }else if(model==='hover-car'){
   rect(3,-3,l-6,6,'#e4d5ae');rect(5,-4,l-10,1,'#b9e9db');rect(5,3,l-10,1,'#a4e0da');rect(front-5,-2,5,5,'#283a51');rect(4,-2,3,4,'#90c9ba');
 }else {
   rect(rear,-3,3,6,glass);rect(rear+1,-2,1,4,glint);
   rect(rear+4,-4,Math.max(3,front-rear-6),8,top);rect(front-2,-3,4,6,glass);rect(front-2,-2,1,4,glint);
   rect(front+3,-3,Math.max(1,l-front-6),6,body);
 }
 rect(l-2,-3,2,2,'#fff0bf');rect(l-2,2,2,2,'#fff0bf');rect(0,-3,2,2,'#d76f69');rect(0,2,2,2,'#d76f69');
}
