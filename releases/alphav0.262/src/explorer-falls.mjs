import {solveTwoBone} from './ik.mjs';
const rad=a=>a*Math.PI/180;
const add=(p,v,k=1)=>p.map((x,i)=>x+k*v[i]);
const sub=(p,q)=>add(p,q,-1);
const length=p=>Math.hypot(...p);
const mix=(a,b,t)=>add(a,sub(b,a),t);
const normal=p=>p.map(x=>x/length(p));
function sample(keys,f){
  const i=keys.findIndex(k=>k[0]>=f);
  if(i<1)return keys[i===0?0:keys.length-1].slice(1);
  const a=keys[i-1],b=keys[i],w=(f-a[0])/(b[0]-a[0]);
  return mix(a,b,w*w*(3-2*w)).slice(1);
}
// Frame, horizontal drift, root height, trunk pitch, arm reach, foot position and lift.
const knock=[
 [0,0,20,0,0,0,1.3],[3,-1,19,-14,20,0,1.3],
 [6,-3,21,-34,63,2,3],[10,-4,16,-54,103,7,5],
 [14,-3,6,-66,120,12,6],[16,-2,5,-84,101,14,8],
 [18,-1,5.4,-91,73,15,6],[21,-1,5.6,-80,54,16,3],
 [25,-1,5,-89,32,16,2.8],[29,-1,5,-87,21,16,2.65],
];
const buckle=[
 [0,0,20,0,0,0,1.3],[6,0,18,12,10,0,1.3],
 [11,0,14,25,17,-1,1.4],[15,1,10,19,8,-4,2.4],
 [18,1,8,30,12,-6,2.6],[21,1,9,22,23,-7,2.7],
 [25,0,8,48,40,-9,2.7],[29,-1,6,79,80,-11,2.7],
 [31,-1,5,90,99,-12,2.6],[34,-1,5.3,85,87,-12,2.6],[38,-1,5,89,83,-12,2.6],
];
export function fallPose(idle,action,f,d){
  const back=action==='knockdown',p=structuredClone(idle);
  const [depth,height,pitch,reach,ankle,lift]=sample(back?knock:buckle,f);
  const bend=rad(pitch),s=Math.sin(bend),progress=Math.abs(s);
  const horizontal=normal([back?.38:-.54,1,0]);
  const up=[horizontal[0]*s,horizontal[1]*s,Math.cos(bend)];
  const across=[horizontal[1],-horizontal[0],0];
  const root=add([0,0,height],horizontal,depth);
  // As weight moves over the grounded knees, roll the thighs through vertical
  // before the hips sink. Keep full shin length and leave room for the calves.
  const kneeling=!back&&f>=15;
  const thigh=rad(sample([[15,43],[18,47],[21,29],[24,1],[27,-33],[31,-75],[34,-69],[38,-74]],f)[0]);
  if(kneeling)root[2]=2.7+9*Math.cos(thigh)+1.1*up[2];
  const start=Math.min(1,f/(back?4:6));
  const down=Math.min(1,Math.max(0,(Math.abs(pitch)-48)/39));
  const along=h=>add(root,up,h);
  p.pelvis=root;p.spine=along(4.6);p.chest=along(8);p.neck=along(13);
  const head=add(along(19.8),across,down*(back?1.2:-1.6));
  head[2]=Math.max(8.25,head[2]+down*1.9);
  for(const id of ['head','headUp','headFront','hair','eyeL','eyeR','mouth','nose','earL','earR'])
    p[id]=add(head,sub(idle[id],idle.head));
  for(const side of ['L','R']){
    const sign=side==='L'?-1:1;
    const shoulder=add(along(12.35),across,sign*length(sub(idle.shoulderL,idle.shoulderR))*.5);
    const hip=add(along(-1.1),across,sign*length(sub(idle.hipL,idle.hipR))*.5);
    const foot=add(add([0,0,lift],horizontal,ankle+sign*progress*1.45),across,sign*(3.5+progress*1.5));
    const pole=add(add(hip,horizontal,8),across,sign*1.4);
    pole[2]+=back?progress*9:-progress*5;
    const leg=solveTwoBone(hip,pole,foot,foot,[9.06,9.08]);
    // Once the knee touches down, translate the ankle back along the floor
    // instead of truncating either leg segment against the ground plane.
    if(kneeling){
      leg.mid=add(add(hip,horizontal,9*Math.sin(thigh)),across,sign*1.04);
      leg.mid[2]=2.7;
      leg.end=add(add(leg.mid,horizontal,-8.96),across,sign*1.4);
      leg.end[2]=lift;
    }else if(!back&&leg.mid[2]<2.7){
      const floor=2.7;
      const lateral=(v,w)=>sub(v,w).reduce((sum,n,i)=>sum+across[i]*n,0);
      const off=lateral(leg.mid,hip),heel=lateral(leg.end,leg.mid);
      const forward=Math.sqrt(Math.max(0,9.06**2-(floor-hip[2])**2-off**2));
      leg.mid=add(add(hip,horizontal,forward),across,off);leg.mid[2]=floor;
      const shin=Math.sqrt(Math.max(0,9.08**2-(lift-floor)**2-heel**2));
      leg.end=add(add(leg.mid,horizontal,-shin),across,heel);leg.end[2]=lift;
    }
    p['hip'+side]=hip;p['knee'+side]=leg.mid;p['foot'+side]=leg.end;
    p['toe'+side]=add(leg.end,horizontal,2);
    const a=rad(reach+sign*progress*14),b=a+rad(14+sign*12);
    const arm=(origin,ang,len,spread)=>{
      const next=add(origin,normal(add([0,0,-Math.cos(ang)],add(horizontal,across,spread*sign),Math.sin(ang))),len);
      next[2]=Math.max(2.25,next[2]);return next;
    };
    const elbow=arm(shoulder,a,length(sub(idle['elbow'+side],idle['shoulder'+side])),back?1.05:.58);
    const hand=arm(elbow,b,length(sub(idle['hand'+side],idle['elbow'+side])),back?.3:-.45);
    if(back&&down>0){
      const floorElbow=add(add(shoulder,horizontal,back?4:1),across,sign*(back?4.4:5));
      floorElbow[2]=2.8;
      const floorHand=add(add(floorElbow,horizontal,back?5:6),across,sign*(back?2:-1));
      floorHand[2]=2.3;
      const t=down*(back?Math.min(1,Math.max(0,(f-16)/9)):1);
      for(let i=0;i<3;i++){elbow[i]+=(floorElbow[i]-elbow[i])*t;hand[i]+=(floorHand[i]-hand[i])*t}
    }
    if(!back&&f>=21){
      // One arm reaches past the cheek. The other folds beside the face.
      const t=Math.min(1,(f-21)/12),ease=t*t*(3-2*t);
      const goal=(forward,out,z)=>{
        const v=add(add(shoulder,horizontal,forward),across,out*sign);
        v[2]=z;return v;
      };
      const brace=sign<0?goal(5.4,2.9,2.45):goal(-1.4,5,2.45);
      const palm=sign<0?goal(12.8,3.8,2.12):goal(5.1,6.6,2.12);
      for(let i=0;i<3;i++){
        elbow[i]+=(brace[i]-elbow[i])*ease;
        hand[i]+=(palm[i]-hand[i])*ease;
      }
    }
    p['shoulder'+side]=shoulder;p['elbow'+side]=elbow;p['hand'+side]=hand;
  }
  for(const id of Object.keys(p))p[id]=mix(idle[id],p[id],start);
  const angle=rad(d*45),x=up[0]*Math.cos(angle)-up[1]*Math.sin(angle);
  const tilt=Math.atan2(x,Math.max(.18,up[2]))*start;
  const near=across[0]*Math.sin(angle)+across[1]*Math.cos(angle)>0?'R':'L';
  const far=near==='L'?'R':'L';
  const arms=id=>['Upper arm '+id,'Arm '+id,'Forearm '+id];
  const headLayers=['Hair / nape and accessory','Head shape','Head and headwear'];
  const legs=['Leg '+far,'Trouser seat','Leg '+near];
  const away=d>=3&&d<=6;
  const order=back?null:[
    ...arms(far),...legs,...(away?headLayers:[]),'Body and pelvis',
    ...arms(near),...(!away?headLayers:[])
  ];
  return {pose:p,settings:{order,closed:f>=(back?4:9),tilt,view:down>.6?(back?[0,1,2,1,0,7,6,7]:[1,1,2,3,4,5,6,6])[d]:d,down,back}};
}
