const ink='#263a35',deep='#32574e',teal='#4e8170',high='#8eb8a1',brass='#c0aa73',pale='#dce7be';
const pixel=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
function line(c,a,b,w,color){const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let i=0;i<=steps;i++)pixel(c,a.x+(b.x-a.x)*i/steps-w/2,a.y+(b.y-a.y)*i/steps-w/2,w,w,color);}
function ellipseBody(c,center,forward,pour,scale){
 const x=center.x,y=center.y,f=forward,dx=f.x*pour*2*scale;
 // Small, oval metal can, with an actual handle and long tapered rose spout.
 const tail={x:x-5*f.x*scale,y:y-5*f.y*scale-2*scale};
 const cap={x:tail.x-4*f.x*scale,y:tail.y-3*scale};
 line(c,{x:tail.x,y:tail.y},cap,2*scale,ink);
 line(c,cap,{x:cap.x,y:cap.y+7*scale},2*scale,ink);
 line(c,{x:cap.x,y:cap.y+7*scale},{x:tail.x,y:tail.y+6*scale},2*scale,ink);
 line(c,{x:tail.x,y:tail.y-1},cap,scale,high);
 const top={x:x-dx,y:y-4*scale},bottom={x:x+dx,y:y+4*scale};
 line(c,top,bottom,9*scale,ink);
 line(c,{x:top.x,y:top.y+scale},{x:bottom.x,y:bottom.y-scale},7*scale,teal);
 line(c,{x:top.x-2*scale,y:top.y+scale},{x:bottom.x-2*scale,y:bottom.y-2*scale},scale,high);
 line(c,{x:top.x+3*scale,y:top.y+2*scale},{x:bottom.x+3*scale,y:bottom.y-2*scale},scale,deep);
 pixel(c,top.x-3*scale,top.y-2*scale,6*scale,2*scale,ink);
 pixel(c,top.x-2*scale,top.y-2*scale,4*scale,scale,brass);
 const start={x:x+f.x*3*scale,y:y+f.y*3*scale+2*scale};
 const bend={x:x+f.x*7*scale,y:y+f.y*7*scale-1*scale+pour*4*scale};
 const tip={x:x+f.x*11*scale,y:y+f.y*11*scale-3*scale+pour*8*scale};
 line(c,start,bend,3*scale,ink);line(c,bend,tip,3*scale,ink);
 line(c,start,bend,scale,teal);line(c,bend,tip,scale,high);
 pixel(c,tip.x-1.5*scale,tip.y-1.5*scale,3*scale,3*scale,ink);
 pixel(c,tip.x-scale,tip.y-scale,2*scale,2*scale,brass);
 pixel(c,tip.x,tip.y-scale,scale,scale,pale);
 return tip;
}
export function drawHeldWateringCan(c,a,b,direction,project,pour=0,time=0){
 const raw=project([0,8,0],direction),len=Math.hypot(raw.x,raw.y)||1,forward={x:raw.x/len,y:raw.y/len};
 const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 const center={x:mid.x+forward.x*(2+pour),y:mid.y+forward.y*(2+pour)+3};
 const tip=ellipseBody(c,center,forward,pour,.76);
 if(pour>.08){
  const life=.48;
  for(let i=0;i<6;i++){
   const t=((time+i*.077)%life+life)%life,spread=(i%3-1)*t*6;
   const x=tip.x+forward.x*t*21+spread,y=tip.y+forward.y*t*19+t*t*36;
   pixel(c,x,y,1,t>.25?2:1,i%3?'#9edee8':'#dcf2e8');
  }
 }
}
export function paintWateringCanIcon(c){ellipseBody(c,{x:9,y:12},{x:1,y:0},0,.92);}

// A few physical drops land on the selected soil, independent of the
// native hand-prop depth. They are visible even when the can is behind the
// explorer in a north-facing view, but never count as projectiles.
export function drawWaterPlantTarget(c,target,age){
 if(!(age>.55&&age<2.05))return;
 for(let i=0;i<4;i++){
  const t=((age+i*.103)%0.39)/.39,x=target.x+(i%3-1)*3;
  pixel(c,x,target.y-6+(6*t*t),1,1,i%2?'#87c8d5':'#d4e7dc');
  if(t>.86)pixel(c,x-1,target.y,3,1,'#91c9d4aa');
 }
}
