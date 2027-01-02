import {drawRedwoodBearRig,redwoodBearMotion} from './redwood-bear-motion.mjs';
import {scorpionArtPose} from './scorpion-pose.mjs';
import {observeBabblefishCritter} from './babblefish-emotes.mjs';
import {paintWildEye} from './night-wildlife.mjs';
import {defaultForestFoxMotion} from './forest-fox-rig.mjs';
import {drawForestFoxPixels} from './forest-fox-pixels.mjs';
import {projectPoint,facingIndex,poseAt} from './player-motion.mjs';
import {pixelVolume,pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {DEER_KINDS} from './wild-fauna-data.mjs';
import {drawPig} from './pig-art.mjs';
import {drawOtter} from './otter-motion.mjs';
const deerPal={body:'#b88352',shade:'#78503c',light:'#dfb37a',outline:'#48382f'},shadowPal={body:'#d7e3ec',shade:'#8296ad',light:'#fff4da',outline:'#41435c'},fur={body:'#e5eef0',shade:'#a3b8c7',light:'#fff9e9',outline:'#5d7589'},shell={body:'#b0783d',shade:'#674932',light:'#e6bc70',outline:'#46352b'};
// Arctic coloration uses the exact revised forest fox skeleton and painter.
 const arcticMotion=defaultForestFoxMotion();
 arcticMotion.palette={...arcticMotion.palette,outline:'#465e72',shade:'#9aafc0',body:'#d2e0e8',light:'#f7f8ee',cream:'#edf2e9',creamShade:'#b9c9cf',creamLight:'#fffbed',boots:'#acbdca',bootLight:'#e0e8e7',eye:'#a4c7dc',nose:'#30404a'};
 function drawArcticFox(c,e,time,size){
  const d=facingIndex(e.faceX,e.faceY),moving=e.moving&&e.hp>0&&!e.frozen&&e.state!=='snared',action=e.hp<=0?'death':e.flash>0&&!e.controlledAttack?'hit':e.animationAction&&arcticMotion.clips[e.animationAction]?e.animationAction:moving?(e.walking||e.state==='graze'?'walk':'run'):'idle',cl=arcticMotion.clips[action]||arcticMotion.clips.idle,frame=Number.isFinite(e.playerFrame)?e.playerFrame:Number.isFinite(e.poseTime)?e.poseTime*(cl.length-1):moving?(e.step||0)/.13*cl.length/(action==='walk'?24:39):action==='death'?Math.min(cl.length-1,(e.deathTimer||0)*cl.fps):time*cl.fps;
  c.save();c.translate(Math.round(e.x),Math.round(e.y));c.scale(size/47,size/47);c.imageSmoothingEnabled=false;
  try{return drawForestFoxPixels(c,arcticMotion,poseAt(arcticMotion,action,frame),d,e);}finally{c.restore();}
 }
 // Native ungulate leg solver: phase is distance driven, not wall clock.
 // Nearly straight fore carpus; articulated hind stifle/hock. Distance drives planted steps.
 export function deerLegPose(a,side,end,body,scale=1){
  const active=a.moving&&!a.frozen&&a.state!=='snared',run=a.state==='flee'||a.movementGait==='run'||active&&a.walking===false,stance=run?.56:.68,travel=run?28:22,offset=run?(side===end?0:.5):(side<0?(end>0?0:.5):(end>0?.25:.75)),phase=(((a.step||0)/.13/travel/scale+offset)%1+1)%1,t=active?phase:0;
  const sweep=travel*stance,sw=t<stance?0:(t-stance)/(1-stance),y=active?(t<stance?sweep*(.5-t/stance):sweep*(-.5+sw*sw*(3-2*sw))):0,lift=active&&t>=stance?Math.sin(Math.PI*sw)*(run?5:3):0;
  const x=side*5,root=[x,end*10,body-3],foot=[x,end*10+y,1+lift],dy=foot[1]-root[1],dz=foot[2]-root[2],length=Math.hypot(dy,dz)||1,ny=-dz/length,nz=dy/length;
  // Bounded lateral joint displacement, with independent distal hock in rear.
  const knee=[x,root[1]+dy*.48+ny*(end>0?.65:4.1),root[2]+dz*.48+nz*(end>0?.65:4.1)];
  const hock=end<0?[x,root[1]+dy*.75-ny*3.1,root[2]+dz*.75-nz*3.1]:null;
  return {root,knee,hock,foot,phase:t,stance:!active||t<stance};
 }
 // Articulated anatomical pixel volumes: legs/tail/head move independently,
// eight true facings, with a stable foot origin. No rotating overhead sprite.
export function drawWildFauna(c,e,time,size=47){
 observeBabblefishCritter(c,e,{offset:size*.6,generic:true});
 if(e.kind==='arctic_fox')return drawArcticFox(c,e,time,size);
 if(e.kind==='river_otter')return drawOtter(c,e,time,size);
 if(e.kind==='redwood_bear'){
  const action=e.animationAction&&redwoodBearMotion.clips[e.animationAction]?e.animationAction:e.moving?(e.state==='flee'||e.movementGait==='run'?'run':'walk'):(e.fleeTime>0?'warning':'idle'),cl=redwoodBearMotion.clips[action],frame=Number.isFinite(e.playerFrame)?e.playerFrame:e.moving?(e.step||0)/.13*cl.length/(action==='run'?27:17):time*cl.fps;
  c.save();c.translate(Math.round(e.x),Math.round(e.y));c.scale(size/47,size/47);c.imageSmoothingEnabled=false;
  try{return drawRedwoodBearRig(c,{...e,atOrigin:true,noShadow:true,animationAction:action,playerFrame:frame},time);}finally{c.restore();}
 }

 if(e.kind==='pig'||e.kind==='pig_spotted')return drawPig(c,e,time,size*.7);
 const deer=DEER_KINDS.includes(e.kind),shadowStag=e.kind==='shadow_stag',scorpion=e.kind==='scorpion',pal=scorpion?shell:shadowStag?shadowPal:deer?deerPal:fur,d=facingIndex(e.faceX,e.faceY),frozen=e.frozen>0||e.state==='snared',moving=e.moving&&!frozen;
 const t=frozen?0:(e.step||time*3),stride=moving?Math.sin(t*1.3)*4:0,bob=frozen?0:moving?Math.abs(Math.sin(t*1.3))*1.5:Math.sin(time*1.6)*.35,parts=[];
 c.save();c.translate(Math.round(e.x),Math.round(e.y));const s=size/47*(e.kind==='baby_deer'?.64:scorpion?.82:deer?1.18:1);c.scale(s,s);c.imageSmoothingEnabled=false;
 const vol=(center,rx,ry,rz,p=pal)=>{parts.push({depth:projectPoint(center,d).depth,paint:()=>pixelVolume(c,center,rx,ry,rz,d,p)});};
 const line=(a,b,color,width=2)=>{parts.push({depth:(projectPoint(a,d).depth+projectPoint(b,d).depth)/2,paint:()=>pixelLine(c,projectPoint(a,d),projectPoint(b,d),color,width)});};
 const poly=(points,color)=>{parts.push({depth:points.reduce((n,v)=>n+projectPoint(v,d).depth,0)/points.length,paint:()=>pixelPolygon(c,points.map(v=>projectPoint(v,d)),color)});};
 const eye=(position,side)=>{if(!e.nightWildEyes||[3,4,5].includes(d)||d===2&&side===1||d===6&&side===-1)return;const q=projectPoint(position,d);parts.push({depth:q.depth+8,paint:()=>paintWildEye(c,e,q.x,q.y)});};
 if(scorpion){
  const pose=scorpionArtPose(e,time);for(const [u,v,w] of pose.legs){line(u,v,pal.shade,2);line(v,w,pal.light,1);}
  vol([0,-3,4],6,12,4);for(let i=0;i<4;i++)vol([0,-10+i*5,6],5.6,2.3,1.5,{...pal,light:'#d0a05d'});
  for(const {side,bob} of pose.claws){line([side*4,8,4],[side*11,15,5+bob*.5],pal.body,3);vol([side*13,20,5+bob],5,6,3);poly([[side*11,23,5+bob],[side*11,29,5+bob],[side*14,25,5+bob]],pal.light);}
  const tail=pose.height;
  line(pose.tail[0],pose.tail[1],pal.shade,5);line(pose.tail[1],pose.tail[2],pal.body,4);line(pose.tail[2],pose.tail[3],pal.light,3);vol([0,2,tail],3,4,3,{...pal,body:'#693a32',light:'#c47353'});
  vol([-2,9,7],1,1,1,{...pal,body:'#292729',light:'#292729'});vol([2,9,7],1,1,1,{...pal,body:'#292729',light:'#292729'});for(const side of [-1,1])eye([side*3,9,8],side);
 }else{
  const fox=!deer,leg=deer?17:9,action=fox&&e.hp>0&&!frozen?e.animationAction:null,progress=Math.max(0,Math.min(1,e.poseTime||0));
  const swipe=action==='swipe'?Math.sin(progress*Math.PI):0,bite=action==='bite'?Math.sin(progress*Math.PI):0;
  const reach=bite*7,body=leg+6+bob-swipe*1.5-bite*2,head=deer?body+11:body+4+bite*2;
  if(e.kind==='stag'||e.kind==='baby_deer'||e.kind==='mother_deer'||e.kind==='shadow_stag'){for(const side of [-1,1])for(const end of [-1,1]){const q=deerLegPose(e,side,end,body,s),p0=projectPoint(q.root,d),p1=projectPoint(q.knee,d),pf=projectPoint(q.foot,d),ph=q.hock?projectPoint(q.hock,d):null,depth=(p0.depth+pf.depth)*.5;const far=side*Math.sin(d*Math.PI/4)<-.15;parts.push({depth:far?Math.min(depth,projectPoint([0,0,body],d).depth-1):depth,paint:()=>{const rear=!!ph;pixelLine(c,p0,p1,pal.shade,rear?5:3.6);pixelLine(c,p1,ph||pf,pal.shade,rear?4:2.8);if(ph)pixelLine(c,ph,pf,pal.shade,3);pixelLine(c,p0,p1,pal.body,rear?3.7:2.5);pixelLine(c,p1,ph||pf,pal.body,rear?2.8:1.8);if(ph)pixelLine(c,ph,pf,pal.body,1.8);c.fillStyle='#48382f';c.fillRect(Math.round(pf.x)-1,Math.round(pf.y)-1,3,2);c.fillStyle='#9d8060';c.fillRect(Math.round(pf.x)-1,Math.round(pf.y)-1,2,1);}});}}else for(const side of [-1,1])for(const end of [-1,1]){const x=side*5,y=end*(deer?10:11),swing=swipe||bite?0:stride*(side===end?1:-1),paw=side===1&&end===1?swipe:0,sweep=paw*Math.cos(progress*Math.PI)*10,knee=[x+sweep*.45,y+swing*.6+paw*3,leg*.5+Math.max(0,swing)*.4+paw*4],foot=[x+sweep,y+swing+paw*12,1+paw*7];line([x,y,body-3],knee,pal.shade,deer?3:4);line(knee,foot,pal.body,2);vol(foot,2.3,2.8,1.6,{...pal,body:deer?'#42382f':'#b5c8d3',light:deer?'#84725a':'#f7f5e7'});}
  vol([0,-1,body],fox?7:7.5,fox?17:15,fox?7.5:8);
  vol([0,4,body-3],fox?5.5:5,10,3,{...pal,body:fox?'#fff6e6':'#ead0a2',light:'#fff6df'});
  if(fox){const sway=frozen?0:Math.sin(time*2+e.id)*2;line([0,-15,body],[sway,-27,body-3],pal.shade,7);vol([sway,-24,body-1],5.5,10,5.8);vol([sway,-31,body-2],4,5,4,{...pal,body:'#f8f5df',light:'#ffffff'});}
  else{vol([0,-17,body+2],3,4,3,{...pal,body:'#eee3c0',light:'#fff6df'});line([0,8,body],[0,12,head-1],pal.body,7);}
  vol([0,fox?15+reach:13,head],fox?6:5.5,fox?7:6,fox?5.5:6);
  if(bite>0)vol([0,22+reach,head-4-bite*2],2.8,4,1.2,{...pal,body:'#46313c',light:'#46313c'});
  vol([0,fox?22+reach:19,head-2+bite],fox?3.8:3,5,3,{...pal,body:fox?'#f8f6e7':'#dfc39a'});vol([0,fox?26+reach:23,head-1+bite],2,1.5,1.5,{...pal,body:'#2a353c',light:'#4a5155'});
  for(const side of [-1,1]){poly([[side*3,12+reach,head+3],[side*(fox?6:10),fox?12+reach:8,head+12],[side*8,15+reach,head+4]],pal.body);poly([[side*4,12+reach,head+5],[side*(fox?5:8),10+reach,head+10],[side*6,14+reach,head+5]],fox?'#c99599':'#65463e');vol([side*4.7,17+reach,head+1],1,1.2,1.2,{...pal,body:'#182a31',light:'#182a31'});eye([side*4.7,17+reach,head+1],side);}
  if(e.kind==='baby_deer')for(const side of [-1,1])for(let i=0;i<4;i++)vol([side*5.8,-8+i*5,body+5],1,1,1,{...pal,body:'#ffefcc',light:'#fff6df'});
  if(e.kind==='stag'||shadowStag)for(const side of [-1,1]){
   const horn=shadowStag?'#e7d6ad':'#684d3a',lit=shadowStag?'#fff4d5':'#e1c69b',shade=shadowStag?'#b7a9bc':'#bca27a';
   line([side*3,11,head+5],[side*7,9,head+15],horn,3);line([side*7,9,head+15],[side*11,6,head+24],lit,2);
   line([side*6,10,head+13],[side*4,15,head+20],shade,2);line([side*8,9,head+17],[side*14,10,head+20],lit,2);line([side*9,8,head+18],[side*8,4,head+23],lit,2);
  }
  if(shadowStag){
   // A narrow moon-shaped brow mark is the only bright accent on the face.
   vol([0,18,head+3],2.2,1,1.2,{...pal,body:'#e6d5aa',light:'#fff9e9'});
  }
 }
 parts.sort((a,b)=>a.depth-b.depth);for(const p of parts)p.paint();c.restore();
}
