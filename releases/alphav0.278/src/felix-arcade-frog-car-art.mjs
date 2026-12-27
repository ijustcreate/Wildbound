// Native 1px three-quarter road sprites: the original Wildbound Rally models
// translated to the existing lane footprint, with roof, near side and wheels.
import {RALLY_CARS} from './felix-arcade-rally-car-art.mjs';
export const CROSSING_CARS=Object.freeze([...RALLY_CARS.map(c=>({id:c.id,color:c.color,width:c.native.w,length:c.native.h})),{id:'diesel-truck',color:'#6ba0a1',width:100,length:220}].map(Object.freeze));
const shade=(c,m)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*m)).toString(16).padStart(2,'0')).join('');
export function drawCrossingCar(c,o,screenX,y,time){
 const car=CROSSING_CARS[o.carIndex%14]||CROSSING_CARS[0],d=o.speed>0?1:-1,l=Math.round(o.len),px=Math.round(screenX),cy=Math.round(y)+8;
 const body=car.color,top=shade(body,1.19),lower=shade(body,.64),edge='#23313a',glass='#314c57',glint='#8bb4b8';
 const raw=(x,dy,w,h,col)=>{w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));c.fillStyle=col;c.fillRect(px+(d>0?Math.round(x):l-Math.round(x)-w),cy+Math.round(dy),w,h)};
 // Existing roof-specific details project onto a compressed, raised top plane.
 const rect=(x,dy,w,h,col)=>raw(x,Math.round(dy*.66)-2,w,Math.max(1,Math.round(h*.66)),col);
 const model=car.id;
 const long=['rv','maple-sundae','diesel-truck'].includes(model);
 const narrow=model==='hover-car'?4:long?6:5;
 // Ground-contact shadow remains inside the visual footprint; only the roof shifts upward.
 raw(2,5,l-4,2,'#242e34');raw(4,7,l-8,1,'#303940');
 if(model!=='hover-car')for(const x of [Math.round(l*.18),Math.round(l*.68)])raw(x,-narrow-1,4,2,'#1a232a');
 // The near body plane has its own darker material, sill and stepped end caps.
 raw(0,-2,l,6,edge);raw(2,-1,l-4,6,lower);raw(3,-1,l-6,2,body);raw(3,3,l-6,1,shade(body,.78));
 const sideWindow=(x,w,col=glass)=>{raw(x,0,w,2,edge);raw(x+1,0,Math.max(1,w-2),1,col);};
 if(model==='diesel-truck'){
   const cab=Math.round(l*.27),tr=l-cab-4;raw(3,-1,tr,5,'#a38b63');raw(4,-1,tr-2,1,'#c5ae82');for(let i=7;i<tr;i+=5)raw(i,0,1,3,'#867451');raw(l-cab-2,-1,1,5,edge);sideWindow(l-cab,Math.max(3,cab-5),glint);
 }else if(model==='pickup'||model==='pickup-red'){
   raw(3,-1,Math.round(l*.43),3,shade(body,.74));sideWindow(Math.round(l*.49),Math.max(3,Math.round(l*.24)),glint);raw(Math.round(l*.75),1,1,3,lower);
 }else if(long){
   raw(3,-1,l-8,5,model==='maple-sundae'?'#aebd9d':'#b6a287');raw(4,2,l-10,1,model==='maple-sundae'?'#ce7883':'#71978c');sideWindow(l-9,5,glint);
   if(model==='maple-sundae'){raw(7,0,Math.max(3,Math.round(l*.30)),2,'#805b53');raw(8,0,2,1,'#ffe1a6');}else{sideWindow(6,5,'#92a6a3');sideWindow(12,4,'#92a6a3');}
 }else if(model==='mystery-machine'){
   raw(3,2,l-6,1,'#9dc05b');sideWindow(l-9,5,glint);raw(Math.round(l*.28),0,3,2,'#e5a04c');raw(Math.round(l*.28)+1,0,1,1,'#f6d691');
 }else if(model==='time-machine'){
   raw(3,2,l-6,1,'#72b7c1');sideWindow(Math.round(l*.43),Math.max(3,Math.round(l*.22)),glint);raw(5,1,3,2,'#767a81');
 }else if(model==='hover-car'){
   raw(4,2,l-8,1,'#9bded5');raw(5,5,3,1,'#b4f0cf');raw(l-8,5,3,1,'#b4f0cf');
 }else {
   sideWindow(Math.round(l*.32),Math.max(4,Math.round(l*.37)),glint);raw(Math.round(l*.52),1,1,3,lower);raw(Math.round(l*.61),2,2,1,shade(body,1.13));
 }
 // Raised roof silhouette, retaining model-specific geometry and livery.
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
 // The narrow near-facing glass line belongs to the side plane, not the roof.
 if(!long&&model!=='mystery-machine'&&model!=='hover-car'){
   const cabStart=Math.round(l*(model.startsWith('pickup')?.49:.32)),cabWidth=Math.max(3,Math.round(l*(model.startsWith('pickup')?.24:.37)));
   raw(cabStart,0,cabWidth,2,glass);raw(cabStart+1,0,Math.max(1,cabWidth-2),1,glint);
   if(cabWidth>=5)raw(cabStart+Math.floor(cabWidth/2),0,1,2,edge);
 }else if(!model.includes('hover')){raw(l-8,0,4,2,glass);raw(l-7,0,2,1,glint);}
 // Visible near-wheel arches, tire tread, and small steel hubs in the foreground plane.
 if(model!=='hover-car'){
   const wheelXs=model==='diesel-truck'?[Math.round(l*.13),Math.round(l*.32),Math.round(l*.76)]:[Math.round(l*.18),Math.round(l*.68)];
   for(const x of wheelXs){raw(x-1,2,6,4,edge);raw(x,3,4,4,'#151f26');raw(x+1,4,2,2,'#657376');raw(x+1,4,1,1,'#a8a99e');}
 }
 raw(l-2,0,2,3,lower);raw(l-2,0,2,1,'#f8e5b6');raw(0,0,2,2,'#a95551');
}
