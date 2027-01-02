import {drawVoidSkiff} from './void-skiff-art.mjs';
import {carOccupantActor,carOccupantScale} from './car-interior.mjs';
import {carProject} from './car-projection.mjs';
import {waterAt} from './environment.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawPlayer,playerMotion} from './player-motion.mjs';
import {drawVehicleWater} from './vehicle-water.mjs';
import {drawMysteryMachine} from './mystery-machine-art.mjs';
import {isMysteryMachine} from './mystery-machine.mjs';

const shell={ink:'#273c46',base:'#a69078',shade:'#596b70',light:'#e4d9b5',pale:'#f0e6c5',trim:'#b99c70',
 red:'#a46f63',redLight:'#cc9b7c',glass:'#a1d6dd',vent:'#365863',blue:'#5baabd',ice:'#c7efe6'};
const hull=[[-.19,-.50],[.19,-.50],[.39,-.42],[.49,-.22],[.51,.13],[.42,.37],[.26,.51],
 [-.26,.51],[-.42,.37],[-.51,.13],[-.49,-.22],[-.39,-.42]];
const seats=[['driver',-.19,-.13],['front',.19,-.13],['rear-left',-.19,.19],['rear-right',.19,.19]];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const project=(v,lift)=>(x,y,z=0)=>carProject(v,x,y,z+lift);
const polygon=(c,points,color)=>pixelPolygon(c,points,color);
const line=(c,a,b,color,width=1)=>pixelLine(c,a,b,color,width);

function paintSides(c,shape,at,a,low,upper,palette){
 const sine=Math.sin(a),cosine=Math.cos(a);
 for(let i=0;i<shape.length;i++){
  const p=shape[i],q=shape[(i+1)%shape.length],dx=q[0]-p[0],dy=q[1]-p[1];
  if(dx*cosine-dy*sine>=0)continue;
  const light=(-dx*sine-dy*cosine)/Math.hypot(dx,dy);
  polygon(c,[at(...p,low),at(...q,low),at(...q,upper),at(...p,upper)],light>.3?palette[2]:light<-.4?palette[0]:palette[1]);
  line(c,at(...p,upper),at(...q,upper),palette[2]);
 }
}

function plate(c,at,v){
 const w=v.w||60,h=v.h||84,a=v.heading||0;
 const shellShape=hull.map(([x,y])=>[x*w,y*h]);
 const rim=shellShape.map(([x,y])=>[x*.96,y*.98]);
 paintSides(c,shellShape,at,a,6,14,[shell.ink,shell.shade,shell.base]);
 polygon(c,shellShape.map(([x,y])=>at(x,y,14)),shell.ink);
 polygon(c,rim.map(([x,y])=>at(x,y,15)),shell.light);
 polygon(c,[at(-w*.35,-h*.42,16),at(w*.17,-h*.47,16),at(w*.39,-h*.36,16),
  at(w*.32,-h*.24,16),at(-w*.35,-h*.22,16),at(-w*.44,-h*.27,16)],shell.pale);
 polygon(c,[at(-w*.34,h*.28,16),at(w*.34,h*.28,16),at(w*.27,h*.47,16),at(-w*.27,h*.47,16)],'#ccba94');
 for(const side of [-1,1]){
  const x=w*side;
  polygon(c,[at(x*.41,-h*.33,16),at(x*.48,-h*.21,16),at(x*.49,h*.17,16),at(x*.42,h*.38,16),
   at(x*.36,h*.32,16),at(x*.4,h*.12,16),at(x*.39,-h*.21,16)],shell.red);
  line(c,at(x*.45,-h*.22,17),at(x*.47,h*.15,17),shell.redLight);
  const headlight=[at(x*.16,-h*.49,13),at(x*.30,-h*.45,13),at(x*.33,-h*.43,17),at(x*.18,-h*.48,17)];
  polygon(c,headlight,shell.vent);
  line(c,at(x*.17,-h*.486,15),at(x*.28,-h*.463,15),shell.ice,2);
  line(c,at(x*.17,-h*.486,16),at(x*.24,-h*.474,16),'#f6edd1');
  line(c,at(x*.19,h*.49,13),at(x*.27,h*.45,14),v.braking?'#ed977b':shell.redLight,2);
 }
 line(c,at(0,-h*.465,17),at(0,-h*.29,17),shell.trim);
 line(c,at(-w*.12,-h*.4,17),at(w*.12,-h*.4,17),'#c8ac7e');
}

function thruster(c,at,v,time,side){
 const w=v.w||60,h=v.h||84,x=w*side,a=v.heading||0;
 const land=[[x*.39,h*.09],[x*.48,h*.01],[x*.6,h*.12],[x*.58,h*.37],[x*.48,h*.48],[x*.36,h*.37]];
 if(side<0)land.reverse();
 paintSides(c,land,at,a,3,13,[shell.ink,shell.vent,shell.base]);
 polygon(c,land.map(([u,y])=>at(u,y,13)),shell.ink);
 polygon(c,[at(x*.4,h*.104,14),at(x*.49,h*.045,14),at(x*.56,h*.13,14),at(x*.55,h*.34,14),
  at(x*.46,h*.43,14),at(x*.39,h*.34,14)],shell.base);
 line(c,at(x*.51,h*.14,15),at(x*.5,h*.33,15),shell.light,2);
 const flame=v.engineOn!==false?3+Math.round((1+Math.sin(time*13+side))*1.5+(v.powerPulse||0)*3):0;
 polygon(c,[at(x*.42,h*.34,5),at(x*.54,h*.31,5),at(x*.57,h*.43,5),at(x*.51,h*.48,0),
  at(x*.43,h*.47,-flame),at(x*.38,h*.39,2)],'#3c87a878');
 line(c,at(x*.48,h*.34,6),at(x*.46,h*.45,-flame),shell.blue,3);
 line(c,at(x*.48,h*.35,6),at(x*.46,h*.43,-flame*.72),shell.ice);
}

function fin(c,at,v,side){
 const w=v.w||60,h=v.h||84,x=w*side;
 const root=at(x*.42,h*.38,14),tail=at(x*.54,h*.53,17),tip=at(x*.62,h*.37,32),shoulder=at(x*.44,h*.22,15);
 polygon(c,[root,tail,tip,shoulder],shell.ink);
 polygon(c,[at(x*.44,h*.37,15),at(x*.53,h*.49,17),at(x*.598,h*.38,29),at(x*.451,h*.255,16)],shell.red);
 line(c,at(x*.598,h*.38,30),at(x*.459,h*.247,17),shell.light);
 line(c,at(x*.48,h*.37,19),at(x*.556,h*.43,21),shell.redLight);
}

function cockpitOutline(v,at){
 const w=v.w||60,h=v.h||84;
 const path=[[-.27,-.32],[.27,-.32],[.37,-.20],[.37,.18],[.29,.34],[-.29,.34],[-.37,.18],[-.37,-.20]];
 return path.map(([x,y])=>at(x*w,y*h,16));
}

function cabinBox(c,at,x,y,w,h,z,height,body,light){
 polygon(c,[at(x,y,z),at(x+w,y,z),at(x+w,y+h,z),at(x,y+h,z)],'#374848');
 polygon(c,[at(x,y+h,z),at(x+w,y+h,z),at(x+w,y+h,height),at(x,y+h,height)],body);
 polygon(c,[at(x,y,height),at(x+w,y,height),at(x+w,y+h,height),at(x,y+h,height)],light);
 line(c,at(x+1,y,height),at(x+w-1,y,height),'#b8b391');
}

function paintCabin(c,v,at,g){
 const w=v.w||60,h=v.h||84,a=v.heading||0;
 const depth=(x,y)=>x*Math.sin(a)+y*Math.cos(a);
 const outline=cockpitOutline(v,at);
 polygon(c,outline,'#304c52');
 const cut=cockpitOutline(v,(x,y,z)=>at(x*.88,y*.9,z));
 polygon(c,cut,'#556362');
 const queue=[];
 const box=(x,y,ww,hh,z,height,body,light)=>queue.push({depth:depth(x+ww/2,y+hh/2),
  draw:()=>cabinBox(c,at,x,y,ww,hh,z,height,body,light)});
 box(-w*.3,-h*.27,w*.60,6,15,21,'#37535b','#758582');
 box(-2,-h*.19,4,h*.35,15,19,'#3f5152','#766e62');
 for(const [id,xx,yy] of seats){
  const x=xx*w,y=yy*h,seatWidth=w*.25;
  box(x-seatWidth/2,y-7,seatWidth,13,15,19,'#405456','#778576');
  box(x-seatWidth/2,y+4,seatWidth,4,17,28,'#3c5151','#87927b');
  const playerId=v.seats?.[id]??v.occupants?.[id]??(id==='driver'?v.occupiedBy:null);
  const rider=(g.players||[]).find(p=>p.id===playerId&&p.hp>0);
  if(rider){
   const anchor=at(x,y,17);
   queue.push({depth:depth(x,y)+.5,draw(){
    const scale=carOccupantScale(rider);
    c.save();c.translate(Math.round(anchor.x),Math.round(anchor.y));c.scale(scale,scale);
    drawPlayer(c,carOccupantActor(rider,v,id),g.time||0,playerMotion);c.restore();
   }});
  }
 }
 const wheelX=-w*.19,wheelY=-h*.23;
 queue.push({depth:depth(wheelX,wheelY),draw(){
  const ring=Array.from({length:12},(_,i)=>{
   const t=i*Math.PI/6;
   return at(wheelX+Math.cos(t)*4,wheelY+Math.sin(t)*1.2,23+Math.sin(t)*2.3);
  });
  for(let i=0;i<ring.length;i++)line(c,ring[i],ring[(i+1)%ring.length],i<6?shell.ink:'#a8b3a0');
  const center=at(wheelX,wheelY,23);
  line(c,ring[1],center,'#7a8984');line(c,center,ring[7],'#232f36');
 }});
 queue.sort((p,q)=>p.depth-q.depth);
 for(const item of queue)item.draw();
 for(const off of [-8,1,8]){
  const light=at(off,-h*.268,21);
  rect(c,light.x,light.y,2,1,off===1?'#e0c794':shell.blue);
 }
}

function canopySections(v,at){
 const w=v.w||60,h=v.h||84;
 return [[-.33,.28,23],[-.17,.34,36],[.05,.35,43],[.23,.32,39],[.34,.26,24]].map(([y,span,roof])=>
  [[-1,17],[-.96,roof*.68],[-.73,roof-4],[-.31,roof],[.31,roof],[.73,roof-4],[.96,roof*.68],[1,17]]
   .map(([x,z])=>at(x*w*span,y*h,z)));
}

function paintCanopy(c,v,at){
 const ring=canopySections(v,at),a=v.heading||0;
 for(let panel=1;panel<ring.length;panel++){
  const rear=ring[panel-1],front=ring[panel];
  for(let edge=0;edge<rear.length-1;edge++){
   const side=edge<3?-1:1;
   const sheen=edge===3?'#bce3dc2c':Math.sin(a)*side>.25?'#78b4c530':'#7ba6b522';
   polygon(c,[rear[edge],rear[edge+1],front[edge+1],front[edge]],sheen);
  }
 }
 for(const section of [ring[0],ring[ring.length-1]]){
  for(let i=1;i<section.length;i++){
   line(c,section[i-1],section[i],'#466872',2);
   line(c,{x:section[i-1].x-1,y:section[i-1].y-1},{x:section[i].x-1,y:section[i].y-1},'#c4d2b3');
  }
 }
 for(const edge of [1,2,5,6]){
  const color=edge===2?'#e7edce9d':'#82afb3a7';
  for(let i=1;i<ring.length;i++)line(c,ring[i-1][edge],ring[i][edge],color);
 }
 const edges=[ring[1][2],ring[2][2],ring[2][3]];
 line(c,edges[0],edges[1],'#def5e396');line(c,edges[1],edges[2],'#def5e368');
}

function paintHovercar(c,g,v,lift){
 const at=project(v,lift),time=g.time||0;
 const side=Math.sin(v.heading||0)>=0?1:-1;
 thruster(c,at,v,time,-side);
 fin(c,at,v,-side);
 plate(c,at,v);
 paintCabin(c,v,at,g);
 paintCanopy(c,v,at);
 thruster(c,at,v,time,side);
 fin(c,at,v,side);
}

export function drawMuseumHovercar(c,g,v){
 if(v.voidSkiff)return drawVoidSkiff(c,g,v);
 if(isMysteryMachine(v)){drawMysteryMachine(c,g,v);drawVehicleWater(c,v);return;}
 const lift=9+Math.sin((g.time||0)*3.15+v.x*.012)*1.45;
 const surface=waterAt(g,v.x,v.y),wet=surface==='water'||surface==='shallow';
 if(wet){
  c.save();c.globalAlpha*=.22;
  c.translate(0,v.y*1.72+13);c.scale(1,-.72);
  paintHovercar(c,g,v,lift);c.restore();
  for(const [dx,w] of [[-22,17],[-5,27],[22,12]])rect(c,v.x+dx,v.y+15+dx%4,w,1,'#b3d6c974');
 }else{
  const shade=project(v,0);
  polygon(c,hull.map(([x,y])=>shade(x*(v.w||60)*1.05+3,y*(v.h||84)+7)),'#14222260');
 }
 paintHovercar(c,g,v,lift);
}
