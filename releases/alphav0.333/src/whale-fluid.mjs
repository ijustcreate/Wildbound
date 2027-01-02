import {WHALE_HULL,whaleBoatBlocked,whaleWaterWalkable} from './whale-layout.mjs';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const phase=t=>((t%38)+38)%38;
export function whaleTide(time){
 const t=phase(time),strength=t>=27&&t<35?Math.sin((t-27)/8*Math.PI):0;
 return {warning:t>=22&&t<27,surge:t>=27&&t<35,strength};
}
export function whaleInflow(time){
 const t=phase(time),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
 return smooth((t-22)/5)*(1-smooth((t-35)/3));
}
// Integral of the surge speed, used to advect the visible fish and water patterns.
export function whaleFlowDistance(time){
 const cycles=Math.floor(time/38),t=phase(time),u=clamp((t-27)/8);
 return cycles*16/Math.PI+8/Math.PI*(1-Math.cos(Math.PI*u));
}
export function whaleCurrent(x,y,time){
 const strength=whaleTide(time).strength,base=8+150*strength;
 let vx=base,vy=Math.sin(time*.8+y*.012)*7;
 // Deflect flow along the nearest hull edge before a swimmer reaches it.
 let nearest=null;
 for(let i=0;i<WHALE_HULL.length;i++){
  const [ax,ay]=WHALE_HULL[i],[bx,by]=WHALE_HULL[(i+1)%WHALE_HULL.length];
  const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy,t=clamp(((x-ax)*dx+(y-10-ay)*dy)/len);
  const distance=Math.hypot(x-ax-t*dx,y-10-ay-t*dy);
  if(!nearest||distance<nearest.distance)nearest={distance,dx,dy};
 }
 if(nearest&&nearest.distance<55){
  const influence=(1-nearest.distance/55)**2,sign=nearest.dx<0?-1:1;
  const length=Math.hypot(nearest.dx,nearest.dy),tx=sign*nearest.dx/length,ty=sign*nearest.dy/length;
  const side=y<300? -1:1;
  vx=base*(1-influence*.55)+base*tx*influence*.35;
  vy+=base*ty*influence*.65+side*base*influence*.65;
 }
 // The bow splits the incoming stream into the two channels.
 if(x>205&&x<365&&y>180&&y<420){
  const k=clamp(1-Math.abs(x-275)/90)*clamp(1-Math.abs(y-260)/160);
  vy+=(y<260?-1:1)*base*k*.9;
 }
 if(x>730){const funnel=clamp((x-730)/120);vy+=(330-y)*funnel*(.35+strength*.8);vx*=1+funnel*strength*.35;}
 return {x:vx,y:vy};
}
export function moveWhaleSwimmer(x,y,dx,dy,time=null){
 const pose=time===null?null:whaleBoatPose(time);
 const blocked=(a,b)=>{
  if(!pose)return whaleBoatBlocked(a,b);
  const u=a-530,v=b-340-pose.bob,cs=Math.cos(pose.angle),sn=Math.sin(pose.angle);
  return whaleBoatBlocked(530+u*cs+v*sn,340-u*sn+v*cs);
 };
 const clear=(a,b)=>whaleWaterWalkable(a,b)&&!blocked(a,b);
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));
 for(let i=0;i<steps;i++){
  const sx=dx/steps,sy=dy/steps;
  if(clear(x+sx,y+sy)){x+=sx;y+=sy;}
  else if(clear(x,y+sy)){y+=sy;}
  else if(clear(x+sx,y)){x+=sx;}
  else if(blocked(x+sx,y+sy)){
   const side=y<300?-1:1;
   if(clear(x,y+side*4))y+=side*4;
  }
 }
 return {x,y};
}
export function whaleFish(time){
 const travel=time*4+whaleFlowDistance(time)*155;
 return Array.from({length:15},(_,i)=>{
  const group=Math.floor(i/3),turn=time*.45+group*1.7;
  const u=((group*173+i%3*19+travel+Math.sin(turn)*24)%850+850)%850;
  const x=65+u,upper=group%3===0;
  let y=(upper?166+Math.sin(x*.016)*10:430+Math.sin(x*.012+group)*13)+(i%3-1)*9+Math.sin(time*2+i)*3;
  const funnel=Math.max(clamp((180-x)/115),clamp((x-770)/135));y+=(330-y)*funnel;
  const visible=whaleWaterWalkable(x,y)&&!whaleBoatBlocked(x,y);
  return {x,y,visible,alpha:Math.min(1,u/32,(850-u)/32),size:7+i%4*2,phase:time*6+i,dir:4+10.8*Math.cos(turn)+155*whaleTide(time).strength<0?-1:1};
 });
}
export function whaleBoatPose(time){
 return {bob:Math.sin(time*.85)*1.7+Math.sin(time*1.4)*.6+whaleTide(time).strength*Math.sin(time*2)*2.5,
  angle:Math.sin(time*.72)*.012+Math.sin(time*1.31)*.005+whaleTide(time).strength*Math.sin(time*1.8)*.034};
}
export function boatPoint(x,y,time){
 const {bob,angle}=whaleBoatPose(time),dx=x-530,dy=y-340;
 return {x:530+dx*Math.cos(angle)-dy*Math.sin(angle),y:340+dx*Math.sin(angle)+dy*Math.cos(angle)+bob};
}
export function withWhaleBoat(c,time,paint){
 c.save();applyWhaleBoat(c,time);
 try{paint();}finally{c.restore();}
}
export function applyWhaleBoat(c,time){
 const {bob,angle}=whaleBoatPose(time);c.translate(530,340+bob);c.rotate(angle);c.translate(-530,-340);
}
