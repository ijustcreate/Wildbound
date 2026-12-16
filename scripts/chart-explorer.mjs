// V3 preview. Native coordinates are lateral, forward, height. Keys in
// the supplied timing chart land every third frame, 25 repeats 1.
const add=(a,b,t=1)=>a.map((x,i)=>x+b[i]*t);
const diff=(a,b)=>add(a,b,-1);
const headParts=['head','headUp','headFront','earL','earR','nose','eyeL','eyeR','mouth','hair'];
const map=(obj,fn)=>Object.fromEntries(Object.keys(obj).map(id=>[id,fn(id)]));
const legScale=1.44;
export function lengthen(source,lying=false){
  const p=structuredClone(source);
  const extend=(id,base,factor)=>p[id]=add(p[base],diff(source[id],source[base]),factor);
  // Scale from the standing ground point, or along the floor in a low pose.
  const h=source.pelvis[2];
  p.pelvis[2]+=Math.max(0,h-6)*.54;
  for(const id of ['spine','chest','neck'])extend(id,'pelvis',1.14);
  for(const id of headParts)p[id]=add(p.neck,diff(source[id],source.neck));
  for(const side of ['L','R']){
    const hip='hip'+side,foot='foot'+side,knee='knee'+side,shoulder='shoulder'+side;
    extend(hip,'pelvis',.87);
    for(const id of [knee,foot]){
      extend(id,hip,legScale);
      if(lying)p[id][2]=source[id][2];
      else{
        p[id][0]=source[id][0]*.94;
        p[id][2]=1.119+(source[id][2]-1.119)*legScale;
      }
    }
    extend('toe'+side,foot,1);
    extend(shoulder,'neck',.88);
    for(const id of ['elbow','hand']){
      extend(id+side,shoulder,1.17);
      if(lying)p[id+side][2]=source[id+side][2];
    }
  }
  return p;
}
function curve(values,f){
  const k=Math.floor(f/3),u=f/3-k;
  const at=i=>values[(k+i+values.length)%values.length];
  const a=at(-1),b=at(0),c=at(1),d=at(2);
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
}
function walk(rest,frame,roll){
  const p=structuredClone(rest),t=frame*Math.PI/12;
  // Load the planted foot gradually without dropping the entire upper body.
  const z=curve([25.15,23.45,26.75,26.95],frame);
  const sway=.56*Math.sin(t),lean=curve([.185,.221,.17,.19],frame);
  const trunk=h=>[sway,h*Math.sin(lean),z+h*Math.cos(lean)];
  p.pelvis=trunk(1.25);p.spine=trunk(6);p.chest=trunk(10);p.neck=trunk(15);
  const head=trunk(22.5);
  for(const id of headParts)p[id]=add(head,diff(rest[id],rest.head));
  for(const side of ['L','R']){
    const sign=side==='L'?-1:1,f=(frame+(sign<0?12:0))%24;
    const swing=Math.cos(f*Math.PI/12);
    const x=sway+sign*2.54;
    const y=curve([11.9,5.4,-1.1,-10.8,-18.25,-16.2,-9.1,.5],f);
    // Ease out of the swing before heel strike, then roll onto the flat sole.
    const lift=curve([1.38,1.119,1.119,3.18,6.05,9.85,7.65,4.55],f);
    const height=f>21?1.38+3.17*((24-f)/3)**1.65:Math.max(1.119,lift);
    const hip=p['hip'+side]=[x,.52*swing,z];
    const foot=p['foot'+side]=[sign*2.92,y,height];
    const v=diff(foot,hip),len=Math.hypot(...v);
    const rise=Math.sqrt(Math.max(0,13.2**2-len*len/4));
    const pole=[0,-v[2],v[1]];
    p['knee'+side]=add(add(hip,v,.5),pole,rise/Math.hypot(...pole));
    p['toe'+side]=add(foot,[0,2,-1.1]);
    roll['foot'+side]=curve([16,0,0,-29,-51,-69,-37,-8],f);
    const shoulder=p['shoulder'+side]=add(trunk(14.95),[sign*5,-swing*1.1,0]);
    const upper=-.54*Math.cos((f-.8)*Math.PI/12)-.14;
    const lower=upper+.38-.14*swing;
    const arm=(point,a,l)=>add(point,[sign*.52,l*Math.sin(a),-l*Math.cos(a)]);
    const elbow=p['elbow'+side]=arm(shoulder,upper,8.2);
    p['hand'+side]=arm(elbow,lower,8.05);
  }
  return p;
}
export function chartExplorer(v1){
  const rig=structuredClone(v1);
  rig.name='Explorer / V3';
  const fit=rig.wowRebound;
  fit.armArt*=.86;fit.legWidth*=.82;fit.bootWidth*=.93;fit.shirtWidth=.87;
  const old=map(rig.joints,id=>rig.joints[id].position),rest=lengthen(old);
  for(const id in rest)rig.joints[id].position=rest[id];
  const offsets=p=>map(rest,id=>diff(p[id],rest[id]));
  for(const [action,clip] of Object.entries(rig.clips)){
    if(action==='walk')continue;
    for(const key of clip.keys){
      const src=map(old,id=>add(old[id],key.joints[id]));
      key.joints=offsets(lengthen(src,action==='sleep'));
    }
  }
  const bootRoll=Array.from({length:24},()=>({}));
  Object.assign(rig.clips.walk,{length:24,fps:24,loop:true,bootRoll,
    keys:bootRoll.map((roll,frame)=>({frame,joints:offsets(walk(rest,frame,roll))}))});
  return rig;
}

// Preserve the chart's contacts and opposing swing, fitted to the shorter rig.
export function fitChartWalk(rig,rest){
  const bootRoll=Array.from({length:24},()=>({}));
  const distance=(a,b)=>Math.hypot(...diff(rest[a],rest[b]));
  const leg=(distance('hipR','kneeR')+distance('kneeR','footR'))/26.4;
  const torso=(rest.neck[2]-rest.hipR[2])/15;
  const keys=bootRoll.map((roll,frame)=>{
    const src=walk(rest,frame,roll),p=structuredClone(rest);
    const origin=[src.pelvis[0]*.7,0,1.119+(src.hipR[2]-1.119)*leg];
    for(const id of ['pelvis','spine','chest','neck'])
      p[id]=add(origin,[0,src[id][1],src[id][2]-src.hipR[2]],torso);
    const head=add(p.neck,diff(src.head,src.neck),distance('head','neck')/7.5);
    head[1]-=.94; // Set the whole face back over the collar without pitching it.
    for(const id of headParts)p[id]=add(head,diff(rest[id],rest.head));
    for(const side of ['L','R']){
      const sign=side==='L'?-1:1,hip='hip'+side,foot='foot'+side,knee='knee'+side;
      const track=rest[hip][0]+sign*.32;
      p[hip]=add(origin,[rest[hip][0],src[hip][1]*torso,0]);
      for(const id of [knee,foot]){
        p[id]=add(p[hip],diff(src[id],src[hip]),leg);
        p[id][0]=id===foot?track:(p[hip][0]+track)*.5;
      }
      p['toe'+side]=add(p[foot],diff(rest['toe'+side],rest[foot]));
      const shoulder='shoulder'+side;
      p[shoulder]=add(p.neck,[sign*5.45,(src[shoulder][1]-src.neck[1])*torso,-.48]);
      let base=shoulder;
      for(const id of ['elbow'+side,'hand'+side]){
        const delta=diff(src[id],src[base]);
        delta[0]=sign*1.55;
        p[id]=add(p[base],delta,distance(id,base)/Math.hypot(...delta));
        base=id;
      }
    }
    return {frame,joints:map(rest,id=>diff(p[id],rest[id]))};
  });
  Object.assign(rig.clips.walk,{length:24,fps:24,loop:true,bootRoll,keys});
}
