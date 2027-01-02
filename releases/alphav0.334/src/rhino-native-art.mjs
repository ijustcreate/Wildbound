import {projectPoint} from './player-motion.mjs';
import {pixelPolygon,pixelLine,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {paintWildEye} from './night-wildlife.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const stance={pelvis:[0,-10,24],chest:[0,9,25],neck:[0,15,22],head:[0,22,18],face:[0,25,17],muzzle:[0,29,13],nose:[0,32,13],eyeL:[-5.8,24,20],eyeR:[5.8,24,20],earL:[-6.5,18,26],earR:[6.5,18,26],hornBase:[0,30,16],hornTip:[0,35,28],smallHornBase:[0,25,21],smallHornTip:[0,28,26],tailBase:[0,-20,23],tailMid:[0,-24,17],tailTip:[0,-26,12]};
for(const [s,k]of [[-1,'L'],[1,'R']]){
 stance['shoulder'+k]=[s*8.6,9,23];stance['elbow'+k]=[s*9,10,12];stance['frontPaw'+k]=[s*9,10,2];
 stance['hip'+k]=[s*8,-11,23];stance['knee'+k]=[s*9,-7,13];stance['hock'+k]=[s*9,-12,6];stance['rearPaw'+k]=[s*9,-12,2];
}
const n=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
// The rhino has shorter, thicker legs than a zebra/lion. Preserve its real
// grounded toe sweep and solve the knee from fixed segment lengths.
function leg(p,side,front,t,span,contact,lift){
 const root=(front?'shoulder':'hip')+side,mid=(front?'elbow':'knee')+side,end=(front?'frontPaw':'rearPaw')+side;
 const a=stance[root],b=stance[mid],f=stance[end],A=n(a,b),B=n(b,f),phase=((t%1)+1)%1,air=phase>contact,rel=air?(phase-contact)/(1-contact):0;
 const reach=air?-.5*Math.cos(rel*Math.PI):.5-phase/contact;
 const foot=[f[0],f[1]+reach*span,f[2]+Math.sin(rel*Math.PI)*lift];
 const pivot=[a[0],a[1]+reach*span*.19,p[root][2]],dy=foot[1]-pivot[1],max=A+B-.06;
 pivot[2]=Math.min(pivot[2],foot[2]+Math.sqrt(Math.max(.04,max*max-dy*dy)));
 const dz=pivot[2]-foot[2],L=Math.hypot(dy,dz)||.01,u=(A*A-B*B+L*L)/(2*L),h=Math.sqrt(Math.max(0,A*A-u*u))*(front?-1:1);
 p[root]=pivot;p[mid]=[pivot[0],pivot[1]+(dy*u+dz*h)/L,pivot[2]+(-dz*u+dy*h)/L];p[end]=foot;
 if(!front){const hock=mix(p[mid],foot,.72);hock[1]-=1.1;p['hock'+side]=hock;}
}
function nativePose(action,t){
 const p=structuredClone(stance),walk=action==='walk',moving=walk||action==='run'||action==='charge',r=t*Math.PI*2,span=walk?12:22;
 const bob=moving?Math.sin(r*2)*.65:Math.sin(r)*.34,pitch=moving?Math.sin(r*2-1)*.55:0;
 for(const [k,v]of Object.entries(p))if(!/Paw|elbow|knee|hock/.test(k)){v[2]+=bob+pitch*clamp(v[1]/14,-1,1);}
 const lower=action==='charge'?-.17:action==='windup'?-.34*t:action==='attack'?-.20+.50*Math.sin(t*Math.PI):action==='recover'?-.14*(1-t):0;
 for(const [k,v]of Object.entries(p))if(/^(neck|head|face|muzzle|nose|eye|ear|horn|smallHorn)/.test(k)){
  const y=v[1]-p.chest[1],z=v[2]-p.chest[2],co=Math.cos(lower),si=Math.sin(lower);
  v[1]=p.chest[1]+y*co-z*si;v[2]=p.chest[2]+y*si+z*co;
 }
 if(moving)for(const [s,o]of [['L',0],['R',.5]])for(const front of [true,false])leg(p,s,front,t+o+(front?0:walk?.74:.66),span,walk?.68:.57,walk?2.7:5.4);
 else {for(const s of ['L','R']){for(const k of ['elbow','knee','hock'])p[k+s][2]+=bob*.35;}}
 p.tailMid[0]=Math.sin(r-.7)*(moving?1.3:.6);p.tailTip[0]=Math.sin(r-1.2)*(moving?2.4:1.1);
 if(action==='death'){for(const k of Object.keys(p)){p[k][0]+=p[k][2]*t*.22;p[k][2]=Math.max(1,p[k][2]*(1-.77*t));}}
 return p;
}
export function fitRhinoNative(m){
 m.nativeRhinoRevision=1;m.palette={...m.palette,body:'#82918f',shade:'#455858',light:'#b7c1b7',face:'#99aba6',horn:'#e5d9b3',eye:'#192725',outline:'#2b3735',fold:'#687c77',skin:'#91a29d'};
 m.shape={...m.shape,bodyWidth:20,headRadius:8.5,legWidth:8,tailWidth:2,hornWidth:3.7};
 for(const [name,v]of Object.entries(stance))m.joints[name].position=[...v];
 for(const action of ['idle','walk','run','charge','windup','attack','recover','hurt','death','snared']){
  const loop=['idle','walk','run','charge','snared'].includes(action),length=action==='idle'?32:action==='walk'?24:action==='run'||action==='charge'?20:16;
  m.clips[action]={fps:action==='idle'?12:action==='walk'?15:20,length,loop,keys:Array.from({length},(_,frame)=>{const q=nativePose(action,frame/(loop?length:length-1));return{frame,joints:Object.fromEntries(Object.entries(stance).map(([k,v])=>[k,q[k].map((n,i)=>n-v[i])]))};})};
 }
 return m;
}
const shift=(p,x,y)=>({x:p.x+x,y:p.y+y});
function stroke(c,chain,col,ink,border=1){
 for(let b=border;b>=0;b--){
  const color=b?ink:col;
  for(let i=0;i<chain.length;i++){
   const [a,ra]=chain[i];const w=ra+b,pts=Array.from({length:10},(_,j)=>{const t=j*Math.PI*2/10;return shift(a,Math.cos(t)*w,Math.sin(t)*w)});
   pixelPolygon(c,pts,color);if(!i)continue;
   const [z,rz]=chain[i-1],dx=z.x-a.x,dy=z.y-a.y,n=Math.hypot(dx,dy)||1,edge=(v,w,sign)=>shift(v,-dy/n*w*sign,dx/n*w*sign);
   pixelPolygon(c,[edge(a,w,1),edge(z,rz+b,1),edge(z,rz+b,-1),edge(a,w,-1)],color);
  }
 }
}
export function drawRhinoNative(c,a,model,pose,d){
 const p=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,projectPoint(v,d)])),pal=model.palette,ink=pal.outline,q=[],add=(id,bones,depth,fn)=>q.push({id,bone:bones[0],bones,depth,fn}),near=s=>s*Math.sin(d*Math.PI/4)>0,front=Math.cos(d*Math.PI/4),mid=(a,b,t)=>shift(a,(b.x-a.x)*t,(b.y-a.y)*t);
 const bodyDepth=(p.pelvis.depth+p.chest.depth)/2;
 add('Tail base',['tailBase','tailMid'],p.tailBase.depth-.5,()=>stroke(c,[[p.tailBase,1.9],[p.tailMid,1.3]],pal.shade,ink,0));
 add('Tail tip',['tailMid','tailTip'],p.tailTip.depth-.5,()=>stroke(c,[[p.tailMid,1.2],[p.tailTip,1]],pal.shade,ink,0));
 for(const [k,s]of [['L',-1],['R',1]])for(const f of [true,false]){
  const names=(f?['shoulder','elbow','frontPaw']:['hip','knee','hock','rearPaw']).map(n=>n+k),r=p[names[0]],b=p[names[1]],foot=p[names.at(-1)],vis=near(s),coat=vis?pal.skin:pal.shade;
  const nodes=[[r,f?6.2:7],[b,4.3],...(f?[]:[[p[names[2]],3.8]]),[shift(foot,0,-2),3.7]];
  add((f?'Front leg ':'Rear leg ')+k,names,vis?bodyDepth+1.8:bodyDepth-2.5,()=>{
   stroke(c,nodes,coat,ink);
   if(vis){stroke(c,[[shift(r,-1,-2),5],[shift(mid(r,b,.55),-1,-1),3.7],[shift(b,-.8,-1),3.1]],pal.body,ink,0);pixelLine(c,shift(b,-3,-1),shift(b,1,-2),pal.fold,1);}
   const x=Math.round(foot.x),y=Math.round(foot.y),fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
   fill(x-5,y-3,10,5,ink);fill(x-4,y-4,8,4,coat);fill(x-4,y,8,1,pal.shade);
   if(front>=-.1)for(const dx of [-3,0,3])fill(x+dx-1,y,2,2,vis?'#d1c8aa':'#84928b');
  });
 }
 add('Body',['pelvis','chest','neck'],bodyDepth,()=>{
  // Continuous tapered full body profile, blue-grey thick skin, highlights
  // across the withers; folds track actual upper joints rather than stamps.
  pixelVolume(c,pose.pelvis,12,17,12,d,pal);pixelVolume(c,pose.chest,12,15,13,d,pal);pixelVolume(c,pose.neck,9,9,8,d,pal);
  stroke(c,[[shift(p.pelvis,0,-7),7.6],[shift(p.chest,0,-7),8.2]],pal.body,ink,0);
  stroke(c,[[shift(p.pelvis,-2,-11),2],[shift(p.chest,-2,-12),2.6]],pal.light,ink,0);
  for(const [k,s]of [['L',-1],['R',1]])if(near(s)||Math.abs(front)>.8){
   for(const [bone,sign]of [['chest',1],['pelvis',-1]]){
    const v=pose[bone],pts=[[s*4,v[1]+sign*4,v[2]+10],[s*10,v[1]+sign*3,v[2]+5],[s*11.4,v[1]+sign*6,v[2]-1]].map(z=>projectPoint(z,d));pixelLine(c,pts[0],pts[1],pal.fold,1.3);pixelLine(c,pts[1],pts[2],pal.fold,1.3);
   }
  }
 });
 add('Head',['head','neck','face','muzzle','nose'],p.head.depth+(Math.abs(front)<.1?1:0),()=>{
  pixelVolume(c,pose.head,8,10,7,d,pal);pixelVolume(c,pose.muzzle,6,6.8,4.3,d,{...pal,body:pal.face});const nose=p.nose;
  if(front>-.3){pixelLine(c,shift(nose,-4,0),shift(nose,4,0),pal.shade,1.3);for(const s of [-1,1]){const v=projectPoint([s*2.8,pose.nose[1],pose.nose[2]+1],d);c.fillStyle=ink;c.fillRect(Math.round(v.x),Math.round(v.y),2,1);}}
 });
 for(const [k,s]of [['L',-1],['R',1]]){
  const ear=p['ear'+k];add('Ear '+k,['ear'+k,'head'],ear.depth+(near(s)?2:-1),()=>{const root=mid(p.head,ear,.68);stroke(c,[[root,2.4],[ear,3]],pal.shade,ink);stroke(c,[[root,1.4],[shift(ear,-.4,-1),1.8]],pal.body,ink,0);});
  if(front>.42||front>-.36&&near(s)){const v=p['eye'+k];add('Eye '+k,['eye'+k,'head'],p.head.depth+2,()=>{pixelLine(c,shift(v,-2,-2),shift(v,2,-1),pal.shade,1);c.fillStyle=pal.eye;c.fillRect(Math.round(v.x)-1,Math.round(v.y),3,2);c.fillStyle='#d7bf80';c.fillRect(Math.round(v.x),Math.round(v.y),1,1);if(a.nightWildEyes)paintWildEye(c,a,v.x,v.y,pal.eye,1);});}
 }
 for(const k of ['smallHorn','horn'])if(front>-.7){const root=p[k+'Base'],tip=p[k+'Tip'],w=k==='horn'?3.7:2.1,dx=tip.x-root.x,dy=tip.y-root.y,n=Math.hypot(dx,dy)||1;
  add(k,[''+k+'Base',k+'Tip'],(root.depth+tip.depth)/2+1,()=>{const midp=mid(root,tip,.52),perp=(p,w)=>shift(p,-dy/n*w,dx/n*w);pixelPolygon(c,[perp(root,w),perp(midp,w*.51),tip,perp(midp,-w*.43),perp(root,-w)],ink);pixelPolygon(c,[perp(root,w-1),perp(midp,w*.38),tip,perp(root,-w+1)],pal.horn);pixelLine(c,perp(root,-w*.32),tip,'#fff0c9',1);});
 }
 paintLayers(q,model,d,c,p);return p;
}
