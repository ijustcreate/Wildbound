import {paintWildEye} from './night-wildlife.mjs';
import { paintLayers } from "./render-order.mjs";
import {pixelVolume,pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import { defaultLionMotion, lionFrame, lionAction } from "./lion-motion.mjs";
import {
  poseAt,
  projectPoint,
  facingIndex,
  validateMotion,
} from "./player-motion.mjs";

const ink='#24352b', belly='#aa9b66', deepBelly='#666244';
const blend=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);

function skinStrip(c,ribs,d,palette){
 const face=(points,color)=>pixelPolygon(c,points.map(v=>projectPoint(v,d)),color);
 const shape=(side,top)=>ribs.map(({v,w,z})=>[v[0]+side*w,v[1],v[2]+(top?z:0)]);
 const left=shape(-1,false),right=shape(1,false);
 const near=(d===0||d>4)?right:left,far=near===right?left:right;
 const rim=near.map((v,i)=>[v[0],v[1],v[2]-.8]);
 const crown=ribs.map(({v,w,z})=>[v[0]-w*.28,v[1],v[2]+z]);
 face([...far,...rim.slice().reverse()],ink);
 face([...crown,...near.slice().reverse()],palette.shade);
 face([...far,...crown.slice().reverse()],palette.body);
 face([...crown,...crown.map((v,i)=>[v[0]-ribs[i].w*.4,v[1],v[2]-.4]).reverse()],palette.light);
}

function roundedLeg(c,pose,names,side,width,d,pal){
 const points=names.map(name=>pose[name]);
 const tone={...pal,outline:ink};
 const projected=points.map(v=>projectPoint(v,d)),sign=side==='L'?-1:1;
 // Connected tapered limbs with broad elbows and solid short paws.
 for(let i=0;i<projected.length-1;i++){
  const a=projected[i],b=projected[i+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  const w0=width*(i===0?.88:.59),w1=width*(i===0?.65:.46);
  const strip=(r0,r1,color,offset=0)=>pixelPolygon(c,[
   {x:a.x+nx*r0,y:a.y+ny*r0+offset},{x:b.x+nx*r1,y:b.y+ny*r1+offset},
   {x:b.x-nx*r1,y:b.y-ny*r1+offset},{x:a.x-nx*r0,y:a.y-ny*r0+offset}
  ],color);
  strip(w0+.5,w1+.5,ink);strip(w0,w1,pal.shade);strip(w0*.59,w1*.6,pal.body,-.5);
 }
 const foot=points.at(-1);
 pixelVolume(c,foot,width*.83,width*.78,1.3,d,tone);
 for(const shift of [-1.3,0,1.3]){
  const p=projectPoint([foot[0]+sign*(width*.66+shift*.22),foot[1]+shift+1.3,foot[2]+.1],d);
  c.fillStyle=belly;c.fillRect(Math.round(p.x),Math.round(p.y),1,1);
 }
}
export function defaultAlligatorMotion() {
  const m = defaultLionMotion();
  delete m.clips.sit;
  m.type = "crocodile";
  m.name = "Alligator";
  m.palette = {
    body: "#60784b",
    shade: "#3d5440",
    light: "#a9ad72",
    mouth: "#e1d1a3",
    eyes: "#e4ac52",
  };
  m.shape = { bodyWidth: 13, headWidth: 5, legWidth: 4, tailWidth: 9 };
  for (const [name, j] of Object.entries(m.joints)) {
    j.position[2] *= 0.48;
    if (/^(shoulder|elbow|frontPaw|hip|knee|hock|rearPaw)/.test(name))
      j.position[0] *= 1.5;
  }
  const set = (n, p) => (m.joints[n].position = p);
  set("head", [0, 20, 6]);
  set("face", [0, 25, 6]);
  set("muzzle", [0, 31, 5]);
  set("nose", [0, 34, 6]);
  set("eyeL", [-3, 23, 9]);
  set("eyeR", [3, 23, 9]);
  set("tailBase", [0, -15, 7]);
  set("tailMid", [0, -29, 5]);
  set("tailTip", [0, -44, 2]);
  for (const name of ["face", "muzzle", "nose"]) m.visibility[name].fill(true);
  m.visibility.earL.fill(false);
  m.visibility.earR.fill(false);
  for (const clip of Object.values(m.clips))
    for (const key of clip.keys)
      for (const v of Object.values(key.joints)) v[2] *= 0.4;
  m.clips.lunge = m.clips.pounce;
  delete m.clips.pounce;
  return m;
}
export const alligatorMotion = defaultAlligatorMotion();
export const validateAlligatorMotion = (m) =>
  m?.type === "crocodile" &&
  validateMotion(m, defaultAlligatorMotion()) &&
  Object.keys(defaultAlligatorMotion().visibility).every(
    (n) =>
      Array.isArray(m.visibility?.[n]) &&
      m.visibility[n].length === 8 &&
      m.visibility[n].every((v) => typeof v === "boolean"),
  );
export function replaceAlligatorMotion(m) {
  if (!validateAlligatorMotion(m)) throw Error("Invalid alligator rig");
  Object.assign(alligatorMotion, structuredClone(m));
}
export function drawAlligator(
  c,
  a,
  time,
  m = alligatorMotion,
  suppliedPose = null,
) {
  const action =
    a.animationAction || (a.hp<=0?'death':a.state === "charge" ? "lunge" : lionAction(a));
  const frame = Number.isFinite(a.playerFrame)
    ? a.playerFrame
    : action === "death" ? Math.min(1,(a.deathTimer||0)/.72)*((m.clips.death?.length||8)-1) : action === "lunge"
      ? Math.max(0, 1 - (a.timer || 0) / (a.motionDuration || 0.48)) * 7
      : lionFrame({ ...a, animationAction: action }, time, m);
  const d=facingIndex(a.faceX,a.faceY);
  const pose=suppliedPose||poseAt(m,action,frame);
  // Real low-slung gait: a restrained lateral spine wave transfers from hip
  // through the heavy tail, without changing editable authored poses.
  if(!suppliedPose&&['walk','run'].includes(action)){
    const phase=frame*Math.PI*2/(m.clips[action]?.length||8),amount=action==='run'?1.25:.8;
    pose.pelvis=[...pose.pelvis];pose.chest=[...pose.chest];
    pose.pelvis[0]+=Math.sin(phase)*amount;pose.chest[0]-=Math.sin(phase)*amount*.65;
    for(const [n,strength,lag] of [['tailBase',1,.45],['tailMid',2.6,.9],['tailTip',4.0,1.45]]){
      pose[n]=[...pose[n]];pose[n][0]+=Math.sin(phase-lag)*strength*amount;
    }
  }
  const p = Object.fromEntries(
      Object.entries(pose).map(([n, v]) => [n, projectPoint(v, d)]),
    );
  const s = m.shape,
    pal = m.palette,
    q = [],
    add = (depth, fn, id, bone, bones) => q.push({ depth, fn, id, bone, bones }),
    visible = (n) => m.visibility[n]?.[d] !== false;
  for (const side of ["L", "R"])
    for (const chain of [
      ["shoulder", "elbow", "frontPaw"],
      ["hip", "knee", "hock", "rearPaw"],
    ]) {
      const names = chain.map((n) => n + side),
        x = names[0],
        z = names.at(-1);
      add((p[x].depth + p[z].depth) / 2, () => roundedLeg(c,pose,names,side,s.legWidth*1.02,d,pal),
        (chain[0] === "shoulder" ? "Front leg " : "Rear leg ") + side, x, names);
    }
  for (const [x, y, w] of [
    ["tailBase", "tailMid", s.tailWidth*1.36],
    ["tailMid", "tailTip", s.tailWidth * 0.68],
  ])
    add((p[x].depth + p[y].depth) / 2, () => {
      const tip=y==='tailTip',ribs=[0,.25,.5,.75,1].map(t=>({
        v:blend(pose[x],pose[y],t),w:Math.max(.55,w*.60*(1-t*(tip?.93:.50))),z:Math.max(.6,w*.32*(1-t*(tip?.86:.50))),
      }));
      skinStrip(c,ribs,d,pal);
      // Tapering scutes: broad quiet folds and one warm crown facet.
      for(const {v,w,z} of ribs.slice(1,-1)){
       for(const sign of [-1,1]){
        const x=v[0]+sign*w*.24,y=v[1],h=v[2]+z;
        const poly=(pts,color)=>pixelPolygon(c,pts.map(pt=>projectPoint(pt,d)),color);
        poly([[x-w*.32,y-1.8,h-.3],[x+w*.28,y-1.5,h-.3],[x+w*.30,y+1.5,h-.2],[x-w*.29,y+1.6,h-.3]],pal.shade);
        poly([[x-w*.24,y-.7,h],[x+w*.19,y-1.1,h],[x+w*.17,y+.75,h]],pal.light);
       }
      }
    }, y === "tailTip" ? "Tail tip" : "Tail base", x, [x, y]);
  add((p.pelvis.depth + p.chest.depth) / 2, () => {
    const width=s.bodyWidth*1.32,skin={...pal,outline:ink};
    const rump=blend(pose.tailBase,pose.pelvis,.04),neck=blend(pose.chest,pose.head,.62);
    const ribs=[{v:rump,w:width*.43,z:2.6},{v:blend(rump,pose.pelvis,.43),w:width*.58,z:4.0},{v:pose.pelvis,w:width*.63,z:5.0},
      {v:blend(pose.pelvis,pose.chest,.48),w:width*.69,z:5.8},
      {v:pose.chest,w:width*.59,z:4.8},{v:neck,w:width*.4,z:2.9}];
    pixelVolume(c,blend(pose.pelvis,pose.chest,.48),width*.66,12,3.8,d,{...skin,body:belly,shade:deepBelly});
    skinStrip(c,ribs,d,skin);
    // Paired raised osteoderms along the true dorsal silhouette, with a
    // quieter staggered flank row under the same native light.
    for(const side of [-1,1])for(let i=0;i<6;i++){
      const v=blend(rump,neck,(i+.35+(side===1?.12:0))/6);
      v[0]+=side*width*.25;v[2]+=3.5+1.6*Math.sin((i+.5)/6*Math.PI);
      const x=v[0],y=v[1],z=v[2],f=side*.55;
      const face=(pts,color)=>pixelPolygon(c,pts.map(pt=>projectPoint(pt,d)),color);
      face([[x-2.5,y-2.5,z-.4],[x+2.6,y-2.4,z-.4],[x+2.6,y+2.3,z-.4],[x-2.5,y+2.5,z-.4]],pal.shade);
      face([[x-2.0,y-1.8,z],[x+1.9,y-1.7,z],[x+1.5,y+.8,z+1.05],[x-1.35,y+1.4,z+.65]],pal.body);
      face([[x-1.9,y-1.8,z],[x+1.9,y-1.7,z],[x+f,y-.25,z+1.3]],pal.light);
      if(i>0&&i<5&&i%2===0){
        const v2=[x+side*width*.24,y,z-2.3],p2=projectPoint(v2,d);c.fillStyle=pal.shade;c.fillRect(Math.round(p2.x),Math.round(p2.y),2,1);
      }
    }
  }, "Body", "chest", ["pelvis", "chest"]);
  add(p.head.depth, () => {
    const skin={...pal,outline:ink},w=s.headWidth*1.48;
    pixelVolume(c,blend(pose.chest,pose.head,.8),w*1.21,6,3.7,d,skin);
    if (visible("muzzle")) {
      const open=['bite','lunge','windup'].includes(action)?(action==='windup'?2:3+Math.sin(Math.min(1,frame/7)*Math.PI)*3):0;
      const noseTip=[pose.nose[0],pose.nose[1]+1.4,pose.nose[2]-.7];
      const ribs=[{v:pose.head,w:w*1.14,z:3.9},{v:pose.face,w:w*1.04,z:2.8},
        {v:pose.muzzle,w:w*1.01,z:2.1},{v:pose.nose,w:w*.93,z:1.7},{v:noseTip,w:w*.72,z:1.0}];
      const lower=ribs.map(({v,w,z},i)=>({v:[v[0],v[1],v[2]-2-open*i/3],w:w*.97,z:z*.31}));
      skinStrip(c,lower,d,{body:belly,shade:deepBelly,light:'#c5b47b'});
      skinStrip(c,ribs,d,skin);
      // Distinct lip seam and blunt broad nose plane.
      for(const sign of [-1,1]){
       const edge=ribs.map(({v,w})=>projectPoint([v[0]+sign*w*.95,v[1],v[2]-.5],d));
       if(d!==4)for(let i=1;i<edge.length;i++)pixelLine(c,edge[i-1],edge[i],ink,1);
      }
      const side=d>0&&d<4?-1:1;
      for(const sign of d===0?[-1,1]:d===4?[]:[side])for(const fraction of [.29,.55,.82]){
        const v=blend(pose.face,pose.nose,fraction);v[0]+=sign*w*(.98-fraction*.21);v[2]-=1.5;
        const spot=projectPoint(v,d);
        if(open>0||fraction===.55)pixelLine(c,spot,{x:spot.x,y:spot.y+(open>0?1.8:.9)},pal.mouth,1);
      }
      if(visible('nose')&&d!==4)for(const sign of [-1,1]){
        const spot=projectPoint([pose.nose[0]+sign*w*.36,pose.nose[1]-.8,pose.nose[2]+1.7],d);
        c.fillStyle=ink;c.fillRect(Math.round(spot.x),Math.round(spot.y),1,1);
      }
    }
    for (const n of ["eyeL", "eyeR"])
      if (visible(n)){
        const eye=pose[n],sign=n==='eyeL'?-1:1;
        const brow=[eye[0]+sign*1.5,eye[1],eye[2]+.35];
        pixelVolume(c,brow,3.5,3.7,2.0,d,{...skin,outline:pal.shade});
        const spot=projectPoint([brow[0]+sign*.95,brow[1]+1.35,brow[2]+.2],d);
        const x=Math.round(spot.x),y=Math.round(spot.y);
        c.fillStyle=ink;c.fillRect(x-1,y-1,4,3);
        paintWildEye(c,a,x,y,pal.eyes,2);
        c.fillStyle=pal.light;c.fillRect(x-1,y-2,3,1);
        if(!a.nightWildEyes){c.fillStyle=ink;c.fillRect(x+1,y,1,2);}
      }
  }, "Head", "head", ["head", "neck"]);
  paintLayers(q, m, d, c, p);
  return p;
}
