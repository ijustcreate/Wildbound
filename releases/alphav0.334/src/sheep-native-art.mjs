import {projectPoint,facingIndex,poseAt} from './player-motion.mjs';
import {pixelLine,pixelVolume,pixelPolygon} from './pixel-shapes.mjs';
const TAU=Math.PI*2,clamp=v=>Math.min(1,Math.max(0,v)),add=(v,x,y,z)=>[v[0]+x,v[1]+y,v[2]+z],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function sheepNativePose(a,time,m,raw=null){
 const action=a.animationAction||a.state||'idle',clip=m.clips[action]||m.clips.idle;
 const frame=Number.isFinite(a.playerFrame)?a.playerFrame:Number.isFinite(a.poseTime)?a.poseTime*(clip.length-1):time*clip.fps;
 if(raw||a.rigOverride||a.hp<=0||a.dead)return raw||poseAt(m,action,frame);
 const move=!!a.moving||['walk','run','bound'].includes(action),run=action==='run'||action==='bound'&&!a.walking;
 const stride=run?10:7.4,duty=run?.58:.72,t=move?(Number.isFinite(a.playerFrame)?frame/clip.length:(a.step||0)/(.13*stride/duty)):0;
 const bob=move?Math.cos(t*TAU*2)*(run?.7:.32):Math.sin(time*2)*.17;
 const graze=action==='graze'?1:0,bleat=action==='bleat'?.5+.5*Math.sin(time*8):0,headBob=move?Math.sin(t*TAU)*.36:0;
 const pelvis=[0,-3,14+bob],chest=[0,6,15.4+bob],neck=add(chest,0,4,2.4-graze*6),head=add(neck,0,3.8+graze*4,3+headBob+bleat*2-graze*10);
 const p={pelvis,chest,neck,head,muzzle:add(head,0,3.4,-1.5),eyeL:add(head,-2.8,2.0,.8),eyeR:add(head,2.8,2.0,.8),earL:add(head,-3.5,.1,1.5),earR:add(head,3.5,.1,1.5)};
 const tailRoot=add(pelvis,0,-11,2),wag=move?Math.sin(t*TAU-.55)*.85:Math.sin(time*2.1)*.35;
 p.tailBase=tailRoot;p.tailMid=add(tailRoot,wag*.4,-2.2,-.5);p.tailTip=add(tailRoot,wag,-3.9,-2.8);
 for(const s of ['L','R']){
  const sign=s==='L'?-1:1;
  for(const front of [true,false]){
   const offset=run?((front===(s==='L'))?0:.5):(front?(s==='L'?0:.5):(s==='L'?.75:.25));
   const u=((t+offset)%1+1)%1,stance=u<duty,v=stance?0:(u-duty)/(1-duty),ease=v*v*(3-2*v);
   const excursion=move?(stance?stride*(.5-u/duty):stride*(-.5+ease)):0,footLift=move&&!stance?Math.sin(Math.PI*v)*(run?3.1:2.2):0;
   const y=front?7.2:-11.4,x=sign*5.4,root=[x,y,10.8+bob],foot=[x,y+excursion,1.05+footLift];
   const knee=front?[x,(root[1]+foot[1])*.5-.9,(root[2]+foot[2])*.5]:[x,(root[1]+foot[1])*.5+2.2,(root[2]+foot[2])*.5+1.8];
   p[(front?'shoulder':'hip')+s]=root;p[(front?'elbow':'knee')+s]=knee;p[(front?'frontPaw':'rearPaw')+s]=foot;
  }
 }
 return p;
}
export function drawNativeSheep(c,a,time,m,supplied=null){
 const p=sheepNativePose(a,time,m,supplied),d=facingIndex(a.faceX,a.faceY),q=v=>projectPoint(v,d),shape=m.shape,growth=clamp(a.woolGrowth??shape.woolGrowth??1),base=m.palette,black=!!a.blackWool;
 const pal=black?{...base,body:'#55545a',shade:'#35353b',light:'#85818a',wool:'#65616a'}:base;
 const coat=growth<.05?{...pal,body:'#b4a18f',light:'#ead4bc',wool:'#c9b5a3'}:pal;
 const fleece={...coat,body:coat.wool,shade:coat.body,light:coat.light},softFleece={...fleece,outline:coat.body};
 const face={...pal,body:pal.face,shade:pal.outline,light:pal.muzzle},leg={...pal,body:pal.shade,light:pal.body,shade:pal.outline};
 const hoof={...pal,body:'#4b4542',light:'#776c60',shade:'#373638',outline:'#332f30'},parts=[];
 const volume=(v,x,y,z,pal=fleece,bias=0)=>{parts.push([q(v).depth+bias,()=>pixelVolume(c,v,x,y,z,d,pal)]);};
 const line=(a,b,w,pal=leg,bias=0)=>{const u=q(a),v=q(b);parts.push([(u.depth+v.depth)*.5+bias,()=>{pixelLine(c,u,v,pal.outline,w+1);pixelLine(c,u,v,pal.body,w);if(w>2)pixelLine(c,{x:u.x-.5,y:u.y-.5},{x:v.x-.5,y:v.y-.5},pal.light,1);}]);};
 for(const s of ['L','R']){
  for(const front of [true,false]){
   const root=p[(front?'shoulder':'hip')+s],knee=p[(front?'elbow':'knee')+s],foot=p[(front?'frontPaw':'rearPaw')+s];
   const other=p[(front?'shoulder':'hip')+(s==='L'?'R':'L')],far=q(root).depth<q(other).depth-.2,hair=far?{...leg,body:leg.shade,light:leg.body}:leg;
   volume(root,2.5,3.1,3.5,softFleece);
   line(root,knee,2.6,hair);
   if(front)line(knee,foot,1.8,hair);
   else{const hock=[knee[0],(knee[1]+foot[1])*.5-1.6,knee[2]*.43+foot[2]*.57];line(knee,hock,2.2,hair);line(hock,foot,1.7,hair);}
   volume(foot,1.65,2.15,1.1,hoof,.08);
   const tip=q(add(foot,0,1.45,.05));parts.push([tip.depth+.16,()=>{c.fillStyle=hoof.outline;c.fillRect(Math.round(tip.x),Math.round(tip.y),1,1);}]);
  }
 }
 // One elongated mantle with rounded shoulder and buttock volumes blended
 // inside its envelope. No detached decorative spheres or extra limb pass.
 const trim=.68+.32*growth,body=add(p.pelvis,0,-.8,.2);
 volume(body,shape.bodyWidth*trim,shape.bodyLength*(.92+.24*growth),shape.bodyHeight*(.58+.42*growth),fleece);
 volume(p.chest,shape.bodyWidth*(.59+.25*growth),6.2,shape.bodyHeight*(.54+.34*growth),softFleece);
 volume(add(body,0,-6.4,1.0),shape.bodyWidth*(.63+.22*growth),6,shape.bodyHeight*(.52+.33*growth),softFleece,-.06);
 // Fine surface tufts stay inside the mantle silhouette, and share wool tone.
 if(growth>.2){for(const y of [-7,-2,3])for(const x of [-3.4,3.4]){
  const tuft=add(body,x,y,shape.bodyHeight*trim*.72);volume(tuft,2.6,3.1,1.4,softFleece,.04);
 }}
 const tail=p.tailBase,mid=p.tailMid,tip=p.tailTip;
 line(tail,mid,3.2,fleece);volume(mid,2.0,2.45,2.5,softFleece);volume(tip,1.65,1.75,2.15,fleece);
 volume(mix(p.chest,p.neck,.52),shape.bodyWidth*(.43+.19*growth),4.4,4.6,fleece);
 volume(mix(p.neck,p.head,.58),3.5,3.5,4.2,face);
 for(const s of ['L','R']){
  const sign=s==='L'?-1:1,root=p['ear'+s],end=add(root,sign*3,-.3,-.7);
  line(root,end,2.2,face);volume(end,1.7,1.3,1.25,face);
 }
 volume(p.head,4.3,4.0,4.9,face);
 volume(add(p.head,0,-1,3.7),3.7,3.3,1.85,fleece);
 volume(p.muzzle,3,2.7,2.25,{...face,body:pal.muzzle,light:pal.light,shade:pal.face});
 const forward=Math.cos(d*Math.PI/4);
 if(forward>-.45)for(const s of ['L','R']){
  if(m.visibility['eye'+s]?.[d]===false)continue;
  const eye=q(add(p['eye'+s],0,.8,0));parts.push([eye.depth+.9,()=>{c.fillStyle=pal.outline;c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,3,2);c.fillStyle='#e9d6ae';c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,1,1);}]);
 }
 if(forward>-.45){const n=q(add(p.muzzle,0,2.1,.25));parts.push([n.depth+.35,()=>{c.fillStyle=pal.outline;c.fillRect(Math.round(n.x)-1,Math.round(n.y),3,1);}]);}
 parts.sort((u,v)=>u[0]-v[0]);for(const [,draw]of parts)draw();return Object.fromEntries(Object.entries(p).map(([n,v])=>[n,q(v)]));
}
