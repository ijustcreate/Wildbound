import {scorpionStingerPoint} from './scorpion-boss-motion.mjs';
import {paintWildEye} from './night-wildlife.mjs';
import {projectPoint} from './player-motion.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
export function drawScorpionBossPixels(c,model,pose,d,actor={}){
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),q=[],pal=model.palette,armor={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline};
 const add=(id,bone,fn,depth=p[bone].depth)=>{if(model.visibility[bone]?.[d]!==false)q.push({id,bone,bones:[bone],depth,fn});};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),sub=(a,b)=>a.map((v,i)=>v-b[i]),plus=(a,b)=>a.map((v,i)=>v+b[i]),scale=(a,k)=>a.map(v=>v*k),unit=a=>scale(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const screen=v=>projectPoint(v,d),behindBody=Math.min(p.chest.depth,p.pelvis.depth,p.head.depth)-.7;
 // Round-sided tapered plates instead of square endcaps from a thick line.
 function jointLine(a,b,w){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,point=(t,o)=>({x:a.x+dx*t+nx*o,y:a.y+dy*t+ny*o}),h=w*.5;
  pixelPolygon(c,[point(-.08,0),point(.08,h+.8),point(.45,h+1),point(.84,h*.72+.7),point(1.07,0),point(.84,-h*.72-.7),point(.45,-h-1),point(.08,-h-.8)],pal.outline);
  pixelPolygon(c,[point(.02,0),point(.13,h*.75),point(.46,h*.8),point(.83,h*.55),point(.98,0),point(.82,-h*.55),point(.46,-h*.8),point(.13,-h*.75)],pal.shade);
  pixelLine(c,point(.14,-h*.36),point(.81,-h*.18),pal.body,1);
 }
 for(const side of['L','R'])for(let i=0;i<4;i++){
  const root='leg'+i+side,knee='knee'+i+side,foot='foot'+i+side;
  // The proximal socket lies under carapace in every facing; the visible
  // limb beyond its anatomical origin retains true projected depth.
  const mid=screen(mix(pose[root],pose[knee],.48));add('Scorpion hidden leg socket '+root,root,()=>jointLine(p[root],mid,3),behindBody);
  add('Scorpion upper leg '+knee,knee,()=>{jointLine(mid,p[knee],3);pixelVolume(c,pose[knee],2.3,2.2,2.4,d,armor);},(mid.depth+p[knee].depth)*.5);
  add('Scorpion lower leg '+foot,foot,()=>{jointLine(p[knee],p[foot],2);
   // Four visible near-side feet have an anatomical forward toe point in
   // side views. Actual IK contact and world foot positions remain intact.
   const sideView=d===2||d===6,near=p[foot].depth>p.chest.depth;
   const end=screen(plus(pose[foot],[0,sideView&&near?3.8:1.9,-.15])),A=p[foot],dx=end.x-A.x,dy=end.y-A.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
   pixelLine(c,A,end,pal.outline,1.6);pixelPolygon(c,[{x:A.x+nx*1.6,y:A.y+ny*1.6},end,{x:A.x-nx*1.5,y:A.y-ny*1.5}],pal.outline);pixelLine(c,A,{x:A.x+dx*.62,y:A.y+dy*.62},pal.body,1);
  },(p[knee].depth+p[foot].depth)*.5);
 }
 // Continuous tapering articulated tail: each ring is normal to the
 // actual tangent of the posed central chain. Small depth-sorted facets
 // curve around the shell without square blocks or discontinuous caps.
 const chain=['pelvis','tailBase','tailMid','tailBend','tailCurve','tailTip'],widths=[5.0,4.65,3.85,3.3,2.75,2.05],ringCount=8;
 const rings=chain.map((name,i)=>{const a=pose[name],dir=unit(sub(pose[chain[Math.min(i+1,chain.length-1)]],pose[chain[Math.max(0,i-1)]])),lateral=unit(Math.abs(dir[2])>.95?cross(dir,[0,1,0]):cross(dir,[0,0,1])),up=unit(cross(lateral,dir)),w=widths[i];return Array.from({length:ringCount},(_,j)=>{const t=j*Math.PI*2/ringCount,n=plus(scale(lateral,Math.cos(t)),scale(up,Math.sin(t)));return {v:plus(a,scale(n,w)),n};});});
 for(let i=0;i<rings.length-1;i++)for(let k=0;k<ringCount;k++){
  const j=(k+1)%ringCount,v=[rings[i][k],rings[i+1][k],rings[i+1][j],rings[i][j]],pts=v.map(x=>screen(x.v)),depth=pts.reduce((s,x)=>s+x.depth,0)/4,normal=unit(plus(v[0].n,v[2].n)),light=normal[0]*-.35+normal[1]*-.20+normal[2]*.88,color=light>.42?pal.light:light>-.30?pal.body:pal.shade;
  add('Scorpion curved tail '+i+' '+k,chain[i+1],()=>{pixelPolygon(c,pts,color);if(i>0&&i<rings.length-2)pixelLine(c,pts[0],pts[3],pal.shade,.65);},i===0?Math.min(depth,behindBody):depth);
 }
 const tip=screen(scorpionStingerPoint(pose)),base=p.tailTip,bend={x:(base.x+tip.x)/2,y:(base.y+tip.y)/2-1,depth:(base.depth+tip.depth)/2};
 add('Scorpion tapered venom barb','tailTip',()=>{const dx=tip.x-base.x,dy=tip.y-base.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;pixelPolygon(c,[{x:base.x+nx*3.2,y:base.y+ny*3.2},{x:bend.x+nx*2.4,y:bend.y+ny*2.4},tip,{x:bend.x-nx*1.8,y:bend.y-ny*1.8},{x:base.x-nx*2.5,y:base.y-ny*2.5}],pal.outline);pixelLine(c,base,bend,pal.face,3);pixelLine(c,bend,tip,pal.face,1.7);pixelLine(c,{x:base.x+nx,y:base.y+ny},{x:bend.x+nx*.7,y:bend.y+ny*.7},pal.face,1);},(base.depth+tip.depth)/2+.2);
 add('Scorpion armored carapace','chest',()=>{const mid=pose.pelvis.map((v,i)=>(v+pose.chest[i])/2);pixelVolume(c,mid,10,17,7,d,armor);
  // Ribbed carapace seams trace the actual rounded tapered shell; the
  // old straight, uniform-width bars cut across the silhouette.
  for(const offset of[-9,-3,3,9]){const span=Math.sqrt(Math.max(.01,1-(offset/17)**2));let prior=null;
   for(let k=0;k<=12;k++){const t=-1.04+k*2.08/12,x=Math.sin(t)*9.45*span,z=Math.cos(t)*6.95*span,y=offset-1.6*Math.abs(Math.sin(t))*span,next=screen(plus(mid,[x,y,z]));if(prior)pixelLine(c,prior,next,pal.shade,.75);prior=next;}
  }
  // Overlapping rounded thorax-to-head collar, no broad square brush stamp.
  const collar=mix(pose.chest,pose.head,.38);pixelVolume(c,collar,6.5,5.6,4.7,d,armor);
 });
 add('Scorpion head','head',()=>pixelVolume(c,pose.head,6,6,4,d,armor));
 for(const side of['L','R']){
  const root='clawRoot'+side,elbow='clawElbow'+side,claw='claw'+side;
  const socket=screen(mix(pose[root],pose[elbow],.35));
  add('Scorpion hidden pincer socket '+side,root,()=>jointLine(p[root],socket,5),Math.min(behindBody,p.head.depth-.8));
  add('Scorpion pincer upper '+side,elbow,()=>jointLine(socket,p[elbow],5),(socket.depth+p[elbow].depth)*.5);
  add('Scorpion pincer forearm '+side,claw,()=>jointLine(p[elbow],p[claw],7),(p[elbow].depth+p[claw].depth)*.5);
  add('Scorpion pincer palm '+side,claw,()=>pixelVolume(c,pose[claw],6.1,7.7,4.8,d,armor),p[claw].depth);
  for(const end of ['clawTip','clawFixed']){const tip=end+side;add('Scorpion pincer finger '+tip,claw,()=>{
   const palm=p[claw],other=p[(end==='clawTip'?'clawFixed':'clawTip')+side],tipP=p[tip],ax=(tipP.x+other.x)/2-palm.x,ay=(tipP.y+other.y)/2-palm.y,al=Math.hypot(ax,ay)||1,px=-ay/al,py=ax/al;
   let sign=Math.sign((tipP.x-other.x)*px+(tipP.y-other.y)*py);if(!sign)sign=end==='clawTip'?1:-1;
   // Separate opposing articulated fingers at the palm. Even an edge-on
   // projection keeps a modest physical gap and two tapered tips.
   const gap=Math.abs((tipP.x-other.x)*px+(tipP.y-other.y)*py),nudge=Math.max(0,4.0-gap*.5);
   const forward=Math.max(0,8.1-((tipP.x-palm.x)*ax+(tipP.y-palm.y)*ay)/al);
   const A={x:palm.x+px*sign*2.1,y:palm.y+py*sign*2.1},B={x:tipP.x+px*sign*nudge+ax/al*forward,y:tipP.y+py*sign*nudge+ay/al*forward};
   const dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
   const point=(t,w)=>({x:A.x+dx*t+nx*w,y:A.y+dy*t+ny*w}),bend=sign*1.0;
   pixelPolygon(c,[point(0,2.7),point(.22,3.25+bend),point(.55,3.1+bend),point(.82,1.65+bend),point(1,0),point(.79,-1.25),point(.39,-2.3),point(0,-2.5)],pal.outline);
   pixelPolygon(c,[point(.07,1.45),point(.25,2.1+bend),point(.55,1.9+bend),point(.86,.65+bend),point(.94,0),point(.66,-.45),point(.20,-1.1)],pal.body);
   pixelLine(c,point(.17,1.1),point(.67,1.1+bend),pal.light,1);
  },Math.max(p[claw].depth+.22,(p[claw].depth+p[tip].depth)*.50+.2));}

  if(model.visibility['eye'+side]?.[d]!==false)add('Scorpion eye '+side,'eye'+side,()=>{const e=p['eye'+side];c.fillStyle=pal.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,3);c.fillStyle=pal.detail;paintWildEye(c,actor,e.x,e.y,pal.detail);},p.head.depth+.8);
 }
 paintLayers(q,model,d,c,p,true);return p;
}
