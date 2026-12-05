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
export function deckPosition(b,along,across=0){
 const cs=Math.cos(b.heading),sn=Math.sin(b.heading);
 return {x:b.x+along*cs-across*sn,y:b.y+(along*sn+across*cs)*.72};
}
export function drawSchoonerWake(c,b){
 for(const m of schoonerWake(b)){
  const life=1-m.age/2,cs=Math.cos(m.heading),sn=Math.sin(m.heading);
  c.save();c.globalAlpha*=Math.max(0,life)*.85;
  for(const side of [-1,1]){
   const spread=side*(8+19*m.age),x=m.x-sn*spread,y=m.y+cs*spread*.72;
   pixelLine(c,{x,y},{x:x-6*cs-side*sn*3,y:y-4*sn+side*cs*2},side<0?'#b5d4c7':'#dfebd6',2);
  }
  c.restore();
 }
}
export function drawSchooner(c,b,time,stage=5,crew=[]){
 const furled=Boolean(b.dock&&!b.route);
 const bob=stage<4?0:Math.round(Math.sin(time*1.7)*1.1);
 const at=(x,y,z=0)=>{const p=carProject(b,x,y,z+bob);return p;};
 const line=(a,z,color,w=1)=>pixelLine(c,at(...a),at(...z),color,w);
 const face=(pts,color)=>pixelPolygon(c,pts.map(v=>at(...v)),color);
 const shell=(factor,z)=>outline.map(([x,y])=>[x*factor,y*factor,z+sheer(x)]);
 const navy=b.ferry?'#294e51':'#32495f',paint=b.ferry?'#568880':'#60829b';
 const rim=(a,w)=>a.forEach((p,i)=>line(p,a[(i+1)%a.length],'#594a36',w));
 if(stage<2){
  for(const x of [-47,-21,18,44]){line([x,-26,0],[x,26,0],'#614b36',4);line([x+1,-26,1],[x+1,26,1],'#b28a5b',2);}
  line([-58,0,3],[59,0,8],'#4c352b',5);line([-55,0,6],[60,0,11],'#bf9264',2);
  for(const [x,width] of stations.slice(1,-1)){const w=stage===0&&x===0?width*.4:width;
   line([x,0,5],[x,-w,17],'#705139',4);line([x,0,5],[x,width,16],'#bf9865',3);}
  for(let i=0;i<3;i++)line([-45+i*4,25+i*4,2],[12+i*8,22+i*4,2],i%2?'#af8756':'#846244',3);
  if(stage===0)return;
  for(const side of [-1,1])for(let i=1;i<4;i++){const [x,y]=stations[i],[u,v]=stations[i+1];line([x,side*y,13],[u,side*v,14],'#a8794d',4);}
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
  add(53,0,()=>{line([43,0,17],[71,0,25],'#785639',3);line([71,0,25],[26,0,66],'#998767');if(stage>=4&&!furled)face([[67,0,26],[30,0,60],[32,5,27]],'#f3e5bf');});
 }
 if(stage===5){add(-46,1,()=>{line([-55,0,17],[-38,4,21],'#6e4834',3);});}
 for(const person of crew)add(person.along,person.across,()=>person.draw(at(person.along,person.across,14)));
 queue.sort((a,z)=>a.depth-z.depth).forEach(o=>o.draw());
}
