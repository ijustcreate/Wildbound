import {X,Y,creek,unit} from './maple-court.mjs';
import {drawRedwoodSquirrel} from './redwood-fauna-art.mjs';
import {drawEasterButterfly} from './easter-butterflies.mjs';
import {drawSparrow} from './sparrow-art.mjs';
import {facingIndex} from './actor-projection.mjs';
import {insideSparrowShelter} from './sparrow-habitat.mjs';
import {fishRaster} from './northern-reef-life.mjs';

const nests=[[56,84],[76,87],[83,116],[115,87],[58,138],[132,146],[89,181],[140,142],[116,188],[190,284],[206,255],[213,310]];
const flocks=[[60,94],[88,108],[113,116],[130,129],[75,148],[101,160],[118,178],[145,104],[184,300],[226,264],[210,286]];
const flowers=[[70,114],[87,116],[117,114],[120,126],[139,129],[84,110],[106,147],[48,88],[121,94],[117,168],[91,157],[66,181],[152,147],[190,280],[233,262],[184,304],[226,306]];
const visible=(b,x,y,r)=>x>b.left-r&&x<b.right+r&&y>b.top-r&&y<b.bottom+r;
const ease=u=>u*u*(3-2*u);
const flightX=114,flightY=-45;
export function woodlandSparrowFlight(k){
 const r=ease(Math.min(1,(k%7.5)/2.6)),outbound=k<7.5;
 const d=outbound?r:1-r,sign=outbound?1:-1;
 return {dx:flightX*d,dy:flightY*d,lift:Math.sin(Math.PI*r),direction:facingIndex(sign*flightX,sign*flightY)};
}
export function woodlandLife(g,bounds,objects){
 const t=g.time||0;
 function queue(x,y,h,paint){
  if(visible(bounds,x,y,100))objects.push({depth:y+h,courtPaint:paint});
 }
 for(const [i,[u,v]] of nests.entries()){
  if(!visible(bounds,X(u),Y(v),160))continue;
  const k=(t+i*1.37)%9,back=k>=4.5,age=k%4.5;
  const progress=ease(Math.min(1,age/1.85)),side=i%2?1:-1;
  const d=back?1-progress:progress;
  const x=X(u)+side*(19+92*d),y=Y(v)+20+21*Math.sin(d*3.14)+12*d;
  const actor={x,y,tier:0,faceX:back?-side:side,moving:age<1.85,hop:Math.abs(Math.sin(progress*4*Math.PI))*6};
  queue(x,y,1,c=>drawRedwoodSquirrel(c,actor,t,.72));
 }
 for(const [i,[u,v]] of flocks.entries()){
  if(!visible(bounds,X(u),Y(v),230))continue;
  for(let j=0;j<3;j++){
   const id=i*3+j,k=(t+id*.37+i*2)%15,flight=k%7.5;
   const startX=X(u)+j*25-30,startY=Y(v)+26+Math.sin(id*3)*17;
   if(insideSparrowShelter(g,startX,startY)||insideSparrowShelter(g,startX+flightX,startY+flightY))continue;
   const {dx,dy,lift,direction}=woodlandSparrowFlight(k);
   const x=startX+dx,y=startY+dy,h=Math.round(lift*(46+j*8));
   queue(x,y,h,c=>{
    c.save();c.fillStyle='#2527374d';c.fillRect(Math.round(x)-5,Math.round(y),11,3);
    c.translate(Math.round(x),Math.round(y)-h);c.imageSmoothingEnabled=false;
    drawSparrow(c,direction,h?'fly':'perch',flight,id,t);c.restore();
   });
  }
 }
 for(const [i,[u,v]] of flowers.entries()){
  if(!visible(bounds,X(u),Y(v),135))continue;
  for(let j=0;j<2;j++){
   const a=t*(.69+j*.17)+i+j*3.5;
   const x=X(u)+Math.sin(a)*46,y=Y(v)+Math.cos(a*2)*17;
   const altitude=19+13*Math.sin(a*1.7);
   queue(x,y,altitude,c=>drawEasterButterfly(c,{x,y,altitude,phase:t*12+i*4+j,heading:Math.cos(a),flying:true}));
  }
 }
}

// The creek's decorative polyline extends beyond its rendered water. Keep the
// whole fish (including its school sway) inside the actual water footprint.
const habitatMargin=64;
const habitat={left:X(129)+habitatMargin,right:X(320)-habitatMargin,
 top:Y(110)+habitatMargin,bottom:Y(400)-habitatMargin};
let length=0;
const channel=creek.slice(1).flatMap(([u,v],i)=>{
 const [a,b]=creek[i],dx=X(u)-X(a),dy=Y(v)-Y(b),size=Math.hypot(dx,dy);
 let lo=0,hi=1;
 for(const [origin,delta,min,max] of [[X(a),dx,habitat.left,habitat.right],[Y(b),dy,habitat.top,habitat.bottom]]){
  if(!delta){if(origin<min||origin>max)return [];continue;}
  const t0=(min-origin)/delta,t1=(max-origin)/delta;
  lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
 }
 if(lo>=hi)return [];
 const span=(hi-lo)*size;
 const segment={x:X(a)+dx*lo,y:Y(b)+dy*lo,nx:dx/size,ny:dy/size,start:length,end:length+span};
 length+=span;return [segment];
});
export const MAPLE_FISH_COUNT=Math.ceil(length/(unit*14))*5;
export function fishAt(i,t){
 const school=Math.floor(i/5),slot=i%5,sign=school%2?1:-1;
 const phase=((school*unit*14+sign*t*(19+school%4*3)+slot*19+6*Math.sin(t+i))%(2*length)+2*length)%(2*length);
 let d=phase<length?phase:2*length-phase;
 // Slow into the turn instead of teleporting from one creek end to the other.
 const turn=32,inset=Math.min(d,length-d);
 if(inset<turn){const eased=inset*inset*(2*turn-inset)/(turn*turn);d=d<turn?eased:length-eased;}
 const index=channel.findIndex(v=>d<v.end),k=index<0?channel.length-1:index,s=channel[k];
 let nx=s.nx,ny=s.ny;
 const blend=(other,weight)=>{nx=nx*(1-weight)+other.nx*weight;ny=ny*(1-weight)+other.ny*weight;};
 if(k&&d-s.start<35)blend(channel[k-1],.5*(1-(d-s.start)/35));
 else if(k+1<channel.length&&s.end-d<35)blend(channel[k+1],.5*(1-(s.end-d)/35));
 const norm=Math.hypot(nx,ny);nx/=norm;ny/=norm;
 const lateral=21*Math.sin(.43*t+school)+13*Math.sin(i*2.6)+6*Math.sin(1.4*t+i);
 const a=d-s.start;
 const travel=sign*(phase<length?1:-1);
 return {x:s.x+s.nx*a-ny*lateral,y:s.y+s.ny*a+nx*lateral,
  direction:(Math.round(Math.atan2(ny*travel,nx*travel)*4/Math.PI)+8)%8};
}
export function drawMinnows(c,bounds,t){
 c.save();c.imageSmoothingEnabled=false;
 for(let i=0;i<MAPLE_FISH_COUNT;i++){
  const {x,y,direction}=fishAt(i,t);
  if(!visible(bounds,x,y,20))continue;
  const kind=i%5===0?'trout':'silverfish',kick=Math.floor(t*7+i)%4;
  const w=i%5===0?32:26,l=Math.round(x-w/2),top=Math.round(y-w/2);
  c.globalAlpha=.28;c.drawImage(fishRaster(kind,direction,kick,true),l+3,top+5,w,w);
  c.globalAlpha=.79;c.drawImage(fishRaster(kind,direction,kick),l,top,w,w);
 }
 c.restore();
}
