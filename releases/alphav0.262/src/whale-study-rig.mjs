// Unapproved style study. Registered only by the isolated review harness.
import {poseAt,projectPoint,facingIndex,validateMotion} from './player-motion.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {contour} from './whale-scene-art.mjs';
import {whaleSkin} from './whale-study-body.mjs';
const rest={body:[0,0,14],head:[0,32,29],jawHinge:[0,26,18],jawTip:[0,65,25],tailBase:[0,-43,15],tailMid:[0,-61,14],tailTip:[0,-82,13],flipperL:[-27,5,14],flipperTipL:[-55,-18,3],flipperR:[27,5,14],flipperTipR:[55,-18,3]};
const parents={body:'',head:'body',jawHinge:'head',jawTip:'jawHinge',tailBase:'body',tailMid:'tailBase',tailTip:'tailMid',flipperL:'body',flipperTipL:'flipperL',flipperR:'body',flipperTipR:'flipperR'};
export function defaultWhaleStudy(){
 const model={version:1,type:'whale_study',name:'Whale / articulated native study',joints:Object.fromEntries(Object.entries(rest).map(([id,position])=>[id,{parent:parents[id],position:[...position]}])),palette:{outline:'#17263c',shade:'#2e415e',body:'#466b83',light:'#729399',glint:'#9ab3a5',belly:'#a9b39e',mouth:'#242036',tongue:'#80536a',tooth:'#e1d5ac'},shape:{scale:1},clips:{},visibility:{}};
 const clip=(name,length,fps,loop)=>({length,fps,loop,keys:Array.from({length},(_,frame)=>{
  const t=frame/(length-1),phase=frame/length*Math.PI*2,wave=Math.sin(phase),breach=name==='breach';
  const ease=(a,b)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q);};
  const pitch=breach?-.1*ease(0,.12)+1.24*ease(.12,.44)-.53*ease(.8,1):0;
  const gape=breach?1.14*ease(.20,.43)*(1-.93*ease(.71,.85)):name==='bite'?.95*ease(0,.38)*(1-ease(.55,.86)):0;
  const lift=breach?-4*ease(0,.12)+16*ease(.12,.44)-24*ease(.83,1):wave*(name==='idle'?.4:1.1);
  const posed=structuredClone(rest),power=name==='idle'?.3:1;
  const tailAngle=wave*.035*power;posed.tailBase[1]=rest.tailBase[1]*Math.cos(tailAngle)-(rest.tailBase[2]-14)*Math.sin(tailAngle);posed.tailBase[2]=14+rest.tailBase[1]*Math.sin(tailAngle)+(rest.tailBase[2]-14)*Math.cos(tailAngle);
  posed.tailMid[0]+=Math.sin(phase-.3)*1.5*power;posed.tailMid[2]+=Math.sin(phase-.35)*4*power;
  posed.tailTip[0]+=Math.sin(phase-.7)*3*power;posed.tailTip[2]+=Math.sin(phase-.7)*8*power;
  for(const side of ['L','R']){
   const root=rest['flipper'+side],v=rest['flipperTip'+side].map((n,i)=>n-root[i]);
   const angle=Math.sin(phase-.55)*.16*power+(breach?.35*ease(.32,.65):0),cs=Math.cos(angle),sn=Math.sin(angle);
   posed['flipperTip'+side]=[root[0]+v[0],root[1]+v[1]*cs-v[2]*sn,root[2]+v[1]*sn+v[2]*cs];
  }
  // Keep each tail link its authored length while the stroke travels rearward.
  for(const [child,parent]of [['tailMid','tailBase'],['tailTip','tailMid']]){
   const length=Math.hypot(...rest[child].map((n,i)=>n-rest[parent][i])),v=posed[child].map((n,i)=>n-posed[parent][i]),size=Math.hypot(...v)||1;posed[child]=v.map((n,i)=>posed[parent][i]+n/size*length);
  }
  const h=posed.jawHinge,dy=rest.jawTip[1]-h[1],dz=rest.jawTip[2]-h[2];
  posed.jawTip=[0,h[1]+dy*Math.cos(gape)+dz*Math.sin(gape),h[2]-dy*Math.sin(gape)+dz*Math.cos(gape)];
  for(const [id,v]of Object.entries(posed)){
   const y=v[1],z=v[2]-14;posed[id]=[v[0],y*Math.cos(pitch)-z*Math.sin(pitch),14+lift+y*Math.sin(pitch)+z*Math.cos(pitch)];
  }
  return {frame,joints:Object.fromEntries(Object.entries(posed).map(([id,v])=>[id,v.map((n,i)=>n-rest[id][i])]))};
 })});
 model.clips.idle=clip('idle',24,12,true);model.clips.swim=clip('swim',24,12,true);model.clips.breach=clip('breach',36,12,false);model.clips.bite=clip('bite',20,12,false);
 return model;
}
export const whaleStudy=defaultWhaleStudy();
export function replaceWhaleStudy(model){if(!validateMotion(model,defaultWhaleStudy()))throw Error('Invalid articulated whale');Object.assign(whaleStudy,structuredClone(model));}
function hull(points){
 const sorted=points.toSorted((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];
 for(const p of sorted){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}
 for(const p of sorted.toReversed()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p);}
 return [...lo.slice(0,-1),...hi.slice(0,-1)];
}
const surfaces=new WeakMap();
export function drawWhaleStudy(c,actor,time=0,model=whaleStudy,supplied){
 const output=c;let surface=surfaces.get(output);if(!surface){surface=document.createElement('canvas');surface.width=surface.height=320;surfaces.set(output,surface);}
 c=surface.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,320,320);c.translate(160,160);c.imageSmoothingEnabled=false;
 const d=facingIndex(actor.faceX,actor.faceY),action=actor.animationAction||(actor.moving?'swim':'idle'),pose=supplied||poseAt(model,action,actor.playerFrame??time*model.clips[action].fps),pal=actor.submerged?Object.fromEntries(Object.keys(model.palette).map(key=>[key,key==='outline'?'#122e3e':'#183d4a'])):model.palette;
 const joint=Object.fromEntries(Object.entries(pose).map(([id,v])=>[id,projectPoint(v,d)]));
 const pitch=Math.atan2(pose.head[2]-pose.body[2],pose.head[1]-pose.body[1])-Math.atan2(15,32);
 const cp=Math.cos(pitch),sp=Math.sin(pitch),body=pose.body;
 const world=([x,y,z])=>[body[0]+x,body[1]+y*cp-(z-14)*sp,body[2]+y*sp+(z-14)*cp];
 const P=v=>{const w=world(v);return {...projectPoint(w,d),height:w[2]};},Q=(points,color)=>pixelPolygon(c,points.map(P),color);
 const outline=(points,color,border=true)=>{pixelPolygon(c,points,color);if(border)for(let i=0;i<points.length;i++)pixelLine(c,points[i],points[(i+1)%points.length],pal.outline,1);};
 const smooth=points=>contour(points.map(p=>[p.x,p.y])).map(([x,y])=>({x,y}));
 const curve=(points,color,width=1)=>{const v=contour(points.map(p=>[p.x,p.y]),false).map(([x,y])=>({x,y}));for(let i=1;i<v.length;i++)pixelLine(c,v[i-1],v[i],color,width);};
 const queue=[],add=(id,bones,depth,fn)=>{if(model.visibility?.[bones[0]]?.[d]!==false)queue.push({id,bone:bones[0],bones,depth,fn});};
 const baseDepth=joint.body.depth;
 add('Tail',['tailBase','tailMid','tailTip'],joint.tailBase.depth,()=>{
  const a=pose.tailBase,m=pose.tailMid,b=pose.tailTip,at=(p,x,y,z=0)=>projectPoint([p[0]+x,p[1]+y*cp-z*sp,p[2]+y*sp+z*cp],d);
  const stock=[at(a,-11,4),at(a,11,4),at(m,8,0),at(b,5,-3),at(b,-5,-3),at(m,-8,0)];
  outline(smooth(stock),pal.body);
  const fluke=[[-5,5],[-17,3],[-31,-2],[-40,-11],[-42,-18],[-34,-14],[-23,-13],[-11,-18],[0,-12],[11,-18],[23,-13],[34,-14],[42,-18],[40,-11],[31,-2],[17,3],[5,5]].map(([x,y])=>at(b,x,y,Math.abs(x)*.04));
  outline(smooth(fluke),pal.body);
  const patch=[[-37,-12],[-26,-9],[-13,-10],[0,-6],[13,-10],[26,-9],[37,-12],[28,-3],[14,0],[0,1],[-14,0],[-28,-3]].map(([x,y])=>at(b,x,y,1));
  pixelPolygon(c,smooth(patch),pal.shade);curve([at(a,-5,2,2),at(m,-3,1,2),at(b,-2,2,2)],pal.light,2);
 });
 for(const side of ['L','R']){
  const a=pose['flipper'+side],b=pose['flipperTip'+side],s=side==='L'?-1:1,near=joint['flipper'+side].depth>=baseDepth;
  add('Flipper '+side,['flipper'+side,'flipperTip'+side],near?baseDepth+2:baseDepth-30,()=>{
   const at=(p,x,y,z=0)=>projectPoint([p[0]+x,p[1]+y,p[2]+z],d);
   const points=[at(a,-s*3,10),at(a,s*9,11),at(b,s*5,8),at(b,s*9,1),at(b,s*7,-6),at(b,s*1,-8),at(a,s*10,-7),at(a,-s*4,-9)];
   outline(smooth(points),near?pal.body:pal.shade);
   if(near){pixelPolygon(c,smooth([points[1],points[2],points[3],points[5],points[6],at(a,s*7,1)]),pal.shade);curve([points[0],at(a,s*8,9),at(b,s*3,7)],pal.light,2);}
  });
 }
 add('Body',['body','head'],baseDepth,()=>{
  whaleSkin(c,P,pal,d,pitch);
  // The scar stays on the anatomical left, with real side visibility.
  if(-Math.sin(d*Math.PI/4)+Math.cos(d*Math.PI/4)*.25>0){
   curve([P([-35,35,35]),P([-37,40,30]),P([-35,45,27])],pal.glint,1);
   curve([P([-32,37,38]),P([-34,43,32])],pal.light,1);
  }
  const hole=P([-5,43,63]);if(d!==4){
   curve([{x:hole.x-4,y:hole.y},{x:hole.x,y:hole.y-2},{x:hole.x+4,y:hole.y}],pal.shade,2);
   pixelLine(c,{x:hole.x-3,y:hole.y-2},{x:hole.x+2,y:hole.y-3},pal.glint,1);
  }

 });
 const forward=Math.cos(d*Math.PI/4),mouthVisible=forward>=-.01;
 if(mouthVisible&&!actor.submerged)add('Jaw',['jawHinge','jawTip'],baseDepth+3,()=>{
  const hinge=pose.jawHinge,tip=pose.jawTip,angle=Math.atan2(tip[2]-hinge[2],tip[1]-hinge[1])-Math.atan2(rest.jawTip[2]-rest.jawHinge[2],rest.jawTip[1]-rest.jawHinge[1]);
  const jc=Math.cos(angle),js=Math.sin(angle),gape=Math.abs(angle-pitch);
  const J=([x,y,z])=>projectPoint([hinge[0]+x,hinge[1]+(y-rest.jawHinge[1])*jc-(z-rest.jawHinge[2])*js,hinge[2]+(y-rest.jawHinge[1])*js+(z-rest.jawHinge[2])*jc],d);
  const rim=[[-32,32,17],[-32,47,20],[-25,59,23],[-12,64,25],[0,65,26],[12,64,25],[25,59,23],[32,47,20],[32,32,17]];
  const allUpper=rim.map(P),allLower=rim.map(([x,y,z])=>J([x*.98,y,z-1]));
  // Hide the far cheek hinges behind the head in oblique/profile views.
  const first=d===2?4:d===1?2:0,last=d===6?5:d===7?7:9;
  const upper=allUpper.slice(first,last),lower=allLower.slice(first,last);
  const edge=smooth([...upper,...lower.toReversed()]);
  if(gape>.06)outline(edge,pal.mouth);
  if(gape>.1){
   // A curved inner wall, deep throat and tongue occupy different value masses.
   // Clip them to the actual turning aperture, including narrow profile views.
   c.save();c.beginPath();edge.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.clip();
   const top=allUpper[4],bottom=allLower[4],across={x:(allUpper[6].x-allUpper[2].x)/2,y:(allUpper[6].y-allUpper[2].y)/2};
   const at=(u,v)=>({x:top.x+(bottom.x-top.x)*v+across.x*u,y:top.y+(bottom.y-top.y)*v+across.y*u});
   const fill=(points,color)=>pixelPolygon(c,smooth(points.map(([u,v])=>at(u,v))),color);
   fill([[-1.5,0],[-.8,.15],[-.65,.56],[-.35,.91],[-1.4,1.1]],'#473149');
   fill([[1.5,0],[.8,.16],[.68,.6],[.33,.95],[1.4,1.1]],'#35273e');
   const throat=Array.from({length:24},(_,i)=>{const t=i*Math.PI/12;return at(Math.cos(t)*.48,.43+Math.sin(t)*.29);});pixelPolygon(c,throat,'#181c30');
   fill([[-.78,1.05],[-.6,.84],[-.24,.76],[.18,.77],[.61,.87],[.78,1.05]],pal.tongue);
   curve([at(-.5,.88),at(-.16,.81),at(.2,.83),at(.49,.9)],'#a6757e',1);curve([at(0,.84),at(.04,.99)],'#58394e',1);
   c.restore();curve(upper.slice(1,-1),'#755468',2);
   // Different tooth groups follow the rounded jaw rather than a straight fence.
   for(const [i,x]of [-23,-15,-7,2,11,20].entries()){
    if((d===2&&x<0)||(d===6&&x>0))continue;
    const y=64-Math.abs(x)*.19,z=25-Math.abs(x)*.1,root=J([x,y,z]),tip=J([x*.98,y-.5,z+4+(i%3)]);
    pixelPolygon(c,[{x:root.x-1.5,y:root.y},tip,{x:root.x+1.5,y:root.y}],pal.tooth);
   }
   if(gape>.35)for(const x of [-24,-13,0,13,24]){
    const y=64-Math.abs(x)*.2,root=P([x,y,24]),tip=P([x,y-.4,20-Math.abs(x)*.04]);
    pixelPolygon(c,[{x:root.x-1.3,y:root.y},tip,{x:root.x+1.3,y:root.y}],pal.belly);
   }
  }
  const underside=rim.map(([x,y,z])=>J([x*.96,y-.5,z-6])).slice(first,last);
  outline(smooth([...lower,...underside.toReversed()]),pal.body);
  curve(lower.slice(1,-1),gape>.1?pal.belly:pal.light,2);
  if(gape>.18)for(const x of [-11,0,11])curve([J([x,62,18]),J([x*.8,54,15]),J([x*.55,46,13])],pal.shade,1);
 });
 if(mouthVisible&&!actor.submerged)add('Eyes',['head'],baseDepth+4,()=>{
  for(const side of [-1,1]){
   const normal=side*Math.sin(d*Math.PI/4)+Math.cos(d*Math.PI/4)*.35;if(normal<-.1)continue;
   const eye=P([side*36,45,28]),x=Math.round(eye.x),y=Math.round(eye.y),w=Math.abs(Math.sin(d*Math.PI/4))>.8?5:4;
   const shape=[{x:x-w,y:y-1},{x:x-2,y:y-3},{x:x+3,y:y-2},{x:x+w,y:y+1},{x:x+2,y:y+3},{x:x-3,y:y+2}];
   outline(shape,pal.outline,false);c.fillStyle='#c5b58c';c.fillRect(x-w+2,y,Math.max(3,w),2);c.fillStyle='#1b2637';c.fillRect(x,y-1,2,4);c.fillStyle='#f1dfaf';c.fillRect(x-1,y,1,1);
   curve([{x:x-w-2,y:y-3},{x:x-2,y:y-6},{x:x+3,y:y-4},{x:x+w+1,y:y-2}],pal.shade,3);
   curve([{x:x-w,y:y-5},{x:x-2,y:y-7},{x:x+2,y:y-5}],pal.light,1);
  }
 });
 paintLayers(queue,model,d,c,joint);output.save();output.imageSmoothingEnabled=false;output.scale(model.shape.scale,model.shape.scale);output.drawImage(surface,-160,-160);output.restore();return joint;
}
