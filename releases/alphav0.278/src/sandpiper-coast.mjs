import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function sandpiperHomes({id,x,y,tx,ty,random},habitat){
 if(random<.42)return [];
 const count=1+Math.floor((random*137)%3),homes=[];
 for(let i=0;i<count;i++)for(const off of [-18,-30,12,-44,26,0]){
  const along=(i-(count-1)/2)*24,p={x:x+tx*along+ty*off,y:y+ty*along-tx*off};
  if(!habitat(p.x,p.y)||homes.some(a=>dist(a,p)<14))continue;
  homes.push({...p,homeX:p.x,homeY:p.y,kind:'sandpiper',id:id+':sandpiper:'+i,group:id,tx,ty,phase:random*6.283+i*1.7,faceX:tx,faceY:ty,walk:0});break;
 }
 return homes;
}
export function tickSandpiper(a,dt,time,players,habitat,shallow){
 const human=players.filter(p=>p.hp>0&&!p.room&&!p.trainRide&&!p.vehicleId).map(p=>({p,d:dist(a,p)})).sort((p,q)=>p.d-q.d)[0];
 const face=(x,y)=>{if(Math.hypot(x,y)>.01){a.faceX=x;a.faceY=y;}};
 if(a.flight){
  const f=a.flight;f.elapsed+=dt;const u=clamp(f.elapsed/f.duration,0,1),s=u*u*(3-2*u);
  a.x=f.x+(f.end.x-f.x)*s;a.y=f.y+(f.end.y-f.y)*s;a.flightHeight=Math.sin(Math.PI*u)*29;face(f.end.x-f.x,f.end.y-f.y);
  if(u===1){a.flight=null;a.flightHeight=0;a.cooldown=time+.8;}return;
 }
 if(human&&human.d<25&&time>=(a.cooldown||0)){
  const picks=[];for(const along of [-112,-78,-48,48,78,112])for(const off of [0,-12,12]){
   const p={x:a.homeX+a.tx*along+a.ty*off,y:a.homeY+a.ty*along-a.tx*off};
   if(habitat(p.x,p.y)&&dist(p,human.p)>60&&dist(p,a)>35)picks.push(p);
  }
  picks.sort((p,q)=>dist(q,human.p)-dist(p,human.p));
  if(picks.length){a.flight={x:a.x,y:a.y,end:picks[0],elapsed:0,duration:clamp(dist(a,picks[0])/120,.7,1.35)};a.flightHeight=1;a.moving=false;face(picks[0].x-a.x,picks[0].y-a.y);return;}
 }
 const fleeing=human&&human.d<85,offset=Math.sin(time*.85+a.phase)*55,along=(a.x-a.homeX)*a.tx+(a.y-a.homeY)*a.ty;
 const away=fleeing?Math.sign((a.x-human.p.x)*a.tx+(a.y-human.p.y)*a.ty)||1:Math.sign(offset-along),speed=fleeing?70:Math.abs(offset-along)>4?35:0;
 a.peck=!fleeing&&speed===0&&Math.sin(time*7+a.phase)>.5;a.moving=false;
 for(const side of [away,-away]){
  if(!speed)break;
  const dx=a.tx*speed*dt*side,dy=a.ty*speed*dt*side,x=a.x+dx,y=a.y+dy;
  if(Math.hypot(x-a.homeX,y-a.homeY)>120||!habitat(x,y))continue;
  a.x=x;a.y=y;face(dx,dy);a.walk=(a.walk||0)+speed*dt*.31;a.moving=true;break;
 }
 if(a.moving&&shallow(a.x,a.y)&&time>=(a.splashAt||0)){a.splash={x:a.x,y:a.y,until:time+.27};a.splashAt=time+.17;}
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
 const wing=side=>{const flap=Math.sin(time*23+a.phase)*6;if(a.flight){poly([[side*1,-1,9],[side*6,1,11+flap*.6],[side*13,-4,9+flap],[side*10,-7,8+flap],[side*4,-6,8]],ink);poly([[side*2,0,10],[side*6,0,11+flap*.6],[side*11,-4,9+flap],[side*4,-5,8]],'#b6a187');line([side*3,0,11],[side*9,-3,10+flap*.8],'#eee0c4');}else{poly([[side*2,3,10],[side*3,-2,11],[side*3,-7,8],[side*2,-3,7]],'#8b735b');line([side*3,1,10],[side*3,-4,9],'#d4bea0');}};
 wing(-near);poly([[-2,-4,9],[-1,-10,8],[1,-10,8],[2,-4,9]],ink);
 pixelVolume(c,[0,-1,9],3.4,5.4,2.9,d,sand,{key:'sandpiper-body',material:(x,y,z)=>z<-.12||y>.55?cream:sand});
 wing(near);if(!a.flight)drawLeg(near);
 const peck=a.peck?1:0,Y=4+peck*4,Z=13-peck*7;
 pixelVolume(c,[0,Y-1,Z-2],2,2.7,3.2,d,cream);
 pixelVolume(c,[0,Y,Z],2.35,2.9,2.4,d,sand,{key:'sandpiper-cap',material:(x,y,z)=>z>.26?sand:cream});
 if(d!==4){line([0,Y+2,Z],[0,Y+8,Z-1-peck*2],ink);line([0,Y+3,Z],[0,Y+5,Z-1],'#9b8364');}
 for(const side of d===0?[-1,1]:[near]){if(d===4)continue;line([side*2,Y-1,Z],[side*2,Y+1,Z],ink);const eye=p([side*2,Y+1,Z+1]);c.fillStyle='#281e19';c.fillRect(Math.round(eye.x),Math.round(eye.y),1,1);}
 c.restore();
}
