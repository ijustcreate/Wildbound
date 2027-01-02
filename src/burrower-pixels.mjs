// Native articulated burrower: the thorax/shell originates at the head and
// follows its rearward tangent. Every 3D shell/mandible has its own depth.
import {projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
import {burrowerSoil as ground,burrowerNoise as noise} from './burrower-ground-art.mjs';
const shell={outline:'#302825',shade:'#584134',body:'#93674e',light:'#bc8c63'};
const face={outline:'#382b25',shade:'#6f4a39',body:'#b17b58',light:'#d5a37a'};
const ivory={outline:'#493b2e',shade:'#916d4d',body:'#c9ad80',light:'#ecd6a5'};
export function burrowerVisual(actor,pose,time){
 const n=actor.night,phase=n?.phase||actor.animationAction||(actor.underground?'burrow':'idle'),t=clamp(1-(n?.timer||0)/Math.max(.001,n?.duration||1));
 const frozen=actor.hp<=0||actor.dead;
 let exposure=phase==='burrow'||phase==='underground'?0:phase==='burrowing'?1-ease(t):phase==='emerge'?ease(t):1;
 if(!n&&actor.animationAction&&pose?.head)exposure=clamp((pose.head[2]+3)/13);
 if(frozen)exposure=clamp((pose.head[2]+3)/13);
 const bite=phase==='biteWindup'?0:phase==='bite'?ease(t/.35)*(1-ease((t-.73)/.27)):0;
 const opening=phase==='biteWindup'?ease(t):phase==='bite'?(1-ease(t/.40))*.90:phase==='emerge'?Math.sin(Math.PI*t)*.58:.11;
 return {phase,t,exposure,bite,opening,time,buried:exposure<.035};
}
// Irregular radial edge, a dark aperture, two dissimilar banks and little
// rooted clods. All rasterized on the same native projection as the body.
function dirt(c,d,center,visual,seed){
 const live=visual.buried,phase=Math.floor((visual.time||0)*8),w=live?13:12.5,l=live?16:13;
 const pts=(scale,z,shift=0)=>Array.from({length:15},(_,i)=>{const a=i*Math.PI*2/15+(shift||0),r=.74+noise(i,seed)*.48;return projectPoint([center[0]+Math.cos(a)*w*r*scale,center[1]+Math.sin(a)*l*r*scale,z],d);});
 pixelPolygon(c,pts(1.12,0),ground.shadow);pixelPolygon(c,pts(.98,1),ground.soil);
 if(!live){
  // An uneven central opening and a broken, non-concentric dirt bank.
  pixelPolygon(c,pts(.73,0,.035),ground.deep);
  const shadow=[[-.58,-.23],[.24,-.53],[.55,-.12],[.18,.46],[-.32,.32]].map(([x,y])=>projectPoint([center[0]+x*w,center[1]+y*l,-.2],d));pixelPolygon(c,shadow,'#2c241c');
 }else{
  // Displace four small overlapping soil clods up the mound, out of phase.
  // The moving result is an asymmetric rolling ridge, not concentric discs.
  const lumps=[[-.52,-.30,4.3,5.9],[-.17,.25,5.7,5.0],[.34,-.32,4.8,4.7],[.49,.22,3.5,4.7]];
  const material={outline:ground.shadow,shade:ground.soil,body:ground.lip,light:ground.light};
  for(let i=0;i<lumps.length;i++){const [x,y,rx,ry]=lumps[i],z=1.4+Math.max(0,Math.sin(phase*.73+i*1.9))*2.1;pixelVolume(c,[center[0]+x*w,center[1]+y*l,z],rx,ry,z*.78,d,material);}
 }
 const edges=pts(.99,1.3);for(let i=0;i<edges.length;i++)if(noise(i+21,seed)>.61){const a=edges[i],b=edges[(i+1)%edges.length];pixelLine(c,a,b,i%3===0?ground.light:ground.lip,1);}
 const count=live?12:8;for(let i=0;i<count;i++){
  const a=i*2.399+seed*.27,r=.71+noise(i+47,seed)*.59,hop=live?Math.max(0,Math.sin(phase*.65+i*1.8))*2.8+.5:0;
  const q=projectPoint([center[0]+Math.cos(a)*w*r,center[1]+Math.sin(a)*l*r,hop],d);
  const k=1+Math.floor(noise(i+61,seed)*3);c.fillStyle=i%3?ground.shadow:ground.soil;c.fillRect(Math.round(q.x)-1,Math.round(q.y),k+1,2);c.fillStyle=i%2?ground.light:ground.lip;c.fillRect(Math.round(q.x),Math.round(q.y)-1,k,1);
 }
}

export function burrowerBodyPose(actor,pose,time){
 const v=burrowerVisual(actor,pose,time),ex=v.exposure,forward=v.bite*8,head=[pose.head?.[0]||0,9+forward,-3+14*ex+v.bite*2.5];
 const p={...pose,head,pelvis:[0,-9,0]};
 // Overlapping plate centres are ordered from the head backward. Different
 // facings project the same continuous 3D chain, not screen-space beads.
 for(let i=0;i<6;i++){const sway=Math.sin((actor.step||0)*.35-i*.75+(actor.id||0)*.14)*(actor.moving?1.6:.65);p['segment'+i]=[head[0]+sway*(i+1)/6,head[1]-5.8*(i+1),head[2]-2.5-i*.93];}
 p.jaw=[head[0],head[1]+6,head[2]-2.2];
 for(const side of ['L','R']){const sign=side==='L'?-1:1;p['eye'+side]=[head[0]+sign*3.6,head[1]+4.0,head[2]+2.6];p['claw'+side]=[head[0]+sign*(7.6+v.opening*4.8),head[1]+12.6,head[2]-1.8];}
 return {pose:p,visual:v};
}
function clawBlade(c,a,b,knee,near){
 // A root-to-knee taper with an inward recurved, sharp mandibular tip.
 const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
 const q=(p,w)=>({x:p.x+nx*w,y:p.y+ny*w});
 pixelPolygon(c,[q(a,2.5),q(knee,3),q(b,0),q(knee,-1.25),q(a,-2)],ivory.outline);
 pixelPolygon(c,[q(a,1.35),q(knee,1.85),q(b,0),q(knee,-.45),q(a,-.75)],near?ivory.body:ivory.shade);
 pixelLine(c,q(a,1),q(knee,1.4),near?ivory.light:ivory.body,1);
}
export function drawBurrowerPixels(c,model,raw,d,actor,time){
 const {pose,visual:v}=burrowerBodyPose(actor,raw,time),p=Object.fromEntries(Object.entries(pose).map(([k,a])=>[k,projectPoint(a,d)])),q=[],seed=Number(actor.id)||17;
 const push=(id,bone,fn,depth=p[bone]?.depth||0,bones=[bone])=>q.push({id,bone,bones,depth,fn});
 // A grounded burrower always owns a soil aperture below its torso.
 // During real airborne/jump phase the opening stays on the substrate,
 // not attached to the vertically lifted sprite.
 const center=[0,pose.head[1]-15,0];
 const grounded=!(actor.jumpHeight>1||actor.airborne);
 if(grounded)push('Uneven burrow soil','pelvis',()=>dirt(c,d,center,v,seed),-100);
 if(!v.buried){
  for(let i=5;i>=0;i--){const n='segment'+i,a=pose[n];if(a[2]<.4||model.visibility[n]?.[d]===false)continue;
   const width=7.3-i*.60,half=6.2-i*.24,height=Math.min(4.7-i*.36,a[2]+.6);
   push('Overlapping armor plate '+i,n,()=>{
    pixelVolume(c,a,width,half,height,d,shell);
    // Arc follows the actual convex shell, not a transverse ruler stripe.
    let prev=null;for(let k=0;k<=6;k++){const u=-.74+k*.22,z=a[2]+height*Math.sqrt(1-u*u)*.91,y=a[1]-1.6+u*u*1.35,Q=projectPoint([a[0]+width*u,y,z],d);if(prev)pixelLine(c,prev,Q,shell.light,1);prev=Q;}
   });
  }
  const head=pose.head;if(head[2]>-.3&&model.visibility.head?.[d]!==false){
   push('Armored head','head',()=>{pixelVolume(c,head,7.0,7.05,Math.max(.8,Math.min(5.9,head[2]+1)),d,face);let prev=null;for(let k=0;k<=4;k++){const u=-.5+k*.25,Q=projectPoint([head[0]+u*7,head[1]-2+u*u,head[2]+5*Math.sqrt(1-u*u)],d);if(prev)pixelLine(c,prev,Q,shell.light,1);prev=Q;}});
   push('Mouth','jaw',()=>{pixelVolume(c,pose.jaw,4.4,3.6,2.3,d,{outline:'#30241e',shade:'#3e2b25',body:'#604235',light:'#8b5740'});},p.jaw.depth,['head','jaw']);
   for(const side of ['L','R']){
    const sign=side==='L'?-1:1,root=projectPoint([head[0]+sign*4.9,head[1]+4.2,head[2]-1.2],d),bend=projectPoint([head[0]+sign*(8.4+v.opening*4.5),head[1]+9.9,head[2]-.7],d),tip=projectPoint([head[0]+sign*(2.3+v.opening*3.9),head[1]+14.9+v.bite*1.4,head[2]-2.1],d),bone='claw'+side;
    const depth=(root.depth+bend.depth+tip.depth)/3,near=depth>=p.head.depth;
    if(model.visibility[bone]?.[d]!==false)push('Hooked mandible '+side,bone,()=>clawBlade(c,root,tip,bend,near),depth,['head',bone]);
    const eye='eye'+side;if(model.visibility[eye]?.[d]!==false)push('Eye '+side,eye,()=>{pixelVolume(c,pose[eye],1.35,1.5,1.3,d,{outline:'#33251d',shade:'#8e5731',body:'#ddae68',light:'#f9e5ad'});},p[eye].depth+.25);
   }
  }
 }
 paintLayers(q,model,d,c,p,true);return p;
}
