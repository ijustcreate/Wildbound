// Original woodland oddling: little warm gray raccoon, ringed lifted tail,
// connected four-leg gait, expressive mask and ears. Native integer pixels.
import {projectPoint,poseAt} from './player-motion.mjs';
const C={ink:'#302a31',dark:'#4b4549',shadow:'#695d55',fur:'#948477',light:'#c4b29b',face:'#e6d2b6',eye:'#211e29',glint:'#f8e9d0',nose:'#362c36',leaf:'#77935e'};
const P=projectPoint,A=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function poly(c,q,col){c.fillStyle=col;const lo=Math.floor(Math.min(...q.map(v=>v.y))),hi=Math.ceil(Math.max(...q.map(v=>v.y)));for(let y=lo;y<hi;y++){const xs=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a.y<=y+.5&&b.y>y+.5||b.y<=y+.5&&a.y>y+.5)xs.push(a.x+(b.x-a.x)*(y+.5-a.y)/(b.y-a.y));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const l=Math.ceil(xs[i]-.5),r=Math.ceil(xs[i+1]-.5);if(r>l)c.fillRect(l,y,r-l,1);}}}
function disk(c,p,rx,ry,col){poly(c,Array.from({length:12},(_,i)=>({x:p.x+rx*Math.cos(i*Math.PI/6),y:p.y+ry*Math.sin(i*Math.PI/6)})),col);}
function line(c,a,b,w,col){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,u=dy/l*w/2,v=-dx/l*w/2;poly(c,[{x:a.x+u,y:a.y+v},{x:b.x+u,y:b.y+v},{x:b.x-u,y:b.y-v},{x:a.x-u,y:a.y-v}],col);disk(c,b,w/2,w/2,col);}
function dot(c,p,col,w=1){c.fillStyle=col;c.fillRect(Math.round(p.x-w/2),Math.round(p.y-w/2),w,w);}
// One contiguous silhouette: outline union first, then all fur interiors.
 // Discrete neck/body/head disks no longer leave dark borders inside the fur.
 function bodyMass(c,r,ch,h){
  const parts=[[r,7.2,5.5],[ch,7,5.2],[h,7,6]];
  for(const [p,rx,ry] of parts)disk(c,p,rx+1,ry+1,C.ink);line(c,r,ch,12,C.ink);line(c,ch,h,10,C.ink);
  line(c,r,ch,10.2,C.fur);line(c,ch,h,8.5,C.fur);for(const [p,rx,ry] of parts)disk(c,p,rx,ry,C.fur);
  line(c,{x:r.x-.8,y:r.y-1.8},{x:ch.x-.8,y:ch.y-1.8},4.1,C.light);
  line(c,{x:ch.x-.8,y:ch.y-1.8},{x:h.x-.7,y:h.y-2},3.5,C.light);
  disk(c,{x:h.x-.9,y:h.y-1.9},4.7,2.7,C.light);
  line(c,{x:r.x+1.4,y:r.y+2.7},{x:ch.x+1.2,y:ch.y+2.5},3.8,C.shadow);
  disk(c,{x:r.x+1.2,y:r.y+2.6},4.1,2.0,C.shadow);
 }
export function drawJimothy(c,actor,time,model,d,action,frame){
 const clip=model.clips[action]||model.clips.idle,f=clip.loop?((frame%clip.length+clip.length)%clip.length)/clip.length:clamp(frame/Math.max(1,clip.length-1),0,1);
 const source=poseAt(model,action,frame),phase=f*Math.PI*2,w=Math.sin(phase),moving=['walk','run','move'].includes(action),hiding=actor.jimothyPose==='hide',silly=actor.jimothyPose==='silly',dead=action==='death',low=dead?f*.9:hiding?.5:0;
 const root=[0,-6,9*(1-low)+(moving?Math.abs(w)*.65:w*.3)],chest=[0,2,11*(1-low)],head=[silly?Math.sin(time*4)*.8:0,9,15*(1-low)+(silly?Math.sin(time*4)*1.7:0)];
 // Original movement joint channels influence the stride but cannot detach paws.
 const paw=(s,fore)=>{const n=s==='L'?-1:1,k=fore?'hand'+s:'foot'+s,old=source[k],rest=model.joints[k]?.position,dy=old&&rest?clamp((old[1]-rest[1])*.18,-1.8,1.8):0,step=moving?w*n*(fore?1:-1):0;
  return [n*4.7,(fore?8:-7)+step*3+dy,Math.max(.4,Math.max(0,-step)*2.1)];};
 const order=['L','R'].sort((a,b)=>P([a==='L'?-4:4,0,0],d).depth-P([b==='L'?-4:4,0,0],d).depth);
 const leg=s=>{const n=s==='L'?-1:1;for(const k of [false,true]){const a=A(k?chest:root,n*4,0,-2),b=paw(s,k),mid=[n*5,(a[1]+b[1])/2,Math.max(1,a[2]*.4)];line(c,P(a,d),P(mid,d),4.6,C.ink);line(c,P(a,d),P(mid,d),3.2,C.shadow);line(c,P(mid,d),P(b,d),3.2,C.dark);disk(c,P(b,d),2.7,1.6,C.ink);dot(c,P(A(b,0,1,0),d),C.light);}};
 const tail=()=>{const base=A(root,0,-3,0),pts=[base,A(base,0,-4,1),A(base,1+w,-8,2),A(base,3+w*1.4,-12,4),A(base,6+w*1.7,-15,6),A(base,9+w*1.9,-15,7)];for(let i=1;i<pts.length;i++){const a=P(pts[i-1],d),b=P(pts[i],d),wid=7.2-i*.75;line(c,a,b,wid+1.7,C.ink);line(c,a,b,wid,i%2?C.dark:C.light);if(i%2===0)line(c,{x:a.x-.9,y:a.y-.7},{x:b.x-.9,y:b.y-.7},1.4,C.face);}};
 const back=P(A(root,0,-12,0),d).depth>P(root,d).depth,front=Math.cos(d*Math.PI/4)>-.25,p=P(head,d);
 const ear=s=>{const n=s==='L'?-1:1,q=P(A(head,n*5,-2,4),d);disk(c,q,3.3,3.4,C.ink);disk(c,q,2.7,2.8,C.fur);disk(c,{x:q.x,y:q.y+.4},1.5,1.4,C.face);};
 const earDepth=s=>P(A(head,s==='L'?-5:5,-2,4),d).depth,ears=order.slice().sort((a,b)=>earDepth(a)-earDepth(b));
 if(!back)tail();leg(order[0]);if(Math.abs(earDepth(ears[0])-earDepth(ears[1]))>.5)ear(ears[0]);
 bodyMass(c,P(root,d),P(chest,d),p);leg(order[1]);if(back)tail();
 if(Math.abs(earDepth(ears[0])-earDepth(ears[1]))<=.5)ear(ears[0]);ear(ears[1]);
 if(front){const face=P(A(head,0,3,-.8),d);disk(c,face,5.2,3.6,C.face);for(const [s,n]of [['L',-1],['R',1]])if(!((d===2&&n>0)||(d===6&&n<0))){const eye=P(A(head,n*3.2,4,1.1),d);disk(c,eye,3.0,2.4,C.dark);disk(c,eye,1.7,1.5,C.eye);dot(c,{x:eye.x-.6,y:eye.y-.6},C.glint);}
 const sn=P(A(head,0,5.8,-2.3),d);disk(c,sn,3.1,2.0,C.face);dot(c,P(A(head,0,7,-2),d),C.nose,2);if(silly)dot(c,P(A(head,.8,6,-4),d),'#d89088');}
 else{dot(c,{x:p.x-1,y:p.y-3},C.face,2);}
 if(silly){const q=P(A(head,0,-3,7),d);dot(c,q,C.leaf,2);line(c,q,{x:q.x+3,y:q.y-2},1,C.leaf);}
 return {root:P(root,d),pelvis:P(root,d),chest:P(chest,d),head:p};
}
