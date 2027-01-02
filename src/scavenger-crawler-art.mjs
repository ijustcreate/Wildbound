import {projectPoint} from './player-motion.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
function hull(p){const s=[...p].sort((a,b)=>a.x-b.x||a.y-b.y),turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];for(const q of s){while(lo.length>1&&turn(lo.at(-2),lo.at(-1),q)<=0)lo.pop();lo.push(q);}for(const q of s.reverse()){while(hi.length>1&&turn(hi.at(-2),hi.at(-1),q)<=0)hi.pop();hi.push(q);}return lo.slice(0,-1).concat(hi.slice(0,-1));}
function renderer(c,d,pal){
 const jobs=[],P=v=>projectPoint(v,d),p=(pts,ink)=>{if(pts.length>=3)pixelPolygon(c,pts.map(P),ink);},line=(a,b,ink,w=1)=>pixelLine(c,P(a),P(b),ink,w);
 function job(center,fn,bias=0){jobs.push({z:P(center).depth+bias,fn});}
 // Connected octagonal stations in real projected joint space, with palette-
 // mapped dorsal and flank faces. One silhouette per part, no ball joints.
 const angles=[[.7,1],[-.7,1],[-1,.5],[-1,-.5],[-.65,-1],[.65,-1],[1,-.5],[1,.5]];
 function loft(stations,axisX=[1,0,0],axisZ=[0,0,1],colors=pal,bias=0,detail=null){
  const rs=stations.map(([v,w,h])=>angles.map(([x,z])=>add(v,add(mul(axisX,x*w),mul(axisZ,z*h)))));
  const center=stations[Math.floor(stations.length/2)][0];
  job(center,()=>{
   const poly=hull(rs.flat().map(P));if(poly.length<3)return;
   // Expand outline about the centroid at native pixel scale.
   const m=poly.reduce((a,b)=>({x:a.x+b.x/poly.length,y:a.y+b.y/poly.length}),{x:0,y:0});
   pixelPolygon(c,poly.map(v=>{const n=Math.hypot(v.x-m.x,v.y-m.y)||1;return {x:v.x+(v.x-m.x)/n*.7,y:v.y+(v.y-m.y)/n*.7};}),colors.outline);
   pixelPolygon(c,poly,colors.body);
   const faces=[];
   for(let k=0;k<rs.length-1;k++)for(let i=0;i<8;i++){
    const j=(i+1)%8,pts=[rs[k][i],rs[k][j],rs[k+1][j],rs[k+1][i]];
    const projected=pts.map(P),area=projected.reduce((a,q,j)=>{const v=projected[(j+1)%4];return a+q.x*v.y-q.y*v.x;},0);
    // View-facing surfaces only: use screen winding; choose front via depth.
    faces.push({pts,z:projected.reduce((s,q)=>s+q.depth/4,0),i,area});
   }
   for(const f of faces.sort((a,b)=>a.z-b.z)){
    const ink=f.i===0?colors.light:(f.i===1||f.i===7)?colors.high||colors.body:(f.i>=3&&f.i<=5)?colors.shade:colors.body;
    p(f.pts,ink);
   }
   if(detail)detail(rs);
  },bias);
 }
 function segment(a,b,widthA,widthB,colors=pal,bias=0){
  if(!a||!b)return;
  const forward=norm(sub(b,a)),side=norm(cross(forward,Math.abs(forward[2])>.9?[0,1,0]:[0,0,1])),up=norm(cross(side,forward));
  loft([[a,widthA,widthA*.75],[b,widthB,widthB*.75]],side,up,colors,bias);
 }
 function finish(){jobs.sort((a,b)=>a.z-b.z);for(const j of jobs)j.fn();}
 return {P,p,line,job,loft,segment,finish};
}
const hide={outline:'#322725',body:'#987450',high:'#ac875e',light:'#d4b17b',shade:'#5a4232'};
const dark={outline:'#322725',body:'#695142',high:'#8a6b4d',light:'#a88358',shade:'#453631'};
const shell={outline:'#28272c',body:'#80654d',high:'#a18661',light:'#c2a477',shade:'#4c4140'};
const leg={outline:'#28272c',body:'#75563f',high:'#91734f',light:'#b28a5c',shade:'#493a36'};
const muzzle={outline:'#322725',body:'#655042',high:'#826b50',light:'#ab9572',shade:'#453732'};
function axes(p){const f=norm(sub(p.head,p.neck||p.chest)),s=norm(cross(f,[0,0,1]));return {f,s,u:norm(cross(s,f))};}
export function drawCarrionPackNative(c,model,p,d){
 const r=renderer(c,d,hide),{job,p:poly,line,segment,loft,finish,P}=r;
 for(const side of ['L','R']){
  for(const [upper,knee,foot,thick] of [['shoulder','elbow','frontPaw',3.6],['hip','knee','rearPaw',2.9]]){
   const a=p[upper+side],b=p[knee+side],f=p[foot+side];
   segment(a,b,thick,1.8,hide);segment(b,f,1.9,1.15,dark);
   loft([[add(f,[0,-1,0]),1.7,1.3],[add(f,[0,3,0]),2.1,.85]],[1,0,0],[0,0,1],dark,.2,(rings)=>{line(add(f,[-.6,3,.4]),add(f,[-.6,1,.4]),'#d4bf98');});
  }
 }
 // Scruffy tapered tail, never a disconnected ornament.
 segment(p.pelvis,p.tailBase,2.8,2.2,dark);segment(p.tailBase,p.tailMid,2.2,1.6,dark);segment(p.tailMid,p.tailTip,1.6,.4,dark);
 const rear=add(p.pelvis,[0,-4,0]),front=p.chest,mid=mix(p.pelvis,front,.45);
 loft([[rear,4.8,3.8],[p.pelvis,6,5.3],[mid,6.8,6.5],[front,7.8,8],[add(front,[0,5,0]),5.1,6]],undefined,undefined,hide,0,()=>{
  // Distinct coarse coat spots on the visible flank instead of arbitrary circles.
  for(const side of [-1,1])if(Math.abs(Math.sin(d*Math.PI/4))>.26 && side*Math.sin(d*Math.PI/4)>0){
   for(const [t,z] of [[.16,1],[.36,3],[.48,-1],[.66,2],[.81,-2]]){
    const v=add(mix(p.pelvis,front,t),[side*(6.2+t),0,z]);const q=P(v);c.fillStyle=dark.body;c.fillRect(Math.round(q.x),Math.round(q.y),2,2);
   }
  }
 });
 // Sloping coarse mane, angular layered hair tufts follow shoulders/neck.
 const mane=[p.chest,p.neck,p.head];
 job(mix(p.chest,p.neck,.4),()=>{
  for(let i=0;i<6;i++){const t=i/6,v= i<4?mix(p.chest,p.neck,t*1.4):mix(p.neck,p.head,(t-.6)*2);
   const z=6.3-i*.48;poly([add(v,[-1,-2,z]),add(v,[0,-4,z+3]),add(v,[2,2,z-1]),add(v,[0,3,z-3])],dark.outline);
   poly([add(v,[-.4,-2,z]),add(v,[0,-3,z+2]),add(v,[1.3,1,z-.4])],dark.body);
  }
 },.35);
 const {f,s,u}=axes(p),head=p.head,A=(x,y,z)=>add(head,add(mul(s,x),add(mul(f,y),mul(u,z))));
 loft([[p.chest,4.7,5],[p.neck,5.1,4.9],[A(0,-2,0),4.3,4]],s,u,hide,.1);
 loft([[A(0,-4,0),3.9,4.4],[A(0,-.2,0),5.3,4.5],[A(0,3,-.5),3.6,3.3],[A(0,6,-1.8),2.8,2]],s,u,hide,.5);
 // Long dark muzzle and lower jaw articulate directly with the bite clip.
 const j=p.jaw;loft([[A(0,2,-2),3.4,1.9],[A(0,7,-2.1),2.5,1.9]],s,u,muzzle,.9);
 segment(A(0,2,-3),j,2.4,1.8,muzzle,.8);
 for(const side of [-1,1]){
  const ear=side<0?p.earL:p.earR,root=A(side*3,-2,2);
  job(ear,()=>{poly([root,add(ear,mul(s,side*2)),add(ear,mul(u,3)),add(ear,mul(s,-side*1.5)),A(side*1.8,-3,2)],dark.outline);poly([root,add(ear,mul(s,side*1.3)),add(ear,mul(u,1.8)),A(side*2.3,-2,2)],hide.high);},.9);
  const e=A(side*3.9,2,1.25);
  if(side*Math.sin(d*Math.PI/4)>-.12&&Math.cos(d*Math.PI/4)>-.78)job(e,()=>{const q=P(e);c.fillStyle=dark.outline;c.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,3,2);c.fillStyle='#f3d39a';c.fillRect(Math.round(q.x),Math.round(q.y)-1,1,1);},3);
 }
 if(Math.cos(d*Math.PI/4)>-.65)job(A(0,7,-1),()=>{const q=P(A(0,7,-1));c.fillStyle=dark.outline;c.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,3,2);},3);
 finish();
}
export function drawCaveCrawlerNative(c,model,p,d){
 const r=renderer(c,d,shell),{job,p:poly,line,segment,loft,finish,P}=r;
 // Three distinct claw-bearing articulated pairs, each rooted in the shell.
 for(let i=0;i<3;i++)for(const side of ['L','R']){
  const sign=side==='L'?-1:1,n='leg'+i+side,k=p[n],tip=p[n+'Tip'];
  const root=add(i===0?p.pelvis:p.chest,[sign*(i===0?5:5.6),(i-1)*3.3,-2]);
  segment(root,k,i===2?4.3:3.7,2.5,leg);
  segment(k,tip,2.6,1.5,leg);
  const claw=add(tip,[sign*(i===2?2.3:1.4),i===2?3.7:1.7,-.5]);
  segment(tip,claw,1.55,.25,{...leg,body:'#c9b38d',high:'#d1bc96',light:'#ead8ad'},.2);
 }
 // Overall shell is a single connected rocky chitin silhouette with dorsal
 // ridges separated by transverse overlapping carapace plates.
 const tail=p.tailTip,rear=p.pelvis,chest=p.chest,joint=mix(rear,chest,.50);
 loft([[tail,1.8,1.6],[mix(tail,rear,.6),5.8,4.1],[rear,8,6.2],[joint,8.8,7.1],[chest,9.2,7],[add(chest,[0,4,0]),7,6]],undefined,undefined,shell,0,()=>{
  for(const t of [.08,.30,.53,.75]){const q=mix(rear,chest,t),w=7.2+t;const a=add(q,[-w*.78,0,3.7]),b=add(q,[0,-1,7.1]),u=add(q,[w*.78,0,3.7]);line(a,b,shell.shade,1);line(b,u,shell.shade,1);line(add(a,[0,1,.7]),add(b,[0,1,.4]),shell.light,1);}
  for(const s of [-1,1])for(const [t,z] of [[.26,4.5],[.70,5.1]]){const q=add(mix(rear,chest,t),[s*5,0,z]);const v=P(q);c.fillStyle=shell.light;c.fillRect(Math.round(v.x),Math.round(v.y),2,1);}
 });
 const {f,s,u}=axes({...p,neck:p.chest}),head=p.head,A=(x,y,z)=>add(head,add(mul(s,x),add(mul(f,y),mul(u,z))));
 // Broad armored face with wedge cheek plates and a real articulated jaw.
 loft([[p.chest,5.5,4.9],[A(0,-2,0),6.8,5.4],[A(0,3,-.75),5.8,4.3]],s,u,shell,.6);
 for(const side of [-1,1]){
  const b=A(side*4.5,1,1);
  job(b,()=>{poly([A(side*6.4,-3,2),A(side*6.4,3,1),A(side*3.3,5,-2),A(side*2,1,4)],shell.outline);poly([A(side*5.6,-2,2),A(side*5.6,2.4,1),A(side*3.6,4,-1),A(side*2.8,1,3.4)],shell.high);},1);
  const q=A(side*3.9,3,1.4);if(side*Math.sin(d*Math.PI/4)>-.35&&Math.cos(d*Math.PI/4)>-.77)job(q,()=>{const e=P(q);c.fillStyle=shell.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,3);c.fillStyle='#f5cf71';c.fillRect(Math.round(e.x),Math.round(e.y)-1,2,1);},3);
  // Cheek tusk and articulated mandible, not floating white dots.
  segment(A(side*4.1,2,-2),add(p.jaw,add(mul(s,side*5.3),mul(f,4))),2.2,.27,{...leg,body:'#d3c39a',light:'#f1dfb4'},1.5);
 }
 loft([[A(0,0,-3),4.4,1.8],[p.jaw,4.7,1.5],[add(p.jaw,mul(f,3)),3.2,.9]],s,u,{...shell,body:'#4b3934',high:'#755845',light:'#9e7757'},1.1);
 finish();
}

// Tripod gait: alternate two sets of planted feet, drive normalized phase from native step.
export function caveCrawlerPose(source,action,actor,time){
 const p=Object.fromEntries(Object.entries(source).map(([k,v])=>[k,v.slice()]));
 if(action==='crawl'||action==='move'){
  const phase=Number.isFinite(actor.step)?actor.step*.65:time*9;
  for(let i=0;i<3;i++)for(const side of ['L','R']){const phase2=phase+((i+(side==='R'?1:0))%2)*Math.PI,n='leg'+i+side,k=p[n],foot=p[n+'Tip'],lift=Math.max(0,Math.sin(phase2));k[1]+=Math.cos(phase2)*1.35;k[2]+=lift*1.25;foot[1]+=Math.cos(phase2)*3.4;foot[2]=Math.max(0,foot[2]+lift*3.4);}
 }else if(['windup','pounce','recover'].includes(action)){
  const t=Number.isFinite(actor.poseTime)?Math.max(0,Math.min(1,actor.poseTime)):.45,weight=action==='windup'?t:action==='recover'?1-t:Math.sin(Math.PI*t);
  for(let i=0;i<3;i++)for(const side of ['L','R']){const n='leg'+i+side,k=p[n],tip=p[n+'Tip'];k[1]+=(i-1)*weight*2;k[2]-=action==='windup'?weight:0;tip[1]+=(i-1)*weight*5;tip[2]+=action==='pounce'?weight*3*(i===2?1:.35):0;}
 }
 return p;
}
