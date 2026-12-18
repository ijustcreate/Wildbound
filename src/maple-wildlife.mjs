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

// Parametrize by distance so fish maintain speed through short creek bends.
let length=0;
const channel=creek.slice(1).map(([u,v],i)=>{
 const [a,b]=creek[i],dx=X(u)-X(a),dy=Y(v)-Y(b),size=Math.hypot(dx,dy);
 const segment={x:X(a),y:Y(b),nx:dx/size,ny:dy/size,start:length,end:length+size};
 length+=size;return segment;
});
export function fishAt(i,t){
 const school=Math.floor(i/5),slot=i%5,sign=school%2?1:-1;
 const d=((school*unit*14+sign*t*(19+school%4*3)+slot*19+6*Math.sin(t+i))%length+length)%length;
 const s=channel.find(v=>d<v.end)??channel.at(-1);
 const lateral=21*Math.sin(.43*t+school)+13*Math.sin(i*2.6)+6*Math.sin(1.4*t+i);
 const a=d-s.start;
 return {x:s.x+s.nx*a-s.ny*lateral,y:s.y+s.ny*a+s.nx*lateral,
  direction:(Math.round(Math.atan2(s.ny*sign,s.nx*sign)*4/Math.PI)+8)%8};
}
export function drawMinnows(c,bounds,t){
 c.save();c.imageSmoothingEnabled=false;
 for(let i=0;i<Math.ceil(length/(unit*14))*5;i++){
  const {x,y,direction}=fishAt(i,t);
  if(!visible(bounds,x,y,20))continue;
  const kind=i%5===0?'trout':'silverfish',kick=Math.floor(t*7+i)%4;
  const w=i%5===0?32:26,l=Math.round(x-w/2),top=Math.round(y-w/2);
  c.globalAlpha=.28;c.drawImage(fishRaster(kind,direction,kick,true),l+3,top+5,w,w);
  c.globalAlpha=.79;c.drawImage(fishRaster(kind,direction,kick),l,top,w,w);
 }
 c.restore();
}
