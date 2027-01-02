// Native 8-direction art, painted from the supplied upright Olthoi and caste
// silhouettes. The editable motion model supplies every joint and layer.
import {poseAt,projectPoint,facingIndex} from './player-motion.mjs';
import {paintLayers} from './render-order.mjs';
import {classicOlthoiMotions,classicOlthoiRevision,classicOlthoiAction,classicOlthoiFrame} from './olthoi-classic-rig.mjs';

const R=Math.round,add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function poly(c,p,color){
 if(!p.length)return;c.fillStyle=color;
 // Integer scan conversion: actual indexed-sized pixel geometry, not an
 // anti-aliased vector silhouette blurred by the handheld renderer.
 const min=Math.floor(Math.min(...p.map(v=>v.y))),max=Math.ceil(Math.max(...p.map(v=>v.y)));
 for(let y=min;y<max;y++){const xs=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a.y>y+.5)!==(b.y>y+.5))xs.push(a.x+(b.x-a.x)*(y+.5-a.y)/(b.y-a.y));}
  xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const x=Math.ceil(xs[i]-.5),r=Math.floor(xs[i+1]-.5);if(r>=x)c.fillRect(x,y,r-x+1,1);}
 }
}
function pixelLine(c,a,b,color,w=1){let x=R(a.x),y=R(a.y),tx=R(b.x),ty=R(b.y),dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1,e=dx+dy;c.fillStyle=color;
 for(let n=0;n<300;n++){c.fillRect(x-Math.floor(w/2),y-Math.floor(w/2),w,w);if(x===tx&&y===ty)break;const q=e*2;if(q>=dy){e+=dy;x+=sx;}if(q<=dx){e+=dx;y+=sy;}}
}
// Supercover the actual polygon edge at integer scale. At a diagonal
// transition include its orthogonal neighbor; a pointed blade must never
// become a detached one-pixel island after scan conversion.
function connectedEdge(c,a,b,col){
 let x=R(a.x),y=R(a.y),tx=R(b.x),ty=R(b.y),dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1,e=dx+dy;c.fillStyle=col;
 for(let n=0;n<300;n++){c.fillRect(x,y,1,1);if(x===tx&&y===ty)break;const q=e*2,stepX=q>=dy,stepY=q<=dx;if(stepX&&stepY)c.fillRect(x+sx,y,1,1);if(stepX){e+=dy;x+=sx;}if(stepY){e+=dx;y+=sy;}}
}
const xy=(p,x,y)=>({x:p.x+x,y:p.y+y});
function limb(c,a,b,w0,w1,pal,spine=false,connected=false){const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n,sx=-uy,sy=ux,P=(p,t,s)=>xy(p,ux*t+sx*s,uy*t+sy*s);
 const contour=[P(a,-1,w0),P(a,n*.27,w0+1),P(b,0,w1),P(b,1,-w1),P(a,n*.25,-w0),P(a,-1,-w0*.65)];
 poly(c,contour,pal.outline);if(connected)for(let i=0;i<contour.length;i++)connectedEdge(c,contour[i],contour[(i+1)%contour.length],pal.outline);
 poly(c,[P(a,0,w0*.7),P(a,n*.26,w0*.82),P(b,0,w1*.60),P(b,0,-w1*.45),P(a,n*.25,-w0*.65),P(a,0,-w0*.38)],pal.body);
 poly(c,[P(a,0,w0*.6),P(a,n*.29,w0*.7),P(b,-1,w1*.48),P(b,-1,w1*.04),P(a,n*.28,w0*.13)],pal.light);
 poly(c,[P(a,n*.06,w0*.65),P(a,n*.22,w0*.72),P(a,n*.50,w0*.32),P(a,n*.28,w0*.24)],pal.highlight);
 if(spine)for(let i=1;i<4;i++){const q=P(a,n*i*.22,-w0*.65);poly(c,[q,P(q,-2,-3),P(q,3,-.5)],pal.outline);}
}
// Queen's larger articulated scythes and feeding limbs require a
// continuous tapered chitin core even when the 3-D bone foreshortens.
// This is on the actual parent-to-child axis, underneath the shaded plate.
function queenLink(c,a,b,w0,w1,pal){
 pixelLine(c,a,b,pal.outline,2);
 limb(c,a,b,w0,w1,pal,false,true);
 if(Math.hypot(b.x-a.x,b.y-a.y)<1.5)gem(c,a,Math.max(2,w0),Math.max(1.7,w0*.72),pal);
}
// A shoulder socket is located INSIDE its own posed parent chest; the
// old enlarged queen shoulder lies beyond the narrow torso cross-section.
// The short graded sleeve is actual anatomy, not a screen-space bridge.
function queenSocket(c,parent,joint,pal,width){
 queenLink(c,parent,joint,width,width*.72,pal);
 gem(c,parent,width,width*.78,pal);
}
function gem(c,p,rx,ry,pal){
 poly(c,[xy(p,-rx,0),xy(p,-rx*.65,-ry*.7),xy(p,0,-ry),xy(p,rx*.8,-ry*.5),xy(p,rx,0),xy(p,rx*.65,ry*.75),xy(p,0,ry),xy(p,-rx*.76,ry*.55)],pal.outline);
 poly(c,[xy(p,-rx*.65,0),xy(p,-rx*.35,-ry*.65),xy(p,rx*.4,-ry*.62),xy(p,rx*.75,0),xy(p,rx*.38,ry*.62),xy(p,-rx*.45,ry*.38)],pal.body);
 poly(c,[xy(p,-rx*.45,-ry*.24),xy(p,-rx*.32,-ry*.65),xy(p,rx*.35,-ry*.62),xy(p,rx*.1,-ry*.09)],pal.light);
}
function sortDepth(v,d){const a=d*Math.PI/4;return v[0]*Math.sin(a)+v[1]*Math.cos(a)+v[2]*.42;}
const ring=(v,w,h)=>[[0,0,h],[w*.72,0,h*.76],[w,0,0],[w*.64,0,-h*.72],[0,0,-h],[-w*.64,0,-h*.72],[-w,0,0],[-w*.72,0,h*.76]].map(p=>add(v,p));
function hull(points){const p=points.map(q=>({x:q.x,y:q.y})).sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];for(const a of p){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),a)<=0)lo.pop();lo.push(a);}for(const a of p.slice().reverse()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),a)<=0)hi.pop();hi.push(a);}return lo.slice(0,-1).concat(hi.slice(0,-1));}
function shell(c,sections,d,pal,belly=false,connected=false){
 const rings=sections.map(([v,w,h])=>ring(v,w,h)),faces=[];
 // Segmented tapered three-dimensional plates: dorsal ridge highlights,
 // shadowed underside, and independent longitudinal chitin bands.
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8,a=rings[i][j],b=rings[i+1][j],q=rings[i+1][k],r=rings[i][k],v=[a,b,q,r];const tone=j===0||j===7?pal.light:j===1||j===6?pal.body:j===2||j===5?pal.shade:belly?pal.belly:pal.shade;faces.push({v,tone,depth:v.reduce((n,p)=>n+sortDepth(p,d),0)/4,i,j});}
 const first=rings[0],last=rings.at(-1);faces.push({v:first,tone:pal.shade,depth:first.reduce((n,p)=>n+sortDepth(p,d),0)/8,i:-1,j:0},{v:last,tone:pal.shade,depth:last.reduce((n,p)=>n+sortDepth(p,d),0)/8,i:-1,j:0});
 const outline=hull(rings.flat().map(v=>projectPoint(v,d)));poly(c,outline,pal.outline);for(let i=0;i<outline.length;i++)(connected?connectedEdge:pixelLine)(c,outline[i],outline[(i+1)%outline.length],pal.outline);
 for(const face of faces.sort((a,b)=>a.depth-b.depth)){const pv=face.v.map(v=>projectPoint(v,d));poly(c,pv,face.tone);
  // A narrow rear seam follows every real armor plate; top ridge carries
  // one-pixel specks rather than a bright uniform outline.
  if(face.i>0&&face.j>=0&&(face.j<2||face.j>5))(connected?connectedEdge:pixelLine)(c,pv[0],pv[3],pal.joint);
  if(face.i>=0&&(face.j===0||face.j===7)){const a=projectPoint(lerp(face.v[0],face.v[1],.15),d),b=projectPoint(lerp(face.v[0],face.v[1],.72),d);(connected?connectedEdge:pixelLine)(c,a,b,pal.highlight);}
 }
}
function scythe(c,base,tip,w,pal,talon=false,connected=false){const dx=tip.x-base.x,dy=tip.y-base.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,sx=-uy,sy=ux;
 // The broad, recurved upper spine tapers to a needle, not a round pincer.
 const side=dy<0?-1:1,P=(f,n)=>xy(base,ux*d*f+sx*n*side,uy*d*f+sy*n*side);
 const shape=[P(-.04,w*.58),P(.14,w+1),P(.45,w*.9),P(.72,w*.5),P(1,0),P(.72,-w*.14),P(.38,-w*.52),P(.03,-w*.52)];
 poly(c,shape,pal.outline);if(connected)for(let i=0;i<shape.length;i++)connectedEdge(c,shape[i],shape[(i+1)%shape.length],pal.outline);poly(c,[P(.02,w*.37),P(.20,w*.73),P(.46,w*.67),P(.72,w*.32),P(.94,.1),P(.64,-w*.04),P(.31,-w*.32),P(.04,-w*.25)],pal.body);
 poly(c,[P(.05,w*.34),P(.22,w*.62),P(.47,w*.57),P(.7,w*.22),P(.55,w*.13),P(.24,w*.21)],pal.light);
 pixelLine(c,P(.20,w*.58),P(.46,w*.55),pal.highlight);
 if(talon)for(const f of [.20,.34,.48])poly(c,[P(f,w*.67),P(f-.06,w*1.3),P(f+.08,w*.62)],pal.shade);
}
function wing(c,points,pal){c.save();c.globalAlpha*=.73;poly(c,points,pal.outline);c.globalAlpha*=.78;poly(c,points.map((p,i)=>xy(p,i===0?0:(points[0].x-p.x)*.035,i===0?0:(points[0].y-p.y)*.035)),pal.wing);c.restore();
 const [a,b,d,e,f]=points;pixelLine(c,a,d,pal.joint);pixelLine(c,a,b,pal.light);pixelLine(c,{x:(a.x+d.x)*.5,y:(a.y+d.y)*.5},e,pal.joint);pixelLine(c,{x:(b.x+d.x)*.5,y:(b.y+d.y)*.5},f,pal.joint);}
export function drawClassicOlthoiRig(c,a,time=0,m=classicOlthoiMotions[a.kind],provided=null){
 const action=classicOlthoiAction(a),frame=classicOlthoiFrame(a,time,m,action),pose=provided||poseAt(m,action,frame),dir=facingIndex(a.faceX,a.faceY),P=v=>projectPoint(v,dir),p=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,P(v)])),pal=m.palette,s=m.shape,kind=m.type,scout=kind==='olthoi_classic_scout',guard=kind==='olthoi_classic_guard',queen=kind==='olthoi_classic_queen';
 const q=[],addPart=(id,bone,bones,depth,fn)=>q.push({id,bone,bones,depth,fn}),visible=n=>m.visibility?.[n]?.[dir]!==false;
 const sect=(bone,off,w,h)=>[add(pose[bone],off),w,h];
 // Rear tapered segmented abdomen; separate joint chain curves during motion.
 if(visible('tailBase'))addPart('Segmented abdomen','tailBase',['tailBase','tailMid','tailTip'],p.tailBase.depth,()=>shell(c,[sect('tailTip',[0,0,0],.9,1),sect('tailMid',[0,-3,0],s.abdomenWidth*.66,3.1),sect('tailMid',[0,1,0],s.abdomenWidth,4.7),sect('tailBase',[0,-3,0],s.abdomenWidth,4.7),sect('tailBase',[0,1,0],s.abdomenWidth*.74,3.6),sect('pelvis',[0,-4,-1],2.7,2.6)],dir,pal,true,queen));
 if(visible('pelvis'))addPart('Hip carapace','pelvis',['pelvis'],p.pelvis.depth,()=>shell(c,[sect('pelvis',[0,-8,0],4.5,4),sect('pelvis',[0,-3,1],s.bodyWidth*.95,6.8),sect('pelvis',[0,4,2],s.bodyWidth*.73,5.1)],dir,pal,true,queen));
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,H=p['hip'+side],K=p['knee'+side],J=p['hock'+side],F=p['foot'+side],T=p['toe'+side];
  if(visible('foot'+side))addPart('Digitigrade leg '+side,'hip'+side,['hip'+side,'knee'+side,'hock'+side,'foot'+side,'toe'+side],H.depth*.62+F.depth*.38,()=>{
   limb(c,H,K,s.thighWidth,s.thighWidth*.31,pal,guard,queen);gem(c,K,2.3,2.1,pal);limb(c,K,J,1.9,1.2,pal,guard,queen);gem(c,J,1.7,1.7,pal);limb(c,J,F,1.3,.8,pal,false,queen);gem(c,F,2,1.2,pal);
   // Three separate tipped toes stay fixed to the foot and point forward.
   for(const [dx,dy]of [[-2,-1],[0,2],[2,-1]]){const v=add(pose['toe'+side],[dx,dy,0]),t=P(v);limb(c,F,t,.84,.42,pal,false,queen);}
  });
  if(visible('wingRoot'+side)&&scout)addPart('Translucent wing '+side,'wingRoot'+side,['wingRoot'+side,'wingWrist'+side,'wingTip'+side],p['wingRoot'+side].depth-.45,()=>{
   const root=pose['wingRoot'+side],wrist=pose['wingWrist'+side],tip=pose['wingTip'+side],width=s.wingWidth;
   const points=[P(root),P(add(wrist,[0,width*.70,1])),P(tip),P(add(tip,[-sign*6,-width*.6,-1])),P(add(wrist,[-sign*2,-width*.85,-1]))];wing(c,points,pal);
  });
  const A=p['shoulder'+side],B=p['elbow'+side],C=p['wrist'+side],D=p['clawTip'+side];
  if(visible('clawTip'+side))addPart((scout?'Forward hunting limb ':'Overhead scythe ')+side,'shoulder'+side,['shoulder'+side,'elbow'+side,'wrist'+side,'clawTip'+side],queen?A.depth*.85+B.depth*.1+C.depth*.05:A.depth*.62+B.depth*.15+C.depth*.23,()=>{
   if(queen){const socket=P(lerp(pose.chest,pose['shoulder'+side],.34));
    queenSocket(c,socket,A,pal,3.8);gem(c,A,3.6,3.4,pal);queenLink(c,A,B,3,1.8,pal);gem(c,B,2.3,2.3,pal);queenLink(c,B,C,2.8,2.35,pal);gem(c,C,2.55,2,pal);scythe(c,C,D,s.clawWidth,pal,false,true);
   }else{const socket=P(lerp(pose.chest,pose['shoulder'+side],.30));queenSocket(c,socket,A,pal,scout?2.25:3.35);gem(c,A,3.6,3.4,pal);queenLink(c,A,B,guard?3:2.35,1.8,pal);gem(c,B,2.3,2.3,pal);queenLink(c,B,C,guard?2.8:1.95,2.35,pal);gem(c,C,2.55,2,pal);scythe(c,C,D,s.clawWidth,pal,guard,true);}
  });
  if(visible('foreClaw'+side))addPart('Lower feeding claw '+side,'foreRoot'+side,['foreRoot'+side,'foreElbow'+side,'foreClaw'+side],queen?p['foreRoot'+side].depth*.85+p['foreClaw'+side].depth*.15:p['foreRoot'+side].depth*.6+p['foreClaw'+side].depth*.4,()=>{
   const root=p['foreRoot'+side],el=p['foreElbow'+side],cl=p['foreClaw'+side],tip=P(add(pose['foreClaw'+side],queen&&!['hiveDig','hiveTend'].includes(action)?[-sign*2,2,3]:[-sign*2,3,-2]));
   if(queen){const socket=P(lerp(pose.chest,pose['foreRoot'+side],.30));
    queenSocket(c,socket,root,pal,2.7);gem(c,root,2.25,2.5,pal);queenLink(c,root,el,1.8,1.15,pal);gem(c,el,1.65,1.5,pal);queenLink(c,el,cl,1.6,.85,pal);gem(c,cl,1.65,1.4,pal);scythe(c,cl,tip,1.1,pal,false,true);
   }else{const socket=P(lerp(pose.chest,pose['foreRoot'+side],.32));queenSocket(c,socket,root,pal,scout?1.8:2.3);gem(c,root,2.25,2.5,pal);queenLink(c,root,el,1.8,1.15,pal);queenLink(c,el,cl,guard?2.7:1.6,.65,pal);scythe(c,cl,tip,guard?2.45:1.1,pal,guard,true);}
  });
 }
 if(visible('chest'))addPart('Humped dorsal carapace','chest',['chest','neck'],p.chest.depth+.3,()=>{
  const torso=s.bodyWidth,back=scout?-4:-9,top=scout?4:9;
  shell(c,[sect('chest',[0,back,-4],torso*.40,top*.62),sect('chest',[0,back+4,0],torso,top),sect('chest',[0,0,1],torso,top*.93),sect('chest',[0,5,1],torso*.83,top*.75),sect('neck',[0,1,0],torso*.70,top*.55)],dir,pal,true,queen);
  if(guard||scout){for(let i=0;i<(guard?5:3);i++){const z=(guard?9:5)-i*.36,v=add(pose.chest,[0,-7+i*3,z]),base=P(v),tip=P(add(v,[0,-2,guard?5:3]));poly(c,[xy(base,-2,1),tip,xy(base,2,1)],pal.outline);pixelLine(c,xy(base,-1,0),tip,pal.light);}}
 });
 if(queen&&visible('crown')){
  const base=pose.head,crown=pose.crown;
  addPart('Royal dorsal crown','crown',['head','crown'],p.crown.depth,()=>{
   // A narrow chitin spine emerges behind the eye plane. The tip is
   // the actual posed crown anchor, not a painted floating polygon.
   shell(c,[[add(base,[0,-4,3]),7,4.8],[add(base,[0,-3,9]),4.8,5.4],[lerp(add(base,[0,-3,10]),crown,.60),2.7,3.2],[crown,.45,.9]],dir,pal,false,true);
   for(let i=0;i<4;i++){const v=P(lerp(add(base,[0,-3,6]),crown,.28+i*.16));connectedEdge(c,xy(v,-1,1),v,pal.highlight);connectedEdge(c,v,xy(v,1,1),pal.light);}
  });
  for(const side of ['L','R']){const sign=side==='L'?-1:1;
   addPart('Royal crown spine '+side,'head',['head','crown'],p.head.depth+sign*.1,()=>{
    const sh=P(add(base,[sign*4,-3,4])),outer=P(add(base,[sign*14,-6,9])),lower=P(add(base,[sign*5,0,-1])),back=P(add(base,[sign*3,-5,1]));
    const shape=[sh,outer,lower,back];poly(c,shape,pal.outline);for(let i=0;i<shape.length;i++)connectedEdge(c,shape[i],shape[(i+1)%shape.length],pal.outline);
    poly(c,[sh,P(add(base,[sign*11,-5,7])),lower],pal.body);connectedEdge(c,sh,P(add(base,[sign*11,-5,7])),pal.light);
   });
  }
 }
 if(visible('head'))addPart('Armored hooked head','head',['neck','head','jaw'],p.head.depth+.5,()=>{
  const h=s.headWidth; // narrow pointed nose and domed forehead, like the supplied side view.
  shell(c,[sect('neck',[0,-3,0],h*.85,5),sect('neck',[0,2,1],h,6.8),sect('head',[0,-5,1],h*.98,6.3),sect('head',[0,0,0],h*.79,4.9),sect('head',[0,5,-2],h*.23,2.1)],dir,pal,false,queen);
  if(!queen)for(const side of ['L','R']){const sign=side==='L'?-1:1;if(dir===4||dir===3||dir===5||(dir===2&&side===(queen?'L':'R'))||(dir===6&&side===(queen?'R':'L')))continue;const eye=P(add(pose.head,[sign*h*.65,2,-.25]));c.fillStyle=pal.outline;c.fillRect(R(eye.x)-1,R(eye.y)-1,3,2);c.fillStyle=pal.eye;c.fillRect(R(eye.x),R(eye.y)-1,2,1);}
  for(const side of [-1,1]){const root=P(add(pose.head,[side*h*.43,3,-3])),jaw=P(add(pose.jaw,[side*2,1,0])),tip=P(add(pose.jaw,[side*1.1,4,-3]));limb(c,root,jaw,1.6,.8,pal,false,queen);scythe(c,jaw,tip,1.1,pal,false,queen);}
  if(queen)for(const side of ['L','R']){const sign=side==='L'?-1:1;if(dir===4||dir===3||dir===5||(dir===2&&side===(queen?'L':'R'))||(dir===6&&side===(queen?'R':'L')))continue;const eye=P(add(pose.head,[sign*h*.65,2,.75]));c.fillStyle=pal.outline;c.fillRect(R(eye.x)-1,R(eye.y)-1,3,2);c.fillStyle=pal.eye;c.fillRect(R(eye.x),R(eye.y)-1,2,1);}
  if(action==='cast'||action==='cast_release'){const v=P(add(pose.jaw,[0,4,1]));c.fillStyle='#b4db69';c.fillRect(R(v.x)-1,R(v.y)-1,3,2);c.fillStyle='#e6f59e';c.fillRect(R(v.x),R(v.y)-2,1,2);}
 });
 if(queen){
  // Anatomical painter order is directional, not an animated centroid.
  // A limb's grip may move through the torso's projected depth during a
  // walk, but its shoulder cannot change sides. This prevents layer pops.
  const near=dir>0&&dir<4?'R':dir>4?'L':null,back=dir>=3&&dir<=5;
  const rank=id=>{
   const side=id.endsWith(' L')?'L':id.endsWith(' R')?'R':null;
   const far=near&&side!==near;
   if(id.startsWith('Digitigrade leg'))return far?0:3;
   if(id==='Segmented abdomen')return back?5:1;
   if(id==='Hip carapace')return 2;
   if(id.startsWith('Overhead scythe'))return far?1.5:8.6;
   if(id.startsWith('Lower feeding claw'))return far||dir===4?1.8:7;
   if(id==='Humped dorsal carapace')return 4;
   if(id.startsWith('Royal crown spine'))return far?5.5:8.2;
   if(id==='Royal dorsal crown')return 6;
   if(id==='Armored hooked head')return 9;
   return 8;
  };
  for(const part of q){const r=rank(part.id),side=part.id.endsWith(' R')?.02:0;part.depth=r+side;}
 }
 if(!queen){
  // Stable anatomy: near shoulder/scythe overlays head in front diagonals;
  // translucent scout wings veil rear legs, never float behind them.
  const near=dir>0&&dir<4?'R':dir>4?'L':null,back=dir>=3&&dir<=5;
  for(const part of q){const id=part.id,side=id.endsWith(' R')?'R':id.endsWith(' L')?'L':null,far=near&&side!==near;let rank;
   if(id.startsWith('Digitigrade leg'))rank=far?0:3;else if(id==='Segmented abdomen')rank=back?4.4:1;else if(id==='Hip carapace')rank=2;else if(id.startsWith('Translucent wing'))rank=far&&!back?3.7:7.5;else if(id==='Humped dorsal carapace')rank=4;else if(id==='Armored hooked head')rank=7;else if(id.startsWith('Overhead scythe')||id.startsWith('Forward hunting limb'))rank=far?1.5:(dir===1||dir===7||dir===0?8:6.5);else if(id.startsWith('Lower feeding claw'))rank=far?1.8:5.8;else continue;part.depth=rank+(side==='R'?.02:0);}
 }
 paintLayers(q,m,dir,c,p);return p;
}
const SIZE=120,ORIGIN_X=60,ORIGIN_Y=94,maxFrames=220,cache=new Map();
 // Exact emission anchors use the very same cached frame, sprite scale,
 // facing and head pose as the visible raster. Back facings have no eyes.
 export function classicOlthoiEyePoints(a,time=0,size=48){
  if(a.hp<=0)return[];const m=classicOlthoiMotions[a.kind];if(!m)return[];
  const dir=facingIndex(a.faceX,a.faceY),action=classicOlthoiAction(a),clip=m.clips[action]||m.clips.idle,raw=classicOlthoiFrame(a,time,m,action),frame=clip.loop?((Math.round(raw)%clip.length)+clip.length)%clip.length:Math.max(0,Math.min(clip.length-1,Math.round(raw)));
  if(dir===4||dir===3||dir===5)return[];
  const pose=poseAt(m,action,frame),width=m.shape.headWidth,scale=size/48*(a.kind==='olthoi_classic_queen'?1.28:a.kind==='olthoi_classic_guard'?1.13:a.kind==='olthoi_classic_scout'?.98:1),s=R(SIZE*scale)/SIZE,ox=R(a.x-ORIGIN_X*scale),oy=R(a.y-ORIGIN_Y*scale);
  const queen=a.kind==='olthoi_classic_queen';
  return ['L','R'].filter(side=>!(dir===2&&side===(queen?'L':'R')||dir===6&&side===(queen?'R':'L'))).map(side=>{const sign=side==='L'?-1:1,v=projectPoint(add(pose.head,[sign*width*.65,2,queen?.75:-.25]),dir);return{x:ox+(ORIGIN_X+R(v.x))*s,y:oy+(ORIGIN_Y+R(v.y)-1)*s};});
 }

export function drawClassicOlthoi(c,a,time=0,size=48){const m=classicOlthoiMotions[a.kind];if(!m)return false;const dir=facingIndex(a.faceX,a.faceY),action=classicOlthoiAction(a),clip=m.clips[action]||m.clips.idle,raw=classicOlthoiFrame(a,time,m,action),frame=clip.loop?((Math.round(raw)%clip.length)+clip.length)%clip.length:Math.max(0,Math.min(clip.length-1,Math.round(raw))),key=[a.kind,classicOlthoiRevision(a.kind),dir,action,frame].join(':');let im=cache.get(key);
 if(!im){im=document.createElement('canvas');im.width=im.height=SIZE;const pen=im.getContext('2d');pen.translate(ORIGIN_X,ORIGIN_Y);pen.imageSmoothingEnabled=false;drawClassicOlthoiRig(pen,{...a,animationAction:action,playerFrame:frame},time,m);if(cache.size>=maxFrames)cache.delete(cache.keys().next().value);cache.set(key,im);}
 const scale=size/48*(a.kind==='olthoi_classic_queen'?1.28:a.kind==='olthoi_classic_guard'?1.13:a.kind==='olthoi_classic_scout'?.98:1);c.save();c.imageSmoothingEnabled=false;if(a.hp<=0&&(a.deathTimer||0)>1.7)c.globalAlpha*=Math.max(0,1-(a.deathTimer-1.7)/1.8);c.drawImage(im,R(a.x-ORIGIN_X*scale),R(a.y-ORIGIN_Y*scale),R(SIZE*scale),R(SIZE*scale));c.restore();return true;}
