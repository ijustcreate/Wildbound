import {carProject} from './car-projection.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawPlayer,playerModelFor,playerPose,projectPoint} from './player-motion.mjs';
import {carOccupantActor,carOccupantScale} from './car-interior.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {playerHunterPets} from './hunter-pets.mjs';

const hull=[[0,-54],[10,-42],[17,-24],[21,-1],[21,20],[17,37],[10,44],[-10,44],[-17,37],[-21,20],[-21,-1],[-17,-24],[-10,-42]];
const seats={driver:[0,27],front:[0,-22],'rear-left':[-11,1],'rear-right':[11,1]};
const line=pixelLine,poly=pixelPolygon;
function ring(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.strokeStyle=color;c.lineWidth=1;c.stroke();
}
function drawWake(c,g,v){
 for(const mark of v.wake||[]){
  const age=g.time-mark.at;if(age<0||age>1.4)continue;
  const side=4+age*16;
  for(const sign of [-1,1]){
   const x=mark.x+sign*side*Math.cos(mark.heading),y=mark.y+sign*side*Math.sin(mark.heading)*.7;
   line(c,{x,y},{x:x-3*Math.sin(mark.heading),y:y+2*Math.cos(mark.heading)},'rgba(198,148,255,'+(.8*(1-age/1.4))+')',2);
  }
 }
 for(let i=0;i<3;i++){
  const phase=((g.time||0)*.57+i/3)%1;
  ring(c,v.x,v.y+3,11+phase*27,3+phase*9,'rgba(203,156,255,'+(.65*(1-phase))+')');
 }
}
function drawFerryman(c,x,y,time,actor){
 c.save();c.translate(Math.round(x),Math.round(y+Math.sin(time*2)*.6));
 const shape=(color,pts)=>poly(c,pts.map(([x,y])=>({x,y})),color);
 shape('#17162c',[[-6,0],[-5,-13],[-8,-20],[-5,-27],[0,-31],[5,-29],[8,-22],[5,-15],[8,0],[3,-2],[1,1],[-2,-2]]);
 shape('#47425c',[[-6,-21],[-4,-27],[0,-30],[4,-28],[1,-27],[-3,-23],[-3,-19]]);
 shape('#b8b3ad',[[-3,-23],[2,-25],[5,-22],[4,-18],[2,-18],[2,-16],[-1,-17],[-1,-19],[-3,-20]]);
 c.fillStyle='#352c44';c.fillRect(-2,-22,2,2);c.fillRect(2,-22,2,2);
 shape('#383747',[[-4,-17],[0,-14],[3,-15],[1,-8],[4,-1],[-1,-4],[-5,-2]]);
 c.fillStyle='#dba465';c.fillRect(-1,-15,3,3);
 line(c,{x:4,y:-13},{x:9,y:-16},'#d1c9b8',2);
 if(actor.flash>0){c.fillStyle='#ffe4bc';c.fillRect(0,-22,2,2);}
 c.restore();
}
function helm(c,g,v,at,rider,captain){
 const anchor=at(0,27,0),d=(v.heading+Math.PI)*4/Math.PI;
 const a=(v.wheelAngle||0)*1.8,grip=t=>[6.4*Math.cos(t+a),7,17+6.4*Math.sin(t+a)];
 const p=vec=>projectPoint(vec,d);
 c.save();c.translate(anchor.x,anchor.y);
 const paintWheel=()=>{
  const center=p([0,7,17]);line(c,p([0,7,0]),center,'#80543d',4);
  for(let i=0;i<16;i++){
   const t=i*Math.PI/8;line(c,p(grip(t)),p(grip(t+Math.PI/8)),'#e3ab73',2);
   if(i%4===0)line(c,center,p(grip(t)),'#a87850',1);
  }
 };
 if(Math.cos(v.heading)>0)paintWheel();
 if(rider){
  const actor={...carOccupantActor(rider,v),animationAction:'idle'};
  const scale=carOccupantScale(rider);
  const model=playerModelFor(actor),pose=playerPose(actor,g.time,model);
  for(const [side,angle,sign] of [['L',Math.PI,-1],['R',0,1]]){
   const hand=grip(angle).map(n=>n/scale);pose['hand'+side]=hand;pose['elbow'+side]=[sign*6,3,(hand[2]+16)/2];
  }
  c.save();c.scale(scale,scale);drawPlayer(c,actor,g.time,model,pose);c.restore();
 }else if(captain)drawFerryman(c,0,0,g.time,captain);
 if(Math.cos(v.heading)<=0)paintWheel();
 c.restore();
}
export function drawVoidSkiff(c,g,v){
 c.save();c.globalAlpha*=v.fading??1;
 drawWake(c,g,v);
 const bob=17+Math.sin(g.time*2.6)*1.7;
 const at=(x,y,z)=>carProject(v,x,y,bob+z);
 const deck=(x,y)=>Math.max(0,(-y-29)*.22,(y-29)*.12);
 const shell=(scale,z)=>hull.map(([x,y])=>at(x*scale,y*scale,z+deck(x,y)));
 const skirts=[...hull.keys()].sort((a,b)=>shellDepth(a)-shellDepth(b));
 function shellDepth(i){const [x,y]=hull[i],[xx,yy]=hull[(i+1)%hull.length];return (x+xx)*Math.sin(v.heading)+(y+yy)*Math.cos(v.heading);}
 for(const [low,high,lowScale,topScale,colors] of [
  [-13,-10,.69,.81,['#9568bd','#d2a0ff']],[-10,-5,.81,.92,['#342742','#594261']],
  [-5,-1,.92,.96,['#483954','#786183']],[-1,0,.96,.97,['#2b213a','#382d49']],
  [0,6,.97,1,['#33283f','#594461']],[6,8,1,1,['#a76b55','#e8ae82']]]){
  const base=shell(lowScale,low),top=shell(topScale,high);
  for(const i of skirts){const j=(i+1)%hull.length;poly(c,[base[i],base[j],top[j],top[i]],colors[Number(i>6)]);}
 }
 poly(c,shell(1,8),'#cc926d');poly(c,shell(.92,8),'#695361');
 for(let y=-36;y<38;y+=6){
  const w=y< -24?9:y>29?12:17;
  line(c,at(-w,y,8),at(w,y,8),'#4a3c51');
 }
 const floor=(x,y,z)=>at(x,y,8+z);
 const crew=g.players.filter(q=>q.vehicleId===v.id),captain=v.ferryService?{flash:0}:!v.captainDefeated&&g.enemies?.find(e=>e.skiffCaptain&&e.hp>0);
 const queue=[];
 const add=(x,y,draw)=>queue.push({depth:x*Math.sin(v.heading)+y*Math.cos(v.heading),draw});
 for(const i of skirts){
  const j=(i+1)%hull.length,[x,y]=hull[i],[xx,yy]=hull[j];
  add((x+xx)/2,(y+yy)/2,()=>{
   const z=8+deck(x,y),zz=8+deck(xx,yy);
   line(c,at(x,y,z),at(x,y,z+4),'#654558',2);
   line(c,at(x,y,z+4),at(xx,yy,zz+4),'#bc8879',2);
   line(c,at(x,y,z+5),at(xx,yy,zz+5),'#e4b08b');
  });
 }
 add(0,27,()=>helm(c,g,v,floor,crew.find(q=>q.vehicleSeat==='driver'),captain));
 for(const owner of crew){
  const [x,y]=seats[owner.vehicleSeat]||seats.front;
  if(owner.vehicleSeat!=='driver')add(x,y,()=>{
   const a=floor(x,y,0),scale=carOccupantScale(owner);c.save();c.translate(a.x,a.y);c.scale(scale,scale);
   drawPlayer(c,carOccupantActor(owner,v,owner.vehicleSeat),g.time);c.restore();
  });
  playerHunterPets(owner).forEach((pet,i)=>{
   const px=x+(i%2?7:-7),py=y-10-Math.floor(i/2)*5;
   add(px,py,()=>drawHunterPet(c,{...pet,...floor(px,py,0),jumpHeight:0,groundHeight:0,owlHeight:0,roostHeight:0,swimming:false},owner,g.time,19,{portrait:true}));
  });
 }
 add(0,-49,()=>{
  const foot=floor(0,-48,4),lamp=floor(0,-48,24);
  const end=at(0,-192,19);
  const grad=c.createLinearGradient(lamp.x,lamp.y,end.x,end.y);grad.addColorStop(0,'#ffdc8977');grad.addColorStop(1,'#ffe6ab00');
  c.fillStyle=grad;c.beginPath();c.moveTo(lamp.x,lamp.y);
  for(const p of [at(-37,-192,18),at(37,-192,18)])c.lineTo(p.x,p.y);c.fill();
  line(c,foot,lamp,'#815e49',3);line(c,foot,{x:foot.x,y:lamp.y},'#e5ad6c');
  const x=Math.round(lamp.x),y=Math.round(lamp.y);
  for(const [dx,dy,w,h,color] of [[-5,-6,10,2,'#9b7150'],[-4,-4,8,9,'#744f45'],[-3,-4,6,7,'#ffc879'],[-1,-3,2,5,'#fff4cc'],[-4,4,8,2,'#d19759'],[-2,-8,4,2,'#e6b77e']]){
   c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h);
  }
 });
 queue.sort((a,b)=>a.depth-b.depth).forEach(e=>e.draw());c.restore();
}
