import {fitChartWalk} from './chart-explorer.mjs';
import {solveTwoBone} from './ik.mjs';

const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,t)=>a.map(v=>v*t);
const length=a=>Math.hypot(...a);
const unit=a=>scale(a,1/length(a));
const mix=(a,b,t)=>plus(a,scale(minus(b,a),t));
const angle=x=>x*Math.PI/180;

export function refineClips(rig,rest){
  const read=key=>Object.fromEntries(Object.entries(rest).map(([id,v])=>[id,plus(v,key.joints[id])]));
  const write=(pose,frame)=>({frame,joints:Object.fromEntries(Object.entries(pose).map(([id,v])=>[id,minus(v,rest[id])]))});
  const bone=(a,b)=>length(minus(rest[a],rest[b]));
  function leg(p,side,target){
    const hip='hip'+side,knee='knee'+side,foot='foot'+side;
    const pole=plus(p[hip],[side==='L'?-.12:.12,1,0]);
    const solved=solveTwoBone(p[hip],pole,target,target,[bone(hip,knee),bone(knee,foot)]);
    p[knee]=solved.mid;p[foot]=solved.end;
    p['toe'+side]=plus(p[foot],minus(rest['toe'+side],rest[foot]));
  }

  // Two breaths per loop. Let the hips settle before the shirt and hands,
  // keeping each ankle planted through both weight transfers.
  const idle=rig.clips.idle,stance=read(idle.keys[0]);
  for(const key of idle.keys){
    const p=read(key),t=2*Math.PI*key.frame/idle.length;
    const wave=lag=>Math.sin(2*t-lag-.16*Math.sin(2*t-lag));
    const lift=wave(.22),sway=.27*Math.sin(t);
    for(const id of ['hipL','hipR','pelvis','spine','chest','neck','head','eyeL','eyeR','nose','mouth','hair','earL','earR','headUp','headFront']){
      const base=id.startsWith('hip')||id==='pelvis',upper=id==='chest'||id==='spine';
      p[id]=plus(p[id],[sway,base?0:.18*lift,base?.23*wave(0)-.08:upper?.59*lift-.1:.64*wave(.43)-.12]);
    }
    for(const side of ['L','R']){
      const out=side==='L'?-1:1;
      for(const [id,delay,spread] of [['shoulder',.25,.36],['elbow',.52,.48],['hand',.82,.52]]){
        const v=wave(delay);
        p[id+side]=plus(p[id+side],[sway+out*spread*v,.24*v+out*.24*Math.sin(t-delay),.55*v-.12]);
      }
      const a=plus(stance['foot'+side],[out*.72,0,0]);
      leg(p,side,a);
      // Ease a small amount of the remaining flex toward the leg axis.
      p['knee'+side]=mix(p['knee'+side],mix(p['hip'+side],a,.5),.12);
      p['foot'+side]=a;
      p['toe'+side]=plus(stance['toe'+side],[out*.72,0,0]);
    }
    key.joints=write(p,key.frame).joints;
  }

  fitChartWalk(rig,rest);
  // Each foot travels in one sagittal plane. Keep the donor's stride and lift.
  for(const key of rig.clips.run.keys){
    const p=read(key);
    for(const side of ['L','R']){
      const hip='hip'+side,foot='foot'+side;
      const track=rest[hip][0]+(side==='L'?-.33:.33);
      p[foot][0]=p['toe'+side][0]=track;
      p['knee'+side][0]=(p[hip][0]+track)*.5;
    }
    key.joints=write(p,key.frame).joints;
  }

  // Keep the sleeve seated on the rotating rib cage during the slash.
  for(const key of rig.clips.slash.keys){
    const p=read(key),socket=mix(p.neck,p.chest,.22);
    for(const side of ['L','R']){
      const delta=minus(socket,p['shoulder'+side]);
      const shift=scale(delta,Math.max(0,1-4.42/length(delta)));
      for(const id of ['shoulder','elbow','hand'])p[id+side]=plus(p[id+side],shift);
    }
    key.joints=write(p,key.frame).joints;
  }

  // Side sleeper. The right arm forms a pillow, left hand rests at the chin.
  // Keep the cheek and floor contacts still while the rib cage expands.
  const sleep=rig.clips.sleep;
  sleep.length=32;sleep.fps=8;sleep.loop=true;
  sleep.keys=Array.from({length:sleep.length},(_,frame)=>{
    const phase=frame/sleep.length;
    const breath=(1-Math.cos(Math.PI*(phase<.42?phase/.42:1+(phase-.42)/.58)))/2;
    const p=structuredClone(rest);
    Object.assign(p,{
      pelvis:[-3,-4.7,5.7],spine:[1,-4,5.9+breath*.28],chest:[5,-2.4,6+breath*.46],
      neck:[10,0,7],head:[15,2.2,8.8],
      shoulderR:[9,-.3,2.35],elbowR:[12,5.8,2.05],handR:[18.4,3.75,2.1],
      shoulderL:[8,.7,10.55+breath*.68],elbowL:[3.7,5.35,7.9+breath*.45],handL:[8.5,8.25,3.5],
      hipR:[-4,-5.2,3],kneeR:[-11, .55,2.9],footR:[-18.5,-4.5,2.8],
      hipL:[-4,-3.5,7.7],kneeL:[-7,5.05,6.35],footL:[-15,1.1,4.9],
      toeL:[-15.5,3.25,4.75],toeR:[-19,-2.35,2.65],
    });
    for(const id of ['headUp','headFront','eyeL','eyeR','earL','earR','nose','mouth','hair']){
      const [x,y,z]=minus(rest[id],rest.head);
      p[id]=plus(p.head,[z,y,-x]);
    }
    return write(p,frame);
  });
  const punch=rig.clips.punch,guard=read(punch.keys[0]);
  const upper=bone('shoulderR','elbowR'),lower=bone('elbowR','handR');
  punch.keys=punch.keys.map((key,f)=>{
    const p=read(key);
    // Keep the lead and trailing feet planted while the trunk rotates above them.
    const shift=[0,-.45,-.85,.1,1.3,1.55,1.15,.5,0,0][f];
    const drop=[0,.4,.8,.5,.35,.4,.45,.25,0,0][f];
    for(const id of ['pelvis','hipL','hipR'])
      p[id]=plus(guard[id],[shift*.16,shift,-.85-drop]);
    for(const side of ['L','R']){
      const target=[...guard['foot'+side]];target[2]=1.18;
      leg(p,side,target);
    }
    // The shoulder, elbow and fist share one axis at full extension.
    const axis=unit([-.26,1,.075]),s=p.shoulderR;
    const amount=[0,0,0,.5,1,1,.67,.17,0,0][f];
    const upperDir=unit(mix(unit(minus(p.elbowR,s)),axis,amount));
    const foreDir=unit(mix(unit(minus(p.handR,p.elbowR)),axis,amount));
    p.elbowR=plus(s,scale(upperDir,upper));
    p.handR=plus(p.elbowR,scale(foreDir,lower));
    return write(p,f);
  });
  punch.bootRoll=punch.keys.map(()=>({footL:0,footR:0}));

  // Pelvis travel, height, forward pitch, lead/rear ankle (depth and height),
  // opposing arm angles measured from down, and heel lift in degrees.
  const beats=[
    [0,18,12, 3,1.2,-3,1.2,  -8,42, 12,64, 0,0],
    [-1,15,26, 4,1.2,-5,1.2, -29,10, 20,77, 0,4],
    [-1,13,38, 4,2,-7,1.3, -53,-12, 34,100, 8,12],
    [0,14,50, 5,5,-10,2, -73,-29, 48,108, 14,22],
    [1,15,56, 7,7,-13,4, -89,-48, 62,115, 11,32],
    [2,16,55, 10,7,-14,6, -95,-52, 68,119, 6,40],
    [2,16,49, 12,5,-13,7, -88,-42, 60,114, -4,52],
    [2,15,39, 12,2,-11,7, -70,-23, 45,107, -6,52],
    [2,14,28, 10,1.2,-8,6, -53,0, 29,94, 0,44],
    [1,15,19, 8,1.2,-5,4, -31,15, 13,72, 0,27],
    [0,17,12, 6,1.2,-3,2, -15,24, 5,54, 0,10],
    [0,18,11, 3.3,1.2,-3,1.2, -8,39, 10,60, 0,0],
  ];
  const dash=rig.clips.dash;
  dash.fps*=beats.length/dash.length;dash.length=beats.length;
  dash.bootRoll=beats.map(row=>({footL:row[11],footR:row[12]}));
  dash.keys=beats.map(([y,z,lean,ly,lz,ry,rz,la,lf,ra,rf],f)=>{
    const p=read(rig.clips.idle.keys[0]),origin=p.pelvis;
    const t=angle(lean),axis=[0,Math.sin(t),Math.cos(t)];
    p.pelvis=[0,y,z];
    for(const id of ['chest','spine','neck','shoulderL','shoulderR']){
      const [x,,h]=minus(p[id],origin);
      p[id]=plus(plus(p.pelvis,scale(axis,h)),[x,Math.sign(x)*lean*.032,0]);
    }
    const head=plus(p.neck,[0,1+lean*.052,5.7-lean*.025]);
    const offset=minus(head,p.head);
    for(const id of ['head','eyeL','eyeR','earL','earR','hair','mouth','nose','headUp','headFront'])p[id]=plus(p[id],offset);
    for(const [side,sign,a,b,fy,fz] of [['L',-1,la,lf,ly,lz],['R',1,ra,rf,ry,rz]]){
      p['hip'+side]=plus(p.pelvis,[sign*2.95,-sign*.55,-1.2]);
      leg(p,side,[sign*3.45,fy,fz]);
      const vector=(degrees,spread)=>unit([sign*spread,Math.sin(angle(degrees)),-Math.cos(angle(degrees))]);
      p['elbow'+side]=plus(p['shoulder'+side],scale(vector(a,.24),upper));
      p['hand'+side]=plus(p['elbow'+side],scale(vector(b,-.28),lower));
    }
    return write(p,f);
  });
}
