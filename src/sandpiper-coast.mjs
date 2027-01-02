import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function sandpiperHomes({id,x,y,tx,ty,random},habitat){
 if(random<.76)return [];
 const count=1+Math.floor((random*137)%3),homes=[];
 for(let i=0;i<count;i++)for(const off of [0,-12,12,-24,24,-36,36,-48,48,-60,60]){
  const along=(i-(count-1)/2)*24,p={x:x+tx*along+ty*off,y:y+ty*along-tx*off};
  if(!habitat(p.x,p.y)||homes.some(a=>dist(a,p)<14))continue;
  homes.push({...p,homeX:p.x,homeY:p.y,kind:'sandpiper',id:id+':sandpiper:'+i,group:id,tx,ty,phase:random*6.283+i*1.7,faceX:tx,faceY:ty,walk:0});break;
 }
 return homes;
}
// Short deliberate scuttles and pauses, not a continuously reversing sine path.
export function tickSandpiper(a,dt,time,players,habitat,shallow){
 dt=clamp(dt,0,.1);if(!dt)return;
 const human=players.filter(p=>p.hp>0&&!p.room&&!p.trainRide&&!p.vehicleId).map(p=>({p,d:dist(a,p)})).sort((p,q)=>p.d-q.d)[0];
 const h=a.motion??={heading:Math.atan2(a.faceY||0,a.faceX||1),speed:0,next:time,target:null,peck:0};
 const face=(x,y)=>{if(Math.hypot(x,y)<.01)return;const target=Math.atan2(y,x),delta=Math.atan2(Math.sin(target-h.heading),Math.cos(target-h.heading));h.heading+=clamp(delta,-dt*7.5,dt*7.5);a.faceX=Math.cos(h.heading);a.faceY=Math.sin(h.heading);};
 const candidates=(flight=false)=>{const picks=[],alongChoices=flight?[-112,-78,-48,48,78,112]:[-64,-42,-24,24,42,64];
  for(const along of alongChoices)for(const off of [0,-9,9,-18,18]){
   const p={x:a.homeX+a.tx*along+a.ty*off,y:a.homeY+a.ty*along-a.tx*off};
   const d=dist(p,a);if(!habitat(p.x,p.y)||d<(flight?32:8)||(!flight&&d>75))continue;
   if(!flight&&[.25,.5,.75].some(k=>!habitat(a.x+(p.x-a.x)*k,a.y+(p.y-a.y)*k)))continue;
   picks.push(p);
  }return picks;
 };
 if(a.flight){
  const f=a.flight;f.elapsed+=dt;const u=clamp(f.elapsed/f.duration,0,1),s=u*u*(3-2*u);
  a.x=f.x+(f.end.x-f.x)*s;a.y=f.y+(f.end.y-f.y)*s;a.flightHeight=Math.sin(Math.PI*u)*29;face(f.end.x-f.x,f.end.y-f.y);a.peck=0;
  if(u===1){a.flight=null;a.flightHeight=0;a.cooldown=time+1.2;h.next=time+.55;h.target=null;h.speed=0;}return;
 }
 const fleeing=!!(human&&human.d<85);
 if(human&&human.d<25&&time>=(a.cooldown||0)){
  const picks=candidates(true).filter(p=>dist(p,human.p)>60).sort((p,q)=>dist(q,human.p)-dist(p,human.p));
  if(picks.length){a.flight={x:a.x,y:a.y,end:picks[0],elapsed:0,duration:clamp(dist(a,picks[0])/100,.85,1.6)};a.flightHeight=1;a.moving=false;h.target=null;h.speed=0;return;}
 }
 if((fleeing&&!h.fleeing)||time>=h.next&&!h.target){
  const picks=candidates();
  if(fleeing)picks.sort((p,q)=>dist(q,human.p)-dist(p,human.p));
  else picks.sort((p,q)=>Math.sin(p.x*.027+p.y*.019+time*.5+a.phase)-Math.sin(q.x*.027+q.y*.019+time*.5+a.phase));
  h.target=picks[0]||null;h.next=time+(fleeing?.45:1.5);h.peck=0;
 }
 h.fleeing=fleeing;
 let targetSpeed=0,dx=0,dy=0;if(h.target){dx=h.target.x-a.x;dy=h.target.y-a.y;const d=Math.hypot(dx,dy);if(d<2){h.target=null;h.next=time+(fleeing?.05:.55+(.5+.5*Math.sin(a.phase+time))*1.2);}else{face(dx,dy);targetSpeed=Math.min(fleeing?67:32,d*4)*Math.max(0,Math.cos(Math.atan2(dy,dx)-h.heading));}}
 h.speed+=clamp(targetSpeed-h.speed,-dt*150,dt*125);a.moving=false;
 if(h.target&&h.speed>.2){const d=Math.hypot(dx,dy),travel=Math.min(d,h.speed*dt*Math.max(0,Math.cos(Math.atan2(dy,dx)-h.heading))),x=a.x+dx/d*travel,y=a.y+dy/d*travel;
  if(habitat(x,y)){a.x=x;a.y=y;a.walk=(a.walk||0)+travel*.62;a.moving=travel>.001;}else{h.target=null;h.speed=0;h.next=time+.45;}
 }
 const peckTarget=!fleeing&&!a.moving&&time<h.next-.1?Math.pow(Math.max(0,Math.sin((h.next-time)*4.1)),3):0;
 h.peck+=clamp(peckTarget-h.peck,-dt*7,dt*7);a.peck=h.peck;
 if(a.moving&&shallow(a.x,a.y)&&time>=(a.splashAt||0)){a.splash={x:a.x,y:a.y,until:time+.27};a.splashAt=time+.24;}
}
const ink='#493a31',leg='#604d3a',cream={outline:ink,shade:'#ad9a7e',body:'#e5d7b7',light:'#fff3d9'},sand={outline:ink,shade:'#846e55',body:'#b9a080',light:'#e0c7a0'};
export function drawSandpiper(c,a,time){
 c.save();
 if(a.splash&&a.splash.until>time&&!a.flight){const {x,y,until}=a.splash;c.fillStyle='#c9ecdf';c.globalAlpha=(until-time)/.27*.85;c.fillRect(Math.round(x-3),Math.round(y),2,1);c.fillRect(Math.round(x+2),Math.round(y-1),1,2);c.fillRect(Math.round(x+4),Math.round(y+1),2,1);c.globalAlpha=1;}
 const lift=a.flightHeight||0;c.fillStyle='rgba(35,42,37,.24)';c.fillRect(Math.round(a.x-4),Math.round(a.y-1),8,2);
 c.translate(Math.round(a.x),Math.round(a.y-lift));const d=facingIndex(a.faceX,a.faceY),p=v=>projectPoint(v,d),near=d<4?1:-1;
 const line=(x,y,color,width)=>pixelLine(c,p(x),p(y),color,width),poly=(points,color)=>pixelPolygon(c,points.map(p),color);
 const stride=a.moving&&!a.flight?Math.sin(a.walk||0)*3:0;
 const drawLeg=side=>{const swing=side*stride,toe=[side*1.5,1+swing,0],knee=[side*1.4,-.3-swing*.25,4];line([side*1.5,0,7],knee,leg);line(knee,toe,leg);line(toe,[side*1.5,3+swing,0],'#998061');};
 if(!a.flight)drawLeg(-near);
 const wing=side=>{const flap=Math.sin(time*19+a.phase)*6;if(a.flight){poly([[side*1,-1,9],[side*6,1,11+flap*.6],[side*13,-4,9+flap],[side*10,-7,8+flap],[side*4,-6,8]],ink);poly([[side*2,0,10],[side*6,0,11+flap*.6],[side*11,-4,9+flap],[side*4,-5,8]],'#b6a187');line([side*3,0,11],[side*9,-3,10+flap*.8],'#eee0c4');}else{poly([[side*2,3,10],[side*3,-2,11],[side*3,-7,8],[side*2,-3,7]],'#8b735b');line([side*3,1,10],[side*3,-4,9],'#d4bea0');}};
 wing(-near);poly([[-2,-4,9],[-1,-10,8],[1,-10,8],[2,-4,9]],ink);
 pixelVolume(c,[0,-1,9],3.4,5.4,2.9,d,sand,{key:'sandpiper-body',material:(x,y,z)=>z<-.12||y>.55?cream:sand});
 wing(near);if(!a.flight)drawLeg(near);
 const peck=Number(a.peck)||0,Y=4+peck*4,Z=13-peck*7;
 pixelVolume(c,[0,Y-1,Z-2],2,2.7,3.2,d,cream);
 pixelVolume(c,[0,Y,Z],2.35,2.9,2.4,d,sand,{key:'sandpiper-cap',material:(x,y,z)=>z>.26?sand:cream});
 if(d!==4){line([0,Y+2,Z],[0,Y+8,Z-1-peck*2],ink);line([0,Y+3,Z],[0,Y+5,Z-1],'#9b8364');}
 for(const side of d===0?[-1,1]:[near]){if(d===4)continue;line([side*2,Y-1,Z],[side*2,Y+1,Z],ink);const eye=p([side*2,Y+1,Z+1]);c.fillStyle='#281e19';c.fillRect(Math.round(eye.x),Math.round(eye.y),1,1);}
 c.restore();
}
