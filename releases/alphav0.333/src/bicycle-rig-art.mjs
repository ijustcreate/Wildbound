// Render rigid frame, tires, crank and grips in the same depth queue as
// the actual explorer. The bike never paints substitute limbs or draws
// an entire foreground bicycle after the rider.
import {bicyclePedalTargets} from './bicycle-rider-pose.mjs';
const ink='#332832',steel='#596574',silver='#a2b2ac',light='#e4b68a',wood='#824732';
const avg=(a,b)=>(a+b)*.5;
function segment(c,a,b,w,color){
 const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*1.5));
 c.fillStyle=color;for(let i=0;i<=steps;i++)c.fillRect(Math.round(a.x+(b.x-a.x)*i/steps-w/2),Math.round(a.y+(b.y-a.y)*i/steps-w/2),w,w);
}
export function enqueueBicycleRig(c,g,project,d,p,queue,add){
 const to=v=>project([v[0]*g.width,v[1],v[2]],d);
 const line=(a,b,w,col)=>segment(c,a,b,w,col),tube=(a,b,width,color=g.color)=>{line(a,b,width+2,ink);line(a,b,width,color);};
 const mark=(a,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(a.x-w/2),Math.round(a.y-h/2),w,h);};
 const enqueue=(id,a,b,paint,max=Infinity)=>{const u=to(a),v=to(b),depth=Math.min(avg(u.depth,v.depth),max);add(depth,()=>paint(u,v),id);};
 const r=g.radius,ax=g.axle,rear=[0,-ax,r],front=[0,ax,r],seat=g.saddle,crank=g.crank,fork=g.headset;
 // Each wheel's center is a real projected physical depth. Ring and
 // spoke angles come from the same signed distance across every facing.
 for(const [label,y] of [['rear',-ax],['front',ax]]){
  const center=to([0,y,r]),rim=[];
  for(let k=0;k<16;k++){const t=k*Math.PI/8;rim.push(to([0,y+Math.cos(t)*r,r+Math.sin(t)*r]));}
  add(center.depth-.01,()=>{
   for(let k=0;k<rim.length;k++)line(rim[k],rim[(k+1)%rim.length],3,ink);
   for(let k=0;k<rim.length;k++)line(rim[k],rim[(k+1)%rim.length],1,steel);
   for(let k=0;k<3;k++){const t=g.wheelAngle+k*Math.PI*2/3;line(center,to([0,y+Math.cos(t)*(r*.82),r+Math.sin(t)*(r*.82)]),1,silver);}
   mark(center,3,3,ink);mark(center,1,1,silver);
   // One distinct valve/highlight means the wheel's rotation is legible
   // even at a fixed-angle camera or near-front wheel edge.
   mark(to([0,y+Math.cos(g.wheelAngle)*r*.72,r+Math.sin(g.wheelAngle)*r*.72]),2,2,light);
  },'Bicycle '+label+' wheel');
 }
 for(const [i,[a,b]] of [[rear,seat],[rear,crank],[seat,crank],[seat,fork],[crank,fork],[front,fork]].entries()){
  enqueue('Bicycle frame '+i,a,b,(u,v)=>tube(u,v,2));
 }
 enqueue('Bicycle stem',fork,[0,g.barY,g.barZ],(u,v)=>tube(u,v,2,steel));
 const body=queue.find(q=>q.id==='Body and pelvis');
 enqueue('Bicycle saddle',[0,seat[1]-g.leg*.20,seat[2]],[0,seat[1]+g.leg*.13,seat[2]],(u,v)=>{line(u,v,3,ink);line(u,v,1,wood);},(body?.depth??Infinity)-.08);
 const pedals=bicyclePedalTargets(g);
 for(const side of ['L','R']){
  const foot=p['foot'+side],lower=queue.find(q=>q.id==='Leg '+side);
  const physical=pedals[side].pedal,crankSide=[physical[0],crank[1],crank[2]];
  const pedalPoint=to(physical),anchor=Math.min(pedalPoint.depth,lower?.depth??foot.depth)-.06;
  add(anchor,()=>{tube(to(crankSide),pedalPoint,1,silver);mark(pedalPoint,3,2,wood);},'Bicycle pedal '+side);
  const grip=p['hand'+side],arm=queue.find(q=>q.id==='Forearm '+side||q.id==='Arm '+side);
  const center=to([0,g.barY,g.barZ]);const depth=Math.min(avg(center.depth,grip.depth),(arm?.depth??grip.depth)-.075);
  add(depth,()=>{tube(center,grip,2,steel);mark(grip,2,2,ink);},'Bicycle grip '+side);
 }
 add(to([0,ax,r*1.4]).depth,()=>mark(to([0,ax,r*1.4]),2,2,'#ffe3a4'),'Bicycle front light');
 add(to([0,-ax,r*1.4]).depth,()=>mark(to([0,-ax,r*1.4]),2,2,'#df604e'),'Bicycle rear light');
}
