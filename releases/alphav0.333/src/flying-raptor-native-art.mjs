import {projectPoint} from './player-motion.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const vadd=(a,b)=>a.map((v,i)=>v+b[i]),vsub=(a,b)=>a.map((v,i)=>v-b[i]),vmul=(a,s)=>a.map(v=>v*s),mix=(a,b,t)=>vadd(vmul(a,1-t),vmul(b,t));
const norm=a=>vmul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pal={ink:'#292b36',deep:'#38404a',dark:'#525962',body:'#737b83',light:'#a6aaac',pale:'#e1d9c4',cream:'#bfc0b2',gold:'#b18c52',tip:'#e2be7c',eye:'#e9be5b'};
export function raptorNativePose(source,a,action,time){
 const p=Object.fromEntries(Object.entries(source).map(([k,v])=>[k,v.slice()]));
 const flight=['fly','dive'].includes(action),progress=Number.isFinite(a.poseTime)?a.poseTime:.5,phase=time*9+(Number(a.id)||0)*.13;
 // Compact eagle anatomy: carry the original skull, beak and eye
 // channels as one block, shorten the exposed neck and join the breast
 // into the pelvic contour. Flying pose lies into the flight direction.
 if(action!=='death'){
  const bob=action==='stalk'?Math.sin(phase*2)*.7:flight&&action!=='dive'?Math.sin(phase)*.45:0;
  const drop=(flight?9:4)-bob,forward=flight?5:1;
  for(const name of ['head','beak','eyeL','eyeR']){p[name][1]+=forward;p[name][2]-=drop;}
  p.neck=mix(p.chest,p.head,.48);
  if(flight){p.pelvis[2]+=3;p.chest[2]-=1;}
 }
 for(const side of ['L','R']){
  const n=side==='L'?-1:1,root=p['wingRoot'+side];
  root[0]=n*5.8;root[1]=p.chest[1]-1;root[2]=p.chest[2]+1.0;
  const angle=flight?(action==='dive'?.38+.22*Math.sin(progress*Math.PI):Math.sin(phase)*.90):-.52;
  const length=flight?(action==='dive'?.86:1):.38;
  const twist=(flight?Math.cos(phase)*.11:0);
  for(const name of ['wingTip','wingFinger']){
   const old=p[name+side],x=Math.abs(old[0]-root[0]),y=old[1]-root[1],z=old[2]-root[2];
   p[name+side]=[root[0]+n*(x*length*Math.cos(angle)-z*Math.sin(angle)*.5),root[1]+y*(flight?1:.70)+(flight?0:-9),root[2]+x*length*Math.sin(angle)+z*Math.cos(angle)+twist*x];
  }
  const hip=p['hip'+side],k=p['knee'+side],foot=p['foot'+side];
  if(action!=='death'){
   const stridePhase=phase+(side==='L'?0:Math.PI),stride=action==='stalk'?Math.cos(stridePhase)*3:0,lift=action==='stalk'?Math.max(0,Math.sin(stridePhase))*2:0,dive=action==='dive'?Math.sin(progress*Math.PI):0;
   // The visible avian hock bends back, while talons point forward.
   k[1]=hip[1]-3.8+stride*.35-(flight?1.5:0); k[2]=hip[2]-5+(flight?3:0)+lift*.35;
   foot[1]=hip[1]+2.8+stride+(flight?-1.2+5*dive:0);foot[2]=Math.max(1,hip[2]-11+(flight?7+1.4*dive:0)+lift);
  }
 }
 if(flight){const dive=action==='dive'?Math.sin(progress*Math.PI):0;
  // Shoulder/cranial leads stay connected during banking and strike.
  p.head[1]+=3*dive;p.head[2]-=4*dive;p.beak[1]+=4*dive;p.beak[2]-=3*dive;p.tailTip[2]+=3*dive;
 }
 return p;
}
export function drawFlyingRaptorNative(c,model,p,d,action){
 const project=v=>projectPoint(v,d),poly=(pts,color)=>pixelPolygon(c,pts.map(project),color),line=(a,b,color,w=1)=>pixelLine(c,project(a),project(b),color,w),jobs=[];
 const queue=(v,fn,bias=0)=>jobs.push({depth:project(v).depth+bias,fn});
 const f=norm(vsub(p.head,p.neck)),s=norm(cross(f,[0,0,1])),u=norm(cross(s,f));
 const A=(v,x,y,z)=>vadd(v,vadd(vmul(s,x),vadd(vmul(f,y),vmul(u,z))));
 function hull(ps){const sorted=ps.slice().sort((a,b)=>a.x-b.x||a.y-b.y),turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];for(const v of sorted){while(lo.length>1&&turn(lo.at(-2),lo.at(-1),v)<=0)lo.pop();lo.push(v);}for(const v of sorted.slice().reverse()){while(hi.length>1&&turn(hi.at(-2),hi.at(-1),v)<=0)hi.pop();hi.push(v);}return lo.slice(0,-1).concat(hi.slice(0,-1));}
 function mass(stations,body,light,shade,side=[1,0,0],up=[0,0,1]){
  const rings=stations.map(([v,w,h])=>[[.68,1],[-.68,1],[-1,.46],[-1,-.45],[-.68,-1],[.68,-1],[1,-.45],[1,.46]].map(([x,z])=>vadd(v,vadd(vmul(side,x*w),vmul(up,z*h)))));
  const h=hull(rings.flat().map(project));if(h.length<3)return;
  const mid=h.reduce((a,b)=>({x:a.x+b.x/h.length,y:a.y+b.y/h.length}),{x:0,y:0});
  pixelPolygon(c,h.map(q=>{const l=Math.hypot(q.x-mid.x,q.y-mid.y)||1;return{x:q.x+(q.x-mid.x)/l*.8,y:q.y+(q.y-mid.y)/l*.8};}),pal.ink);
  pixelPolygon(c,h,body);
  const faces=[];for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++){const k=(i+1)%8,a=[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]];faces.push({a,i,z:a.reduce((s,v)=>s+project(v).depth/4,0)});}
  for(const face of faces.sort((a,b)=>a.z-b.z))poly(face.a,face.i===0?light:face.i>=3&&face.i<=5?shade:body);
 }
 function shell(v,w,h,l,body,light,shade){
  mass([[A(v,0,-l*.70,0),w*.5,h*.62],[v,w,h],[A(v,0,l*.70,-h*.13),w*.63,h*.63]],body,light,shade,s,u);
 }
 const flight=['fly','dive'].includes(action);
 queue(p.tailTip,()=>{
  const b=p.pelvis,tip=p.tailTip;
  for(let i=-2;i<=2;i++){const root=vadd(b,[i*.68,-3,-1]),end=vadd(tip,[i*2.0,-Math.abs(i)*.65,0]),mid=mix(root,end,.55);
   poly([vadd(root,[-1.4,0,0]),vadd(root,[1.4,0,0]),vadd(mid,[1.6,0,.3]),vadd(end,[.6,0,0]),vadd(end,[-.8,-1,0]),vadd(mid,[-1.6,0,.3])],pal.ink);
   poly([root,vadd(mid,[.7,0,.3]),end,vadd(mid,[-.8,0,.3])],i%2?pal.body:pal.dark);line(mid,end,pal.light);
  }
 },-1);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,root=p['wingRoot'+side],tip=p['wingTip'+side],finger=p['wingFinger'+side];
  queue(mix(root,tip,.50),()=>{
   const wrist=mix(root,tip,.62),lead=vadd(wrist,[0,4,1]),base=vadd(root,[0,-4,-1]);
   const back=vadd(root,[sign*(flight?7:3),flight?-14:-12,-2]);
   const sweep=vadd(wrist,[0,flight?-13:-7,-2]),point=vadd(tip,[sign*(flight?2:0),flight?-5:-4,0]);
   // Broad continuous feathered wing, articulated at shoulder and wrist.
   // Every primary feather overlaps the wing bed rather than floating as a
   // thin line at profile or frontal angles.
   poly([root,lead,vadd(tip,[0,3,0]),point,sweep,back,base],pal.ink);
   poly([root,lead,vadd(tip,[0,2,0]),mix(point,tip,.35),mix(sweep,wrist,.15),mix(back,root,.15),base],pal.dark);
   for(let i=0;i<7;i++){
    const t=i/6,q=mix(root,wrist,t),end=t<.5?mix(back,sweep,t*2):mix(sweep,point,(t-.5)*2);
    const a=vadd(q,[sign*-1.4,2,0]),b=vadd(q,[sign*2.4,-2,0]),left=vadd(end,[sign*-1.6,0,0]),right=vadd(end,[sign*1.1,1,0]);
    poly([a,b,right,end,left],pal.ink);
    poly([mix(a,b,.45),mix(b,right,.62),mix(end,q,.11),mix(a,left,.65)],i%2?pal.body:pal.dark);
    line(mix(q,end,.42),mix(q,end,.78),pal.light);
   }
   poly([root,lead,mix(lead,tip,.70),mix(wrist,sweep,.3),base],pal.body);
   line(root,lead,pal.light,1);line(lead,mix(lead,tip,.62),pal.light,1);
   for(let i=0;i<4;i++){const q=mix(root,wrist,(i+1)/5),to=mix(q,sweep,.42);line(q,to,pal.dark);}

  });
  const hip=p['hip'+side],k=p['knee'+side],foot=p['foot'+side];
  queue(mix(hip,foot,.5),()=>{
   line(hip,k,pal.ink,5);line(hip,k,pal.body,3);line(k,foot,pal.ink,3);line(k,foot,pal.gold,2);
   for(const n of [-1,0,1]){const q=vadd(foot,[n*1.9,3,0]),end=vadd(q,[n*.5,1.1,-1]);line(foot,q,pal.gold,1.5);line(q,end,pal.tip);line(end,vadd(end,[0,0,-.7]),pal.ink,1);}
  });
 }
 const chest=p.chest,body=mix(p.pelvis,chest,.59);
 queue(body,()=>{
  // A complete tapered hull forms a low raptor breast and broad shoulder.
  mass([[vadd(p.pelvis,[0,-5,1]),3.8,3.8],[p.pelvis,6.5,6.0],[body,8.0,8.3],[chest,8.5,7.8],[p.neck,5.2,5.5]],pal.dark,pal.light,pal.body);
  mass([[vadd(body,[0,2,-2]),5.0,4.2],[vadd(chest,[0,3,-1]),6.5,5.6],[vadd(p.neck,[0,2,-1]),4.6,4.4]],pal.cream,pal.pale,pal.dark);
  if(Math.cos(d*Math.PI/4)>-.3)for(let j=0;j<4;j++){const v=A(chest,(-1)**j*(1.8+j%2),3.6,-3+j*1.15),w=project(v);c.fillStyle=pal.dark;c.fillRect(Math.round(w.x),Math.round(w.y),1,2);}
 },.25);
 queue(p.neck,()=>mass([[vadd(chest,[0,1,0]),5.6,4.8],[p.neck,5.5,5.4],[p.head,4.8,4.4]],pal.cream,pal.pale,pal.dark),.2);
 queue(p.head,()=>{
  const h=p.head;
  shell(h,6.6,5.5,5.3,pal.dark,pal.light,pal.cream);
  // Strong brow and ivory hooked beak readable in front and side.
  const b=p.beak;
  poly([A(h,-2.4,2.4,0),A(h,2.4,2.4,0),A(b,1.5,.4,1),A(b,1.3,1,-1),A(b,0,.8,-3),A(b,-1.3,1,-1),A(b,-1.5,.4,1)],pal.ink);
  poly([A(h,-1.6,2.9,0),A(h,1.6,2.9,0),A(b,1,.3,.9),A(b,0,.8,-2),A(b,-1,.3,.9)],pal.gold);
  line(A(h,0,3.1,.2),A(b,0,.3,.9),pal.tip);
  for(const side of [-1,1]){
   if(side*Math.sin(d*Math.PI/4)<-.25||Math.cos(d*Math.PI/4)<-.75)continue;
   const e=A(h,side*4.0,2,1.4),brow=A(h,side*4.3,1.1,2.4),q=project(e);
   line(brow,A(h,side*3.6,3.2,2.1),pal.ink,1.5);c.fillStyle=pal.ink;c.fillRect(Math.round(q.x)-1,Math.round(q.y),3,2);c.fillStyle=pal.eye;c.fillRect(Math.round(q.x),Math.round(q.y),1,1);
  }
 },1);
 jobs.sort((a,b)=>a.depth-b.depth);for(const q of jobs)q.fn();
}
