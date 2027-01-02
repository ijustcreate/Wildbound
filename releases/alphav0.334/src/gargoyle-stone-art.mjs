// Original weathered stone gargoyle; angular statue anatomy, bat-wing ribs,
// actual projected joints and native integer raster. No external art assets.
import {projectPoint,poseAt} from './player-motion.mjs';
const C={ink:'#26323b',deep:'#3e4b51',stone:'#657773',light:'#a3b1a3',pale:'#c9c6ae',ridge:'#87978b',wing:'#536465',wingLight:'#82928a',wingDark:'#3b4d53',moss:'#73845c',eye:'#f1b877',glow:'#f8df9d',mouth:'#343c42'};
const P=projectPoint,A=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function poly(c,points,col){c.fillStyle=col;const lo=Math.floor(Math.min(...points.map(q=>q.y))),hi=Math.ceil(Math.max(...points.map(q=>q.y)));for(let y=lo;y<hi;y++){const xs=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if(a.y<=y+.5&&b.y>y+.5||b.y<=y+.5&&a.y>y+.5)xs.push(a.x+(b.x-a.x)*(y+.5-a.y)/(b.y-a.y));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const l=Math.ceil(xs[i]-.5),r=Math.ceil(xs[i+1]-.5);if(r>l)c.fillRect(l,y,r-l,1);}}}
function dot(c,q,col,w=1){c.fillStyle=col;c.fillRect(Math.round(q.x-w/2),Math.round(q.y-w/2),w,w);}
function line(c,a,b,w,col){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,x=dy/l*w/2,y=-dx/l*w/2;poly(c,[{x:a.x+x,y:a.y+y},{x:b.x+x,y:b.y+y},{x:b.x-x,y:b.y-y},{x:a.x-x,y:a.y-y}],col);}
function gem(c,a,d,rx,ry,rz,col=C.stone){const q=P(a,d),pts=[{x:q.x-rx,y:q.y-rz*.42},{x:q.x-rx*.58,y:q.y-rz},{x:q.x+rx*.55,y:q.y-rz*.9},{x:q.x+rx,y:q.y-rz*.24},{x:q.x+rx*.68,y:q.y+ry},{x:q.x-rx*.60,y:q.y+ry*.82}];poly(c,pts,C.ink);poly(c,pts.map(p=>({x:q.x+(p.x-q.x)*.85,y:q.y+(p.y-q.y)*.82})),col);poly(c,[pts[0],pts[1],pts[2],{x:q.x+.5,y:q.y-.3}],C.light);poly(c,[{x:q.x+.5,y:q.y-.3},pts[2],pts[3],pts[4]],C.ridge);}
function limb(c,a,b,d,w,color=C.stone){const x=P(a,d),y=P(b,d);line(c,x,y,w+1.8,C.ink);line(c,x,y,w,color);line(c,{x:x.x-.9,y:x.y-.8},{x:y.x-.9,y:y.y-.8},Math.max(1,w*.32),C.light);gem(c,b,d,w*.45,w*.28,w*.42,color);}
function sculpt(model,p,action,f,actor){
 const ai=actor.constructAI,dive=ai?.phase==='dive'||action==='dive',air=actor.jumpHeight>0,flight=dive||air||action==='fly'||action==='glide',glide=flight||action==='run',walk=['walk','run','move'].includes(action),attack=['attack','special','windup','slam'].includes(action),dead=action==='death',phase=f*Math.PI*2;
 const crouch=attack&&action==='windup'?f*3:0,lift=dive?Math.sin(f*Math.PI)*7:0,bob=Math.sin(phase)*(walk?.9:.4);
 const k={pelvis:[0,-3,12+bob+lift-crouch],chest:[0,0,24+bob+lift-crouch],head:[0,4,33+bob+lift-crouch]};
 const body=(name,base)=>{const s=p[name],rest=model.joints[name]?.position;if(s&&rest)for(let i=0;i<3;i++)base[i]+=clamp((s[i]-rest[i])*.46,-4.5,4.5);if(dead){base[1]-=f*base[2]*.4;base[2]=Math.max(.5,base[2]*(1-f*.8));}return base;};
 for(const n of ['pelvis','chest','head'])body(n,k[n]);
 for(const [s,n]of [['L',-1],['R',1]]){const w=walk&&!air?Math.sin(phase)*n:0,hit=action==='attack'||action==='special'?Math.sin(f*Math.PI):0;
  k['shoulder'+s]=body('shoulder'+s,A(k.chest,n*7,0,0));k['elbow'+s]=body('elbow'+s,A(k.chest,n*(11-hit*2),2+w*2,-7+hit*3));k['hand'+s]=body('hand'+s,A(k.chest,n*(12-hit*2),5+w*2+hit*10,-14+hit*5));
  k['hip'+s]=body('hip'+s,A(k.pelvis,n*4,0,0));k['knee'+s]=body('knee'+s,[n*6,4+w*2,6+lift*.65]);k['foot'+s]=body('foot'+s,[n*6,2-w*4+(air?4:0),Math.max(1,lift+w*1.5+(air?5:0))]);
  if(flight&&!dead){const hip=k['hip'+s],flutter=Math.sin(phase+n*.4)*.8;
   // Winged locomotion has knees behind the pelvis and digitigrade feet
   // tucked farther back, distinct from the forward reaching hands.
   k['knee'+s]=A(hip,n*1.9,-4.8,-3.8+flutter);k['foot'+s]=A(hip,n*2.6,-11.2,-5.1+flutter*.7);
  }
  k['wingRoot'+s]=A(k.chest,n*6,-5,4);
  // Wings extend/flap fully when diving, stay arched and folded on patrol.
  const flap=glide?Math.sin(phase)*(flight?9.1:6.6):Math.sin(phase)*1.2,span=glide?27:23,tip=A(k['wingRoot'+s],n*span,-13-(glide?6:0),9+flap);
  k['wingTip'+s]=body('wingTip'+s,tip);
 }
 return k;
}
export function drawStoneGargoyle(c,actor,time,model,d,action,frame,providedPose=null){
 const clip=model.clips[action]||model.clips.idle,ai=actor.constructAI;let f=clip.loop?((frame%clip.length+clip.length)%clip.length)/clip.length:clamp(frame/Math.max(1,clip.length-1),0,1);
 if(Number.isFinite(actor.poseTime))f=clamp(actor.poseTime,0,1);else if(ai?.phase==='dive')f=clamp(1-ai.timer/.34,0,1);else if(ai&&['windup','specialWindup','recover'].includes(ai.phase))f=clamp(1-ai.timer/(ai.phase==='recover'?1.35:ai.aim?.duration||.9),0,1);
 const p=sculpt(model,providedPose||poseAt(model,action,frame),action,f,actor),pp=n=>P(p[n],d),order=['L','R'].sort((a,b)=>pp('shoulder'+a).depth-pp('shoulder'+b).depth);
 const wing=s=>{const r=p['wingRoot'+s],t=p['wingTip'+s],n=s==='L'?-1:1;
  const span=t.map((v,i)=>v-r[i]),q=(u,v,z)=>P(r.map((x,i)=>x+span[i]*u+(i===0?n*v*.45:i===1?v*2.7:i===2?z*.85:0)),d);
  const outline=[[0,0,0],[.38,-2,9],[.76,-2,13],[1,0,8],[1.13,1,0],[1.04,3,-11],[.85,3,-7],[.65,4,-15],[.54,4,-9],[.34,3,-14],[.26,1,-8],[0,0,-6]];
  const face=outline.map(a=>q(...a));poly(c,face,C.ink);poly(c,face.map(z=>({x:z.x*.89+q(.25,0,0).x*.11,y:z.y*.89+q(.25,0,0).y*.11})),C.wing);
  poly(c,[[0,0,0],[.38,-2,9],[.76,-2,13],[.65,4,-15],[.54,4,-9]].map(a=>q(...a)),C.wingLight);
  poly(c,[[.38,-2,9],[1,0,8],[1.04,3,-11],[.85,3,-7],[.65,4,-15]].map(a=>q(...a)),C.wingDark);
  for(const a of [[.76,-2,13],[1.04,3,-11],[.65,4,-15],[.34,3,-14]]){line(c,q(.28,-1,5),q(...a),1.6,C.ink);line(c,q(.28,-1,5),q(...a),.7,C.ridge);}
  line(c,pp('wingRoot'+s),q(.38,-2,9),3.0,C.deep);line(c,q(.38,-2,9),q(.76,-2,13),2,C.ridge);dot(c,q(.76,-2,13),C.pale,2);
 };
 const chain=(a,b,e,wa,wb)=>{
  const A=P(a,d),B=P(b,d),E=P(e,d);
  line(c,A,B,wa+1.8,C.ink);line(c,B,E,wb+1.8,C.ink);gem(c,b,d,wa*.51,wa*.36,wa*.44,C.deep);
  line(c,A,B,wa,C.stone);line(c,B,E,wb,C.stone);gem(c,b,d,wb*.46,wb*.26,wb*.36,C.stone);
  line(c,{x:A.x-.9,y:A.y-.8},{x:B.x-.9,y:B.y-.8},Math.max(1,wa*.25),C.light);
  line(c,{x:B.x-.6,y:B.y-.7},{x:E.x-.6,y:E.y-.7},Math.max(1,wb*.24),C.ridge);
 };
 const leg=s=>{chain(p['hip'+s],p['knee'+s],p['foot'+s],6.8,4.6);const f=p['foot'+s],flight=actor.jumpHeight>0||actor.constructAI?.phase==='dive'||['dive','fly','glide'].includes(action);gem(c,f,d,4,2,2,C.deep);for(let i=-1;i<=1;i++){const tip=P(A(f,i*2.1,flight?-2.7:3,flight?-1.2:-.1),d);line(c,P(f,d),tip,1.5,C.ridge);dot(c,tip,C.pale);}};
 const arm=s=>{gem(c,p['shoulder'+s],d,5.8,3,4.6,C.stone);chain(p['shoulder'+s],p['elbow'+s],p['hand'+s],6.2,6.7);const h=p['hand'+s];gem(c,h,d,4.3,3.8,4.1,C.deep);for(let i=0;i<3;i++){const tip=P(A(h,(i-1)*2.1,2,-4),d);line(c,P(h,d),tip,1.6,C.stone);dot(c,tip,C.pale);}};
 const tail=()=>{const a=p.pelvis,flow=time*(actor.moving?6.5:2.8),pts=[a,A(a,Math.sin(flow)*1.2,-7,-3),A(a,2+Math.sin(flow-.8)*3.2,-13,-6),A(a,5+Math.sin(flow-1.5)*5,-17,-4+Math.cos(flow-1.5)*1.5)];for(let i=1;i<pts.length;i++)limb(c,pts[i-1],pts[i],d,5-i);const last=pts.at(-1),prev=pts.at(-2),v=last.map((x,i)=>x-prev[i]),len=Math.hypot(...v)||1,u=v.map(x=>x/len),base=P(last,d),end=P(last.map((x,i)=>x+u[i]*4.3),d),dx=end.x-base.x,dy=end.y-base.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  poly(c,[{x:base.x-dx*.16+nx*2.8,y:base.y-dy*.16+ny*2.8},end,{x:base.x-dx*.16-nx*2.8,y:base.y-dy*.16-ny*2.8}],C.ink);
  poly(c,[{x:base.x+nx*1.6,y:base.y+ny*1.6},{x:base.x+dx*.82,y:base.y+dy*.82},{x:base.x-nx*1.6,y:base.y-ny*1.6}],C.ridge);
 };
 // Each wing depth comes from its actual back-root and midspan, not the
 // shoulder ordering. In side/rear directions the near membrane overlaps
 // the torso only when genuinely closer to the camera.
 const wingDepth=s=>.35*pp('wingRoot'+s).depth+.65*pp('wingTip'+s).depth,wings=['L','R'].sort((a,b)=>wingDepth(a)-wingDepth(b)),bodyDepth=pp('chest').depth,front=Math.cos(d*Math.PI/4)>.45;
 const nearWings=wings.filter(s=>!front&&wingDepth(s)>bodyDepth+.15),farWings=wings.filter(s=>!nearWings.includes(s));
 if(P(A(p.pelvis,0,-10,0),d).depth<pp('pelvis').depth)tail();for(const s of farWings)wing(s);leg(order[0]);arm(order[0]);
 gem(c,p.pelvis,d,7.6,5.6,6.5,C.deep);const belly=p.pelvis.map((v,i)=>v+(p.chest[i]-v)*.43);gem(c,belly,d,7.8,6,7.0,C.stone);gem(c,p.chest,d,10,7,9,C.stone);
 const chest=p.chest;if(Math.cos(d*Math.PI/4)<-.2){for(let i=0;i<3;i++){const a=P(A(belly,-4,-4,3-i*3),d),b=P(A(belly,4,-4,2-i*3),d);line(c,a,b,1.6,C.deep);line(c,{x:a.x,y:a.y-.8},{x:b.x,y:b.y-.8},1,C.ridge);}for(const s of ['L','R']){const r=p['wingRoot'+s];limb(c,p.chest,r,d,4.1,C.deep);}}for(const [x,z]of [[-4,3],[4,3],[0,-4]])dot(c,P(A(chest,x,5,z),d),C.pale,2);const crack=[A(chest,-5,5,4),A(chest,-1,6,0),A(chest,-2,6,-4),A(chest,2,6,-5)];if(Math.cos(d*Math.PI/4)>.2)for(let i=1;i<crack.length;i++)line(c,P(crack[i-1],d),P(crack[i],d),1,C.deep);
 for(const s of nearWings)wing(s);leg(order[1]);arm(order[1]);if(P(A(p.pelvis,0,-10,0),d).depth>=pp('pelvis').depth)tail();
 const h=p.head;gem(c,h,d,6.1,4.7,6.3,C.stone);
 for(const n of [-1,1]){const b=A(h,n*4,-1,3),mid=A(h,n*6,-2,8),tip=A(h,n*7,-4,11);limb(c,b,mid,d,3.2,C.deep);limb(c,mid,tip,d,2.1,C.ridge);dot(c,P(tip,d),C.pale);const ear=[A(h,n*4,-1,0),A(h,n*9,-1,3),A(h,n*6,1,-3)];poly(c,ear.map(q=>P(q,d)),C.ink);poly(c,[ear[0],A(h,n*7,-1,2),ear[2]].map(q=>P(q,d)),C.ridge);}
 if(Math.cos(d*Math.PI/4)>-.25){const muzzle=A(h,0,5,-2.4);gem(c,muzzle,d,4.2,2.8,2.9,C.ridge);const front=P(A(h,0,8,-3),d);line(c,{x:front.x-2,y:front.y},{x:front.x+2,y:front.y},1.3,C.mouth);
 for(const n of [-1,1])if(!((d===2&&n>0)||(d===6&&n<0))){const eye=P(A(h,n*3,4,1),d);line(c,{x:eye.x-1,y:eye.y-1},{x:eye.x+1,y:eye.y},2.6,C.ink);dot(c,eye,C.eye,2);dot(c,{x:eye.x-.4,y:eye.y-.7},C.glow);}
 }else{const crest=P(A(h,0,-4,3),d);dot(c,crest,C.pale,2);}
 for(const n of [-1,1]){const shoulder=P(A(p['shoulder'+(n<0?'L':'R')],0,0,4),d);dot(c,shoulder,C.moss,2);}
 return Object.fromEntries(Object.entries(p).map(([n,v])=>[n,P(v,d)]));
}
