import {facingIndex,poseAt,projectPoint} from './player-motion.mjs';
import {squirrelForageActive} from './squirrel-foraging.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,u)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k].map((v,i)=>lerp(v,b[k][i],u))]));
const headKeys=['head','muzzle','nose','hat','headTop','headSide','earL','earR','eyeL','eyeR','jaw'];
function offset(p,keys,dx,dy,dz){for(const k of keys)if(p[k])p[k]=[p[k][0]+dx,p[k][1]+dy,p[k][2]+dz];}
function digPose(model,t){
 const p=poseAt(model,'idle',0),ease=Math.sin(Math.PI*clamp(t)),stroke=Math.sin(t*4*Math.PI);
 offset(p,headKeys,0,1.0*ease,-2.5*ease);
 offset(p,['neck','chest','spine'],0,.5*ease,-1.1*ease);
 for(const [side,power] of [['L',stroke],['R',-stroke]]){
  const f='frontPaw'+side,b='forefoot'+side,e='elbow'+side;
  const reach=power*2.15*ease,lift=Math.max(0,-power)*1.8*ease;
  offset(p,[f],0,reach,lift);offset(p,[b],0,reach*.65,lift*.7);offset(p,[e],0,reach*.25,lift*.3);
 }
 return p;
}
function eatPose(model,t){
 // Real mouse-derived sit-up key provides rear-foot planted contact. Both
 // paws bring the snack towards the short squirrel muzzle, with tiny chewing.
 const p=poseAt(model,'idle',Math.round(model.clips.idle.length*.5)),head=p.muzzle,chew=Math.sin(t*Math.PI*8)*.38;
 offset(p,headKeys,0,chew*.24,chew*.35);
 for(const [side,sign] of [['L',-1],['R',1]]){
  const paw='frontPaw'+side,foot='forefoot'+side,elbow='elbow'+side;
  p[paw]=[head[0]+sign*1.3,head[1]+.2,head[2]-2.5+chew];
  p[foot]=[head[0]+sign*1.7,head[1]-.5,head[2]-3.3+chew];
  p[elbow]=p[elbow].map((v,i)=>lerp(v,p[foot][i],.25));
 }
 return p;
}
export function squirrelForagePose(actor,time,model){
 if(!squirrelForageActive(actor))return null;
 const f=actor.squirrelForage,t=clamp((f.elapsed||0)/Math.max(.1,f.duration||1));
 if(f.phase==='dig')return digPose(model,t);
 if(f.phase==='pull')return blend(digPose(model,1),eatPose(model,0),t*t*(3-2*t));
 if(f.phase==='carry'){
  const walk=poseAt(model,'walk',time*model.clips.walk.fps+(actor.phase||0));
  const u=clamp((f.elapsed||0)/.22);return u<1?blend(eatPose(model,0),walk,u*u*(3-2*u)):walk;
 }
 if(f.phase==='eat'){
  const eat=eatPose(model,t),inU=clamp((f.elapsed||0)/.24),outU=clamp((t-.85)/.15);
  if(f.fromCarry&&inU<1)return blend(poseAt(model,'walk',0),eat,inU*inU*(3-2*inU));
  if(outU>0)return blend(eat,poseAt(model,'idle',0),outU*outU*(3-2*outU));
  return eat;
 }
 return null;
}
function px(c,x,y,color,w=1,h=1){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function acorn(c,x,y,portion=1){
 if(portion<=.08)return;
 if(portion<.35){px(c,x,y,'#b68c4b',2,2);px(c,x,y,'#6f4930');return;}
 // Tiny intact amber acorn, textured cap and one light-side pixel.
 px(c,x-1,y-1,'#4b3429',4,5);px(c,x,y+1,'#b88641',2,3);
 px(c,x-1,y-2,'#644029',4,2);px(c,x,y-2,'#c79750',2,1);
 px(c,x,y,'#f0c67e');px(c,x+1,y-3,'#68462d');
}
export function drawSquirrelForageDetails(c,actor,pose,layer='front'){
 if(!pose||!squirrelForageActive(actor))return false;
 const f=actor.squirrelForage,t=clamp((f.elapsed||0)/Math.max(.1,f.duration||1)),dir=facingIndex(actor.faceX??0,actor.faceY??1),back=dir>=3&&dir<=5;
 if(f.phase==='dig'){
  if(layer!=='behind')return false;
  const soil=projectPoint([0,10.4,0],dir),pw=1+Math.floor(t*3);
  px(c,soil.x-pw,soil.y,'#73583c',pw*2+1,1);
  for(let i=0;i<4;i++){const stroke=(t*3+i*.23)%1,side=i%2?1:-1;px(c,soil.x+side*(1+stroke*4),soil.y-Math.sin(stroke*Math.PI)*(1+i%2),'#b49a70');}
  return true;
 }
 if(back&&layer!=='behind'||!back&&layer!=='front')return false;
 const mouth=pose.muzzle,pawL=pose.frontPawL,pawR=pose.frontPawR;
 let nutPoint;
 if(f.phase==='carry')nutPoint=[mouth[0],mouth[1]+.9,mouth[2]-.6];
 else if(f.phase==='pull')nutPoint=[0,lerp(10.4,mouth[1]+.3,t),lerp(.2,mouth[2]-1.7,t)];
 else nutPoint=[(pawL[0]+pawR[0])*.5,(pawL[1]+pawR[1])*.5+.4,(pawL[2]+pawR[2])*.5+1.1];
 const pos=projectPoint(nutPoint,dir),portion=f.phase==='eat'?1-t:1;
 acorn(c,pos.x,pos.y,portion);
 if(f.phase==='eat'&&t>.36&&t<.88&&!back){const chip=(t*6)%1;px(c,pos.x+1+chip*3,pos.y+2+chip*2,'#dbb06a');}
 return true;
}
