// Original Wildbound artwork: monarch venation, four-legged faerie dragon,
// native existing joint motion. No external image, mesh, or animation asset.
import {projectPoint,poseAt} from './player-motion.mjs';
const C={ink:'#211e37',edge:'#403049',deep:'#285262',skin:'#408e86',light:'#74cbb1',glint:'#b5e3cb',belly:'#f0cc8d',horn:'#bb8aa0',amber:'#e79b3e',orange:'#d86a2d',gold:'#f8c361',vein:'#482c3e',cream:'#fff1cf'};
const add=(a,x=0,y=0,z=0)=>[a[0]+x,a[1]+y,a[2]+z],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), P=projectPoint;
function polygon(c,points,color){
 const lo=Math.floor(Math.min(...points.map(q=>q.y))),hi=Math.ceil(Math.max(...points.map(q=>q.y)));c.fillStyle=color;
 for(let y=lo;y<hi;y++){const xs=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a.y<=y+.5&&b.y>y+.5)||(b.y<=y+.5&&a.y>y+.5))xs.push(a.x+(b.x-a.x)*(y+.5-a.y)/(b.y-a.y));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const l=Math.ceil(xs[i]-.5),r=Math.ceil(xs[i+1]-.5);if(r>l)c.fillRect(l,y,r-l,1);}}
}
function disk(c,q,rx,ry,col){const pts=Array.from({length:12},(_,i)=>({x:q.x+rx*Math.cos(i*Math.PI/6),y:q.y+ry*Math.sin(i*Math.PI/6)}));polygon(c,pts,col);}
function stroke(c,a,b,w,color){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,s=dy/len*w/2,t=-dx/len*w/2;polygon(c,[{x:a.x+s,y:a.y+t},{x:b.x+s,y:b.y+t},{x:b.x-s,y:b.y-t},{x:a.x-s,y:a.y-t}],color);disk(c,b,w/2,w/2,color);}
function line(c,points,width,color){for(let i=1;i<points.length;i++)stroke(c,points[i-1],points[i],width,color);}
function pixel(c,q,color,n=1){c.fillStyle=color;c.fillRect(Math.round(q.x-n/2),Math.round(q.y-n/2),n,n);}
function taper(c,world,widths,d,color,edge=C.ink){
 const a=world.map(q=>P(q,d));
 // All outlines first, then the continuous inner volume. No black join is
 // painted across a neighboring neck, limb, or tail segment.
 for(const [extra,col]of [[2,edge],[0,color]])for(let i=1;i<a.length;i++){
  const p=a[i-1],q=a[i],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1,u=dy/l,v=-dx/l,w=(widths[i-1]+extra)/2,z=(widths[i]+extra)/2;
  polygon(c,[{x:p.x+u*w,y:p.y+v*w},{x:q.x+u*z,y:q.y+v*z},{x:q.x-u*z,y:q.y-v*z},{x:p.x-u*w,y:p.y-v*w}],col);disk(c,p,w,w,col);disk(c,q,z,z,col);
 }}
function mass(c,a,d,rx,ry,col,highlight=C.light,outline=true){const q=P(a,d);if(outline)disk(c,q,rx+1,ry+1,C.ink);disk(c,q,rx,ry,col);disk(c,{x:q.x-rx*.23,y:q.y-ry*.30},rx*.66,ry*.48,highlight);}
function wing(c,p,s,d){
 const r=p['wingRoot'+s],t=p['wingTip'+s],f=p['wingFinger'+s],n=s==='L'?-1:1;
 // Plane follows the existing real animated tip and finger joints. Distinct
 // hindwing/forewing lobes, scalloped margins; veins remain attached on flap.
 const span=t.map((v,i)=>v-r[i]),fore=f.map((v,i)=>v-r[i]);
 const root=P(r,d),tip=P(add(t,0,0,10),d),finger=P(add(f,0,0,-9),d);
 const side=Math.sin(d*Math.PI/4),edge=Math.pow(Math.abs(side),8);
 // The sail is a flexible wing with a slight rearward cuff. At profile
 // change the fold/pitch enough to retain readably visible orange area;
 // actual donor tip height still controls the flap and the root stays fixed.
 const near=n*side>0,flap=Math.max(-7,Math.min(7,(t[2]-r[2])*.48));
 const arm={x:(tip.x-root.x)*(1-edge)+side*edge*(near?17:13),y:(tip.y-root.y)*(1-edge)+edge*(-15-flap)};
 const vane={x:(finger.x-root.x)*(1-edge)+side*edge*(near?5:7),y:(finger.y-root.y)*(1-edge)+edge*(11+Math.max(-3,Math.min(3,(f[2]-r[2])*.22)))};
 const determinant=arm.x*vane.y-arm.y*vane.x,minimum=75;
 if(Math.abs(determinant)<minimum){
  const l=Math.max(1,Math.hypot(arm.x,arm.y)),sign=determinant<0?-1:determinant>0?1:n;
  const widen=(minimum-Math.abs(determinant))/l;vane.x-=sign*arm.y/l*widen;vane.y+=sign*arm.x/l*widen;
 }
 const q=(u,v,z=0)=>({x:root.x+arm.x*u+vane.x*v,y:root.y+arm.y*u+vane.y*v-z});
 const point=(a)=>q(...a),shape=(arr,col)=>polygon(c,arr.map(point),col);
 const outer=[[0,0],[.32,-.22],[.82,-.42],[1.14,-.26],[1.25,-.04],[1.18,.22],[.97,.42],[.78,.46],[.91,.69],[.86,.96],[.65,1.11],[.36,1.13],[.10,.88],[-.10,.43]];
 shape(outer,C.ink);
 const inset=outer.map(([u,v])=>[.10+(u-.10)*.82,.23+(v-.23)*.78]);
 shape(inset,n===1?C.orange:C.amber);
 shape([[.07,.08],[.33,-.12],[.80,-.24],[1.02,-.10],[.90,.20],[.59,.30],[.32,.28]],C.gold);
 shape([[.16,.35],[.54,.36],[.74,.53],[.73,.80],[.55,.92],[.35,.91],[.17,.71]],C.amber);
 for(const vein of [[[.03,.12],[.45,.11],[1.15,.04]],[[.03,.12],[.45,.11],[.85,-.33]],[[.08,.34],[.46,.37],[.96,.40]],[[.08,.34],[.42,.64],[.85,.90]],[[.08,.34],[.35,.78],[.38,1.06]],[[.45,.11],[.76,.13],[1.04,.25]]])line(c,vein.map(point),1.2,C.vein);
 for(const uv of [[.86,-.30],[1.10,-.15],[1.15,.13],[1.02,.31],[.80,.90],[.65,1.01],[.48,1.03],[.25,.89]])pixel(c,point(uv),C.cream,1);
}
export function blinkyTail(p,model,action,frame){
 // Analytic lagged joint response: sample the original tail tip at successive
 // delays, integrate fixed-length serial segments in facing-local space.
 // Deterministic across split views, no mutable render state or frame-rate dependence.
 const base=p.tailBase,tip=p.tailTip,rest=tip.map((v,i)=>v-base[i]),r=Math.max(1,Math.hypot(rest[0],rest[1]));
 let angle=Math.atan2(rest[0],-rest[1]),v=0;const pts=[base];
 const clip=model.clips[action]||model.clips.idle,rate=clip.fps||10;
 for(let i=0;i<10;i++){const delay=(i+1)*rate*.025,old=poseAt(model,action,frame-delay),oldTip=old.tailTip,oldBase=old.tailBase;
  const lag=(oldTip[0]-oldBase[0]-rest[0])*.048, target=(.075+i*.026)+lag, acceleration=(target-v)*.55;v+=acceleration;angle+=v;
  const a=pts.at(-1),length=i<2?3.1:3.35;pts.push(add(a,Math.sin(angle)*length,-Math.cos(angle)*length,(oldTip[2]-tip[2])*.038+(i<5?-.2:.6)));
 }
 return pts;
}
export function drawBlinkyMonarch(c,p,d,actor,model,action,frame){
 // A compact forward head over the shoulder, moved as a complete skull
 // assembly so muzzle, eyes and jaw remain attached throughout donor poses.
 const chest=p.chest,head=p.head,neck=p.neck,lean=action==='breath'?.86:.72;
 const corrected=[...head];corrected[1]=chest[1]+(head[1]-chest[1])*lean;corrected[2]=chest[2]+(head[2]-chest[2])*.74;
 const shift=corrected.map((v,i)=>v-head[i]);p={...p,head:corrected,neck:mix(chest,corrected,.63)};
 for(const k of ['eyeL','eyeR','snout','jaw'])p[k]=p[k].map((v,i)=>v+shift[i]);
 p.snout=mix(p.head,p.snout,.74);p.jaw=mix(p.head,p.jaw,.76);
 const pp=k=>P(p[k],d),orders=['L','R'].sort((a,b)=>pp('wingRoot'+a).depth-pp('wingRoot'+b).depth),tail=blinkyTail(p,model,action,frame);
 const leg=s=>{for(const [a,b,k]of [['shoulder','elbow','frontPaw'],['hip','knee','rearPaw']]){const j=p[a+s],m=p[b+s],paw=p[k+s];taper(c,[j,m,paw],[5,3.5,2.5],d,C.skin);const q=P(paw,d);disk(c,q,2.8,1.6,C.deep);for(let i=-1;i<=1;i++)pixel(c,P(add(paw,i*1.4,1.6,-.1),d),C.belly);}};
 const drawTail=()=>{taper(c,tail,[7,6.7,6.2,5.7,5.2,4.5,3.8,3.2,2.7,2,1],d,C.skin);for(let i=1;i<tail.length;i++){const q=P(tail[i],d);pixel(c,{x:q.x-1,y:q.y-1},i%3===0?C.belly:C.light,i%3===0?2:1);}};
 const rear=P(p.tailBase,d).depth>pp('chest').depth;
 if(!rear)drawTail();wing(c,p,orders[0],d);leg(orders[0]);
 taper(c,[p.pelvis,mix(p.pelvis,p.chest,.46),p.chest,p.neck,p.head],[13,15,13,8,8],d,C.skin);
 mass(c,p.pelvis,d,7.2,5.3,C.skin,C.light,false);mass(c,p.chest,d,6.7,4.8,C.skin,C.light,false);
 const shoulder=pp('chest');pixel(c,{x:shoulder.x-2,y:shoulder.y+2},C.belly,3);
 for(let i=1;i<=3;i++){const q=P(add(mix(p.pelvis,p.chest,i/4),0,0,6),d);pixel(c,q,C.glint,2);}
 wing(c,p,orders[1],d);leg(orders[1]);if(rear)drawTail();
 // Head last keeps expressive face visible through wing overlap, actual
 // eyes/horns are projected around the local skull in all eight views.
 mass(c,p.head,d,6.7,6.1,C.skin,C.light,false);const face=Math.cos(d*Math.PI/4);
 if(face>-.60){
  taper(c,[mix(p.head,p.snout,.38),p.snout],[6.5,4.8],d,C.belly,C.deep);
  const q=pp('snout'),h=pp('head'),dx=q.x-h.x,dy=q.y-h.y,l=Math.hypot(dx,dy)||1;
  pixel(c,{x:q.x,y:q.y-1},C.deep);stroke(c,{x:q.x-dx/l*3,y:q.y+1.8},{x:q.x,y:q.y+1.6},1,C.deep);
  if(action==='breath'){const jaw=pp('jaw');stroke(c,q,jaw,2,C.deep);pixel(c,jaw,C.gold,2);}
 }
 for(const [s,n]of [['L',-1],['R',1]]){const start=add(p.head,n*4,-1,3),mid=add(p.head,n*7,-4,7),end=add(p.head,n*9,-6,8);taper(c,[start,mid,end],[3,2,1],d,C.horn);pixel(c,P(end,d),C.belly);if(face>=-.25&&model.visibility['eye'+s]?.[d]!==false){const q=pp('eye'+s);disk(c,q,2.8,3,C.deep);disk(c,q,2.1,2.2,C.ink);pixel(c,{x:q.x-.6,y:q.y-.8},C.cream,2);}}
}
