// Imp proportions in local joint space. Keep editor poses, projectile and
// ragdoll anchors together while shortening the human waist and shins.
import {projectPoint,facingIndex,playerPose} from './player-motion.mjs';
const ember={ink:'#281930',wine:'#592438',red:'#9c3342',rust:'#d84939',fire:'#fa7740',honey:'#ffbd55',gold:'#fff2ac',coal:'#3b2540',horn:'#6a4358'};
export const STONE_IMP_PALETTE=Object.freeze({ink:'#30383c',wine:'#515a60',red:'#687479',rust:'#889398',fire:'#a5afb0',honey:'#bcc7c5',gold:'#d9dfd6',coal:'#424c51',horn:'#657177'});
export function paintImp(c,a,time,m,pose){
 const {ink,wine,red,rust,fire,honey,gold,coal,horn}=a.castleGargoyle?STONE_IMP_PALETTE:ember;
 const d=facingIndex(a.faceX,a.faceY),yaw=d*Math.PI/4,cs=Math.cos(yaw),sn=Math.sin(yaw);
 const dead=a.hp<=0,phase=a.frozen>0||dead||a.gargoylePhase==='perched'?0:(a.attachmentTime??time)*10;
 const beat=Math.sin(phase),rear=cs<-.1;
 const raw=pose||playerPose(a,time,m);
 // A continuous flight pose, with both knees folded back and relaxed wrists.
 // Keep genuine cast/hurt/death pose channels unchanged.
 if(!a.castleGargoyle&&!dead&&a.animationAction==='fly'&&!pose){for(const id of ['L','R']){const k=raw['knee'+id],f=raw['foot'+id],h=raw['hip'+id];k[1]=h[1]-1.8;k[2]=h[2]-5;f[1]=h[1]-5.1;f[2]=h[2]-7.1;}}
 const p={};
 for(const [key,[x,y,z]] of Object.entries(raw)){
  const v=dead?[x,y,z]:[x*.92,y*.95,4+z*.8+beat*.75];
  p[key]=projectPoint(v,d);
 }
 const dot=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,w,h)};
 function oval(o,w,h,k){
  for(let j=-h+.25;j<h;j+=.5){
   const half=Math.max(.25,Math.round(w*Math.sqrt(Math.max(0,1-j*j/(h*h)))*2)*.5);
   dot(o.x-half,o.y+j,half*2,.5,k);
  }
 }
 function line(a,b,r,k){
  const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)*1.7));
  for(let i=0;i<=n;i++)dot(a.x+(b.x-a.x)*i/n-r,a.y+(b.y-a.y)*i/n-r,2*r,2*r,k);
 }
 function poly(k,...v){
  const y0=Math.floor(Math.min(...v.map(q=>q.y))*2),y1=Math.ceil(Math.max(...v.map(q=>q.y))*2);
  for(let j=y0;j<y1;j++){
   const y=j*.5+.25,cuts=[];
   v.forEach((a,i)=>{const b=v[(i+1)%v.length];if((a.y>y)!==(b.y>y))cuts.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))});
   cuts.sort((a,b)=>a-b);
   for(let i=0;i<cuts.length;i+=2)dot(cuts[i],y-.25,Math.max(.5,Math.round((cuts[i+1]-cuts[i])*2)/2),.5,k);
  }
 }
 const at=(o,x,y)=>({x:o.x+x,y:o.y+y}),blend=(a,b,t)=>at(a,(b.x-a.x)*t,(b.y-a.y)*t);
 const queue=[],add=(z,fn)=>queue.push({z,fn});
 const {chest,pelvis,head}=p;
 const tip=at(p.tailTip,sn*3,dead?0:Math.cos(phase*.7)*2-3);
 const curve=at(p.tailMid,3*cs+sn*7,dead?0:8);
 add(pelvis.depth-6*cs,()=>{
  for(const [r,k] of [[1.55,ink],[.83,rust]]){
   let last=pelvis;
   for(let j=1;j<=14;j++){
    const t=j/14,q=blend(blend(pelvis,curve,t),blend(curve,tip,t),t);
    line(last,q,r,k);last=q;
   }
  }
  poly(ink,at(tip,0,-5),at(tip,3,-.5),tip,at(tip,-3,.5));
  poly(fire,at(tip,0,-3.5),at(tip,1.5,-1),at(tip,-1.5,-.5));
 });
 for(const s of [-1,1]){
  const id=s<0?'L':'R',near=s*sn;
  const root=blend(chest,p['shoulder'+id],.6);
  const wing=(key,fold,trail,lift)=>{
   if(a.castleGargoyle&&a.gargoylePhase==='perched'){
    const mid=key==='wingMid',q=blend(root,p[key+id],mid?.86:.72);
    return at(q,sn*2,mid?-2:5);
   }
   const q=p[key+id],r=blend(root,q,dead?.44:fold);
   return at(r,dead?0:sn*trail,dead?0:lift);
  };
  const wrist=wing('wingMid',a.castleGargoyle?1:.87+beat*.10,6,-beat*4),end=wing('wingTip',a.castleGargoyle?1.04:.82+beat*.20,13,2-7*beat);
  add(chest.depth-6*cs+near*6,()=>{
   const lower=at(root,0,dead?2:6),spar=blend(wrist,end,.49);
   const tooth=at(blend(lower,end,.55),0,dead?2:4);
   const edge=at(blend(tooth,end,.52),0,-3),inner=at(blend(tooth,lower,.48),0,-3);
   poly(ink,root,wrist,spar,end,edge,tooth,inner,lower);
   poly(wine,root,at(wrist,0,1),at(end,-cs*s,0),at(edge,0,-1),at(tooth,0,-2),at(inner,0,-1),at(lower,0,-1));
   poly(red,root,at(wrist,0,1),at(inner,0,-1));
   for(const q of [root,end,tooth])line(wrist,q,1,ink);
   for(const q of [root,end])line(wrist,q,.52,fire);
   oval(wrist,1.5,1.5,coal);dot(wrist.x-1,wrist.y-1,1.5,1,honey);
  });
  for(const arm of [false,true]){
   const base=p[(arm?'shoulder':'hip')+id],mid=p[(arm?'elbow':'knee')+id],end=p[(arm?'hand':'foot')+id];
   add(a.castleGargoyle?(mid.depth+base.depth)*.5+near*2:chest.depth+(near>.1?2:-2)+(arm?.35:-1),()=>{
    const anchor=arm?chest:pelvis;
    for(const [r,k] of [[2.1,ink],[1.45,arm?rust:red]]){
     line(anchor,base,r,k);line(base,mid,r,k);line(mid,end,r,k);if(!a.castleGargoyle){oval(base,r,r,k);oval(mid,r*.85,r*.85,k);}
    }
    line(mid,blend(mid,end,.62),1.6,coal);
    line(mid,blend(mid,end,.14),1,honey);
    oval(end,2.45,2.25,ink);oval(at(end,-.3,-.3),1.7,1.5,arm?rust:horn);
    for(let j=-1;j<=1;j++)dot(end.x+j*1.35-sn,end.y+1,.85,j===0?1.5:1,honey);
   });
  }
 }
 add(chest.depth,()=>{
  line(chest,pelvis,4,ink);line(chest,pelvis,3.25,red);
  oval(chest,5.2,4.6,ink);oval(chest,4.45,4,rust);
  line(head,chest,2.7,red);oval(pelvis,4.25,3.5,coal);
  const center=blend(chest,pelvis,.45);
  oval(at(center,-sn*2,0),3.1,4,rear?red:fire);
  if(!rear){
   const gem=at(center,-sn*2,0);
   poly(wine,at(gem,0,-3),at(gem,2.5,0),at(gem,0,3),at(gem,-2.5,0));
   oval(gem,1.25,1.6,honey);dot(gem.x-.5,gem.y-1,1,1,gold);
  }
  if(a.castleGargoyle){
   const q=at(center,3*cs,0);
   line(at(q,0,-3),at(q,-1,-1),.52,ink);
   line(at(q,-1,-1),at(q,.5,1),.52,ink);
   dot(q.x-1.5,q.y-1,1,.5,gold);
  }
 });
 add(a.castleGargoyle?head.depth+3:Math.max(head.depth,chest.depth)+5,()=>{
  c.save();c.translate(head.x,head.y);
  if(dead)c.rotate(Math.atan2(head.x-chest.x,chest.y-head.y));
  const o={x:0,y:0};
  for(const s of [-1,1]){
   const ear=at(o,s*11.5,-2);
   poly(ink,at(o,s*4,-2),ear,at(o,s*8,2.5),at(o,s*4,3));
   poly(red,at(o,s*5,-1),at(o,s*10,-1),at(o,s*6,2));
  }
  oval(o,7.6,6.8,ink);oval(o,6.95,6.1,red);oval(at(o,-sn*1.3,-.7),6.1,5.3,rust);
  for(const s of [-1,1]){
   const x=4.6*s*(1-.44*Math.abs(sn))+sn*2,base=at(o,x,-4.6);
   const hook=at(base,s*3,-2.5),point=at(base,s*2,-7);
   poly(ink,at(base,-s*2,0),at(base,s*2,1),at(hook,s*1.5,0),point,at(hook,-s*2,0));
   poly(horn,base,at(base,s,0),at(hook,s*.5,0),at(point,0,2),at(hook,-s,0));
   line(at(base,-s,-1),at(base,s,.2),.6,honey);
  }
  if(!rear){
   const nose=at(o,-sn*5,0);
   oval(at(nose,0,2.8),3.6,2.4,fire);
   for(const s of [-1,1]){
    if(s*sn<-.85)continue;
    const eye=at(nose,s*(3.2-Math.abs(sn)),0);
    const width=s*sn<-.1?1.55:2.25;
    oval(eye,width+.6,2.4,ink);
    if(!dead){oval(eye,width,1.55,honey);dot(eye.x-.75,eye.y-1,1.5,2,gold)}
    line(at(eye,-s*width,-.3),at(eye,s*width,-2.3),.69,ink);
   }
   line(at(nose,-2,3),at(nose,2,2.5),.55,wine);
   for(const s of [-1,1])dot(nose.x+s*1.6-.5,nose.y+2.6,1,1.5,gold);
   dot(nose.x-.5,-4,1,1.5,honey);
  }else for(let i=-1;i<=1;i++)line(at(o,i*2,-3),at(o,i,1),.65,red);
  if(a.castleGargoyle){
   line(at(o,-3,-5),at(o,-1,-3),.5,wine);
   line(at(o,-1,-3),at(o,-2,-1),.5,wine);
   dot(-4,-5,2,.5,gold);
  }
  c.restore();
 });
 queue.sort((a,b)=>a.z-b.z).forEach(q=>q.fn());
 return p;
}
