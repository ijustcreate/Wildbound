import {facingIndex,projectPoint,poseAt} from './player-motion.mjs';
import {pixelPolygon,pixelLine,pixelVolume} from './pixel-shapes.mjs';
const clamp=(v)=>Math.max(0,Math.min(1,v));
const palette={body:'#927d55',shade:'#554b38',light:'#c0aa74',face:'#b09a69',eye:'#1d221b',outline:'#332e27',horn:'#e7d6a8',frill:'#8e6548',frillShade:'#604737',frillLight:'#c18e5e',belly:'#b7a07b'};
const shape={bodyWidth:11,bodyLength:16,bodyHeight:10,headRadius:6,legWidth:4,frillWidth:12,hornLength:12};
const joint=(parent,x,y,z)=>({parent,position:[x,y,z]});
const base={pelvis:joint('',0,-7,18),chest:joint('pelvis',0,6,19),neck:joint('chest',0,13,19),head:joint('neck',0,18,19),muzzle:joint('head',0,24,16),frill:joint('head',0,12,25),frillL:joint('frill',-11,12,25),frillR:joint('frill',11,12,25),eyeL:joint('head',-4.8,19,21),eyeR:joint('head',4.8,19,21),hornL:joint('head',-5,20,24),hornR:joint('head',5,20,24),hornTip:joint('muzzle',0,27,22),tailBase:joint('pelvis',0,-17,19),tailMid:joint('tailBase',0,-25,16),tailTip:joint('tailMid',0,-35,11)};
for(const [k,s] of [['L',-1],['R',1]]){base['shoulder'+k]=joint('chest',s*8,7,18);base['elbow'+k]=joint('shoulder'+k,s*9,5,9);base['frontPaw'+k]=joint('elbow'+k,s*9,7,1.8);base['hip'+k]=joint('pelvis',s*7,-11,18);base['knee'+k]=joint('hip'+k,s*9,-8,9);base['rearPaw'+k]=joint('knee'+k,s*8.5,-12,1.8);}
function legFrame(t,stride,lift){t=((t%1)+1)%1;return t<.63?[(.5-t/.63)*stride,0]:[(-.5+(t-.63)/.37)*stride,Math.sin((t-.63)/.37*Math.PI)*lift];}
const headBones=['neck','head','muzzle','frill','frillL','frillR','eyeL','eyeR','hornL','hornR','hornTip'];
export function triceratopsPoseDelta(action,t){
 const gait=action==='walk'||action==='run'||action==='charge'||action==='heavy-walk',run=action==='run'||action==='charge',stride=run?12:7;
 const deltas=Object.fromEntries(Object.keys(base).map(k=>[k,[0,0,0]]));
 const breath=gait?Math.sin(t*4*Math.PI)*.7:Math.sin(t*2*Math.PI)*.38;
 for(const k of ['pelvis','chest','neck','head','tailBase','tailMid','tailTip','shoulderL','shoulderR','hipL','hipR',...headBones])deltas[k]=[0,0,breath];
 if(gait){
  for(const [k,offset] of [['L',0],['R',.5]]){
   for(const [part,root,mid,extra] of [['frontPaw','shoulder','elbow',0],['rearPaw','hip','knee',.72]]){
    const [y,z]=legFrame(t+offset+extra,stride,run?3:2);deltas[part+k]=[0,y,z];deltas[mid+k]=[0,y*.48,z*.45+breath*.5];deltas[root+k]=[0,0,breath];
   }
  }
  deltas.tailMid=[Math.sin(t*2*Math.PI-1)*1.2,0,breath];deltas.tailTip=[Math.sin(t*2*Math.PI-1.6)*2.8,0,breath];
 }
 let pitch=action==='warn'?-.43*clamp(t):action==='charge'?-.43:action==='impact'||action==='headbutt'||action==='attack'?-.43+.96*Math.sin(Math.PI*clamp(t)):action==='recover'?.23*(1-t):0;
 if(action==='hurt')pitch=-.14*Math.sin(t*Math.PI);
 if(action==='call-for-parent')pitch=.2*Math.sin(t*Math.PI);
 for(const k of headBones){const [x,y,z]=base[k].position,dy=y-10,dz=z-19,co=Math.cos(pitch),si=Math.sin(pitch);deltas[k]=[0,dy*co-dz*si-dy,dy*si+dz*co-dz+breath];}
 if(action==='death'){for(const k of Object.keys(base)){const v=base[k].position;deltas[k]=[v[2]*t*.22,0,-Math.min(v[2]-1,15*t)];}}
 return deltas;
}
export function defaultTriceratopsNative(){
 const m={version:1,artGeneration:2,nativeTriceratops:1,type:'triceratops',name:'Jammer / Triceratops (original native rig)',palette:{...palette},shape:{...shape},joints:structuredClone(base),visibility:Object.fromEntries(Object.keys(base).map(k=>[k,Array(8).fill(true)])),clips:{}};
 for(const action of ['idle','walk','run','heavy-walk','warn','charge','headbutt','attack','impact','recover','hurt','death','call-for-parent']){
  const loop=['idle','walk','run','heavy-walk','charge'].includes(action),length=16;
  m.clips[action]={fps:action==='idle'?8:16,length,loop,keys:Array.from({length},(_,frame)=>({frame,joints:triceratopsPoseDelta(action,frame/(loop?length:length-1))}))};
 }
 return m;
}
export function defaultBabyTriceratopsNative(){
 const m=defaultTriceratopsNative(),scale=.61;m.type='baby_triceratops';m.name='Tiny Direhorn / juvenile native Triceratops';m.visualScale=scale;
 Object.assign(m.palette,{body:'#8b9975',shade:'#4d624f',light:'#bcc5a1',face:'#a1b290',frill:'#889b72',frillShade:'#576b51',frillLight:'#adbc8b',belly:'#b6bf9c'});
 for(const joint of Object.values(m.joints))joint.position=joint.position.map(x=>x*scale);
 for(const clip of Object.values(m.clips))for(const key of clip.keys)for(const [name,v]of Object.entries(key.joints))key.joints[name]=v.map(x=>x*scale);
 m.clips['quick-walk']=structuredClone(m.clips.walk);m.clips['short-charge']=structuredClone(m.clips.run);
 return m;
}
export function triceratopsVisual(a){
 if(a.kind==='baby_triceratops'&&a.wildlifeBehaviorPhase==='warning')return {action:'call-for-parent',t:clamp(1-(a.wildlifeBehaviorTime||0)/.28)};
 const phase=a.controlledAttack?.nativeUnit==='triceratops'?a.controlledAttack.phase:a.wildlifeBehaviorPhase;
 const time=a.controlledAttack?.nativeUnit==='triceratops'?a.controlledAttack.timer:a.wildlifeBehaviorTime;
 if(a.hp<=0)return {action:'death',t:clamp((a.deathTimer||.15)/.45)};
 if(phase==='windup')return {action:'warn',t:clamp(1-time/.72)};
 if(phase==='charge'||phase==='pounce')return {action:'charge',t:0};
 if(phase==='impact')return {action:'impact',t:clamp(1-time/.25)};
 if(phase==='recover')return {action:'recover',t:clamp(1-time/.9)};
 if(a.flash>0||a.hit>0)return {action:'hurt',t:.5};
 const explicit=a.animationAction;
 if(['warn','impact','headbutt','attack','recover'].includes(explicit))return {action:explicit,t:Number.isFinite(a.poseTime)?a.poseTime:.5};
 return {action:a.moving?(a.walking?'walk':'run'):'idle',t:null};
}
const poly=(c,points,color)=>pixelPolygon(c,points,color);
const line=(c,a,b,color,w)=>pixelLine(c,a,b,color,w);
const shift=(p,x,y)=>({x:p.x+x,y:p.y+y});
function segment(c,a,b,wa,wb,pal){
 const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,rx=-dy/n,ry=dx/n;
 const pair=(p,w)=>[shift(p,rx*w,ry*w),shift(p,-rx*w,-ry*w)];
 const [a1,a2]=pair(a,wa),[b1,b2]=pair(b,wb);poly(c,[a1,b1,b2,a2],pal.outline);
 const [u,v]=pair(a,Math.max(.5,wa-1)),[s,t]=pair(b,Math.max(.5,wb-1));poly(c,[u,s,t,v],pal.body);poly(c,[u,s,b,a],pal.light);
}
let juvenileSurface;
export function drawTriceratopsNative(c,a,time,m,supplied=null){
 const v=triceratopsVisual(a),clip=m.clips[v.action]||m.clips.idle;
 const stride=(v.action==='walk'||v.action==='heavy-walk'?7:12)*(m.visualScale||1);
 const frame=Number.isFinite(a.playerFrame)?a.playerFrame:v.action==='charge'||a.moving?(a.step||0)/(stride*.13/.63)*clip.length:v.t!=null?v.t*(clip.length-1):time*clip.fps;
 const originalPose=supplied||poseAt(m,v.action,frame),size=m.visualScale||1,q=size===1?originalPose:Object.fromEntries(Object.entries(originalPose).map(([k,v])=>[k,v.map(x=>x/size)])),d=facingIndex(a.faceX,a.faceY),P=Object.fromEntries(Object.entries(q).map(([k,v])=>[k,projectPoint(v,d)])),pal=m.palette,jobs=[];
 const target=c;if(size!==1){juvenileSurface??=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(112,112):typeof document!=='undefined'?document.createElement('canvas'):null;if(juvenileSurface){if(juvenileSurface.width!==112||juvenileSurface.height!==112){juvenileSurface.width=112;juvenileSurface.height=112;}c=juvenileSurface.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,112,112);c.imageSmoothingEnabled=false;c.translate(56,56);}}
 const near=s=>s*Math.sin(d*Math.PI/4)>0,face=Math.cos(d*Math.PI/4),volume=(id,k,rx,ry,rz,colors=pal,depth=P[k].depth)=>jobs.push({id,depth,draw:()=>pixelVolume(c,q[k],rx,ry,rz,d,colors)});
 const hide=(v)=>v.map((x,i)=>x-q.head[i]);const headDir=hide(q.muzzle),pitch=Math.atan2(headDir[2],headDir[1])-Math.atan2(-3,6),co=Math.cos(pitch),si=Math.sin(pitch);
 const attach=(x,y,z)=>projectPoint([q.head[0]+x,q.head[1]+y*co-z*si,q.head[2]+y*si+z*co],d);
 const frillOutline=[[-11,-4,2],[-13,-5,8],[-11,-6,13],[-6,-7,17],[0,-7,18],[6,-7,17],[11,-6,13],[13,-5,8],[11,-4,2],[5,-3,-3],[-5,-3,-3]];
 jobs.push({depth:P.tailBase.depth-2,draw(){segment(c,P.tailBase,P.tailMid,6,3,pal);segment(c,P.tailMid,P.tailTip,3,.8,pal);}});
 for(const [k,s]of [['L',-1],['R',1]]){
  for(const [root,mid,foot,wide] of [['shoulder','elbow','frontPaw',5.2],['hip','knee','rearPaw',5.6]]){
   const x=P[root+k],y=P[mid+k],f=P[foot+k];jobs.push({depth:near(s)?Math.max(P.chest.depth,P.pelvis.depth)+2:Math.min(P.chest.depth,P.pelvis.depth)-3,draw(){segment(c,x,y,wide,3.6,pal);segment(c,y,f,3.6,3.1,{...pal,body:pal.shade,light:pal.body});pixelVolume(c,q[mid+k],3.6,3.6,4,d,pal);const pts=[[-4,-2],[3,-2],[4,1],[3,3],[-4,3],[-5,1]].map(([x,y])=>shift(f,x,y));poly(c,pts,pal.outline);poly(c,[shift(f,-3,-1),shift(f,3,-1),shift(f,3,1),shift(f,-3,2)],pal.shade);for(let x=-2;x<=2;x+=2)line(c,shift(f,x,1),shift(f,x,2),pal.belly,1);}});
  }
 }
 // Elongated rib cage, shoulder and rump overlap into one continuous mass.
 volume('belly','pelvis',10,13,9,{...pal,body:pal.belly,light:pal.light},P.pelvis.depth-.3);
 volume('rib cage','pelvis',11,15,10,pal,P.pelvis.depth);
 volume('shoulder','chest',10,13,10,pal,P.chest.depth);
 volume('neck','neck',7.5,8.5,7,pal,P.neck.depth);
 const rear=face<-.25,frillDepth=P.head.depth+(rear?2.3:-2.4);
 jobs.push({depth:frillDepth,draw(){
  const fp=frillOutline.map(x=>attach(...x));poly(c,fp,pal.outline);
  const inside=frillOutline.map(([x,y,z])=>attach(x*.89,y,z*.88));poly(c,inside,pal.frillShade);
  const fan=frillOutline.slice(0,9).map(([x,y,z])=>attach(x*.78,y,z*.84));poly(c,[attach(0,-3,1),...fan],rear?pal.body:pal.frill);
  for(let i=0;i<9;i+=2){const edge=inside[i];line(c,attach(0,-3,2),edge,rear?pal.shade:pal.frillLight,1);}
  for(let i=0;i<8;i++)line(c,fp[i],fp[i+1],rear?pal.shade:pal.frillLight,1.5);
 }});
 volume('cranium','head',6.6,8,6.8,{...pal,body:pal.face},P.head.depth);
 volume('beak and muzzle','muzzle',4.3,5.3,3.9,{...pal,body:pal.face,shade:pal.shade},P.muzzle.depth+.1);
 if(!rear){
  jobs.push({depth:P.muzzle.depth+1,draw(){const b=P.muzzle;line(c,shift(b,-2,1),shift(b,2,2),pal.outline,1.3);const tip=attach(0,11,-6);poly(c,[shift(tip,-2,-1),shift(tip,2,-1),shift(tip,0,2)],pal.shade);}});
  for(const [k,s]of [['L',-1],['R',1]]){
   if(face>.45||near(s)){const e=P['eye'+k];jobs.push({depth:e.depth+.7,draw(){c.fillStyle=pal.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,2);c.fillStyle='#e8ba60';c.fillRect(Math.round(e.x),Math.round(e.y)-1,1,1);}});}
   const root=P['horn'+k],tip=attach(s*5.8,15,5.6);jobs.push({depth:root.depth+(near(s)?2:0),draw(){segment(c,root,tip,2.8,.45,{...pal,body:pal.horn,shade:'#ab9368',light:'#fff2cb'});}});
  }
  jobs.push({depth:P.hornTip.depth+2,draw(){segment(c,attach(0,7,0),attach(0,13,3.4),2.1,.35,{...pal,body:pal.horn,light:'#fff2cb'});}});
 }
 c.save();if(size!==1&&c===target)c.scale(size,size);jobs.sort((a,b)=>a.depth-b.depth).forEach(j=>j.draw());c.restore();if(c!==target){target.save();target.imageSmoothingEnabled=false;const edge=Math.round(112*size),half=Math.round(edge/2);target.drawImage(juvenileSurface,-half,-half,edge,edge);target.restore();}return originalPose;
}
