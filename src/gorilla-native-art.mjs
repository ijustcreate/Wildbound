import {facingIndex,projectPoint} from './player-motion.mjs';
import {pixelPolygon as poly,pixelLine as line} from './pixel-shapes.mjs';
import {paintWildEye} from './night-wildlife.mjs';
const ink='#171d1c',dark='#303633',fur='#474e49',light='#69716a',silver='#83877b',skin='#8a7561',skinDark='#594a40',skinLight='#b19b80';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const P=(x,y,z)=>[x,y,z];
// Solve a genuine two-link limb with a stable bend plane. The foot/wrist
// stays at the prescribed ground contact; only the elbow/knee is solved.
function hinge(a,b,upper,lower,bend){
 const v=b.map((x,i)=>x-a[i]),len=Math.hypot(...v)||.001,u=v.map(x=>x/len),reach=Math.min(upper+lower-.001,Math.max(Math.abs(upper-lower)+.001,len)),along=(upper*upper-lower*lower+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,upper*upper-along*along)),dot=bend.reduce((sum,x,i)=>sum+x*u[i],0),side=bend.map((x,i)=>x-u[i]*dot),n=Math.hypot(...side)||1;
 return a.map((x,i)=>x+u[i]*along+side[i]/n*height);
}
// Articulated knuckle-walker: shoulder, elbow and wrist are distinct. Each
// foot has a grounded stance phase and a short lifted return, in antiphase.
export function gorillaPose(a,time){
 const moving=a.moving&&!a.controlledAttack&&a.state!=='windup'&&a.state!=='recover';
 const stride=a.walking?15:25, phase=((a.step||0)/(stride*.13/.64))%1;
 const breath=Math.sin(time*2.5)*.55,lean=moving?(a.walking?1:4):0;
 let pitch=0,raise=0,swipe=0,slam=0,air=a.jumpHeight>0;
 const s=a.controlledAttack;
 if(s?.nativeUnit==='gorilla_modern'){
  if(s.phase==='windup'){const t=clamp(1-s.timer/s.windup);raise=s.charged?t:0;swipe=s.charged?0:-t;}
  if(s.phase==='active'){const t=clamp(1-s.timer/s.duration);if(s.charged){raise=1-clamp(t*2.3);slam=Math.sin(Math.PI*clamp(t));}else swipe=-1+2*clamp(t*1.8);}
  if(s.phase==='recover'){const t=clamp(s.timer/s.recovery);slam=s.charged?t*.55:0;swipe=s.charged?0:t*.4;}
 }else if(a.state==='windup')raise=clamp(1-(a.timer||0)/.85);
 else if(a.state==='recover'){slam=clamp((a.attack||0)/.5);pitch=3*slam;}
 const crouch=a.landTime>0?clamp(a.landTime/.16)*3:0;
 const down=a.hp<=0?19:0;
 const z=breath+(moving?Math.cos(phase*4*Math.PI)*1.5:0)-crouch-down;
 const q={pelvis:P(0,-11,27+z),waist:P(0,-2,35+z),chest:P(0,6+lean,47+z+raise*8-slam*5),neck:P(0,15+lean,51+z+raise*6-slam*5),head:P(0,20+lean,57+z+raise*6-slam*5)};
 for(const [side,sign] of [['L',-1],['R',1]]){
  const t=(((phase+(sign===1?.5:0))%1)+1)%1;
  const gait=(t,amount,lift=7)=>t<.64?[-amount*(t/.64-.5),0]:[amount*((t-.64)/.36-.5),Math.sin((t-.64)/.36*Math.PI)*lift];
  const [dy,dz]=moving?gait(t,stride):[0,0], [fy,fz]=moving?gait((t+.5)%1,stride*.8,a.walking?6:11):[0,0];
  const sh=P(sign*19,7+lean,48+z+raise*7-slam*5),hip=P(sign*10,-14,26+z);
  let w=P(sign*24,14+dy+pitch+slam*11,3+dz);
  if(raise)w=P(sign*(24+raise*3),14-raise*4,3+raise*69);
  if(swipe&&sign===1)w=P(24-12*Math.max(0,swipe),14+swipe*26,3+Math.abs(swipe)*30+15);
  if(air&&!raise&&!swipe){w=P(sign*23,20,15); }
  if(down)w=P(sign*28,17,3);
  const el=hinge(sh,w,27,25,[sign*.65,-1,.18]);
  const foot=P(sign*11,-18+fy,3+fz+(air?10:0)),knee=hinge(hip,foot,15,16,[sign*.3,1,.15]);
  q['shoulder'+side]=sh;q['elbow'+side]=el;q['wrist'+side]=w;q['hip'+side]=hip;q['knee'+side]=knee;q['foot'+side]=foot;
 }
 return q;
}
const shift=(p,x,y)=>({x:p.x+x,y:p.y+y});
function patch(c,o,pts,col){poly(c,pts.map(([x,y])=>shift(o,x,y)),col);}
function mass(c,a,b,wa,wb,base,hi=light){
 const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,nx=-dy/n,ny=dx/n;
 const v=(p,w)=>[{x:p.x+nx*w,y:p.y+ny*w},{x:p.x-nx*w,y:p.y-ny*w}];
 const [a1,a2]=v(a,wa),[b1,b2]=v(b,wb);poly(c,[a1,b1,b2,a2],ink);
 const aa=shift(a,.5,-.5),bb=shift(b,.5,-.5),[u,vv]=v(aa,wa-1),[w,x]=v(bb,wb-1);poly(c,[u,w,x,vv],base);
 poly(c,[u,w,{x:b.x,y:b.y},{x:a.x,y:a.y}],hi);
}
export function drawGorillaNative(c,a,time){
 const d=facingIndex(a.faceX,a.faceY),q=gorillaPose(a,time),p=Object.fromEntries(Object.entries(q).map(([k,v])=>[k,projectPoint(v,d)])),front=Math.cos(d*Math.PI/4),side=-Math.sin(d*Math.PI/4),near=s=>s*Math.sin(d*Math.PI/4)>0;
 const jobs=[];c.save();c.translate(Math.round(a.x||0),Math.round(a.y||0));
 for(const [k,s] of [['L',-1],['R',1]]){
  const h=p['hip'+k],n=p['knee'+k],f=p['foot'+k],sh=p['shoulder'+k],el=p['elbow'+k],w=p['wrist'+k];
  jobs.push({depth:near(s)?1:-3,draw(){mass(c,h,n,10,7,dark,fur);mass(c,n,f,7,5,fur,dark);patch(c,n,[[-7,-3],[-4,-6],[4,-6],[7,-2],[5,5],[-4,5]],fur);patch(c,f,[[-7,-3],[3,-4],[8,0],[6,4],[-6,4],[-9,1]],ink);patch(c,f,[[-6,-2],[3,-3],[6,0],[4,2],[-6,2]],fur);for(let i=-3;i<=3;i+=3)line(c,shift(f,i,0),shift(f,i,2),dark,1);}});
  jobs.push({depth:near(s)?4:-2,draw(){mass(c,sh,el,12,9,fur,light);mass(c,el,w,10,8,dark,fur);patch(c,el,[[-9,-4],[-5,-8],[5,-8],[9,-3],[7,6],[-5,7]],fur);patch(c,el,[[-7,-5],[-4,-7],[3,-6],[-3,-1]],light);patch(c,w,[[-9,-6],[5,-7],[9,-3],[9,3],[5,6],[-6,6],[-9,3]],ink);patch(c,w,[[-8,-5],[4,-6],[7,-2],[7,3],[4,4],[-5,4],[-7,1]],dark);patch(c,w,[[-7,-5],[4,-6],[6,-3],[-3,-2]],light);for(let i=-4;i<=4;i+=4)line(c,shift(w,i,1),shift(w,i,4),'#212825',1);}});
 }
 jobs.push({depth:0,draw(){
  // Muscular hunched back and wide shoulder girdle. Slightly narrower profile.
  const width=15+Math.abs(front)*8, h=p.chest, b=p.pelvis;
  patch(c,h,[[-width-3,-7],[-width+4,-16],[width-5,-16],[width+3,-7],[width,12],[12,22],[-13,22],[-width,12]],ink);
  patch(c,h,[[-width-1,-6],[-width+5,-14],[width-6,-14],[width+1,-6],[width-2,10],[10,20],[-12,20],[-width+2,10]],fur);
  mass(c,b,p.waist,13,17,dark,fur);
  mass(c,p.waist,h,17,width-4,fur,light);
  if(front<-.2){patch(c,h,[[-width+4,-9],[width-5,-12],[width-4,2],[7,13],[-9,11],[-width+5,2]],silver);patch(c,h,[[-width+6,-6],[-2,-10],[4,-6],[-2,7],[-9,9]],light);}
  else {const x=side*5;patch(c,h,[[x-width*.62,-5],[x-3,-9],[x+width*.60,-6],[x+width*.52,7],[x+5,18],[x-9,15],[x-width*.52,6]],skinDark);patch(c,h,[[x-width*.49,-4],[x-2,-6],[x+width*.49,-4],[x+width*.39,3],[x+2,8],[x-4,6],[x-width*.36,3]],skin);line(c,shift(h,x-2,-4),shift(h,x-2,8),skinDark,1);}
  for(let i=0;i<3;i++)line(c,shift(h,-width+4,-6+i*5),shift(h,-width+9,-4+i*5),dark,2);
 }});
 jobs.push({depth:6,draw(){const n=p.neck,h=p.head;mass(c,n,h,10,10,dark,fur);const sx=side*5,visible=front>-.43,profile=Math.abs(front)<.4;
  // Tall sagittal crest, recessed muzzle and broad brow; all four facial
  // features move with the projected head, never with screen-facing body.
  patch(c,h,[[-13,-2],[-12,-9],[-6,-15],[1,-18],[8,-12],[13,-5],[13,7],[7,14],[-8,14],[-13,7]],ink);
  patch(c,h,[[-12,-2],[-10,-8],[-5,-14],[1,-16],[7,-11],[12,-4],[11,6],[5,12],[-7,12],[-12,6]],fur);
  patch(c,h,[[-10,-5],[-5,-13],[1,-15],[7,-9],[3,-4],[-5,-3]],light);
  if(visible){
   patch(c,h,[[sx-9,-1],[sx-5,-5],[sx+5,-5],[sx+9,-1],[sx+8,8],[sx+4,12],[sx-6,11],[sx-9,5]],skinDark);
   patch(c,h,[[sx-7,2],[sx-3,-1],[sx+4,-1],[sx+7,3],[sx+5,10],[sx-5,10],[sx-7,6]],skin);
   patch(c,h,[[sx-8,-4],[sx-3,-6],[sx+6,-5],[sx+8,-2],[sx-7,-1]],dark);
   if(profile){c.fillStyle='#090c0a';c.fillRect(Math.round(h.x+sx+side*3),Math.round(h.y-1),2,2);}
   else{c.fillStyle='#171916';c.fillRect(Math.round(h.x+sx-4),Math.round(h.y-1),3,2);c.fillRect(Math.round(h.x+sx+2),Math.round(h.y-1),3,2);}
   if(a.nightWildEyes){paintWildEye(c,a,Math.round(h.x+sx-3),Math.round(h.y-1));if(!profile)paintWildEye(c,a,Math.round(h.x+sx+3),Math.round(h.y-1));}
   patch(c,h,[[sx-4,2],[sx+4,2],[sx+3,5],[sx-3,5]],skinLight);c.fillStyle=ink;c.fillRect(Math.round(h.x+sx-3),Math.round(h.y+4),2,2);c.fillRect(Math.round(h.x+sx+2),Math.round(h.y+4),2,2);
   line(c,shift(h,sx-5,8),shift(h,sx+5,8),ink,1);
  }
  if(a.boss||a.templeKeeper)patch(c,h,[[-8,-13],[-5,-16],[-2,-13],[1,-16],[4,-13],[7,-15],[9,-11],[-8,-9]],'#b49b64');
 }});
 jobs.sort((u,v)=>u.depth-v.depth).forEach(j=>j.draw());
 if(a.state==='windup'&&!a.controlledAttack){c.strokeStyle='#f7b362';c.lineWidth=3;c.beginPath();c.arc(0,0,100,0,Math.PI*2);c.stroke();}
 c.restore();return q;
}
