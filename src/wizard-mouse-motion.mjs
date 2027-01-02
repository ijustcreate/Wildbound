import data from './wizard-mouse-data.mjs';
import {facingIndex,poseAt,projectPoint,validateMotion} from './player-motion.mjs';
import {pixelLine,pixelVolume,pixelPolygon} from './pixel-shapes.mjs';
import {validateSprite} from './pixels.mjs';
import {paintLayers} from './render-order.mjs';
import {drawSquirrelTail} from './squirrel-tail-art.mjs';
const kind='wizard_mouse',palette={outline:'#49352d',shade:'#7d523e',body:'#a97753',light:'#cca379',belly:'#e0c5a0',bellyShade:'#ad8c75',ear:'#cd9b99',skin:'#b27c7e',skinLight:'#e6bcac',eye:'#332a2b',hat:'#584465',hatLight:'#8f789e',hatShade:'#392b4d',band:'#b79a63',bandLeather:'#56404a'};
const stock={version:1,type:kind,name:'Field mouse / NPC 6271',...data,palette,shape:{bodyWidth:4.1,headWidth:3.35,earWidth:2.3},visibility:Object.fromEntries(Object.keys(data.joints).map(name=>[name,Array(8).fill(true)]))};
export const defaultWizardMouseMotion=()=>structuredClone(stock);
export const wizardMouseMotion=defaultWizardMouseMotion();
export function validateWizardMouseMotion(m){return m?.type===kind&&validateMotion(m,stock)&&Object.values(m.boneSprites||{}).every(v=>v&&Object.entries(v).every(([d,s])=>Number.isInteger(+d)&&+d>=0&&+d<8&&validateSprite(s)&&Number.isFinite(s.x)&&Number.isFinite(s.y)));}
export function replaceWizardMouseMotion(m){if(!validateWizardMouseMotion(m))throw Error('Invalid wizard mouse rig');const copy=structuredClone(m);for(const k of Object.keys(wizardMouseMotion))delete wizardMouseMotion[k];Object.assign(wizardMouseMotion,copy);}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(p,q,s=1)=>p.map((v,i)=>v+q[i]*s);
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const pixel=(c,x,y,color,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function cluster(c,a,b,ra,rb,pal){
 const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
 const outline=(inset=0,offset=0)=>{const r0=Math.max(.5,ra-inset),r1=Math.max(.5,rb-inset),point=(t,w)=>({x:a.x+dx*t+nx*w,y:a.y+dy*t+ny*w+offset});return [point(-.22,0),point(-.09,r0*.7),point(.2,r0),point(.7,r1),point(1.10,r1*.7),point(1.2,0),point(1.10,-r1*.7),point(.7,-r1),point(.2,-r0),point(-.09,-r0*.7)];};
 pixelPolygon(c,outline(),pal.outline);pixelPolygon(c,outline(.55),pal.body);
 const light=ny<0?1:-1;
 pixelPolygon(c,[{x:a.x+nx*ra*.55*light,y:a.y+ny*ra*.55*light-1},{x:b.x+nx*rb*.55*light,y:b.y+ny*rb*.55*light-1},{x:b.x,y:b.y-1},{x:a.x,y:a.y-1}],pal.light);
}
// Professor Ashwick wears a miniature of the native crooked felt witch hat.
// Skull-local integer-pixel silhouettes, S/SW/W/NW/N/NE/E/SE. The bent point
// leans backwards, the band stays close to the crown, and the broad brim
// lifts clear of the eyes. Geometry is cached once; no raster scaling per frame.
const miniHatFront=[[2,2],[0,3],[-1,2],[-1,1],[-2,1],[-2,2],[-3,2],[-3,3],[-3,3],[-4,3]];
const miniHatDiagonal=[[4,4],[2,5],[0,4],[-1,2],[-1,2],[-2,2],[-2,3],[-3,3],[-3,3],[-4,3]];
const miniHatSide=[[5,5],[2,5],[0,4],[-1,3],[-2,2],[-2,2],[-3,2],[-3,3],[-4,3],[-4,3]];
const miniHatBackDiagonal=[[4,4],[2,4],[0,3],[-1,2],[-2,2],[-2,2],[-3,2],[-3,3],[-3,4],[-4,4]];
const miniHatBack=[[-2,-2],[-3,0],[-2,1],[-1,1],[-2,2],[-2,2],[-2,3],[-3,3],[-3,3],[-4,4]];
const reflect=rows=>rows.map(([a,b])=>[-b,-a]);
const miniHatCrowns=[miniHatFront,miniHatDiagonal,miniHatSide,miniHatBackDiagonal,miniHatBack,reflect(miniHatBackDiagonal),reflect(miniHatSide),reflect(miniHatDiagonal)];
function buildMiniHat(d){
 const rows=miniHatCrowns[d],cells=new Map(),write=(x,y,k)=>cells.set(x+','+y,{x,y,k});
 const put=(y,a,b,k)=>{for(let x=a;x<=b;x++)write(x,y,k);};
 // The brim is an elliptical, slightly upswept strip with a readable dark
 // underside; the outer pixels are not connected to the crown's outline.
 const side=d===2||d===6,back=d>=3&&d<=5;
 put(-4,-5,5,'hatShade');put(-3,-6,6,'hatShade');put(-2,-7,7,'hatShade');put(-1,side?-5:-4,side?5:4,'hatShade');
 put(-3,-5,5,'hat');put(-2,-6,6,'hat');put(-2,-5,-3,'hatLight');if(back)put(-1,-3,3,'hat');
 if(side){write(d===2?-7:7,-3,'hatShade');write(d===2?-6:6,-3,'hatLight');}
 // Contiguous mass with a one- or two-pixel crooked cloth tip above the
 // taper. Use the left plane as the light face, not a mirrored highlight.
 for(let j=0;j<rows.length;j++){
  const y=-13+j,[a,b]=rows[j];put(y,a,b,'hatShade');
  if(b-a>=2){put(y,a+1,b-1,'hat');if(j>=2&&j<=7){write(a+1,y,'hatLight');if(j>=5&&j<=7&&b-a>=5)write(a+2,y,'hatLight');}}
  if(j===1&&b-a>=2)write(a+1,y,'hatLight');
 }
 const [a,b]=rows.at(-1);put(-4,a+1,b-1,'bandLeather');
 // Cast brass clasp only where the band actually faces the viewer.
 if(!back){const buckle=d===1||d===2?-2:d===6||d===7?2:0;write(buckle,-4,'clasp');write(buckle+1,-4,'band');}
 return [...cells.values()];
}
const miniHatViews=Array.from({length:8},(_,d)=>buildMiniHat(d));
// Keep the same witch hat on an injured or fallen head, not pointing at the
// world sky like a detached prop. Quantized pixel positions retain hard edges.
const miniHatTilted=miniHatViews.map(view=>Array.from({length:8},(_,turn)=>{
 if(turn===0)return view;
 const theta=turn*Math.PI/4,c=Math.cos(theta),s=Math.sin(theta),cells=new Map();
 for(const p of view){const x=Math.round(p.x*c-p.y*s),y=Math.round(p.x*s+p.y*c);cells.set(x+','+y,{x,y,k:p.k});}
 return [...cells.values()];
}));
export function drawWizardMouseHat(c,h,d,pal,head=null){
 const x=Math.round(h.x),y=Math.round(h.y),angle=head?Math.atan2(h.x-head.x,head.y-h.y):0;
 const turn=(Math.round(angle/(Math.PI/4))+8)%8;
 for(const p of miniHatTilted[d][turn])pixel(c,x+p.x,y+p.y,p.k==='clasp'?'#ead195':p.k==='bandLeather'?(pal.bandLeather??'#56404a'):pal[p.k]);
}
export function mouseClip(actor,model=wizardMouseMotion,time=0){
 if(model.clips[actor.animationAction])return actor.animationAction;
 if(actor.hp<=0)return 'death';
 if(actor.attack>0)return 'attack';
 if(actor.hit>0)return 'hurt';
 if(actor.moving)return actor.startled||(actor.startledUntil||0)>time?'scurry':'walk';
 return 'idle';
}
export function drawWizardMouse(c,actor,time,model=wizardMouseMotion,supplied=null){
 const clipName=mouseClip(actor,model,time),clip=model.clips[clipName],d=facingIndex(actor.faceX??0,actor.faceY??1);
 const frame=actor.playerFrame??(Number.isFinite(actor.poseTime)?actor.poseTime*(clip.length-1):time*clip.fps+(actor.phase||0));
 const pose=supplied||poseAt(model,clipName,frame),p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),q=[],pal=model.palette,s=model.shape;
 const body={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline},skin={body:pal.skin,shade:pal.skin,light:pal.skinLight,outline:pal.outline},cream={body:pal.belly,shade:pal.bellyShade,light:pal.belly,outline:pal.shade};
 const l=(id,bone,bones,fn,depth=p[bone].depth)=>{if(model.visibility?.[bone]?.[d]!==false)q.push({id,bone,bones,depth,fn});};
 // Tail has five explicit donor-driven hinges; tapered skin with restrained rings.
 const tail=['tailBase','tailA','tailMid','tailB','tailTip'],squirrel=model.type==='squirrel'&&model.squirrelMouseRevision===1;
 if(squirrel){
  l('Squirrel curled feathered tail','tailBase',tail,()=>drawSquirrelTail(c,p,pal,s,d),(p.tailBase.depth+p.tailMid.depth+p.tailTip.depth)/3);
 }else for(let i=0;i<tail.length-1;i++){
  const a=tail[i],b=tail[i+1];
  l('Mouse tail '+i,a,[a,b],()=>{
   pixelLine(c,p[a],p[b],pal.outline,i===0?2:1);
   pixelLine(c,{x:p[a].x,y:p[a].y-.5},{x:p[b].x,y:p[b].y-.5},i<2?pal.skin:pal.ear,1);
   if(i<3){const t=mix(pose[a],pose[b],.55),v=projectPoint(t,d);pixel(c,v.x,v.y,pal.skinLight);}
  },(p[a].depth+p[b].depth)/2-.2);
 }
 for(const side of ['L','R'])for(const [upper,lower,paw,foot] of [['shoulder','elbow','frontPaw','forefoot'],['hip','knee','rearPaw','hock']]){
  const a=upper+side,b=lower+side,k=paw+side,f=foot+side;
  if(squirrel&&paw==='frontPaw'){
   const other=upper+(side==='L'?'R':'L'),near=p[a].depth>=p[other].depth-.05;
   const torso=(p.pelvis.depth+p.neck.depth)/2+.16,front=d<3||d>5;
   // Near forearm is connected to its shoulder, with a stable layer in
   // front of the chest. Only legitimately raised near paws overlap the
   // lower skull; the eye and muzzle remain the foreground facial parts.
   const depth=near&&front?Math.max(torso+.3,p[k].depth-.12,Math.min(p.head.depth+.8,p[b].depth+.35)):p[k].depth-.12;
   l('Squirrel shoulder '+side,a,[a,b],()=>{
    pixelLine(c,p[a],p[b],pal.outline,3);
    pixelLine(c,p[a],p[b],pal.body,2);
   },near&&front?torso+.23:Math.min(torso-.15,p[a].depth));
   l('Mouse '+paw+' '+side,k,[b,f,k],()=>{
    pixelLine(c,p[b],p[f],pal.outline,2.6);pixelLine(c,p[b],p[f],pal.body,1.8);
    pixelLine(c,p[f],p[k],pal.skin,2);pixelVolume(c,pose[k],1.35,1.6,.7,d,skin);
    if(front)pixel(c,p[k].x,p[k].y,pal.skinLight);
   },depth);
  }else l('Mouse '+paw+' '+side,k,[a,b,f,k],()=>{
   pixelLine(c,p[a],p[b],pal.shade,2);pixelLine(c,p[b],p[f],pal.shade,1);pixelLine(c,p[f],p[k],pal.skin,1);
   pixelVolume(c,pose[k],1.25,1.55,.65,d,skin);
   if(d<3||d>5)pixel(c,p[k].x,p[k].y,pal.skinLight);
  },p[k].depth-.12);
 }
 l('Mouse haunches','pelvis',['pelvis','spine'],()=>pixelVolume(c,pose.pelvis,s.bodyWidth,squirrel?4.5:4,squirrel?4.2:3.7,d,body),p.pelvis.depth+.05);
 l('Mouse torso','chest',['pelvis','spine','chest','neck'],()=>{
  cluster(c,p.pelvis,p.neck,s.bodyWidth,Math.max(2.2,s.bodyWidth*.66),body);
  const upright=pose.head[2]>pose.pelvis[2]+4;
  if(upright||d<3||d>5){
   const belly=mix(pose.pelvis,pose.neck,.53),f=norm(sub(pose.neck,pose.pelvis));
   const base=add(belly,[0,1,-1],1.4),end=add(base,f,3),a=projectPoint(base,d),b=projectPoint(end,d);
   cluster(c,a,b,2.5,2.0,cream);
  }
 },(p.pelvis.depth+p.neck.depth)/2+.16);
 const forward=norm(sub(pose.nose,pose.head)),up=norm(sub(pose.headTop,pose.head)),axis=norm(sub(pose.headSide,pose.head));
 const point=(base,x,y,z)=>add(add(add(base,axis,x),forward,y),up,z);
 l('Mouse skull','head',['head'],()=>pixelVolume(c,pose.head,s.headWidth,squirrel?3.7:3.5,squirrel?3.8:3,d,body),p.head.depth);
 for(const side of ['L','R']){const e='ear'+side,other='ear'+(side==='L'?'R':'L'),near=p[e].depth>=p[other].depth;
  l('Mouse ear '+side,e,[e,'head'],()=>{pixelVolume(c,pose[e],s.earWidth,squirrel?1.25:1.45,squirrel?2.5:2.35,d,{...body,body:pal.ear,light:squirrel?pal.light:pal.skinLight});if(near&&d!==4){pixel(c,p[e].x-1,p[e].y,pal.skin,squirrel?1:2,1);pixel(c,p[e].x,p[e].y-1,squirrel?pal.belly:pal.skinLight);}if(squirrel){pixel(c,p[e].x,p[e].y-3,pal.shade);pixel(c,p[e].x,p[e].y-2,pal.body);}},p.head.depth+(near?.7:-.7));}
 if(d<3||d>5){
  l('Mouse muzzle','muzzle',['head','muzzle','jaw','nose'],()=>{
   if(squirrel){const cheeks=mix(pose.head,pose.muzzle,.72);pixelVolume(c,cheeks,2.8,1.9,1.9,d,cream);}
   cluster(c,p.head,p.muzzle,squirrel?2.1:2.2,squirrel?1.55:1.5,cream);
   cluster(c,p.muzzle,p.nose,squirrel?1.2:1.4,.7,{...cream,body:squirrel?pal.belly:pal.light,shade:pal.shade});
   pixel(c,p.nose.x,p.nose.y,pal.eye);pixel(c,p.nose.x,p.nose.y-1,squirrel?pal.shade:pal.ear);
   if(clipName==='talk'&&Math.floor(time*5)%2===0)pixel(c,p.jaw.x,p.jaw.y,pal.eye);
   else if(d!==2&&d!==6)pixel(c,p.jaw.x,p.jaw.y,'#f3dfbf');
   if(!squirrel){const dx=d<4?-1:1;
   pixel(c,p.nose.x+(d===0?-2:dx*2),p.nose.y+.5,pal.bellyShade);
   if(d===0)pixel(c,p.nose.x+2,p.nose.y+.5,pal.bellyShade);}
  },p.head.depth+1.2);
  for(const side of d===2?['L']:d===6?['R']:['L','R']){const e='eye'+side,near=p[e].depth>=p['eye'+(side==='L'?'R':'L')].depth;
   l('Mouse eye '+side,e,[e,'head'],()=>{pixel(c,p[e].x,p[e].y,pal.eye,near?2:1,1);if(!actor.squirrelSleeping&&Math.floor(time*4)%19!==18&&near)pixel(c,p[e].x,p[e].y-1,'#eadfd4');},p.head.depth+1.5);
  }
 }
 if(!squirrel&&(actor.equipment?.head==='witch_hat_slate'||actor.wizardMouseHat))
  l('Mouse wizard hat','hat',['hat','head'],()=>drawWizardMouseHat(c,p.hat,d,pal,clipName==='death'||clipName==='hurt'||clipName==='hurt_rear'?p.head:null),Math.max(p.head.depth,p.earL.depth,p.earR.depth)+2);
 paintLayers(q,model,d,c,p);return p;
}
