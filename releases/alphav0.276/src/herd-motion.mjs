// Stock herd poses use the native rig axes (lateral, forward, height).
// Bake offsets into ordinary Studio keys so each contact remains editable.
const tau=2*Math.PI;
const round=x=>Math.round(x*1000)/1000;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const delta=(a,b)=>a.map((x,i)=>round(x-b[i]));

function stance(big,revision=2){
 const p=big?{
  pelvis:[0,-12,28],chest:[0,11,29],neck:[0,17,31],head:[0,24,32],jaw:[0,30,26],
  trunkBase:[0,32,23],trunkMid:[0,34,13],trunkTip:[0,37,5],
  tailBase:[0,-24,30],tailMid:[0,-26,21],tailTip:[0,-27,12],
 }:{
  pelvis:[0,-10,23],chest:[0,8,23.5],neck:[0,14,30],head:[0,21,34],jaw:[0,24,30],
  tailBase:[0,-18,25],tailMid:[0,-22,19],tailTip:[0,-23,10],
 };
 for(const s of [-1,1]){
  const id=s<0?'L':'R';
  p['ear'+id]=big?[13*s,14,33]:[2.6*s,19,40];
  p['eye'+id]=big?[6*s,28,34]:[3*s,23,35];
  if(big)p['tusk'+id]=[6*s,39,25];
  for(const front of [false,true]){
   const x=s*(big?7:3.5),y=front?(big?12:9):(big?-13:-11);
   p[(front?'shoulder':'hip')+id]=[x,y,big?25:front?20:22];
   p[(front?'elbow':'knee')+id]=[x,y+(front||big&&revision>=2?1:-2),big?13:10];
   p[(front?'frontPaw':'rearPaw')+id]=[x,y+(front?1:-1),big?2:1.5];
  }
 }
 return p;
}

// Follow the rest bend. The elephant rear joint is a forward knee,
// while the zebra rear joint represents the hock. Keep the foot fixed in
// stance and let the upper attachment travel vertically in the muscle mass.
function leg(p,rest,id,front,big,phase,span,contact){
 const root=(front?'shoulder':'hip')+id,mid=(front?'elbow':'knee')+id,end=(front?'frontPaw':'rearPaw')+id;
 const a=rest[root],b=rest[mid],f=rest[end];
 const upper=Math.hypot(...delta(a,b)),lower=Math.hypot(...delta(b,f));
 const t=Math.max(0,(phase-contact)/(1-contact));
 const reach=t?-.5*Math.cos(t*Math.PI)-.12*Math.sin(t*tau):.5-phase/contact;
 const lift=Math.sin(t*Math.PI)*(big?4:front?8:6)*Math.min(1,span/17);
 const y=a[1]+reach*span+(front?1:-1);
 const z=f[2]+lift;
 // Rotate the shoulder blade and pelvis into an extended step rather
 // than pulling the whole joint down to reach the ground.
 const pivot=a[1]+reach*span*(big?.13:front?.31:.25);
 const dy=y-pivot,max=upper+lower-.12;
 const height=Math.min(p[root][2],z+Math.sqrt(max*max-dy*dy));
 const dz=height-z,len=Math.hypot(dy,dz);
 const along=(upper*upper-lower*lower+len*len)/(2*len);
 const direction=Math.sign((b[1]-a[1])*(a[2]-f[2])-(a[2]-b[2])*(f[1]-a[1]));
 const bend=Math.sqrt(Math.max(0,upper*upper-along*along))*direction;
 p[root]=[a[0],pivot,height];
 p[mid]=[a[0],pivot+(dy*along+dz*bend)/len,height+(-dz*along+dy*bend)/len];
 p[end]=[a[0],y,z];
}

function gait(rest,big,action,revision=3){
 const idle=action==='idle',slow=action==='walk',gallop=!big&&!slow&&!idle;
 const length=idle?30:slow?20:big?16:12;
 const contact=gallop?4/12:slow?.65:.5,span=gallop?25:slow?12:18;
 const keys=[];
 for(let frame=0;frame<length;frame++){
  const t=frame/length,r=t*tau,p=structuredClone(rest);
  const sway=idle?.45*Math.sin(r):gallop?1.45*Math.cos(r+.45):.65*Math.cos(2*r);
  const pitch=idle?0:gallop?1.35*Math.sin(r):.55*Math.sin(2*r);
  for(const [name,v] of Object.entries(p)){
   if(/Paw|elbow|knee/.test(name))continue;
   v[2]+=sway+pitch*Math.max(-1,Math.min(1,v[1]/14));
   if(/head|jaw|eye|ear|tusk|trunk/.test(name))v[2]+=(idle?.4:1)*Math.sin((gallop?r:2*r)-.6);
   if(name.startsWith('ear'))v[1]+=(big?1.3:.6)*Math.sin(r-.9);
  }
  for(const [i,name] of ['tailBase','tailMid','tailTip'].entries()){
   p[name][0]=(i+1)*Math.sin(r-i*.6);
   if(!idle){
    p[name][1]-=i*(slow?1:big?2:4);
    p[name][2]+=i*((slow?1:big?2:4)+Math.sin(r-i*.7));
   }
  }
  if(big){
   if(revision>=3&&!idle&&!slow){
    // Pitch the skull six degrees about the neck. The flexible trunk
    // hangs from the new position without rotating its tip into the floor.
    const angle=Math.PI/30,c=Math.cos(angle),s=Math.sin(angle);
    for(const [name,v] of Object.entries(p))if(/^(head|jaw|eye|ear|tusk)/.test(name)){
     const y=v[1]-p.neck[1],z=v[2]-p.neck[2];
     v[1]=p.neck[1]+y*c+z*s;
     v[2]=p.neck[2]-y*s+z*c;
    }
   }
   let prev=p.head;
   for(const [i,name] of ['trunkBase','trunkMid','trunkTip'].entries()){
    const angle=[.77,.08,.35][i]+(idle?0:slow?.09:.16)+[.05,.13,.32][i]*Math.sin(2*r-.85*i);
    const len=[12,10,9][i];
    p[name]=add(prev,[.35*Math.sin(r-i),len*Math.sin(angle),-len*Math.cos(angle)]);
    prev=p[name];
   }
  }
  if(!idle)for(const front of [false,true])for(const id of ['L','R']){
   // Lateral four-beat elephant gait, gathered then extended zebra gallop.
   const landing=gallop?((front?4:0)+(id==='R'?2:0))/12:(front?.25:0)+(id==='R'?.5:0);
   leg(p,rest,id,front,big,(t-landing+1)%1,span,contact);
  }
  keys.push({frame,joints:Object.fromEntries(Object.keys(p).map(n=>[n,delta(p[n],rest[n])]))});
 }
 return {keys,length,loop:true,fps:idle?10:slow?17:big?24:28,...(!idle&&{stride:span/contact})};
}

function showDiagonalEyes(model){
 // The stock front quarters expose a sliver of the far eye. Preserve
 // custom Studio visibility maps and the hidden eye in a true profile.
 for(const [eye,d,stock] of [
  ['eyeL',1,[true,false,false,false,false,false,true,true]],
  ['eyeR',7,[true,true,true,false,false,false,false,false]]
 ])if(same(model.visibility[eye],stock))model.visibility[eye][d]=true;
}

export function fitHerdRig(model,original=model){
 if(model.ik)return model;
 if(model.type==='elephant'&&[1,2].includes(model.herdFit)){
  // Saved Studio rigs may already have the earlier stock fits. Do not replace edits.
  const previous=stance(true,model.herdFit),rest=stance(true);
  const actions=['walk','run','charge'];
  if(Object.keys(previous).some(n=>!same(model.joints[n].position,previous[n]))||
     actions.some(n=>!same(model.clips[n],gait(previous,true,n,model.herdFit))))return model;
  for(const n of ['kneeL','kneeR'])model.joints[n].position=rest[n];
  for(const n of actions)model.clips[n]=gait(rest,true,n);
  showDiagonalEyes(model);
  model.herdFit=3;
  return model;
 }
 if(model.herdFit||!same(model.joints,original.joints))return model;
 // A custom clip is authored against the previous bind pose. Keep that rig intact.
 if(Object.keys(original.clips).some(name=>!same(model.clips[name],original.clips[name])))return model;
 const big=model.type==='elephant',rest=stance(big);
 for(const [name,clip] of Object.entries(model.clips)){
  if(['walk','run','charge','idle'].includes(name)){
   model.clips[name]=gait(rest,big,name);
   continue;
  }
  // Keep the original action poses at full extension and ease in the new
  // proportions near standing. Collapse clips settle on the same ground.
  for(const key of clip.keys){
   const u=key.frame/(clip.length-1);
   const weight=name==='death'?u:name==='rear'?Math.sin(Math.PI*u):0;
   for(const [n,offset] of Object.entries(key.joints)){
    const correction=delta(model.joints[n].position,rest[n]);
    key.joints[n]=offset.map((v,i)=>round(v+weight*correction[i]));
   }
  }
 }
 for(const [name,position] of Object.entries(rest))model.joints[name].position=position;
 if(big)showDiagonalEyes(model);
 else for(const eye of ['eyeL','eyeR']){
  if(same(model.visibility[eye],original.visibility[eye])){
   model.visibility[eye]=eye==='eyeL'?[true,false,false,false,false,false,true,true]:[true,true,true,false,false,false,false,false];
  }
 }
 model.herdFit=big?3:1;
 return model;
}
