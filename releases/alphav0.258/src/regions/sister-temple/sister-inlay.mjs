import {axis,halls} from '../../sister-layout.mjs';
import {basalt as s,brass,jade,box,line,cut,oval,gem,glow,pick,noise} from './sister-pixels.mjs';

const slate='#1a2030',patina='#234944',wear='#b4ae9b';
const point=(a,r)=>[Math.round(r*Math.cos(a)),Math.round(.84*r*Math.sin(a))];
export function mosaic(c,r,n){
 // Alternating blocks and chipped brass seams around a recessed channel.
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
  const tile=(lo,hi,color,gap=0)=>cut(c,color,[point(a+gap,lo),point(a+gap,hi),point(b-gap,hi),point(b-gap,lo)]);
  tile(r-6,r+7,slate);tile(r-5,r+6,i%3?s[3]:s[2],.004);
  tile(r-4,r-2,i%5?brass[3]:brass[2],.007);
  tile(r-1,r+4,i%4?'#163637':patina,.006);
  tile(r+4,r+5,i%3?s[6]:s[5],.005);
  const [x,y]=point((a+b)/2,r+1);
  if(i%3===1){
   box(c,x-2,y-1,4,3,slate);box(c,x-1,y,2,1,jade[4]);
  }else if(i%4===0)box(c,x,y,2,2,s[4]);
 }
}
function windRose(c){
 const ring=[];
 for(const [u,v] of [[69,118],[-69,118],[-139,52],[-139,-52],[-69,-118],[69,-118],[139,-52],[139,52],[69,118]])ring.push([u,v]);
 line(c,'#99939e',ring,8);line(c,slate,ring,7);line(c,'#24534b',ring,3);
 for(let j=0;j<4;j++){
  const a=Math.PI*.5*j;
  const p=(x,y)=>[Math.round(x*Math.cos(a)-y*Math.sin(a)),Math.round(.84*(x*Math.sin(a)+y*Math.cos(a)))];
  cut(c,slate,[p(0,0),p(12,-29),p(51,-51),p(29,-12)]);
  cut(c,patina,[p(3,-3),p(14,-25),p(42,-42),p(26,-13)]);
  line(c,brass[3],[p(9,-9),p(42,-42)]);
  for(const [w,l,color] of [[22,109,slate],[18,97,'#997354'],[16,93,jade[1]]]){
   cut(c,color,[p(0,0),p(25,-w),p(l,0),p(25,w)]);
  }
  cut(c,patina,[p(0,0),p(25,-15),p(93,0)]);
  line(c,jade[3],[p(18,0),p(71,0)]);
  for(const d of [63,72,81]){
   const [x,y]=p(d,0);
   box(c,x-1,y-1,3,3,brass[4]);
  }
  const [x,y]=p(139,0);gem(c,x,y,12);
  const [u,v]=p(108,0);gem(c,u,v,6);
 }
 mosaic(c,33,24);gem(c,0,0,17);glow(c,0,0,31,'#45ea8c3e');
}
function threeSpirals(c){
 // Three coils of graduated stone tesserae. Each enters the next at the
 // hub and narrows to an individual jewel.
 const arms=[];
 for(let i=0;i<3;i++){
  const turn=Math.PI*(i*2/3-.5);
  const trace=[];
  for(let j=0;j<=124;j++){
   const t=j/124,r=44*(1-t)+5,a=Math.PI+t*Math.PI*2.34;
   const u=49+Math.cos(a)*r,v=Math.sin(a)*r;
   trace.push([Math.round(Math.cos(turn)*u-Math.sin(turn)*v),Math.round(.87*(Math.sin(turn)*u+Math.cos(turn)*v))]);
  }
  arms.push(trace);
 }
 for(const [dy,delta,col] of [[1,3,'#a49b99'],[0,3,slate],[0,0,'#183536'],[0,-4,'#295449']]){
  for(const trace of arms)trace.forEach(([x,y],j)=>{
   const w=Math.round(10-8*j/124)+delta;
   if(w>0)oval(c,x,y+dy,w,Math.max(1,Math.round(w*.86)),col);
  });
 }
 for(const trace of arms){
  for(let i=2;i<trace.length-2;i+=7){
   const [x,y]=trace[i],[u,v]=trace[i+1];
   const d=Math.hypot(u-x,v-y)||1,w=10-8*i/124;
   const dx=Math.round(w*(v-y)/d),dy=Math.round(w*(x-u)/d);
   line(c,slate,[[x-dx,y+dy],[x+dx,y-dy]]);
   line(c,'#51956b',[[x+dx,y-dy],[x+dx*.45,y-dy*.45]]);
  }
  for(let i=2;i<trace.length;i+=4){
   const [x,y]=trace[i];
   box(c,x-1,y-1,3,2,i%3?jade[3]:brass[3]);
   if(i%5===2)box(c,x,y,2,1,jade[4]);
  }
  const [x,y]=trace.at(-1);gem(c,x,y,6);
 }
 gem(c,0,0,11);
}
export function inlay(c,i){
 c.save();c.translate(axis,halls[i]);
 c.globalAlpha=.9;
 if(i===1)windRose(c);
 else{
  const r=i===2?146:77;
  mosaic(c,r,i===2?96:48);
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6,[x,y]=point(a,r);
   if(k%3===0)gem(c,x,y,10);
   else{
    const [dx,dy]=point(a,r-11);
    line(c,slate,[[x,y],[dx,dy]],5);line(c,brass[3],[[x,y],[dx,dy]],2);
    box(c,dx-1,dy-1,3,3,brass[4]);
   }
  }
  if(i===2)threeSpirals(c);
 }
 // Break up long unweathered runs in the inlays.
 for(let n=0;n<630;n++){
  const dx=pick(300,143,n)-150,dy=pick(260,n,17)-130;
  box(c,dx,dy,1+n%4,1,noise(dx,dy)<.5?wear+'4a':'#17183044');
 }
 c.restore();
}
