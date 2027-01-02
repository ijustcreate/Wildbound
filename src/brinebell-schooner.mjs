import {carProject} from './car-projection.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

// Fore-and-aft rig. Longitudinal stations run from the transom to the bowsprit.
const stations=[[-60,9],[-51,17],[-28,21],[0,22],[25,18],[46,10],[60,1]];
const outline=[...stations.map(([x,y])=>[x,-y]),...stations.slice().reverse()];
const sheer=x=>Math.max(0,(x-26)*.13,(-x-33)*.09);
const waveAges=new WeakMap();
export const schoonerWake=boat=>waveAges.get(boat)||[];
export const deepHull=(surface,x,y,heading)=>{
 const cs=Math.cos(heading),sn=Math.sin(heading);
 for(const [along,width] of stations)for(const across of [-width,0,width]){
  if(surface(x+along*cs-across*sn,y+along*sn+across*cs)!=='water')return false;
 }
 return true;
};
export function advanceWake(b,dt,moved){
 const marks=schoonerWake(b);
 for(const m of marks)m.age+=dt;
 while(marks.length&&marks[0].age>2)marks.shift();
 if(moved&&(!marks.length||Math.hypot(b.x-marks.at(-1).cx,b.y-marks.at(-1).cy)>10)){
  marks.push({cx:b.x,cy:b.y,x:b.x-52*Math.cos(b.heading),y:b.y-41*Math.sin(b.heading),heading:b.heading,age:0});
 }
 waveAges.set(b,marks);
}
// The passenger ferry flares above the waterline. Keep its keel and the
// owner's smaller schooner unchanged, and project riders and cleats with the deck.
function shipPoint(b,x,y,z,level=z){
 if(b.ferry){
  const flare=Math.min(1,Math.max(0,level/12));
  x+=(x*.14+5)*flare;
  y*=1+.38*flare;
 }
 return carProject(b,x,y,z);
}
export function deckPosition(b,along,across=0){
 return shipPoint(b,along,across,0,14);
}
export function drawSchoonerWake(c,b,surface=()=> 'water'){
 for(const m of schoonerWake(b)){
  const life=1-m.age/2,cs=Math.cos(m.heading),sn=Math.sin(m.heading);
  c.save();c.globalAlpha*=Math.max(0,life)*.85;
  for(const side of [-1,1]){
   const spread=side*(8+19*m.age),x=m.x-sn*spread,y=m.y+cs*spread*.72;
   const end={x:x-6*cs-side*sn*3,y:y-4*sn+side*cs*2};
   if([0,.5,1].every(u=>['water','shallow'].includes(surface(x+(end.x-x)*u,y+(end.y-y)*u))))pixelLine(c,{x,y},end,side<0?'#b5d4c7':'#dfebd6',2);
  }
  c.restore();
 }
}
export function drawSchooner(c,b,time,stage=5,crew=[]){
 const furled=Boolean(b.dock&&!b.route);
 const bob=stage<4?0:Math.round(Math.sin(time*1.7)*1.1);
 const at=(x,y,z=0)=>shipPoint(b,x,y,z+bob,z);
 const line=(a,z,color,w=1)=>pixelLine(c,at(...a),at(...z),color,w);
 const face=(pts,color)=>pixelPolygon(c,pts.map(v=>at(...v)),color);
 const shell=(factor,z)=>outline.map(([x,y])=>[x*factor,y*factor,z+sheer(x)]);
 const navy=b.ferry?'#294e51':'#32495f',paint=b.ferry?'#568880':'#60829b';
 const rim=(a,w)=>a.forEach((p,i)=>line(p,a[(i+1)%a.length],'#594a36',w));
 if(stage<2){
  dryDock(stage,line,face);
  return;
 }
 const rings=[[.77,-1],[.89,2],[.96,6],[1,12],[1,14]];
 const faces=outline.map(([x,y],i)=>({i,d:at(x,y).y+at(...outline[(i+1)%outline.length]).y})).sort((a,z)=>a.d-z.d);
 const tones=[['#263c3e','#354944'],[navy,paint],['#754c35','#a36d44'],['#b99b6c','#dec59a']];
 for(let j=1;j<rings.length;j++){const lower=shell(...rings[j-1]),upper=shell(...rings[j]);
  for(const {i} of faces){const k=(i+1)%outline.length;face([lower[i],lower[k],upper[k],upper[i]],tones[j-1][Number(i<stations.length)]);}}
 if(b.ferry){
  const stripe=shell(.974,8);
  stripe.forEach((p,i)=>line(p,stripe[(i+1)%stripe.length],'#a96147',2));
 }
 const deck=shell(.96,14);face(deck,'#bd9568');rim(deck,1);
 if(b.ferry){
  for(const side of [-1,1]){
   for(const [x,w] of stations.slice(1,-1))line([x,side*w,14],[x,side*w,19],'#61472e',3);
   for(let i=2;i<stations.length-1;i++){
    const [x,w]=stations[i-1],[u,v]=stations[i];
    line([x,side*w,19],[u,side*v,19],'#e6bc83',2);
   }
  }
 }
 for(const [x,w] of stations.slice(1,-1))line([x,-w*.87,14],[x,w*.87,14],'#97724f');
 const queue=[];
 const add=(x,y,draw)=>queue.push({depth:at(x,y).y,draw});
 for(const x of [-39,-15,9])add(x,0,()=>{face([[x,-14,17],[x+5,-14,17],[x+5,14,17],[x,14,17]],'#8e623f');line([x,-14,18],[x,14,18],'#dbb27b');});
 if(stage===5){
  add(-25,9,()=>{
   const x=-32,y=6;
   for(let i=0;i<5;i++){
    const u=x+i*3,arch=[[u,y,15],[u,y,20],[u,y+2,23],[u,y+5,24],[u,y+8,22],[u,y+10,19],[u,y+10,15]];
    for(let j=1;j<arch.length;j++)line(arch[j-1],arch[j],i%2?'#b39b6e':'#8b704b');
   }
   for(const [side,h] of [[1,19],[3,22],[7,23],[10,18],[10,16]])line([x,y+side,h],[x+12,y+side,h],'#c4aa77');
  });
  if(b.ferry)for(const [cx,cy] of [[15,-12],[22,-10],[19,-4]])add(cx,cy,()=>{
   const ring=z=>Array.from({length:8},(_,i)=>[cx+Math.cos(i*Math.PI/4)*3.8,cy+Math.sin(i*Math.PI/4)*3.8,z]);
   const bottom=ring(14),lid=ring(22);
   for(let i=0;i<8;i++){const j=(i+1)%8;face([bottom[i],bottom[j],lid[j],lid[i]],i%3?'#93663e':'#b28452');}
   face(lid,'#cfaa73');
   for(const z of [16,20]){const band=ring(z);band.forEach((v,i)=>line(v,band[(i+1)%8],'#635a4c'));}
  });
  // A lashed fish box at the foremast stays on the deck as the hull turns.
  add(39,-5,()=>{
   const x=32,y=-10;
   face([[x,y,14],[x+13,y,14],[x+13,y,21],[x,y,21]],'#7f573b');
   face([[x+13,y,14],[x+13,y+9,14],[x+13,y+9,21],[x+13,y,21]],'#674b35');
   face([[x,y,21],[x+13,y,21],[x+13,y+9,21],[x,y+9,21]],'#bc945e');
   for(const u of [3,9]){line([x+u,y,21],[x+u,y+9,21],'#e0bb7c');line([x+u,y+9,21],[x+u,y+9,15],'#997547');}
  });
 }
 if(stage>=3){
  for(const [x,h,boom] of [[25,66,32],[-10,86,44]]){
   add(x,0,()=>{
    const tack=[x,0,24],peak=[x+1,0,h],clew=[x-boom,9,26];
    line([x,0,14],peak,'#5b4031',3);line([x-1,0,17],[x,0,h],'#cc9c65');
    line(peak,[x+21,-15,16],'#8f7551');line(peak,[x-20,16,15],'#9b7959');
    if(stage>=4&&!furled){const belly=[x-boom*.42,8,h*.54+9];
     face([peak,tack,belly],b.ferry?'#e5d7ae':'#e1d7bc');face([peak,belly,clew],b.ferry?'#d3bb89':'#c2c0a8');face([tack,clew,belly],'#e8d9b2');
     line(peak,clew,'#9c8969');line(tack,peak,'#fff0c7');line(tack,clew,'#88613f',2);
     for(const r of [.36,.68])line([x,0,24+(h-24)*r],[x-boom*(1-r),9*(1-r),26+(h-26)*r],'#c4b693');
    }
    if(stage>=4&&furled){
     line(tack,clew,'#826340',4);
     line([x,0,28],[x-boom,9,30],'#c4b18c',4);
     line([x-1,-1,30],[x-boom,8,31],'#efe1bd',2);
     for(const t of [.15,.46,.79])line([x-boom*t,9*t-1,31+t],[x-boom*t+1,9*t+1,26+t],'#80664a');
    }
    if(stage===5&&x<0){const drift=Math.round(Math.sin(time*3)*2);face([[x,0,h],[x-15,2,h-2+drift],[x,0,h-6]],b.ferry?'#ad5441':'#4e8490');}
   });
  }
  // Keep the extended bow rig inside the gap to the neighbouring skiff.
  const tip=b.ferry?62:71;
  add(53,0,()=>{
   line([43,0,17],[tip,0,25],'#785639',3);
   line([tip,0,25],[26,0,66],'#998767');
   if(stage>=4&&!furled)face([[tip-4,0,26],[30,0,60],[32,5,27]],'#f3e5bf');
  });
 }
 if(stage===5){add(-46,1,()=>{line([-55,0,17],[-38,4,21],'#6e4834',3);});}
 for(const person of crew)add(person.along,person.across,()=>person.draw(at(person.along,person.across,14)));
 queue.sort((a,z)=>a.depth-z.depth).forEach(o=>o.draw());
}

// The scarf joint closes between repairs. Keep the transom stripe and
// sheer of the sailing boat visible even with the bow off the stocks.
function dryDock(stage,line,face){
 const wreck=stage===0,ink='#3b3030',oak='#a56c40',sun='#e7b777';
 const spar=(a,z,width=4,wood=oak)=>{
  line(a,z,ink,width+2);line(a,z,wood,width);
  line([a[0],a[1],a[2]+1],[z[0],z[1],z[2]+1],sun);
 };
 face([[-64,-10,0],[-41,-20,0],[25,-17,0],[75,12,0],[51,23,0],[-40,26,0],[-66,15,0]],'#45352964');
 for(const x of [-48,-14,36]){
  spar([x,-26,0],[x,27,0],6,'#825333');
  spar([x,-26,1],[x,-17,13],3);
 }
 const segments=stations.slice(0,-1);
 // Lift one side of the broken forward section and shift it off the keel.
 function point(i,side,z){
  const [x,w]=stations[i],loose=wreck&&x>=25;
  return [x+(loose?9:0),side*w+(loose?(x-25)*.37+2:0),z+sheer(x)+(loose?-4+side*3:0)];
 }
 for(let i=0;i<segments.length;i++){
  if(wreck&&i===3)continue;
  face([point(i,-.95,11),point(i+1,-.95,11),point(i+1,.88,9),point(i,.88,9)],'#604538');
  for(const n of [-.6,-.32,0,.32,.6])line(point(i,n,10),point(i+1,n,10),n?'#80553b':'#c39058',2);
 }
 const strake=(i,side)=>{
  for(const [z,col] of [[9,'#303744'],[13,'#3e5768'],[17,side>0?'#547e8e':'#956140'],[21,'#643d2a']]){
   const a=point(i,side,z),b=point(i+1,side,z);
   line(a,b,ink,6);line(a,b,col,4);
  }
  line(point(i,side,20),point(i+1,side,20),'#c68b47',2);
  spar(point(i,side,24),point(i+1,side,24),3);
 };
 for(const i of [0,1,2,4,5])strake(i,-1);
 for(const x of [-47,-38,-27,-17,-7,3,13,23,35,46]){
  if(wreck&&x>4&&x<33)continue;
  const w=x>30?11:x< -42?15:19,u=x+(wreck&&x>30?9:0),offset=wreck&&x>30?9:0;
  spar([u,-w+offset,23],[u,offset,10],2);
  spar([u,offset,10],[u,w+offset,wreck&&x===3?14:23],2);
 }
 for(const side of [-1,1]){
  if(wreck)for(const j of [0,1,2]){
   const x=side>0?-28:0,z=13+j*4;
   line([x,side*21,z],[x+13-j*5,side*21,z-1],j===2?sun:'#4b6776',3);
   line([x+8-j*5,side*21,z],[x+16-j*5,side*21,z],sun);
  }else spar([-30,side*21,23],[26,side*18,23],3);
 }
 if(wreck){
  spar([-16,0,10],[-19,0,46],4);
  line([-20,0,46],[-20,0,51],sun,2);
  // Flax sail still hangs from the snapped gaff, with torn seams and loose sheets.
  spar([-51,-4,32],[8,-3,53],3);
  face([[-46,-3,33],[4,-3,51],[-2,0,41],[-3,0,31],[-10,1,36],[-13,1,25],[-19,1,34],[-28,1,23],[-27,0,32],[-37,0,27]],'#c5ad83');
  face([[-46,-3,33],[4,-3,51],[-12,0,37],[-12,1,29],[-19,0,36],[-28,1,28],[-27,0,35]],'#efdbad');
  line([-43,-3,33],[4,-3,50],'#fff1cc');
  const rope=[[7,-3,52],[10,1,23],[15,4,10],[23,5,8],[34,3,12]];
  rope.slice(1).forEach((v,i)=>line(rope[i],v,'#5e4330'));
  spar([10,5,2],[35,18,4],3);
 }else spar([0,0,10],[27,0,11],4,'#edbd72');
 spar(point(0,-1,23),point(0,1,23),3);
 for(const i of [0,1,4,5])strake(i,1);
 for(const x of [-48,-14,36])spar([x,27,1],[x,17,14],3);
 for(let i=0;i<3;i++)spar([-53+i*5,32+i*4,2],[-12+i*6,31+i*3,2],2);
 for(let i=0;i<22;i++)line([2+(i*17)%33,25+i%13,1],[4+(i*17)%33,25+i%13,1],i%2?sun:'#9a704b');
}
