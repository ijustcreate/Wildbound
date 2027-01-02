// Original terrestrial wheat-stalking reed shark. Native forest fox donor joints
// and all locomotion clips are unchanged; the skin has no aquatic behavior.
import {defaultForestFoxMotion} from './forest-fox-rig.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {projectPoint} from './actor-projection.mjs';
import {paintLayers} from './render-order.mjs';
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const palette={outline:'#27333f',shade:'#43576b',body:'#657b91',light:'#8e9eaa',cream:'#d6cfaf',creamShade:'#999982',creamLight:'#ede3c0',boots:'#566572',bootLight:'#86969c',eye:'#e8cd79',nose:'#29363d'};
export function defaultReedSharkFieldMotion(){const m=defaultForestFoxMotion();m.type='reed_shark_field';m.name='Reed shark / wheat prowler';m.palette={...m.palette,...palette};m.clips.windup={...structuredClone(m.clips.ready||m.clips.idle),loop:false};m.clips.recover={...structuredClone(m.clips.ready||m.clips.idle),loop:false};return m;}
export function drawReedSharkFieldPixels(c,m,pose,d,actor={}){
 // Real ballistic pitch rotates the entire puppet around its pelvis.
 if(actor.jumpHeight>0){const q=pose.pelvis,angle=Math.max(-.35,Math.min(.35,(actor.jumpVelocity||0)/360)),co=Math.cos(angle),si=Math.sin(angle);pose=Object.fromEntries(Object.entries(pose).map(([k,v])=>{const y=v[1]-q[1],z=v[2]-q[2];return [k,[v[0],q[1]+y*co-z*si,q[2]+y*si+z*co]];}));}
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),pal=m.palette,q=[],detail=c.__humanoidDetail;c.__humanoidDetail=false;
 const fur={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline},cream={body:pal.cream,shade:pal.creamShade,light:pal.creamLight,outline:pal.outline};
 const skin={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.shade};
 const mottled={key:'field-shark-blue-v5',material(x,y,z){if(z<-.40)return cream;const n=Math.sin(x*93+y*74+z*117)*43758.54;return z>.0&&n-Math.floor(n)>.88?{...skin,body:'#778c9d',light:'#9aa9b2'}:skin;}};
 const poly=(pts,color)=>pixelPolygon(c,pts.map(v=>projectPoint(v,d)),color);
 const layer=(id,bone,fn,depth=p[bone].depth,bones=[bone])=>q.push({id,bone,bones,depth,fn});
 try{
  layer('Tapered shark tail','tailBase',()=>{
   const a=pose.tailBase,b=pose.tailMid,z=pose.tailTip,root=blend(pose.pelvis,a,.4);
   const points=[root,a,b,z];for(let i=0;i<3;i++){const w=[7,5.2,3.2][i];pixelLine(c,projectPoint(points[i],d),projectPoint(points[i+1],d),pal.shade,w);pixelLine(c,projectPoint(add(points[i],[0,0,.65]),d),projectPoint(add(points[i+1],[0,0,.65]),d),pal.body,w-1.5);}
   pixelLine(c,projectPoint(add(root,[0,0,-1.8]),d),projectPoint(add(b,[0,0,-1.1]),d),pal.creamShade,2);
   // Heterocercal tail is a solid, upright fin, not a brush of fur.
   const top=add(z,[0,-7,13]),bottom=add(z,[0,-6,-9]),cut=add(z,[0,-3,0]);
   poly([blend(b,z,.6),add(z,[0,-1,3]),top,add(z,[0,-4,7]),cut,add(z,[0,-4,-4]),bottom,z],pal.outline);
   poly([blend(b,z,.45),z,add(top,[0,1,-1]),cut,add(bottom,[0,1,1]),z],pal.body);
   poly([z,add(top,[0,1,-1]),add(z,[0,-2,1])],pal.light);
  },(p.tailBase.depth+p.tailTip.depth)/2,['tailBase','tailMid','tailTip']);
  for(const side of ['L','R'])for(const front of [true,false]){
   const a=(front?'shoulder':'hip')+side,b=(front?'elbow':'knee')+side,h=(front?'elbow':'hock')+side,z=(front?'frontPaw':'rearPaw')+side;
   layer((front?'Fore':'Rear')+' leg '+side,a,()=>{
    pixelLine(c,p[a],p[b],pal.shade,front?4:5.5);pixelLine(c,{x:p[a].x,y:p[a].y-.65},p[b],pal.body,front?3:4);
    if(!front)pixelLine(c,p[b],p[h],pal.shade,3.2);pixelLine(c,p[h],p[z],pal.shade,2.6);
    pixelVolume(c,add(pose[z],[0,.8,.2]),2.5,2.8,1.5,d,fur);
    for(const x of [-1.65,0,1.65]){const a=projectPoint(add(pose[z],[x,1.4,.45]),d),b=projectPoint(add(pose[z],[x*.95,3.6,-.25]),d);pixelLine(c,a,b,pal.creamLight,1);}
   },p[z].depth,['frontPaw'+side,'rearPaw'+side,a,b,h]);
  }
  layer('Long shark-gray body','chest',()=>{
   const center=blend(pose.pelvis,pose.chest,.48);pixelVolume(c,add(center,[0,0,-2.2]),5.6,11,3.8,d,cream);pixelVolume(c,center,6.5,11.4,5.4,d,skin,mottled);pixelVolume(c,add(pose.pelvis,[0,.4,0]),5.8,5.7,4.7,d,skin,mottled);
   pixelLine(c,p.chest,p.neck,pal.body,8);pixelVolume(c,pose.neck,5.2,6.0,4.5,d,skin,mottled);
   const a=projectPoint(add(pose.chest,[0,0,-3]),d),b=projectPoint(add(pose.head,[0,0,-2.5]),d);pixelLine(c,a,b,pal.creamShade,2.4);
  },(p.chest.depth+p.pelvis.depth)*.5,['pelvis','chest','neck']);
  layer('Tall swept dorsal fin','chest',()=>{
   const mid=blend(pose.chest,pose.pelvis,.35),base=add(mid,[0,6,3.5]),rear=add(mid,[0,-9,3.0]),tip=add(mid,[0,-5,19]);
   poly([base,add(mid,[0,2,10]),add(mid,[0,-2,15]),tip,add(mid,[0,-5.7,10]),add(mid,[0,-7.5,5]),rear],pal.outline);poly([add(base,[0,-1,.5]),add(tip,[0,.1,-2]),add(rear,[0,1,1])],pal.shade);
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
   poly([roofL,roofR,tipR,tip,tipL],pal.body);
   poly([at(head,-2.5,-.7,3.45),at(head,2.3,-.8,3.45),at(front,0,.1,1.7)],pal.light);
   const jawTip=at(front,0,1.2,-2.4-drop),jawBase=at(head,0,.5,-2.4);
   poly([at(jawBase,-3.5,0,0),at(jawTip,-2.3,0,0),at(jawTip,2.3,0,0),at(jawBase,3.5,0,0)],pal.outline);
   poly([at(jawBase,-3.0,0,-.5),at(jawTip,-2.0,0,-.5),at(jawTip,2.0,0,-.5),at(jawBase,3.0,0,-.5)],pal.cream);
   for(const sign of [-1,1]){
    const angle=d*Math.PI/4;if(sign*Math.sin(angle)+Math.cos(angle)*.45<-.12)continue;
    const e=projectPoint(at(head,sign*4.9,.55,1.65),d);
    c.fillStyle=pal.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,2);
    c.fillStyle=pal.eye;c.fillRect(Math.round(e.x),Math.round(e.y)-1,2,1);
    for(let i=0;i<3;i++){const g=projectPoint(at(head,sign*4.65,-1.5-i*1.15,.1),d),h=projectPoint(at(head,sign*4.4,-1.7-i*1.15,-1.6),d);pixelLine(c,g,h,pal.shade,.9);}
    const mouthA=projectPoint(at(head,sign*4.3,.8,-1.45),d),mouthB=projectPoint(at(front,sign*2.7,.8,-1.45-drop*.18),d),mouthC=projectPoint(at(front,sign*1.7,1.7,-1.25),d);pixelLine(c,mouthA,mouthB,pal.outline,1);pixelLine(c,mouthB,mouthC,pal.outline,1);
    for(let i=0;i<(opened?4:2);i++){const tooth=at(blend(head,nose,.38+i*.14),sign*2.9,0,-1.45),a=projectPoint(tooth,d),b=projectPoint(at(tooth,0,0,opened?-1.6:-.45),d);pixelLine(c,a,b,pal.creamLight,1.0);}
   }
  },p.head.depth,['head','nose','jaw','eyeL','eyeR','neck']);
  paintLayers(q,m,d,c,p);return p;
 }finally{c.__humanoidDetail=detail;}
}
