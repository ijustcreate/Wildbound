import source from './shore-goblin-data.mjs';
import {poseAt,projectPoint,facingIndex,validateMotion,ellipse} from './player-motion.mjs';
import {validateSprite} from './pixels.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {paintExplorerPart} from './explorer-pixel-parts.mjs';
export const SHORE_COLORS=Object.freeze([
 {body:'#438f86',shade:'#286459',light:'#79b79c',fin:'#d9653d',finLight:'#ef9955'},
 {body:'#77934c',shade:'#465f38',light:'#b0bb70',fin:'#c9953d',finLight:'#f0c66c'},
 {body:'#7278a8',shade:'#48496b',light:'#a8acd1',fin:'#ae638e',finLight:'#eaa0b4'},
]);
export const defaultShoreGoblinMotion=()=>structuredClone(source);
export const shoreGoblinMotion=defaultShoreGoblinMotion();
export let shoreGoblinRevision=0;
export const loadShoreGoblinArt=()=>Promise.resolve(true);
export const validateShoreGoblinMotion=m=>validateMotion(m,source)&&(!m.visibility||Object.entries(m.visibility).every(([n,v])=>source.joints[n]&&Array.isArray(v)&&v.length===8&&v.every(x=>typeof x==='boolean')))&&(!m.boneSprites||Object.values(m.boneSprites).every(v=>Object.entries(v).every(([d,s])=>Number.isInteger(+d)&&+d>=0&&+d<8&&validateSprite(s)&&Number.isFinite(s.x)&&Number.isFinite(s.y))));
export function replaceShoreGoblinMotion(m){if(!validateShoreGoblinMotion(m))throw Error('Invalid shore goblin rig');const copy=structuredClone(m);for(const k of Object.keys(shoreGoblinMotion))delete shoreGoblinMotion[k];Object.assign(shoreGoblinMotion,copy);shoreGoblinRevision++;}
export function shoreGoblinAction(a){return a.hp<=0?'death':a.animationAction||(a.flash>0?'hurt':a.moving?'run':'idle');}

// Paddle from the shoulders, carrying the weapon with its gripping hand.
// Combat clips keep both hands free to perform their normal tells.
export function shoreSwimPose(m,a,time){
 const phase=time*(a.moving?6.4:3.1)+(a.merlockPost??a.shoreColor??0)*1.7;
 const pose=poseAt(m,'idle',time*m.clips.idle.fps);
 const reach=a.moving?1:.42;
 for(const [name,point] of Object.entries(pose)){
  const side=name.endsWith('L')?-1:1;
  const stroke=phase+(side<0?Math.PI:0);
  const arm=/^(hand|grip|weaponTip)/.test(name)?1:name.startsWith('elbow')?.54:0;
  const kick=/^(ankle|foot)/.test(name)?1:name.startsWith('knee')?.5:0;
  const [x,y,z]=point;
  pose[name]=[x+side*arm*(2-Math.cos(stroke)*2),
   y+arm*(3+7*reach*Math.sin(stroke))-kick*10,
   z+arm*(2+4*reach*Math.cos(stroke))+kick*(6+3*Math.sin(stroke))];
 }
 return pose;
}

// Fold the idle skeleton into a stable seated rest instead of showing a standing cower clip.
function shoreSleepPose(m,a,t){
 const p=poseAt(m,'idle',0),breath=Math.sin(t*1.7+(a.merlockPost||0))*.22;
 for(const [name,v] of Object.entries(p)){
  if(/^(hip|knee|ankle|foot)/.test(name)){v[2]=Math.max(.5,v[2]*.46);if(/^(knee|ankle|foot)/.test(name))v[1]+=5;}
  else if(/^(shoulder|elbow|hand|grip|weaponTip)/.test(name)){v[2]=Math.max(1,v[2]-9);v[1]+=2;}
  else{v[2]=Math.max(1,v[2]-10+breath);v[1]+=1;}
 }
 return p;
}
// Bullywugs retain every authored donor clip. Morph only the presented
// upper arm, carrying elbow, hand, grip and weapon tip together so the
// forearm, gripping pose and local weapon alignment stay exactly connected.
export function bullywugArtPose(source,carrying=false){
 const pose={...source};for(const side of ['L','R']){
  const shoulder=source['shoulder'+side],elbow=source['elbow'+side];
  if(!shoulder||!elbow)continue;
  const delta=shoulder.map((v,i)=>(v-elbow[i])*.36);
  for(const name of ['elbow','hand','grip','weaponTip'].map(n=>n+side)){
   if(source[name])pose[name]=source[name].map((v,i)=>v+delta[i]);
  }
 }
 if(carrying){
  // Carry the unarmed wrist from the actual elbow, bent toward the chin.
  const e=pose.elbowL,h=pose.handL,delta=h.map((v,i)=>[0,2.4,3.3][i]);
  pose.elbowL=e.map((v,i)=>v+delta[i]*.35);
  for(const key of ['handL','gripL','weaponTipL'])if(pose[key])pose[key]=pose[key].map((v,i)=>v+delta[i]);
 }
 return pose;
}
// Supine frogfolk sleeping on their mats; reclining the native body joints
// rather than rotating the finished sprite. Feet and hands remain attached.
function bullywugSleepPose(m,a,t){
 const src=poseAt(m,'idle',0),origin=src.pelvis,p={},breath=Math.sin(t*1.65+(a.merlockPost??0))*.3;
 for(const [name,v]of Object.entries(src)){
  const dx=v[0]-origin[0],dy=v[1]-origin[1],dz=v[2]-origin[2];
  p[name]=[dx*.85,dy*.30-dz*.80,dy*.38+dz*.16+breath];
 }
 const skin=Object.keys(p).filter(name=>!/^weaponTip/.test(name)),lo=Math.min(...skin.map(n=>p[n][1])),hi=Math.max(...skin.map(n=>p[n][1])),minZ=Math.min(...skin.map(n=>p[n][2])),center=(lo+hi)/2;
 for(const v of Object.values(p)){v[1]=(v[1]-center)*.88;v[2]=Math.max(.4,v[2]-minZ+1.1);}
 return p;
}

// One anatomical construction is projected into all eight facings. Native
// joints, named layers and painted overrides remain the editing contract.
export function drawShoreGoblin(c,a,t,m=shoreGoblinMotion,suppliedPose=null){
 const d=facingIndex(a.faceX,a.faceY),action=shoreGoblinAction(a),clip=m.clips[action]||m.clips.idle;
 const frame=Number.isFinite(a.playerFrame)?a.playerFrame:a.hp<=0?Math.min(clip.length-1,(a.deathTimer??a.deathTime??0)*clip.fps):Number.isFinite(a.poseTime)?a.poseTime*(clip.length-1):t*clip.fps;
 const paddle=a.swimming&&a.hp>0&&['idle','run','walk','guard','spell_prepare'].includes(action);
 const frog=!!m.frogBody,murloc=!frog&&!a.drownedReef&&a.kind==='shore_goblin';
 const rawPose=suppliedPose||(a.merlockSleeping?(frog?bullywugSleepPose(m,a,t):shoreSleepPose(m,a,t)):paddle?shoreSwimPose(m,a,t):poseAt(m,action,frame));
 const carry=['idle','walk','run','guard','ready'].includes(action)&&!paddle&&!a.merlockSleeping;
 const pose=frog?bullywugArtPose(rawPose,carry):rawPose,p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)]));
 const pal={...m.palette,...(frog||a.shoreColor===undefined?{}:SHORE_COLORS[((a.shoreColor%3)+3)%3])},q=[],role=a.shoreRole||'spear';
 const add=(bone,id,bones,fn,depth=p[bone].depth,attachmentOrder)=>{if(m.visibility?.[bone]?.[d]!==false)q.push({bone,id,bones,depth,fn,attachmentOrder});};
 const normalize=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],subtract=(a,b)=>a.map((v,i)=>v-b[i]);
 const forward=normalize(subtract(pose.nose,pose.head)),rawUp=subtract(pose.headTop,pose.head),dot=rawUp.reduce((s,v,i)=>s+v*forward[i],0),up=normalize(rawUp.map((v,i)=>v-forward[i]*dot)),side=normalize(cross(forward,up));
 const at=(origin,x,y,z)=>projectPoint(origin.map((v,i)=>v+side[i]*x+forward[i]*y+up[i]*z),d),head=(x,y,z)=>at(pose.head,x,y,z);
 const bodyUp=normalize(subtract(pose.chest,pose.pelvis)),bodySide=normalize(cross(forward,bodyUp)),bodyForward=normalize(cross(bodyUp,bodySide));
 const body=(x,y,z)=>projectPoint(pose.pelvis.map((v,i)=>v+bodySide[i]*x+bodyForward[i]*y+bodyUp[i]*z),d),bodyLength=Math.hypot(...subtract(pose.chest,pose.pelvis));
 const hull=points=>{const sorted=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y),turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];for(const v of sorted){while(lo.length>1&&turn(lo.at(-2),lo.at(-1),v)<=0)lo.pop();lo.push(v);}for(const v of sorted.slice().reverse()){while(hi.length>1&&turn(hi.at(-2),hi.at(-1),v)<=0)hi.pop();hi.push(v);}return lo.slice(0,-1).concat(hi.slice(0,-1));};
 const solid=(fn,rx,ry,rz,color)=>{const points=[];for(const z of [-.86,0,.86])for(let i=0;i<12;i++){const a=i*Math.PI/6,r=Math.sqrt(1-z*z);points.push(fn(Math.cos(a)*rx*r,Math.sin(a)*ry*r,z*rz));}points.push(fn(0,0,rz),fn(0,0,-rz));pixelPolygon(c,hull(points),color);};
 const volume=(fn,cx,cy,cz,rx,ry,rz,color)=>solid((x,y,z)=>fn(x+cx,y+cy,z+cz),rx,ry,rz,color);
 const polygon=(points,color)=>pixelPolygon(c,points,color);
 // Draw each articulated chain as one skin silhouette, then fill across its joints.
 const limb=(segments,edge)=>{
  for(const [a,b,r1,r2,color] of segments){
   const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,nx=-dy/n,ny=dx/n;
   const x=r1+(edge ? (frog||murloc?.2:.65) : 0),y=r2+(edge ? (frog||murloc?.2:.65) : 0),ink=edge?(frog?pal.body:murloc?pal.body:pal.shade):color;
   polygon([{x:a.x+nx*x,y:a.y+ny*x},{x:b.x+nx*y,y:b.y+ny*y},
    {x:b.x-nx*y,y:b.y-ny*y},{x:a.x-nx*x,y:a.y-ny*x}],ink);
   ellipse(c,a.x,a.y,x,x,ink);ellipse(c,b.x,b.y,y,y,ink);
  }
 };
 const skin=segments=>{limb(segments,true);limb(segments,false);};
 const capsule=(...segment)=>skin([segment]);
 const rear=d>=3&&d<=5;
 for(const s of ['L','R']){
  add('hip'+s,'Shore leg '+s,['hip'+s,'knee'+s,'ankle'+s,'foot'+s],()=>{
   skin([[p['hip'+s],p['knee'+s],m.shape.legWidth*.72,m.shape.legWidth*.5,pal.body],
    [p['knee'+s],p['ankle'+s],m.shape.legWidth*.5,m.shape.legWidth*.33,pal.body],
    [p['ankle'+s],p['foot'+s],1.4,1.7,pal.body]]);
   const foot=pose['foot'+s],ankle=pose['ankle'+s],baseFwd=normalize(subtract(foot,ankle)),fwd=frog?normalize([baseFwd[0]*.27,Math.max(.65,baseFwd[1]),baseFwd[2]*.35]):baseFwd,lateral=normalize(cross(fwd,bodyUp));
   const toe=(x,y)=>projectPoint(foot.map((v,i)=>v+lateral[i]*x+fwd[i]*y),d);
   const outline=[[-3,-2],[3,-2],[4.5,4],[2,3],[1.5,5],[0,3.5],[-2,5],[-2.5,3],[-5,4]].map(([x,y])=>toe(x*(frog?1.45:1),y*(frog?1.22:1)));polygon(outline,pal.outline);
   polygon([[-2,-1],[2,-1],[3.5,3],[1,3],[0,4],[-2,3],[-3.5,3]].map(([x,y])=>toe(x*(frog?1.45:1),y*(frog?1.22:1))),pal.fin);
   if(frog)for(const x of [-3,0,3]){const k=toe(x,3.3);ellipse(c,k.x,k.y,1,1,pal.finLight);}
  },(p['hip'+s].depth+p['foot'+s].depth)/2);
  add('shoulder'+s,'Shore arm '+s,['shoulder'+s,'elbow'+s,'hand'+s],()=>{
   const shoulder=p['shoulder'+s],root=murloc?{x:shoulder.x*.8+p.chest.x*.2,y:shoulder.y*.8+p.chest.y*.2}:shoulder;
   const arm=[[root,p['elbow'+s],m.shape.armWidth*(murloc?.93:.9),m.shape.armWidth*.58,pal.body],
    [p['elbow'+s],p['hand'+s],m.shape.armWidth*.6,m.shape.armWidth*.38,pal.body]];
   if(s==='R')arm.push([p.handR,p.gripR,1.3,1.6,pal.body]);
   skin(arm);
   if(s==='R'&&!a.drownedReef)return;
   const h=p['hand'+s],elbow=p['elbow'+s],span=Math.hypot(h.x-elbow.x,h.y-elbow.y)||1;
   const tip={x:h.x+(h.x-elbow.x)*2.6/span,y:h.y+(h.y-elbow.y)*2.6/span};
   paintExplorerPart(c,'palm',{k:pal.outline,s:pal.shade,b:pal.fin,l:pal.finLight},h,tip,4.7,d>=5);
   for(const k of [-1,0,1]){const end={x:h.x+k*(frog?2.7:2),y:h.y+3.5-Math.abs(k)};pixelLine(c,{x:h.x+k*1.4,y:h.y+1},end,pal.fin,1.5);if(frog)ellipse(c,end.x,end.y,.9,.9,pal.finLight);}
  },(p['hand'+s].depth+p['shoulder'+s].depth)/2);
 }
 add('chest','Shore neck',['chest','head'],()=>{
  for(const edge of [true,false])for(let i=0;i<=8;i++){const t=i/8,r=5.2-t*2+(edge?1:0);ellipse(c,p.chest.x+(p.head.x-p.chest.x)*t,p.chest.y+(p.head.y-p.chest.y)*t,r,r,edge?pal.shade:pal.body);}
 },Math.min(p.head.depth,p.chest.depth)-4);
 add('chest','Shore body',['pelvis','chest'],()=>{
  const w=m.shape.bodyWidth;
  if(frog){
   // The low rounded belly projects forward and wider than the fishfolk
   // ribcage in front, profile, back, hunch and swimming poses.
   volume(body,0,2.7,bodyLength*.15,w*1.21,9.5,bodyLength*.5+6.6,pal.shade);
   volume(body,0,2.7,bodyLength*.15,w*1.21-1,8.7,bodyLength*.5+5.8,pal.body);
   volume(body,-1.6,-.2,bodyLength*.50,w*.69,6.1,bodyLength*.5+3.2,pal.light);
   if(!rear){
    volume(body,0,7.9,-1.8,w*.86,4.0,6.2,'#9f9f69');
    volume(body,0,8.8,-1.5,w*.79,3.3,5.4,pal.cream);
   }
  }else{
   volume(body,0,1,bodyLength*.35,w*.95,6.3,bodyLength*.5+5.5,pal.shade);
   volume(body,0,1,bodyLength*.35,w*.95-1,5.5,bodyLength*.5+4.8,pal.body);
   volume(body,-2,-1,bodyLength*.6,w*.52,4.2,bodyLength*.5+2.5,pal.light);
  }
  for(const s of ['L','R'])capsule(p.pelvis,p['hip'+s],3.3,2.8,pal.body);
  // Cream throat is an anatomical volume, not a diagonal paper wedge.
  if(!rear&&!frog){volume(body,0,5,-1,w*.63,2.6,5,pal.cream);}
  if(a.drownedReef){
   // Three reef-worn rib plates visible through the cool belly tone.
   if(!rear)for(let i=0;i<3;i++){const v=body(0,6.4,-2+i*2),q=body(2.8-i*.3,6.5,-2+i*2);pixelLine(c,v,q,pal.shade,1);pixelLine(c,{x:v.x,y:v.y-1},{x:q.x,y:q.y-1},pal.bone,1);}
   if(!rear){const a=body(-2.4,6.8,bodyLength*.55),b=body(1.5,6.8,bodyLength*.35);pixelLine(c,a,b,'#554858',2);pixelLine(c,a,{x:a.x+2,y:a.y+1},'#b2b6a0',1);} const b=body(-5.4,0,bodyLength*.62),center=body(0,0,bodyLength*.62);if(b.depth>center.depth+.25){ellipse(c,b.x,b.y,2.3,2.1,pal.outline);ellipse(c,b.x,b.y-.3,1.65,1.6,pal.bone);c.fillStyle=pal.shade;c.fillRect(Math.round(b.x),Math.round(b.y),1,1);}
  }
 },(p.pelvis.depth+p.chest.depth)/2);
 add('pelvis','Shore kelp belt',['pelvis'],()=>{
  volume(body,0,0,0,6.5,4.7,1,pal.wood);
  for(const y of [-4.5,4.5])for(const x of [-3.3,0,3.3]){
   polygon([[x-1.8,y,.2],[x+1.8,y,.2],[x+1.2,y,-4.8],[x-.5,y,-7],[x-1.5,y,-4]].map(v=>body(...v)),pal.outline);
   polygon([[x-1.1,y+.1,0],[x+1.1,y+.1,0],[x+.6,y+.1,-4.5],[x-.4,y+.1,-5.7]].map(v=>body(...v)),pal.leaf);
  }
  if(!rear){const b=body(0,5,0);ellipse(c,b.x,b.y,2.5,3,pal.bone);pixelLine(c,{x:b.x-1,y:b.y-1.5},{x:b.x+1,y:b.y+1.5},pal.wood);}
 },p.pelvis.depth+.3);
 add('head','Shore skull',['head','headTop','nose'],()=>{
  const w=m.shape.headWidth*.84,h=m.shape.headHeight*.82;
  if(frog){
   // Broad low amphibian skull, raised paired orbital domes, no fins or crest.
   volume(head,0,2,-.5,w*1.17,7.6,h*.66,pal.outline);
   volume(head,0,2,-.15,w*1.17-.9,6.9,h*.66-.6,pal.body);
   volume(head,-.5,1.6,1.25,w*.89,5.4,h*.46,pal.light);
   volume(head,0,6.2,-2.1,w*.90,3.8,2.7,pal.body);
   if(!rear){volume(head,0,7.0,-1.4,w*.64,2.6,1.5,pal.light);}
   if(rear)for(const sign of [-1,1]){const e=head(sign*m.shape.headWidth*.64,1.7,4.0);ellipse(c,e.x,e.y,4.0,3.3,pal.shade);ellipse(c,e.x,e.y-.15,3.35,2.7,pal.body);ellipse(c,e.x-.3,e.y-1.3,1.9,1.1,pal.light);}
   if(!rear){const n1=head(-1.8,8.4,-.9),n2=head(1.8,8.4,-.9);for(const n of [n1,n2]){c.fillStyle=pal.shade;c.fillRect(Math.round(n.x),Math.round(n.y),1,1);}}
   return;
  }
  volume(head,0,1.5,.8,w,7,h,pal.outline);
  volume(head,0,1.5,1,w-1,6.3,h-.7,pal.body);
  volume(head,-1,1.2,2.2,w-2,5,h*.55,pal.light);
  // Cheeks taper into the same muzzle in front, profile and rear diagonals.
  volume(head,0,5.8,-1.8,w*.75,3.6,3,pal.body);
 });
 if(!rear)add('chest','Shore throat',['chest','jaw'],()=>{
  volume(body,0,6,-.8,m.shape.bodyWidth*.6,2.8,5.7,pal.cream);
  const bottom=body(0,6,0),top=at(pose.jaw,0,0,-1);
  capsule(bottom,top,4.4,3.6,pal.cream);
  // The donor hunch projects its pelvis above the chin in a front view.
  // A rounded lower throat keeps the pale underside readable beneath it.
  volume((x,y,z)=>at(pose.jaw,x,y,z),0,-1,-3,4.8,3.3,5,pal.cream);
 },p.head.depth+.4,{anchors:['Shore skull'],behind:false});
 if(!frog)add('crest','Shore dorsal crest',['crest','crestTip'],()=>{
  const expected=head(0,-3.2,6),offset={x:p.crest.x-expected.x,y:p.crest.y-expected.y},fan=points=>points.map(v=>{const p=head(...v);return {x:p.x+offset.x,y:p.y+offset.y};});
  // Three joined longitudinal spines plus small lateral spines retain thickness
  // and a recognizable silhouette from behind; no single triangular sail.
  const fins=murloc?[
   [[-.8,-1,5],[-2.7,-5,11],[0,-5,13],[2.7,-5,11],[.8,-3,4]],
   [[-.8,-6,4],[-3,-10,10],[0,-11,12],[3,-10,10],[.8,-7,3]],
   [[-.75,-10,2],[-2.6,-14,7],[0,-15,9],[2.6,-14,7],[.75,-11,1]]
   ]:[[[-2,-1,5],[0,-5,13],[2,-7,6]], [[-2,-5,6],[0,-11,14],[2,-12,3]], [[-2,-10,4],[0,-16,10],[2,-14,-1]], [[-2,-3,5],[-8,-7,11],[-5,-5,3]],[[2,-3,5],[8,-7,11],[5,-5,3]]];
  for(const points of fins){const projected=fan(points);polygon(hull(projected.flatMap(p=>[{x:p.x-1,y:p.y},{x:p.x+1,y:p.y}])),pal.outline);polygon(projected,pal.fin);pixelLine(c,projected[0],projected[1],pal.finLight,1);}
 },p.head.depth+(rear?3:-2));
 for(const s of ['L','R']){
  if(!frog)add('fin'+s,'Shore cheek fin '+s,['fin'+s],()=>{
   const sign=s==='L'?1:-1,origin=pose['fin'+s],fn=v=>at(origin,...v);
   polygon([[0,0,-1],[sign*4,-5,3],[sign*3,-3,-1],[sign*2,-5,-3],[0,-1,-3]].map(fn),pal.outline);
   polygon([[sign*.7,-.6,-1],[sign*3,-3.8,1.5],[sign*2,-2.5,-1],[sign*1.5,-3.4,-2]].map(fn),pal.fin);
  },p['fin'+s].depth+.2);
  const eye='eye'+s;add(eye,'Shore eye '+s,[eye],()=>{
   if(frog){
    const sign=s==='L'?1:-1,ex=m.shape.headWidth*.68*sign,eyeCenter=head(ex,2.6,4.2);
    // Back view shows the green bulges without painting eyes through the skull.
    const far=(d===2&&s==='R')||(d===6&&s==='L');if(far)return;
    const w=3.7;
    ellipse(c,eyeCenter.x,eyeCenter.y,w+1,w+1,pal.shade);ellipse(c,eyeCenter.x,eyeCenter.y,w,w,pal.body);
    if(!rear){ellipse(c,eyeCenter.x,eyeCenter.y,w-.8,w-1.0,pal.eye);if(a.merlockSleeping){pixelLine(c,{x:eyeCenter.x-2,y:eyeCenter.y},{x:eyeCenter.x+2,y:eyeCenter.y},pal.shade,1);return;}
     pixelLine(c,{x:eyeCenter.x-2,y:eyeCenter.y+.3},{x:eyeCenter.x+2,y:eyeCenter.y+.3},pal.outline,1.6);c.fillStyle=pal.bone;c.fillRect(Math.round(eyeCenter.x-1),Math.round(eyeCenter.y-1.8),1,1);}
    else ellipse(c,eyeCenter.x-.5,eyeCenter.y-1.2,w*.52,w*.35,pal.light);
    return;
   }
   const e=p[eye];if(a.drownedReef){const far=(d===2&&s==='R')||(d===6&&s==='L');if(far||rear)return;ellipse(c,e.x,e.y,3.6,4.2,pal.outline);ellipse(c,e.x,e.y,2.7,3.1,'#b7d3ba');ellipse(c,e.x+.4,e.y+.2,1.15,1.45,'#dce6cf');return;}if(a.merlockSleeping){pixelLine(c,{x:e.x-2,y:e.y},{x:e.x+2,y:e.y},pal.shade,1.5);return;}
   const visibleFar=(d===1&&s==='R')||(d===7&&s==='L'),width=visibleFar?2.2:3.2;
   ellipse(c,e.x,e.y,width+1,4.6,pal.shade);ellipse(c,e.x,e.y,width,3.7,pal.eye);
   pixelLine(c,{x:e.x+.5,y:e.y-2},{x:e.x+.5,y:e.y+1.8},pal.outline,1.5);
   c.fillStyle=pal.bone;c.fillRect(Math.round(e.x-1),Math.round(e.y-2),1,1);
  },p[eye].depth+2);
 }
 add('jaw','Shore jaw',['jaw'],()=>{
  const jaw=(x,y,z)=>at(pose.jaw,x,y,z);
  volume(jaw,0,2,-.2,frog?7.2:6.3,4,2.5,pal.outline);volume(jaw,0,2,0,frog?6.5:5.7,3.5,1.9,pal.cream);
 },p.jaw.depth+1);
 add('mouth','Shore mouth',['mouth'],()=>{
  const j=frog?head(0,8.7,-3.15):murloc?head(0,8.0,-2.6):p.mouth,profile=d===2||d===6,diagonal=d===1||d===7,rx=profile?3.8:diagonal?5.2:6.3,ry=2.8;
  const u=normalize([head(0,0,1).x-head(0,0,0).x,head(0,0,1).y-head(0,0,0).y,0]),right={x:-u[1],y:u[0]};
  const mouth=(x,y)=>({x:j.x+right.x*x+u[0]*y,y:j.y+right.y*x+u[1]*y});
  const ring=(x,y,color)=>{const points=[];for(let i=0;i<12;i++){const a=i*Math.PI/6;points.push(mouth(Math.cos(a)*x,Math.sin(a)*y));}polygon(points,color);};
  if(frog){
   const opened=/attack|bite|cast|spell|cry/.test(action),width=rx*1.08;
   if(opened){ring(width,ry*.75,pal.outline);ring(width-.6,ry*.55,pal.mouth);pixelLine(c,mouth(-width*.5,-.6),mouth(width*.5,-.6),'#a97a66',1);}
   else{pixelLine(c,mouth(-width,0),mouth(-width*.48,-.7),pal.shade,1.5);pixelLine(c,mouth(-width*.48,-.7),mouth(width*.5,-.7),pal.shade,1.5);pixelLine(c,mouth(width*.5,-.7),mouth(width,0),pal.shade,1.5);}
   return;
  }
  if(murloc&&!/attack|unarmed|spear|club|bite|cast|spell|cry/.test(action)){pixelLine(c,mouth(-rx*.85,0),mouth(-rx*.35,-.5),pal.mouth,1.2);pixelLine(c,mouth(-rx*.35,-.5),mouth(rx*.35,-.5),pal.mouth,1.2);pixelLine(c,mouth(rx*.35,-.5),mouth(rx*.85,0),pal.mouth,1.2);pixelLine(c,mouth(-rx*.32,1),mouth(rx*.32,1),pal.cream,1);return;}
  ring(rx+1,ry+1,pal.outline);ring(rx,ry,pal.mouth);
  for(const x of profile?[-1,1]:[-rx*.65,0,rx*.65])polygon([mouth(x-.7,ry-.5),mouth(x+.7,ry-.5),mouth(x,ry-2)],pal.bone);
  pixelLine(c,mouth(-rx*.5,-ry+.5),mouth(rx*.5,-ry+.5),pal.fin,1);
 },p.mouth.depth+2);
 if(role==='healer')add('chest','Shore healer shells',['chest'],()=>{
  const y=bodyLength*.25;pixelLine(c,body(-5,5,y+2),body(0,6,y),pal.leaf,1);pixelLine(c,body(0,6,y),body(5,5,y+2),pal.leaf,1);
  for(const x of [-3,0,3]){const s=body(x,6,y+(x===0?-1:0));ellipse(c,s.x,s.y,1.4,1.8,pal.bone);}
 },p.head.depth+2.5);
 // The native grip remains the pivot. Carried weapons lean outward from the
 // face; actual attack and cast clips keep the source attachment direction.
 const h=p.gripR,carried=['idle','walk','run','guard','spell_prepare','ready'].includes(action),tipWorld=(frog||murloc)&&carry&&role==='spear'?pose.gripR.map((v,i)=>v+(i===0?4:i===1?(murloc?16:13):(murloc?16:19))):pose.weaponTipR.map((v,i)=>v+(carried?-side[i]*5-forward[i]*4:0)),tip=projectPoint(tipWorld,d),dx=tip.x-h.x,dy=tip.y-h.y,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
 if(!a.merlockSleeping&&!a.drownedReef)add('gripR','Shore weapon',['handR','gripR','weaponTipR'],()=>{
  const length=role==='melee'?.48:role==='healer'?.76:.92,end={x:h.x+dx*length,y:h.y+dy*length},base={x:h.x-dx*.22,y:h.y-dy*.22};
  pixelLine(c,base,end,pal.outline,3);pixelLine(c,base,end,pal.wood,1.7);
  const at=(x,y)=>({x:end.x-uy*x+ux*y,y:end.y+ux*x+uy*y});
  if(role==='melee'){
   polygon([at(-3,-3),at(-4,3),at(-2,7),at(2,7),at(4,3),at(3,-3)],pal.outline);
   polygon([at(-2,-2),at(-3,2),at(-1,6),at(1,6),at(3,2),at(2,-2)],pal.wood);
   pixelLine(c,at(-2,2),at(2,2),pal.bone,1);
  }else if(role==='spear'){
   polygon([at(0,10),at(-3,2),at(0,-2),at(3,2)],pal.outline);polygon([at(0,8),at(-2,2),at(0,0),at(2,2)],pal.bone);
   pixelLine(c,at(-2,-1),at(-4,-9),pal.leaf,2);pixelLine(c,at(2,-2),at(3,-6),pal.leaf,1.5);
  }else{
   // Forked kelp crook and an inset shell/stone distinguish it from an eyeball.
   pixelLine(c,at(0,-1),at(-4,4),pal.wood,3);pixelLine(c,at(-4,4),at(-2,9),pal.wood,2);pixelLine(c,at(0,-1),at(4,5),pal.wood,2);
   polygon([at(0,7),at(-2,3),at(0,0),at(2,3)],pal.bone);polygon([at(0,5.5),at(-1,3),at(0,1.5),at(1,3)],pal.light);
   for(const side of [-1,1])polygon([at(side*3,4),at(side*6,7),at(side*5,1),at(side*2,1)],pal.leaf);
  }
 },(p.gripR.depth+p.weaponTipR.depth)/2+.8);
 if(!a.merlockSleeping&&!a.drownedReef)add('gripR','Shore grip R',['handR','gripR'],()=>{
  ellipse(c,h.x,h.y,3,2.8,pal.outline);ellipse(c,h.x,h.y,2.5,2.2,pal.fin);
  // The shaft passes between the thumb and curled fingers, rather than next
  // to a hanging open hand. Knuckles cross it in all projected views.
  for(const k of [-1,0,1])pixelLine(c,{x:h.x-uy*1.5+ux*k,y:h.y+ux*1.5+uy*k},{x:h.x+uy*1.7+ux*k,y:h.y-ux*1.7+uy*k},pal.finLight,1);
  ellipse(c,h.x+uy*2,h.y-ux*2,1.2,1.4,pal.fin);
 },p.gripR.depth+3,{anchors:['Shore weapon'],behind:false});
 if(frog||a.drownedReef||murloc){
  // Static camera-side anatomy, not per-frame hand/pelvis depth crossings.
  // The whole belt stays attached to pelvis in every walking frame.
  const sn=Math.sin(d*Math.PI/4),near=side=>Math.abs(sn)<.1?false:((frog||murloc)?(side==='L'?1:-1):(side==='R'?1:-1))*sn>0;
  for(const part of q){const id=part.id,side=id.slice(-1);
   if(id.startsWith('Shore leg '))part.depth=near(side)?(frog||murloc?3.2:1):-8;
   else if(id==='Shore body')part.depth=0;
   else if(id==='Shore kelp belt')part.depth=3;
   else if(id==='Shore neck')part.depth=2;
   else if(id==='Shore dorsal crest')part.depth=rear?10:3.5;
   else if(id.startsWith('Shore cheek fin '))part.depth=near(side)?7:3.7;
   else if(id.startsWith('Shore arm '))part.depth=near(side)||Math.abs(sn)<.1&&!rear?5:-7;
   else if(id==='Shore skull')part.depth=6;
   else if(id==='Shore throat')part.depth=7;
   else if(id==='Shore jaw')part.depth=rear?4:8;
   else if(id==='Shore mouth')part.depth=rear?4.1:9;
   else if(id.startsWith('Shore eye '))part.depth=11;
   else if(id==='Shore weapon')part.depth=near('R')||Math.abs(sn)<.1&&!rear?5.2:-6.8;
   else if(id==='Shore grip R')part.depth=near('R')||Math.abs(sn)<.1&&!rear?5.4:-6.6;
  }
  paintLayers(q,m,d,c,p,true);
 }else paintLayers(q,m,d,c,p);
 if(a.merlockSleeping&&a.hp>0){
  const z=(x,y,w)=>{c.fillRect(x,y,w,1);for(let i=1;i<w-1;i++)c.fillRect(x+w-1-i,y+i,1,1);c.fillRect(x,y+w-1,w,1);};
  if(frog){
   for(let i=0;i<3;i++){const age=(t*.42+i/3)%1,w=age>.55?5:3,x=Math.round(p.head.x+5+age*9),y=Math.round(p.head.y-6-age*24);c.save();c.globalAlpha*=Math.min(1,(1-age)*2.7);c.fillStyle='#cadce8';z(x,y,w);c.restore();}
  }else{
   const x=Math.round(p.head.x+6),y=Math.round(p.head.y-12-Math.sin(t*2)*2);c.fillStyle='#cadce8';z(x,y,4);
  }
 }
}
