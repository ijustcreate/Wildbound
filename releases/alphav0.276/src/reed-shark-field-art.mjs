// Original terrestrial wheat-stalking reed shark. Native forest fox donor joints
// and all locomotion clips are unchanged; the skin has no aquatic behavior.
import {defaultForestFoxMotion} from './forest-fox-rig.mjs';
import {projectPoint,pixelLine,pixelPolygon,pixelVolume} from './reed-shark-field-projection.mjs';
import {paintLayers} from './render-order.mjs';
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const palette={outline:'#333e44',shade:'#53616b',body:'#74858d',light:'#a5b3b7',cream:'#d4dcd8',creamShade:'#97a89e',creamLight:'#f1f2dd',boots:'#566572',bootLight:'#86969c',eye:'#e8cd79',nose:'#29363d'};
export function defaultReedSharkFieldMotion(){const m=defaultForestFoxMotion();m.type='reed_shark_field';m.name='Reed shark / wheat prowler';m.palette={...m.palette,...palette};m.clips.windup={...structuredClone(m.clips.ready||m.clips.idle),loop:false};m.clips.recover={...structuredClone(m.clips.ready||m.clips.idle),loop:false};return m;}
export function drawReedSharkFieldPixels(c,m,pose,d,actor={}){
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),pal=m.palette,q=[],detail=c.__humanoidDetail;c.__humanoidDetail=true;
 const fur={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline},cream={body:pal.cream,shade:pal.creamShade,light:pal.creamLight,outline:pal.outline};
 const poly=(pts,color)=>pixelPolygon(c,pts.map(v=>projectPoint(v,d)),color);
 const layer=(id,bone,fn,depth=p[bone].depth,bones=[bone])=>q.push({id,bone,bones,depth,fn});
 try{
  layer('Tapered shark tail','tailBase',()=>{
   const a=pose.tailBase,b=pose.tailMid,z=pose.tailTip,root=blend(pose.pelvis,a,.4);
   pixelLine(c,projectPoint(root,d),p.tailBase,pal.shade,4);pixelLine(c,p.tailBase,p.tailMid,pal.body,3.2);pixelLine(c,p.tailMid,p.tailTip,pal.shade,2.2);
   // Heterocercal tail is a solid, upright fin, not a brush of fur.
   const top=add(z,[0,-6,8]),bottom=add(z,[0,-5,-6]),cut=add(z,[0,-2,0]);
   poly([b,z,top,cut,bottom,z],pal.outline);
   poly([blend(b,z,.45),z,add(top,[0,1,-1]),cut,add(bottom,[0,1,1]),z],pal.body);
   poly([z,add(top,[0,1,-1]),add(z,[0,-2,1])],pal.light);
  },(p.tailBase.depth+p.tailTip.depth)/2,['tailBase','tailMid','tailTip']);
  for(const side of ['L','R'])for(const front of [true,false]){
   const a=(front?'shoulder':'hip')+side,b=(front?'elbow':'knee')+side,h=(front?'elbow':'hock')+side,z=(front?'frontPaw':'rearPaw')+side;
   layer((front?'Fore':'Rear')+' leg '+side,a,()=>{
    pixelLine(c,p[a],p[b],pal.shade,front?4:5.5);pixelLine(c,{x:p[a].x,y:p[a].y-.65},p[b],pal.body,front?3:4);
    if(!front)pixelLine(c,p[b],p[h],pal.shade,3.2);pixelLine(c,p[h],p[z],pal.shade,2.6);
    pixelVolume(c,add(pose[z],[0,.8,.2]),2.0,2.6,1.2,d,fur);
    for(const x of [-1.4,0,1.4]){const a=projectPoint(add(pose[z],[x,1.4,.45]),d),b=projectPoint(add(pose[z],[x,3.25,.05]),d);pixelLine(c,a,b,pal.creamLight,1.4);}
   },p[z].depth,['frontPaw'+side,'rearPaw'+side,a,b,h]);
  }
  layer('Long shark-gray body','chest',()=>{
   const center=blend(pose.pelvis,pose.chest,.48);pixelVolume(c,add(center,[0,0,-2.2]),5.6,11,3.8,d,cream);pixelVolume(c,center,6.4,11.0,5.0,d,fur);
   pixelLine(c,p.chest,p.neck,pal.body,8);pixelVolume(c,pose.neck,4.9,6.0,4.5,d,fur);
   const a=projectPoint(add(pose.chest,[0,0,-3]),d),b=projectPoint(add(pose.head,[0,0,-2.5]),d);pixelLine(c,a,b,pal.creamShade,2.4);
  },(p.chest.depth+p.pelvis.depth)*.5,['pelvis','chest','neck']);
  layer('Tall swept dorsal fin','chest',()=>{
   const mid=blend(pose.chest,pose.pelvis,.35),base=add(mid,[0,4,3.5]),rear=add(mid,[0,-7,3.0]),tip=add(mid,[0,-3,14]);
   poly([base,tip,rear],pal.outline);poly([add(base,[0,-1,.5]),add(tip,[0,.1,-2]),add(rear,[0,1,1])],pal.shade);
   poly([add(base,[0,-.8,1]),add(tip,[0,.05,-2]),add(mid,[0,-2,6.5])],pal.light);
  },(p.pelvis.depth+p.chest.depth)*.5+.12,['chest','pelvis']);
  layer('Shark head and white throat','head',()=>{
   const head=pose.head,nose=pose.nose,forward=norm(sub(nose,head)),up=norm(sub(pose.headTop,head)),sideAxis=norm(sub(pose.headSide,head));
   const at=(base,x,y,z)=>add(add(add(base,sideAxis.map(v=>v*x)),forward.map(v=>v*y)),up.map(v=>v*z));
   const front=blend(head,nose,.81),tip=at(nose,0,.6,0),opened=actor.state==='bite'||actor.animationAction==='bite'||actor.attack>0,drop=opened?3.5:0;
   // Wedge-shaped broad shark skull with tapered rounded nose; no separate cheek disks.
   const backL=at(head,-5.2,-2,0),backR=at(head,5.2,-2,0),noseL=at(front,-3.3,1.8,0),noseR=at(front,3.3,1.8,0);
   const roofL=at(head,-3.9,-1,3.4),roofR=at(head,3.9,-1,3.4),tipL=at(front,-2.1,1.5,1.4),tipR=at(front,2.1,1.5,1.4);
   const lowerL=at(head,-4.3,0,-2.3),lowerR=at(head,4.3,0,-2.3);
   poly([backL,roofL,roofR,backR,noseR,tip,noseL],pal.outline);
   const far=d>0&&d<4?'L':'R';
   for(const [s0,back,roof,noseEdge,tipEdge,lower] of (far==='L'?[['L',backL,roofL,noseL,tipL,lowerL],['R',backR,roofR,noseR,tipR,lowerR]]:[['R',backR,roofR,noseR,tipR,lowerR],['L',backL,roofL,noseL,tipL,lowerL]])){
    poly([back,roof,tipEdge,tip,noseEdge,lower],pal.body);
    poly([back,noseEdge,tip,at(front,s0==='L'?-2.4:2.4,1,-1.2),lower],pal.shade);
    poly([lower,noseEdge,at(front,s0==='L'?-2.4:2.4,1,-1.2),at(head,s0==='L'?-2.4:2.4,.4,-2.6)],pal.creamShade);
   }
   poly([roofL,roofR,tipR,tip,tipL],pal.light);
   const jawTip=at(front,0,1.2,-2.4-drop),jawBase=at(head,0,.5,-2.4);
   poly([at(jawBase,-3.5,0,0),at(jawTip,-2.3,0,0),at(jawTip,2.3,0,0),at(jawBase,3.5,0,0)],pal.outline);
   poly([at(jawBase,-3.0,0,-.5),at(jawTip,-2.0,0,-.5),at(jawTip,2.0,0,-.5),at(jawBase,3.0,0,-.5)],pal.cream);
   for(const sign of [-1,1]){
    const angle=d*Math.PI/4;if(sign*Math.sin(angle)+Math.cos(angle)*.45<-.12)continue;
    const e=projectPoint(at(head,sign*4.0,.55,1.0),d);
    c.fillStyle=pal.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,2);
    c.fillStyle=pal.eye;c.fillRect(Math.round(e.x),Math.round(e.y)-1,1,1);
    for(let i=0;i<3;i++){const g=projectPoint(at(head,sign*4.65,-1.5-i*1.15,.1),d),h=projectPoint(at(head,sign*4.4,-1.7-i*1.15,-1.6),d);pixelLine(c,g,h,pal.shade,.9);}
    if(opened)for(let i=0;i<4;i++){const tooth=at(blend(head,nose,.38+i*.14),sign*2.9,0,-1.45),a=projectPoint(tooth,d),b=projectPoint(at(tooth,0,0,-1.6),d);pixelLine(c,a,b,pal.creamLight,1.0);}
   }
  },p.head.depth,['head','nose','jaw','eyeL','eyeR','neck']);
  paintLayers(q,m,d,c,p);return p;
 }finally{c.__humanoidDetail=detail;}
}
