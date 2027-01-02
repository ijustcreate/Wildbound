import {projectPoint,poseAt} from './player-motion.mjs';
import {weightedGolemPose} from './golem-weighted-pose.mjs';
import {heavyGolemStrikePose} from './golem-heavy-strike-pose.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const clamp=(a,l=0,h=1)=>Math.max(l,Math.min(h,a));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,t)=>a.map(v=>v*t);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),unit=a=>mul(a,1/(Math.hypot(...a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mid=(a,b,t=.5)=>add(a,mul(sub(b,a),t));
const point=(p,x,y,z)=>add(p,[x,y,z]);
const lightDir=unit([-.48,.24,.84]);
const POLY=[[-1,-.32],[-.55,-1],[.58,-.93],[1,-.18],[.58,.85],[-.58,.86]];
function crystal(center,axis,length,rx,ry,taper=.28,tilt=0){
 const up=unit(axis),ref=Math.abs(up[1])>.82?[1,0,0]:[0,1,0];
 const side=unit(cross(ref,up)),forward=unit(cross(up,side));
 const offset=(x,y,z)=>add(center,add(mul(side,x),add(mul(forward,y),mul(up,z))));
 const vertices=[];
 const lower=-length*.40,upper=length*.23;
 for(let ring=0;ring<2;ring++)for(let i=0;i<6;i++){
  const [x,y]=POLY[i],factor=ring?1:.78;
  vertices.push(offset(x*rx*factor,y*ry*factor,ring?upper+(i%2?length*.025:0):lower+(i%2?length*.03:0)));
 }
 vertices.push(offset(rx*tilt,-ry*.13,length*.5+length*taper),offset(-rx*.10,ry*.10,-length*.5));
 const faces=[];
 for(let i=0;i<6;i++){const j=(i+1)%6;faces.push([i,j,j+6,i+6],[i+6,j+6,12],[j,i,13]);}
 return {vertices,faces,center};
}
function outlineHull(points){
 const pts=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y),orient=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const lower=[],upper=[];
 for(const p of pts){while(lower.length>=2&&orient(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(const p of pts.slice().reverse()){while(upper.length>=2&&orient(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
const customArt=m=>Object.values(m.boneSprites||{}).some(v=>Object.keys(v||{}).length)||Object.values(m.renderOrder||{}).some(v=>v?.length);
export function useCrystalGolemArt(model){return !customArt(model);}
export function crystalGolemRenderPose(model,actor,time,provided,stats){
 if(provided)return provided;
 let action=actor.animationAction||((actor.attack||0)>0?'attack':actor.moving?'walk':'idle'),clip=model.clips[action]||model.clips.idle;
 let frame=actor.poseFrame??actor.playerFrame;
 if(!Number.isFinite(frame)&&Number.isFinite(actor.poseTime))frame=clamp(actor.poseTime)*(clip.length-1);
 if(!Number.isFinite(frame)){
  const ai=actor.constructAI;
  if(ai&&['windup','specialWindup'].includes(ai.phase)){
   action=ai.phase==='specialWindup'?'special':'windup';clip=model.clips[action]||clip;
   frame=clamp(1-ai.timer/Math.max(.01,ai.aim?.duration||stats.windup))*(clip.length-1);
  }else if(ai?.phase==='recover'){
   const elapsed=Math.max(0,stats.recovery-ai.timer),isSpecial=(ai.aim?.duration||0)>stats.windup*1.10;
   // Native damage occurs before recovery begins. Show the existing attack
   // follow-through on that real boundary, not a separately invented strike.
   action=elapsed<.26?(isSpecial?'special':'attack'):'recover';clip=model.clips[action]||clip;
   frame=(elapsed<.26?.43+.57*clamp(elapsed/.26):clamp((elapsed-.26)/Math.max(.01,stats.recovery-.26)))*(clip.length-1);
  }else frame=time*clip.fps;
 }
 return heavyGolemStrikePose(model,poseAt(model,action,frame),actor,stats);
}
// Art geometry is larger; actual collision radius, root, feet, damage and
// rig clip data are untouched. The exposed joints create real dark gaps.
export function crystalGolemParts(model,pose,d,actor={},time=0){
 const shape=model.shape||{},body=(shape.bodyWidth||16)/16,limb=(shape.limbWidth||5)/5;
 const p=weightedGolemPose(Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,[v[0]*1.35,v[1]*1.25,v[2]*1.62]])),model,actor,time,'crystal');
 p.head=point(p.head,0,1.0,Math.min(-3.8,(p.shoulderL[2]+p.shoulderR[2])*.5+2.6-p.head[2]));
 const parts=[],camera=[Math.sin(d*Math.PI/4),Math.cos(d*Math.PI/4),.5],depth=v=>v[0]*camera[0]+v[1]*camera[1]+v[2]*.20;
 const shard=(name,bone,center,axis,len,rx,ry,taper,tilt=0,glint=false)=>{
  if(model.visibility?.[bone]?.[d]===false)return;
  parts.push({name,bone,...crystal(center,axis,len,rx,ry,taper,tilt),depth:depth(center),glint});
 };
 const seg=(name,bone,a,b,rx,ry,scale=.70,taper=.07)=>shard(name,bone,mid(a,b),sub(b,a),Math.hypot(...sub(b,a))*scale,rx,ry,taper,.1);
 for(const side of ['L','R']){
  const h=p['hip'+side],k=p['knee'+side],f=p['foot'+side],s=p['shoulder'+side],e=p['elbow'+side],hand=p['hand'+side];
  // Separate thigh, knee, shin and chunky flat-bottomed foot, all in true
  // pose space. Sort each by posed camera depth, not fixed L/R painter order.
  seg('thigh'+side,'hip'+side,h,k,3.8*limb,3.7*limb,.84,.05);
  seg('shin'+side,'knee'+side,k,f,4.0*limb,3.5*limb,.84,.04);
  shard('foot'+side,'foot'+side,point(f,0,1.3,.7),[0,0,1],4.3,4.4*limb,5.1*limb,.06,.08);
  seg('upper arm'+side,'elbow'+side,s,e,4.6*limb,4.4*limb,.82,.08);
  seg('forearm'+side,'hand'+side,e,hand,4.9*limb,4.5*limb,.83,.12);
  shard('fist'+side,'hand'+side,hand,sub(e,hand),7.2,4.9*limb,4.6*limb,.01,.09);
  const sign=side==='L'?-1:1;
  shard('shoulder'+side,'shoulder'+side,point(s,sign*1.2,0,1.2),[sign*.35,-.08,1],12.4,6.0*body,5.1*body,.35,sign*.12,true);
 }
 const chest=p.chest,hip=p.pelvis,axis=sub(chest,hip),t=mid(hip,chest,.57);
 // Compact geode chest ends above the hips and never extends to the floor.
 shard('pelvis','pelvis',point(hip,0,0,.2),[0,0,1],6.8,6.2*body,4.7*body,.08,.02);
 shard('chest','chest',point(t,0,0,2.2),axis,15.2,10.0*body,7.3*body,.07,.13,true);
 shard('head','head',point(p.head,0,0,.9),[0,0,1],9.0,4.8*body,4.3*body,.26,.15,true);
 // One shorter rear crystal crown grows from actual chest, not floor.
 shard('rear shard','crystalCore',point(chest,0,-4.3,1.5),[.12,-.25,1],12.5,3.8*body,3.5*body,.33,-.18,true);
 return {parts:parts.sort((a,b)=>a.depth-b.depth),p,camera};
}
function drawChunk(c,part,d,camera,pal,time,seed){
 const projected=part.vertices.map(v=>projectPoint(v,d)),hull=outlineHull(projected);
 pixelPolygon(c,hull,pal.outline);
 const faces=[];
 for(let i=0;i<part.faces.length;i++){
  const face=part.faces[i],points=face.map(j=>part.vertices[j]),center=mul(points.reduce(add,[0,0,0]),1/points.length);
  let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
  if(dot(normal,sub(center,part.center))<0)normal=mul(normal,-1);
  if(dot(normal,camera)<=.002)continue;
  const shade=dot(normal,lightDir),color=shade>.75?pal.face:shade>.42?pal.light:shade>.02?pal.detail:shade>-.5?pal.body:pal.shade;
  faces.push({poly:face.map(j=>projected[j]),depth:dot(center,camera),shade,color,index:i});
 }
 faces.sort((a,b)=>a.depth-b.depth);
 for(const face of faces)pixelPolygon(c,face.poly,face.color);
 for(let k=0;k<hull.length;k++)pixelLine(c,hull[k],hull[(k+1)%hull.length],pal.outline,1);
 if(part.glint){
  const face=faces.filter(f=>f.shade>.4).at(-1);
  if(face){const a=face.poly[0],center={x:face.poly.reduce((n,p)=>n+p.x,0)/face.poly.length,y:face.poly.reduce((n,p)=>n+p.y,0)/face.poly.length};
   const pulse=(Math.sin(time*2.1+seed+part.center[0]*.3)+1)/2;
   const start={x:a.x+(center.x-a.x)*.25,y:a.y+(center.y-a.y)*.25};
   pixelLine(c,start,{x:a.x+(center.x-a.x)*.63,y:a.y+(center.y-a.y)*.63},pulse>.86?pal.eye:pal.light,1);
   if(pulse>.965){const x=Math.round(start.x),y=Math.round(start.y);c.fillStyle=pal.eye;c.fillRect(x-1,y,3,1);c.fillRect(x,y-1,1,3);}
  }
 }
}
export function drawCrystalGolem(c,actor,time,model,pose,d){
 const {parts,p,camera}=crystalGolemParts(model,pose,d,actor,time),pal=model.palette;
 // Face decoration is inserted with head depth and cannot paint over a
 // shoulder nearer the camera. Rear facings keep stone only.
 for(const part of parts){
  drawChunk(c,part,d,camera,pal,time,(actor.id||0)*.17);
  if(part.name==='head'&&d!==3&&d!==4&&d!==5){
   const front=d===0||d===1||d===7,eyes=front?[-2.4,2.4]:[d===2?-3:3];
   for(const ex of eyes){const pEye=projectPoint(point(p.head,ex*.80,3.5,1.2),d);
    c.fillStyle=pal.outline;c.fillRect(Math.round(pEye.x)-1,Math.round(pEye.y)-1,3,3);
    c.fillStyle=pal.energy;c.fillRect(Math.round(pEye.x),Math.round(pEye.y),1,1);
   }
  }
 }
 return Object.fromEntries(Object.entries(p).map(([k,v])=>[k,projectPoint(v,d)]));
}
