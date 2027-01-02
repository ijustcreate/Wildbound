import {hiveSurface} from './olthoi-hive-layout.mjs';
const pixel=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
const dirs=Array.from({length:8},(_,i)=>[Math.sin(i*Math.PI/4),Math.cos(i*Math.PI/4)]);
function larva(c,b,t){
 const [dx,dy]=dirs[b.face%8],x=b.x,y=b.y,step=b.step%8,wave=Math.sin(step*Math.PI/4);
 const p=(a,z,w,h,col)=>pixel(c,x+dx*a-dy*z,y+dy*a*.65+dx*z*.65-1,w,h,col);
 // Low segmented grub with tiny mandibular face and six little feet,
 // developed from the approved Olthoi head/abdomen palette. Eight directional
 // body axes are native integer-sized pixels, no rotated bitmap blur.
 for(let i=-2;i<=1;i++){const n=Math.sin(wave+i)*.7;for(const side of [-1,1])p(i*3,side*(3+n),2,1,'#544033');}
 for(let i=-3;i<=1;i++){
  const a=i*2,n=1+(i>-2?1:0);
  p(a,-n,4,5,'#41372e');p(a,-n,3,4,i%2?'#e0be8b':'#cba46d');p(a,-n-1,2,1,'#f4dfaf');
 }
 p(5,-2,4,4,'#584a40');p(5,-2,3,3,'#a5a78c');if(dy>=-.5){p(7,-2,1,1,'#b24a39');if(Math.abs(dx)<.6)p(7,0,1,1,'#b24a39');}p(9,-1,1,1,'#403833');
}
export function hiveLarvaEyePoints(b){const [dx,dy]=dirs[b.face%8];if(dy<-.5)return[];return (Math.abs(dx)<.6?[-2,0]:[-2]).map(z=>({x:b.x+dx*7-dy*z,y:b.y+dy*7*.65+dx*z*.65-1}));}
 function husk(c,b){const x=b.eggX,y=b.eggY;pixel(c,x-4,y-2,9,3,'#5a422e');pixel(c,x-3,y-5,3,4,'#e2c89a');pixel(c,x+2,y-4,3,4,'#cda777');pixel(c,x-2,y-5,2,1,'#f4e6c4');}
function shell(c,b){
 const x=b.x,y=b.y,p=(a,z,w,h,col)=>pixel(c,x+a,y+z,w,h,col),crack=b.stage==='hatching';
 // Rounded shell contour with shaded underside and a small dorsal glint.
 const widths=[3,5,7,7,9,9,9,9,9,9,7,7,5,3];
 for(let i=0;i<widths.length;i++){
  const w=widths[i],row=i-13,l=-Math.floor(w/2);p(l,row,w,1,'#584335');
  if(w>3){p(l+1,row,w-2,1,i>9?'#ad8957':'#d8b986');if(i<10)p(l+1,row,Math.max(1,Math.floor(w/2)-1),1,'#f0ddad');}
 }
 p(-2,-9,1,3,'#fff0c9');p(1,-3,2,2,'#ba975f');
 if(crack){p(-3,-7,6,1,'#5a4232');p(0,-8,1,4,'#5a4232');p(2,-6,3,1,'#5a4232');p(-1,-10,2,2,'#f8edc8');}
}
function mound(c,b){const x=b.x,y=b.y;pixel(c,x-7,y-1,15,3,'#442e22');pixel(c,x-5,y-3,11,4,'#92613a');pixel(c,x-3,y-5,7,2,'#ac7b47');pixel(c,x-2,y-5,3,1,'#c79759');}
export function hiveEcologyEntries(c,g,time,visible){
 const s=g.trainTest?.olthoiEcology;if(!s)return[];
 const out=[];
 for(const b of s.brood){if(Number.isFinite(b.eggX)&&['emerge','larva'].includes(b.stage)&&visible({x:b.eggX,y:b.eggY},10))out.push({depth:b.eggY,paint:()=>husk(c,b)});if(!visible(b,25))continue;out.push({depth:b.y,paint:()=>{
  if(b.stage==='larva'||b.stage==='emerge')larva(c,b,time);else if(b.stage==='buried')mound(c,b);else shell(c,b);
 }});}
 const q=(g.enemies||[]).find(e=>e.hiveKey==='queen'&&e.hp>0);
 if(q&&['dig','bury','lay'].includes(s.queen.phase)&&q.hiveCarePose&&visible(q,60)){
  const x=q.x+q.faceX*23,y=q.y+q.faceY*23;
  out.push({depth:y-1,paint:()=>{
   pixel(c,x-8,y-2,17,4,'#523525');pixel(c,x-6,y-3,12,2,'#31261f');
   if(s.queen.phase==='lay')return;
   for(let i=0;i<5;i++){const u=(s.queen.age*2.6+i*.19)%1,sign=i%2?1:-1;pixel(c,x+sign*(3+u*14),y-Math.sin(Math.PI*u)*10,2,2,i%2?'#c19460':'#815739');}
  }});
 }
 return out;
}
