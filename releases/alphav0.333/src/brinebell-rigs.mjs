import {drawNativeChartmaker} from './brinebell-native-chartmaker.mjs';
import {drawChartmaker} from './brinebell-chartmaker.mjs';
import {fitTradeClips,tradePose} from './brinebell-trade-motion.mjs';
import {BRINEBELL_CAST} from './brinebell-data.mjs';
import {defaultNativePlayerMotion,drawPlayer,poseAt,playerPose,playerFrame} from './player-motion.mjs';
import {CREATURE_PACK} from './creature-packs/wildlife.mjs';
import {BRINEBELL_SHEEP_MOTION} from './brinebell-sheep-motion-data.mjs';
import {createExplorerTurnaround} from './explorer-turnaround-rig.mjs';

// Preserve the sampled upper body. Plant each hoof for 60% of the stride,
// then swing it forward under its own shoulder or hip instead of across the body.
function fitFlockWalk(model){
  // Keep the same track width while stopping, grazing and walking.
  for(const side of ['L','R']){
    const x=side==='L'?-5:5;
    for(const bone of ['elbow','knee','frontPaw','rearPaw'])model.joints[bone+side].position[0]=x;
    model.joints['rearPaw'+side].position[1]=-6;
    model.joints['knee'+side].position[1]=-5;
  }
  const walk=model.clips.walk;
  const stride=12*48/38;
  for(const {frame,joints} of walk.keys){
    for(const side of ['L','R'])for(const front of [true,false]){
      const phase=(frame/walk.length+(side==='L'?0:.5)+(front?0:.25))%1;
      const swing=Math.max(0,(phase-.6)/.4);
      const travel=stride*(.3-phase+swing*swing*(3-2*swing));
      const lift=3*Math.sin(Math.PI*swing)**2;
      if(!front)joints['hip'+side]=joints['hip'+side].map(delta=>delta*.2);
      joints[(front?'frontPaw':'rearPaw')+side]=[0,travel,lift];
      joints[(front?'elbow':'knee')+side]=[0,travel*.5+(front?1:-1)*lift*.65,lift*.45];
    }
  }
}
export function brinebellRigSubjects(){
  const subjects={};
  const compact=createExplorerTurnaround(defaultNativePlayerMotion());
  for(const npc of BRINEBELL_CAST){
    const defaults=()=>{
      const m=structuredClone(compact);
      m.name=npc.name;
      return fitTradeClips(m,npc.key);
    };
    const data=defaults();
    subjects[npc.id]={name:'Brinebell · '+npc.name,data,defaults,replace:m=>{
      if(!m.joints?.head||!m.clips?.idle)throw Error('Invalid Brinebell humanoid rig');
      for(const key of Object.keys(data))delete data[key];Object.assign(data,fitTradeClips(structuredClone(m),npc.key));
    },draw:(c,a,t,m=data,pose)=>{
      const actor={...a,appearance:npc.appearance,brinebellCostume:npc.key,brinebellPortrait:!npc.customOutfit};
      if(npc.key==='rowan_native'&&!npc.customOutfit)return drawNativeChartmaker(c,actor,m,pose||playerPose(actor,t,m));
      if(npc.key==='rowan'&&!npc.customOutfit&&drawChartmaker(c,actor,m,pose||playerPose(actor,t,m)))return;
      const posed=pose||tradePose(actor,npc.key,t,m,playerPose(actor,t,m),poseAt,playerFrame);
      return drawPlayer(c,actor,t,m,posed);
    },
      sprite:npc.id,selected:'handR',palette:['head','body','arms','legs'],tracks:['head','handL','handR','footL','footR'],clip:'walk',scale:6};
  }
  const base=CREATURE_PACK.subjects.sheep;
  for(const [id,wool,black] of [['brinebell_sheep',1,false],['brinebell_shorn_sheep',0,false],['brinebell_black_sheep',1,true]]){
    const defaults=()=>{
      const m=base.defaults();m.name=id.replaceAll('_',' ');
      Object.assign(m.clips,structuredClone(BRINEBELL_SHEEP_MOTION.clips));
      fitFlockWalk(m);
      m.shape.woolGrowth=wool;m.provenance=BRINEBELL_SHEEP_MOTION.provenance;
      return m;
    };
    const data=defaults();
    subjects[id]={...base,name:'Brinebell · '+(black?'Black sheep':wool?'Sheep / growing fleece':'Freshly shorn sheep'),data,defaults,
      shapeKeys:[...base.shapeKeys,'woolGrowth'],sprite:id,clip:'walk',replace:m=>{
        if(m.type!=='sheep'||!m.joints?.pelvis||!m.clips?.walk)throw Error('Invalid Brinebell sheep rig');
        for(const key of Object.keys(data))delete data[key];Object.assign(data,structuredClone(m));
      },draw:(c,a,t,m=data,pose)=>base.draw(c,{...a,woolGrowth:a.woolGrowth??m.shape.woolGrowth,blackWool:a.blackWool??black},t,m,pose)};
  }
  return subjects;
}
export const BRINEBELL_RIGS=brinebellRigSubjects();
