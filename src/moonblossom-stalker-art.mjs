// Original native articulated wall-stalker. No imported mesh, skin, texture,
// source skeleton or source animation. One model-space rig, eight native views.
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

export const MOONBLOSSOM_STALKER_KIND='moonblossom_stalker';
export const MOONBLOSSOM_STALKER_SIZE=52;
export const STALKER_ART_PHASES=Object.freeze(['idle','stalk','run','telegraph','claw','lunge','hit','death','emerge','climb','retreat','hidden']);
const TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const V=(x=0,y=0,z=0)=>[x,y,z],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1));
const BODY={outline:'#211b2d',deep:'#433246',shadow:'#705866',base:'#a18b89',light:'#c6aca0',pale:'#e0c5ad'};
const CALYX={outline:'#29192f',deep:'#56283f',shadow:'#92536e',base:'#c58395',light:'#e5aeb1',pale:'#ffe1c4'};
const CLAW={outline:'#241e2d',deep:'#4b3d4a',shadow:'#736678',base:'#a19a9b',light:'#cbbdb7',pale:'#f0d8bd'};
const REAR={outline:BODY.outline,deep:'#594747',shadow:'#826b60',base:'#ad927a',light:'#d4b69a',pale:'#e2c5a7'};
const MOUTH=['#26132e','#492242','#76334f','#b15b74','#e5a1a1','#f6d7bb'];

// Exact length-constrained, editable native rig. IK chooses bend direction in
// a continuous 3D chain; no frame atlas, no horizontal donor root motion.
function twoBone(root,target,a,b,bend){
 let delta=sub(target,root),dist=clamp(norm(delta),Math.abs(a-b)+.01,a+b-.01);
 let n=unit(delta);if(norm(n)<.01)n=[0,0,-1];
 const end=add(root,mul(n,dist)),along=(a*a-b*b+dist*dist)/(2*dist),out=Math.sqrt(Math.max(0,a*a-along*along));
 let axis=unit(sub(bend,mul(n,dot(bend,n))));if(norm(axis)<.001)axis=unit(sub([1,0,0],mul(n,n[0])));
 return {root,mid:add(add(root,mul(n,along)),mul(axis,out)),end};
}
const cycles={idle:2.6,stalk:1.13,run:.62};
function phaseFor(a){
 const phase=a.stalkerPhase||a.animationAction||a.state;
 if(a.hp<=0||phase==='death'||phase==='dead')return 'death';
 if(a.flash>0&&!['emerge','climb','retreat','hidden'].includes(phase))return 'hit';
 if(['run','stalk','idle'].includes(phase)&&a.moving===false)return 'idle';
 // The lab and controlled movement supply an explicit gait. Autonomous
 // stalking/retreat phases still select their native locomotion themselves.
 if(a.moving&&['idle','stalk','run'].includes(phase)){
  if(a.movementGait==='walk')return 'stalk';
  if(a.movementGait==='run')return 'run';
 }
 if(STALKER_ART_PHASES.includes(phase))return phase;
 if(a.moving)return a.stalkerFleeing?'run':'stalk';
 return 'idle';
}
const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
const attackSide=a=>a.stalkerAttackSide===-1||a.stalkerAttackSide==null&&Math.floor(finite(a.stalkerStrikeCount))%2===1?-1:1;
function normalized(a,phase){
 if(Number.isFinite(a.stalkerProgress))return clamp(a.stalkerProgress);
 if(phase==='hit'&&a.stalkerPhase!=='hit')return clamp(1-finite(a.flash,0)/.22);
 const fallback={telegraph:.6,claw:.55,lunge:.65,hit:.28,death:1.1,emerge:.4,climb:.75,retreat:1.15}[phase]||1;
 return clamp(finite(a.stalkerAge,phase==='death'?fallback:0)/Math.max(.01,finite(a.stalkerDuration,fallback)));
}
function motion(phase,u,cycle,side=1,move="claw"){
 let pelvis=29,lean=5.4,torso=16.9,bob=0,headPitch=1.2,maw=.2,armOut=0,armForward=0,armLift=0,
 stride=0,footLift=0,claw=0,lunge=0,fall=0,roll=0,climb=0,hit=0;
 const s=Math.sin(cycle),v=Math.cos(cycle);
 if(phase==='idle'){bob=s*.46;lean+=s*.34;maw=.20+.09*Math.sin(cycle*.5);}
 if(phase==='stalk'||phase==='run'){
  const running=phase==='run';stride=running?10:6.6;footLift=running?6.4:3.7;
  bob=(1-Math.cos(2*cycle))*(running?1.4:.8);pelvis-=running?2.1:1.4;lean+=running?6:2.2;
  armForward=running?3.2:1;maw=running?.48:.26;headPitch=running?2.7:1.4;
  // Quadrupedal sprint: hips remain over hind paws, thorax tips into the
  // run and front claws become weight-bearing instead of piston swings.
  if(running){pelvis=23;lean=20.5;torso=-1.4;bob=(1-Math.cos(2*cycle))*.8;headPitch=4.2;maw=.32;}
 }
 if(phase==='telegraph'){
  const v=smooth(u);
  if(move==='lunge'){pelvis-=7*v;lean-=7.8*v;armOut=5*v;armLift=9*v;armForward=-5*v;maw=.24+.76*v;headPitch=-8.5*v;}
  else{pelvis-=2.5*v;lean-=3.8*v;armOut=7*v;armLift=19*v;armForward=-4*v;maw=.24+.22*v;headPitch=-1.5*v;claw=-.78*v;}
 }
 if(phase==='claw'){
  const strike=smooth(clamp(u/.42)),rel=smooth(clamp((u-.42)/.58));claw=mix(-.72,1,strike)*(1-rel);pelvis-=2*Math.sin(u*Math.PI);lean+=8*strike*(1-rel);
  armOut=8*(1-rel);armForward=5*strike*(1-rel);armLift=8*(1-rel);maw=.95-.43*rel;headPitch=2*strike;
 }
 if(phase==='lunge'){
  const anticipation=1-smooth(clamp(u/.22)),thrust=smooth(clamp(u/.36)),release=smooth(clamp((u-.36)/.64)),leap=Math.sin(Math.PI*clamp((u-.12)/.86));
  lunge=Math.max(0,leap);pelvis-=7*anticipation;lean+=13*thrust*(1-release);armOut=3+4*lunge;
  armForward=5*lunge;armLift=5*lunge;maw=u<.36?1-.8*smooth(clamp((u-.25)/.11)):.2+.42*release;headPitch=-8*anticipation+11*thrust*(1-release);bob=3*lunge;
 }
 if(phase==='hit'){
  hit=Math.sin(u*Math.PI);pelvis-=4*hit;lean-=8*hit;armOut=4*hit;armForward=-5*hit;armLift=7*hit;maw=.35+.25*hit;roll=-.14*side*hit;
 }
 if(phase==='death'){
  fall=smooth(u);pelvis-=8*fall;lean+=7*fall;armOut=10*fall;armForward=8*fall;maw=.45-.26*fall;headPitch=5*fall;roll=side*(Math.PI*.46)*fall;
 }
 if(['emerge','climb','retreat'].includes(phase)){
  climb=phase==='emerge'?smooth(u):phase==='climb'?1-smooth(u):smooth(u);
  const march=phase==='climb'?Math.sin(u*TAU*1.3):Math.sin(u*Math.PI);
  pelvis-=9*climb;lean+=3*climb;armOut=6*climb;armForward=12*climb;armLift=43*climb;
  stride=5*climb;footLift=6*climb;bob=2*climb*Math.abs(march);maw=.28+.45*climb;headPitch=1.1+2*climb;
 }
 return {pelvis,lean,torso,bob,headPitch,maw:clamp(maw),armOut,armForward,armLift,stride,footLift,claw,lunge,fall,roll,climb,hit,phase,u,cycle,side};
}
function makePose(phase,u,cycle,side=1,move='claw'){
 const m=motion(phase,u,cycle,side,move),pelvis=V(0,0,m.pelvis+m.bob),waist=V(0,m.lean*.3,pelvis[2]+6.4);
 const sprint=phase==='run';
 const chest=V(0,m.lean,pelvis[2]+m.torso),neck=V(0,m.lean+(sprint?4.2:2),chest[2]+(sprint?1.6:4));
 const head=V(0,m.lean+3.4+m.headPitch,neck[2]+(sprint?2.2:5.9)),legs=[],arms=[];
 if(sprint){waist[1]=m.lean*.43;waist[2]=pelvis[2]-1.1;}
 for(const s of [-1,1]){
  const ph=((cycle/TAU+(s>0?.5:0))%1+1)%1,walking=m.phase==='run'||m.phase==='stalk',stance=walking?(m.phase==='run'?.52:.62):.5;
  const u=clamp((ph-stance)/(1-stance)),swing=walking?(ph<stance?0:Math.sin(Math.PI*u)):Math.sin(cycle+(s>0?Math.PI:0)),lift=Math.max(0,swing)*m.footLift;
  const hip=add(pelvis,V(s*4.7,0,-.7));
  // During stance the planted foot travels backward relative to the root;
  // only the lifted recovery travels forward. No reverse walking cycle.
  const stridePos=walking?(ph<stance?1-2*ph/stance:-1+2*smooth(u)):Math.cos(cycle+(s>0?Math.PI:0));
  const footX=s*(6.3+m.fall*4+m.climb*1.6),footY=stridePos*m.stride+m.lunge*(s>0?-7:2)+m.fall*4;
  const ankle=V(footX,footY,3.2+lift+(m.lunge?m.bob*.65:0));
  const leg=twoBone(hip,ankle,15.2,15.9,V(s*.28,1,-.13));
  leg.foot=add(leg.end,V(s*.6,4.3,-2.3));leg.side=s;legs.push(leg);
  const shoulder=add(chest,V(s*8.2,-.1,1.15)),swingArm=(m.phase==='run'||m.phase==='stalk')?-swing*(m.phase==='run'?8:4.2):0;
  const isStrike=s===side,attack=m.claw>0&&isStrike?m.claw:0,wind=m.claw<0&&isStrike?-m.claw:0;
  const climbingRaise=m.climb*(s>0?Math.sin(cycle):Math.cos(cycle))*5;
  const hand=V(s*(11.4+m.armOut+(isStrike?wind*5:0)-attack*3),m.lean+2.4+m.armForward+swingArm+attack*21-wind*7,
   chest[2]-27.8+m.armLift+attack*17+wind*9+climbingRaise);
  if(sprint){
   // Opposite hind/fore diagonal pairs: stance moves backward, only
   // swing recovers forward. Keep wrist/toe above the same ground plane.
   const p=(ph+.5)%1,t=clamp((p-.54)/.46);
   hand[0]=s*9.0;hand[1]=m.lean+3+(p<.54?1-2*p/.54:-1+2*smooth(t))*10.5;
   hand[2]=3.2+(p<.54?0:Math.sin(Math.PI*t)*6.1);
  }
  const arm=twoBone(shoulder,hand,15.5,17.7,V(s*.5,-.9,.12));
  const fingerDirection=sprint?unit(V(s*.08,1,-.16)):unit(sub(arm.end,arm.mid)),reach=5.8+attack*2.3;
  arm.finger=add(arm.end,mul(fingerDirection,reach));arm.side=s;arm.handSpread=.8+Math.abs(m.claw)*.4;arms.push(arm);
 }
 // Collapse rotates the articulated whole around the pelvis with unchanged
 // limb lengths. Shift the final fallen pose to the ground plane.
 const all=[pelvis,waist,chest,neck,head,...legs.flatMap(z=>[z.root,z.mid,z.end,z.foot]),...arms.flatMap(z=>[z.root,z.mid,z.end,z.finger])];
 // Rotation is rigid. The subtle forward lean from fall acts on pelvis/head
 // coordinates before chain evaluation, not independent skull/limb scaling.
 const rigid=p=>{const a=m.roll,c=Math.cos(a),s=Math.sin(a);return [p[0]*c+p[2]*s,p[1],p[2]*c-p[0]*s];};
 const minZ=Math.min(...all.map(p=>rigid(p)[2]));const groundShift=m.fall?Math.max(0,-minZ+1):0;
 const transform=p=>{const q=rigid(p);return [q[0],q[1],q[2]+groundShift];};
 return {m,pelvis,waist,chest,neck,head,legs,arms,transform,points:Object.fromEntries([
 ['pelvis',pelvis],['waist',waist],['chest',chest],['neck',neck],['head',head],
 ...legs.flatMap((z,i)=>[['hip'+i,z.root],['knee'+i,z.mid],['ankle'+i,z.end],['foot'+i,z.foot]]),
 ...arms.flatMap((z,i)=>[['shoulder'+i,z.root],['elbow'+i,z.mid],['hand'+i,z.end],['claw'+i,z.finger]])
 ].map(([id,p])=>[id,transform(p)]))};
}
// Root travel controls gait speed and keeps footing stationary on terrain.
function stalkerCycle(actor,time,phase){
 if((phase==='stalk'||phase==='run')&&Number.isFinite(actor.step))return actor.step/(.13*(phase==='run'?54:47))*TAU;
 return finite(time)/cycles[phase]*TAU;
}
export function moonblossomStalkerPose(actor={},time=0){
 const phase=phaseFor(actor),u=normalized(actor,phase),side=attackSide(actor);
 const cycle=cycles[phase]?stalkerCycle(actor,time,phase):
  phase==='climb'||phase==='emerge'||phase==='retreat'?u*TAU*1.3:u*TAU;
 return makePose(phase,u,cycle,side,actor.stalkerMove||'claw');
}
export function moonblossomStalkerVisual(actor={},time=0){
 const phase=phaseFor(actor),u=normalized(actor,phase);
 if(phase==='hidden')return {visible:false,alpha:0,rise:0,cutoff:0,shadowAlpha:0};
 if(phase==='emerge')return {visible:true,alpha:.68+.32*smooth(u),rise:12*(1-u)+6,cutoff:-37+37*smooth(u),shadowAlpha:.12*u};
 if(phase==='climb')return {visible:true,alpha:1,rise:18*(1-smooth(u)),cutoff:4,shadowAlpha:smooth(u)};
 if(phase==='retreat')return {visible:true,alpha:1-.65*smooth(u),rise:22*smooth(u),cutoff:4-43*smooth(u),shadowAlpha:1-smooth(u)};
 if(phase==='death')return {visible:true,alpha:clamp(1-Math.max(0,finite(actor.stalkerAge,finite(actor.corpseAge,0))-1.1)/2.4),rise:0,cutoff:34,shadowAlpha:1};
 return {visible:true,alpha:1,rise:0,cutoff:30,shadowAlpha:phase==='lunge'?.7:1};
}
function disk(c,x,y,rx,ry,color){
 c.fillStyle=color;rx=Math.max(1,Math.round(rx));ry=Math.max(1,Math.round(ry));
 for(let row=-ry;row<=ry;row++){const n=Math.floor(rx*Math.sqrt(Math.max(0,1-row*row/((ry+.3)*(ry+.3)))));c.fillRect(Math.round(x)-n,Math.round(y)+row,n*2+1,1);}
}
function xy(p){return {x:p.x,y:p.y};}
function cap(c,a,b,ra,rb,color){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len;
 pixelPolygon(c,[{x:a.x+nx*ra,y:a.y+ny*ra},{x:b.x+nx*rb,y:b.y+ny*rb},{x:b.x-nx*rb,y:b.y-ny*rb},{x:a.x-nx*ra,y:a.y-ny*ra}],color);
}
function hull(points){
 const p=[...points].sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lower=[],upper=[];
 for(const q of p){while(lower.length>=2&&cross(lower.at(-2),lower.at(-1),q)<=0)lower.pop();lower.push(q);}
 for(const q of [...p].reverse()){while(upper.length>=2&&cross(upper.at(-2),upper.at(-1),q)<=0)upper.pop();upper.push(q);}return [...lower.slice(0,-1),...upper.slice(0,-1)];
}
function meshRings(P,sections,tilt=0){
 const pts=[];for(const [center,rx,ry] of sections)for(let k=0;k<10;k++){const a=k*TAU/10;pts.push(P(add(center,V(Math.cos(a)*rx,Math.sin(a)*ry*Math.cos(tilt),Math.sin(a)*ry*Math.sin(tilt)))));}return hull(pts);
}
function paintRig(c,pose,d){
 const {m,transform}=pose,proj=p=>projectPoint(transform(p),d),P=proj,entries=[],front=Math.cos(d*Math.PI/4);
 const layer=(p,run,bias=0)=>entries.push({depth:P(p).depth+bias,run});
 const poly=(pts,color)=>pixelPolygon(c,pts.map(P),color);
 const line=(a,b,col,w=1)=>pixelLine(c,P(a),P(b),col,w);
 function chain(z,leg,near){
  const a=P(z.root),b=P(z.mid),e=P(z.end),f=P(leg?z.foot:z.finger),shade=near?BODY.base:BODY.shadow,light=near?BODY.light:BODY.base;
  const widths=leg?[4.5,3.1,2.1]:[4.6,2.5,1.7];
  const [r0,r1,r2]=widths;
  // One continuous silhouette first; shared interior fills cover elbow/knee
  // seams, retaining strong contours only at outer edges.
  disk(c,a.x,a.y,r0+1,r0+1,BODY.outline);cap(c,a,b,r0+1,r1+1,BODY.outline);cap(c,b,e,r1+1,r2+1,BODY.outline);
  disk(c,b.x,b.y,r1+1,r1+1,BODY.outline);disk(c,e.x,e.y,r2+1,r2+1,BODY.outline);
  disk(c,a.x,a.y,r0,r0,shade);cap(c,a,b,r0,r1,shade);cap(c,b,e,r1,r2,shade);disk(c,b.x,b.y,r1,r1,shade);
  const offset=p=>({x:p.x-.72,y:p.y-.65});
  cap(c,offset(a),offset(b),Math.max(.8,r0*.53),Math.max(.7,r1*.48),light);
  cap(c,offset(b),offset(e),Math.max(.7,r1*.48),.55,light);
  // Restrained joint crease on the underside, not outline across the bend.
  pixelLine(c,{x:b.x+.4,y:b.y+.6},{x:b.x+1.6,y:b.y+1.7},BODY.deep,1);
  if(leg){
   const toe=proj(add(z.foot,V(0,1.4,-.5)));
   cap(c,e,f,2.5,3.2,BODY.outline);cap(c,e,f,1.8,2.5,shade);cap(c,f,toe,2.6,1.35,CLAW.shadow);
   pixelLine(c,{x:f.x-.8,y:f.y-.4},{x:toe.x-.7,y:toe.y-.5},CLAW.light,1.5);
   for(const off of [-1,1])pixelLine(c,{x:toe.x+off,y:toe.y},{x:toe.x+off*.7,y:toe.y+1},CLAW.deep,1);
  }else{
   const vv=unit(sub(z.finger,z.end)),side=V(z.side*.76,0,0),fan=z.handSpread;
   cap(c,e,f,2,1.35,CLAW.outline);cap(c,e,f,1.35,.9,near?CLAW.base:CLAW.shadow);
   for(let k=0;k<3;k++){
    const q=add(z.end,mul(vv,2.2)),tip=add(add(z.finger,mul(vv,2.2+(k===1?1.8:0))),mul(side,(k-1)*fan*1.9));
    const joint=add(q,mul(side,(k-1)*fan));line(joint,tip,CLAW.outline,1.55);
    const inside=add(tip,mul(vv,-1.0));line(joint,inside,near?CLAW.pale:CLAW.light,1);
   }
  }
 }
 // Leg far/near layering, independent arm depth; far hand can cross body.
 const nearSide=side=>P(V(side*8,0,0)).depth>-.01;
 for(const z of pose.legs)layer(mul(add(z.root,z.end),.5),()=>chain(z,true,nearSide(z.side)),-.5);
 for(const z of pose.arms)layer(mul(add(z.root,z.end),.5),()=>chain(z,false,nearSide(z.side)),.15);
 layer(pose.chest,()=>{
  const s=[ [add(pose.pelvis,V(0,0,-2)),5.9,4.0],[pose.pelvis,6.7,4.5],[pose.waist,5.7,3.4],[add(pose.chest,V(0,0,-4.7)),7.4,4.2],[pose.chest,9.1,4.5],[add(pose.chest,V(0,0,2.7)),7.9,3.8],[pose.neck,3.9,3.2] ];
  const tilt=m.phase==='run'?Math.PI*.40:0;const outer=meshRings(P,s.map(([q,a,b])=>[q,a+1,b+1]),tilt);pixelPolygon(c,outer,BODY.outline);pixelPolygon(c,meshRings(P,s,tilt),BODY.base);
  // Broad shadow plane toward underside/back of ribcage; keep a single
  // continuous silhouette instead of outlining individual muscle shapes.
  const side=front<-.3?-1:1;
  const bodyShade=[add(pose.pelvis,V(2,side*4.2,-1)),add(pose.pelvis,V(6,side*2.8,2)),add(pose.waist,V(4.8,side*3.3,0)),add(pose.chest,V(8.0,side*2.5,.3)),add(pose.chest,V(4,side*4.1,2)),add(pose.chest,V(0,side*4.5,-6)),add(pose.waist,V(0,side*3.5,-1))];poly(bodyShade,BODY.shadow);
  const top=[add(pose.chest,V(-7,side*2.7,1.5)),add(pose.chest,V(-2,side*4.2,2)),add(pose.neck,V(-1.7,side*2.7,-.2)),add(pose.chest,V(1,side*4.6,-3)),add(pose.waist,V(-2.6,side*3.4,.6)),add(pose.pelvis,V(-4.6,side*3.1,.6))];
  poly(top,BODY.light);
  if(front>.18){
   const width=front>.8?6.2:4.2;
   for(let i=0;i<3;i++){
    const center=add(pose.chest,V(0,4.6-i*.5,-4-i*3.3)),L=add(center,V(-width+i*.65,-1.2,-1.0)),R=add(center,V(width-i*.65,-1.2,-1.0));
    line(L,center,BODY.deep,1.2);line(center,R,BODY.deep,1.2);
    line(add(L,V(.5,0,.8)),add(center,V(0,0,.9)),BODY.light,1);
   }
   line(add(pose.waist,V(0,3.7,-1)),add(pose.chest,V(0,4.7,-2)),BODY.shadow,1);
  }else{
   line(add(pose.pelvis,V(0,-4,0)),add(pose.neck,V(0,-3.4,0)),BODY.deep,1.3);
   for(let i=0;i<3;i++)line(add(pose.chest,V(-4,-3.6,-i*4)),add(pose.chest,V(0,-4.4,-i*4-1.1)),BODY.light,1);
  }
 });
 layer(pose.neck,()=>{
  const a=P(pose.neck),b=P(pose.head);cap(c,a,b,3.8,4.5,BODY.outline);cap(c,a,b,3,3.8,BODY.shadow);cap(c,{x:a.x-1,y:a.y},{x:b.x-1,y:b.y},1.5,2,BODY.light);
 },1);
 const head=pose.head,op=m.maw;
 layer(head,()=>{
  const basis=(u,v,n)=>add(head,V(u,n,v)),rear=front<-.48,profile=Math.abs(front)<.38,faceVisible=front>.38;
  // Back shell remains a coherent bud silhouette while the front mouth
  // opens into six asymmetric blades. No facial details painted through back.
  const radius=6.3+op*2.0,headCenter=P(basis(0,0,-1));
  const shell=front<.38?REAR:CALYX;disk(c,headCenter.x,headCenter.y,radius+2,6.1+op*1.3,shell.outline);disk(c,headCenter.x-1,headCenter.y-1,radius+.6,5.5+op,shell.shadow);
  if(front<.38){
   // Tan chitin extends from the neck around the rear and side of the
   // skull. The flower's pink flesh starts at the forward petal roots.
   const back=P(basis(0,0,-2.4)),glint=P(basis(-1.7,1.9,-2.8));
   disk(c,back.x,back.y,radius*.84,4.6,REAR.base);
   disk(c,glint.x,glint.y,radius*.49,2.3,REAR.light);
  }
  if(rear){
   for(let i=0;i<6;i++){
    const a=i*TAU/6-Math.PI/2,rx=(8.8+op*[10.2,8.7,10.8,7.8,9.8,8.7][i])*Math.cos(a),rz=(8.7+op*[10.2,8.7,10.8,7.8,9.8,8.7][i])*Math.sin(a);
    poly([basis(rx*.19,rz*.19,-2.5),basis(rx*.58-rz*.25,rz*.58+rx*.25,3+op*4),basis(rx,rz,7+op*7),basis(rx*.7+rz*.22,rz*.7-rx*.22,3+op*4)],REAR.outline);
    poly([basis(rx*.21,rz*.21,-2.5),basis(rx*.58-rz*.18,rz*.58+rx*.18,3+op*4),basis(rx*.94,rz*.94,7+op*7),basis(rx*.7+rz*.16,rz*.7-rx*.16,3+op*4)],i%2?REAR.base:REAR.shadow);
    line(basis(rx*.3,rz*.3,-3),basis(rx*.77,rz*.77,4+op*5),REAR.light,1);
   }
   const knot=P(basis(0,0,-3.5));disk(c,knot.x,knot.y,2.1,2.5,REAR.base);return;
  }
  // Model-space blossom geometry; tips are separately rooted with broad
  // flesh planes and paired inner highlights, never a flat rotated sprite.
  const petals=[];
  for(let i=0;i<6;i++){
   const a=i*TAU/6-Math.PI/2+(i===2?.08:0),ca=Math.cos(a),sa=Math.sin(a),tx=-sa,tz=ca;
   const length=8.8+op*[10.2,8.7,10.8,7.8,9.8,8.7][i],rootR=3.2+2.5*op,wide=3.2+op*3.3;
   const at=(r,t,n)=>basis(ca*r+tx*t,sa*r+tz*t,n+op*(r/length)*(5.1+(i%2)*2.4));
   const tip=at(length,0,3.4+op*3.2),root1=at(rootR,-2.1,4.3),root2=at(rootR,2.1,4.3),
    edge1=at(length*.57,-wide,3.7),edge2=at(length*.66,wide,3.7),tipbend=at(length*.84,wide*.39,4.6);
   petals.push({i,at,tip,root1,root2,edge1,edge2,tipbend,length,rootR,wide,depth:P(tip).depth});
  }
  const cavity=[];for(let k=0;k<18;k++){const a=k*TAU/18;cavity.push(basis(Math.cos(a)*(3.1+op*3.0),Math.sin(a)*(3.2+op*2.7),4.6));}
  // Profile visibility is narrow, so the flower opens in depth instead of
  // retaining a forward-looking round hole in side and rear views.
  if(faceVisible)poly(cavity,MOUTH[0]);else if(profile){const q=P(basis(0,0,5+op*2));disk(c,q.x,q.y,1.8,5.5,MOUTH[0]);}
  petals.sort((a,b)=>a.depth-b.depth);
  for(const p of petals){
   poly([p.root1,p.edge1,p.tip,p.tipbend,p.edge2,p.root2],CALYX.outline);
   const {at,length,wide,rootR}=p;
   poly([at(rootR+.3,-1.5,4.5),at(length*.57,-wide+.65,4),at(length-.8,0,5),at(length*.81,wide*.27,4.9),at(length*.64,wide-.5,4),at(rootR+.3,1.5,4.5)],p.i%3===0?CALYX.base:CALYX.shadow);
   poly([at(rootR+.8,0,4.9),at(length*.52,-wide*.58,4.6),at(length-.9,0,5),at(length*.66,wide*.38,4.8)],CALYX.base);
   line(at(length*.40,-wide*.38,5),at(length*.70,-wide*.12,5.2),CALYX.light,1.45);
   line(at(length*.70,-wide*.12,5.2),at(length*.92,0,5.2),CALYX.pale,1);
   if(faceVisible&&front>.38){
    line(at(rootR+.2,-1.1,5.2),at(length*.52,-wide*.22,5.1),MOUTH[3],2);
    line(at(rootR+.5,1.1,5.3),at(length*.64,wide*.17,5.2),MOUTH[2],1);
    if(op>.35){
     for(let j=0;j<3;j++){const r=rootR+1.2+j*1.5,t=(j%2?1:-1)*(1.4+j*.2);poly([at(r,t,5.8),at(r+1.5,t*.58,5.8),at(r-.6,t*.48,5.8)],MOUTH[5]);}
    }
   }
  }
  if(profile){
   // Edge-on calyx has a real side silhouette: two outward-curled blades,
   // a darker throat/chamber and tapered jaw teeth. It is not the front
   // flower painted over the side of the head.
   const q=P(basis(0,0,3)),f=d===2?-1:1,k=.35+.65*op;
   const pt=(u,v)=>({x:q.x+f*u,y:q.y+v});
   const outer=[pt(0,-5),pt(5*k,-8*k),pt(14*k,-12*k),pt(12*k,-6*k),pt(7*k,-1),pt(15*k,9*k),pt(8*k,9*k),pt(4*k,5),pt(0,5)];
   pixelPolygon(c,outer,CALYX.outline);
   pixelPolygon(c,[pt(0,-4),pt(5*k,-7*k),pt(12*k,-11*k),pt(11*k,-6*k),pt(4*k,-1),pt(13*k,8*k),pt(8*k,8*k),pt(3*k,4),pt(0,4)],CALYX.base);
   pixelPolygon(c,[pt(3*k,-4*k),pt(11*k,-7*k),pt(7*k,-1),pt(12*k,5*k),pt(4*k,3*k)],MOUTH[0]);
   pixelLine(c,pt(3*k,-6*k),pt(10*k,-9*k),CALYX.light,1.25);
   pixelLine(c,pt(5*k,5*k),pt(10*k,7*k),CALYX.light,1);
   if(op>.4)for(let i=0;i<2;i++){pixelPolygon(c,[pt((5+i*2)*k,-4*k),pt((6+i*2)*k,-4*k),pt((5+i*2)*k,-1.4*k)],MOUTH[5]);pixelPolygon(c,[pt((5+i*2)*k,4*k),pt((6+i*2)*k,4*k),pt((5+i*2)*k,1.5*k)],MOUTH[5]);}
  }
  if(faceVisible){
   const center=P(basis(0,0,6.4));
   disk(c,center.x,center.y,2.8+op*2.3,2.9+op*2.3,MOUTH[0]);disk(c,center.x,center.y,1.2+op*.7,1.4+op*1.2,MOUTH[1]);
   if(op>.55){c.fillStyle=MOUTH[4];c.fillRect(Math.round(center.x)-1,Math.round(center.y)-1,1,1);}
  }
 },2);
 entries.sort((a,b)=>a.depth-b.depth);for(const a of entries)a.run();
}

const rasterCache=new Map(),CACHE_MAX=48;
const makeFrame=(pose,d)=>{
 if(!globalThis.document?.createElement)return null;
 const image=document.createElement('canvas');image.width=184;image.height=152;const c=image.getContext('2d');if(!c)return null;
 c.imageSmoothingEnabled=false;c.translate(92,115);paintRig(c,pose,d);return image;
};
export function resetMoonblossomStalkerRasterCache(){rasterCache.clear();}
export function moonblossomStalkerCacheSize(){return rasterCache.size;}
function cachedPose(actor,time,d){
 const phase=phaseFor(actor),side=attackSide(actor);
 const count=cycles[phase]?16:15;
 const u=normalized(actor,phase);
 const frame=cycles[phase]?((Math.floor(stalkerCycle(actor,time,phase)/TAU*count)%count)+count)%count:Math.round(u*(count-1));
 const v=cycles[phase]?0:frame/(count-1),cycle=cycles[phase]?frame/count*TAU:
 ['climb','emerge','retreat'].includes(phase)?v*TAU*1.3:v*TAU;
 const move=actor.stalkerMove||'claw',key=[d,phase,side,frame,phase==='telegraph'?move:''].join('/');
 let img=rasterCache.get(key);if(img){rasterCache.delete(key);rasterCache.set(key,img);return {img,pose:null};}
 const pose=makePose(phase,v,cycle,side,move);img=makeFrame(pose,d);
 if(img){if(rasterCache.size>=CACHE_MAX)rasterCache.delete(rasterCache.keys().next().value);rasterCache.set(key,img);}
 return {img,pose};
}
export function drawMoonblossomStalker(c,actor,time=0,size=MOONBLOSSOM_STALKER_SIZE){
 const visual=moonblossomStalkerVisual(actor,time);if(!visual.visible||visual.alpha<=0)return false;
 const d=facingIndex(actor.faceX,actor.faceY),scale=clamp(size/74,.35,2.8),phase=phaseFor(actor);
 let x=actor.x,y=actor.y;
 if(Number.isFinite(actor.stalkerHoleX+actor.stalkerHoleY)&&['emerge','climb','retreat'].includes(phase)){
  const u=normalized(actor,phase),s=phase==='emerge'?.32*smooth(u):phase==='climb'?.32+.68*smooth(u):1-smooth(u);
  x=mix(actor.stalkerHoleX,finite(actor.stalkerLandingX,actor.x),s);y=mix(actor.stalkerHoleY,finite(actor.stalkerLandingY,actor.y),s);
 }
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 if(visual.shadowAlpha>0){c.save();c.globalAlpha*=visual.alpha*visual.shadowAlpha;
  const dead=phase==='death',u=normalized(actor,phase),dx=dead?projectPoint([24*smooth(u)*attackSide(actor),0,0],d):{x:0,y:0};
  disk(c,dx.x,2+dx.y,dead?27:11,dead?7:4,'#11132585');c.restore();}
 
 c.globalAlpha*=visual.alpha;
 // The wall occludes the lower body during emergence/retreat; full arms,
 // head and climb cycle resolve progressively rather than shrinking the rig.
 c.beginPath();c.rect(-92,-140,184,140+visual.cutoff);c.clip();c.translate(0,-Math.round(visual.rise));
 const {img,pose}=cachedPose(actor,finite(time),d);
 if(img)c.drawImage(img,-92,-115);else paintRig(c,pose||moonblossomStalkerPose(actor,time),d);
 c.restore();return true;
}
