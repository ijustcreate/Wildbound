import {addAdultDragonDetails} from './dragon-adult-details.mjs';
import {isAdultDragon} from './dragon-adult-variants.mjs';
// Native pixel-depth renderer for the fleshed ordinary dragons. All articulated
// surfaces share a depth buffer; no independently outlined body blocks, no
// painter-sort guesses at wing/body intersections. One native opaque bitmap
// output with a single-pixel external rim, no canvas readback.
import {projectPoint} from './actor-projection.mjs';
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mix=(a,b,t)=>add(a,mul(sub(b,a),t)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rings=new Map([4,6,8].map(n=>[n,Array.from({length:n},(_,i)=>[Math.cos(i*Math.PI*2/n),Math.sin(i*Math.PI*2/n)])])),light=unit([-.42,-.33,.85]);
const palettes=new Map();const rgb=v=>[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)];const hex=v=>'#'+v.map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join('');const blend=(a,b,t)=>hex(mix(rgb(a),rgb(b),t));
function colors(p){const key=[p.body,p.shade,p.light,p.detail,p.eye,p.outline].join(':');let c=palettes.get(key);if(c)return c;c=[null];const groups=[
 [blend(p.shade,p.body,.25),p.body,p.light], // skin
 [blend(p.shade,p.body,.12),blend(p.shade,p.body,.64),blend(p.body,p.light,.6)], // membrane
 [blend(p.shade,p.body,.12),blend(p.shade,p.body,.82),p.light], // wing cartilage/ribs
 [blend(p.shade,p.detail,.2),p.detail,blend(p.detail,'#ffffff',.36)], // horns / claws
 [blend(p.outline,p.eye,.35),p.eye,blend(p.eye,'#ffffff',.45)], // eyes
 [p.outline,p.shade,blend(p.shade,p.body,.45)], // maw
 [blend(p.shade,p.body,.40),blend(p.body,p.light,.45),p.light] // dorsal/fin
 ];for(const [lo,mid,hi] of groups)for(let i=0;i<7;i++)c.push(i<=3?blend(lo,mid,i/3):blend(mid,hi,(i-3)/3));c.push(p.outline);if(palettes.size>8)palettes.clear();palettes.set(key,c);return c;}
const cat=(a,b,c,d,t)=>[0,1,2].map(i=>.5*((2*b[i])+(-a[i]+c[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(-a[i]+3*b[i]-3*c[i]+d[i])*t*t*t));
const quad=(a,b,c,t)=>mix(mix(a,b,t),mix(b,c,t),t);
// Earlier anatomical wrist, not the old outermost wing-tip. Every ray
// originates at the wrist; separate radiating metacarpals taper to tips.
export function dragonWingAnatomy(p,side){
 const root=p['wingRoot'+side],tip=p['wingTip'+side],finger=p['wingFinger'+side],hip=p.pelvis,sign=side==='L'?-1:1;
 const elbow=mix(root,tip,.37);elbow[1]+=4.3;elbow[2]+=1.8;
 const wrist=mix(root,tip,.66);wrist[1]+=2.2;wrist[2]+=1.3;
 const f1=mix(tip,finger,.48);f1[0]+=sign*1.7;
 const f3=mix(finger,hip,.38);f3[0]+=sign*2.5;f3[1]-=3;
 const f4=mix(finger,hip,.72);f4[1]-=2;
 return {root,elbow,wrist,hip,fingers:[tip,f1,finger,f3,f4,hip]};
}
function tailFin(p,actor,time){const tip=p.tailEnd||p.tailTip,mid=p.tailTip,root=p.tailFinRoot||mix(mid,tip,.18),joint=p.tailFinJoint||add(mix(root,tip,.6),[0,0,4.5]),end=p.tailFinTip||add(joint,[0,-2,2]);return {root,joint,end,tip};}
function makeMesh(p,actor,time){
 const bone=actor.dragonVariant==='bone',tri=[];const vert=(p,n)=>({p,n});const face=(a,b,c,mat=0)=>tri.push({a,b,c,mat});
 const flat=(a,b,c,mat,normal=null)=>{const n=normal||unit(cross(sub(b,a),sub(c,a)));face(vert(a,n),vert(b,n),vert(c,n),mat);};
 // A contiguous smooth ring loft creates skin (also articulated tubes).
 // Centers follow donor joints through a curved spine, keeping a closed form.
 function loft(points,mat=0,steps=2){
  const maxR=Math.max(...points.map(p=>Math.max(p[1],p[2]))),sides=maxR<1.15?4:maxR<2.55?6:8,ring=rings.get(sides);const path=[];for(let i=0;i<points.length-1;i++){const prev=points[Math.max(0,i-1)],a=points[i],b=points[i+1],next=points[Math.min(points.length-1,i+2)];for(let j=0;j<steps;j++){const t=j/steps;path.push([cat(prev[0],a[0],b[0],next[0],t),a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);}}path.push(points.at(-1));let before=null;
  for(let i=0;i<path.length;i++){const [center,w,h]=path[i],dir=unit(sub(path[Math.min(i+1,path.length-1)][0],path[Math.max(0,i-1)][0])),lat=unit(Math.abs(dir[2])>.98?cross(dir,[0,1,0]):cross(dir,[0,0,1])),up=unit(cross(lat,dir)),now=ring.map(([co,si])=>vert(add(center,add(mul(lat,co*w),mul(up,si*h))),unit(add(mul(lat,co/Math.max(.1,w)),mul(up,si/Math.max(.1,h))))));
   if(before)for(let j=0;j<sides;j++){const k=(j+1)%sides;face(before[j],now[j],now[k],mat);face(before[j],now[k],before[k],mat);}
   else for(let j=0;j<sides;j++)face(vert(center,mul(dir,-1)),now[(j+1)%sides],now[j],mat);
   if(i===path.length-1)for(let j=0;j<sides;j++)face(vert(center,dir),now[j],now[(j+1)%sides],mat);before=now;
  }
 }
 const tube=(a,b,w1,w2,mat=0)=>loft([[a,w1,w1],[b,w2,w2]],mat,1);
 function bead(pos,rx,ry,rz,mat=0){loft([[add(pos,[0,-ry,0]),.15,.15],[pos,rx,rz],[add(pos,[0,ry,0]),.15,.15]],mat,2);}
 const nose=add(p.snout,[0,2.7,-.15]);
 const rump=mix(p.tailBase,p.pelvis,.65),mid=mix(p.pelvis,p.chest,.5),neckMid=mix(p.chest,p.neck,.62);
 const last=p.tailEnd||p.tailTip;
 if(bone){
  loft([[last,.70,.62],[p.tailTip,1.35,1.20],[p.tailMid,1.6,1.6],[p.tailBase,2.2,2],[p.pelvis,3.5,2.8],[mid,2.8,2.45],[p.chest,3.35,3.05],[neckMid,1.8,1.75],[p.neck,1.55,1.52],[mix(p.neck,p.head,.62),2.25,2.2],[p.head,5.0,5.2],[p.snout,3.6,2.85],[nose,2.55,1.9]],0,2);
  // Exposed ribs arch around the original spine with real open gaps.
  for(let i=0;i<5;i++){const q=mix(p.pelvis,p.chest,(i+1)/6),span=6.6*Math.sin((i+1)*Math.PI/7)+.9;
   for(const sign of [-1,1])loft([[add(q,[0,0,1.6]),1.15,1.05],[add(q,[sign*span,-.7,.1]),1.03,.96],[add(q,[sign*span*.75,-.5,-3.5]),.84,.80],[add(q,[sign*1.7,.75,-4.75]),.60,.55]],0,2);
  }
 }else loft([[last,.73,.65],[p.tailTip,1.42,1.22],[p.tailMid,2.2,1.8],[p.tailBase,3.0,2.65],[rump,5.55,5.15],[p.pelvis,7.35,6.7],[mid,8.5,7.9],[p.chest,7.6,7.65],[neckMid,4.75,5.25],[p.neck,3.95,4.25],[mix(p.neck,p.head,.54),4.25,4.25],[p.head,5.5,5.5],[p.snout,3.95,3.05],[nose,2.85,2.1]],0,2);
 // The mandibular hinge is attached to the lower skull, not dragged down
 // by the opening tip. Keep an opaque skin/bone outer jaw and a dark thin
 // upper mouth surface, so the bite reads as a connected animal jaw.
 const jawBase=add(mix(p.head,p.snout,.16),[0,0,-3.5]),jawMid=mix(jawBase,p.jaw,.56),jawTip=add(p.jaw,[0,2.2,.05]);
 loft([[jawBase,bone?2.55:2.8,1.5],[jawMid,bone?2.5:2.95,1.40],[p.jaw,bone?2.3:2.7,1.18],[jawTip,bone?1.85:2.2,.65]],0,2);
 const inner=v=>add(v,[0,0,.8]);
 loft([[inner(jawBase),1.55,.38],[inner(jawMid),bone?1.85:2.15,.40],[inner(p.jaw),1.95,.35],[add(jawTip,[0,-.35,.5]),1.35,.20]],5,1);
 const aperture=Math.max(0,p.snout[2]-p.jaw[2]-4.6);
 if(aperture>1.2)for(const sign of [-1,1]){const tooth=add(p.jaw,[sign*1.85,.6,.7]);tube(tooth,add(tooth,[0,.1,Math.min(1.35,.78+aperture*.12)]),.42,.08,3);}
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,g=dragonWingAnatomy(p,side);
  // Anatomical membrane sectors are curved at each trailing edge. All
  // triangles have real 3D depth, including side-on and near/far crossings.
  if(!bone){flat(g.root,g.elbow,g.wrist,1);flat(g.root,g.wrist,g.hip,1);
  for(let i=0;i<g.fingers.length-1;i++){
   const a=g.fingers[i],b=g.fingers[i+1],sag=mix(mix(a,b,.5),g.wrist,.26+i*.025),normal=unit(cross(sub(a,g.wrist),sub(b,g.wrist)));let prior=a;
   for(let j=1;j<=6;j++){const next=quad(a,sag,b,j/6);flat(g.wrist,prior,next,1,normal);prior=next;}
  }
  }
  loft([[g.root,bone?1.8:2.15,bone?1.6:1.8],[g.elbow,bone?1.55:1.55,bone?1.4:1.45],[g.wrist,bone?1.35:1.3,bone?1.2:1.1],[g.fingers[0],.32,.28]],2,1);
  for(let i=1;i<g.fingers.length-1;i++){const end=g.fingers[i],joint=mix(g.wrist,end,.50);joint[2]+=.55;loft([[g.wrist,bone?1.32:.87,bone?1.13:.70],[joint,bone?.87:.57,bone?.78:.43],[end,bone?.55:.36,bone?.48:.30]],2,1);}
  // Slender alligator-like forelimbs and digitigrade hind legs; the front
  // bicep is deliberately thinner than the thigh.
  const shoulder=p['shoulder'+side],elbow=p['elbow'+side],paw=p['frontPaw'+side],hip=p['hip'+side],knee=p['knee'+side],rear=p['rearPaw'+side],hock=p['rearHock'+side]||add(mix(knee,rear,.58),[0,-2.7,.45]);
  loft([[shoulder,bone?1.8:2.95,bone?1.8:3.0],[elbow,bone?1.4:1.9,bone?1.4:2.0],[paw,bone?1.1:1.45,bone?1.1:1.55]],0,2);
  loft([[hip,bone?2.5:4.25,bone?2.4:4.25],[knee,bone?1.8:2.9,bone?1.7:2.6],[hock,bone?1.35:1.85,bone?1.3:1.90],[rear,bone?1.1:1.55,bone?1.1:1.55]],0,2);
  const air=clamp((actor.jumpHeight||0)/54),fly=actor.animationAction==='fly'||actor.dragonFlight?.phase==='flight',tuck=Math.max(air,fly?1:0);
  for(const foot of [paw,rear]){
   const palm=add(foot,[0,1.0*(1-tuck),-1.0*tuck]);bead(palm,bone?1.5:2.05,bone?2:2.55,bone?.8:1.2,0);
   for(const k of [-1,0,1]){const r=add(palm,[k*1.27,.65*(1-tuck),-.4*tuck]),kn=add(r,[k*.24,2.35*(1-tuck)+.25,-.25-2.35*tuck]),tip=add(kn,[k*.20,1.0*(1-tuck),-.48-1.25*tuck]);loft([[r,.66,.65],[kn,.52,.48],[tip,.12,.12]],3,1);}
  }
  // Eyes sit on the skin, not a separate 2D overlay, and cannot show
  // through the far side of the skull.
  const eye=add(p['eye'+side],[sign*2.3,0,.35]);bead(eye,.90,1.35,.95,4);
  const horn=p['horn'+side],tip=p['hornTip'+side];loft([[horn,1.60,1.45],[mix(horn,tip,.63),.85,.78],[tip,.12,.12]],3,2);
  // Two tiny visible teeth, buried when the lower jaw is closed.
  const tooth=add(p.snout,[sign*2.85,1.9,-1.4]);tube(tooth,add(tooth,[0,0,-1.65]),.58,.10,3);
 }
 // A distinct moving sagittal tail stabiliser with triangular membrane.
 const fin=tailFin(p,actor,time);if(bone){tube(fin.root,fin.joint,.67,.53,0);tube(fin.joint,fin.end,.53,.16,0);tube(fin.end,fin.tip,.35,.15,0);}else{flat(fin.root,fin.joint,fin.end,6);flat(fin.root,fin.end,fin.tip,6);tube(fin.root,fin.joint,.45,.27,2);tube(fin.joint,fin.end,.27,.10,2);}
 // Dorsal ridges are attached to the actual curved loft's local upper
 // surface. The old fixed +5/+6 offset floated above the narrow tail and
 // all skeletal vertebrae. Embed the foot into each variant's radius.
 for(const [a,b,f,tail] of [[p.pelvis,p.chest,.16,false],[p.pelvis,p.chest,.55,false],[p.pelvis,p.chest,.90,false],[p.tailBase,p.tailMid,.23,true],[p.tailBase,p.tailMid,.52,true]]){
  const dir=unit(sub(b,a)),side=unit(Math.abs(dir[2])>.98?cross(dir,[0,1,0]):cross(dir,[0,0,1])),up=unit(cross(side,dir));
  const pos=mix(a,b,f),radius=tail?(bone?2-.4*f:2.65-.85*f):(bone?2.8-.20*Math.sin(f*Math.PI):6.7+1.0*Math.sin(f*Math.PI));
  const base=add(pos,mul(up,radius*.73)),peak=add(add(base,mul(up,tail?(bone?1.35:1.75):(bone?1.7:2.6))),mul(dir,-.7));
  const back=add(base,mul(dir,-1.1)),front=add(base,mul(dir,.9)),width=tail?.55:1.0;
  const left=add(base,mul(side,width)),right=add(base,mul(side,-width));
  flat(back,peak,left,6);flat(left,peak,front,6);flat(front,peak,right,6);flat(right,peak,back,6);
 }
 if(isAdultDragon(actor))addAdultDragonDetails(p,actor,{loft,flat,bead,tube});
 return tri;
}
let depthBuffer=new Float32Array(0),colorBuffer=new Uint8Array(0),renderFrameBytes=0;
const renderFrames=new Map();
const projectedRig=(p,d)=>Object.fromEntries(Object.entries(p).map(([key,v])=>[key,projectPoint(v,d)]));
function drawFrame(c,f){c.save();c.imageSmoothingEnabled=false;const q=f.density||1;if(q===1)c.drawImage(f.surface,f.x,f.y);else c.drawImage(f.surface,f.x/q,f.y/q,f.surface.width/q,f.surface.height/q);c.restore();}
export function drawOrganicDragon(c,actor,p,d,pal,time=0){
 const density=isAdultDragon(actor)?2:1,lut=colors(pal),tuck=Math.round(clamp((actor.jumpHeight||0)/54)*8),key=[pal.body,pal.shade,pal.light,pal.detail,pal.eye,pal.outline,actor.dragonVariant||'red',density,d,tuck,actor.animationAction==='fly'?1:0,...Object.values(p).flatMap(v=>v.map(x=>Math.round(x*1.6)))].join(',');
 let cached=renderFrames.get(key);if(cached){renderFrames.delete(key);renderFrames.set(key,cached);drawFrame(c,cached);return projectedRig(p,d);}
 const tris=makeMesh(p,actor,time),a=d*Math.PI/4,co=Math.cos(a),si=Math.sin(a);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const project=v=>{if(v.screen)return v.screen;const p=v.p,x=(p[0]*co-p[1]*si)*density,depth=p[0]*si+p[1]*co,y=(.5*depth-p[2])*density;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);return v.screen={x,y,z:depth,l:dot(v.n,light)};};
 const shapes=tris.map(t=>({a:project(t.a),b:project(t.b),c:project(t.c),mat:t.mat}));
 minX=Math.floor(minX)-1;minY=Math.floor(minY)-1;maxX=Math.ceil(maxX)+1;maxY=Math.ceil(maxY)+1;const w=maxX-minX+1,h=maxY-minY+1,n=w*h;if(!(n>0)||n>90000*density*density)return;
 if(depthBuffer.length<n){depthBuffer=new Float32Array(n);colorBuffer=new Uint8Array(n);}depthBuffer.fill(-Infinity,0,n);colorBuffer.fill(0,0,n);
 for(const t of shapes){const [A,B,C]=[t.a,t.b,t.c],u=B.x-A.x,v=B.y-A.y,r=C.x-A.x,s=C.y-A.y,det=u*s-v*r;if(Math.abs(det)<.00001)continue;const xl=Math.max(minX,Math.ceil(Math.min(A.x,B.x,C.x)-.5)),xr=Math.min(maxX,Math.floor(Math.max(A.x,B.x,C.x)-.5)),yt=Math.max(minY,Math.ceil(Math.min(A.y,B.y,C.y)-.5)),yb=Math.min(maxY,Math.floor(Math.max(A.y,B.y,C.y)-.5)),inv=1/det,shadeBase=actor.dragonVariant==='bone'?.60:t.mat===1?.28:.33,shadeSlope=actor.dragonVariant==='bone'?.35:t.mat===1?.46:.63;
  for(let y=yt;y<=yb;y++)for(let x=xl;x<=xr;x++){const dx=x+.5-A.x,dy=y+.5-A.y,b=(dx*s-dy*r)*inv,cc=(u*dy-v*dx)*inv;if(b<-.0001||cc<-.0001||b+cc>1.0001)continue;const aa=1-b-cc,z=aa*A.z+b*B.z+cc*C.z,idx=(y-minY)*w+x-minX;if(z<depthBuffer[idx])continue;depthBuffer[idx]=z;let l=aa*A.l+b*B.l+cc*C.l;if(t.mat===1)l=Math.abs(l);const tone=clamp(shadeBase+l*shadeSlope);colorBuffer[idx]=1+t.mat*7+(actor.dragonVariant==='bone'?Math.round(tone*3)*2:Math.round(tone*6));}
 }
 // Resolve once into an opaque native bitmap. Drawing hundreds of tiny
 // fillRect spans through a fractional display transform causes hairline
 // transparency and grid seams. A single nearest-sampled bitmap cannot.
 const outline=lut.length-1,rgba=new Uint8ClampedArray(n*4),rgbLut=lut.map(v=>v?rgb(v):[0,0,0]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,col=colorBuffer[i];if(!col)continue;const neighbors=(x>0&&colorBuffer[i-1]?1:0)+(x<w-1&&colorBuffer[i+1]?1:0)+(y>0&&colorBuffer[i-w]?1:0)+(y<h-1&&colorBuffer[i+w]?1:0),mat=Math.floor((col-1)/7),boundary=neighbors===3&&mat!==3&&mat!==4,edge=actor.dragonVariant==='bone'?(mat*7+2):outline;const color=rgbLut[boundary?edge:col],j=i*4;rgba[j]=color[0];rgba[j+1]=color[1];rgba[j+2]=color[2];rgba[j+3]=255;}
 let surface=null;const bytes=n*4;while(renderFrames.size&&(renderFrames.size>=64||renderFrameBytes+bytes>3*1024*1024)){const old=renderFrames.keys().next().value,f=renderFrames.get(old);surface=f.surface;renderFrameBytes-=f.bytes;renderFrames.delete(old);}surface??=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');if(surface.width!==w)surface.width=w;if(surface.height!==h)surface.height=h;surface.getContext('2d').putImageData(new ImageData(rgba,w,h),0,0);
 cached={surface,x:minX,y:minY,bytes,density};renderFrames.set(key,cached);renderFrameBytes+=bytes;drawFrame(c,cached);
 return projectedRig(p,d);
}
