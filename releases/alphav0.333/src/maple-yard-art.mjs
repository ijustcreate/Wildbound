import {LEFT_NEIGHBOR_BALL_KEY} from './maple-yard-layout.mjs';
import {neighborBackyardBall} from './backyard-ball.mjs';
import {drawLobbyPlayBall} from './lobby-prop-art.mjs';
import {waterPlantActor} from './water-plant-action.mjs';
import {drawWaterPlantTarget} from './watering-can-art.mjs';
import {yardBroken} from './maple-court.mjs';
import {facingIndex,directionVector,playerModelFor,playerProjector} from './player-motion.mjs';
import {scooterRiderGeometry} from './scooter-rider-pose.mjs';
import {bicycleRiderGeometry} from './bicycle-rider-pose.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
import {championPower} from './arena-drink-state.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
import {growthScale} from './strange-mushroom.mjs';
import {borrower,parking,visibleYardActivity,pongBall,yardRideAway,grillPresentation,sandcastleStage} from './maple-yard-play.mjs';
import {drawFurniture} from './house-render.mjs';
import {residents} from './maple-court-people.mjs';
import {houseSeatPose,houseSeatDepth} from './house-chair-seating.mjs';

const ink='#332832',wood='#824732',oak='#b26d43',light='#d99860',cream='#ffdfa3',red='#b84738',gold='#edaa3d',leaf='#507543',lime='#95b34e',teal='#367974',steel='#596574',silver='#a2b2ac';
function brush(c){
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(x,y,X,Y,color,size=2)=>{
  const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
  for(let i=0;i<=n;i++)box(x+(X-x)*i/n,y+(Y-y)*i/n,size,size,color);
 };
 const oval=(x,y,w,h,color)=>{
  for(let i=-h;i<=h;i++){
   const r=Math.round(w*Math.sqrt(1-i*i/((h+.25)**2)));
   box(x-r,y+i,2*r+1,1,color);
  }
 };
 const plank=(x,y,w,h,color=oak,shine=light)=>{
  if(w<5||h<5)return box(x,y,w,h,color);
  box(x+1,y,w-2,h,ink);box(x,y+1,w,h-2,ink);
  box(x+1,y+1,w-2,h-3,color);box(x+2,y+1,w-4,1,shine);
  box(x+1,y+h-3,w-2,1,'#281b2d66');
  box(x+w-3,y+2,2,h-5,'#301a2b40');
  if(w>15&&color===wood)for(let i=0;i<3;i++)box(x+3+i*(w-8)/4,y+3+(i*3)%(h-4),4,1,'#532f29');
 };
 return {box,line,oval,plank};
}
function bike(c,t,color){
 const {box,line,oval}=brush(c);
 for(const x of [-15,15]){
  for(let j=0;j<6;j++)line(x,-9,x+8*Math.cos(t+j*1.047),-9+8*Math.sin(t+j*1.047),'#a2b1a4',1);
  for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
   const d=i*i+j*j;
   if(d>53&&d<=109)box(x+i,-9+j,1,1,d<73?(j<2?silver:steel):d>91&&i+j<-4?'#65535a':ink);
  }
  box(x-2,-11,5,5,ink);box(x-1,-10,3,2,silver);
 }
 for(const [x,y,u,v] of [[-15,-9,-6,-20],[-15,-9,0,-9],[0,-9,-7,-23],[0,-9,10,-21],[-6,-20,10,-21],[15,-9,8,-27]]){
  line(x-1,y-1,u-1,v-1,ink,4);line(x,y,u,v,color);line(x,y,u,v,color===red?'#f38756':'#6bac99',1);
 }
 box(-11,-24,10,4,ink);box(-10,-24,7,1,light);box(-12,-23,2,2,wood);box(6,-28,9,3,ink);box(9,-25,2,4,silver);
 oval(0,-9,4,4,ink);line(0,-9,4*Math.cos(t),-9+4*Math.sin(t),silver);
}
// Project the ride in its own forward/across/height space. Wheel spokes and
// pedals share the travel phase; front/back ends have distinct lights.
function rideView(a){
 const [x,y]=directionVector(facingIndex(a.faceX||0,a.faceY||0));
 return [x,y];
}
function rollingRide(c,a,s,color,rider){
 const [x,y]=rideView(a),cycle=s.spin||0,scoot=s.action==='scoot';
 const {box,line,oval}=brush(c);
 const project=(u,v,z)=>[u*x+v*y,(u*y-v*x)*.56-z];
 const put=(p,w,h,col)=>box(p[0]-w/2,p[1]-h/2,w,h,col);
 const stroke=(a,b,col,n)=>line(...project(...a),...project(...b),col,n);
 const axle=scoot?11:15,r=scoot?4:9;
 oval(0,1,Math.round(7+15*Math.abs(x)),Math.round(3+7*Math.abs(y)),'#27213055');
 const tire=(u)=>{
  const at=project(u,0,r);
  oval(...at,Math.max(2,Math.round(r*Math.abs(x))),r,ink);
  const rx=Math.max(1,Math.round((r-2)*Math.abs(x)));
  oval(...at,rx,r-1,steel);
  oval(...at,Math.max(1,rx-1),r-2,'#625b62');
  for(let k=0;k<3;k++){
   const p=cycle+k*2.0944;
   line(...at,at[0]+Math.cos(p)*rx,at[1]+Math.sin(p)*(r-2),silver,1);
  }
  put(at,3,3,scoot?gold:silver);
 };
 const frame=(a,b)=>{
  stroke(a,b,ink,4);stroke(a,b,color,2);
 };
 const rear=[-axle,0,r],front=[axle,0,r],seat=[-7,0,23],crank=[1,0,9];
 tire(y>=0?-axle:axle);
 if(scoot){
  frame([-12,0,4],[11,0,4]);
  frame([11,0,4],[9,0,25]);
  stroke([9,-5,25],[9,5,25],ink,3);
  stroke([9,-4,25],[9,4,25],teal,2);
 }else{
  const fork=[8,0,23];
  for(const pair of [[rear,seat],[rear,crank],[seat,crank],[seat,fork],[crank,fork],[front,[9,0,28]]])frame(...pair);
  stroke([-12,0,24],[-3,0,24],ink,4);
  stroke([9,-4,28],[9,4,28],ink,3);
 }
 tire(y>=0?axle:-axle);
 put(project(axle,0,r+4),3,2,'#ffe3a4');put(project(-axle,0,r+3),3,2,'#df604e');
 // Parked prop only. Mounted bicycle art is now inside the native rig.
 return;
}
function surface(b,w,h){
 const {plank,box}=b;
 for(const x of [-w/2+3,w/2-9])plank(x,0,6,h/2+4,wood);
 plank(-w/2,-h/2-10,w,h,wood);
 for(let y=0;y<h-6;y+=6){
  const top=y-h/2-8;
  box(-w/2+2,top,w-4,5,y%12?oak:'#a05f3d');
  box(-w/2+2,top,w-5,1,'#cd8750');
  for(let i=0;i<4;i++)box(-w/2+4+(y*7+11*i)%(w-13),top+1+i%4,3+i,1,i%2?wood:'#c27c48');
  for(const x of [-w/2+3,w/2-5])box(x,top+2,2,1,'#56312a');
 }
}
function sprig(b,x,y,seed,bloom){
 const {box,line}=b;
 const pale=['#a6ae54','#91a853','#b0b76c'][seed%3];
 const mid=['#6b8a46','#617c3b','#71884b'][seed%3];
 for(let i=0;i<5;i++){
  const u=x+(i-2)*3,v=y-6+Math.abs(i-2)-(seed*7+i*i*3+i*seed)%5;
  line(x-1,y-2,u-1,v,'#364c33',3);
  line(x,y-2,u,v,mid,2);box(u-1,v,3,1,pale);box(u,v-1,2,1,mid);
 }
 if(bloom){
  const u=x+seed%5-2,v=y-10-seed%4;
  line(x,y-3,u,v,mid,1);
  box(u-3,v,6,3,'#8b5b50');box(u-2,v-2,4,4,bloom);
  box(u-3,v-1,2,2,bloom);box(u+2,v-1,2,2,bloom);
  box(u-2,v-2,2,1,'#ffedbc');box(u,v,2,1,gold);
 }
}
function plant(b,x,y,color){sprig(b,Math.round(x),Math.round(y),Math.abs(Math.round(x+y)),color);}
function prop(c,f,t,active,user,away,grill=null,sand=0){
 const b=brush(c),{box,line,oval,plank}=b;
 switch(f.kind){
 case 'bike': if(!active&&!away)bike(c,0,red);break;
 case 'ball': if(!active)ball(b,0,-5);break;
 case 'scooter':
  if(away)break;
  for(const x of [-11,11]){oval(x,0,4,4,ink);oval(x,0,2,2,gold);}
  box(-12,-5,24,4,red);box(10,-25,3,21,steel);box(6,-26,11,4,ink);box(8,-26,6,2,teal);break;
 case 'sand':
  plank(-48,-30,96,59,wood);plank(-45,-29,90,53,'#e5b367');box(-40,-24,80,43,'#efcb88');
  for(let i=1;i<=53;i++)box(-39+i*29%77,-23+i*31%40,3,2,i%3?light:cream);
  // Complete stages are owned by the actual shared sandbox; transient shovel marks
  // never create a finished tower or moat before the native use action completes.
  if(user)for(let i=0;i<Math.floor(8*Math.min(1,user.age/2.4));i++){
   box(-24+i*5,12-i%3*3,3,2,i%2?'#d8a869':'#e5b87a');
  }
  if(sand===3)for(let i=0;i<40;i++){
   const angle=i*Math.PI/20;
   box(-8+29*Math.cos(angle),4+13*Math.sin(angle),5,3,'#b58754');
   box(-8+29*Math.cos(angle),5+13*Math.sin(angle),5,2,'#8eb9af');
  }
  const tower=(x,y,height,width)=>{
   oval(x,y+1,width/2+3,4,'#bd864c');box(x-width/2,y-height,width,height,'#d39950');
   box(x-width/2,y-height,Math.floor(width*.56),height,light);
   oval(x,y-height,width/2,3,'#f2d39b');
   for(let k=-width/2;k<width/2;k+=5){box(x+k,y-height-3,2,3,'#c88c4a');box(x+k,y-height-4,2,1,'#f1cf91');}
  };
  if(sand===1)tower(-9,6,11,13);
  if(sand>=2){
   tower(-21,6,13,12);tower(3,6,13,12);
   box(-16,-1,15,8,'#b98749');box(-16,-3,15,7,'#e3ad64');
   for(let i=-15;i<-1;i+=5){box(i,-5,3,3,'#c88c4a');box(i,-6,3,1,'#f1cf91');}
   if(sand===2)tower(-9,0,18,12);
  }
  if(sand===3){tower(-9,0,27,15);box(-10,-33,2,9,wood);box(-8,-33,9,5,red);box(-9,0,5,6,'#ad743d');}
  plank(19,-5,14,14,teal,silver);oval(26,-5,8,4,ink);oval(26,-5,6,2,teal);
  line(11,14,19,6,wood);box(8,12,7,5,red);break;
 case 'grill':
  for(const x of [-15,12]){box(x,-14,4,22,ink);oval(x+2,8,4,4,ink);box(x+1,7,3,3,steel);}
  // Red enamel kettle, hinged lid, iron rim and a slotted grate.
  box(-7,-41,14,5,ink);box(-5,-40,10,2,steel);
  oval(0,-25,21,13,ink);oval(0,-25,19,11,'#743736');oval(0,-25,16,10,'#492e33');
  box(-12,-35,15,1,'#d97946');box(9,-32,4,2,'#925048');
  oval(0,-10,21,13,ink);oval(0,-11,19,12,'#742f34');oval(-4,-11,14,11,red);
  box(-14,-6,6,2,'#eb7950');box(-11,-4,4,1,light);box(-23,-17,46,4,ink);
  oval(0,-15,21,10,steel);oval(0,-16,20,9,silver);oval(0,-16,19,8,ink);
  for(let i=-15;i<=15;i+=3){
   const h=Math.round(Math.sqrt(361-i*i)*.39);
   box(i,-16-h,1,h*2,steel);
   if(active||grill)box(i+1,-13-h,2,h,'#d85b2b');
  }
  if(grill)for(const j of [-1,0,1].slice(0,grill.remaining)){
   oval(j*10,-15,5,4,'#532832');oval(j*10,-16,4,3,grill.flipped?oak:'#c56449');
   for(let i=-2;i<=2;i+=2)box(j*10+i,-18,1,4,wood);
   if(grill.ready)box(j*10-3,-18,6,3,gold);
   const k=(t*16+j*11+33)%32;c.save();c.globalAlpha*=.6-k/60;oval(j*9+3*Math.sin(k*.2),-23-k,4,4,cream);c.restore();
  }break;
 case 'pingpong':
  for(const x of [-47,38]){
   plank(x,-5,9,30,steel,silver);box(x-1,22,11,4,ink);box(x+1,22,6,2,steel);
   line(x+4,19,x+(x<0?23:-15),10,ink,3);
  }
  plank(-53,-39,106,57,'#23414c',silver);
  box(-51,-37,102,47,'#315d62');
  for(let i=0;i<6;i++){
   box(-50,-36+i*7,100,7,i%2?'#396e6b':'#386964');
   box(-45+i*13,-34+i*7,12,1,'#498177');
  }
  for(const y of [-36,8,-13])box(-50,y,100,1,'#e9dfb7');
  for(const x of [-50,49])box(x,-36,1,45,'#e9dfb7');
  box(-51,11,101,2,steel);box(-48,13,6,2,silver);box(40,13,6,2,silver);
  box(-3,-45,6,57,ink);for(let y=-44;y<11;y+=3)box(-2,y,3,1,'#7f9593');
  box(-3,-45,1,56,cream);for(const y of [-47,6])plank(-5,y,10,9,steel,silver);
  if(user){
   const {x,y,z}=pongBall(user);
   oval(x,y-11,3,1,'#162b3c88');oval(x,y-18-z,3,3,wood);oval(x,y-19-z,2,2,cream);
   if(!user.opponent)plank(-user.side*47-3,-36,7,44,wood,light);
  }else if(active)oval(56*Math.sin(t*4),-16-10*Math.abs(Math.cos(t*4)),3,3,cream);
  else {oval(34,-7,6,6,red);box(38,-7,10,3,light);oval(24,-10,3,3,cream);}break;
 case 'cooler':plank(-14,-16,28,23,red,cream);plank(-15,-20,30,13,silver,cream);box(-4,-9,8,5,cream);break;
 case 'repair':
  plank(-18,-4,36,7,steel);box(-2,-33,5,32,ink);if(!away){c.translate(0,-10);bike(c,active?t*3:0,teal);}break;
 case 'tools':
  surface(b,64,24);plank(-28,-29,28,22,red);box(-25,-19,22,2,ink);box(-18,-16,9,3,light);
  for(let x=6;x<=24;x+=6){box(x,-18,3,14,silver);box(x-1,-9,5,7,x%4?red:ink);}break;
 case 'radio':
  if(user)for(let i=0;i<2;i++){
   const v=(t*12+i*14)%28;
   oval(i*10-7,-21-v,3,2,cream);box(i*10-5,-29-v,1,8,cream);box(i*10-4,-29-v,4,2,cream);
  }
  plank(-13,-19,26,22,steel);line(9,-18,15,-34,silver);oval(-4,-8,6,6,ink);box(4,-13,5,3,gold);break;

 case 'roses':
  for(const x of [-30,25])plank(x,-45,7,53,wood);
  for(let i=-24;i<=6;i+=10){line(i,0,i+20,-40,oak);line(i,-40,i+20,0,oak);}
  plank(-35,-45,70,8);
  for(let j=0;j<24;j++){
   const x=j<12?j*5-28:j%2?28:-28,y=j<12?-33+5*Math.cos(j):6-(j-12)*3;
   oval(x,y-8,8,6,leaf);plant(b,x,y,j%3?red:'#ef8890');
  }break;
 case 'picnic':case 'tea':case 'desk':case 'dough':
  surface(b,f.w,f.h);
  if(f.kind==='desk'){
   plank(-18,-20,22,18,cream);for(let i=0;i<4;i++)box(-14,-16+i*3,11,1,wood);
   box(11,-13,8,7,ink);line(14,-14,22,-29,cream,3);
  }else if(f.kind==='dough'){
   oval(3,-12,18,10,cream);plank(-18,-14,36,7,oak);box(-25,-12,50,2,light);
  }else{
   if(f.kind==='picnic')for(let i=0;i<4;i++)for(let j=0;j<6;j++)box(-12+i*6,-25+j*5,6,5,(i+j)%2?cream:red);
   oval(-6,-11,9,6,silver);oval(-6,-12,7,4,cream);oval(-6,-13,5,3,oak);
   box(6,-18,7,10,cream);box(7,-17,5,3,wood);
  }break;
 case 'books':
  plank(-15,-8,30,19,wood);box(-12,-5,24,5,oak);
  for(let i=0;i<4;i++)plank(-12+i%2*3,-6-i*6,24,9,cream,[red,teal,wood,ink][i]);break;
 case 'mint':case 'lilies':case 'herbs':
  plank(-f.w/2,-f.h/2,f.w,f.h,wood);plank(3-f.w/2,1-f.h/2,f.w-6,f.h-6,'#70412f');
  for(const x of [-f.w/2+2,f.w/2-7])for(const y of [-f.h/2,f.h/2-8])plank(x,y,6,7,oak);
  for(let j=0;j<3;j++)for(let x=10;x<f.w-4;x+=12){
   const k=Math.abs(Math.floor(f.cx+f.cy+x*7+j*13+x/3.7+j*x/11));
   const px=Math.round(x-f.w/2+(k%3)-1),py=Math.round(4+j*10-f.h/4+(k%5)-2);
   oval(px,py-1,6,3,'#433826');
   const bloom=f.kind==='mint'?null:f.kind==='lilies'?cream:k%3?'#b693bd':null;
   sprig(b,px,py,k,bloom);
  }break;
 case 'lemon':
  plank(-15,-15,30,24,wood);plank(-18,-20,36,10,oak);box(-4,-39,8,24,wood);
  box(-12,-14,4,19,'#a45e37');box(-8,-13,2,11,oak);box(-16,-19,30,2,light);
  for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){
   const k=(i+3)*7+j*13+i*i*5;
   if(Math.abs(i)+Math.abs(j-2)>4)continue;
   const x=i*6+k%4-2,y=-24-7*j+k%5-Math.round(3*Math.cos(i));
   oval(x,y,7,6,'#374830');oval(x-1,y-2,6,5,leaf);
   box(x-4,y-7,6,3,'#748e40');box(x-6,y-5,4,2,lime);

  }
  // Fruit hangs in front of the canopy. Keep the top row from painting over it.
  for(const [x,y] of [[-13,-47],[4,-54],[15,-41],[-4,-39],[6,-29],[-17,-30]]){
   oval(x,y,4,5,'#72522b');oval(x-1,y-1,3,4,'#f0bd38');
   box(x-3,y-4,3,3,'#fff2a7');box(x+1,y-6,4,2,leaf);
  }break;
 case 'oven':
  plank(-29,-28,58,48,wood);plank(7,-59,14,21,wood);plank(5,-62,18,7,'#874b38',oak);
  for(let j=0;j<7;j++){
   const w=j<2?14+j*6:28;
   for(let x=-w;x<w;){
    const len=Math.min(w-x,x===-w&&j%2?7:13);
    const y=-48+j*8;
    box(x,y,len,9,'#5a3936');box(x,y,len-1,7,(x+j)%3?'#a45338':'#964837');
    box(x,y,len-1,1,'#d17e50');box(x+1,y+2,Math.min(3,len),1,'#bb6a43');x+=len;
   }
  }
  oval(0,-19,20,21,'#d78652');oval(0,-18,18,20,'#69382e');
  oval(0,-19,16,17,ink);box(-16,-17,33,12,ink);
  if(active)for(let i=-1;i<=1;i++){oval(i*8,-14,6,7+Math.round(3*Math.sin(t*9+i)),red);oval(i*8,-12,4,5,gold);}
  plank(-29,-6,58,8);oval(0,-9,10,5,oak);for(let x=-6;x<9;x+=6)box(x,-13,2,5,cream);break;
 case 'feeder':
  plank(-4,-46,9,52,wood);plank(-13,-39,26,12,oak);plank(-16,-29,32,6);
  for(let j=0;j<7;j++)box(-4-j*2,-52+j*2,9+j*4,3,j===6?ink:red);
  box(-8,-41,16,2,'#8b432f');box(-3,-22,2,24,oak);box(-10,-36,3,5,light);
  oval(0,-34,4,4,ink);box(-1,-31,3,5,wood);box(-1,-30,3,1,cream);
  for(let i=-11;i<12;i+=4)box(i,-27,2,1,gold);break;
 case 'bath':
  oval(0,3,11,5,steel);plank(-5,-21,10,25,steel,silver);
  oval(0,-17,17,9,steel);oval(0,-20,17,8,silver);oval(0,-20,14,6,'#4993ac');
  box(-6,-22,9,2,cream);box(5,-19,5,1,cream);
  for(let j=0;j<3;j++){box(-12+j*7,-15+j%2,4,2,'#889696');box(-3+j*2,-8,1,9,'#8c9d97');}
  if(user){const k=Math.floor(t*12)%9;box(-k,-18,k*2,1,cream);box(-6,-25-k,2,3,silver);}break;
 case 'chalk':
  for(let i=0;i<=6;i++)for(const x of i%3===1?[-9,9]:[0]){
   const col=[cream,'#ffa594','#97dfec'][i%3];
   for(const k of [-1,1]){box(x-8,i*10+k*5,17,1,col);box(x+k*8,i*10-5,1,11,col);}
   box(x-2,i*10-2,4,4,col);
  }break;
 }
}
function ball({oval,box},x,y){
 oval(x,y,7,7,ink);oval(x,y,6,6,red);box(x-5,y-2,11,3,cream);box(x-3,y-5,3,2,light);
}
// Keep the utility areas compact. Leave the lawn clear for play and the birds.
import {yardPads as pads} from './maple-yard-layout.mjs';
function hardscape(c,f){
 const pad=pads[f.kind];
 if(!pad)return;
 const [dx,dy,cols,rows]=pad;
 const warm=f.kind==='oven'||f.kind==='roses';
 const stone=warm?['#b38162','#ae795a','#b87e60']:['#909382','#979887','#929283'];
 const {box}=brush(c);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=f.cx+dx+20*i-cols*10,y=f.cy+dy+14*j-rows*7;
  const k=i*11+j*7+i*j;
  if((i===0||i===cols-1)&&(j===0||j===rows-1))continue;
  box(x,y,20,14,warm?'#805942':'#676e5a');
  box(x+1,y,19,12,stone[k%3]);
  box(x+1,y,18,1,warm?'#d49f79':'#b5b8a2');
  if(k%4===0)box(x+3+k%10,y+4+k%6,3,1,'#50443955');
  if(k%7===0)box(x,y+10,3,3,'#737e49');
 }
}
import {tradeProp} from './maple-trade-art.mjs';
const frontierTools={grill:'hearth',pingpong:'breadtable',scooter:'floursack',sand:'handcart',
 repair:'toolrack',tools:'sawrack',radio:'metalbucket',cooler:'fruitbaskets'};
export function drawYard(c,l,g,queue,mini){
 const west=g.trainTest?.finalGame?.western;
 const actors=mini?[]:residents(g);
 for(const f of l.props)hardscape(c,f);
 for(const f of l.props){
  if(f.yardKey===LEFT_NEIGHBOR_BALL_KEY){
   if(!west){const live=neighborBackyardBall(g),ball=live||(mini?{x:f.cx,y:f.cy,roll:0,goalTime:0,flash:0,floating:false}:null);
    if(ball){if(mini)drawLobbyPlayBall(c,ball);else queue(ball.y+4,pen=>drawLobbyPlayBall(pen,ball));}}
   continue;
  }
  if(yardBroken(g,f)){
   if(f.kind==='pingpong'){
    // Three collapsed pieces of the actual painted tabletop and separate bent legs/net, all ground-plane.
    c.save();c.translate(f.cx,f.cy);
    for(const [dx,dy,w,h,angle] of [[-31,-8,31,20,-.18],[6,-5,29,22,.11],[31,13,28,18,-.22]]){
     c.save();c.translate(dx,dy);c.rotate(angle);
     c.fillStyle='#20353a';c.fillRect(-w/2-1,-h/2+2,w+2,h);
     c.fillStyle='#386964';c.fillRect(-w/2,-h/2,w,h-2);
     c.fillStyle='#e9dfb7';c.fillRect(-w/2+2,-h/2+1,w-4,1);
     c.fillStyle='#23414c';c.fillRect(-w/2,-h/2+2,1,h-4);c.restore();
    }
    c.fillStyle='#7f9593';c.fillRect(-18,17,18,3);c.fillRect(14,-16,3,12);
    c.fillStyle='#2a3436';c.fillRect(-4,-21,18,2);c.fillRect(-3,-19,1,5);
    c.restore();continue;
   }
   for(const [dx,dy,w] of [[-9,1,6],[3,-4,4],[6,3,7],[-5,-3,3]]){
    c.fillStyle='#503b32';c.fillRect(f.cx+dx,f.cy+dy,w,3);
    c.fillStyle='#c49359';c.fillRect(f.cx+dx,f.cy+dy,w-1,1);
   }
   continue;
  }
  if(west&&['bike','ball','chalk'].includes(f.kind))continue;
  if(west&&frontierTools[f.kind]){
   queue(f.y+f.h,pen=>tradeProp(pen,{...f,part:frontierTools[f.kind],artLift:Math.max(15,f.z)},g));
   continue;
  }
  const user=!mini&&borrower(g,f);
  const away=!mini&&yardRideAway(g,f);
  const active=user||actors.some(a=>a.yardUse?.f===f);
  if(away&&(f.kind==='bike'||f.kind==='scooter'))continue;
  const paint=pen=>{
   if(f.kind==='chair')return drawFurniture(pen,f,g);
   pen.save();pen.translate(Math.round(f.cx),Math.round(f.cy));
   if(f.kind!=='chalk'&&(!active||f.w))brush(pen).oval(0,f.h*.35,Math.max(9,Math.floor(f.w*.55)),6,'#25253844');
   prop(pen,f,g.time||0,active,user,away,grillPresentation(g,f),sandcastleStage(g,f));
   if(f.kind==='pingpong'){
    const damage=g.trainTest?.finalGame?.courtDamage?.[f.yardKey]?.sectionDamage?.[0]?.damage||0;
    // Non-destructive crack progression; rally and collision remain intact until the final hit.
    if(damage>=20){const p=brush(pen);p.line(-35,-21,-21,-11,'#1f3439',2);p.line(-21,-11,-25,-2,'#1f3439',1);}
    if(damage>=40){const p=brush(pen);p.line(33,-32,24,-20,'#1f3439',2);p.line(24,-20,35,-11,'#1f3439',1);}
    if(damage>=60){const p=brush(pen);p.line(-49,-6,-17,-8,'#1f3439',2);p.line(-17,-8,-7,5,'#1f3439',2);p.line(3,-28,12,7,'#1f3439',2);}
   }
   pen.restore();
  };
  if(mini||f.kind==='chalk'||f.kind==='sand')paint(c);
  else queue(f.y+f.h,paint);
 }
}

// The vehicle is one rigid 3D object, projected through the actual rider's
// projector. Paint its shadow on the floor, then the raised scooter BEFORE
// the actual player, so the grip and deck can never paint fake arms/legs
// over the player's clothing or hands.
export function paintYardScooter(c,a,posed){
 const g=posed?.scooterRidePose;if(!g)return false;
 const model=playerModelFor(posed),projector=playerProjector(model);
 const size=(a.shackBoggart?(a.boggartSize??a.size):a.size)||43;
 const scale=size*championPower(a)*shrinkingScale(a)*growthScale(a)/48*(model.gameplayScale??1);
 const to=p=>{const o=projector([p[0]*g.width,p[1],p[2]],g.direction);return{x:o.x*scale,y:o.y*scale,depth:o.depth};};
 const {box,line,oval}=brush(c),q=(p,w,h,col)=>{const at=to(p);box(at.x-w/2,at.y-h/2,w,h,col);};
 const stroke=(u,v,col,w=1)=>{const p=to(u),n=to(v);line(p.x-w/2,p.y-w/2,n.x-w/2,n.y-w/2,col,w);};
 const poly=(pts,col)=>pixelPolygon(c,pts.map(to),col);
 const lift=(a.jumpHeight||0)+(a.groundHeight||0),color=a.yardUse?.f.kind==='repair'?teal:red;
 c.save();c.translate(Math.round(a.x),Math.round(a.y-(a.groundHeight||0)));
 c.save();c.globalAlpha*=Math.max(.22,.62-lift*.012);
 const end=to([0,g.axle,0]);oval(0,1,Math.max(4,Math.round(Math.abs(end.x)+4)),Math.max(2,Math.round(Math.abs(end.y)+2)),'#24222b55');c.restore();
 c.translate(0,-Math.round(a.jumpHeight||0));
 const z=g.deckZ,h=g.deckHalf,r=g.radius,ax=g.axle;
 function tire(y){
  const verts=[];for(let i=0;i<20;i++){const u=i*Math.PI/10;verts.push([0,y+Math.cos(u)*r,r+Math.sin(u)*r]);}
  // Wheel tire stays readable on front/back views, including narrow edges.
  for(let i=0;i<verts.length;i++)stroke(verts[i],verts[(i+1)%verts.length],ink,3);
  for(let i=0;i<verts.length;i++)stroke(verts[i],verts[(i+1)%verts.length],steel,1);
  for(let i=0;i<3;i++){const t=g.spin+i*Math.PI*2/3;stroke([0,y,r],[0,y+r*.73*Math.cos(t),r+r*.73*Math.sin(t)],silver,1);}
  q([0,y,r],3,3,gold);
 }
 const rear=to([0,-ax,r]),front=to([0,ax,r]),back=rear.depth<=front.depth?-ax:ax;
 tire(back);
 const bottom=z-r*.26,tip=g.stemY;
 poly([[-h,-ax,bottom],[h,-ax,bottom],[h,ax,bottom],[-h,ax,bottom]],ink);
 poly([[-h,-ax,z],[h,-ax,z],[h,ax,z],[-h,ax,z]],color);
 for(const side of [-1,1])stroke([side*h,-ax,z],[side*h,ax,z],ink,1);
 stroke([-h*.65,-ax,z+.18],[-h*.65,ax,z+.18],'#ef936c',1);
 stroke([0,ax,r],[0,tip,g.barZ],ink,4);
 stroke([0,ax,r],[0,tip,g.barZ],steel,2);
 stroke([0,ax,r*.9],[0,tip,g.barZ],silver,1);
 // The handlebar itself is a depth-sorted rig prop under the real hand layers.
 tire(-back);
 q([0,ax,r*1.6],3,2,'#ffe3a4');q([0,-ax,r*1.5],3,2,'#df604e');
 c.restore();return true;
}
export function paintYardBicycleShadow(c,a,posed){
 const g=posed?.bicycleRidePose;if(!g)return false;
 const model=playerModelFor(posed),end=playerProjector(model)([0,g.axle,0],g.direction);
 c.save();c.translate(Math.round(a.x),Math.round(a.y-(a.groundHeight||0)));
 brush(c).oval(0,1,Math.max(4,Math.round(Math.abs(end.x*g.scale)+4)),Math.max(2,Math.round(Math.abs(end.y*g.scale)+2)),'#24222b55');c.restore();return true;
}
export function yardPose(a,t){
 const job=a.yardUse;
 if(!job)return;
 if(job.f.kind==='chair')return {actor:houseSeatPose(a,job.f,a.size),depth:houseSeatDepth(job.f)};
 if(job.action==='water')return {actor:waterPlantActor(a,job.age??t%2.4,{x:job.f.cx,y:job.f.cy}),depth:a.y};
 if(job.action==='scoot'){
  const [faceX,faceY]=rideView(a),direction=facingIndex(faceX,faceY);
  const equipment={...a.equipment,hand1:null,hand2:null};
  const rider={...a,equipment,faceX,faceY,moving:false,walking:false,animationAction:'idle',
   charge:0,attack:0,blocking:false,bowAiming:false,carryingItem:null,heldChickenId:null,shoulderBroom:null,
   locomotionTransition:null,locomotionTurning:false,locomotionVisualDirection:direction,locomotionHeadDirection:direction};
  const model=playerModelFor(rider),scooterRidePose=scooterRiderGeometry(model,a,job,direction);
  return {actor:{...rider,scooterRidePose},depth:a.y};
 }
 if(job.action==='ride'){
  const [faceX,faceY]=rideView(a),direction=facingIndex(faceX,faceY),equipment={...a.equipment,hand1:null,hand2:null};
  const rider={...a,equipment,faceX,faceY,moving:false,walking:false,animationAction:'idle',playerFrame:0,
   charge:0,attack:0,blocking:false,bowAiming:false,carryingItem:null,heldChickenId:null,shoulderBroom:null,
   locomotionTransition:null,locomotionTurning:false,locomotionVisualDirection:direction,locomotionHeadDirection:direction};
  const model=playerModelFor(rider),size=(a.shackBoggart?(a.boggartSize??a.size):a.size)||43;
  const scale=size*championPower(a)*shrinkingScale(a)*growthScale(a)/48*(model.gameplayScale??1);
  const bicycleRidePose=bicycleRiderGeometry(model,rider,job,direction,scale);
  return {actor:{...rider,bicycleRidePose},depth:a.y};
 }
 const dy=job.action==='hop'?-9*Math.abs(Math.sin(t*6)):2*Math.sin(t*4);
 return {actor:{...a,y:a.y+Math.round(dy)},depth:a.y};
}
export function yardAction(c,a,t){
 if(!a.yardUse)return;
 const {action,f}=a.yardUse;if(action==='water'){drawWaterPlantTarget(c,{x:f.cx,y:f.cy},a.yardUse.age??t%2.4);return;}if(action==='scoot'||action==='ride')return;
 const b=brush(c),{box,line,oval,plank}=b;
 const sway=action==='rally'&&a.yardUse.swing?-6:Math.round(4*Math.sin(t*4));
 const anchor=f.kind==='chair'?houseSeatPose(a,f,a.size):a;
 c.translate(Math.round(anchor.x),Math.round(anchor.y));
 if(a.faceX<0)c.scale(-1,1);
 switch(action){
 case 'dig':case 'knead':case 'fill':
  line(6,-15,13,-20+sway,wood,3);plank(11,-25+sway,8,8,action==='dig'?red:teal,silver);break;
 case 'bounce':oval(14,0,6,2,'#30233155');ball(b,14,-6-Math.abs(Math.sin(t*4))*15);break;
 case 'rally':
  line(5,-15,10,-21+sway,oak,3);oval(11,-22+sway,5,6,ink);oval(11,-23+sway,4,5,a.faceX>0?red:teal);box(9,-26+sway,4,1,light);break;
 case 'pick':line(6,-17,16,-26+sway,wood,4);oval(17,-28+sway,4,5,gold);break;
 case 'read':for(const x of [-10,0])plank(x,-19,11,9,cream,wood);break;
 case 'write':line(8,-26,14+sway,-43,ink);box(12+sway,-44,5,7,cream);break;
 case 'repair':line(9,-17,18+sway,-33,silver,3);oval(19+sway,-33,4,4,steel);box(18+sway,-37,4,5,ink);break;
 case 'bake':case 'grill':line(9,-18,6+sway,f.cy-a.y-9,action==='bake'?oak:silver,3);break;
 case 'picnic':box(8,-24+sway,6,8,cream);box(9,-23+sway,4,2,wood);break;
 case 'feed':
  for(let i=0;i<9;i++)box(13+i*4,-4+i*7%19,2,2,gold);
  for(let i=0;i<3;i++){
   const x=13+i*12,y=6+i%2*9-Math.max(0,Math.sin(t*3+i))*5;
   oval(x,y,6,4,ink);oval(x,y-1,5,3,i===1?red:steel);oval(x-4,y-3+sway*.5,3,3,ink);
   box(x-9,y-3+sway*.5,3,2,gold);box(x+4,y-4,5,2,ink);
  }break;
 }
}

export function drawYardPlayer(c,g,p,animator,size){
 const yardUse=visibleYardActivity(g,g.players.find(q=>q.id===p.id)??p);
 if(!yardUse)return false;
 const a={...p,size,yardUse},pose=yardPose(a,g.time).actor;
 c.save();if(yardUse.action==='scoot')paintYardScooter(c,a,pose);else if(yardUse.action==='ride')paintYardBicycleShadow(c,a,pose);animator.draw(c,pose,g.time,size);yardAction(c,a,g.time);c.restore();
 return true;
}
export function drawParked(c,g,objects){
 for(const [f,d] of parking(g))objects.push({depth:d.y,courtPaint:pen=>{
  pen.save();pen.translate(Math.round(d.x),Math.round(d.y));
  rollingRide(pen,{faceX:d.faceX??1,faceY:d.faceY??0},{action:f.kind==='scooter'?'scoot':'ride'},f.kind==='repair'?teal:red,false);
  pen.restore();
 }});
}
