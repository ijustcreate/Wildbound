// Optional native-pixel attachments. Default humanoids gain no extra bones.
import {projectPoint} from './actor-projection.mjs';
import {humanoidPolygon,pixelLine} from './pixel-shapes.mjs';
export const SUCCUBUS_JOINTS=Object.freeze({
 wingRootL:{parent:'chest',position:[-4,-3,24]},wingMidL:{parent:'wingRootL',position:[-12,-6,31]},wingTipL:{parent:'wingMidL',position:[-23,-8,24]},
 wingRootR:{parent:'chest',position:[4,-3,24]},wingMidR:{parent:'wingRootR',position:[12,-6,31]},wingTipR:{parent:'wingMidR',position:[23,-8,24]},
 tailBase:{parent:'pelvis',position:[0,-4,15]},tailMid:{parent:'tailBase',position:[6,-9,8]},tailTip:{parent:'tailMid',position:[12,-5,5]},
});
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function line(c,a,b,color,width=1){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let i=0;i<=n;i++)rect(c,a.x+(b.x-a.x)*i/n-width/2,a.y+(b.y-a.y)*i/n-width/2,width,width,color);}
// Fill a small integer triangle, no antialiasing, texture atlas or particles.
function triangle(c,a,b,d,color){
 const cross=(p,q,x,y)=>(q.x-p.x)*(y-p.y)-(q.y-p.y)*(x-p.x),area=cross(a,b,d.x,d.y);if(Math.abs(area)<.01)return;
 const sign=Math.sign(area);c.fillStyle=color;
 for(let y=Math.floor(Math.min(a.y,b.y,d.y));y<=Math.ceil(Math.max(a.y,b.y,d.y));y++)for(let x=Math.floor(Math.min(a.x,b.x,d.x));x<=Math.ceil(Math.max(a.x,b.x,d.x));x++)
  if([cross(a,b,x+.5,y+.5),cross(b,d,x+.5,y+.5),cross(d,a,x+.5,y+.5)].every(v=>v*sign>=0))c.fillRect(x,y,1,1);
}
export function attachmentPose(positions,actor,time,model){
 const out={...positions},flying=actor.wingHover||actor.succubusFlightHeight>1||actor.animationAction==='fly',phase=(actor.attachmentTime??time)*(flying?9:2.5),flap=Math.sin(phase);
 for(const [name,j]of Object.entries(SUCCUBUS_JOINTS)){
  const parent=name.startsWith('wing')?'chest':'pelvis',anchor=positions[parent],rest=model?.joints[parent]?.position||(parent==='chest'?[0,0,23]:[0,0,15]);
  if(out[name]){out[name]=out[name].map((v,i)=>v+anchor[i]-rest[i]);continue;}
  out[name]=j.position.map((v,i)=>v+anchor[i]-rest[i]);
  // The shared defaults include the player's profile sweep. Authored wing
  // joints above retain their own geometry and animation keys.
  if(name.startsWith('wingMid'))out[name][2]+=flap*(flying?5:1);
  if(name.startsWith('wingTip')){out[name][0]*=flying?1:.66;out[name][2]+=flap*(flying?8:2)-4;}
  if(name.startsWith('tail'))out[name][0]+=Math.sin(phase*.6)*(name==='tailTip'?3:1);
 }
 if(actor.succubusHumanoidNative){
  for(const side of ['L','R']){
   const root=out['wingRoot'+side],mid=out['wingMid'+side],tip=out['wingTip'+side],width=flying?1.28:.95;
   for(const joint of [mid,tip]){joint[0]=root[0]+(joint[0]-root[0])*width;joint[1]=root[1]+(joint[1]-root[1])*(flying?1.04:1);joint[2]=root[2]+(joint[2]-root[2])*(flying?1.06:.94);}
  }
 }
 return out;
}
// Four narrow membranes turn with the same projected shoulder joints as bat wings.
// Shade the native pixel grid once per membrane to keep the background visible.
function dragonfly(c,root,mid,tip,time,tint){
 const violet=tint==='rose',pulse=(time*.8)%1;
 const sweep=tip.x-root.x,rise=mid.y-root.y,beat=tip.y-root.y;
 for(const upper of [true,false]){
  const dx=upper?sweep*1.72:sweep*1.64;
  const dy=upper?rise*1.9-5:beat*.52+6;
  const length=Math.hypot(dx,dy)||1;
  const radius=Math.max(.85,Math.min(4,Math.abs(dx)*.23))*(upper?1:.82);
  const pad=Math.ceil(radius+2);
  for(let y=Math.floor(Math.min(0,dy))-pad;y<=Math.ceil(Math.max(0,dy))+pad;y++){
   for(let x=Math.floor(Math.min(0,dx))-pad;x<=Math.ceil(Math.max(0,dx))+pad;x++){
    const t=(x*dx+y*dy)/(length*length);
    if(t<=0||t>1)continue;
    const cross=(y*dx-x*dy)/length*Math.sign(dx||1);
    const span=radius*Math.sqrt(4*t*(1-t))*(.42+.92*t);
    const edge=span-Math.abs(cross);
    if(edge < -1.6)continue;
    const sheen=Math.abs(t-pulse);
    const color=edge<-.7?'#85faff33':edge<.92?
      (sheen<.13?'#fffde9':violet?'#ffc7f4':'#acffdd'):
      Math.abs(cross)<.36||Math.abs(cross-(t-.52)*9)<.44?'#cbfff5d8':
      sheen<.13?'#eafcff9a':violet?'#b391ff58':'#60e4d75c';
    rect(c,root.x+x,root.y+y,1,1,color);
    if(sheen<.04&&t>.42&&t<.88&&Math.abs(cross)<.48){
     rect(c,root.x+x-1,root.y+y,3,1,'#fffee0');
     rect(c,root.x+x,root.y+y-1,1,3,'#fffee0');
    }
   }
  }
 }
}
export function drawHumanoidWing(c,p,side,palette={},shape='scalloped',time=0,tint){
 const root=p['wingRoot'+side],mid=p['wingMid'+side],tip=p['wingTip'+side],sign=side==='L'?-1:1;
 const ink=palette.ink||'#281e34',base=palette.base||'#564065',dark=palette.dark||'#35273f',light=palette.light||'#8e738e',bone=palette.bone||'#c3beb3';
 if(shape==='velvet')return drawVelvetWing(c,root,mid,tip,palette);
 if(shape==='dragonfly')return dragonfly(c,root,mid,tip,time,tint);
 if(shape==='upright'){
  // Keep the tall bat-wing shoulder and pale outer bones from the original.
  // The lower membrane returns to the root without the hanging waist lobes.
  // Every point stays in the existing joint plane for turns and wing flaps.
  const point=(m,t)=>({x:root.x+(mid.x-root.x)*m+(tip.x-root.x)*t,y:root.y+(mid.y-root.y)*m+(tip.y-root.y)*t});
  const peak=point(1.38,-.1),bend=point(.82,.12),elbow=point(.35,.85),outer=point(-.12,1.18);
  const lower=point(-.38,.27),inset=point(-.2,.72),upper=point(.62,-.02);
  const outline=[root,upper,peak,bend,elbow,outer,inset,lower];
  for(let i=1;i<outline.length-1;i++)triangle(c,root,outline[i],outline[i+1],i<4?base:dark);
  for(let i=0;i<outline.length;i++)line(c,outline[i],outline[(i+1)%outline.length],ink,2);
  for(const end of [bend,elbow,outer])line(c,root,end,ink);
  line(c,root,upper,light);line(c,upper,peak,light);
  line(c,peak,bend,bone,2);line(c,bend,elbow,bone);line(c,elbow,outer,bone);
  return;
 }
 const low={x:root.x+(tip.x-root.x)*.3+sign*2,y:root.y+12},notch={x:root.x+(tip.x-root.x)*.68,y:tip.y+7};
 triangle(c,root,mid,tip,ink);triangle(c,root,tip,low,ink);
 const inner={x:mid.x+(root.x-mid.x)*.18,y:mid.y+2};
 triangle(c,root,inner,tip,base);triangle(c,root,tip,notch,base);triangle(c,root,notch,low,dark);
 for(const end of [mid,tip,notch,low])line(c,root,end,ink,2);
 line(c,root,mid,light);line(c,mid,tip,bone);line(c,mid,{x:mid.x+sign*2,y:mid.y-3},bone,2);
 line(c,tip,{x:tip.x+sign*2,y:tip.y-2},bone);
}
export function drawHumanoidTail(c,p){
 const a=p.tailBase,b=p.tailMid,d=p.tailTip,points=[a];
 for(let n=1;n<=10;n++){const t=n/10,u=1-t;points.push({x:u*u*a.x+2*u*t*b.x+t*t*d.x,y:u*u*a.y+2*u*t*b.y+t*t*d.y});}
 for(let n=1;n<points.length;n++)line(c,points[n-1],points[n],'#291c2b',3);
 for(let n=1;n<points.length;n++)line(c,points[n-1],points[n],'#935365',1);
 triangle(c,{x:d.x-3,y:d.y-3},{x:d.x+3,y:d.y-3},{x:d.x,y:d.y+4},'#342135');
 triangle(c,{x:d.x-2,y:d.y-2},{x:d.x+1,y:d.y-2},{x:d.x,y:d.y+2},'#bd7787');
}
export function drawSuccubusHorns(c,h,d,palette={}){
 const ink=palette.ink||'#2d1e28',base=palette.base||'#7c3b50',light=palette.light||'#b55c6d';
 const profile=d===2||d===6,sign=d===2?-1:1;
 const horns=profile?[[sign*4,sign]]:[[-6,-1],[6,1]];
 for(const [x,s]of horns)for(let n=0;n<7;n++){const bend=n<4?n*.65:2-(n-4)*.6;rect(c,h.x+x+s*bend-1,h.y-5-n,3,2,ink);rect(c,h.x+x+s*bend,h.y-5-n,1,1,n<3?base:light);}
}
export function paintSuccubusItem(c,id){
 if(id==='succubus_horns'){drawSuccubusHorns(c,{x:12,y:15},0);return true;}
 if(id==='fairy_wings'){
  for(const sign of [-1,1])dragonfly(c,{x:12,y:13},{x:12+sign*4,y:11},{x:12+sign*6,y:14},.8);
  rect(c,11,11,3,5,'#a87b42');rect(c,12,12,1,3,'#fff3ab');return true;
 }
 if(id==='succubus_wings'){
  for(const [side,sign]of [['L',-1],['R',1]])drawHumanoidWing(c,{['wingRoot'+side]:{x:12,y:12},['wingMid'+side]:{x:12+sign*6,y:5},['wingTip'+side]:{x:12+sign*8,y:15}},side,{},'upright');
  rect(c,11,10,3,6,'#b29363');rect(c,12,11,1,3,'#eed9a2');return true;
 }
 if(id==='succubus_whip'){
  const points=[{x:6,y:21},{x:9,y:16},{x:9,y:7},{x:14,y:4},{x:20,y:7},{x:20,y:12},{x:15,y:14},{x:13,y:11}];
  for(let i=1;i<points.length;i++){line(c,points[i-1],points[i],'#302030',3);line(c,points[i-1],points[i],i===1?'#ba9760':'#974863');}rect(c,6,18,3,2,'#e1bb77');rect(c,18,7,1,4,'#da8ca6');return true;
 }return false;
}

// New human Velvet anatomy inspired by the original generated reference:
// genuinely tapered swept horns begin inside the temple and rise backwards,
// with near/far depth and a profile-safe far silhouette.
export function drawVelvetHorns(c,h,d){
 const draw=(sign,far)=>{
  const coords=[[sign*3.7,.5,3.7],[sign*5.5,-.25,5.0],[sign*6.5,-1.2,7.0],[sign*5.9,-2.2,9.3],[sign*4.7,-2.45,10.0]],pts=coords.map(v=>{const q=projectPoint(v,d);return{x:h.x+q.x,y:h.y+q.y-(far?.65:0)};});
  const widths=[far?1.9:2.8,far?1.5:2.4,1.6,1.0,.22],left=[],right=[];
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,w=widths[i]*.5;left.push({x:pts[i].x-dy/n*w,y:pts[i].y+dx/n*w});right.push({x:pts[i].x+dy/n*w,y:pts[i].y-dx/n*w});}
  humanoidPolygon(c,[...left,...right.slice().reverse()],'#34202d');
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],p=left[i],q=left[i+1];humanoidPolygon(c,[a,b,q,p],i===0?'#834052':i===1?'#b76375':'#ca8290');}
  pixelLine(c,pts[1],pts[2],'#6d344b',.5);
 };
 const sin=Math.sin(d*Math.PI/4),profile=Math.abs(sin)>.95,near=sin>0?1:-1;
 if(!profile)draw(-near,Math.abs(sin)>.2);draw(near,false);
}
function drawVelvetWing(c,r,m,t,palette){
 const point=(a,b)=>({x:r.x+(m.x-r.x)*a+(t.x-r.x)*b,y:r.y+(m.y-r.y)*a+(t.y-r.y)*b}),peak=point(1.25,-.08),wrist=point(.50,.55),wingtip=point(.03,1.13),finger2=point(-.38,.93),finger3=point(-.53,.56),rootEnd=point(-.34,.10),notch1=point(-.10,.83),notch2=point(-.16,.55),notch3=point(-.10,.22);
 const ink=palette.ink||'#312239',base='#75456e',shade='#49314f',light='#b57697',rib='#a26688';
 const contour=[r,peak,wrist,wingtip,notch1,finger2,notch2,finger3,notch3,rootEnd];
 humanoidPolygon(c,contour,ink);
 for(const [a,b,k]of [[peak,wrist,base],[wrist,wingtip,base],[wingtip,notch1,shade],[notch1,finger2,shade],[finger2,notch2,base],[notch2,finger3,shade],[finger3,notch3,base],[notch3,rootEnd,shade]])humanoidPolygon(c,[r,a,b],k);
 for(let i=0;i<contour.length;i++)pixelLine(c,contour[i],contour[(i+1)%contour.length],ink,.9);
 for(const end of [wrist,wingtip,finger2,finger3])pixelLine(c,r,end,rib,.65);
 pixelLine(c,r,peak,light,.9);pixelLine(c,peak,wrist,light,.75);pixelLine(c,wrist,wingtip,light,.6);
}
