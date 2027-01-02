import {applyIK} from './ik.mjs';
import {retargetHumanoidClip} from './native-humanoid-base.mjs';
import {wrapAngle} from './joint-angles.mjs';
export const EXPLORER_BODY_WIDTH=1.15;

// Front reference at about nine image pixels per rig unit. The round head
// occupies the upper third and the boots end on the original ground line.
const center = {pelvis:[0,0,14.58], chest:[0,0,23.72], head:[0,0,30.78]};
const limbs = {
  shoulder:[4.05,0,23.92], elbow:[4.78,.09,18.68], hand:[5.15,.35,13.41],
  hip:[2.28,0,14.11], knee:[2.23,.54,8.33], foot:[2.32,-.05,2.62],
};
const face = {
  eyeL:[-2.15,3.85,31.7],eyeR:[2.15,3.85,31.7],
  earL:[-5.18,.3,30.38],earR:[5.18,.3,30.38],
  nose:[0,5.2,29.33],mouth:[0,4.3,28.38],
};
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const distance=(a,b)=>Math.hypot(...sub(a,b));
const ankleIds=['footL','footR'];
const chainSize=(model,side)=>{
  const at=id=>model.joints[id+side].position;
  return distance(at('hip'),at('knee'))+distance(at('knee'),at('foot'));
};
const groundProjection=([x,y,z],d,elevation)=>{
  const a=d*Math.PI/4,cos=Math.cos(a),sin=Math.sin(a);
  return [x*cos-y*sin,(x*sin+y*cos)*elevation-z];
};
function shinPitch(ankle,knee,d,elevation){
  const [fx,fy]=groundProjection(ankle,d,elevation),[kx,ky]=groundProjection(knee,d,elevation);
  return Math.atan2(kx-fx,fy-ky)*180/Math.PI;
}
const sameClip=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);

function lowerGaitArms(rig,pose,action){
  const running=action==='run';
  for(const side of ['L','R']){
    const shoulder='shoulder'+side,elbow='elbow'+side,hand='hand'+side;
    const rest=id=>rig.joints[id].position;
    const upper=sub(pose[elbow],pose[shoulder]),lower=sub(pose[hand],pose[elbow]);
    const upperRest=sub(rest(elbow),rest(shoulder)),lowerRest=sub(rest(hand),rest(elbow));
    const down=(motion,neutral,gain)=>{
      const length=Math.hypot(...neutral);
      const x=neutral[0]*.8+motion[0]*.2,y=motion[1]*gain;
      const fit=Math.min(1,length*.88/(Math.hypot(x,y)||1));
      return [x*fit,y*fit,-Math.sqrt(length**2-(x*x+y*y)*fit**2)];
    };
    // Keep the shoulder near the collar as each arm swings past the hips.
    // The donor's raised shoulders and tightly bent elbows read as a guard.
    const shoulderHeight=rest(shoulder)[2]-rest('chest')[2];
    const lift=pose[shoulder][2]-pose.chest[2]-shoulderHeight;
    pose[shoulder][2]=pose.chest[2]+shoulderHeight+lift*.32;
    pose[elbow]=add(pose[shoulder],down(upper,upperRest,running?.72:.88));
    pose[hand]=add(pose[elbow],down(lower,lowerRest,running?.60:.63));
  }
}

export function createExplorerTurnaround(base,{stockClips=base.clips,preserveArt=false}={}){
  const rig=structuredClone(base);
  rig.name='Explorer / turnaround study';
  rig.explorerTurnaround=true;
  Object.assign(rig.palette,{body:'#3e7168',arms:'#3e7168',legs:'#52545d'});
  if(!preserveArt){
    rig.boneSprites={};
    rig.renderOrder={};
  }
  // The near ear stays visible through both diagonal turns.
  for(const [d,side] of [[1,'R'],[3,'R'],[5,'L'],[7,'L']]){
    rig.visibility.earL[d]=side==='L';
    rig.visibility.earR[d]=side==='R';
  }
  for(const [id,position] of Object.entries({...center,...face}))rig.joints[id].position=[...position];
  for(const [id,[x,y,z]] of Object.entries(limbs)){
    rig.joints[id+'L'].position=[-x*EXPLORER_BODY_WIDTH,y*EXPLORER_BODY_WIDTH,z];
    rig.joints[id+'R'].position=[x*EXPLORER_BODY_WIDTH,y*EXPLORER_BODY_WIDTH,z];
  }
  // The idle loop starts at the measured rest pose. Breathing stays in the
  // upper body, so each ankle remains editable and planted.
  const idle=base.clips.idle;
  const stockIdle=sameClip(idle,stockClips.idle);
  if(stockIdle)rig.clips.idle={...idle,keys:idle.keys.map(({frame})=>{
    const breath=Math.sin(frame/idle.length*Math.PI*2)*.14;
    const joints=Object.fromEntries(Object.keys(rig.joints).map(id=>[
      id,[0,0,/^(pelvis|hip|knee|foot)/.test(id)?0:breath],
    ]));
    return {frame,joints};
  })};
  const strideRatio=chainSize(rig,'L')/chainSize(base,'L');
  for(const [action,clip] of Object.entries(base.clips)){
    if(action==='idle'&&stockIdle)continue;
    const gait=action==='walk'||action==='run';
    const stockGait=gait&&sameClip(clip,stockClips[action]);
    const uprightWalk=stockGait&&action==='walk';
    const compactRun=stockGait&&action==='run';
    const stepRatio=strideRatio*(uprightWalk?.90:compactRun?.86:1);
    const transfer=retargetHumanoidClip(base,rig,clip);
    if(stockGait)transfer.bootRoll=[];
    if(gait&&Number.isFinite(clip.stride))transfer.stride=clip.stride*stepRatio;
    transfer.keys=transfer.keys.map((key,i)=>{
      const old=clip.keys[i];
      const pose=Object.fromEntries(Object.entries(rig.joints).map(([id,joint])=>[id,add(joint.position,key.joints[id])]));
      if(gait){
        if(uprightWalk){
          const lift=Math.max(0,center.pelvis[2]+.35-pose.pelvis[2]);
          for(const id of Object.keys(pose))if(!ankleIds.includes(id))pose[id][2]+=lift;
          for(const side of ['L','R']){
            const id='hip'+side,standing=pose.pelvis[2]+rig.joints[id].position[2]-center.pelvis[2];
            pose[id][2]+=(standing-pose[id][2])*.75;
          }
        }
        // Shorten the contact path and the distance-driven stride together.
        // A planted target stays planted even at the far end of its reach.
        let lowerBody=0;
        for(const id of ankleIds){
          const delta=old.joints[id]||[0,0,0],side=id.at(-1);
          const liftRatio=compactRun?.72:1;
          const foot=pose[id]=add(rig.joints[id].position,delta.map((v,axis)=>v*(axis===2?strideRatio*liftRatio:stepRatio)));
          const [dx,dy,dz]=sub(pose['hip'+side],foot);
          const maxRise=Math.sqrt(Math.max(0,chainSize(rig,side)**2-dx*dx-dy*dy));
          lowerBody=Math.max(lowerBody,dz-maxRise+.02);
        }
        for(const id of Object.keys(pose))if(!ankleIds.includes(id))pose[id][2]-=lowerBody;
        if(stockGait)for(const id of ankleIds){
          const side=id.at(-1),hip=pose['hip'+side],ankle=pose[id];
          // Aim the knee forward from the hip-to-ankle line. The imported
          // lateral knee offsets make the trousers wobble in the turn.
          const pole=hip.map((v,axis)=>(v+ankle[axis])/2);
          pole[1]+=1;
          pose['knee'+side]=pole;
        }
      }
      if(stockGait)lowerGaitArms(rig,pose,action);
      applyIK(rig,pose,clip.ikDisabled||[]);
      const angles=structuredClone(old.angles),roll={};
      if(gait){
        for(let d=0;d<8;d++)for(const id of ankleIds){
          const view=angles?.[d];
          if(!Number.isFinite(view?.[id]))continue;
          const knee='knee'+id.at(-1);
          const original=(name)=>add(base.joints[name].position,old.joints[name]||[0,0,0]);
          let pitch=view[id]+shinPitch(original(id),original(knee),d,.5);
          if(stockGait){
            // Keep the planted sole flat and allow a small toe roll in swing.
            // The donor folds the toe nearly vertical on the compact boot.
            const clearance=Math.min(1,Math.max(0,(pose[id][2]-rig.joints[id].position[2])/.7));
            const maxRoll=compactRun?25:18;
            pitch=Math.max(-maxRoll,Math.min(maxRoll,wrapAngle(pitch)))*clearance;
            if(d===2)roll[id]=pitch;
          }
          view[id]=wrapAngle(pitch-shinPitch(pose[id],pose[knee],d,.2));
        }
      }
      if(stockGait)transfer.bootRoll[key.frame]=roll;
      return {...old,...(angles?{angles}:{}),joints:Object.fromEntries(Object.entries(pose).map(([id,pos])=>[id,sub(pos,rig.joints[id].position)]))};
    });
    rig.clips[action]=transfer;
  }
  return rig;
}
