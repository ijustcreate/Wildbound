import {paintWildEye} from './night-wildlife.mjs';
import {projectPoint} from './actor-projection.mjs';
import {pixelVolume as rasterVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s);
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
// Quarter-unit curves fit the existing 4x actor surface, including the boss.
// This rerasterizes the geometry; no finished sprite is enlarged or filtered.
function pixelVolume(c,center,rx,ry,rz,d,pal,markings){c.save();c.scale(.25,.25);rasterVolume(c,center.map(v=>v*4),rx*4,ry*4,rz*4,d,pal,markings);c.restore();}
function vixenFur(pal){
 const tint=(hex,n)=>{const v=parseInt(hex.slice(1),16),cl=x=>Math.max(0,Math.min(255,x));return '#'+[cl((v>>16)+n),cl(((v>>8)&255)+n),cl((v&255)+n)].map(q=>q.toString(16).padStart(2,'0')).join('');};
 const light={...pal,body:tint(pal.body,9),shade:tint(pal.shade,7),light:tint(pal.light,7)},shade={...pal,body:tint(pal.body,-9),shade:tint(pal.shade,-7),light:tint(pal.light,-7)};
 return {key:'vixen-quantized-fur-'+pal.body+'-'+pal.shade,material(x,y,z){
  // Quantized staggered fur clusters on the actual sphere surface; sparse
  // low-contrast tone shifts are cached with the original native volume.
  const a=Math.floor((x+1)*11),b=Math.floor((y+1)*13),k=Math.floor((z+1)*9),h=((Math.imul(a,73)^Math.imul(b,151)^Math.imul(k,199))>>>0)%23;
  return h<2?light:h===2?shade:pal;
 }};
}
function pixelPolygon(c,points,color,step=.25){
 c.fillStyle=color;const low=Math.ceil(Math.min(...points.map(p=>p.y))/step-.5),high=Math.ceil(Math.max(...points.map(p=>p.y))/step-.5);
 for(let row=low;row<high;row++){const y=(row+.5)*step,cuts=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a.y>y)!==(b.y>y))cuts.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));}cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2){const left=Math.ceil(cuts[i]/step-.5)*step,right=Math.ceil(cuts[i+1]/step-.5)*step;if(right>left)c.fillRect(left,row*step,right-left,step);}}
}
// Rounded end caps overlap at articulated joints; no square-ended limb bars.
function pixelLine(c,a,b,color,width=1){const angle=Math.atan2(b.y-a.y,b.x-a.x),r=width/2,points=[];for(let i=0;i<=10;i++){const t=angle-Math.PI/2+i*Math.PI/10;points.push({x:b.x+Math.cos(t)*r,y:b.y+Math.sin(t)*r});}for(let i=0;i<=10;i++){const t=angle+Math.PI/2+i*Math.PI/10;points.push({x:a.x+Math.cos(t)*r,y:a.y+Math.sin(t)*r});}pixelPolygon(c,points,color);}
function curvedLimb(c,a,b,color,width,bend=1){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,control={x:(a.x+b.x)/2-dy/len*bend,y:(a.y+b.y)/2+dx/len*bend};let previous=a;for(let i=1;i<=6;i++){const t=i/6,u=1-t,next={x:u*u*a.x+2*u*t*control.x+t*t*b.x,y:u*u*a.y+2*u*t*control.y+t*t*b.y};pixelLine(c,previous,next,color,width);previous=next;}}
function tailContour(pose,d,width){
 const a=projectPoint(mix(pose.pelvis,pose.tailBase,.3),d),b=projectPoint(add(pose.tailBase,sub(pose.tailMid,pose.tailBase),1.1),d),z=projectPoint(add(pose.tailBase,sub(pose.tailTip,pose.tailBase),1.22),d);
 return Array.from({length:10},(_,i)=>{const t=i/9,u=1-t,dx=2*u*(b.x-a.x)+2*t*(z.x-b.x),dy=2*u*(b.y-a.y)+2*t*(z.y-b.y),len=Math.hypot(dx,dy)||1;
  return{x:u*u*a.x+2*u*t*b.x+t*t*z.x,y:u*u*a.y+2*u*t*b.y+t*t*z.y,nx:-dy/len,ny:dx/len,w:Math.sin(Math.PI*(.1+t*.9))*width};});
}
function plume(c,sections,color,inset=0,offset=0){
 const side=(s,sign)=>({x:s.x+s.nx*Math.max(0,s.w-inset)*sign,y:s.y+s.ny*Math.max(0,s.w-inset)*sign+offset});
 pixelPolygon(c,[...sections.map(s=>side(s,1)),...sections.toReversed().map(s=>side(s,-1))],color);
}
function tailTip(c,sections,color){
 const edge=(s,sign)=>({x:s.x+s.nx*Math.max(0,s.w-.4)*sign,y:s.y+s.ny*Math.max(0,s.w-.4)*sign});
 const a=sections[6],b=sections[5],cut=Array.from({length:13},(_,i)=>{const v=-1+2*i/12,t=.2+.65*(1-v*v)+.13*Math.cos(v*Math.PI*4);return{x:a.x+(b.x-a.x)*t+a.nx*a.w*v,y:a.y+(b.y-a.y)*t+a.ny*a.w*v};});
 pixelPolygon(c,[...sections.slice(6).map(s=>edge(s,1)),...sections.slice(6).toReversed().map(s=>edge(s,-1)),...cut],color);
}
// Section silhouettes follow actual joint axes, including fallen and bent poses.
function spindle(c,a,b,ra,rb,d,pal){
 const A=projectPoint(a,d),B=projectPoint(b,d),dx=B.x-A.x,dy=B.y-A.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
 const section=(t,w,offset=0)=>({x:A.x+dx*t+nx*w,y:A.y+dy*t+ny*w+offset});
 const contour=(inset=0,offset=0)=>[section(-.08,0,offset),section(.04,ra-inset,offset),section(.38,ra-inset,offset),section(.82,rb-inset,offset),section(1.09,0,offset),section(.82,-rb+inset,offset),section(.38,-ra+inset,offset),section(.04,-ra+inset,offset)];
 pixelPolygon(c,contour(),pal.outline);pixelPolygon(c,contour(1),pal.body);
 const lit=ny>0?-1:1;
 pixelPolygon(c,[section(.05,lit*(ra-1),-1),section(.4,lit*(ra-1),-1),section(.85,lit*(rb-1),-1),section(.9,0,-1),section(.38,lit*.6,-1),section(.08,lit*.4,-1)],pal.light);
 pixelPolygon(c,[section(.05,-lit*(ra-1)),section(.4,-lit*(ra-1)),section(.85,-lit*(rb-1)),section(.9,-lit*.5),section(.4,-lit*Math.max(1,ra*.45)),section(.08,-lit*Math.max(1,ra*.45))],pal.shade);
}
export function drawForestFoxPixels(c,model,pose,d,actor={}){
 const previousDetail=c.__humanoidDetail;c.__humanoidDetail=true;
 try{
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),q=[],pal=model.palette,s=model.shape;
 const wolf=!!actor.wolfNativeArt;
 const queen=true,queenPixel=(points,color)=>pixelPolygon(c,points,color,.5),snap=v=>Math.round(v*2)/2;
 const grain=(q,color,w=.5,h=.5)=>{c.fillStyle=color;c.fillRect(snap(q.x)-w*.5,snap(q.y)-h*.5,w,h);};
 const fur={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline},texture=actor.vixenPresto?vixenFur(fur):null,cream={body:pal.cream,shade:pal.creamShade,light:pal.creamLight,outline:pal.outline},boots={body:pal.boots,shade:pal.outline,light:pal.bootLight,outline:pal.outline};
 const layer=(id,bone,fn,depth=p[bone].depth,bones=[bone])=>{if(model.visibility?.[bone]?.[d]!==false)q.push({id:'Forest fox '+id,bone,bones,depth,fn});};
 const tail=tailContour(pose,d,s.tailWidth);
 layer('tail root','tailBase',()=>pixelLine(c,p.pelvis,p.tailBase,pal.body,4),p.tailBase.depth);
 layer('brush tail','tailMid',()=>{plume(c,tail,pal.shade);plume(c,tail,pal.body,.6);plume(c,tail.slice(1,8),pal.light,3,-1);},(p.tailBase.depth+p.tailTip.depth)/2);
 layer('pale tail tip','tailTip',()=>tailTip(c,tail,wolf?pal.boots:pal.cream), (p.tailBase.depth+p.tailTip.depth)/2+.01);
 for(const side of ['L','R'])for(const [label,a,b,foot]of [['front','shoulder','elbow','frontPaw'],['rear','hip','knee','rearPaw']]){
  const end=foot+side,hip=a+side,knee=b+side,near=p[end].depth>(p[foot+(side==='L'?'R':'L')].depth);
  layer(label+' upper leg '+side,hip,()=>{curvedLimb(c,p[hip],p[knee],pal.shade,label==='rear'?6:4,label==='rear'?1.8:-1);curvedLimb(c,{x:p[hip].x-1,y:p[hip].y},p[knee],pal.body,label==='rear'?4:3,label==='rear'?1.8:-1);pixelVolume(c,pose[knee],2.1,2.1,2.1,d,{...fur,outline:pal.shade,light:pal.body});},p[end].depth+(near?.25:-.25));
  layer(label+' dark sock '+side,end,()=>{if(label==='rear'){pixelLine(c,p[knee],p['hock'+side],pal.shade,s.limbWidth);pixelLine(c,p['hock'+side],p[end],pal.boots,2);}else spindle(c,pose[knee],pose[end],1.6,1.1,d,boots);pixelVolume(c,add(pose[end],[0,1,0]),1.6,2.5,1.3,d,boots);},p[end].depth+(near?.3:-.3));
 }
 layer('torso','chest',()=>{const center=mix(pose.pelvis,pose.chest,.5);pixelVolume(c,center,s.bodyWidth,11,5.8,d,{...fur,outline:pal.shade},texture);if(queen){const side=Math.sin(d*Math.PI/4)>=0?1:-1;for(const [x,y,z,tone,w] of [[.35,-5,4.1,'light',1.5],[.48,-3,4.3,'light',1],[.54,1,4.2,'light',1.5],[.64,4,3.6,'body',1],[.63,-5,3.1,'shade',1],[.73,-1,2.9,'body',1.5],[.75,3,2.5,'shade',1]])grain(projectPoint(add(center,[side*x*s.bodyWidth,y,z]),d),pal[tone],w,.5);}},(p.chest.depth+p.pelvis.depth)/2);
 layer('throat ruff','neck',()=>{pixelLine(c,p.chest,p.neck,pal.body,9);pixelLine(c,p.neck,p.head,pal.body,9);pixelVolume(c,pose.neck,5.4,5.8,5.5,d,{...fur,outline:pal.shade});pixelVolume(c,add(pose.neck,[0,1,-2.5]),4.1,4.8,3.2,d,{...cream,outline:pal.creamShade});},p.neck.depth-.15);
 if(wolf)layer('wolf shoulder ruff','chest',()=>{const center=add(pose.chest,[0,1.5,.55]);pixelVolume(c,center,6.9,6.1,5.7,d,{...fur,outline:pal.shade});const angle=d*Math.PI/4;for(const sign of [-1,1]){if(sign*Math.sin(angle)<-.2)continue;const root=projectPoint(add(center,[sign*5,-1,1]),d),a=projectPoint(add(center,[sign*5.4,-4,-1]),d),b=projectPoint(add(center,[sign*4.8,-5,-3]),d);pixelPolygon(c,[root,a,b,projectPoint(add(center,[sign*4,-2,-3]),d)],pal.shade,.5);}},p.chest.depth+.1);
 // Head-local basis follows donor rotation rather than holding the face upright.
 const forward=norm(sub(pose.nose,pose.head)),up=norm(sub(pose.headTop,pose.head)),sideAxis=norm(sub(pose.headSide,pose.head));
 const point=(base,x,y,z)=>add(add(add(base,sideAxis,x),forward,y),up,z);
 layer('skull','head',()=>{
  pixelVolume(c,pose.head,s.headRadius,5.6,5.5,d,{...fur,outline:pal.shade,light:pal.body},actor.vixenPresto?vixenFur({...fur,light:pal.body}):null);
  if(!queen&&(d<3||d>5))for(const sign of[-1,1])pixelPolygon(c,[[sign*4.5,-1,-.5],[sign*6,-2,-1],[sign*4.5,2.5,-3.2],[sign*1,5,-2]].map(v=>projectPoint(point(pose.head,...v),d)),pal.cream);
  if(queen){
   // Small stocky fur clusters rather than broad smooth vector contours.
   for(const [x,y,z] of [[-.9,2.4,4.4],[.5,3.1,4.0],[1.8,1.5,4.5],[-2.1,.7,4.2]])grain(projectPoint(point(pose.head,x,y,z),d),pal.light,1,.5);
  }
 },p.head.depth);
 if(queen)for(const side of ['L','R']){
  const sign=side==='L'?1:-1,normal=add(sideAxis.map(v=>v*sign),forward,.58),angle=d*Math.PI/4;
  const cheekProfile=actor.kind==='forest_fox'&&(d===2||d===6),nearCheek=projectPoint(point(pose.head,sign*5,0,-1),d).depth>=projectPoint(point(pose.head,-sign*5,0,-1),d).depth;
  if(cheekProfile?!nearCheek:normal[0]*Math.sin(angle)+normal[1]*Math.cos(angle)+normal[2]*.25<.08)continue;
  layer('queen cheek '+side,'head',()=>{
   const poly=(coords,col)=>queenPixel(coords.map(v=>projectPoint(point(pose.head,...v),d)),col);
   // The cheek is a real near-side pad, pointed backward into two fur tufts.
   // Its lower boundary remains visible even from exact side profile.
   poly([[sign*4.2,.2,-.8],[sign*5.6,-1.9,-.6],[sign*6.8,-1.8,-1.45],[sign*5.8,-.7,-2.2],[sign*6.2,-.4,-3.1],[sign*3.9,2.4,-3.5],[sign*2.4,4.2,-2.6],[sign*3.8,2.1,-1.2]],pal.creamShade);
   poly([[sign*4.4,.25,-1.1],[sign*5.9,-1.15,-1.05],[sign*5.25,-.25,-1.95],[sign*5.45,.1,-2.65],[sign*3.5,2.6,-3.0],[sign*2.6,3.6,-2.52],[sign*4.1,1.3,-1.55]],pal.cream);
   for(const [y,z]of[[.1,-1.9],[1.05,-2.3],[2.25,-2.65]])grain(projectPoint(point(pose.head,sign*4.65,y,z),d),pal.creamLight,.75,.5);
  },p.head.depth+.26);
  if(cheekProfile){const part=q.at(-1);if(part?.id==='Forest fox queen cheek '+side)part.attachmentOrder={anchors:['Forest fox skull','Forest fox throat ruff'],behind:false};}

 }
 for(const side of ['L','R']){
  const bone='ear'+side,near=p[bone].depth>=p['ear'+(side==='L'?'R':'L')].depth;
  layer('ear '+side,bone,()=>{const profileNear=queen&&((d===2&&side==='R')||(d===6&&side==='L'));
   const base=projectPoint(point(pose[bone],0,0,queen?(profileNear?1.7:.75):-1.5),d),tip=projectPoint(queen?point(mix(pose[bone],pose['earTip'+side],.91),0,0,profileNear?1.15:.35):mix(pose[bone],pose['earTip'+side],.72),d),dx=tip.x-base.x,dy=tip.y-base.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
   const pt=(t,w)=>({x:base.x+dx*t+nx*w,y:base.y+dy*t+ny*w});
   if(queen){const width=profileNear?2.75:3.2;queenPixel([pt(-.04,-width),pt(.3,-width*.72),pt(1,0),pt(.3,width*.72),pt(-.04,width)],pal.shade);queenPixel([pt(.08,-width*.66),pt(.84,0),pt(.08,width*.66)],near?pal.body:pal.shade);if((d<3||d>5)&&near)queenPixel([pt(.18,-width*.36),pt(.69,0),pt(.18,width*.36)],pal.light);}
   else{pixelPolygon(c,[pt(-.28,-3.8),pt(1,0),pt(-.28,3.8)],pal.shade);pixelPolygon(c,[pt(0,-2.6),pt(.84,0),pt(0,2.6)],near?pal.body:pal.shade);if((d<3||d>5)&&near)pixelPolygon(c,[pt(.06,-1.4),pt(.65,0),pt(.06,1.4)],pal.light);}
  },p.head.depth+(near?.4:-.6));
 }
 layer('lower jaw','jaw',()=>pixelLine(c,p.jaw,projectPoint(point(pose.jaw,0,4,0),d),pal.creamShade,2),p.jaw.depth+.08);
 layer('muzzle','muzzle',()=>{
  const poly=(points,color)=>pixelPolygon(c,points.map(v=>projectPoint(v,d)),color);
  poly([point(pose.head,-2.4,1,-1),point(pose.head,2.4,1,-1),point(pose.nose,1,0,-.6),point(pose.nose,-1,0,-.6)],pal.cream);
  poly([point(pose.head,-2.2,1,1),point(pose.head,2.2,1,1),point(pose.nose,.7,0,.25),point(pose.nose,-.7,0,.25)],pal.body);
 },p.muzzle.depth+.12);
 if(wolf&&actor.wolfHowlPose)layer('wolf open howl','jaw',()=>{const a=projectPoint(point(pose.muzzle,0,.3,-.7),d),b=projectPoint(point(pose.jaw,0,3.6,-.5),d);pixelLine(c,a,b,pal.nose,2.8);pixelLine(c,{x:b.x,y:b.y+1},{x:b.x,y:b.y+.1},pal.creamShade,1.1);},p.muzzle.depth+.15);
 layer('nose','nose',()=>{const a=p.nose;c.fillStyle=pal.nose;c.fillRect(Math.round(a.x)-1,Math.round(a.y)-1,2,2);},p.nose.depth+.2);
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,normal=add(sideAxis.map(v=>v*sign*.85),forward,.6),angle=d*Math.PI/4;
  if(normal[0]*Math.sin(angle)+normal[1]*Math.cos(angle)+normal[2]*.25<.25)continue;
  const center=add(add(pose['eye'+side],sideAxis,sign*(s.headRadius*.78-3.36)),up,.2),tangent=norm(add(sideAxis.map(v=>v*.6),forward,-sign*.85));
  p['eye'+side]=projectPoint(center,d);
  layer('eye '+side,'eye'+side,()=>{const e=p['eye'+side];pixelPolygon(c,[[-1.25,0],[0,.8],[1.25,0],[0,-.6]].map(([x,z])=>projectPoint(add(add(center,tangent,x),up,z),d)),pal.nose,queen?.5:.25);if(queen){grain(e,pal.eye,1,1);grain({x:e.x+.2,y:e.y},pal.nose,.5,1);}else{c.fillStyle=pal.eye;c.fillRect(Math.round(e.x*4)/4-.25,Math.round(e.y*4)/4-.25,.75,.75);c.fillStyle=pal.nose;c.fillRect(Math.round(e.x*4)/4,Math.round(e.y*4)/4-.25,.25,.75);}if(actor.nightWildEyes)paintWildEye(c,actor,e.x,e.y,pal.eye);},p.head.depth+(queen?.86:.65));
 }
 paintLayers(q,model,d,c,p);return p;
 }finally{c.__humanoidDetail=previousDetail;}
}
