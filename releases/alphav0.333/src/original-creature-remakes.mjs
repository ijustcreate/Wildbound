// Original Wildbound articulated pixel art. No donor model, texture, or clip is included.
import {facingIndex,poseAt,projectPoint} from './player-motion.mjs';
const J=(parent,x,y,z)=>({parent,position:[x,y,z]});
const kinds=['archangel','krampus','mindflayer'];
const name={archangel:'Archangel / winged guardian',krampus:'Krampus / horned winter demon',mindflayer:'Mind Flayer / abyssal seer'};
const palettes={
 archangel:{outline:'#242737',shadow:'#353c49',cloth:'#27495b',clothLight:'#4e8190',bone:'#a79469',gold:'#a66b36',goldLight:'#e8b96c',ivory:'#f3e0b6',white:'#fff3d6',dark:'#172433',wingShade:'#467384',wing:'#a9dfe2',wingCore:'#f0ffff',gem:'#84d4d0'},
 krampus:{outline:'#221e25',shadow:'#32272a',fur:'#413134',furMid:'#69504a',furLight:'#996956',mask:'#7f3c36',maskLight:'#d28658',hornShade:'#70544a',horn:'#c7a67c',hornLight:'#e6cf9d',mouth:'#291b25',teeth:'#f2d3aa',tongue:'#c34d57',eye:'#ffd27b',leather:'#44303b',brass:'#b08043',brassLight:'#ecc479'},
 mindflayer:{outline:'#201c32',shadow:'#292439',robe:'#41354e',robeLight:'#755578',inner:'#382943',trim:'#a88a8b',metal:'#564764',metalLight:'#a395b2',skinShade:'#4d3c73',skin:'#8262a8',skinLight:'#af90d0',skinGlint:'#dcc0eb',eye:'#eee9d7',magic:'#8fe5d8',magicShade:'#5679ad'}
};
function baseJoints(kind){
 const a=kind==='archangel',k=kind==='krampus',z=a?7:0,wide=k?8:a?6.8:5.3;
 const chest=k?25:24,head=k?33:a?35:35,pelvis=k?13:14;
 let j={root:J('',0,0,0),pelvis:J('root',0,k?-1:0,pelvis+z),chest:J('pelvis',0,k?1:0,chest+z),neck:J('chest',0,k?2:0,head-5+z),head:J('neck',0,k?4:1,head+z)};
 for(const [s,n] of [['L',-1],['R',1]])Object.assign(j,{['shoulder'+s]:J('chest',n*wide,0,chest+z),['elbow'+s]:J('shoulder'+s,n*(wide+3),1,chest-8+z),['hand'+s]:J('elbow'+s,n*(wide+4),3,pelvis+z),['hip'+s]:J('pelvis',n*(k?4.5:3.5),0,pelvis+z),['knee'+s]:J('hip'+s,n*(k?5:3.5),k?-2:a?0:1,7+z),['foot'+s]:J('knee'+s,n*(k?5.5:4),k?3:a?2:.2,z+1)});
 if(a){
  for(const [s,n] of [['L',-1],['R',1]]){
   j['wingRoot'+s]=J('chest',n*5,-4,30+z);
   for(let i=0;i<3;i++){
    j['wingMid'+s+i]=J('wingRoot'+s,n*(12+i*2),-6-i*2.1,36+z-i*5);
    j['wingTip'+s+i]=J('wingMid'+s+i,n*(27-i*4),-17-i*5,30+z-i*9);
   }
  }
  j.swordTip=J('handR',11,4,1+z);j.tabard=J('pelvis',0,5,5+z);j.mantle=J('chest',0,-7,9+z);
 }else if(k){
  for(const [s,n] of [['L',-1],['R',1]]){
   j['hornRoot'+s]=J('head',n*4,0,head+5);
   j['hornMid'+s]=J('hornRoot'+s,n*9,-2,head+13);
   j['hornTip'+s]=J('hornMid'+s,n*15,1,head+9);
  }
  j.whipMid=J('handR',15,2,9);j.whipTip=J('whipMid',7,-11,5);j.tongue=J('head',0,11,head-8);j.basket=J('chest',0,-7,21);j.tail=J('pelvis',0,-10,8);
 }else{
  for(let i=0;i<4;i++){
   let x=(i-1.5)*2.8;
   j['tendrilRoot'+i]=J('head',x,5,head-3);
   j['tendrilMid'+i]=J('tendrilRoot'+i,x*1.42,8,head-9-(i%2)*2);
   j['tendrilTip'+i]=J('tendrilMid'+i,x*(i===0||i===3?2.55:1.7),10+(i%2)*2,head-15-(i%2)*4);
  }
  j.collarL=J('chest',-10,-4,head);j.collarR=J('chest',10,-4,head);j.robeHem=J('pelvis',0,-2,2);
 }
 return j;
}
const loops=new Set(['idle','walk','run','fly','hover','move']);
const clipsByKind={archangel:['idle','fly','hover','walk','run','move','windup','strike','attack','recover','hurt','death'],krampus:['idle','walk','run','move','windup','strike','attack','slash','recover','hurt','death'],mindflayer:['idle','walk','run','move','windup','mindblast','special','cast','attack','recover','hurt','death']};
function keys(kind,joints,action){
 const flying=kind==='archangel',beast=kind==='krampus',cast=!flying&&!beast,loop=loops.has(action),attack=['strike','attack','slash','mindblast','special','cast'].includes(action);
 return Array.from({length:8},(_,frame)=>{
  const f=frame/7,q=frame*Math.PI/4,w=Math.sin(q),stride=action==='run'?1.3:1,loc=loop&&action!=='idle'&&action!=='hover',d=Object.fromEntries(Object.keys(joints).map(n=>[n,[0,0,0]]));
  const add=(n,x=0,y=0,z=0)=>{if(d[n]){d[n][0]+=x;d[n][1]+=y;d[n][2]+=z;}};
  const all=(test,x,y,z)=>Object.keys(d).filter(test).forEach(n=>add(n,x,y,z));
  if(flying){const lift=Math.sin(q)*1.35+(loc?1.5:0);all(n=>n!=='root',0,0,lift);
   for(const [s,n] of [['L',-1],['R',1]])for(let i=0;i<3;i++){
    const w1=Math.sin(q-i*.55),fold=action==='windup'?f:attack?Math.sin(f*Math.PI):0;
    add('wingMid'+s+i,n*(.9*w1+3*fold),-w1*2,2.0*w1+fold*1.5);add('wingTip'+s+i,n*(2*w1+6*fold),-w1*3.5,3.2*w1+fold*2);
   }
   for(const [s,n]of [['L',-1],['R',1]]){add('knee'+s,0,-1-loc*1.2,0);add('foot'+s,0,-2+n*w*.55,1);}
   add('tabard',w*.5,-w*1.2,0);add('mantle',w*1.1,-w*2,0);
  }else{
   const bob=loc?Math.abs(w)*.9:Math.sin(q)*.45;
   all(n=>!/^root|^foot/.test(n),loc?Math.sin(q)*.35:0,0,bob);
   if(loc)for(const [s,n] of [['L',-1],['R',1]]){
    const v=w*n*stride;
    if(beast){
      const phase=(frame+(s==='L'?4:0))/8%1,lift=phase<.5?0:Math.sin((phase-.5)*2*Math.PI)*2.8*stride;
      const travel=(phase<.5?1-4*phase:-1+4*(phase-.5))*4.3*stride;
      add('foot'+s,0,travel,lift);add('knee'+s,0,travel*.47-1,lift*.57);
    }else{add('foot'+s,0,v*4.5,Math.max(0,-w*n)*2.5*stride);add('knee'+s,0,v*2.2,Math.max(0,-w*n));}
    add('elbow'+s,0,-v*2,0);add('hand'+s,0,-v*3,0);
   }
   if(beast){add('tail',w*1.8,-Math.abs(w),0);add('whipMid',w*1.5,-w*2,0);add('whipTip',w*3,-w*2.5,0);add('tongue',w*.5,w*.5,Math.sin(q)*.6);}
   if(cast){add('robeHem',w*.9,-w*1.6,0);for(let i=0;i<4;i++){const v=Math.sin(q-i*.85);add('tendrilMid'+i,v*.9,v*.5,0);add('tendrilTip'+i,v*2.2,v*1.1,Math.cos(q-i)*1.4);}}
  }
  if(action==='windup'||attack){
   // The strike clip includes both anticipation and the contact. The existing
   // combat timers drive poseTime 0..0.38..1, so contact lands just after halfway.
   const prep=action==='windup'?f:Math.max(0,1-Math.abs(f-.27)/.31),hit=attack?Math.max(0,1-Math.abs(f-.61)/.32):0;
   if(flying){
    add('elbowR',-prep*2,-prep*4+hit*5,prep*8+hit*5);add('handR',-prep*2-hit*8,-prep*5+hit*14,prep*13+hit*8);add('swordTip',-prep*2-hit*13,-prep*7+hit*25,prep*37+hit*24);
    add('chest',0,hit*3,hit*1);add('head',0,hit*2,0);add('handL',0,prep*3,prep*5);
   }else if(beast){
    add('elbowR',prep*2,-prep*4+hit*5,prep*6+hit*5);add('handR',prep*1-hit*2,-prep*7+hit*12,prep*10+hit*4);add('whipMid',prep*4-hit*6,-prep*13+hit*20,prep*15+hit*7);add('whipTip',prep*13-hit*10,-prep*16+hit*37,prep*22+hit*6);
    add('chest',0,hit*6,-prep*1+hit*2);add('head',0,hit*3,hit*1);add('tongue',0,hit*2,-hit);
   }else{
    for(const [s,n]of [['L',-1],['R',1]]){add('elbow'+s,n*(prep*2+hit),prep*2+hit*2,prep*5+hit*4);add('hand'+s,n*(prep*4+hit*3),prep*4+hit*8,prep*10+hit*7);}
    add('head',0,hit*3,prep*1+hit*1);for(let i=0;i<4;i++){const sign=i<2?-1:1;add('tendrilMid'+i,sign*hit*1.5,hit*2,prep*1);add('tendrilTip'+i,sign*(prep*2+hit*5),prep*1+hit*6,prep*4+hit*1.5);}
   }
  }
  if(action==='recover'){const v=(1-f)*Math.sin((1-f)*Math.PI/2);add('head',0,2*v,-v);add('chest',0,2*v,-v);add('handR',0,4*v,3*v);if(flying)add('swordTip',0,7*v,6*v);if(beast){add('whipMid',0,5*v,2*v);add('whipTip',0,11*v,2*v);}if(cast){for(const [side,n]of [['L',-1],['R',1]]){add('elbow'+side,n*2*v,2*v,4*v);add('hand'+side,n*3*v,8*v,7*v);}for(let i=0;i<4;i++){const sign=i<2?-1:1;add('tendrilTip'+i,sign*5*v,6*v,1.5*v);}}}
  if(action==='hurt'){const v=Math.sin(f*Math.PI);all(n=>!/^root|^foot/.test(n),v*1.2,-v*3,-v*2);}
  if(action==='death'){
   // Collapse backwards toward a stable ground contact; no hovering corpse.
   for(const [n,j]of Object.entries(joints)){if(n==='root')continue;const z=j.position[2],x=j.position[0];add(n,Math.sign(x||1)*f*Math.min(3,Math.abs(x)*.25),-f*z*.62,-f*Math.max(0,z-2));}
  }
  return {frame,joints:d};
 });
}
function makeModel(kind){const joints=baseJoints(kind);return {version:1,type:kind,name:name[kind],artRevision:2,animationSource:'original-wildbound-native-8-direction-rig; visual reference only',joints,palette:{...palettes[kind]},shape:{bodyWidth:kind==='krampus'?14:10,headRadius:kind==='krampus'?7:6,limbWidth:4,wingSpan:kind==='archangel'?58:0},visibility:{},clips:Object.fromEntries(clipsByKind[kind].map(action=>[action,{fps:action==='run'?14:action==='idle'?7:10,length:8,loop:loops.has(action),keys:keys(kind,joints,action)}]))};}
const MODELS=Object.fromEntries(kinds.map(k=>[k,makeModel(k)]));
const plus=(a,x=0,y=0,z=0)=>[a[0]+x,a[1]+y,a[2]+z];
const mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const xy=(p,d)=>projectPoint(p,d);
// Pixel scan conversion: all artwork fills native integer cells, not scaled antialiased polygons.
function poly(c,points,color){if(points.length<3||!color)return;const q=points.map(p=>({x:Math.round(p.x),y:Math.round(p.y)}));let lo=Math.min(...q.map(p=>p.y)),hi=Math.max(...q.map(p=>p.y));c.fillStyle=color;for(let y=lo;y<hi;y++){const xs=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if((a.y<=y+.5&&b.y>y+.5)||(b.y<=y+.5&&a.y>y+.5))xs.push(a.x+(b.x-a.x)*(y+.5-a.y)/(b.y-a.y));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const x0=Math.ceil(xs[i]-.5),x1=Math.ceil(xs[i+1]-.5);if(x1>x0)c.fillRect(x0,y,x1-x0,1);}}}
function dot(c,p,color,w=1,h=1){c.fillStyle=color;c.fillRect(Math.round(p.x-w/2),Math.round(p.y-h/2),w,h);}
function line(c,a,b,width,color){const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,rx=dy/n*width/2,ry=-dx/n*width/2;poly(c,[{x:a.x+rx,y:a.y+ry},{x:b.x+rx,y:b.y+ry},{x:b.x-rx,y:b.y-ry},{x:a.x-rx,y:a.y-ry}],color);dot(c,b,color,Math.max(1,Math.round(width)),Math.max(1,Math.round(width)));}
function taper(c,pts,widths,color,edge){
 const left=[],right=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,r=widths[i]/2;left.push({x:pts[i].x+dy/n*r,y:pts[i].y-dx/n*r});right.push({x:pts[i].x-dy/n*r,y:pts[i].y+dx/n*r});}
 if(edge){line(c,pts[0],pts[1],widths[0]+1.6,edge);for(let i=1;i<pts.length;i++)line(c,pts[i-1],pts[i],Math.max(1,(widths[i-1]+widths[i])/2+1),edge);}
 poly(c,[...left,...right.reverse()],color);
}
// Contiguous tapered silhouette, including round/beveled ends. Unlike the
// legacy line caps this never adds square isolated black dots at each joint.
function softTaper(c,pts,widths,fill,edge=null,extra=0){
 if(pts.length<2)return;
 const shape=delta=>{
  const left=[],right=[];
  for(let i=0;i<pts.length;i++){
   const prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)],dx=next.x-prev.x,dy=next.y-prev.y,len=Math.hypot(dx,dy)||1;
   const r=Math.max(.28,widths[i]/2+delta);
   left.push({x:pts[i].x+dy/len*r,y:pts[i].y-dx/len*r});
   right.push({x:pts[i].x-dy/len*r,y:pts[i].y+dx/len*r});
  }
  const start=pts[0],end=pts.at(-1),a=pts[1],b=pts.at(-2),l=Math.hypot(a.x-start.x,a.y-start.y)||1,k=Math.hypot(end.x-b.x,end.y-b.y)||1;
  const r0=Math.max(.28,widths[0]/2+delta),r1=Math.max(.28,widths.at(-1)/2+delta);
  return [{x:start.x-(a.x-start.x)/l*r0*.55,y:start.y-(a.y-start.y)/l*r0*.55},...left,{x:end.x+(end.x-b.x)/k*r1*.55,y:end.y+(end.y-b.y)/k*r1*.55},...right.reverse()];
 };
 if(edge)poly(c,shape(.65+extra),edge);
 if(fill)poly(c,shape(extra),fill);
}
function curve(a,b,d){return Array.from({length:7},(_,i)=>{const t=i/6,u=1-t;return [0,1,2].map(k=>u*u*a[k]+2*u*t*b[k]+t*t*d[k]);});}
function ribbon(c,a,b,d,dir,widths,fill,shade,light){const q=curve(a,b,d).map(v=>xy(v,dir));taper(c,q,widths,fill,shade);const core=q.slice(0,-1).map((v,i)=>({x:v.x,y:v.y-(i<3?.7:0)}));taper(c,core,widths.slice(0,-1).map(w=>Math.max(.6,w*.34)),light);}
function ring(center,rx,ry,dz,n=8){return Array.from({length:n},(_,i)=>{const a=(i/n)*Math.PI*2;return plus(center,rx*Math.cos(a),ry*Math.sin(a),dz);});}
function mesh(c,center,layers,dir,ramp,edge){
 const rings=layers.map(([z,rx,ry])=>ring(center,rx,ry,z)),faces=[];const n=8;
 for(let y=0;y<rings.length-1;y++)for(let i=0;i<n;i++){
  const j=(i+1)%n,a=(i+.5)/n*Math.PI*2,normal=[Math.cos(a),Math.sin(a),0],angle=dir*Math.PI/4,visible=normal[0]*Math.sin(angle)+normal[1]*Math.cos(angle);
  if(visible<-.08)continue;const v=[rings[y][i],rings[y][j],rings[y+1][j],rings[y+1][i]],depth=v.reduce((s,u)=>s+xy(u,dir).depth+u[2]*.46,0)/4;
  // Fixed world lighting and face-specific ramp, brighter upper surfaces.
  const bright=normal[0]*-.48+normal[1]*.65,shade=Math.max(0,Math.min(ramp.length-1,Math.round((bright+.8)*.65*(ramp.length-1)+(y===rings.length-2?.45:0))));
  faces.push({v,depth,color:ramp[shade]});
 }
 const top=rings.at(-1);faces.push({v:top,depth:top.reduce((s,u)=>s+xy(u,dir).depth+u[2]*.46,0)/n,color:ramp.at(-1)});
 // Raster silhouette on the native grid, with a restrained dark outline.
 const all=rings.flat().map(v=>xy(v,dir)),hull=convexHull(all);poly(c,hull.map(v=>({x:v.x+(v.x>=xy(center,dir).x?.7:-.7),y:v.y+(v.y>=xy(center,dir).y?.7:-.7)})),edge);
 for(const face of faces.sort((a,b)=>a.depth-b.depth))poly(c,face.v.map(v=>xy(v,dir)),face.color);
}
function convexHull(pts){const a=[...pts].sort((a,b)=>a.x-b.x||a.y-b.y);const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),lo=[],hi=[];for(const p of a){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}for(const p of a.slice().reverse()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p);}return [...lo.slice(0,-1),...hi.slice(0,-1)];}
function plate(c,a,b,d,side,pal,wide=5){const p=xy(a,d),q=xy(b,d);line(c,p,q,wide+2,pal.outline);line(c,p,q,wide,pal.gold||pal.fur||pal.metal);const left={x:p.x-1,y:p.y-1},end={x:q.x-1,y:q.y-1};line(c,left,end,Math.max(1,wide*.38),pal.goldLight||pal.furMid||pal.metalLight);}
function frontPoly(c,center,coords,dir,color,yadd=0){poly(c,coords.map(([x,z,y=0])=>xy(plus(center,x,y+yadd,z),dir)),color);}
function facade(c,center,dir,front,fn){const angle=dir*Math.PI/4;if(Math.cos(angle)>.15&&front||Math.cos(angle)<-.15&&!front)fn();}
function order(d,pos,signA='L',signB='R'){return xy(pos['shoulder'+signA],d).depth<=xy(pos['shoulder'+signB],d).depth?[signA,signB]:[signB,signA];}
function bodyParts(c,a,d,p,pal,kind){
 const kr=kind==='krampus',angel=kind==='archangel';
 function leg(s){const hip=p['hip'+s],knee=p['knee'+s],foot=p['foot'+s];
  if(kr){furLimb(c,hip,knee,d,pal,7);furLimb(c,knee,foot,d,pal,6);mesh(c,foot,[[-1,3.2,4.1],[1,3.8,4],[3,2.8,2.9]],d,[pal.outline,pal.shadow,pal.leather],pal.outline);dot(c,xy(plus(foot,0,4,0),d),pal.furLight,1,1);}
  else{plate(c,hip,knee,d,0,pal,angel?5:3.7);plate(c,knee,foot,d,0,pal,angel?5.1:3.5);mesh(c,plus(foot,0,.9,0),[[-1,2.5,3.2],[1,2.9,3.6],[3,2.2,2.3]],d,angel?[pal.shadow,pal.gold,pal.goldLight]:[pal.outline,pal.shadow,pal.metal],pal.outline);}
 }
 leg('L');leg('R');
}
function furLimb(c,a,b,d,pal,width){
 const u=xy(a,d),v=xy(b,d),dx=v.x-u.x,dy=v.y-u.y,len=Math.hypot(dx,dy)||1;
 const q={x:(u.x+v.x)/2,y:(u.y+v.y)/2},nx=dy/len,ny=-dx/len;
 softTaper(c,[u,q,v],[width*.92,width,width*.70],pal.fur,pal.outline);
 softTaper(c,[{x:u.x+nx*.9,y:u.y+ny*.9},{x:q.x+nx*1.1,y:q.y+ny*1.1},{x:v.x+nx*.7,y:v.y+ny*.7}],[width*.38,width*.42,width*.24],pal.furMid);
 // Small coat tufts seated into the same limb, with rounded overlap at joints.
 for(let i=0;i<3;i++){const m=xy(mix3(a,b,(i+1)/4),d),side=i%2?-1:1;poly(c,[{x:m.x+nx*side*width*.26,y:m.y+ny*side*width*.26},{x:m.x+nx*side*width*.54,y:m.y+ny*side*width*.54+1.5},{x:m.x+nx*side*width*.20,y:m.y+ny*side*width*.20+2}],i===1?pal.furLight:pal.furMid);}
}
function angelArt(c,p,d,a,pal,mode,frame){
 const [far,near]=order(d,p),rear=d>=3&&d<=5,profile=d===2||d===6;
 const wing=s=>{
  for(let i=2;i>=0;i--){
   const anchor=plus(p.chest,s==='L'?-4.8:4.8,-3,5.5),root=mix3(anchor,p['wingRoot'+s],.75),mid=p['wingMid'+s+i],tip=p['wingTip'+s+i];
   const q=curve(root,mid,tip).map(v=>xy(v,d)),widths=[6,7.1,6.5,5.0,3.8,2.2,.7];
   // Same flowing energy-wing architecture, better mass and no black
   // contour fragments. Restrained additive-looking rim on native cells.
   c.save();c.globalAlpha*=.13;softTaper(c,q,widths,null,pal.wing,1.1);c.restore();
   softTaper(c,q,widths,pal.wing,pal.wingShade);
   softTaper(c,q.slice(0,-1),widths.slice(0,-1).map(w=>Math.max(.65,w*.43)),pal.wingCore);
  }
 };
 if(!rear){wing(far);wing(near);}
 // Trailing mantle, grounded split tabard and faceted articulated armor.
 const mantle=p.mantle,ch=p.chest,pel=p.pelvis;
 frontPoly(c,mantle,[[-8,12],[8,12],[6,-3],[0,-5],[-7,-3]],d,pal.outline,-1);
 frontPoly(c,mantle,[[-7,11],[7,11],[4,-1],[-5,-2]],d,pal.cloth,-1);
 bodyParts(c,a,d,p,pal,'archangel');
 const shoulder=s=>mesh(c,p['shoulder'+s],[[-3,4.7,4.2],[0,5.5,4.7],[3,3.8,3.8],[4,1.6,1.8]],d,[pal.shadow,pal.gold,pal.goldLight,pal.ivory],pal.outline);
 const arm=s=>{const sh=p['shoulder'+s],el=p['elbow'+s],hand=p['hand'+s];plate(c,sh,el,d,0,pal,5.7);plate(c,el,hand,d,0,{...pal,gold:pal.shadow,goldLight:pal.bone},4.5);mesh(c,hand,[[-2,2.2,2],[0,2.8,2.4],[2,1.8,1.8]],d,[pal.shadow,pal.gold,pal.ivory],pal.outline);};
 arm(far);
 mesh(c,pel,[[-3,4.8,3.1],[1,6.4,3.9],[5,4.9,3.4]],d,[pal.shadow,pal.gold,pal.goldLight],pal.outline);
 mesh(c,ch,[[-5,4.8,profile?4.3:3.3],[0,7.2,profile?5.8:4.4],[4,6,profile?5.4:4.3],[5,3.2,profile?4.2:3.2]],d,[pal.shadow,pal.gold,pal.goldLight,pal.ivory],pal.outline);
 facade(c,ch,d,true,()=>{frontPoly(c,ch,[[-5,3],[0,4],[5,3],[3,-3],[0,-5],[-3,-3]],d,pal.outline,4.4);frontPoly(c,ch,[[-4,2],[0,3],[4,2],[2,-3],[0,-4],[-2,-3]],d,pal.bone,4.8);frontPoly(c,ch,[[-3,2],[0,2.7],[3,2],[1.8,-1],[0,-2],[-1.8,-1]],d,pal.ivory,4.95);frontPoly(c,ch,[[0,3],[1.9,1],[0,-2],[-1.9,1]],d,pal.gem,5);});
 facade(c,ch,d,false,()=>{frontPoly(c,ch,[[-5,2],[0,4],[5,2],[3,-3],[-3,-3]],d,pal.cloth,-4.5);frontPoly(c,ch,[[0,3],[2,1],[0,-2],[-2,1]],d,pal.goldLight,-4.9);});
 const tab=p.tabard;frontPoly(c,tab,[[-4,9],[4,9],[4,-1],[1,-4],[0,-1],[-2,-4],[-5,-1]],d,pal.outline,1);frontPoly(c,tab,[[-3,8],[3,8],[3,0],[1,-2],[0,0],[-2,-2],[-4,0]],d,pal.clothLight,1.2);frontPoly(c,tab,[[-1,8],[1,8],[1,1],[-1,1]],d,pal.ivory,1.4);
 arm(near);shoulder(far);shoulder(near);if(rear){wing(far);wing(near);}
 mesh(c,p.head,[[-5,4,3.5],[-2,5.5,4.6],[3,5.3,4.5],[6,3.4,3.7],[7,1.4,1.7]],d,[pal.shadow,pal.bone,pal.ivory,pal.white],pal.outline);
 facade(c,p.head,d,true,()=>{frontPoly(c,p.head,[[-4,3],[0,5],[4,3],[3,-2],[0,-5],[-3,-2]],d,pal.gold,4.7);frontPoly(c,p.head,[[-3,2],[0,3.5],[3,2],[2,-2],[0,-3],[-2,-2]],d,pal.dark,5.1);frontPoly(c,p.head,[[-2,.9],[0,1.7],[2,.9],[1,0],[-1,0]],d,pal.gem,5.3);});
 // Side hood cheek ridge: face aperture remains dark and directionally obscured.
 if(d===2||d===6){const q=xy(plus(p.head,0,4,0),d);line(c,{x:q.x,y:q.y-2},{x:q.x+(d===2?-1:1),y:q.y+2},2,pal.dark);dot(c,{x:q.x,y:q.y-1},pal.gem,1,1);const rim=xy(plus(p.head,0,2.1,3),d);dot(c,rim,pal.goldLight,1,2);}
 const h=xy(p.handR,d),tip=xy(p.swordTip,d),len=Math.hypot(tip.x-h.x,tip.y-h.y)||1,dx=(tip.x-h.x)/len,dy=(tip.y-h.y)/len,base={x:h.x+dx*2,y:h.y+dy*2};
 line(c,{x:h.x-dy*3,y:h.y+dx*3},{x:h.x+dy*3,y:h.y-dx*3},2,pal.goldLight);taper(c,[base,{x:h.x+dx*len*.64,y:h.y+dy*len*.64},tip],[4.6,3.8,.7],pal.wingCore,pal.outline);line(c,base,{x:tip.x-dx,y:tip.y-dy},1,pal.gem);
 // A small detached aureole is drawn as an open ring in the same projection,
 // not a solid yellow bar. It dims during collapse.
 if(mode!=='death'){const pts=ring(plus(p.head,0,-1,9),7,4.4,0,16).map(v=>xy(v,d));for(let i=0;i<pts.length;i++)line(c,pts[i],pts[(i+1)%pts.length],1,i%3?pal.goldLight:pal.white);}
}
function krampusArt(c,p,d,a,pal,mode,frame){
 const [far,near]=order(d,p),pel=p.pelvis,ch=p.chest,h=p.head,rear=d>=3&&d<=5;
 const depth=xy(ch,d).depth,whipPts=curve(p.handR,p.whipMid,p.whipTip),widths=[3.4,2.8,2.4,1.9,1.5,1,.6];
 const whipPass=front=>{
  // Segment-level draw order: crossed portions disappear behind the chest.
  for(let i=1;i<whipPts.length;i++){
   const a=whipPts[i-1],b=whipPts[i],mid=mix3(a,b,.5);
   if((xy(mid,d).depth>=depth+.15)!==front)continue;
   const q=[xy(a,d),xy(mid,d),xy(b,d)],w=[widths[i-1],(widths[i-1]+widths[i])*.5,widths[i]];
   softTaper(c,q,w,pal.leather,pal.outline);softTaper(c,q,w.map(v=>Math.max(.5,v*.35)),pal.hornShade);
  }
 };
 const bag=()=>{if(Math.cos(d*Math.PI/4)>=.6)return;
   mesh(c,p.basket,[[-6,5.5,4.4],[0,6.3,4.9],[6,5.6,4.5]],d,[pal.outline,pal.leather,pal.hornShade,pal.horn],pal.outline);
   // Wicker strokes remain inside solid basket: the old stick lines above it
   // produced isolated black pixels at certain angles.
   for(let i=0;i<3;i++){const q=plus(p.basket,0,-4,-3+i*3);frontPoly(c,q,[[-4.5,.2],[4.5,.2],[4.5,-.4],[-4.5,-.4]],d,pal.hornShade);}
   for(let i=0;i<4;i++){const x=(i-1.5)*2.2;softTaper(c,[xy(plus(p.basket,x,-4.4,-4.0),d),xy(plus(p.basket,x,-4.8,1),d),xy(plus(p.basket,x*.92,-4.3,4.7),d)],[.9,1,1],pal.horn);}
 };

 // Wicker bundle on the back and a physical tail distinguish rear silhouette.
 const tail=[p.pelvis,p.tail,plus(p.tail,0,-3,2)].map(v=>xy(v,d));softTaper(c,tail,[3,2,1],pal.furMid,pal.outline);
 if(!rear)bag();whipPass(false);
 bodyParts(c,a,d,p,pal,'krampus');
 const arm=s=>{furLimb(c,p['shoulder'+s],p['elbow'+s],d,pal,8);furLimb(c,p['elbow'+s],p['hand'+s],d,pal,7);mesh(c,p['hand'+s],[[-2,2.4,2.8],[1,3.1,2.4],[3,2.4,1.8]],d,[pal.outline,pal.mask,pal.maskLight],pal.outline);for(let i=0;i<2;i++)dot(c,xy(plus(p['hand'+s],i*1.5-1,2,-1),d),pal.teeth,1,1);};
 arm(far);
 mesh(c,pel,[[-3,7.6,4.6],[1,8.4,5.1],[5,6.7,4]],d,[pal.shadow,pal.fur,pal.furMid],pal.outline);
 mesh(c,ch,[[-6,6.5,4.7],[-1,10.4,5.8],[4,10,5.5],[6,6.5,4]],d,[pal.shadow,pal.fur,pal.furMid,pal.furLight],pal.outline);
 // Scalloped tufts are actual clumps around the curved coat, not random pixel noise.
 for(let row=0;row<3;row++)for(let i=0;i<10;i++){
  let an=(i+(row%2)*.4)*Math.PI/5+.13,rx=9.1-row*.7,center=plus(ch,Math.cos(an)*rx,Math.sin(an)*5.2,4-row*4.1),q=xy(center,d);if(q.depth<xy(ch,d).depth-.9)continue;
  const side=(i%2?1:-1),tail=3.1+(i+row)%3;poly(c,[{x:q.x-2.1,y:q.y-1.8},{x:q.x+2.1,y:q.y-1},{x:q.x+side*.9,y:q.y+tail},{x:q.x-1.5,y:q.y+2.4}],pal.furMid);
  if((i+row)%3===0)line(c,{x:q.x-.5,y:q.y-.8},{x:q.x+side*.6,y:q.y+2.4},1,pal.furLight);
 }
 // Outer shag silhouette; tufts are pinned to projected shoulder and flank instead of camera-independent noise.
 for(const side of [-1,1])for(let i=0;i<4;i++){const v=xy(plus(ch,side*(9.3-i*.65),0,3-i*3.4),d),end=xy(plus(ch,side*(11.5-i*.65),1,1-i*3.4),d);taper(c,[v,end,{x:end.x,y:end.y+2}],[3.2,2.8,.6],pal.furMid,pal.outline);}
 // Ring of bells stays on the physical belt in every direction.
 for(let i=0;i<5;i++){let an=(i/5)*Math.PI*2,base=plus(pel,Math.cos(an)*7.8,Math.sin(an)*4.7,1),q=xy(base,d);if(q.depth<xy(pel,d).depth-.4)continue;dot(c,q,pal.outline,4,4);dot(c,{x:q.x,y:q.y-.5},pal.brass,3,3);dot(c,{x:q.x-.5,y:q.y-1},pal.brassLight,1,1);dot(c,{x:q.x,y:q.y+1},pal.shadow,2,1);}
 if(rear)bag();
 mesh(c,h,[[-4,4.1,3.9],[-1,6.3,5],[3,6.5,4.8],[6,4.6,4]],d,[pal.shadow,pal.fur,pal.furMid],pal.outline);
 for(const s of ['L','R']){
  const n=s==='L'?-1:1,old=p['hornRoot'+s],collapse=mode==='death'?Math.max(.25,1-frame/7*.7):1;
  const root=plus(h,n*4*collapse,0,4.1*collapse),shift=root.map((v,i)=>v-old[i]);
  const local=v=>v.map((x,i)=>x+shift[i]),mid=local(p['hornMid'+s]),tip=local(p['hornTip'+s]);
  const q=curve(root,plus(mid,0,1,3*collapse),tip).map(v=>xy(v,d));
  softTaper(c,q,[5,4.5,3.8,3,2.3,1.4,.5],pal.horn,pal.hornShade);
  softTaper(c,q.slice(0,-1).map(v=>({x:v.x,y:v.y-.55})),[1.4,1.3,1.2,1.1,.9,.6],pal.hornLight);
 }
 facade(c,h,d,true,()=>{frontPoly(c,h,[[-5.8,2],[-3,5],[3,5],[5.8,2],[5,-1],[2.7,-5.5],[0,-6],[-2.7,-5.5],[-5,-1]],d,pal.mask,5.3);frontPoly(c,h,[[-4,2],[-2,4],[2,4],[4,2],[3,0],[0,-1],[-3,0]],d,pal.maskLight,5.6);frontPoly(c,h,[[-4,1],[-2,2],[-1,1],[-2,0]],d,pal.mouth,5.8);frontPoly(c,h,[[1,1],[2,2],[4,1],[2,0]],d,pal.mouth,5.8);for(const sign of [-1,1])dot(c,xy(plus(h,sign*2.5,6,1),d),pal.eye,1,1);frontPoly(c,h,[[-3,-2],[0,-1],[3,-2],[2,-4],[0,-5],[-2,-4]],d,pal.mouth,6.1);for(let i=0;i<3;i++)dot(c,xy(plus(h,-2+i*2,6.4,-2.4),d),pal.teeth);frontPoly(c,h,[[-1,1],[1,1],[1.7,-1],[0,-2],[-1.7,-1]],d,pal.maskLight,6.3);for(const s of [-1,1]){frontPoly(c,h,[[s*4.7,1],[s*7,3],[s*6.1,-1],[s*4.4,-1]],d,pal.mask,5.25);dot(c,xy(plus(h,s*3,6.65,-3.5),d),pal.teeth,1,2);}});
 if(d!==3&&d!==4&&d!==5){ribbon(c,plus(h,0,5,-3),plus(p.tongue,0,1,0),p.tongue,d,[2.8,2.6,2.5,2.2,1.8,1.4,.7],pal.tongue,pal.mouth,pal.maskLight);}
 if(d===2||d===6){const q=xy(plus(h,0,5,0),d);dot(c,{x:q.x,y:q.y-1},pal.maskLight,3,3);dot(c,{x:q.x,y:q.y-2},pal.eye,1,1);dot(c,{x:q.x-(d===2?1:-1),y:q.y+2},pal.teeth,1,1);}
 arm(near);
 whipPass(true);if(near==='R')dot(c,xy(p.handR,d),pal.brass,2,2);
}
function mindArt(c,p,d,a,pal,mode,frame){
 const front=d===0,rear=d>=3&&d<=5,depth=s=>(xy(p['shoulder'+s],d).depth+xy(p['elbow'+s],d).depth+xy(p['hand'+s],d).depth)/3,
 [far,near]=front?['L','R']:depth('L')<=depth('R')?['L','R']:['R','L'],pel=p.pelvis,ch=p.chest,h=p.head;
 bodyParts(c,a,d,p,pal,'mindflayer');
 // Wide priestly collar with two flared, asymmetric colored panels.
 const collar=s=>{const side=s==='L'?-1:1,u=xy(p['collar'+s],d),v=xy(plus(ch,side*4,-3,2),d),b=xy(plus(h,side*3,-3,1),d);poly(c,[u,b,v,{x:v.x+side,y:v.y+3}],pal.outline);poly(c,[{x:u.x*.9+v.x*.1,y:u.y+1},b,v],pal.robeLight);};
 if(!rear){collar(far);collar(near);}
 // Long robes have stepped, draped hem and a layered front and rear.
 const hem=p.robeHem,center=mix3(hem,pel,.55);mesh(c,center,[[-4.4,8.3,5.1],[-1.5,7.4,4.5],[4,5.4,3.5],[7,4.4,3.4]],d,[pal.shadow,pal.robe,pal.robeLight],pal.outline);
 facade(c,center,d,true,()=>{frontPoly(c,center,[[-4,6],[4,6],[6,-4],[2,-5],[0,-3],[-2,-5],[-6,-4]],d,pal.outline,4.8);frontPoly(c,center,[[-2,5],[2,5],[3,-4],[0,-2],[-3,-4]],d,pal.inner,5.1);frontPoly(c,center,[[-2.5,4],[-1.2,4],[-2,-6],[-4,-6]],d,pal.trim,5.15);frontPoly(c,center,[[2.5,4],[1.2,4],[2,-6],[4,-6]],d,pal.trim,5.15);});
 facade(c,center,d,false,()=>{frontPoly(c,center,[[-4,6],[4,6],[5,-6],[-4,-6]],d,pal.inner,-4.8);frontPoly(c,center,[[-.7,4],[.7,4],[1,-5],[-1,-5]],d,pal.robeLight,-5);});
 for(const leg of ['L','R']){
  const k=p['knee'+leg],q=xy(k,d),h0=xy(plus(center,0,0,-4.4),d);
  if(q.y>=h0.y-1.2){
   const foot=p['foot'+leg],joint=xy(mix3(k,foot,.26),d);
   softTaper(c,[q,joint],[3.7,2.7],pal.metal,pal.outline);
   softTaper(c,[{x:q.x-.45,y:q.y-.6},{x:joint.x-.45,y:joint.y-.6}],[1.3,.7],pal.metalLight);
  }
 }
 function arm(s){plate(c,p['shoulder'+s],p['elbow'+s],d,0,{...pal,gold:pal.robe,goldLight:pal.robeLight},4.5);plate(c,p['elbow'+s],p['hand'+s],d,0,{...pal,gold:pal.skinShade,goldLight:pal.skin},3.7);mesh(c,p['shoulder'+s],[[-2,3.4,3.1],[1,4.5,3.2],[3,2.5,2.5]],d,[pal.shadow,pal.metal,pal.metalLight],pal.outline);const hand=p['hand'+s],hp=xy(hand,d);for(let i=0;i<3;i++){const tip=xy(plus(hand,(i-1)*1.6,2.1,-2.6-Math.abs(i-1)),d);line(c,hp,tip,1.7,pal.skinLight);dot(c,tip,pal.skinGlint);}}
 arm(far);
 mesh(c,ch,[[-5,4.6,3.2],[0,6.4,4.0],[3,5.4,3.6],[5,3.0,2.9]],d,[pal.shadow,pal.metal,pal.metalLight],pal.outline);
 facade(c,ch,d,true,()=>{frontPoly(c,ch,[[-5,2],[0,4],[5,2],[3,-3],[0,-4],[-3,-3]],d,pal.outline,4.1);frontPoly(c,ch,[[-4,2],[0,3],[4,2],[2,-3],[0,-3],[-2,-3]],d,pal.metal,4.5);frontPoly(c,ch,[[-3,2],[0,0],[3,2],[1.8,-1],[0,-3],[-1.8,-1]],d,pal.metalLight,4.7);});
 const belt=xy(plus(pel,0,4,2),d);if(Math.cos(d*Math.PI/4)>.1){dot(c,belt,pal.outline,5,4);dot(c,belt,pal.trim,3,3);dot(c,belt,pal.magic,1,1);}
 arm(near);
 // The skull is a fleshy cephalopod shape; ridged crown tapers to visible jaw.
 mesh(c,h,[[-5,3.7,3.1],[-2,5.1,4.3],[2,6,4.7],[5,5.6,4.3],[7,4.4,3.8],[8,2.7,2.4]],d,[pal.skinShade,pal.skin,pal.skinLight,pal.skinGlint],pal.outline);
 facade(c,h,d,true,()=>{frontPoly(c,h,[[-4,2],[-2,4],[0,3],[2,4],[4,2],[2,-1],[-2,-1]],d,pal.skinShade,4.8);for(let i=-1;i<=1;i++)frontPoly(c,h,[[i*2.1-.4,7],[i*2.1+.4,7],[i*1.6+.2,2],[i*1.6-.3,2]],d,pal.skinLight,4.6);for(const q of [-2.4,2.4]){dot(c,xy(plus(h,q,5,1),d),pal.outline,2,2);dot(c,xy(plus(h,q,5.2,1),d),pal.eye,1,1);}});
 if(d===2||d===6){const eye=xy(plus(h,0,5.1,1),d);dot(c,eye,pal.eye,1,1);}
 // Four independently animated articulated tendrils. A rear view hides face
 // attachments naturally, showing only the tips that actually pass the head edge.
 const tendrils=[0,1,2,3].sort((i,j)=>xy(p['tendrilMid'+i],d).depth-xy(p['tendrilMid'+j],d).depth);
 for(const i of tendrils){const r=p['tendrilRoot'+i],m=p['tendrilMid'+i],t=p['tendrilTip'+i];if(d===4||d===3&&i!==3||d===5&&i!==0)continue;ribbon(c,r,m,t,d,[3.6,3.6,3.2,2.7,2.1,1.3,.6],pal.skin,pal.skinShade,pal.skinLight);if(d!==4&&i%2===0)dot(c,xy(mix3(m,t,.55),d),pal.skinGlint);}
 if(rear){collar(far);collar(near);}
 // Native attack pose communicates a psychic discharge at hands, not an
 // imported effect; the gameplay lane/hit timing is owned by eldritch combat.
 if((['mindblast','special','cast','attack'].includes(mode)&&frame>=3&&frame<=5)||mode==='recover'&&frame<1.5){for(const s of ['L','R']){const hand=xy(p['hand'+s],d),r=mode==='recover'?5:3+Math.floor(frame-3);for(let i=0;i<6;i++){const ang=i*Math.PI/3;dot(c,{x:hand.x+Math.cos(ang)*r,y:hand.y+Math.sin(ang)*r},i%2?pal.magic:pal.skinGlint);}dot(c,hand,pal.magic,2,2);}}
}
function actionFor(kind,a){
 const requested=a.animationAction||a.clip;const dead=a.dead||a.hp<=0||a.state==='dead',hurt=a.hit>0||a.flash>0;
 if(dead)return 'death';if(hurt&&!a.controlledAttack)return 'hurt';
 const ctl=a.controlledAttack;if(ctl){if(ctl.phase==='windup')return 'windup';if(ctl.phase==='recover')return 'recover';return kind==='mindflayer'?'mindblast':'strike';}
 if(kind==='krampus'&&a.speciesCombat){const p=a.speciesCombat.phase;if(p==='windup')return 'windup';if(p==='active')return 'strike';if(p==='recover')return 'recover';}
 if(kind==='mindflayer'&&a.constructAI?.phase==='specialWindup')return 'mindblast';if(kind==='mindflayer'&&a.constructAI?.phase==='windup')return 'windup';if(kind==='mindflayer'&&a.constructAI?.phase==='recover')return 'recover';if(a.state==='windup'&&requested==='windup')return 'windup';
 if(a.state==='recover')return 'recover';if(a.state==='attack'&&!requested)return kind==='mindflayer'?'mindblast':'strike';
 if(requested==='idle'&&a.moving)return kind==='archangel'?'fly':a.walking?'walk':'run';if(requested&&MODELS[kind].clips[requested])return requested;
 if(['slash','swipe','punch','long_axe_swing','swipe_big','attack','cast'].includes(requested))return kind==='mindflayer'?'mindblast':'strike';
 if(a.attack>0)return kind==='mindflayer'?'mindblast':'strike';
 return a.moving?kind==='archangel'?'fly':a.walking?'walk':'run':'idle';
}
function frameFor(a,time,clip,action){if(Number.isFinite(a.playerFrame))return a.playerFrame;if(Number.isFinite(a.poseTime))return Math.max(0,Math.min(1,a.poseTime))*(clip.length-1);if(Number.isFinite(a.animationProgress))return Math.max(0,Math.min(1,a.animationProgress))*(clip.length-1);const sp=a.speciesCombat;if(a.kind==='krampus'&&sp&&['windup','active','recover'].includes(sp.phase)&&sp.duration>0)return Math.max(0,Math.min(1,1-sp.remaining/sp.duration))*(clip.length-1);const ai=a.constructAI;if(a.kind==='mindflayer'&&ai){if(ai.phase==='specialWindup'||ai.phase==='windup')return Math.max(0,Math.min(1,1-(ai.timer||0)/(ai.aim?.duration||.88)))*(action==='mindblast'?4.8:7);if(ai.phase==='recover')return Math.max(0,Math.min(1,1-(ai.timer||0)/(a.stats?.recovery||1.25)))*7;}const ctl=a.controlledAttack;if(ctl&&ctl.phase==='windup')return (1-(ctl.timer||0)/(ctl.windup||.16))*(clip.length-1);if(ctl&&ctl.phase==='recover')return (1-(ctl.timer||0)/(ctl.recovery||.24))*(clip.length-1);if(action==='death')return Math.min(7,Math.max(0,a.deathAge??(a.deathTimer!=null?3.5-a.deathTimer:0))*7/.9);if(action==='hurt')return Math.min(7,Math.max(0,1-(a.flash||a.hit||0)/.4)*7);if(clip.loop&&a.kind==='krampus'&&a.moving&&['walk','run','move'].includes(action)&&Number.isFinite(a.step))return a.step*(action==='run'?2.4:2.0)+(a.id||0)*.13;if(clip.loop)return (Number(time)||0)*clip.fps+(a.id||0)*.13;return Math.min(7,Math.max(0,((a.motionDuration||.65)-(a.timer||0))/(a.motionDuration||.65)*7));}
export function drawRemadeCreature(c,a,time,model=MODELS[a.kind||a.sprite],suppliedPose=null){const kind=model.type,d=facingIndex(a.faceX,a.faceY),action=actionFor(kind,a),clip=model.clips[action]||model.clips.idle,raw=frameFor(a,time,clip,action),frame=clip.loop?(raw%clip.length+clip.length)%clip.length:Math.max(0,Math.min(clip.length-1,raw)),p=suppliedPose||poseAt(model,action,Math.floor(frame*2)/2);c.save();c.imageSmoothingEnabled=false;if(kind==='archangel')angelArt(c,p,d,a,model.palette,action,frame);else if(kind==='krampus')krampusArt(c,p,d,a,model.palette,action,frame);else mindArt(c,p,d,a,model.palette,action,frame);c.restore();return Object.fromEntries(Object.entries(p).map(([n,v])=>[n,xy(v,d)]));}
const valid=(k,m)=>m?.version===1&&m.type===k&&m.joints&&Object.keys(MODELS[k].joints).every(n=>m.joints[n]?.position?.length===3&&m.joints[n].position.every(Number.isFinite))&&m.clips?.idle&&Object.values(m.clips).every(clip=>Number.isFinite(clip.length)&&clip.length>1&&Number.isFinite(clip.fps)&&Array.isArray(clip.keys)&&clip.keys.every(key=>Object.values(key.joints||{}).every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))));
export const REMADE_CREATURE_SUBJECTS=Object.fromEntries(kinds.map(k=>[k,{name:name[k],get data(){return MODELS[k]},defaults:()=>makeModel(k),replace:m=>{if(!valid(k,m))throw Error('Invalid '+k+' original rig');MODELS[k]=structuredClone(m);return MODELS[k];},draw:(c,a,t,m,pose)=>drawRemadeCreature(c,{...a,kind:k},t,m||MODELS[k],pose),sprite:k,selected:'head',palette:Object.keys(MODELS[k].palette),shapeKeys:Object.keys(MODELS[k].shape),tracks:Object.keys(MODELS[k].joints).filter(n=>/wingTip|hornTip|tendrilTip|hand|foot/.test(n)).slice(0,8),clip:k==='archangel'?'fly':'walk',scale:4}]));
export const remadeCreatureModel=k=>REMADE_CREATURE_SUBJECTS[k]?.data;
