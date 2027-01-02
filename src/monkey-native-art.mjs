import {projectPoint} from './player-motion.mjs';
import {pixelVolume,pixelLine} from './pixel-shapes.mjs';
const clamp=v=>Math.max(0,Math.min(1,v)),TAU=Math.PI*2,sideSign=s=>s==='L'?-1:1;
const add=(v,x,y,z)=>[v[0]+x,v[1]+y,v[2]+z];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function monkeyPose(raw,actor,time,model,action,frame){
 // True ground-contact cycle: planted travel, lifted swing and rear toe-off.
 // Stock original is an absolute-position rig; anchors follow one coherent
 // pelvis rather than inheriting independent bob deltas.
 if(actor.rigOverride||actor.hp<=0||actor.dead)return raw;
 const p={...raw},air=actor.jumpHeight>0,move=(action==='walk'||action==='run'||actor.moving&&action==='idle')&&!air;
 const controlled=actor.controlledAttack,phase=actor.speciesCombat?.phase||controlled?.phase;
 const progress=actor.speciesCombat?clamp(1-actor.speciesCombat.remaining/Math.max(.01,actor.speciesCombat.duration)):controlled?.phase==='windup'?clamp(1-controlled.timer/Math.max(.01,controlled.windup||.16)):controlled?.phase==='strike'?.52+.48*clamp(1-controlled.timer/.12):controlled?.phase==='recover'?clamp(1-controlled.timer/.24):clamp(Number.isFinite(actor.poseTime)?actor.poseTime:frame/7);
 const kind=action==='throw'?'throw':phase==='windup'||action==='windup'?'windup':phase==='active'||phase==='strike'||action==='punch'||action==='attack'&&phase!=='recover'?'punch':phase==='recover'?'recover':action;
 const moving=move&&!['windup','punch','throw','hurt','recover','snared'].includes(kind);
 const explicit=Number.isFinite(actor.playerFrame)||Number.isFinite(actor.poseTime);
 const t=moving?(explicit?frame/8:(actor.step||0)/(.13*(actor.walking?8.2:10.2)/.62)):0;
 const a=t*TAU,bob=moving?.5*Math.cos(a*2):Math.sin(time*2.3+(Number(actor.id)||0))*.22;
 const anticipation=kind==='windup'?progress:0,hit=kind==='punch'?Math.sin(Math.PI*progress):0,throwing=kind==='throw';
 const crouch=anticipation*2.3+hit*.8+(air?1.4:0),lean=moving?1.25:hit*3.2-anticipation*.5;
 const sway=moving?.36*Math.sin(a):0;
 const pelvis=[sway,-1,13+bob-crouch],chest=add(pelvis,0,3+lean,8),head=add(chest,0,3.7,7.4);
 Object.assign(p,{pelvis,chest,head,muzzle:add(head,0,4.8,-1),eyeL:add(head,-2.2,4.1,.9),eyeR:add(head,2.2,4.1,.9),earL:add(head,-5.2,.2,0),earR:add(head,5.2,.2,0)});
 for(const side of ['L','R']){
  const s=sideSign(side),u=((t+(s===1?.5:0))%1+1)%1,stance=u<.62,v=stance?0:(u-.62)/.38,e=v*v*(3-2*v);
  const stride=actor.walking?8.2:10.2,forward=moving?(stance?stride*(.5-u/.62):stride*(-.5+e)):0;
  const lift=moving&&!stance?Math.sin(Math.PI*v)*(actor.walking?2.8:4):0;
  const root=add(pelvis,s*3.4,-.3,-1.6);
  const foot=[s*3.9,pelvis[1]+forward+(air?2.5:0),1+lift+(air?4:0)];
  const knee=[s*4.35+sway*.4,(root[1]+foot[1])*.5+2.7,(root[2]+foot[2])*.5+1.4];
  const shoulder=add(chest,s*5.1,0,.5),armSwing=moving?-forward*.77:0;
  let hand=add(shoulder,s*1.7,2.1+armSwing,-14+(moving?lift*.37:0)+(air?5:0));
  if(throwing&&side==='R')hand=add(shoulder,0,2+hit*4+Math.sin(progress*Math.PI)*14-5,(1-progress)*17-3);
  else if(kind==='windup')hand=add(shoulder,s*.5,1.6+anticipation*3,-13+anticipation*9);
  else if(kind==='punch'&&(side==='R'||actor.speciesCombat?.index%2===1&&side==='L'))hand=add(shoulder,-s*.5,3+hit*12,-9+hit*5);
  const elbow=[(shoulder[0]+hand[0])*.5+s*.8,(shoulder[1]+hand[1])*.5-1.8,(shoulder[2]+hand[2])*.5];
  Object.assign(p,{['hip'+side]:root,['knee'+side]:knee,['foot'+side]:foot,['shoulder'+side]:shoulder,['elbow'+side]:elbow,['hand'+side]:hand});
 }
 const sw=moving?Math.sin(a-.8)*3:Math.sin(time*2+(Number(actor.id)||0))*.85;
 p.tailBase=add(pelvis,0,-4,.2);
 p.tailMid=add(pelvis,sw*.6,-13,2.4+(air?2:0));
 p.tailTip=add(pelvis,sw+2,-18,10.4+(air?1.6:0)+(moving?Math.sin(a-1.5)*1.1:0));
 return p;
}
export function monkeyTailPoints(p){
 const root=p.tailBase,mid=p.tailMid,tip=p.tailTip,control=add(mid,0,-4,-1),points=[];
 for(let i=0;i<=12;i++){const t=i/12,u=1-t;points.push(root.map((v,j)=>u**3*v+3*u*u*t*mid[j]+3*u*t*t*control[j]+t**3*tip[j]));}
 return points;
}
export function drawNativeMonkey(c,a,time,model,pose,d,action,frame,supplied=false){
 const p=supplied?pose:monkeyPose(pose,a,time,model,action,frame),pal=model.palette,parts=[],q=v=>projectPoint(v,d),visible=n=>model.visibility[n]?.[d]!==false;
 const facePal={...pal,body:pal.face,shade:pal.detail,light:'#f5cc94'},dark={...pal,body:pal.shade,shade:pal.outline,light:pal.body};
 const volume=(v,rx,ry,rz,palette=pal,bias=0)=>{parts.push([q(v).depth+bias,()=>pixelVolume(c,v,rx,ry,rz,d,palette)]);};
 const segment=(v,w,width,color=pal.body,bias=0)=>{const u=q(v),z=q(w);parts.push([(u.depth+z.depth)*.5+bias,()=>{pixelLine(c,u,z,pal.outline,width+1.4);pixelLine(c,u,z,color,width);if(width>=3)pixelLine(c,{x:u.x-.5,y:u.y-.6},{x:z.x-.5,y:z.y-.6},pal.light,1);}]);};
 const tail=monkeyTailPoints(p);
 // Paint each anatomical chain as one connected silhouette before its
 // material pass. Outlines are not re-drawn at every internal joint.
 const chain=(pts,widths,colors,bias=0,depth=null)=>{
  const joints=pts.map(q);
  parts.push([depth??(joints.reduce((n,v)=>n+v.depth,0)/joints.length+bias),()=>{
   for(let i=1;i<joints.length;i++)pixelLine(c,joints[i-1],joints[i],pal.outline,widths[i-1]+1.2);
   for(let i=1;i<joints.length;i++)pixelLine(c,joints[i-1],joints[i],colors[i-1],widths[i-1]);
  }]);
 };
 const torsoDepth=(q(p.pelvis).depth+q(p.chest).depth)*.5;
 chain(tail,tail.slice(1).map((_,i)=>2.7-1.05*(i+1)/tail.length),tail.slice(1).map(()=>pal.body),0,Math.min(q(p.tailBase).depth,torsoDepth)-.7);
 const connected={...pal,outline:pal.shade},joined={...pal,outline:pal.body};
 for(const side of ['L','R']){
  const h=p['hip'+side],k=p['knee'+side],f=p['foot'+side],s=p['shoulder'+side],e=p['elbow'+side],hand=p['hand'+side];
  // Root lies in torso; a far limb must never put a dark border across the body.
  const far=sideSign(side)*Math.sin(d*Math.PI/4)<-.08;
  const legDepth=far?Math.min(q(h).depth,torsoDepth)-.4:Math.max(q(h).depth,q(k).depth)+.12;
  const armDepth=far?Math.min(q(s).depth,torsoDepth)-.4:Math.max(q(s).depth,q(e).depth)+.12;
  volume(h,2.6,2.8,3.4,connected,far?-.5:0);
  chain([h,k,f],[3.4,2.8],[pal.body,pal.body],0,legDepth);volume(f,2.1,3.0,1.4,facePal,.2);
  volume(s,2.7,2.6,3.0,connected,far?-.5:0);
  chain([s,e,hand],[3.6,2.8],[pal.body,pal.body],0,armDepth);volume(hand,2.0,1.8,2.1,facePal,.2);
 }
 volume(p.pelvis,5.0,4.0,5.0,connected);
 volume(mix(p.pelvis,p.chest,.52),5.4,4.3,6.4,joined);
 volume(p.chest,5.8,4.0,5.1,connected);
 volume(add(p.chest,0,3,-1.7),4.0,2.0,5.0,{...facePal,outline:facePal.shade},.1);
 // Head silhouette is a single shaded cranial volume, facial patch forward.
 volume(add(p.head,0,-.4,-1.1),2.9,2.9,4.2);
 for(const side of ['L','R'])if(visible('ear'+side)){const ear=p['ear'+side];volume(ear,2.25,1.5,2.6,dark);volume(add(ear,sideSign(side)*.6,.45,0),1.4,1.0,1.6,facePal,.08);}
 volume(p.head,5.7,4.7,5.4);
 const forward=Math.cos(d*Math.PI/4);
 if(forward>-.45){
  volume(add(p.head,0,3.15,.2),4.3,2.4,3.65,facePal);
  volume(p.muzzle,3.1,2.25,1.9,facePal,.12);
  const nose=add(p.muzzle,0,1.75,.55);volume(nose,1.35,.8,.65,dark,.2);
  for(const side of ['L','R']){
   if(!visible('eye'+side))continue;const v=add(p['eye'+side],0,.7,0),eye=q(v);
   parts.push([eye.depth+1.1,()=>{c.fillStyle=pal.outline;c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,3,2);c.fillStyle=a.nightWildEyes?'#f5df81':'#f9e9cb';c.fillRect(Math.round(eye.x),Math.round(eye.y)-1,1,1);}]);
  }
  const lip=q(add(p.muzzle,0,1.75,-.9));parts.push([lip.depth+.3,()=>{c.fillStyle=pal.shade;c.fillRect(Math.round(lip.x)-1,Math.round(lip.y),3,1);}]);
 }
 if(action==='throw'&&frame<3){
  const hand=q(p.handR);parts.push([hand.depth+1,()=>pixelLine(c,{x:hand.x-2,y:hand.y-2},{x:hand.x+2,y:hand.y-3},'#edd66b',2)]);
 }
 parts.sort((a,b)=>a[0]-b[0]);for(const [,draw]of parts)draw();
 return Object.fromEntries(Object.entries(p).map(([n,v])=>[n,q(v)]));
}
