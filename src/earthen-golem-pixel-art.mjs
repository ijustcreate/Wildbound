import {projectPoint,poseAt} from './player-motion.mjs';
import {weightedGolemPose} from './golem-weighted-pose.mjs';
import {heavyGolemStrikePose} from './golem-heavy-strike-pose.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {solveTwoBone} from './ik.mjs';
const clamp=t=>Math.max(0,Math.min(1,t));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),mid=(a,b,t=.5)=>add(a,mul(sub(b,a),t));
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>mul(v,1/(Math.hypot(...v)||1));
const pt=(p,x,y,z)=>add(p,[x,y,z]);
const light=unit([-.48,.26,.84]);
const colors={
 stone:{ink:'#28322e',deep:'#424a40',shade:'#596455',body:'#788576',light:'#a7b1a0',edge:'#c7cfc0',eye:'#8cfff2'},
 mud:{ink:'#49362b',deep:'#654330',shade:'#815739',body:'#a97548',light:'#c89a62',edge:'#e3bc83',eye:'#9de1cb'},
 wood:{ink:'#2e3626',deep:'#4b4730',shade:'#69563b',body:'#92724b',light:'#b49565',edge:'#d0b67d',eye:'#e8c367',leaf:'#557339',leafLight:'#86a64c',leafDark:'#344e32'}
};
const farOrder=d=>[Math.sin(d*Math.PI/4),Math.cos(d*Math.PI/4),.5];
const hash=(n,i)=>Math.sin(n*13.719+i*7.133)*.5+.5;
export function useEarthenGolemArt(model){return !Object.values(model.boneSprites||{}).some(v=>Object.keys(v||{}).length)&&!Object.values(model.renderOrder||{}).some(v=>v?.length);}
export function earthenConstructPose(model,actor,time,provided,stats){
 if(provided)return provided;
 let action=actor.animationAction||((actor.attack||0)>0?'attack':actor.moving?'walk':'idle'),clip=model.clips[action]||model.clips.idle;
 let frame=actor.poseFrame??actor.playerFrame;
 if(!Number.isFinite(frame)&&Number.isFinite(actor.poseTime))frame=clamp(actor.poseTime)*(clip.length-1);
 if(!Number.isFinite(frame)){
  const ai=actor.constructAI;
  if(ai&&['windup','specialWindup'].includes(ai.phase)){
   action=ai.phase==='specialWindup'?'special':'windup';clip=model.clips[action]||clip;frame=clamp(1-ai.timer/Math.max(.01,ai.aim?.duration||stats.windup))*(clip.length-1);
  }else if(ai?.phase==='recover'){
   const t=Math.max(0,stats.recovery-ai.timer);action=t<.24?((ai.aim?.duration||0)>stats.windup*1.1?'special':'attack'):'recover';clip=model.clips[action]||clip;frame=(t<.24?.43+.57*clamp(t/.24):clamp((t-.24)/Math.max(.01,stats.recovery-.24)))*(clip.length-1);
  }else frame=time*clip.fps;
 }
 return heavyGolemStrikePose(model,poseAt(model,action,frame),actor,stats);
}
function hull(points){
 const pts=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),a=[],b=[];
 for(const p of pts){while(a.length>=2&&cross(a.at(-2),a.at(-1),p)<=0)a.pop();a.push(p);}
 for(const p of pts.reverse()){while(b.length>=2&&cross(b.at(-2),b.at(-1),p)<=0)b.pop();b.push(p);}
 return a.slice(0,-1).concat(b.slice(0,-1));
}
function boulder(center,axis,rx,ry,len,seed,material){
 const up=unit(axis),ref=Math.abs(up[1])>.91?[1,0,0]:[0,1,0],side=unit(cross(ref,up)),forward=unit(cross(up,side));
 const local=(x,y,z)=>add(center,add(mul(side,x),add(mul(forward,y),mul(up,z))));
 const vertices=[],N=8;
 for(let j=0;j<2;j++)for(let i=0;i<N;i++){
  const angle=i*Math.PI/4+.16,variation=.87+.22*hash(seed,i),rad=(material==='mud'?.94:1)*(j===0?.76:1);
  vertices.push(local(Math.cos(angle)*rx*rad*variation,Math.sin(angle)*ry*rad*variation,(j?len*.24:-len*.31)+(.5-hash(seed,i+2*j))*len*.15));
 }
 vertices.push(local(rx*.13,-ry*.12,len*.5),local(-rx*.06,ry*.10,-len*.5));
 const faces=[];for(let i=0;i<N;i++){const j=(i+1)%N;faces.push([i,j,j+N,i+N],[i+N,j+N,N*2],[j,i,N*2+1]);}
 return {vertices,faces,center};
}
function drawBoulder(c,part,d,ray,pal,material,time){
 const {vertices,faces,center}=part,projected=vertices.map(v=>projectPoint(v,d)),outline=hull(projected);
 pixelPolygon(c,outline,pal.ink);
 if(material==='mud'){
  const z=projectPoint(center,d),inset=(sx,sy,dx=0,dy=0)=>outline.map(p=>({x:z.x+(p.x-z.x)*sx+dx,y:z.y+(p.y-z.y)*sy+dy}));
  pixelPolygon(c,inset(.87,.88),pal.shade);
  pixelPolygon(c,inset(.76,.82,-.45,-.65),pal.body);
  pixelPolygon(c,inset(.54,.49,-.8,-1.1),pal.light);
  const top=outline.reduce((a,b)=>a.y<b.y?a:b),low=outline.reduce((a,b)=>a.y>b.y?a:b);
  if(part.texture){
   c.fillStyle=pal.edge;c.fillRect(Math.round(top.x)-1,Math.round(top.y)+2,2,1);
   const phase=Math.floor(time*5+part.seed)%4;
   for(let n=0;n<2;n++){const x=Math.round(low.x)+(n?2:-1),y=Math.round(low.y)-1+(n?1:0);c.fillStyle=pal.shade;c.fillRect(x,y,1,Math.max(1,phase+n));}
  }
  return;
 }
 const ready=[];
 for(const face of faces){const list=face.map(i=>vertices[i]),midpoint=mul(list.reduce(add,[0,0,0]),1/list.length);let n=unit(cross(sub(list[1],list[0]),sub(list[2],list[0])));
  if(dot(n,sub(midpoint,center))<0)n=mul(n,-1);if(dot(n,ray)<=.01)continue;
  const v=dot(n,light),color=v>.76?pal.edge:v>.42?pal.light:v>.04?pal.body:v>-.45?pal.shade:pal.deep;
  ready.push({points:face.map(i=>projected[i]),depth:dot(midpoint,ray),v,color});
 }
 ready.sort((a,b)=>a.depth-b.depth);
 for(const f of ready)pixelPolygon(c,f.points,f.color);
 for(let i=0;i<outline.length;i++)pixelLine(c,outline[i],outline[(i+1)%outline.length],pal.ink,1);
 // Different rock facets have chipped stone seams; muddy chunks carry broad
 // damp highlights and only tiny, attached drips, not a particle flood.
 if(material==='stone'&&part.texture){const f=ready.find(f=>f.v>.05&&f.v<.8&&f.points.length>=4);
  if(f){const a=f.points[0],b=f.points[1],q=f.points[2],p={x:mid([a.x,a.y],[b.x,b.y],.38)[0],y:mid([a.x,a.y],[b.x,b.y],.38)[1]},r={x:Math.round((a.x+b.x+q.x)/3),y:Math.round((a.y+b.y+q.y)/3)};pixelLine(c,p,r,pal.deep,1);pixelLine(c,r,{x:(r.x+q.x)/2,y:(r.y+q.y)/2},pal.deep,1);}
 }else if(material==='mud'&&part.texture){const f=ready.find(f=>f.v>.35);if(f){const a=f.points[0],b=f.points[1];pixelLine(c,{x:(a.x*2+b.x)/3,y:(a.y*2+b.y)/3},{x:(a.x+b.x*2)/3,y:(a.y+b.y*2)/3},pal.edge,1);}
  // Drips hang from the actual lower silhouette; no ground damage or fake wetness.
  const end=outline.reduce((a,b)=>a.y>b.y?a:b),phase=Math.floor(time*4+part.seed)%4;if(phase>0){c.fillStyle=pal.shade;c.fillRect(Math.round(end.x),Math.round(end.y)-1,1,phase+1);}
 }
}
function barkSegment(c,a,b,wa,wb,pal,seed){
 const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux;
 const at=(t,w)=>({x:a.x+dx*t+nx*w,y:a.y+dy*t+ny*w});
 const path=[at(-.1,-wa*.52),at(.08,-wa),at(.40,-wa*.85),at(.76,-wb*.9),at(.99,-wb),at(1.08,-wb*.45),at(1.06,wb*.7),at(.76,wb*.9),at(.42,wa*.65),at(.06,wa),at(-.11,wa*.4)];
 pixelPolygon(c,path,pal.ink);
 pixelPolygon(c,[at(.01,-wa*.62),at(.25,-wa*.72),at(.8,-wb*.7),at(1,-wb*.55),at(1,wb*.42),at(.43,wa*.48),at(.03,wa*.55)],pal.body);
 pixelPolygon(c,[at(.03,-wa*.55),at(.25,-wa*.52),at(.86,-wb*.43),at(.93,-wb*.20),at(.4,-wa*.16),at(.07,-wa*.23)],pal.light);
 pixelLine(c,at(.15,wa*.14),at(.61,wb*.40),pal.deep,1);
 pixelLine(c,at(.64,wb*.40),at(.89,wb*.12),pal.shade,1);
 if(l>8){const t=.28+hash(seed,4)*.16;pixelLine(c,at(t,-wa*.56),at(t+.21,-wb*.29),pal.edge,1);pixelLine(c,at(t+.19,-wb*.1),at(t+.54,wb*.13),pal.shade,1);}
}
function leaves(c,center,scale,pal,seed){
 const x=Math.round(center.x),y=Math.round(center.y);
 for(let i=0;i<5;i++){const a=i*2.399963+seed,dx=Math.cos(a)*scale*.64,dy=Math.sin(a)*scale*.42,w=Math.max(2,scale*(.4+hash(seed,i)*.24)),h=w*.57;
  const pts=[{x:x+dx-w,y:y+dy},{x:x+dx-w*.5,y:y+dy-h},{x:x+dx+w*.25,y:y+dy-h*1.1},{x:x+dx+w,y:y+dy-.1*h},{x:x+dx+w*.6,y:y+dy+h},{x:x+dx-w*.5,y:y+dy+h*.7}];
  pixelPolygon(c,pts,pal.ink);pixelPolygon(c,pts.map(p=>({x:x+dx+(p.x-x-dx)*.78,y:y+dy+(p.y-y-dy)*.78})),i%2?pal.leaf:pal.leafDark);pixelLine(c,{x:x+dx-w*.42,y:y+dy-h*.46},{x:x+dx+w*.2,y:y+dy-h*.54},pal.leafLight,1);
 }
}
export function drawEarthenGolem(c,actor,time,model,pose,d,material){
 const pal=colors[material],ray=farOrder(d),scale=material==='mud'?[2.12,2.10,1.76]:material==='wood'?[1.56,1.38,1.63]:[1.59,1.41,1.51];
 const p=weightedGolemPose(Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,v.map((x,i)=>x*scale[i])])),model,actor,time,material==='wood'?'wood':material==='mud'?'mud':'stone');
 // A hunch lowers the head into the powerful shoulders of stone and mud.
 if(material==='mud')p.head=pt(p.head,0,3.4,-5.4);else if(material==='stone')p.head=pt(p.head,0,1.7,Math.min(-3,(p.shoulderL[2]+p.shoulderR[2])*.5+2.8-p.head[2]));
 let heldRock=null;
 if(material==='stone'&&actor.hp>0){
  const lift=actor.state==='rocklift'||actor.boulderReady||actor.rockGrabCharge>0;
  const thrown=actor.throwTime>0||Number.isFinite(actor.golemRockReleaseAt)&&time-actor.golemRockReleaseAt>=0&&time-actor.golemRockReleaseAt<.48;
  if(lift){
   const t=actor.boulderReady?1:actor.controlledBy!=null?clamp(actor.rockGrabCharge||0):clamp(1-(actor.timer||0)/.8),rise=clamp((t-.24)/.65),smoothRise=rise*rise*(3-2*rise);
   const tuck=1-smoothRise,center=[0,19-4*smoothRise,4+42*smoothRise];
   for(const key of ['pelvis','chest','head','shoulderL','shoulderR'])if(p[key])p[key]=pt(p[key],0,tuck*5,-tuck*8);
   for(const side of ['L','R']){const sign=side==='L'?-1:1,sh=p['shoulder'+side],el=p['elbow'+side],h=p['hand'+side],target=pt(center,sign*7,0,0),pole=pt(sh,sign*8,5,-3);const sol=solveTwoBone(sh,pole,h,target,[Math.hypot(...sub(el,sh)),Math.hypot(...sub(h,el))]);p['elbow'+side]=sol.mid;p['hand'+side]=sol.end;}
   // Native contact points determine the lifted boulder center, so there is
   // no floating disconnected marker. Early stone emerges at ground level.
   const grip=mid(p.handL,p.handR);heldRock=mid(center,grip,clamp(t*3));heldRock[2]=Math.max(4,heldRock[2]);
  }else if(thrown){
   const t=actor.throwTime>0?1-actor.throwTime/.48:clamp((time-actor.golemRockReleaseAt)/.48),snap=1-clamp(t);
   for(const side of ['L','R']){const sign=side==='L'?-1:1,sh=p['shoulder'+side],el=p['elbow'+side],h=p['hand'+side],target=mid(h,pt(sh,sign*4,24,-5),snap),sol=solveTwoBone(sh,pt(sh,sign*7,5,-2),h,target,[Math.hypot(...sub(el,sh)),Math.hypot(...sub(h,el))]);p['elbow'+side]=sol.mid;p['hand'+side]=sol.end;}
  }
 }
 const queue=[],project=v=>projectPoint(v,d),seen=n=>model.visibility?.[n]?.[d]!==false;
 const q=(bone,center,fn,gap=0)=>{if(seen(bone))queue.push({depth:dot(center,ray)+gap,fn});};
 const rock=(name,center,axis,rx,ry,len,seed,texture=true)=>{const b=boulder(center,axis,rx,ry,len,seed,material);q(name,center,()=>drawBoulder(c,{...b,seed,texture},d,ray,pal,material,time));};
 const segment=(bone,a,b,w,depth,seed)=>{const center=mid(a,b);
  if(material==='wood')q(bone,center,()=>barkSegment(c,project(a),project(b),w,w*.74,pal,seed));
  else rock(bone,center,sub(b,a),w,depth,Math.hypot(...sub(b,a))*.96,seed);
 };
 const small=material==='mud',wood=material==='wood',width=small?1.64:wood?1.07:1.12;
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,seed=side==='L'?12:38;
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side];
  const shoulder=p['shoulder'+side],elbow=p['elbow'+side],hand=p['hand'+side];
  segment('hip'+side,hip,knee,3.7*width,3.6*width,seed);
  segment('knee'+side,knee,foot,3.9*width,3.5*width,seed+3);
  if(wood){
   q('foot'+side,foot,()=>{const a=project(foot);for(const [dx,dy] of [[sign*4,5],[sign*7,1],[-sign*3,4]])barkSegment(c,a,project(pt(foot,dx,dy,-.3)),2.8,1.1,pal,seed);});
   segment('shoulder'+side,shoulder,elbow,4.3,3.7,seed+4);
   segment('elbow'+side,elbow,hand,3.9,3.1,seed+5);
   q('hand'+side,hand,()=>{const a=project(hand);for(const [dx,dy,dz] of [[sign*2,2,-4],[sign*5,1,-2],[-sign*1,3,-4]])barkSegment(c,a,project(pt(hand,dx,dy,dz)),2.5,1,pal,seed+6);});
   const crown=pt(p.head,sign*9.6,sign*2.5,8.2+(side==='L'?1.7:0)),root=pt(p.head,sign*4.0,0,1.0);
   q('head',root,()=>barkSegment(c,project(p.head),project(crown),3,1.2,pal,seed+7),-.4);
   q('head',crown,()=>leaves(c,project(crown),8.7,pal,seed),1);
   q('shoulder'+side,pt(shoulder,sign*2,0,3),()=>leaves(c,project(pt(shoulder,sign*2,0,3)),6.0,pal,seed+3),1);
  }else{
   rock('foot'+side,pt(foot,0,1.3*(small?2:1),1.5*(small?2:1)),[0,0,1],4.7*width,5*width,4.7*width,seed+4,false);
   segment('shoulder'+side,shoulder,elbow,5.3*width,4.6*width,seed+6);
   segment('elbow'+side,elbow,hand,5.1*width,4.7*width,seed+7);
   rock('shoulder'+side,pt(shoulder,sign*.7*(small?2:1),small?.4:.2,small?2.4:1.2*width),[sign*.15,0,1],(small?5.8:6.5)*width,5.0*width,8.3*width,seed+8);
   rock('hand'+side,hand,sub(elbow,hand),5.6*width,5.1*width,8.7*width,seed+9);
  }
 }
 if(heldRock){const b=boulder(heldRock,[0,0,1],7.7,7.2,13.3,119,'stone'),soilStone={...pal,ink:'#343329',deep:'#4d493b',shade:'#666050',body:'#938774',light:'#c7b99d',edge:'#e4d5b6'};q('chest',heldRock,()=>drawBoulder(c,{...b,seed:119,texture:true},d,ray,soilStone,'stone',time),.7);}
 const torso=mid(p.pelvis,p.chest,.58);
 if(wood){
  q('chest',torso,()=>barkSegment(c,project(pt(p.chest,0,0,4)),project(pt(p.pelvis,0,0,-1)),10.0,6.4,pal,23));
  q('pelvis',p.pelvis,()=>barkSegment(c,project(pt(p.pelvis,-5,0,2)),project(pt(p.pelvis,5,0,2)),3.8,3.8,pal,56),-.2);
  q('chest',mid(p.chest,p.head),()=>barkSegment(c,project(pt(p.chest,0,0,3)),project(pt(p.head,0,0,-3)),4.0,3.4,pal,61),-.4);
  q('head',p.head,()=>barkSegment(c,project(pt(p.head,0,0,5)),project(pt(p.head,0,0,-5)),6.4,4.8,pal,42));
  const crown=pt(p.head,0,-2,7);q('head',crown,()=>leaves(c,project(crown),9.4,pal,9),-.4);
  for(const [dy,dz,seed] of [[-9,7,28],[7,5,43]]){const branch=pt(p.head,0,dy,dz);q('head',mid(p.head,branch),()=>barkSegment(c,project(p.head),project(branch),2.6,1.2,pal,seed),-.2);q('head',branch,()=>leaves(c,project(branch),7.4,pal,seed),.5);}
 }else{
  rock('pelvis',p.pelvis,[0,0,1],6.1*width,4.7*width,6.6*width,52);
  rock('chest',pt(torso,0,0,small?3.6:1.8),sub(p.chest,p.pelvis),9.8*width,7.4*width,13.8*width,72);
  rock('head',pt(p.head,0,0,small?2:1*width),[0,0,1],(small?7.0:6.3)*width,(small?6.2:5.8)*width,(small?10.4:9.8)*width,85,false);
 }
 if([0,1,2,6,7].includes(d)){
  const front=d===0||d===1||d===7,ex=front?[-2.4,2.4]:[d===2?-2.5:2.5];
  q('head',pt(p.head,0,(wood?4.0:4.35)*width,.5),()=>{
   for(const x of ex){const eye=project(pt(p.head,x*width,(wood?4.0:4.35)*width,.6)),xx=Math.round(eye.x),yy=Math.round(eye.y);c.fillStyle=pal.ink;c.fillRect(xx-2,yy-1,4,3);c.fillStyle=pal.eye;c.fillRect(xx-1,yy,small?3:2,material==='stone'?2:1);if(material==='stone'){c.fillStyle='#efffff';c.fillRect(xx,yy,1,1);}c.fillStyle=pal.light;c.fillRect(xx-2,yy-2,3,1);}
  },1.1);
 }
 queue.sort((a,b)=>a.depth-b.depth);for(const part of queue)part.fn();
 return Object.fromEntries(Object.entries(p).map(([n,v])=>[n,project(v)]));
}
