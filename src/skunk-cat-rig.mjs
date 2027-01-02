import {defaultHoneyCat} from './honey-cat.mjs';
import {poseAt,projectPoint,facingIndex} from './player-motion.mjs';
import {pixelVolume,pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';

export const SKUNK_CAT_REVISION=1;
export const SKUNK_CAT_SCALE=[1.12,.82,.79];
export const SKUNK_CAT_ORIGIN=[0,5.6,.29]; // z=1.38 (cat planted paw) remains unchanged.
const stockPalette={outline:'#141419',body:'#302e34',shade:'#222126',light:'#535158',
  face:'#39363d',eye:'#c3a87e',nose:'#151419',stripe:'#e7ded0',stripeShade:'#aa9e9b',stripeLight:'#fff3dc'};
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const scaled=v=>v.map((x,i)=>x*SKUNK_CAT_SCALE[i]);
const transform=v=>add(scaled(v),SKUNK_CAT_ORIGIN);
const tailDamping={tailMid:[.68,.46,.48],tailTip:[.82,.40,.52]};
const poseTailDelta=(name,delta)=>delta.map((v,i)=>v*tailDamping[name][i]);

// The existing Honey cat stock model owns the true sampled pose keys, timing
// and complete joint hierarchy. A morphology transfer changes rest coordinates
// and scales joint deltas relative to each rest coordinate; no invented gait.
export function defaultCatSkunk(){
 const donor=defaultHoneyCat(),model=structuredClone(donor);
 model.type='skunk';model.name='Highlands skunk';model.catRigRevision=SKUNK_CAT_REVISION;
 model.palette={...stockPalette};
 model.shape={bodyWidth:4.85,bodyLength:9.3,bodyHeight:4.85,headRadius:4.1,limbWidth:2.8,tailWidth:6.3};
 model.provenance={...structuredClone(donor.provenance),art:'Native skunk art on retargeted Wildbound Honey cat rig',morphology:{source:'src/honey-cat.mjs defaultHoneyCat()',scale:[...SKUNK_CAT_SCALE],origin:[...SKUNK_CAT_ORIGIN],tail:'Raised fluffy rest curve; actual cat tail-base translation and relative keyed sway, damped for the plume.'}};
 for(const [name,joint]of Object.entries(model.joints))joint.position=transform(joint.position);
 const j=model.joints;
 // Small compact muzzle and short, rounded ears rather than a feline crown.
 j.jaw.position[1]-=.5;
 for(const side of ['L','R'])j['ear'+side].position[2]-=.45;
 // Same tail joint IDs and parent links; change only the skunk's rest form.
 j.tailMid.position=add(j.tailBase.position,[.6,-6.1,10.4]);
 j.tailTip.position=add(j.tailBase.position,[3.1,-6.5,18.6]);
 for(const [action,clip]of Object.entries(model.clips)){
  const old=donor.clips[action];
  for(const [index,key]of clip.keys.entries()){
   const original=old.keys[index].joints,base=scaled(original.tailBase||[0,0,0]);
   for(const [name,delta]of Object.entries(original)){
    if(!tailDamping[name]){key.joints[name]=scaled(delta);continue;}
    key.joints[name]=add(base,poseTailDelta(name,scaled(sub(delta,original.tailBase||[0,0,0]))));
   }
   // A sleeping or dead skunk rests its plume against the ground rather than
   // pointing upwards. Keep the donor body/limb movement unchanged.
   const low=action==='sleep'||action==='sit'?1:action==='death'?Math.min(1,key.frame/(clip.length*.7)):0;
   if(low){
    const rawBase=add(j.tailBase.position,key.joints.tailBase);
    for(const name of ['tailMid','tailTip']){
     const natural=add(j[name].position,key.joints[name]);
     const laid=add(rawBase,name==='tailMid'?[1.5,-6,3.2]:[4,-10,5.4]);
     key.joints[name]=sub(mix(natural,laid,low),j[name].position);
    }
   }
  }
 }
 // The old skunk behavior names are used by its neutral, flee and spray logic.
 // Alias identical cat clip data (cloned so Studio edits are independent).
 for(const [alias,action]of [['freeze','idle'],['amble','walk'],['scurry','run']])model.clips[alias]=structuredClone(model.clips[action]);
 // Keep the native warning beats on the cat rig, using the standing cat
 // sample and a species-specific raise of the fluffy tail; spray AI unchanged.
 for(const action of ['raise-tail','spray-warning']){
  const rest=poseAt(model,'idle',0);
  model.clips[action]={fps:16,length:6,loop:false,keys:Array.from({length:6},(_,frame)=>{
   const pulse=Math.sin(frame*Math.PI/5),joints=Object.fromEntries(Object.entries(rest).map(([n,p])=>[n,sub(p,j[n].position)]));
   for(const name of ['head','jaw','eyeL','eyeR','earL','earR'])joints[name][2]-=pulse*1.5;
   joints.tailMid[2]+=pulse*3;joints.tailTip[2]+=pulse*5;
   return {frame,joints};
  })};
 }
 return model;
}

function stripedMarkings(pal,kind){
 const white={body:pal.stripe,light:pal.stripeLight,shade:pal.stripeShade,outline:pal.outline};
 return {key:['skunk-twin-dorsal',kind,white.body,white.light,white.shade].join(':'),material(x,y,z){
  // Parallel narrow ivory bands are evaluated in the animal's local 3D
  // coordinates: foreshortening and hidden sides are naturally projected.
  const ax=Math.abs(x),top=z>(kind==='head'?.40:.12);
  if(!top)return null;
  // On the crown the two bands meet the nape, not the face. Leave a black
  // center between them, as on the barrel and rump.
  if(kind==='head'&&y>.08)return null;
  if(kind==='neck'&&y>.48)return null;
  return ax>(kind==='back'?.19:.20)&&ax<(kind==='back'?.77:.62)?white:null;
 }};
}
const tailWidths=[1.5,2.5,3.4,4.4,5.2,5.9,6.6,6.9,7.3,7.0,7.4,6.7,7.0,5.7,4.8,2.8,.2];
export function paintSkunkPlume(c,pose,d,pal,shape){
 const start=pose.tailBase,mid=pose.tailMid,tip=pose.tailTip,n=tailWidths.length-1;
 // Pass the quadratic centerline through the editable midpoint.
 const ctrl=mid.map((value,i)=>value*2-.5*(start[i]+tip[i]));
 const centers=tailWidths.map((_,i)=>{
  const t=i/n,u=1-t;return projectPoint(start.map((v,k)=>u*u*v+2*u*t*ctrl[k]+t*t*tip[k]),d);
 });
 const normals=centers.map((_,i)=>{
  const a=centers[Math.max(0,i-1)],b=centers[Math.min(n,i+1)],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;
  return [dy/l,-dx/l];
 });
 const widths=tailWidths.map(w=>w*(shape.tailWidth/6.3));
 const sideView=d===2||d===6,rear=d>=3&&d<=5;
 const edge=(i,w)=>({x:centers[i].x+normals[i][0]*w,y:centers[i].y+normals[i][1]*w});
 const ribbon=(from,to,lo,hi,color)=>{
  const left=[],right=[];
  for(let i=from;i<=to;i++){left.push(edge(i,lo(widths[i])));right.push(edge(i,hi(widths[i])));}
  pixelPolygon(c,left.concat(right.reverse()),color);
 };
 ribbon(0,n,w=>-w,w=>w,pal.outline);
 ribbon(0,n,w=>-Math.max(.1,w-.65),w=>Math.max(.1,w-.65),pal.body);
 ribbon(2,n-2,w=>-w*.88,w=>-w*.62,pal.light);
 // Two flowing ribbons, with a continuous central strip of black fur.
 // They taper along the lifted plume but remain separated into its tip.
 if(!rear){ribbon(1,n-2,w=>-w*.52,w=>-w*.10,pal.stripeShade);
 if(!sideView)ribbon(1,n-2,w=>w*.18,w=>w*.57,pal.stripeShade);
 ribbon(2,n-2,w=>-w*.48,w=>-w*.17,pal.stripe);
 if(!sideView)ribbon(2,n-2,w=>w*.22,w=>w*.53,pal.stripe);
 ribbon(3,n-4,w=>-w*.48,w=>-w*.34,pal.stripeLight);}
 // Short tapering fur tips on the outer flank, not disconnected speckle.
 for(const i of [5,7,9,11]){
  const w=widths[i];pixelLine(c,edge(i,-w*.96),edge(i+1,-widths[i+1]*.88),pal.light,1);
 }
}

export function drawCatSkunk(c,a,time=0,model=defaultCatSkunk(),supplied=null){
 const requested=a.animationAction||a.state,action=model.clips[requested]?requested:a.moving?(a.walking?'amble':'scurry'):'freeze';
 const clip=model.clips[action]||model.clips.idle;
 const phaseTime=action==='spray-warning'&&a.skunkSprayPhase==='spray'&&Number.isFinite(a.skunkSprayTime)?1-a.skunkSprayTime/.48:
  action==='raise-tail'&&a.wildlifeBehaviorPhase==='warning'&&Number.isFinite(a.wildlifeBehaviorTime)?1-a.wildlifeBehaviorTime/.7:null;
 const frame=Number.isFinite(a.playerFrame)?a.playerFrame:Number.isFinite(a.poseTime)?a.poseTime*(clip.length-1):
  phaseTime!==null?Math.max(0,Math.min(1,phaseTime))*(clip.length-1):a.moving&&Number.isFinite(a.step)?a.step/14*clip.length:time*clip.fps;
 const pose=supplied||poseAt(model,action,frame),d=facingIndex(a.faceX,a.faceY);
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),s=model.shape,pal=model.palette,q=[];
 const fur={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline};
 const face={...fur,body:pal.face};
 const addPart=(id,bone,fn,depth=p[bone].depth,bones=[bone])=>{
  if(model.visibility?.[bone]?.[d]!==false)q.push({id,bone,bones,depth,fn});
 };
 const volume=(id,bone,rx,ry,rz,col=fur,markings,depth)=>addPart(id,bone,()=>pixelVolume(c,pose[bone],rx,ry,rz,d,col,markings),depth);
 const nearSide=side=>p['shoulder'+side].depth>=p['shoulder'+(side==='L'?'R':'L')].depth;
 for(const side of ['L','R'])for(const [joint,knee,paw]of [['shoulder','elbow','frontPaw'],['hip','knee','rearPaw']]){
  const root=joint+side,bend=knee+side,end=paw+side,near=nearSide(side);
  const depth=(p[root].depth+p[end].depth)*.5;
  addPart('Skunk '+paw+' '+side,end,()=>{
   pixelLine(c,p[root],p[bend],pal.outline,s.limbWidth+1);
   pixelLine(c,p[bend],p[end],pal.outline,s.limbWidth);
   pixelLine(c,p[root],p[bend],near?pal.body:pal.shade,s.limbWidth);
   pixelLine(c,p[bend],p[end],near?pal.body:pal.shade,Math.max(1,s.limbWidth-1));
   pixelVolume(c,pose[end],1.8,2.25,1.35,d,fur);
  },depth,[root,bend,end]);
 }
 const mid=mix(pose.pelvis,pose.chest,.5);
 addPart('Skunk twin-striped back','pelvis',()=>pixelVolume(c,mid,s.bodyWidth,s.bodyLength,s.bodyHeight,d,fur,stripedMarkings(pal,'back')),(p.pelvis.depth+p.chest.depth)*.5,['pelvis','chest']);
 volume('Skunk dark nape','neck',3.55,3.7,3.8,fur,stripedMarkings(pal,'neck'));
 volume('Skunk head','head',s.headRadius,3.7,3.9,face,stripedMarkings(pal,'head'));
 for(const side of ['L','R']){
  const bone='ear'+side,sgn=side==='L'?-1:1,near=p[bone].depth>=p['ear'+(side==='L'?'R':'L')].depth;
  addPart('Skunk rounded ear '+side,bone,()=>{
   const root=pose[bone],center=add(root,[sgn*.7,-.5,2]);
   pixelVolume(c,center,1.5,1.25,2,d,near?face:fur);
   if(d<3||d>5){
    const pos=projectPoint(add(center,[0,.65,.1]),d);
    c.fillStyle='#786267';c.fillRect(Math.round(pos.x),Math.round(pos.y),1,2);
   }
  },p.head.depth+(near?.42:-.6));
 }
 if(d===2||d===6){
  addPart('Skunk profile cheek and muzzle','jaw',()=>{
   const a=projectPoint(mix(pose.head,pose.jaw,.35),d),b=projectPoint(add(pose.jaw,[0,.6,.15]),d);
   pixelLine(c,a,b,pal.body,4);pixelVolume(c,add(pose.jaw,[0,.45,.10]),2.55,2.8,1.9,d,{...fur,body:'#403b41',outline:pal.shade});
   const nose=projectPoint(add(pose.jaw,[0,2.4,.3]),d);c.fillStyle=pal.nose;c.fillRect(Math.round(nose.x)-1,Math.round(nose.y)-1,3,2);c.fillStyle=pal.light;c.fillRect(Math.round(nose.x),Math.round(nose.y)-1,1,1);
  },p.head.depth+.7);
 }else if(![3,4,5].includes(d)){
  addPart('Skunk short muzzle','jaw',()=>{
   pixelVolume(c,pose.jaw,2.55,2.05,1.75,d,{...fur,body:'#403b41'});
   const nose=projectPoint(add(pose.jaw,[0,1.4,.25]),d);
   c.fillStyle=pal.nose;c.fillRect(Math.round(nose.x)-1,Math.round(nose.y)-1,3,2);
   c.fillStyle=pal.light;c.fillRect(Math.round(nose.x),Math.round(nose.y)-1,1,1);
  },p.head.depth+.2);
 }
 for(const side of ['L','R']){
  const bone='eye'+side;
  if((d===2||d===6)&&p[bone].depth<p['eye'+(side==='L'?'R':'L')].depth)continue;
  addPart('Skunk eye '+side,bone,()=>{
   const e=p[bone];c.fillStyle=pal.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,2);
   if(action!=='sleep'&&action!=='death'){
    c.fillStyle=pal.eye;c.fillRect(Math.round(e.x),Math.round(e.y)-1,1,1);
    c.fillStyle=pal.stripeLight;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,1,1);
   }
  },p.head.depth+.8);
 }
 // From the front the plume is behind the head; from behind it naturally
 // occludes the rump. Its centerline and paint pivot stay on cat tail bones.
 addPart('Skunk twin-striped fluffy tail','tailBase',()=>paintSkunkPlume(c,pose,d,pal,s),
  (p.tailBase.depth+p.tailMid.depth+p.tailTip.depth)/3,['tailBase','tailMid','tailTip']);
 paintLayers(q,model,d,c,p);return p;
}
