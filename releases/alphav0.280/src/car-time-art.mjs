import {drawParticleEffect} from './particles.mjs';
import {carProject} from './car-projection.mjs';
import {burningTracks,wheelFireAge} from './car-time.mjs';
// Tiny analytic pixel clusters follow the existing car projection. Their
// positions are deterministic functions of the simulation phase; no spawned
// object arrays, random state, or retained trails to update each frame.
function star(c,x,y,large){
 x=Math.round(x);y=Math.round(y);
 c.fillStyle='#70dfff';c.fillRect(x-(large?2:1),y,large?5:3,1);
 if(large)c.fillRect(x,y-2,1,5);
 c.fillStyle='#f1fdff';c.fillRect(x,y,1,1);
}
export function drawTimeBarrierFront(c,v,g,fx,behind){
 if(!fx?.heat||((Math.cos(v.heading||0)>=0)!==behind))return;
 const count=3+Math.round(fx.heat*5),width=v.w||80,length=v.h||144;
 c.save();
 for(let i=0;i<count;i++){
  const t=(fx.phase*.77+i*.368)%1,side=(i%2===0?1:-1),spread=.23+((i*13)%7)*.037;
  const x=side*(width*spread+t*13),y=-length*.51-7-t*31,z=10+((i*11)%5)*5-t*5;
  const p=carProject(v,x,y,z),q=carProject(v,x,y+5+t*3,z);
  c.globalAlpha=fx.heat*(.38+.62*Math.sin(Math.PI*t));
  c.strokeStyle='#53c5ff';c.lineWidth=1;c.beginPath();c.moveTo(Math.round(p.x),Math.round(p.y));c.lineTo(Math.round(q.x),Math.round(q.y));c.stroke();
  star(c,p.x,p.y,i%3===0);
 }
 c.restore();
}
export function drawTimeBarrierSparks(c,v,g,fx){
 if(!fx?.flux)return;
 const side=Math.sin(v.heading||0)>=0?1:-1;
 const count=3+Math.round(fx.flux*4);
 c.save();
 for(let i=0;i<count;i++){
  const t=(fx.phase*.69+i*.281)%1,y=15+((i*17)%46)+5*t;
  const x=side*(37+4+t*(5+i%3)),z=44-(y-16)*.23+14*t;
  const p=carProject(v,x,y,z);
  c.globalAlpha=Math.sqrt(fx.flux)*.96*Math.sin(Math.PI*t);
  star(c,p.x,p.y,i%3===0);
 }
 c.restore();
}


function flame(c,p,time,seed,size){
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(size,size);
 drawParticleEffect(c,'campfire-flame',0,0,time+seed*.17,seed);
 drawParticleEffect(c,'cinder-trail',0,0,time,seed);
 c.restore();
}

export function wheelFlames(c,v,g,behind){
 const age=wheelFireAge(v,g.time);
 if(age<0||age>1.05)return;
 c.save();c.globalAlpha*=Math.min(1,(1.05-age)*3);
 for(const side of [-1,1])for(const axle of [-1,1]){
  if((side*Math.sin(v.heading)<0)!==behind)continue;
  const p=carProject(v,side*32,axle*42,1);
  flame(c,p,g.time,11+side*2+axle,.53);
 }
 c.restore();
}

export function drawBurningTracks(c,g){
 const west=!!g.trainTest.finalGame.western;
 for(const fire of burningTracks(g)){
  const age=g.time-fire.start;
  const trail=west===fire.arrival?fire.before.slice(-6).concat(fire.after):fire.before;
  c.save();c.globalAlpha*=Math.min(1,Math.max(0,(3.6-age)*.8));
  for(const side of [-1,1]){
   c.beginPath();
   const points=trail.map(p=>carProject({...p,kind:'time-machine'},side*32,42));
   for(const p of points)c.lineTo(p.x,p.y);
   for(const [width,color] of [[12,'#f54a1544'],[7,'#90331b'],[4,'#fa6a14'],[2,'#ffb12a']]){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
   }
   // Keep both tire beds alight even if another pane uses the particle budget.
   for(const [i,p] of points.entries()){
    const phase=i*13+side*7+Math.floor(g.time*14);
    const x=Math.round(p.x),y=Math.round(p.y),height=4+Math.round(3*Math.sin(phase*1.7));
    const lean=Math.sin(phase*.8)>0?1:-1;
    c.fillStyle='#ff6417';c.fillRect(x-3,y-2,7,3);
    c.fillRect(x-2+lean,y-height,4,height);
    c.fillStyle='#ffac28';c.fillRect(x+lean*2,y-height-2,2,3);
    c.fillStyle='#fff294';c.fillRect(x-1,y-Math.ceil(height*.6),2,Math.ceil(height*.6));
    if(i%4===0)flame(c,p,g.time,i+side+5,.66+.08*(i%3));
   }
  }
  c.restore();
 }
}
