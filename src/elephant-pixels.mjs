import {paintWildEye} from './night-wildlife.mjs';
import {herdPainter} from './herd-pixels.mjs';
export function drawElephantPixels(c,model,pose,d,actor={}){
 const {p,pal,ink,add,spot,line,poly,stroke,depth,forward,side,facing,mix,shift,finish}=herdPainter(c,model,pose,d);
 const h=p.head,slate='#697d85',deep='#394c58';
 // In profile the centerline joints have effectively identical depth.
 // Keep the head above the shoulder and the near ear above the head.
 const headDepth=side===0?depth+2:h.depth;
 add('Elephant body',['chest','pelvis'],depth,()=>{
  const rump=p.pelvis,shoulder=p.chest;
  stroke([[rump,12],[shoulder,13],[p.neck,9]],pal.shade);
  stroke([[shift(rump,0,-2),10],[shift(shoulder,0,-2),11],[shift(p.neck,0,-1),8]],slate,0);
  stroke([[shift(rump,-1,-4),8],[shift(shoulder,-1,-4),9],[shift(p.neck,0,-3),6]],pal.body,0);
  stroke([[shift(rump,-3,-9),2],[shift(shoulder,-2,-10),2.6]],pal.light,0);
  // Carry the flank into the camera-side limb below the belly line.
  if(side&&facing){
   const front=side<0,leg=facing<0?'R':'L';
   const id=(front?'Front':'Rear')+' leg '+leg;
   const paw=(front?'frontPaw':'rearPaw')+leg;
   if(model.visibility?.[paw]?.[d]!==false&&!model.boneSprites?.[id]?.[d]){
    const joint=p[(front?'shoulder':'hip')+leg],bend=p[(front?'elbow':'knee')+leg];
    const upper=mix(front?shoulder:rump,joint,.68);
    stroke([[upper,5.8],[mix(joint,bend,.55),4.6]],pal.shade,0);
    stroke([[upper,5],[mix(joint,bend,.36),3.6]],slate,0);
    spot(shift(upper,0,-3),5.2,5.6,pal.body);
   }
  }
  if(side<0)spot(shift(rump,0,-1),10,8,pal.body);
 });
 for(const suffix of ['L','R']){
  const ear='ear'+suffix,eye='eye'+suffix,tusk='tusk'+suffix;
  const near=p[ear].depth>=h.depth,sign=suffix==='L'?-1:1;
  const away=side===1?sign:side===-1?-sign:-facing;
  const earDepth=d===4?h.depth+1:near?Math.max(depth+1.2,headDepth+.5):h.depth-2;
  add('Elephant ear '+suffix,[ear,'head'],earDepth,()=>{
   const origin=mix(h,p[ear],.81);
   const farFront=side===1&&facing&&sign===facing;
   const e=shift(origin,farFront?facing*2:0,side<0?-3:farFront?0:!near&&side===0?2:-2);
   const panel=(pts,color)=>poly(e,away,pts,color);
   // A rounded upper rim rolls into a narrower lobe. The inner fold
   // changes sides at the temple, leaving only slate on the back.
   const back=side<0||side===0&&!near;
   panel([[-7,-5],[-5,-9],[-2,-11],[2,-12],[6,-12],[10,-10],[12,-7],
    [13,-3],[13,1],[11,5],[8,9],[4,11],[0,11],[-4,8],[-6,4]],ink);
   panel([[-6,-5],[-4,-8],[-1,-10],[3,-11],[6,-11],[9,-9],[11,-6],
    [12,-2],[11,3],[8,7],[4,10],[1,10],[-3,7],[-5,3]],pal.shade);
   panel([[-6,-5],[-4,-8],[0,-10],[6,-10],[9,-8],[11,-4],[10,1],
    [7,6],[4,8],[1,8],[-4,4]],slate);
   panel([[-5,-5],[-3,-8],[1,-10],[6,-10],[9,-7],[10,-4],[8,1],
    [5,5],[2,6],[-3,2]],pal.body);
   panel([[-4,-5],[-2,-8],[1,-10],[6,-10],[9,-7],[5,-8],[1,-8]],pal.light);
   if(back){
    panel([[-5,-5],[-1,-7],[3,-6],[0,-5],[-2,0],[-1,5],[-5,2]],slate);
    if(near&&facing)panel([[-7,-5],[-4,-8],[-2,-6],[-4,-2],[-4,3],[-7,1]],pal.body);
    return;
   }
   panel([[-4,-2],[0,-5],[5,-5],[8,-3],[7,1],[3,6],[0,5]],'#877d80');
   panel([[-3,-2],[1,-4],[5,-4],[6,-2],[3,0],[1,4]],'#bc9990');
   panel([[-3,-2],[1,-2],[3,2]],pal.shade);
   if(near)panel([[-8,-5],[-5,-8],[-2,-7],[-4,-3],[-3,2],[-1,6],[-7,4]],pal.body);
  });
  const farEye=side===1&&facing===sign;
  if(farEye||p[eye].depth>=h.depth-.1)add('Elephant eye '+suffix,[eye,'head'],headDepth+4,()=>{
   const q=shift(p[eye],farEye?facing:0,farEye?2:1);
   if(farEye){
    spot(q,1.3,1.5,ink);line(shift(q,-facing,0),shift(q,-facing,0),1,pal.eye);if(actor.nightWildEyes)paintWildEye(c,actor,q.x,q.y,pal.eye);
    return;
   }
   line(shift(q,-2,-3),shift(q,2,-3),1,pal.shade);
   spot(q,2,1.8,ink);line(q,q,1,pal.eye);line(shift(q,-1,-1),shift(q,-1,-1),1,'#fff9dc');if(actor.nightWildEyes)paintWildEye(c,actor,q.x,q.y,pal.eye);
  });
  if(side===1||side===0&&near)add('Elephant tusk '+suffix,[tusk,'head'],headDepth+(side===1&&facing===sign?-1:3),()=>{
   const tip=shift(p[tusk],facing*2+side*sign*2,-3);
   const root=shift(p.jaw,side*sign*(facing?5:5.5),side?1-facing*sign:3);
   const bow=shift(mix(root,tip,.6),0,side&&facing?2:3);
   stroke([[root,1.9],[bow,1.4],[tip,.5]],pal.detail);
   line(shift(root,0,-1),shift(bow,0,-1),1,'#fff9e3');
   if(side===1)spot(shift(root,0,-2),2,1.3,slate);
  });
 }
 add('Elephant head',['head','neck'],headDepth,()=>{
  stroke([[h,10],[p.jaw,6]],slate);
  spot(shift(h,-1,-2),8.8,8,pal.body);
  if(side===1)for(const suffix of ['L','R']){
   if(model.visibility?.['ear'+suffix]?.[d]===false||p['ear'+suffix].depth>=h.depth)continue;
   const root=mix(h,p['ear'+suffix],.7);
   stroke([[mix(h,root,.6),4],[root,3.6]],pal.body,0);
  }
  if(d===0)for(const sign of [-1,1]){
   poly(h,sign,[[5,-7],[8,-9],[12,-10],[9,-7],[8,-4]],slate);
  }
  spot(shift(h,-2,-7),5,2,pal.light);
  for(const y of [-5,-3])line(shift(h,-3,y),shift(h,2,y),1,slate);
 });
 const points=[mix(h,p.jaw,.54),p.trunkBase,p.trunkMid,p.trunkTip];
 const trunk=['head','trunkBase','trunkMid','trunkTip'];
 for(const [i,id] of ['base','middle','tip'].entries()){
  const a=trunk[i],b=trunk[i+1],w=4.8-i;
  add('Elephant trunk '+id,[b,a],headDepth+(side<0?-3:1)+i*.1,()=>{
   const from=points[i],to=points[i+1];
   // Overlap the previous fill across the cap. Keep the outer contour
   // and leave hidden or hand-painted sections independent in Studio.
   const join=i&&model.visibility?.[a]?.[d]!==false&&
    !model.boneSprites?.[i===1?'Elephant trunk base':'Elephant trunk middle']?.[d];
   stroke([[from,w],[to,w-1]],pal.shade);
   const fill=[[from,w],[to,w-1]];
   if(join)fill.unshift([mix(points[i-1],from,.38),w+.62]);
   stroke(fill,pal.shade,0);
   stroke(fill.map(([q,r])=>[shift(q,-.5,-.65),r-.75]),pal.body,0);
   if(!i)stroke([[mix(h,from,.25),5],[from,w],[mix(from,to,.52),w-.7]],pal.body,0);
   if(i===2)spot(to,1.5,1,deep);
  });
 }
 return finish();
}
