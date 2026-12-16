import {refineClips} from './halfway-motion.mjs';
export function averagePose(source) {
  const p=structuredClone(source);
  const offset=(id,base,scale)=>source[id].map((v,i)=>p[base][i]+(v-source[base][i])*scale);
  for(const side of ['L','R']){
    const shoulder='shoulder'+side, elbow='elbow'+side, hand='hand'+side;
    // Spread the sockets in the torso's turning plane without lifting them.
    const other=source[side==='L'?'shoulderR':'shoulderL'];
    p[shoulder]=source[shoulder].map((v,i)=>v+.29*(v-other[i]));
    p[elbow]=offset(elbow,shoulder,1.32);
    p[hand]=offset(hand,elbow,1.32);
    // Splay hanging arms, leaving raised poses free to cross the body.
    const a=(side==='L'?-1:1)*.145;
    for(const id of [elbow,hand]){
      const [x,,z]=p[id].map((v,i)=>v-p[shoulder][i]);
      p[id][0]=p[shoulder][0]+Math.cos(a)*x-Math.sin(a)*z;
      p[id][2]=p[shoulder][2]+Math.sin(a)*x+Math.cos(a)*z;
    }
    for(const id of ['hip','knee','foot','toe'])p[id+side][0]+=side==='L'?-1.36:1.36;
  }
  p.head=offset('head','neck',.83);
  for(const id of ['eyeL','eyeR','nose','mouth','earL','earR','headUp','headFront','hair'])
    if(source[id])p[id]=offset(id,'head',1);
  return p;
}

export function averageExplorer(current,amount=1){
  const rig=structuredClone(current);
  rig.name=amount===.5?'Explorer / halfway':'Explorer / average';
  if(amount===.5)rig.wowRebound.tailored=true;
  if(amount===.5)rig.wowRebound.eyeFit={scale:.85,lift:.65};
  const target={bootWidth:1.33,armArt:1.82,legWidth:1.41,torsoDepth:1.56,profileChest:.92,headArt:.98};
  const mix=(a,b)=>amount===1?b:a+(b-a)*amount;
  for(const [id,value] of Object.entries(target))
    rig.wowRebound[id]=mix(current.wowRebound[id]??1,value);
  function blend(source){
    const p=averagePose(source);
    for(const [id,v] of Object.entries(p))p[id]=v.map((n,i)=>mix(source[id][i],n));
    return p;
  }
  if(amount===.5)rig.wowRebound.headArt*=1.10;
  rig.joints.head.editor.baseScale=rig.wowRebound.headArt;
  const map=fn=>Object.fromEntries(Object.entries(current.joints).map(([id,j])=>[id,fn(id,j.position)]));
  const rest=blend(map((id,v)=>v));
  for(const [id,j] of Object.entries(rig.joints))j.position=rest[id];
  for(const clip of Object.values(rig.clips))for(const key of clip.keys){
    const points=blend(map((id,v)=>v.map((x,i)=>x+(key.joints[id]?.[i]??0))));
    key.joints=map(id=>points[id].map((x,i)=>x-rest[id][i]));
  }
  if(amount===.5)refineClips(rig,rest);
  return rig;
}
