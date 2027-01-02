import {drawTurnaroundBoot,drawTurnaroundLeg} from './explorer-turnaround-art.mjs';

// View and roll are relative to a cheek resting on the lower arm.
export const sleepHead=[
  [0,78],[0,77],[4,18],[4,-70],[4,-80],[3,-72],[6,-26],[0,76],
].map(([view,degrees])=>({view,tilt:degrees*Math.PI/180}));

export function sleepLayers(queue,p,d,c,materials){
  const parts=new Map(queue.map(part=>[part.id,part]));
  const layers=[];
  const layer=(id,paint=parts.get(id)?.fn)=>{
    if(paint)layers.push({...parts.get(id),id,depth:layers.length,fn:paint,attachmentOrder:null});
  };
  const face=()=>['Hair / nape and accessory','Head shape','Head and headwear'].forEach(id=>layer(id));
  const arm=side=>{layer('Upper arm '+side);layer('Forearm '+side)};
  const leg=side=>layer('Leg '+side,()=>{
    drawTurnaroundLeg(c,p,side,materials);
    const foot=p['foot'+side],knee=p['knee'+side];
    c.save();
    c.translate(foot.x,foot.y);
    c.rotate(Math.atan2(knee.x-foot.x,foot.y-knee.y));
    const flip=d>=2&&d<=5?-1:1;
    c.rotate(-flip*(d===4?.68:.47));
    drawTurnaroundBoot(c,{x:0,y:0},{x:flip*.85,y:0},side==='L',{...materials,tailored:false});
    c.restore();
  });
  const legs=()=>{leg('R');layer('Trouser seat');leg('L')};
  const torso=()=>layer('Body and pelvis');
  if(d===0||d===1){legs();torso();arm('R');arm('L');face()}
  if(d===2){legs();torso();arm('L');arm('R');face()}
  if(d===3||d===4){arm('R');arm('L');legs();torso();face()}
  if(d===5){face();arm('R');arm('L');torso();legs()}
  if(d===6||d===7){arm('R');torso();arm('L');face();legs()}
  if(parts.has('Cape'))layer('Cape');
  for(const name of ['Cape yoke','Fitted scarf','Raised collar'])if(parts.has(name))layer(name);
  return layers;
}
