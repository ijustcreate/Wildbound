import {rect as b,oval as o,line as l,glow,star} from './case-pixels.mjs';

const ink='#141427',gold='#e2a251',shine='#ffedb7',silver='#b5d2ef',steel='#516985',mint='#84ffcc';
const sin=Math.sin,round=Math.round;
function knight(c,t,side,back){
 // Enamel crest follows the helmet with a delayed bend at the tip.
 for(let i=0;i<20;i++){
  const y=-49-round(10*sin(i*.17))+round(i*.25+sin(t*4-i*.22)*i*.14);
  b(c,2-i,y,2,6,ink);b(c,2-i,y+1,2,4,'#ad2445');b(c,2-i,y+1,1,1,'#ff7663');
 }
 o(c,0,-41,10,11,ink);o(c,0,-42,9,9,steel);o(c,-2,-44,6,6,'#8ba8c9');
 b(c,-4,-50,7,2,silver);b(c,-6,-48,3,2,'#edffff');
 const x=side?4:0;
 b(c,x-1,-52,3,10,gold);b(c,x,-51,1,8,shine);
 if(back){
  b(c,-9,-40,19,3,'#293a5a');b(c,-6,-36,13,2,silver);return;
 }
 b(c,x-9,-44,18,12,ink);b(c,x-10,-45,20,2,silver);
 b(c,x-8,-41,16,3,'#6b233b');
 for(const i of [-5,3])b(c,x+i,-41,side&&i<0?2:4,2,'#ffad51');
 b(c,x-8,-38,16,5,steel);b(c,x-7,-38,14,1,silver);
 for(let i=-6;i<=6;i+=3)b(c,x+i,-36,1,3,ink);
 b(c,x-1,-43,2,10,'#a4bddb');o(c,x-9,-41,2,2,gold);
 glow(c,x+2,-40,11,'#ff59394d');
}
function diver(c,t,side,back,dark){
 const x=side?4:0;
 o(c,0,-40,14,14,ink);o(c,0,-40,13,13,'#80402d');o(c,-1,-42,12,10,'#ca743d');
 b(c,-6,-51,10,2,shine);b(c,-9,-49,4,2,gold);
 for(const i of [-1,1]){
  b(c,13*i-3,-44,6,10,ink);b(c,13*i-2,-43,4,7,gold);
  b(c,13*i-2,-41,4,2,'#774032');
 }
 if(back){
  o(c,-1,-40,7,7,woodCopper);b(c,-5,-42,9,4,ink);b(c,-2,-40,4,16,'#454052');return;
 }
 o(c,x,-40,11,11,ink);o(c,x,-40,10,10,gold);o(c,x,-40,8,8,'#122c38');
 for(let j=0;j<8;j++)b(c,x+9*Math.cos(j*.785),-40+9*sin(j*.785),1,1,shine);
 o(c,x,-39,6,6,dark?'#294459':'#167866');
 b(c,x-5,-44,6,2,dark?'#5e7881':mint);
 b(c,x-4,-39,9,3,dark?'#86a4a4':'#c4ff85');
 for(const i of [-3,3])b(c,x+i,-47,1,15,'#39262d');
 b(c,x-7,-42,15,1,'#613b31');
 if(!dark){
  glow(c,x,-39,24+round(3*sin(t*4)),'#29ff987a');
  for(let i=0;i<3;i++){
   const age=(t*.65+i/3)%1;
   const u=14+round(sin(age*7)*3),v=-44-round(19*age);
   o(c,u,v,2,2,'#98fce0a4');o(c,u,v,1,1,'#23455d');
  }
 }
}
const woodCopper='#985534';
function pursuer(c,a,t,theme,stage){
 const wet=theme==='harbor',shade=wet?'#4a3435':'#303954',mid=wet?'#966043':steel,high=wet?gold:silver;
 const side=Math.abs(a.faceX)>.55,back=a.faceY<-.5;
 const gait=a.moving?sin(a.step||0):0,wind=a.state==='windup',hit=a.attack>0;
 const lift=round(Math.abs(gait)*2),breath=round(sin(t*3)*.75);
 const lean=wind?-2:hit?4:a.moving?1:0;
 if(!wet){
  for(let i=0;i<24;i++){
   const dx=round(sin(i*.23-t*4)*i*.14);
   b(c,-10-(i>>2)+dx,-32+i,20+(i>>1),1,'#641e3e');b(c,-9-(i>>2)+dx,-32+i,3,1,'#c34557');
  }
 }
 for(const s of [-1,1]){
  const x=s*(side?3:5)+round(gait*s*(side?6:1)),y=-Math.max(0,round(gait*s*5));
  l(c,s*4-4,-16,x-4,y-8,ink,8);b(c,x-3,y-14,6,11,mid);
  b(c,x-3,y-13,5,2,high);b(c,x-3,y-10,2,6,shade);
  b(c,x-5,y-5,11,6,ink);b(c,x-4,y-4,9,3,mid);b(c,x-3,y-4,5,1,high);
 }
 c.translate(lean,-lift+breath+(wind?2:0));
 if(wet){
  for(let i=0;i<24;i++){
   const x=-12-round(sin(i*.145)*8),y=i-41;
   b(c,x,y,4,2,ink);if(i%3===0)b(c,x,y,3,1,gold);
  }
 }
 o(c,0,-24,12,13,ink);o(c,0,-24,10,11,shade);
 for(let i=0;i<3;i++){
  const x=9-i,y=-31+i*5;
  b(c,-x,y,x*2,5,mid);b(c,-x,y,x*2-2,1,high);b(c,x-3,y+1,3,4,shade);
 }
 b(c,-9,-17,18,4,ink);b(c,-3,-17,6,4,gold);b(c,-1,-16,2,2,ink);
 if(wet){b(c,-6,-31,2,13,woodCopper);b(c,5,-31,2,13,woodCopper);o(c,0,-24,4,4,gold);o(c,0,-24,2,2,shine);}
 else{l(c,-7,-29,0,-23,gold,2);l(c,7,-29,0,-23,gold,2);b(c,-1,-28,3,4,'#fc516c');}
 for(const s of [-1,1]){
  const x=s*12,y=-29;
  const u=x+s*round(2-gait*2)+(hit?6:0),v=-16+round(s*gait*5)-(wind?12:hit?7:0);
  l(c,x-3,y,u-3,v-3,ink,7);l(c,x-2,y,u-2,v-3,mid,5);
  o(c,u,v,4,5,ink);b(c,u-3,v-3,6,5,shade);b(c,u-3,v-4,6,2,high);
  o(c,x,y,6,6,ink);o(c,x,y,5,5,mid);b(c,x-3,y-4,6,2,high);
  b(c,x-5,y+2,11,2,gold);b(c,x-2,y-1,2,2,shine);
 }
 if(wet)diver(c,t,side,back,stage?.cue>0);else knight(c,t,side,back);
}
function phantom(c,a,t){
 const rush=a.attack>0||a.state==='windup',sway=round(sin(t*2.8)*3);
 glow(c,0,-26,39,'#63cfff4c');
 c.translate(0,sway-4);
 for(let j=0;j<9;j++){
  const phase=t*4+j,dx=(j-4)*3;
  const len=16+round(sin(phase)*4)-Math.abs(j-4);
  for(let k=0;k<len;k++){
   const shift=round(sin(k*.3-phase)*k*.22)-(a.moving?k>>1:0);
   b(c,dx+shift,-19+k,Math.max(1,5-(k>>2)),1,['#5469b0','#9ee8ed','#c9ffff'][j%3]);
  }
 }
 o(c,0,-25,14,12,'#343463');o(c,0,-25,11,12,'#a5ddfd');
 for(const s of [-1,1]){
  const y=-26+round(sin(t*3+s)*4)-(rush?13:0);
  l(c,8*s,-32,19*s,y,'#879cde',6);o(c,20*s,y,4,4,'#ddffff');
  for(let i=0;i<3;i++)b(c,20*s+i*2-2,y-7+i%2,1,5,mint);
  l(c,12*s,-35,0,-17,'#57548a',3);l(c,12*s,-34,0,-16,'#ffe3a0');
 }
 o(c,0,-40,13,14,'#3b447e');o(c,-1,-41,12,13,'#b3ebff');o(c,0,-40,10,11,'#202045');
 const x=round((Math.abs(a.faceX)||0)*4);
 if(a.faceY>=-.65){
  o(c,x,-40,8,9,'#fff7e2');b(c,x-5,-39,11,5,'#d9cce3');
  for(const s of [-1,1]){
   o(c,x+s*4,-41,3,3,ink);b(c,x+s*4,-41,2,2,'#6afcf7');
   l(c,x+s*7,-45,x+s*2,-43,'#714e87');
  }
  o(c,x,-35,2,rush?3:1,ink);
 }
 for(let j=-1;j<=1;j++){
  l(c,j*6,-50,j*9,-58+Math.abs(j)*4,gold,2);
  star(c,j*9,-58+Math.abs(j)*4,2,shine);
 }
 o(c,0,-27,3,4,gold);o(c,0,-27,2,2,'#b63187');
 for(let i=0;i<5;i++)star(c,round(22*sin(t+i*5)),-((round(t*15)+i*11)%52),1,'#cafffc');
}
function suspect(c,theme,t){
 const curator=theme==='museum',captain=theme==='harbor';
 const [coat,edge,skin,hair]=curator?['#6b3045','#cc755a','#dca17b','#ccc3b0']:
  captain?['#244765','#5c97a9','#aa6951','#392634']:['#58386c','#bd68a5','#e5ac8c','#211e37'];
 const tick=sin(t*2.5),blink=t%3.8<.13;
 for(const s of [-1,1]){
  b(c,s*4-3,-14,6,14,ink);b(c,s*4-2,-13,3,10,'#494058');
  b(c,s*4-3,-3,8,4,ink);b(c,s*4-2,-3,4,1,'#a77e66');
 }
 // Keep the hem anchored while the shoulders sag between glances.
 c.translate(0,round(tick*.7));
 b(c,-9,-27,18,18,ink);b(c,-8,-26,16,16,coat);
 b(c,-4,-26,8,6,shine);
 for(const s of [-1,1]){
  l(c,s*6,-26,0,-18,edge,2);b(c,s*8-2,-25,5,12,ink);b(c,s*8-1,-24,3,9,coat);
  b(c,s*8-2,-17,5,2,gold);b(c,s*8-1,-15,4,4,skin);
 }
 for(const y of [-18,-15,-12])b(c,-1,y,2,2,gold);
 o(c,0,-32,9,9,ink);o(c,0,-33,8,8,hair);b(c,-6,-35,13,10,skin);
 b(c,-5,-26,11,2,skin);b(c,-1,-30,3,2,'#ac6253');
 for(const s of [-1,1]){
  b(c,s*3-1,-33,3,1,ink);b(c,s*3,-31,2,blink?1:2,ink);
 }
 if(curator){
  b(c,-5,-38,10,4,skin);b(c,-7,-37,3,6,hair);
  for(const s of [-1,1]){o(c,4*s,-31,3,3,gold);o(c,4*s,-31,2,2,'#515467');b(c,s*4-1,-32,2,1,shine);}
  b(c,-1,-32,2,1,gold);b(c,-4,-27,9,2,hair);b(c,-4,-24,8,3,'#bd2942');
  const x=9+round(tick*3);l(c,8,-13,x,-7,gold);o(c,x,-7,2,2,gold);b(c,x,-5,2,5,gold);b(c,x,-3,4,1,gold);
  const adjust=Math.max(0,sin(t*1.6))**3;
  const y=-13-round(17*adjust);
  l(c,-10,-20,-10,y,coat,4);b(c,-10,y-2,4,4,skin);
 }else if(captain){
  b(c,-7,-29,14,6,hair);b(c,-4,-24,9,3,hair);b(c,-2,-27,5,1,'#efbf99');
  b(c,-10,-43,21,7,ink);b(c,-8,-44,17,6,edge);b(c,-10,-38,22,3,ink);b(c,-8,-39,16,1,gold);
  o(c,0,-41,2,2,shine);b(c,-5,-23,11,3,'#f4a23c');
  const y=-16-round(8*Math.max(0,tick));
  b(c,6,y,9,10,'#e3c88a');b(c,7,y+2,6,1,woodCopper);b(c,7,y+4,4,1,woodCopper);
  b(c,6,y+6,4,4,skin);
 }else{
  b(c,-11,-38,23,3,ink);b(c,-7,-51,15,14,ink);b(c,-5,-49,3,9,'#534467');b(c,-7,-41,15,3,'#be374f');
  l(c,6,-41,12,-50,gold,2);l(c,8,-44,14,-50,'#f58190',2);
  b(c,-4,-27,9,1,ink);b(c,-2,-25,5,3,hair);
  const x=15+round(4*tick);
  l(c,8,-12,x,-24,shine,2);l(c,10,-17,x+1,-24,edge,3);
  if(tick>.8)star(c,x+2,-26,2,shine);
 }
}
// Draw at the simulation's contact point. Never update game state in the painter.
export function drawCaseCharacter(c,a,room,stage,time){
 const suspectId='scooby-revealed-'+room.id;
 if(a.scoobyCaseBoss!==room.id&&a.id!==suspectId)return false;
 c.save();c.translate(round(a.x),round(a.y));c.imageSmoothingEnabled=false;
 if(a.faceX<0)c.scale(-1,1);
 const t=Math.floor(time*16)/16;
 if(a.id===suspectId)suspect(c,room.theme,t);
 else{
  if(a.flash>0||a.frozen>0)c.filter=a.frozen>0?'brightness(1.4) saturate(.3)':'brightness(1.8)';
  if(room.theme==='keep')phantom(c,a,t);else pursuer(c,a,t,room.theme,stage);
 }
 c.restore();return true;
}
