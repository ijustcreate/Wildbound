import {skyTintRecipe} from './felix-arcade-sky-lighting.mjs';
// Original dorsal-flight pixel recipes for Dragon Riders. Anchored at the
// unchanged aircraft hitbox. Wing bones and membranes articulate together;
// the dragon body, bridle, rider and tapering tail survive a full 3D bank.
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
const TYPES=Object.freeze({
 player:{span:20,length:15,body:3.5,lead:-.7,chord:1,tip:'spade',colors:['#254b59','#397d79','#77bca3','#c6e6bd','#795450','#bd9369','#e6cf9f'],rider:true},
 scout:{span:12,length:11,body:2.6,lead:1.2,chord:.85,tip:'barb',colors:['#61383b','#a65345','#d88d66','#f5ce9b','#713b49','#bf6e61','#f4a177']},
 wing:{span:17,length:13,body:3.2,lead:-1.3,chord:1.08,tip:'leaf',colors:['#3f5143','#78915c','#b6ca77','#e0dca1','#535b34','#a9a65d','#ddd9a2']},
 interceptor:{span:17,length:14,body:2.7,lead:2.4,chord:.8,tip:'fork',colors:['#50384f','#975c82','#cb88a5','#e9c5bd','#64445d','#bf7d8c','#e8ac9e']},
 bomber:{span:22,length:16,body:4.4,lead:-2,chord:1.18,tip:'club',colors:['#574236','#98694a','#d6a466','#f1d4a1','#705243','#ba8459','#e8b775']},
 ace:{span:20,length:15,body:3.5,lead:0,chord:.94,tip:'blade',colors:['#253e64','#466eaa','#83a8db','#cce6ec','#414b77','#8a9cb7','#cad0e3'],rider:true},
 boss:{span:28,length:21,body:5.5,lead:-2.7,chord:1.35,tip:'crown',colors:['#362d4b','#5d4b80','#987db0','#d6bce6','#493b59','#90688e','#c5a0c3'],rider:true}
});
const BOSS_COLORS=[null,null,['#394b3e','#607c55','#9cad75','#dfe5a0','#44534a','#81915f','#b6c085'],['#603733','#ab5e42','#df9762','#ffe0a9','#683e43','#ae7050','#e5ac70'],['#31495d','#5887ad','#a2c8df','#e1f6f5','#3b5879','#779ec0','#c4d8e4'],['#43304f','#79568c','#b78abb','#eed6f0','#4d3c62','#9c79ab','#d9b4d8']];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),TAU=Math.PI*2,cache=new Map();
const beatAngles=[0,.34,.70,.88,.34,-.50,-.77,-.31,.12];
const lagAngles=[0,.05,.28,.57,.72,.02,-.45,-.58,-.16];

function buildPose(type,angle,face,flap,flash,res,spanPose,tailPose,tailLag,mouth,roll,variant){
 const spec=TYPES[type]||TYPES.scout,{length:l,body:b}=spec,co=Math.cos(angle),si=Math.sin(angle),bottom=co<0;
 const w=spec.span*(1+spanPose*.19)*(roll?.83+.17*Math.abs(co):1),stroke=beatAngles[flap],lag=lagAngles[flap];
 const [dark,mid,light,crest,wingDark,wingMid,wingLight]=type==='boss'&&BOSS_COLORS[variant]?BOSS_COLORS[variant]:spec.colors;
 const palette={i:'#172630',d:dark,m:mid,h:light,c:crest,n:wingDark,v:wingMid,w:wingLight,e:'#f5dcaa',s:'#50363b',t:'#b37d57',g:'#d7b77e',k:'#29465c',j:'#a9c1ad',q:'#e1c39a',r:'#a34b48',a:'#512a35',f:'#ed824b',u:'#fff3ba',o:'#9a513e',z:'#29404b'};
 if(flash)for(const k of ['d','m','h','c','n','v','w'])palette[k]=k==='d'||k==='n'?'#b6a8a6':'#f4d7bd';
 // Wing-only pigments: membrane values share the existing species colors,
 // with warm dark edges and restrained ridges instead of neon body trim.
 const tone=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 Object.assign(palette,{I:tone(palette.n,'#211d25',.62),A:tone(palette.n,palette.v,.40),B:tone(palette.n,palette.v,.78),C:tone(palette.v,palette.w,.27),D:tone(palette.v,palette.w,.60),R:tone(palette.n,palette.v,.16),S:tone(palette.v,palette.w,.33),G:tone(palette.d,palette.m,.67),H:tone(palette.m,palette.h,.56)});

 const half=res>=2?32:36,grid=half*2*res,rows=Array.from({length:grid},()=>Array(grid).fill('.'));
 const project=([x,y,z=0])=>[(half+x*co-z*si)*res,(half+face*(y+(x*si+z*co)*.38))*res];
 function poly(points,color){
  const pts=points.map(project),lo=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1])))),hi=Math.min(grid,Math.ceil(Math.max(...pts.map(p=>p[1]))));
  for(let y=lo;y<hi;y++){const hits=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [x0,y0]=pts[j],[x1,y1]=pts[i];if((y0>y+.5)===(y1>y+.5))continue;hits.push(x0+(y+.5-y0)*(x1-x0)/(y1-y0));}hits.sort((a,b)=>a-b);
   for(let i=0;i+1<hits.length;i+=2)for(let x=Math.max(0,Math.ceil(hits[i]-.5));x<=Math.min(grid-1,Math.floor(hits[i+1]-.5));x++)rows[y][x]=color;
  }
 }
 // Projected fine strokes stay connected through edge-on roll, unlike
 // independently flattened 3D lines with no visible thickness.
 function line(a,b,color,weight=.8){
  const [x,y]=project(a),[xx,yy]=project(b),steps=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y))),r=Math.max(.42,weight*res*.5);
  for(let k=0;k<=steps;k++){const t=k/steps,px=x+(xx-x)*t,py=y+(yy-y)*t;
   for(let iy=Math.max(0,Math.floor(py-r));iy<=Math.min(grid-1,Math.floor(py+r));iy++)for(let ix=Math.max(0,Math.floor(px-r));ix<=Math.min(grid-1,Math.floor(px+r));ix++)if(Math.hypot(ix+.5-px,iy+.5-py)<=r+.35)rows[iy][ix]=color;
  }
 }
 const torsoZ=1.4,boneRoot=b*.83;
 // Articulated shoulder-to-wrist deformation. The distal membrane follows
 // the wrist's delayed stroke, with a little trailing-edge camber; forward
 // input folds the wings backward, backward opens their full sail.
 const wp=(side,x,y)=>{
  const u=clamp((x-boneRoot)/Math.max(1,w-boneRoot),0,1),d=Math.max(0,x-boneRoot),hinge=stroke*(1-u*.25)+lag*u*.36;
  const lateral=boneRoot+d*Math.cos(hinge),z=.8+d*Math.sin(hinge)+(y>2?u*stroke*.9:0);
  return [side*lateral,y+(1-spanPose)*u*1.6+lag*u*u*1.9,z];
 };
 const wing=(side,pts,col)=>poly(pts.map(([x,y])=>wp(side,x,y)),col);
 function drawWing(side){
  const root=boneRoot,lead=spec.lead,depth=spec.chord;
  // The real shoulder, bent elbow and hooked wrist anchor a continuous
  // bat-like sail. Subdividing the concave lobes makes round scallops at
  // sprite resolution without a forest of thin, jagged spike polygons.
  const shoulder=[root,-4.7],elbow=[w*.30,-6.9+lead*.42],wrist=[w*.57,-10.0+lead*.72],
   bow=[w*.80,-7.6+lead*.82],tip=[w,-3.7+lead],outer=[w*.79,7.6*depth+lead*.12],
   middle=[w*.55,11.4*depth],inner=[w*.31,9.7*depth],base=[root,5.3];
  const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const scallop=(a,b,c)=>[0,.25,.50,.75,1].map(t=>lerp2(lerp2(a,c,t),lerp2(c,b,t),t));
  const outerArc=scallop(tip,outer,[w*.73,-.9+lead*.4]),midArc=scallop(outer,middle,[w*.61,3.8*depth]),
   innerArc=scallop(middle,inner,[w*.40,5.0*depth]),rootArc=scallop(inner,base,[w*.22,4.7*depth]);
  const leading=[shoulder,elbow,wrist,bow,tip];
  const contour=[...leading,...outerArc.slice(1),...midArc.slice(1),...innerArc.slice(1),...rootArc.slice(1)];
  const nearer=side*si>.18;
  wing(side,contour,bottom?'A':nearer?'B':'C');
  // Four contiguous membrane planes with broad, low-contrast values.
  // Each wing digit shares the exact same geometry as its scalloped edge.
  const planes=[{arc:outerArc,fill:bottom?'B':'D',shade:bottom?'A':'C'},
    {arc:midArc,fill:bottom?'A':'C',shade:bottom?'R':'B'},
    {arc:innerArc,fill:bottom?'A':'B',shade:bottom?'R':'A'},
    {arc:rootArc,fill:bottom?'R':'A',shade:bottom?'I':'R'}];
  for(const {arc,fill,shade} of planes){
   wing(side,[wrist,...arc],fill);
   // A soft clustered fold along the finger, integrated into the membrane
   // instead of a bright line cutting the full panel into two flat shapes.
   const a=arc[0],b=arc.at(-1),m=arc[2],low=lerp2(wrist,b,.80);
   wing(side,[wrist,lerp2(wrist,b,.43),low,lerp2(m,low,.60),lerp2(wrist,m,.34)],shade);
  }
  wing(side,[shoulder,elbow,wrist,[w*.43,-1.5],[w*.25,2.8],base],bottom?'A':'B');
  wing(side,[shoulder,elbow,[w*.43,-5.5],[w*.30,-2],base],bottom?'G':'H');
  // Trace the true outer silhouette once, all the ink warm and restrained.
  // Color/geometry on the rest of the dragon is deliberately untouched.
  for(let i=0;i<contour.length;i++)line(wp(side,...contour[i]),wp(side,...contour[(i+1)%contour.length]),'I',.78);
  const rib=(target,curve)=>{const a=wp(side,...wrist),v=wp(side,...curve),b=wp(side,...target);line(a,v,bottom?'R':'A',.83);line(v,b,bottom?'R':'A',.56);};
  for(const target of [outer,middle,inner]){const mid=lerp2(wrist,target,.52);mid[1]-=.75;rib(target,mid);}
  // Forearm narrows at each joint. No white/cyan frame around the wing.
  line(wp(side,...shoulder),wp(side,...elbow),'I',1.62);
  line(wp(side,...shoulder),wp(side,...elbow),bottom?'G':'H',1.00);
  line(wp(side,...elbow),wp(side,...wrist),'I',1.43);
  line(wp(side,...elbow),wp(side,...wrist),bottom?'G':'H',.83);
  line(wp(side,...wrist),wp(side,...bow),bottom?'G':'S',.75);
  line(wp(side,...bow),wp(side,...tip),bottom?'A':'C',.54);
  const thumb=wp(side,w*.59,-11.4+lead*.72);line(wp(side,...wrist),thumb,bottom?'G':'H',.75);
  if(type==='boss'){
   // Arcane wing-bend harness is part of the same deforming wing skeleton.
   const wx=w*.60,wy=-8+lead,at=(dx,dy,dz=0)=>{const a=wp(side,wx+dx,wy+dy);a[2]+=dz;return a};
   for(const dy of [-2,2]){line(at(-2.1,dy,.1),at(2.1,dy,.1),'s',1.4);line(at(-1.7,dy,.7),at(1.7,dy,.7),'g',.6);}
   poly([at(-2,-4,.9),at(2,-4,.9),at(2.5,4,.9),at(-2.5,4,.9)],'i');
   poly([at(-1.3,-3,1.5),at(1.3,-3,1.5),at(1.75,3.4,1.5),at(-1.75,3.4,1.5)],bottom?'s':'g');
   line(at(0,2,2),at(0,-5,2),'z',2.2);line(at(0,-2,2.2),at(0,-5,2.2),'j',1.1);
   line(at(-.9,-5,2.2),at(.9,-5,2.2),'u',1.1);
  }
 }
 // Tail ribbon is a connected tapered solid, not detached decorative fins.
 // Base and tip react at different phases; a bank leaves the bulb and
 // flexible tip slightly behind the dragon before they catch up.
 const L=Math.min(l+10-(type==='scout'?2:0),27.2),tailNodes=[];
 for(let i=0;i<=8;i++){
  const u=i/8,y=4+(L-4)*u,turn=-si*.9*u*u;
  const x=(tailPose*.95*Math.sin(u*Math.PI*.85)+tailLag*1.35*u*u+turn*2.4)*u;
  tailNodes.push({x,y,z:.7*Math.sin(u*Math.PI),w:Math.max(.50,b*.65*(1-u)**.92+.32)});
 }
 function ribbon(nodes,shrink=0){const a=nodes.map((p,i)=>{const prev=nodes[Math.max(0,i-1)],next=nodes[Math.min(nodes.length-1,i+1)],len=Math.hypot(next.x-prev.x,next.y-prev.y)||1;return [p.x+(next.y-prev.y)/len*Math.max(.18,p.w-shrink),p.y-(next.x-prev.x)/len*Math.max(.18,p.w-shrink),p.z];});const d=nodes.map((p,i)=>{const prev=nodes[Math.max(0,i-1)],next=nodes[Math.min(nodes.length-1,i+1)],len=Math.hypot(next.x-prev.x,next.y-prev.y)||1;return [p.x-(next.y-prev.y)/len*Math.max(.18,p.w-shrink),p.y+(next.x-prev.x)/len*Math.max(.18,p.w-shrink),p.z];});return a.concat(d.reverse());}
 function drawTail(){
  poly(ribbon(tailNodes),'i');poly(ribbon(tailNodes,.55),bottom?'d':'m');
  for(let i=1;i<tailNodes.length;i++){const p=tailNodes[i-1],q=tailNodes[i];line([p.x-p.w*.30,p.y,p.z+.5],[q.x-q.w*.30,q.y,q.z+.5],bottom?'m':'h',.64);}
  for(const i of [2,4,6]){const p=tailNodes[i];if(type==='boss'||type==='bomber')poly([[p.x-.7,p.y,p.z+.4],[p.x+.25,p.y-1.5,p.z+2.2],[p.x+1,p.y+1.3,p.z+.4]],'c');else line([p.x-p.w*.55,p.y,p.z+.5],[p.x+p.w*.6,p.y+.4,p.z+.5],bottom?'d':'h',.58);}
  const p=tailNodes.at(-1),w=type==='boss'?3.4:type==='bomber'?2.8:2.1;
  const at=(x,y,z=0)=>[p.x+x,p.y+y,p.z+z],tip=spec.tip;
  const tipPoly=pts=>poly(pts.map(q=>at(...q)),'i');
  const inset=pts=>poly(pts.map(q=>at(...q)),bottom?'d':'h');
  if(tip==='fork'){tipPoly([[-1,-1],[-w,2],[-w,4],[0,2],[w,4],[w,2],[1,-1]]);inset([[-.6,0],[-w*.6,2.7],[0,1.7],[w*.6,2.7],[.6,0]]);}
  else if(tip==='club'){tipPoly([[-1,-1],[-w,0],[-w-.6,2],[-w*.65,3.3],[0,4.4],[w,2.7],[w,0],[1,-1]]);inset([[-.8,0],[-w*.65,.6],[-w*.65,2],[0,3.2],[w*.65,1.7],[w*.5,.2]]);line(at(-w*.45,.4),at(-w-1,-.6),'e',.65);line(at(w*.55,1.3),at(w+1,2.5),'e',.65);}
  else if(tip==='crown'){tipPoly([[-1,-1],[-w,0],[-w,2],[-w*.46,1.8],[0,4],[w*.45,1.8],[w,2],[w,0],[1,-1]]);inset([[-w*.64,.4],[0,0],[w*.64,.4],[0,3]]);}
  else if(tip==='barb'){tipPoly([[-.8,-1],[-w*.6,1],[0,3],[w*.65,1],[.8,-1]]);line(at(0,0),at(0,2),'c',.65);}
  else if(tip==='blade'){tipPoly([[-1,-1],[-w,1],[-w*.3,3],[0,4],[w*.3,3],[w,1],[1,-1]]);inset([[-w*.5,1],[0,0],[w*.5,1],[0,3]]);}
  else {tipPoly([[-.8,-1],[-w,0],[-w*.82,2],[0,4],[w*.82,2],[w,0],[.8,-1]]);inset([[-w*.62,.6],[0,-.1],[w*.62,.6],[0,3]]);}
 }
 const far=si>=0?-1:1,near=-far;
 drawWing(far);drawTail();
 // Far legs folded along ribs; broad shoulders and hip volume make a real
 // animal body even when seen edge-on, instead of a flat aircraft fuselage.
 function leg(side){
  for(const [y,dy]of [[-3,-1],[4,1]]){
   const a=[side*b*.62,y,.4],k=[side*(b+1.3),y+dy*1.1,-.4],foot=[side*(b+1.75),y+dy*3,-.7];
   line(a,k,'i',1.9);line(k,foot,'i',1.5);line(a,k,bottom?'m':'h',1.05);line(k,foot,bottom?'m':'d',.9);
   for(const t of [-.38,.38])line([foot[0]+side*t,foot[1],foot[2]],[foot[0]+side*t,foot[1]+dy*.9,foot[2]],'e',.55);
  }
 }
 leg(far);
 // Volumetric side/underside profiles. The depth of neck and belly remains
 // visible during a quarter roll. Distinct dorsal and ventral palettes.
 const side=near*b*.61;
 poly([[side,-7,1.5],[side,-10,1.2],[side,-l+3,1],[side,-l+1,.1],[side,-l+4,-1.8],[side,-8,-2.5],[side,0,-3.0],[side,7,-.8],[side,5,1.7]],'i');
 poly([[side,-6,1.5],[side,-l+4,.8],[side,-l+3,-.4],[side,-7,-1.65],[side,0,-2.15],[side,5,-.6],[side,4,1.4]],bottom?'m':'d');
 const top=[[-b*.56,-l+4],[-b*.34,-l+1],[b*.34,-l+1],[b*.56,-l+4],[b*.72,-8],[b*1.04,-4],[b*1.04,1],[b*.74,5],[b*.37,7],[-b*.37,7],[-b*.74,5],[-b*1.04,1],[-b*1.04,-4],[-b*.72,-8]];
 const bodyLayer=bottom?-1.25:torsoZ;
 poly(top.map(([x,y])=>[x,y,bodyLayer]),'i');
 poly(top.map(([x,y])=>[x*.78,y*.94,bodyLayer+.35]),bottom?'m':'m');
 poly([[-b*.34,-l+4,bodyLayer+.7],[-b*.21,-9,bodyLayer+.9],[-b*.57,-4,bodyLayer+1],[-b*.45,1,bodyLayer+.7],[0,5,bodyLayer+.4],[b*.42,1,bodyLayer+.7],[b*.44,-4,bodyLayer+1],[b*.23,-9,bodyLayer+.9],[0,-l+4,bodyLayer+.7]],bottom?'v':'h');
 // Dorsal plates and neck scales are clustered pixels, not a noisy texture.
 for(const y of [-8,-5,0,4]){const q=b*(y<-5?.39:.54);line([-q,y,bodyLayer+.5],[q,y+.3,bodyLayer+.5],bottom?'h':'m',.65);}
 if(!bottom)for(const y of [-7,-3,1,5])poly([[-.55,y+.6,bodyLayer+1],[0,y-1.5,bodyLayer+2.2],[.65,y+.6,bodyLayer+1],[0,y+1.2,bodyLayer+1]],'c');
 leg(near);
 // Horned jaw, brow and muzzle. The lower jaw splays forward/down while
 // emitting a real shot, exposing dark cavity, teeth, and ember light.
 const h=b*.72+1.05,headZ=bottom?-.7:1.6,open=[0,1,.48][mouth]||0;
 const head=[[-h*.80,-l+2],[-h*.68,-l],[-h*.47,-l-1.2],[h*.47,-l-1.2],[h*.68,-l],[h*.80,-l+2],[h*.53,-l+4],[0,-l+4.7],[-h*.53,-l+4]];
 if(open>0){
  poly([[-h*.68,-l+.6,headZ-.4],[-h*.56,-l-2-open*2.4,headZ-1.2-open],[0,-l-3-open*2.7,headZ-1.6],[h*.56,-l-2-open*2.4,headZ-1.2-open],[h*.68,-l+.6,headZ-.4]],'i');
  poly([[-h*.46,-l-.5,headZ-.3],[-h*.36,-l-2-open*1.75,headZ-1.4],[0,-l-2.6-open*1.6,headZ-1.3],[h*.36,-l-2-open*1.75,headZ-1.4],[h*.46,-l-.5,headZ-.3]],'a');
  line([-h*.45,-l-1.4,headZ],[0,-l-2.2-open*1.2,headZ-.4],'f',.7);line([0,-l-1.4,headZ],[0,-l-2.35-open*1.1,headZ-.4],'u',.9);
  for(const k of [-1,1])line([k*h*.40,-l-1.3,headZ],[k*h*.31,-l-2-open*.9,headZ-.55],'e',.60);
 }
 poly(head.map(([x,y])=>[x,y,headZ+1]),'i');
 poly(head.map(([x,y])=>[x*.72,-l+(y+l)*.76,headZ+1.4]),bottom?'m':'h');
 line([-h*.35,-l-.35,headZ+1.5],[h*.35,-l-.35,headZ+1.5],'c',.75);
 for(const side of [-1,1]){
  const hornBase=[side*h*.56,-l+2.5,headZ+1.2],hornTip=[side*(h*.95+1),-l+1,headZ+2.0];
  poly([hornBase,hornTip,[side*h*.80,-l+4,headZ+1.0]],'i');line(hornBase,hornTip,'e',.75);
  line([side*h*.52,-l+.4,headZ+1.5],[side*h*.44,-l+1.35,headZ+1.5],'d',.8);
  line([side*h*.57,-l+2,headZ+1.6],[side*h*.43,-l+2.2,headZ+1.6],'e',.8);
 }
 // Splayed near wing covers its own shoulder at strong roll only. A normal
 // soaring dragon keeps the clean rider/neck silhouette above both wings.
 drawWing(near);
 // Repaint the near shoulder root subtly over the arm attachment.
 line([near*b*.62,-4,bodyLayer+.55],[near*b*.50,0,bodyLayer+.55],bottom?'m':'h',1.2);
 if(spec.rider&&co>-.18){
  const lean=clamp(-si*1.6+tailPose*.10,-1.8,1.8),seatZ=2.2,headR=type==='boss'?1.5:1.25;
  // Bridle encircles the muzzle base. Two separate reins lead from the
  // rider's clenched hands; head, shoulders and arms lean as one assembly.
  line([-h*.45,-l+2.9,headZ+1.65],[h*.45,-l+2.9,headZ+1.65],'s',.85);
  for(const k of [-1,1]){
   const hand=[lean*.63+k*.95,-3.35,4.5],bit=[k*h*.46,-l+3,headZ+1.65],elbow=[lean+k*1.9,-1.2,4.7];
   line(bit,hand,'s',.68);line(bit,hand,'t',.35);
   line([lean+k*.86,.3,4.6],elbow,'i',1.65);line(elbow,hand,'k',1.15);line(hand,[hand[0]*.95,hand[1]-.4,hand[2]],'q',.8);
  }
  poly([[-b*.73,-.3,seatZ],[b*.73,-.3,seatZ],[b*.82,4.6,seatZ],[-b*.82,4.6,seatZ]],'s');
  poly([[-b*.64,.15,seatZ+.3],[b*.64,.15,seatZ+.3],[b*.7,4.1,seatZ+.3],[-b*.7,4.1,seatZ+.3]],'g');
  for(const k of [-1,1]){
   const knee=[lean*.45+k*(b*.73),2.25,2.45],foot=[lean*.35+k*(b*.87),4.35,1.5];
   line([lean+k*.88,.75,4.0],knee,'i',1.65);line([lean+k*.88,.75,4.0],knee,'k',1);line(knee,foot,'s',1.3);line(foot,[foot[0]-k*.3,foot[1]+.65,foot[2]],'t',.8);
  }
  const torso=[[lean-1.6,-1.6,4.5],[lean+1.6,-1.6,4.5],[lean+1.25,1.1,4.5],[lean+.8,2,4.3],[lean-.8,2,4.3],[lean-1.25,1.1,4.5]];
  poly(torso,'i');poly(torso.map(([x,y,z])=>[lean+(x-lean)*.65,y*.8,z+.45]),type==='player'?'k':'r');
  line([lean-.8,-1.4,5.1],[lean+.7,-1.1,5.1],'j',.78);
  const cx=lean*1.15,cy=-3.1+(spanPose<0?-.35:.1),z=6;
  poly([[cx-headR,cy-.65,z],[cx-.9,cy-1.65,z],[cx+.9,cy-1.65,z],[cx+headR,cy-.65,z],[cx+.84,cy+.9,z],[cx-.84,cy+.9,z]],'i');
  poly([[cx-.85,cy-.5,z+.5],[cx-.55,cy-1.1,z+.5],[cx+.55,cy-1.1,z+.5],[cx+.85,cy-.5,z+.5],[cx+.62,cy+.45,z+.5],[cx-.62,cy+.45,z+.5]],'q');
  line([cx-headR*.61,cy-.9,z+.7],[cx+headR*.61,cy-.9,z+.7],type==='player'?'j':'g',.8);
  line([cx-.5,cy+.3,z+.7],[cx+.5,cy+.3,z+.7],'s',.55);
  if(type!=='boss'){
   // One hand holds the reins, the other raises a small fantasy wand.
   const hand=[lean*.62+2.2,-1.6,5.0],tip=[lean*.62+2.8,-6.0,5.1];
   line([lean+1.0,.3,4.6],hand,'i',1.7);line([lean+1.0,.3,4.6],hand,'k',1.05);
   line(hand,tip,'i',1.5);line(hand,tip,'g',.95);line(hand,[hand[0],hand[1],hand[2]+.2],'q',1.0);
   line([tip[0]-.45,tip[1],tip[2]+.1],[tip[0]+.45,tip[1],tip[2]+.1],'j',1.35);
  }
 }
 return compilePixelRecipe({width:grid,height:grid,x:-half*res,y:-half*res,palette,rows:rows.map(r=>r.join(''))});
}

export function skyDragonRecipe(type,bank=0,roll=false,dir=1,progress=0,face=-1,flap=0,flash=false,res=1,span=0,tailPose=0,tailLag=0,mouth=0,variant=1){
 const p=clamp(progress,0,1),eased=p*.68+p*p*(3-2*p)*.32;
 const angle=roll?Math.round(eased*32)*Math.PI/16*Math.sign(dir||1):Math.round(clamp(bank,-1,1)*6)*Math.PI/33;
 const spanPose=Math.round(clamp(span,-1,1)*2)/2,f=clamp(flap|0,0,beatAngles.length-1),tail=clamp(Math.round(tailPose),-2,2),lag=clamp(Math.round(tailLag),-2,2),jaw=clamp(mouth|0,0,2);
 const key=[type,Math.round(angle*1000),face,f,Number(flash),res,spanPose,tail,lag,jaw,Number(roll),variant].join(':');
 let recipe=cache.get(key);
 if(!recipe){if(cache.size>=400)cache.delete(cache.keys().next().value);recipe=buildPose(type,angle,face,f,flash,res,spanPose,tail,lag,jaw,roll,variant);cache.set(key,recipe);}
 else{cache.delete(key);cache.set(key,recipe);}
 return recipe;
}
export function skyDragonMotion(type,t,bank=0,roll=false,progress=0,breathAge=-1){
 const period=type==='boss'?3.9:type==='scout'?2.8:type==='interceptor'?2.9:3.4;
 const phase=((t+(type==='boss'?.5:0))%period+period)%period;
 const stroke=phase<.78?Math.min(8,Math.floor(phase/.087)):0;
 const tail=clamp(Math.round(Math.sin(t*2.1)*1.6-bank*.6),-2,2);
 const lag=clamp(Math.round(Math.sin(t*2.1-.8)*1.7-bank*.85+(roll?Math.sin(progress*TAU-1.1)*1.1:0)),-2,2);
 const opening=type==='player'?.075:.11,closing=type==='player'?.117:.19;
 const mouth=breathAge>=0&&breathAge<opening?1:breathAge>=opening&&breathAge<closing?2:0;
 return {stroke,tail,lag,mouth};
}
export function paintNativeSkyDragon(c,type,x,y,t,flash=false,roll=false,dir=1,scale=1,bank=0,progress=0,span=0,breathAge=-1,variant=1){
 const face=type==='player'?1:-1,res=scale>=2?2:1,motion=skyDragonMotion(type,t,bank,roll,progress,breathAge);
 const recipe=skyDragonRecipe(type,bank,roll,dir,progress,face,motion.stroke,flash,res,span,motion.tail,motion.lag,motion.mouth,variant);c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.scale(scale/res,scale/res);drawPixelRecipe(c,skyTintRecipe(c,recipe,flash),0,0,0);c.restore();
}
