import {paintWildEye} from './night-wildlife.mjs';
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {poseAt,validateMotion} from './player-motion.mjs';

const jointSpecs={
 pelvis:['',0,-12,15],spine:['pelvis',0,-4,18],chest:['spine',0,7,21],
 neck:['chest',0,13,22],head:['neck',0,19,21],muzzle:['head',0,25,17],nose:['muzzle',0,29,18],jaw:['head',0,24,15],
 earL:['head',-5,17,27],earR:['head',5,17,27],eyeL:['head',-4,22,23],eyeR:['head',4,22,23],
 frontShoulderL:['chest',-7,9,19],frontElbowL:['frontShoulderL',-8,8,9],frontPawL:['frontElbowL',-8,11,2],
 frontShoulderR:['chest',7,9,19],frontElbowR:['frontShoulderR',8,8,9],frontPawR:['frontElbowR',8,11,2],
 hipL:['pelvis',-7,-12,15],rearKneeL:['hipL',-8,-11,8],rearPawL:['rearKneeL',-8,-14,2],
 hipR:['pelvis',7,-12,15],rearKneeR:['hipR',8,-11,8],rearPawR:['rearKneeR',8,-14,2],
 tail:['pelvis',0,-21,16],
};

function bearStep(phase,stride,lift,stance){
 if(phase<stance)return [stride*(.5-phase/stance),0];
 const swing=(phase-stance)/(1-stance),smooth=swing*swing*(3-2*swing);
 return [stride*(smooth-.5),Math.sin(Math.PI*swing)*lift];
}

function bearPose(action,phase){
 const beat=Math.sin(phase*Math.PI*2),running=action==='run',moving=running||action==='walk';
 const sniff=action==='sniff'?Math.sin(phase*Math.PI*2)**2:0;
 const warning=action==='warning'?Math.sin(phase*Math.PI)**2:0;
 const bob=moving?Math.cos(phase*Math.PI*4)*(running?1.6:.65):beat*.45;
 const headDrop=sniff*4+warning*2;
 const joints={
  pelvis:[moving?beat*.5:0,0,bob*.65],spine:[0,0,bob],chest:[moving?beat*-.45:0,warning,-warning*3+bob],
  neck:[0,sniff*2+warning*2,-headDrop+bob],tail:[beat*.8,0,bob*.65],
 };
 for(const part of ['head','muzzle','nose','jaw','earL','earR','eyeL','eyeR']){
  joints[part]=[sniff*Math.sin(phase*Math.PI*2)*1.15,sniff*2+warning*3,-headDrop+bob-(part==='jaw'?warning*4:0)];
 }
 for(const [side,opposite] of [['L',0],['R',.5]]){
  const [front,frontLift]=moving?bearStep((phase+opposite)%1,running?13:8,running?6:3,running?.47:.66):[warning*3,0];
  const [rear,rearLift]=moving?bearStep((phase+opposite+(running?.35:.72))%1,running?14:8,running?6:3,running?.45:.66):[0,0];
  joints['frontShoulder'+side]=[0,front*.22,-warning*2+bob];
  joints['frontElbow'+side]=[0,front*.48,frontLift*.47-warning];
  joints['frontPaw'+side]=[0,front,frontLift];
  joints['hip'+side]=[0,rear*.17,bob*.65];
  joints['rearKnee'+side]=[0,rear*.52,rearLift*.46];
  joints['rearPaw'+side]=[0,rear,rearLift];
 }
 return joints;
}

export function defaultRedwoodBearMotion(){
 const joints=Object.fromEntries(Object.entries(jointSpecs).map(([key,[parent,...position]])=>[key,{parent,position}]));
 const clips=Object.fromEntries([
  ['idle',8,16,true],['walk',12,14,true],['run',17,12,true],['sniff',10,16,true],['warning',14,15,false],
 ].map(([action,fps,length,loop])=>[action,{fps,length,loop,keys:Array.from({length},(_,frame)=>({
  frame,joints:bearPose(action,frame/(loop?length:length-1)),
 }))}]));
 return {version:1,type:'redwood_bear',name:'Redwood bear',joints,clips,
  palette:{outline:'#39251f',shade:'#643825',body:'#915333',light:'#bf7943',ruff:'#d68c4f',
   muzzle:'#d29d67',paw:'#583526',ear:'#c17855',nose:'#312523',eye:'#cdb176',claw:'#d5af79'},
  shape:{bodyWidth:11,legWidth:4,headSize:7},visibility:{},renderOrder:{},boneSprites:{}};
}

export const redwoodBearMotion=defaultRedwoodBearMotion();
export function replaceRedwoodBearMotion(model){
 if(!validateMotion(model,defaultRedwoodBearMotion()))return false;
 Object.assign(redwoodBearMotion,structuredClone(model));
 return true;
}

const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const drawRect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

export function drawRedwoodBearRig(c,actor,time,model=redwoodBearMotion,suppliedPose=null){
 const direction=facingIndex(actor.faceX,actor.faceY),action=actor.animationAction||'idle';
 const clip=model.clips[action]||model.clips.idle;
 const frame=actor.playerFrame??(action==='warning'&&actor.actionAge!=null?actor.actionAge*clip.fps:time*clip.fps);
 const pose=suppliedPose||poseAt(model,action,frame),palette=model.palette;
 const depth=point=>projectPoint(point,direction).depth;
 // Every rasterized ellipsoid used its own very dark one-pixel rim.
 // Those intersecting rims peppered the internal body with nearly black
 // marks. Use the actual shadow-fur tone at the contour of overlapping
 // volumes, retaining dark feature pixels (eye, nose, claws) separately.
 const shade={outline:palette.shade,shade:palette.shade,body:palette.body,light:palette.light};

 const pad={...shade,body:palette.paw,light:palette.body};
 const tawny={...shade,shade:palette.body,body:palette.light,light:palette.ruff};
 const muzzle={...shade,shade:palette.body,body:palette.muzzle,light:'#edb880'};
 const layers=[];
 const visible=id=>model.visibility?.[id]?.[direction]!==false;
 function volume(id,point,radii,colors,offset=0,bone=id){
  if(visible(bone))layers.push({id,bones:[bone],depth:depth(point)+offset,fn:()=>pixelVolume(c,point,...radii,direction,colors)});
 }
 if(!actor.atOrigin&&Number.isFinite(actor.x)&&Number.isFinite(actor.y)){c.save();c.translate(Math.round(actor.x),Math.round(actor.y));}
 const width=model.shape.bodyWidth,leg=model.shape.legWidth,head=model.shape.headSize;
 if(!actor.noShadow){
  pixelPolygon(c,[{x:-17,y:1},{x:-11,y:-5},{x:11,y:-5},{x:19,y:1},{x:12,y:5},{x:-12,y:5}],'#16271e59');
 }
 volume('tail',pose.tail,[3,3,3],pad,-1);
 volume('pelvis',pose.pelvis,[width*.92,10,10],shade);
 volume('spine',pose.spine,[width*.85,13,10],shade);
 volume('chest',pose.chest,[width,11,11],tawny);
 volume('neck',pose.neck,[8,9,8],tawny,1);
 for(const side of ['L','R']){
  for(const [upper,mid,foot] of [
   ['frontShoulder'+side,'frontElbow'+side,'frontPaw'+side],
   ['hip'+side,'rearKnee'+side,'rearPaw'+side],
  ]){
   volume(upper,lerp(pose[upper],pose[mid],.32),[leg+1,5,8],shade);
   volume(mid,lerp(pose[mid],pose[foot],.26),[leg,4,5],pad);
   volume(foot,pose[foot],[leg+1,6,2.7],pad,.2);
   if(direction!==4&&visible(foot)){
    const paw=projectPoint([pose[foot][0],pose[foot][1]+4,pose[foot][2]],direction);
    layers.push({id:foot+'Claws',bones:[foot],depth:paw.depth+1,fn:()=>{
     for(let i=-1;i<=1;i++)drawRect(c,paw.x+i*2,paw.y+1+(i===0?1:0),1,1,palette.claw);
    }});
   }
  }
 }
 volume('head',pose.head,[head,8,7],shade,1);
 if(action==='warning'&&pose.muzzle[2]-pose.jaw[2]>3.5){
  volume('openMouth',lerp(pose.muzzle,pose.jaw,.54),[4.1,4.8,2.7],{...shade,body:'#382224',light:'#6c3940'},.55,'jaw');
 }
 volume('jaw',pose.jaw,[4.8,5,2.8],muzzle);
 volume('muzzle',pose.muzzle,[5.7,5,3.4],muzzle,1);
 volume('nose',pose.nose,[3.0,2.1,2.4],{...pad,outline:palette.outline,body:palette.nose,light:'#6b4a35'},1);
 for(const side of ['L','R']){
  const ear='ear'+side,eye='eye'+side,point=pose[ear];
  volume(ear,point,[3.4,2.5,3.5],shade,1);
  if(direction!==4){
   volume(ear+'Inside',[point[0],point[1]+1.5,point[2]+.25],[1.9,1.2,1.7],{...shade,body:palette.ear,light:palette.ear},3,ear);
  }
  const near=side==='L'?direction<=2||direction===7:direction===0||direction>=6||direction===1;
  if(near&&visible(eye)){
   const q=projectPoint(pose[eye],direction);
   layers.push({id:eye,bones:[eye],depth:q.depth+8,fn:()=>{
    drawRect(c,q.x-1,q.y-1,3,3,palette.outline);
    drawRect(c,q.x,q.y,2,1,palette.eye);drawRect(c,q.x,q.y,1,1,'#fff2c6');if(actor.nightWildEyes)paintWildEye(c,actor,q.x,q.y,palette.eye);
   }});
  }
 }
 const projected=Object.fromEntries(Object.entries(pose).map(([id,point])=>[id,projectPoint(point,direction)]));
 paintLayers(layers,model,direction,c,projected);
 if(!actor.atOrigin&&Number.isFinite(actor.x)&&Number.isFinite(actor.y))c.restore();
}
