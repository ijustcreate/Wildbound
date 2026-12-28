import {projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelVolume} from './pixel-shapes.mjs';

// The 156-unit boss uses the animator's 4x rig surface. Paint at its actual
// resolution, retaining the black spider's joints and any authored parts.
const shell={outline:'#0d101c',shade:'#141827',body:'#252c40',light:'#44526b'};
const crimson={shade:'#682039',body:'#ad3446',light:'#eb6957'};
const silver={shade:'#424058',body:'#827c92',light:'#c9bdad'};
const carapace={key:'silk-queen-abdomen',material(x,y,z){
 const a=Math.abs(x);
 if(z>.44&&Math.abs(y)<.62&&a<.07+.54*Math.abs(y))return crimson;
 if(z>.18&&a>.32&&a<.82){
  const stripe=(y-a*.65+2.4)% .35;
  if(stripe<.065)return silver;
  if(stripe<.13)return {...shell,light:shell.body,body:shell.shade};
 }
 return shell;
}};
const armor={key:'silk-queen-plates',material(x,y,z){
 if(z>.35&&Math.abs(x)>.26&&Math.abs(y+.65*Math.abs(x))<.11)return silver;
 return shell;
}};
const between=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function limb(c,a,b,width){
 pixelLine(c,a,b,shell.outline,width+3);
 pixelLine(c,a,b,shell.body,width);
 pixelLine(c,{x:a.x-1,y:a.y-2},{x:b.x-1,y:b.y-2},shell.light,2);
 for(const t of [.16,.25]){
  pixelLine(c,between(a,b,t),between(a,b,t+.025),silver.body,width-1);
 }
}
export function dressSilkQueen(c,layers,pose,d,shape,visible){
 const at=(name,x=0,y=0,z=0)=>{
  const joint=pose[name];
  return [(joint[0]+x)*4,(joint[1]+y)*4,(joint[2]+z)*4];
 };
 const point=(...args)=>projectPoint(at(...args),d);
 // On a vertical face the abdominal stalk and coxae are exposed. Join
 // these under the armour before depth-sorting the legs over them.
 if(d===4&&pose.head[2]-pose.pelvis[2]>9){
  c.save();c.scale(.25,.25);
  const thorax=point('chest');
  for(const side of ['L','R'])for(let i=0;i<4;i++){
   if(visible('leg'+i+side))limb(c,thorax,point('leg'+i+side),9);
  }
  for(const id of ['pelvis','head'])if(visible(id)&&visible('chest')){
   const end=point(id);
   pixelLine(c,thorax,end,shell.outline,24);
   pixelLine(c,thorax,end,shell.body,17);
  }
  c.restore();
 }
 function paint(part){
  const [root,knee,foot]=part.bones;
  if(foot){
   const joint=point(knee);
   if(visible(root))limb(c,point(root),joint,9);
   if(visible(knee)){
    const end=point(foot),ankle=between(joint,end,.78);
    limb(c,joint,ankle,7);
    pixelLine(c,ankle,end,shell.outline,6);
    pixelLine(c,ankle,between(ankle,end,.74),shell.body,3);
    pixelVolume(c,at(knee),6,6,7,d,shell);
    pixelLine(c,joint,{x:joint.x,y:joint.y-4},crimson.light,3);
   }
  }else if(part.id==='Body'){
   pixelVolume(c,at('pelvis'),shape.bodyWidth*4,shape.abdomenLength*4,shape.abdomenHeight*4,d,shell,carapace);
  }else if(part.id==='Thorax'){
   pixelVolume(c,at('chest'),(shape.headRadius+1)*4,24,18,d,shell,armor);
  }else if(part.id==='Head'){
   pixelVolume(c,at('head'),shape.headRadius*4,16,13,d,shell);
   for(const sign of [-1,1])for(const [x,y,z,r] of [[1.35,3.1,1,4],[2.9,2,1.5,3],[2.2,1.1,2.4,2]]){
    const eye=at('head',x*sign,y,z);
    if(projectPoint(eye,d).depth<point('head').depth-1)continue;
    pixelVolume(c,eye,r,r,r,d,{...crimson,light:'#ffb56b',outline:shell.outline});
   }
  }else{
   const sign=part.id==='jawL'?-1:1;
   const jaw=point(part.id),tip={x:jaw.x-sign*6,y:jaw.y+8};
   limb(c,point('head',sign*2,2,-1),jaw,7);
   pixelLine(c,jaw,tip,shell.outline,8);
   pixelLine(c,jaw,tip,'#d7c6a0',5);
   pixelLine(c,tip,{x:tip.x-sign*3,y:tip.y+2},'#fff1cc',2);
  }
 }
 for(const part of layers)part.fn=()=>{
  c.save();c.scale(.25,.25);paint(part);c.restore();
 };
}
