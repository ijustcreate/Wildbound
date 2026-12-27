import {holidayWorldPoint,holidaySceneScale} from './holiday-size.mjs';
import {block,shape,line} from './diagon-shop-brush.mjs';

const town='holiday-christmas',pond=holidayWorldPoint(town,{x:8080,y:4847});
export const layer=g=>g?.trainTest?.design?.activeRoom||null;
export function carsAt(center,angle,scale=1,ending){
 const cars=[];
 for(let i=0;i<(['elves','mice'].includes(ending)?4:2);i++){
  const a=angle-i*.39,dx=62*Math.cos(a),dy=50*Math.sin(a);
  cars.push({x:center.x+dx*scale,y:center.y+dy*scale,yaw:Math.atan2(50*Math.cos(a),-62*Math.sin(a)),scale,i,ending});
 }
 return cars;
}
export const pondEnding=g=>g.players.map(p=>p.field?.holidayProgress?.stories?.christmas).find(s=>s==='elves'||s==='mice');
function cars(g,back=0){
 const room=layer(g),out=room===town?carsAt(pond,(g.trainTest.time-back)*.46,holidaySceneScale(town),pondEnding(g)):[];
 for(const toy of g?.toyTrains||[])if(toy.remaining>0&&toy.layer===room)out.push(...carsAt(toy,toy.angle-back*.85));
 return out;
}
const local=(p,a)=>[(p.x-a.x)*Math.cos(a.yaw)+(p.y-a.y)*Math.sin(a.yaw),(p.y-a.y)*Math.cos(a.yaw)-(p.x-a.x)*Math.sin(a.yaw)];
const roof=a=>(a.i?16:19)*a.scale;
function onTop(p,a){
 const [x,y]=local(p,a);
 return Math.abs(x+(a.i?0:3*a.scale))<=9*a.scale&&Math.abs(y)<=8*a.scale;
}
export function miniSupport(g,p){
 if(p.room||p.trainRide||!g||(!g.toyTrains?.length&&layer(g)!==town))return 0;
 const a=cars(g).find(a=>onTop(p,a));return a?roof(a):0;
}
export function tickMini(g,dt,primary=true){
 if(primary&&g.toyTrains?.length){
  for(const toy of g.toyTrains)if(toy.remaining!=null){toy.remaining-=dt;toy.angle+=dt*.85;}
  g.toyTrains=g.toyTrains.filter(t=>t.remaining==null||t.remaining>1e-7);
 }
 if(!g.toyTrains?.length&&layer(g)!==town)return;
 const now=cars(g),old=cars(g,dt);
 for(const p of g.players){
  if(p.room||p.trainRide||p.vehicleId||p.hp<=0||p.pirateRide)continue;
  function move(x,y){
   if(g.blocked?.(x,y,p.radius||7,false,false,false,0,0,false,p))return false;
   p.x=x;p.y=y;return true;
  }
  const k=old.findIndex(a=>onTop(p,a)&&Math.abs(p.groundHeight-roof(a))<.1);
  if(k>=0&&!p.jumpHeight){
   const a=now[k],u=old[k],[x,y]=local(p,u);
   move(a.x+x*Math.cos(a.yaw)-y*Math.sin(a.yaw),a.y+y*Math.cos(a.yaw)+x*Math.sin(a.yaw));continue;
  }
  for(const a of now){
   const r=12*a.scale+5,d=Math.hypot(p.x-a.x,p.y-a.y);
   if(d>=r||Math.max(p.jumpHeight||0,p.groundHeight||0)>=roof(a)-.1)continue;
   const angle=d?Math.atan2(p.y-a.y,p.x-a.x):a.yaw;
   for(const offset of [0,.6,-.6,1,-1])if(move(p.x+(r-d)*Math.cos(angle+offset),p.y+(r-d)*Math.sin(angle+offset)))break;
  }
 }
}
export function paintCar(c,a,time){
 const cs=Math.cos(a.yaw),sn=Math.sin(a.yaw),ink='#292136',gold='#f4b456';
 const point=(x,y,z)=>[Math.round(x*cs-y*sn),Math.round((x*sn+y*cs)*.72-z)];
 function box(x,y,z,w,d,h,color,shade,light){
  const q=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];
  const top=q.map(([u,v])=>point(u,v,z+h)),base=q.map(([u,v])=>point(u,v,z));
  for(const i of [cs>0?2:0,sn>0?1:3]){
   const j=(i+1)%4;shape(c,i%2?shade:color,[base[i],base[j],top[j],top[i]]);
   line(c,ink,...base[i],...base[j]);
  }
  shape(c,light,top);
 }
 block(c,-10,-1,21,5,'#28334b55');
 for(const x of [-6,6])for(const y of [-6,6]){
  const [u,v]=point(x,y,2);block(c,u-3,v-2,6,5,ink);block(c,u-1,v,3,2,gold);
 }
 box(-10,-6,4,20,12,3,'#a83432','#70273b',gold);
 if(a.i){
  box(-9,-5,7,18,10,4,'#257265','#1c424a','#80adaa');
  for(const x of [-5,4]){
   box(x-4,-4,11,8,8,5,a.ending?'#be9275':'#c0423e','#7d3344',a.ending?'#d1a27d':'#f78559');
   if(a.ending==='elves')box(x-3,-3,16,6,6,3,'#a83a43','#8f243e','#df6550');
   else if(a.ending==='mice')for(const y of [-3,3])block(c,...point(x,y,17),3,3,'#a87669');
   else box(x-1,-4,11,2,8,5,gold,gold,'#ffe79f');
  }
 }else{
  box(0,-5,7,10,10,6,'#245857','#193d46','#448c7d');
  box(-9,-5,7,10,10,10,'#b32f3c','#79263a','#e55438');
  for(const y of [-5,5])box(-7,y,10,6,1,6,'#ffd977',gold,'#fff2b3');
  box(-11,-7,17,14,14,2,'#282438',ink,'#54445a');
  box(5,-2,13,4,4,4,ink,ink,gold);box(4,-3,17,6,6,2,'#934134',gold,ink);
  block(c,...point(10,0,10),3,3,'#fff6a9');
  for(let j=0;j<4;j++){
   const f=(time*1.25+j/4)%1;block(c,...point(5-f*12,0,21+f*12),2+4*f,3,'#ffffff86');
  }
 }
}
export function drawToys(c,g){
 for(const toy of g.toyTrains||[]){
  if(!(toy.remaining>0)||toy.layer!==layer(g))continue;
  c.save();c.translate(toy.x,toy.y);
  const at=(a,r)=>[(62+r)*Math.cos(a),(50+r)*Math.sin(a)];
  for(let i=0;i<48;i++)line(c,'#764b33',...at(i*Math.PI/24,-8),...at(i*Math.PI/24,8),4);
  for(const r of [-5,5])for(let i=0;i<72;i++){
   const p=at(i*Math.PI/36,r),q=at((i+1)*Math.PI/36,r);
   line(c,'#2c2731',...p,...q,3);line(c,'#b5b5a8',...p,...q);
  }
  for(const a of carsAt({x:0,y:0},toy.angle).sort((a,b)=>a.y-b.y)){
   c.save();c.translate(Math.round(a.x),Math.round(a.y));paintCar(c,a,g.time);c.restore();
  }
  c.restore();
 }
}
