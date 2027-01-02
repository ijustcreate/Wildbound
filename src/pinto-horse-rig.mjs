import {poseAt,validateMotion} from './player-motion.mjs';
import {validateSprite} from './pixels.mjs';

const TAU=Math.PI*2;
const joints={
 root:{parent:'',position:[0,0,0]},
 pelvis:{parent:'root',position:[0,-11,23]},chest:{parent:'pelvis',position:[0,10,24]},
 seat:{parent:'chest',position:[0,-1.3,28.5]},
 neck:{parent:'chest',position:[0,14,31]},head:{parent:'neck',position:[0,19,37]},
 muzzle:{parent:'head',position:[0,25.7,30]},jaw:{parent:'head',position:[0,20.8,30]},
 mane:{parent:'neck',position:[0,13.2,34]},
 tailBase:{parent:'pelvis',position:[0,-17.4,24]},tailMid:{parent:'tailBase',position:[0,-21,17]},
 tailTip:{parent:'tailMid',position:[0,-23.4,8]},
};
const limb=(side,sign)=>{
 const add=(name,parent,x,y,z)=>{joints[name+side]={parent:parent==='chest'||parent==='pelvis'||parent==='head'?parent:parent+side,position:[x*sign,y,z]};};
 add('shoulder','chest',5.2,9.5,22.4);add('elbow','shoulder',4.5,10.8,13.8);
 add('frontFetlock','elbow',4.7,10.3,4.7);add('frontHoof','frontFetlock',4.7,11.2,1.3);
 add('hip','pelvis',5.1,-10.2,22.2);add('stifle','hip',4.9,-7.2,15.7);
 add('hock','stifle',4.6,-14.2,10);add('rearFetlock','hock',4.7,-12.9,4);add('rearHoof','rearFetlock',4.7,-11.2,1.3);
 add('eye','head',3.15,19.1,36.9);add('ear','head',2.2,16.8,38.7);add('earTip','ear',2.8,16.5,43.5);
 add('wingRoot','chest',5,6.5,25);add('wingElbow','wingRoot',10.5,4.5,29);
 add('wingWrist','wingElbow',14,-1,27);add('wingTip','wingWrist',18,-8.8,23);
};
limb('L',-1);limb('R',1);
const interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const position=name=>joints[name].position;
const gaits={
 walk:{front:[.15,.65],rear:[.39,.89],reach:4.8,lift:3.25,duty:.66,bob:.68,pitch:.41},
 trot:{front:[.07,.57],rear:[.57,.07],reach:6,lift:4.4,duty:.52,bob:1.1,pitch:.51},
 run:{front:[.21,.07],rear:[.68,.51],reach:7.2,lift:5.4,duty:.47,bob:1.42,pitch:1.1},
 gallop:{front:[.37,.23],rear:[.87,.72],reach:8.25,lift:6.8,duty:.41,bob:1.75,pitch:1.48},
};

function sagittalHinge(top,end,upper,lower,direction){
 const [dx,dy,dz]=end.map((value,i)=>value-top[i]);
 const length=Math.hypot(dx,dy,dz)||1,sagittal=Math.hypot(dy,dz)||1;
 const span=Math.max(Math.abs(upper-lower)+.001,Math.min(upper+lower-.001,length));
 const along=(upper*upper+span*span-lower*lower)/(2*span),side=Math.sqrt(Math.max(0,upper*upper-along*along))*direction;
 return [top[0]+dx*along/length,top[1]+dy*along/length-dz*side/sagittal,
  top[2]+dz*along/length+dy*side/sagittal];
}

function limitReach(top,end,reach){
 const lateral=(top[0]-end[0])**2+(top[1]-end[1])**2;
 const vertical=Math.sqrt(Math.max(0,reach*reach-lateral))-.002;
 top[2]=Math.min(top[2],end[2]+vertical);
}

function strideAt(phase,stride,lift,duty){
 const t=(phase%1+1)%1;
 if(t<duty)return [stride*(1-t*2/duty),0];
 const swing=(t-duty)/(1-duty);
 const arc=Math.sin(Math.PI*swing);
 return [-stride*Math.cos(Math.PI*swing),lift*arc*arc];
}

function wingSegment(pose,start,end,side,length,spread,sweep){
 pose[end]=add(pose[start],[side*Math.cos(spread)*length*Math.cos(sweep),-Math.sin(sweep)*length,Math.sin(spread)*length*Math.cos(sweep)]);
}

function framePose(action,time){
 const pose=Object.fromEntries(Object.entries(joints).map(([name,joint])=>[name,joint.position.slice()]));
 const wave=Math.sin(time*TAU),rearWave=Math.sin(time*TAU-.8);
 const idle=action==='idle',gait=gaits[action],fast=action==='run'||action==='gallop',jump=action==='jump';
 const flying=action==='fly'||action==='glide'||action==='takeoff'||action==='land';
 const flightFlap=action==='glide'?.12:action==='land'?.64:action==='takeoff'?1.12:1;
 const bob=gait?gait.bob*(fast?wave:Math.cos(time*TAU*2)):flying?1.9*wave*flightFlap:idle?.22*wave:.45*wave;
 const pitch=gait?gait.pitch*rearWave:flying?.7*rearWave*flightFlap:0;
 for(const joint of ['pelvis','chest','tailBase','seat','neck','head','mane','jaw','muzzle']){
  const forward=position(joint)[1];
  pose[joint][2]+=bob+pitch*forward/16;
 }
 // Transfer a little weight through the withers without sliding the feet.
 if(idle){
  for(const id of ['chest','neck','mane','head','jaw','muzzle']){
   pose[id][0]+=.46*rearWave;
   pose[id][2]+=.16*wave;
  }
  pose.muzzle[2]+=.36*rearWave;
 }
 const headNod=idle?.55*rearWave:gait?(fast?1.3:.63)*rearWave:.36*Math.sin(time*TAU);
 const jumpTuck=jump?Math.sin(Math.PI*time):0;
 const flightTuck=flying?(action==='land'?1-time:action==='takeoff'?time:1):jumpTuck;
 const headShift=[0,(fast?1.3:.6)*wave,jumpTuck*1.8+headNod];
 for(const name of ['head','muzzle','jaw','mane'])pose[name]=add(pose[name],headShift);
 for(const [side,sign,index] of [['L',-1,0],['R',1,1]]){
  for(const prefix of ['ear','earTip','eye']){
   const name=prefix+side,base=position(name),head=position('head');
   pose[name]=add(pose.head,base.map((v,i)=>v-head[i]));
   if(prefix==='earTip'){
    pose[name][1]+=gait?-.7:Math.sin(time*TAU+index)*.75;
    if(idle)pose[name][1]-=2*Math.max(0,Math.cos(time*TAU-index*.86))**10;
   }
  }
  const shoulder='shoulder'+side,front='frontHoof'+side,elbow='elbow'+side,fetlock='frontFetlock'+side;
  const hip='hip'+side,rear='rearHoof'+side,stifle='stifle'+side,hock='hock'+side,backFetlock='rearFetlock'+side;
  pose[shoulder][2]+=bob+pitch*.6;
  pose[hip][2]+=bob-pitch*.65;
  if(idle){
   pose[front][1]+=sign*1.32;
   pose[rear][1]-=sign*1.04;
   pose[shoulder][0]+=.46*rearWave;
   pose[shoulder][1]+=.32*wave;
  }
  if(gait){
   const [fStride,fLift]=strideAt(time+gait.front[index],gait.reach,gait.lift,gait.duty);
   const [rStride,rLift]=strideAt(time+gait.rear[index],gait.reach*.9,gait.lift*.85,gait.duty+.02);
   pose[front][1]+=fStride;pose[front][2]+=fLift;
   pose[rear][1]+=rStride;pose[rear][2]+=rLift;
  }
  if(flightTuck>0){
   pose[front][1]+=flightTuck*(-5.9+index*2.3+wave*.8);
   pose[front][2]+=flightTuck*(7.8+index*2.9);
   pose[rear][1]+=flightTuck*(3.4-index*2.3);
   pose[rear][2]+=flightTuck*(5.2+index*1.1);
  }
  pose[fetlock]=add(pose[front],[0,-1,3.1]);
  // The shoulder slides inside the chest. Set its height from the planted
  // hoof so breathing cannot buckle the knee. Fold forward only on pickup.
  if(idle||gait)pose[shoulder][2]=24.8+(idle?0:.4*bob);
  limitReach(pose[shoulder],pose[fetlock],idle?20.36+.014*sign*rearWave:20.4);
  pose[elbow]=sagittalHinge(pose[shoulder],pose[fetlock],9.35,11.05,idle?-1:1);
  pose[backFetlock]=add(pose[rear],[0,-1.2,2.75]);
  pose[hock]=add(pose[backFetlock],[0,-1.7-flightTuck*2,5.7]);
  // Keep the thigh inside the rump instead of crouching at rest.
  if(idle||gait)pose[hip][2]+=3.45;
  limitReach(pose[hip],pose[hock],17.6);
  pose[stifle]=sagittalHinge(pose[hip],pose[hock],7.7,9.9,1);
  const root='wingRoot'+side,wingElbow='wingElbow'+side,wrist='wingWrist'+side,tip='wingTip'+side;
  pose[root][2]+=bob+pitch*.34;
  if(flying){
   const halfCycle=time*TAU;
   const rise=.18+Math.sin(halfCycle)*.71*flightFlap;
   const upstroke=Math.max(0,Math.sin(halfCycle))*flightFlap;
   const forearm=.17+Math.sin(halfCycle-.40)*.67*flightFlap;
   const hand=.01+Math.sin(halfCycle-.70)*.76*flightFlap;
   wingSegment(pose,root,wingElbow,sign,15,rise,.13);
   wingSegment(pose,wingElbow,wrist,sign,20,forearm,.30+upstroke*.18);
   wingSegment(pose,wrist,tip,sign,13,hand,.43+upstroke*.26);
  }else{
   const offset=bob+pitch*.34;
   for(const end of [wingElbow,wrist,tip])pose[end][2]+=offset;
  }
 }
 pose.tailMid=add(pose.tailBase,[1.2*wave,-(fast?7.4:4),-(fast?4.6:7)]);
 pose.tailTip=add(pose.tailMid,[1.8*rearWave,-(flying?9:fast?6.5:3.8),-(flying?3:fast?5:8.4)]);
 if(idle){
  const flick=phase=>Math.sin(phase)*(.4+2.8*Math.max(0,Math.cos(phase))**2);
  pose.tailMid[0]+=flick(time*TAU);
  pose.tailTip[0]+=2*flick(time*TAU-.6);
 }
 return Object.fromEntries(Object.entries(pose).map(([name,point])=>[
  name,point.map((value,i)=>+((value-position(name)[i]).toFixed(3))),
 ]));
}

function clip(action,length,fps,loop=true){
 return {length,fps,loop,keys:Array.from({length},(_,frame)=>({frame,joints:framePose(action,frame/(loop?length:length-1))}))};
}

const template={
 version:1,type:'pinto_horse',name:'Pinto horse',joints,
 palette:{
  outline:'#382a28',body:'#aa6948',shade:'#724737',light:'#c68a60',white:'#e3d1b1',
  whiteShade:'#aca28d',whiteLight:'#f6e4c4',mane:'#4a322b',maneLight:'#754938',
  muzzle:'#9d8277',hoof:'#423d3f',eye:'#25232b',
  leather:'#62483b',leatherLight:'#967253',cloth:'#426761',clothLight:'#6f8f73',brass:'#c99c5e',
  flightBody:'#474b60',flightShade:'#323645',flightLight:'#697788',
  flightMane:'#343644',flightManeLight:'#555f70',
  feather:'#e0d4b9',featherShade:'#81918e',featherLight:'#f1e5c8',featherTip:'#647e78',
 },
 shape:{bodyWidth:7.5,bodyHeight:7,headWidth:3.8,legWidth:2.2,maneWidth:3,wingCoverts:10},
 clips:{
  idle:clip('idle',18,8),walk:clip('walk',24,24),trot:clip('trot',20,27),
  run:clip('run',18,28),gallop:clip('gallop',17,30),
  jump:clip('jump',18,22,false),fly:clip('fly',25,22),glide:clip('glide',20,12),
  takeoff:clip('takeoff',18,24,false),land:clip('land',18,24,false),
 },
 visibility:Object.fromEntries(Object.keys(joints).map(id=>[id,Array(8).fill(true)])),
};

export const defaultPintoHorseMotion=()=>structuredClone(template);
export const pintoHorseMotion=defaultPintoHorseMotion();

export function validatePintoHorseMotion(model){
 return model?.type==='pinto_horse'&&validateMotion(model,template)&&
  (!model.boneSprites||Object.values(model.boneSprites).every(views=>Object.entries(views).every(
   ([direction,sprite])=>Number.isInteger(+direction)&&+direction>=0&&+direction<8&&validateSprite(sprite))));
}

export function replacePintoHorseMotion(model){
 if(!validatePintoHorseMotion(model))throw Error('Invalid Pinto horse rig.');
 const next=structuredClone(model);
 for(const key of Object.keys(pintoHorseMotion))delete pintoHorseMotion[key];
 Object.assign(pintoHorseMotion,next);
}

export function pintoHorsePose(actor,time,model=pintoHorseMotion){
 const flying=actor.winged&&(actor.flightHeight>0||actor.flightBlend>0);
 const speed=actor.moveSpeed||0;
 const ground=!actor.moving?'idle':speed<72?'walk':speed<165?'trot':speed<240?'run':'gallop';
 const key=model.clips[actor.animationAction]?actor.animationAction:
  flying?actor.moving?'fly':'glide':actor.jumpHeight>1?'jump':ground;
 const motion=model.clips[key];
 const frame=actor.playerFrame??(Number.isFinite(actor.poseTime)?actor.poseTime*(motion.length-1):time*motion.fps);
 const pose=poseAt(model,key,frame);
 const extension=actor.winged?Math.max(0,Math.min(1,actor.flightBlend??(flying?1:0))):0;
 if(flying&&extension<1){
  const grounded=poseAt(model,actor.moving?'walk':'idle',time*(actor.moving?model.clips.walk.fps:model.clips.idle.fps));
  for(const id of Object.keys(pose))pose[id]=interpolate(grounded[id],pose[id],extension);
 }
 return pose;
}
