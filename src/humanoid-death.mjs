// Keep render state off replicated actors and save files.
const simulations=new WeakMap();
const links=['pelvis','chest','head',...['L','R'].flatMap(s=>['hip','knee','foot','shoulder','elbow','hand'].map(n=>n+s))];
export const articulated=model=>!["pelican","monkey","chicken","squashling"].includes(model?.type)&&links.every(id=>model?.joints?.[id]?.position?.length===3);
export function deathDirection(p,source){
 const x=p.room?p.roomX:p.x,y=p.room?p.roomY:p.y;
 let dx=source?.x-x,dy=source?.y-y;
 if(source&&(source.owner!=null||!(dx*dx+dy*dy))&&Math.hypot(source.vx,source.vy)>.001){
  dx=-source.vx;dy=-source.vy;
 }
 return dx*(p.faceX||0)+dy*(p.faceY??1)>0?'knockdown':'collapse';
}
function spawn(actor,m){
 const pts={},bones=[];
 const sign=actor.deathSide??((Number(actor.id)||0)%2?1:-1);
 const kick=actor.deathPush??-1;
 const scale=Math.max(.4,m.joints.head.position[2]/31);
 for(const id of links){
  const x=m.joints[id].position.slice(),weight=x[2]/(31*scale);
  const prev=x.slice();
  prev[0]-=sign*weight*.36*scale;
  prev[1]-=kick*weight*.47*scale;
  if(id.startsWith('hand'))prev[0]-=(id.endsWith('L')?-1:1)*.26*scale;
  const r=(id==='head'?5.5:id==='chest'?4:id==='pelvis'?3.6:id.startsWith('foot')?1.1:1.8)*scale;
  pts[id]={x,prev,r};
 }
 function bind(a,b,ratio=1,min=false){
  const p=pts[a],q=pts[b];
  const len=Math.hypot(...p.x.map((v,i)=>v-q.x[i]))*ratio;
  bones.push({p,q,len,min});
 }
 const rigid=['pelvis','chest','hipL','hipR','shoulderL','shoulderR'];
 rigid.forEach((a,i)=>rigid.slice(i+1).forEach(b=>bind(a,b)));
 bind('head','chest');bind('head','pelvis',.94,true);
 for(const s of ['L','R']){
  bind('head','shoulder'+s);
  for(const [a,b,c,r] of [['hip','knee','foot',.64],['shoulder','elbow','hand',.4]]){
   bind(a+s,b+s);bind(b+s,c+s);bind(a+s,c+s,r,true);
  }
  bind('hand'+s,'head',.35,true);bind('foot'+s,'chest',.58,true);
 }
 bind('kneeL','kneeR',.75,true);
 return {pts,bones,step:0,scale,m};
}
function advance(sim){
 const {pts,bones,scale}=sim;
 for(const id of links){
  const {x,prev,r}=pts[id],drag=x[2]<=r+.06?.78:.991;
  for(let i=0;i<3;i++){const v=(x[i]-prev[i])*drag;prev[i]=x[i];x[i]+=v}
  x[2]-=.084*scale;
 }
 for(let pass=0;pass<8;pass++){
  for(const {p,q,len,min} of bones){
   const a=p.x,b=q.x,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
   const dist=Math.sqrt(dx*dx+dy*dy+dz*dz)||.001;
   if(min&&dist>=len)continue;
   const t=(dist-len)*.5/dist;
   for(let i=0;i<3;i++){const v=(b[i]-a[i])*t;a[i]+=v;b[i]-=v}
  }
  for(const id of links){
   const {x,r,prev}=pts[id];
   if(x[2]<r){prev[2]=r+Math.min(.23,Math.max(0,prev[2]-x[2])*.13);x[2]=r}
  }
 }
 sim.step++;
}
export function deathPose(actor,model){
 const frame=Math.min(84,Math.floor(Math.max(0,actor.deathTimer??1.4)*60));
 let sim=simulations.get(actor);
 if(!sim||sim.m!==model||frame<sim.step){sim=spawn(actor,model);simulations.set(actor,sim)}
 while(sim.step<frame)advance(sim);
 const out={};
 for(const [id,joint] of Object.entries(model.joints)){
  let base=id;
  while(base&&!sim.pts[base])base=model.joints[base]?.parent;
  base||='chest';
  out[id]=joint.position.map((n,i)=>n+sim.pts[base].x[i]-model.joints[base].position[i]);
 }
 return out;
}
