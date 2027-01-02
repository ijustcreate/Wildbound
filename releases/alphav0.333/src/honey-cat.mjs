import data from './graveyard_cat-donor-data.mjs';
import {poseAt,projectPoint,facingIndex,validateMotion} from './player-motion.mjs';
import {pixelVolume,pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {honeyCatCoat} from './honey-cat-coats.mjs';
import {drawRuneboundAntler,drawRuneboundRuff,drawRuneboundTail,runeboundCatCoat} from './runebound-cat-art.mjs';

const stockPalette={body:'#3e4147',shade:'#272f35',light:'#646d70',outline:'#222c30',cream:'#ebe4cd',eye:'#b7ce77',nose:'#ce9b89'};
const headLift={neck:1,head:2.8,jaw:2.8,eyeL:2.8,eyeR:2.8,earL:2.8,earR:2.8};
export function defaultHoneyCat(){
 const model=structuredClone(data);
 for(const [joint,lift] of Object.entries(headLift)){
  model.joints[joint].position[2]+=lift;
  for(const action of ['sleep','death'])for(const key of model.clips[action].keys){
   if(key.joints[joint])key.joints[joint][2]-=lift;
  }
 }
 return {version:1,type:'graveyard_cat',name:'Cemetery cat / Honey rig',...model,palette:{...stockPalette},
  shape:{bodyWidth:4,headRadius:4.5,limbWidth:2.5,tailWidth:2},
  visibility:Object.fromEntries(Object.keys(model.joints).map(n=>[n,Array.from({length:8},(_,d)=>
   !n.startsWith('eye')||(![3,4,5].includes(d)&&!(n==='eyeR'&&d===2)&&!(n==='eyeL'&&d===6)))]))};
}
export const honeyCatMotion=defaultHoneyCat();
export const validateHoneyCat=m=>m?.type==='graveyard_cat'&&validateMotion(m,defaultHoneyCat());
export function replaceHoneyCat(m){if(!validateHoneyCat(m))throw Error('Invalid cemetery cat rig');Object.assign(honeyCatMotion,structuredClone(m));}

function drawCatEar(c,pose,d,side,near,colors,inner){
 const root=pose['ear'+side],sign=side==='L'?-1:1,view=(Math.round(d)+8)%8;
 const profile=view===2||view===6,x=root[0]+sign*.35,y=root[1]-1.1+(profile&&!near?2.25:0);
 const z=Math.max(root[2]-.65,pose.head[2]+2),tipZ=z+(profile&&!near?4.85:5.5);
 const points=[[x-sign*1.7,y-1.55,z],[x+sign*.9,y-.9,tipZ],[x+sign*2.05,y+2,z]];
 pixelPolygon(c,points.map(v=>projectPoint(v,d)),colors.outline);
 pixelPolygon(c,[[x-sign*.8,y-1,z+.7],[x+sign*.82,y-.7,tipZ-1.25],
  [x+sign*1.38,y+1.25,z+.65]].map(v=>projectPoint(v,d)),near?colors.light:colors.body);
 if(view!==4&&!(profile&&!near))pixelPolygon(c,[[x-sign*.18,y-.45,z+.85],[x+sign*.83,y-.36,tipZ-2.35],
  [x+sign*.82,y+.78,z+.78]].map(v=>projectPoint(v,d)),view<=2||view>=6?inner:colors.body);
}

export function drawHoneyCat(c,a,time=0,model=honeyCatMotion,supplied=null){
 const runebound=a.runeboundCat||a.kind==='runebound_cat';
 const action=a.animationAction||(a.hp<=0&&a.hp!==undefined?'death':a.moving?(a.idle==='run'?'run':'walk'):a.idle==='sleep'?'sleep':a.idle==='sit'?'sit':'idle');
 const chosen=model.clips[action]?action:'idle',clip=model.clips[chosen];
 const fixedPose=['sit','sleep'].includes(chosen)||(runebound&&chosen==='death');
 const progress=runebound&&Number.isFinite(a.animationProgress)?a.animationProgress:1;
 const frame=a.playerFrame??(fixedPose?(clip.length-1)*progress:time*clip.fps);
 let pose=supplied||poseAt(model,chosen,frame);
 if(!supplied&&chosen==='sleep'&&a.restBlend<1){
  const standing=poseAt(model,'idle',0);
  pose=Object.fromEntries(Object.entries(pose).map(([joint,coords])=>[joint,coords.map((v,i)=>standing[joint][i]+(v-standing[joint][i])*a.restBlend)]));
 }
 const d=facingIndex(a.faceX,a.faceY),p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),q=[],pal=model.palette;
 // Frodo's stationary lobby gaze is a head-only pose. The neck stays at
 // the original projected pivot, while the head, jaw, eyes and ears rotate
 // together about that pivot. All other cats/animations keep their old path.
 const frodoSeated=a.catCoat==='frodo-tabby'&&!runebound&&!a.voidFamiliar&&!a.moving&&chosen==='sit'&&!supplied;
 const turn=frodoSeated?Math.max(-1.5,Math.min(1.5,Number(a.frodoHeadTurn)||0)):0;
 const lift=frodoSeated?Math.max(0,Math.min(.75,Number(a.frodoHeadLift)||0)):0;
 const hd=(d+turn+8)%8,hv=(Math.round(hd)+8)%8;
 const gaze=turn!==0||lift!==0;
 let headPose=pose,offset={x:0,y:0,depth:0};
 if(gaze){
  headPose={...pose};
  const neck=projectPoint(pose.neck,hd),anchor=p.neck;
  offset={x:Math.round(anchor.x-neck.x),y:Math.round(anchor.y-neck.y),depth:anchor.depth-neck.depth};
  for(const bone of ['head','jaw','eyeL','eyeR','earL','earR']){
   const v=pose[bone];if(!v)continue;
   headPose[bone]=[v[0],v[1],v[2]+lift];
   const h=projectPoint(headPose[bone],hd);
   p[bone]={x:h.x+offset.x,y:h.y+offset.y,depth:h.depth+offset.depth};
  }
 }
 const headDraw=draw=>{
  if(!gaze)return draw();
  c.save();try{c.translate(offset.x,offset.y);return draw();}finally{c.restore();}
 };

 const voidFur={body:'#a69acb',shade:'#645781',light:'#e6def8',outline:'#463c60'};
 const coat=a.voidFamiliar?{...runeboundCatCoat,fur:voidFur,ears:voidFur,eye:'#89f5ed',nose:'#8b6fa2'}:runebound?runeboundCatCoat:a.catCoat==='frodo-tabby'?honeyCatCoat(a):Object.keys(stockPalette).every(key=>pal[key]===stockPalette[key])?honeyCatCoat(a):null;
 const fur=coat?.fur||{body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline};
 const white={...fur,body:pal.cream,light:'#fff4da',shade:'#a9b7a7'};
 const paws=coat?.paws||white,bib=coat?.bib||white,muzzle=coat?.muzzle||white;
 const add=(id,bone,fn,depth=p[bone].depth,view=d)=>{if(model.visibility[bone]?.[view]!==false)q.push({id,bone,bones:[bone],depth,fn});};
 if(runebound)add('Runebound cat plume tail','tailMid',()=>drawRuneboundTail(c,pose,d,chosen,time));
 else add('Cat flexible tail','tailMid',()=>{
  pixelLine(c,p.tailBase,p.tailMid,fur.outline,3);
  if(coat)pixelLine(c,p.tailBase,p.tailMid,fur.body,2);
  pixelLine(c,p.tailMid,p.tailTip,coat?.tip.body||fur.body,2);
 });
 for(const side of['L','R'])for(const[a,b,end]of[['shoulder','elbow','frontPaw'],['hip','knee','rearPaw']])add('Cat '+end+' '+side,end+side,()=>{
  pixelLine(c,p[a+side],p[b+side],fur.body,3);pixelLine(c,p[b+side],p[end+side],paws.shade,2);
  pixelVolume(c,pose[end+side],1.8,2.4,1.6,d,paws);
 });
 add('Cat body','chest',()=>{const mid=pose.pelvis.map((v,i)=>(v+pose.chest[i])/2);pixelVolume(c,mid,4,9,4.5,d,fur,coat?.bodyPattern);});
 add('Cat white bib','neck',()=>pixelVolume(c,pose.neck,3,3.5,4,d,bib));
 if(runebound)add('Runebound cat chest ruff','neck',()=>drawRuneboundRuff(c,pose,d),p.neck.depth+(d<3||d>5?.3:-.3));
 add('Cat head','head',()=>headDraw(()=>pixelVolume(c,headPose.head,4.6,4,4.4,hd,fur,coat?.headPattern)),p.head.depth,hv);
 for(const side of ['L','R']){
  const bone='ear'+side,other=side==='L'?'earR':'earL',near=p[bone].depth>=p[other].depth;
  const ear=(side==='R'&&coat?.earRight)||coat?.ears||fur;
  add('Cat ear '+side,bone,()=>headDraw(()=>drawCatEar(c,headPose,hd,side,near,ear,pal.nose)),p.head.depth+(near ? .42 : -.6),hv);
  if(runebound)add('Runebound cat antler '+side,bone,()=>drawRuneboundAntler(c,pose,d,side,near),p.head.depth+(near?.46:-.64));
 }
 if(![3,4,5].includes(hv))add('Cat cream muzzle','jaw',()=>{
  headDraw(()=>pixelVolume(c,headPose.jaw,3,2.3,1.8,hd,muzzle));const j=p.jaw;
  c.fillStyle=coat?.nose||pal.nose;c.fillRect(Math.round(j.x),Math.round(j.y)-1,2,1);
  for(const sign of[-1,1])pixelLine(c,{x:j.x+sign*2,y:j.y},{x:j.x+sign*5,y:j.y-1},coat?muzzle.light:pal.cream,1);
 },p.head.depth+.2,hv);
 for(const side of ['L','R'])add('Cat eye '+side,'eye'+side,()=>{
  const e=p['eye'+side];c.fillStyle=fur.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,2);
  if((a.forceEyesOpen||chosen!=='sleep')&&!(runebound&&chosen==='death')){c.fillStyle=coat?.eye||pal.eye;c.fillRect(Math.round(e.x)-1,Math.round(e.y),2,1);}
 },p.head.depth+.8,hv);
 paintLayers(q,model,d,c,p,gaze);
 drawCatTreatHearts(c,a,p);
 return p;
}
export function drawCatTreatHearts(c,a,p){
 if(a.treatHearts>0){
  const age=3.2-a.treatHearts;
  for(let n=0;n<2;n++){
   const rise=(age*.85+n*.5)%1,x=Math.round(p.head.x+Math.sin(age*2+n*3)*4),y=Math.round(p.head.y-8-rise*11);
   c.save();c.globalAlpha*=Math.min(1,a.treatHearts*2)*(1-rise*.65);c.fillStyle='#f58b9a';
   c.fillRect(x-3,y,2,2);c.fillRect(x,y,2,2);c.fillRect(x-2,y+2,3,1);c.fillRect(x-1,y+3,1,1);c.restore();
  }
 }
 return p;
}
