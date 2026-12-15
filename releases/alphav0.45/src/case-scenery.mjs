import {rect as b,oval as o,line as l,glow,star,wheel} from './case-pixels.mjs';
const ink='#19192c',gold='#da994c',light='#ffe7a1',wood='#834633',cyan='#8dfcf0';
const done=s=>s?.stage==='solved'||s?.stage==='reveal';
const running=s=>s?.stage==='chase';

function windowArch(c,x,y,keep){
 c.save();c.translate(x,y);
 for(const [r,col] of [[23,ink],[20,keep?'#726082':'#be8549'],[17,'#24243e'],[15,'#364b80']]){
  o(c,0,-35,r,r,col);b(c,-r,-35,2*r+1,35,col);
 }
 if(x===230||x===192){
  o(c,2,-40,8,8,'#fcf4b8');o(c,6,-42,7,7,'#526695');
 }else{
  star(c,0,-39,3,'#badcf9');star(c,-11,-33,1,'#d2c4e6');
  b(c,8,-27,5,16,'#232542');b(c,10,-33,1,8,'#232542');b(c,9,-25,2,2,'#ffc46d');
 }
 for(let j=0;j<8;j++)b(c,(j*7)%27-13,-21-j%3*3,2,1,'#a4d9fc');
 for(let j=-14;j<15;j+=4)b(c,j,-11-Math.abs(j%7),4,11+Math.abs(j%7),'#20233d');
 for(const dx of [-7,6])b(c,dx,-47,2,47,'#1b1d36');
 b(c,-16,-31,32,3,ink);b(c,-16,-18,32,2,ink);
 b(c,-26,-4,52,7,ink);b(c,-25,-4,50,2,keep?'#aba4c5':'#ffe0a2');
 glow(c,1,-29,60,'#76bdff40');
 c.restore();
}
function column(c,x,y,keep){
 b(c,x-12,y-59,24,60,ink);b(c,x-9,y-56,18,54,keep?'#645f86':'#946256');
 for(let i=-7;i<8;i+=5)b(c,x+i,y-48,2,40,keep?'#a298bd':'#d29a69');
 for(const j of [-60,-53,-9,-4]){
  b(c,x-15,y+j,30,6,ink);b(c,x-13,y+j,26,4,keep?'#827aa0':'#be7645');
  b(c,x-12,y+j,21,1,keep?'#d1c0df':light);
 }
}
function rosette(c,x,y,r,col){
 for(let i=0;i<8;i++){
  const t=i*Math.PI/4;
  l(c,x+r*.42*Math.cos(t),y+r*.42*Math.sin(t),x+r*Math.cos(t),y+r*Math.sin(t),col,2);
  o(c,x+r*Math.cos(t),y+r*Math.sin(t),2,2,col);
 }
 o(c,x,y,4,4,col);o(c,x,y,2,2,ink);
}
function coast(c){
 for(const [x,y,r] of [[35,98,51],[110,50,27],[776,48,42],[850,330,33],[244,554,42],[75,524,26],[796,548,52]]){
  for(let i=0;i<5;i++){
   const u=x+i*13-26,v=y+(i*9)%23;
   o(c,u,v+6,r,r>>2,'#46848a');o(c,u,v+5,r-2,r>>2,'#162838');
   o(c,u,v-3,r-4,r>>1,'#101e30');o(c,u,v-8,r-7,r>>2,'#364557');
   b(c,u-r+12,v-11,17,2,'#647481');
  }
 }
 for(let i=0;i<13;i++){
  const x=80+i*58;
  b(c,x-6,483,12,22,ink);b(c,x-4,488,4,13,'#775141');
  b(c,x-10,504,22,2,'#568283');b(c,x-5,509,10,1,'#78a194');
 }
 // Lighthouse on the offshore rocks.
 for(let y=0;y<61;y++){
  const r=9+Math.floor(y/8);
  b(c,68-r,24+y,2*r,1,ink);b(c,70-r,24+y,r*2-4,1,y%28<14?'#974344':'#d8c3a4');
  b(c,68+r-7,24+y,5,1,'#25203a72');
 }
 b(c,52,22,32,5,ink);b(c,58,9,20,14,ink);b(c,61,12,14,9,light);
 for(let i=0;i<8;i++)b(c,66-i,3+i,4+i*2,1,'#a54545');
 for(let j=0;j<3;j++)b(c,65,33+j*18,5,8,'#21283b');
 for(const y of [223,341,484]){
  b(c,68,y,726,4,'#241d2a');b(c,68,y+1,726,1,'#ddb078');
  for(let x=82;x<784;x+=54)b(c,x,y,4,4,'#46303a');
 }
 for(const [x,y] of [[68,221],[256,221],[533,221],[657,221],[95,483],[590,483]]){
  for(let i=0;i<=82;i++){
   const v=y-11+Math.round(10*Math.sin(i*Math.PI/82));
   b(c,x+i,v,1,3,ink);b(c,x+i,v,1,1,i%4===0?'#694b3c':'#d0a969');
  }
  for(const u of [x,x+82]){
   b(c,u-5,y-18,11,21,ink);b(c,u-3,y-16,7,17,wood);b(c,u-3,y-7,3,7,'#ac7548');
   b(c,u-5,y-12,11,4,'#ceac76');b(c,u-3,y-17,7,2,'#ffc579');
  }
 }
}
export function dressRoom(c,room){
 const keep=room.theme==='keep';
 if(room.theme==='harbor'){
  coast(c);b(c,0,0,880,580,'#09223e36');
  for(let i=0;i<80;i++)b(c,98+i*137%662,360+i*13%118,3+i%15,1,'#9ac6ca33');
  return;
 }
 b(c,0,0,880,580,keep?'#14173552':'#1b153244');
 const y=keep?112:89;
 for(const x of keep?[192,331,550,697]:[230,334,530,630]){
  windowArch(c,x,y,keep);
  for(let i=0;i<83;i++)b(c,x-16+Math.floor(i*.43),y+i,32,1,'#88bfff19');
 }
 for(const x of keep?[162,357,525,719]:[133,385,480,726])column(c,x,y,keep);
 if(keep){
  for(let i=0;i<4;i++){
   b(c,359-i*4,121+i*7,164+i*8,7,ink);b(c,361-i*4,121+i*7,160+i*8,4,'#766387');
   b(c,365-i*4,121+i*7,152+i*8,1,'#dfb995');
  }
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;
   l(c,445+40*Math.cos(a),277+40*Math.sin(a),445+55*Math.cos(a),277+55*Math.sin(a),'#d7b7769e',2);
  }
  rosette(c,445,277,18,'#e4bb75');glow(c,445,277,84,'#c484ff42');
  for(const x of [128,737])for(const dx of [0,3])l(c,x,244+dx,x<440?373:513,43+dx,'#1815289a');
 }else{
  for(let i=0;i<4;i++)rosette(c,432,200+58*i,11,'#d4995e');
  for(const x of [385,478])for(let j=0;j<23;j++)b(c,x,160+j*11,3,6,'#edd28e80');
  for(const dy of [0,12]){
   for(const [x,y,u,v] of [[443,125,682,125],[682,125,730,176],[730,176,730,322]]){
    l(c,x+(x===730?dy:0),y+(y===125?dy:0),u+(u===730?dy:0),v+(v===125?dy:0),'#211b29ab',4);
    l(c,x+(x===730?dy:0),y+(y===125?dy:0),u+(u===730?dy:0),v+(v===125?dy:0),'#e5b17390');
   }
  }
  for(const x of [265,597]){
   b(c,x-10,61,20,46,'#55253d');b(c,x-8,64,16,38,'#932e46');
   rosette(c,x,82,6,'#f4bb65');
  }
 }
 for(const m of room.props){
  if(m.kind==='lantern')glow(c,m.x,m.y-8,64,'#ffac4f59');
  if(m.kind==='cabinet'||m.kind==='museum-curio')glow(c,m.x,m.y-14,61,'#ffad4d4a');
  if(m.d>0)o(c,m.x+4,m.y+4,Math.round(m.w*.65),Math.max(4,Math.round(m.d*.28)),'#15132552');
 }
}
function skiff(c,t){
 c.save();c.translate(235+Math.round(4*Math.sin(t)),148+Math.round(2*Math.cos(t*2)));
 for(let i=0;i<9;i++)b(c,-49+i*11,21+i%3*3,15,2,'#82c3bc80');
 for(let i=0;i<27;i++){
  const r=63-Math.floor(i*i/51);
  b(c,-r,i-9,r*2,1,ink);if(i<24)b(c,3-r,i-9,r*2-6,1,i<9?'#522f2a':i%6?'#87472e':'#492932');
 }
 b(c,-61,-9,121,3,'#ecac64');b(c,-59,1,116,3,'#d08446');
 for(const x of [-42,0,40])b(c,x,-10,6,13,'#b87646');
 for(const x of [-23,-4,15]){
  b(c,x,-22,18,20,ink);b(c,x+2,-20,14,16,'#956241');l(c,x+2,-20,x+15,-6,'#edb763',2);
 }
 l(c,-46,-19,25,18,'#311e2b',4);l(c,-46,-19,25,18,'#e7aa67',2);
 l(c,44,-13,44,-47,ink,3);b(c,39,-41,12,15,ink);b(c,41,-39,8,9,light);
 glow(c,44,-34,42,'#ffa2449a');c.restore();
}
export function roomMotion(c,room,s,t){
 if(room.theme==='museum'&&!done(s)&&!running(s)){
  b(c,417,172,30,8,ink);b(c,419,172,26,5,'#a3324c');
  o(c,432,168,8,6,gold);b(c,423,171,19,2,light);b(c,431,159,3,5,light);
  if(s?.stage==='ready')glow(c,432,165,30,'#ffa342a0');
 }
 if(room.theme==='harbor'){
  skiff(c,t);
  glow(c,68,17,55,'#ffbe51ab');
  const v=95+Math.round(Math.sin(t*.65)*75);
  c.fillStyle='#ffefa91a';c.beginPath();c.moveTo(68,16);c.lineTo(358,v-31);c.lineTo(358,v+31);c.fill();
  for(let i=0;i<22;i++){
   const x=18+(i*167+Math.round(t*7))%860,y=125+i*47%400;
   o(c,x,y,45+i%4*10,5+i%8,'#a9e6da0c');
  }
  for(const [x,y] of [[410,59],[755,312],[487,452],[279,172]]){
   for(let i=0;i<9;i++)b(c,x-9+Math.round(5*Math.sin(t*2+i)),y+i*4,17-i,1,'#f4cc7447');
  }
 }else{
  for(let i=0;i<42;i++){
   const x=169+i*113%538+Math.round(Math.sin(t+i)*6),y=120+(i*37+Math.floor(t*5))%272;
   if(Math.sin(t*1.5+i)>0)b(c,x,y,2,2,'#ffe0a961');
  }
  if(room.theme==='keep'&&!done(s)){
   c.fillStyle=running(s)&&s.cue?'#6cf9fe35':'#bd98ff20';
   c.beginPath();c.moveTo(690,308);c.lineTo(400,74);c.lineTo(362,85);c.fill();
  }
 }
}
function stage(c,s,t){
 b(c,-88,-17,176,26,ink);b(c,-84,-14,168,18,'#763354');
 b(c,-79,-11,158,2,gold);b(c,-79,1,158,2,gold);
 b(c,-80,-101,160,85,ink);
 for(let i=0;i<7;i++)b(c,-62,-91+i*10,126,9,i%2?'#504069':'#45395e');
 if(done(s)){
  b(c,-32,-41,64,23,wood);b(c,-35,-44,70,5,gold);b(c,-25,-50,27,7,light);
  l(c,12,-43,22,-66,'#f3deff',3);b(c,9,-48,7,6,ink);
 }else{
  const x=Math.round(Math.sin(t*1.6)*6);
  for(const side of [-1,1]){
   if(side===1&&(!running(s)||!s.cue))continue;
   const u=x+side*21,v=-57+Math.round(Math.sin(t*2)*3);
   glow(c,u,v,31,'#79e8ff64');o(c,u,v-9,8,10,'#c5faff');
   o(c,u,v-8,6,6,ink);b(c,u-3,v-9,2,2,cyan);b(c,u+2,v-9,2,2,cyan);
   for(let i=0;i<22;i++)b(c,u-5-(i>>1),v+i,11+(i>>1)*2,1,'#aee2f490');
  }
 }
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  for(let i=0;i<76;i++){
   const x=40+Math.round(21*Math.sin(i*.033));
   b(c,x,-94+i,77-x,1,'#511938');b(c,x+3,-94+i,6,1,'#be3960');b(c,x+11,-94+i,3,1,'#93224e');
  }
  b(c,58,-49,20,5,gold);b(c,60,-49,14,1,light);
  b(c,77,-101,8,86,wood);b(c,78,-99,2,82,gold);c.restore();
 }
 for(let x=-56;x<=56;x+=56){
  o(c,x,-96,30,14,gold);o(c,x,-99,30,15,'#95204e');o(c,x,-103,27,12,'#d34b68');
  for(let i=-23;i<=23;i++){
   const y=-101+Math.round(11*Math.cos(i*.067));
   b(c,x+i,y,1,3,'#832546');b(c,x+i,y+3,1,1,'#f29c79');
   b(c,x+i,y-6,1,3,'#ae2852');
   if(i%8===0)b(c,x+i,y+7,2,4,gold);
  }
 }
 rosette(c,0,-97,9,light);
 for(let x=-72;x<=72;x+=12){
  o(c,x,-14,3,3,light);glow(c,x,-14,15,'#ffbe5b83');
 }
}
function cabinet(c,m){
 const w=m.w,h=m.kind==='museum-tall-case'?68:49,r=w/2;
 b(c,-r,-h,w,h+2,ink);b(c,3-r,-h+3,w-6,h-6,'#244055');
 b(c,4-r,-16,w-8,14,'#703535');b(c,5-r,-14,w-10,2,gold);
 for(const x of [2-r,r-5]){b(c,x,-h,4,h,gold);b(c,x,-h,1,h,light);}
 b(c,-r,-h,w,3,gold);b(c,1-r,-h+2,w-3,1,light);
 b(c,-7,-11,14,5,gold);b(c,-5,-10,10,1,light);
 glow(c,0,-32,22,'#ffc5675c');
 c.save();c.translate(0,-20);
 if(m.x===217||m.x===538){
  for(const side of [-1,1]){o(c,9*side,-15,5,6,gold);o(c,9*side,-15,3,4,'#364451');}
  o(c,0,-14,8,8,gold);b(c,-9,-21,18,3,light);b(c,-2,-9,4,7,gold);b(c,-8,-3,16,3,light);
  b(c,-5,-16,2,6,light);
 }else if(m.x===624||m.x===328){
  for(let i=-10;i<=10;i++)b(c,i,-18-Math.abs(i%5),1,17+Math.abs(i%5),gold);
  b(c,-11,-8,22,3,'#963355');o(c,0,-9,3,3,cyan);b(c,-11,-4,22,2,light);
 }else{
  o(c,0,-12,10,11,'#5bb5b9');o(c,3,-13,7,9,'#276080');b(c,-5,-25,10,6,gold);b(c,-7,-27,14,2,light);
  b(c,-9,-9,18,2,gold);b(c,-6,-3,12,3,gold);
 }
 c.restore();l(c,7-r,-h+5,14-r,-h+13,'#d3faff80',2);l(c,r-12,-27,r-7,-21,'#d3faff91',2);
}
export function caseProp(c,m,s,t){
 const active=running(s);
 switch(m.kind){
 case 'crate':{
  const r=Math.floor(m.w/2);
  b(c,-r,-29,m.w,32,ink);b(c,-r+2,-27,m.w-4,28,'#77412f');
  for(let i=3-r;i<r-4;i+=6)b(c,i,-20,5,20,'#99573a');
  for(let i=-26;i<=-22;i+=3)b(c,3-r,i,m.w-6,2,'#c08350');
  l(c,4-r,-19,r-6,-3,wood,4);l(c,4-r,-20,r-6,-4,'#df9f5b',2);
  for(const x of [4-r,r-7]){b(c,x,-28,4,30,'#3f3440');b(c,x+1,-18,2,2,light);}
  b(c,-7,-17,14,12,'#dfbb81');b(c,-5,-15,10,8,'#906345');
  if(m.variant)star(c,0,-11,3,light);
  else{b(c,-3,-13,7,5,light);b(c,-2,-11,5,1,wood);}
  break;
 }
 case 'caution-rope':
  if(!active&&!done(s))return false;
  for(const x of [-36,36]){b(c,x-3,-18,7,21,ink);b(c,x-1,-17,3,18,gold);}
  l(c,-34,-14,-13,1,'#c65a5c',3);l(c,-13,1,28,2,'#a54451',3);
  break;
 case 'lantern':
  if(m.x!==412||!active||s.cue)return false;
  b(c,-4,-20,8,24,ink);b(c,-8,-33,16,14,ink);b(c,-5,-31,10,9,'#456074');
  break;
 case 'armor':
  if(m.variant||(!active&&!done(s)))return false;
  b(c,-25,-9,50,15,ink);b(c,-22,-7,44,9,'#6c6976');b(c,-22,-7,44,2,'#d5c1ad');
  b(c,-8,-4,16,4,gold);
  break;
 case 'optical-stage':stage(c,s,t);break;
 case 'museum-tall-case':case 'museum-curio':case 'cabinet':cabinet(c,m);break;
 case 'dive-suit':
  for(const x of [-21,21]){b(c,x,-63,6,66,ink);b(c,x+1,-61,2,60,wood);}
  b(c,-26,-65,58,7,ink);b(c,-23,-63,52,2,gold);
  l(c,2,-58,2,-44,gold,2);o(c,3,-41,5,5,gold);o(c,3,-41,3,3,ink);
  if(!active&&!done(s)){
   b(c,-10,-24,9,22,'#382631');b(c,6,-24,9,22,'#382631');
   b(c,-13,-35,30,20,'#7f4834');b(c,-10,-23,24,4,gold);
   o(c,2,-39,15,14,ink);o(c,2,-39,13,12,gold);o(c,2,-39,10,9,'#374e52');
   b(c,-5,-44,8,2,cyan);b(c,-6,-37,17,1,wood);
  }break;
 case 'winch':
  b(c,-18,-13,36,16,ink);b(c,-15,-10,30,8,wood);
  b(c,-14,-25,28,17,ink);for(let j=-11;j<10;j+=3)b(c,j,-22,2,12,'#d5a676');
  wheel(c,9,-18,12,active?t*3:0,gold);break;
 case 'projector':
  b(c,-16,-8,32,11,ink);b(c,-12,-26,24,20,'#9f6645');b(c,-19,-23,11,11,gold);
  b(c,-23,-25,5,15,cyan);glow(c,-21,-18,23,'#91ddff87');
  for(const x of [-10,10])wheel(c,x,-32,8,t*1.9,'#ceaf85');break;
 case 'harbor-shed':case 'keep-shelf':case 'wardrobe':{
  const r=m.w/2,h=m.kind==='harbor-shed'?74:55;
  b(c,-r,-h,m.w,h,ink);b(c,3-r,4-h,m.w-6,h-7,'#502b31');
  for(let i=6-h;i<-3;i+=15){
   if(m.kind==='keep-shelf')for(let x=6-r;x<r-6;x+=5)b(c,x,i,4,12,['#b66756','#658583','#e3a654','#92618d'][Math.abs(Math.round(x+i))%4]);
   b(c,2-r,i+12,m.w-4,2,'#985d43');
  }
  if(m.kind!=='keep-shelf'){
   for(const x of [-17,1]){b(c,x,-45,16,44,wood);b(c,x+2,-43,11,39,'#60343a');b(c,x+6,-24,4,3,gold);}
   b(c,-16,-61,32,13,ink);b(c,-13,-59,26,8,'#ffbb62');b(c,-1,-60,2,11,wood);glow(c,0,-54,30,'#ffa7476a');
  }
  if(m.kind==='harbor-shed'){
   for(let i=0;i<20;i++){b(c,-32-i/2,-86+i,65+i,1,i%5?'#35566a':'#6a8a92');}
   b(c,-44,-67,89,5,ink);o(c,-28,-25,9,9,'#e36947');o(c,-28,-25,5,5,ink);b(c,-30,-34,4,5,light);b(c,-30,-20,4,5,light);
  }
  break;
 }
 default:return false;
 }
 return true;
}
export function evidence(c,item,room,s,t){
 const found=s?.clues?.includes(item.id),chase=running(s);
 const live=chase&&({museum:['plate'],harbor:[s.cue?'hose':'brass'],keep:['lens','mask','wire']}[room.theme]).includes(item.id);
 c.save();c.translate(item.x-room.origin.x,item.y-room.origin.y);
 o(c,0,0,14,4,'#160f286f');
 if(live)glow(c,0,-7,28,'#ffcf637e');
 switch(item.id){
 case 'plate':
  b(c,-3,-15,6,16,ink);b(c,-9,-2,18,4,gold);b(c,-13,-23,26,15,ink);b(c,-11,-21,22,11,gold);
  b(c,-9,-20,18,8,light);b(c,-6,-18,12,2,wood);b(c,-5,-14,10,1,wood);break;
 case 'grease':
  for(let i=0;i<4;i++)o(c,-9+i*6,-i%2*6,5,3,'#1f2035');b(c,-10,-2,5,1,'#9ebbc8');break;
 case 'thread':
  for(let i=0;i<33;i++)b(c,i-20,Math.sin(i*.32)*4,2,2,'#ff7286');
  b(c,-5,-11,11,12,'#98234c');b(c,-7,-13,15,3,light);b(c,-7,-2,15,3,gold);break;
 case 'manifest':
  b(c,-10,-15,19,18,ink);b(c,-9,-14,17,16,'#ccb074');b(c,-7,-16,18,15,'#ffdf9c');
  for(let y=-13;y<-3;y+=3)b(c,-5,y,10,1,wood);o(c,7,-5,3,3,'#b73a49');break;
 case 'hose':
  for(const [w,col] of [[6,ink],[2,'#597584']])for(let i=0;i<35;i++)b(c,i-19,Math.cos(i*.17)*6-6,w,w,col);
  b(c,13,-4,7,8,gold);b(c,17,-6,3,10,light);break;
 case 'brass':
  b(c,-4,-15,9,17,wood);b(c,-6,-3,18,5,gold);wheel(c,0,-12,10,s?.cue||done(s)?1.1:0,'#ee5741');break;
 case 'wire':
  o(c,0,-5,10,8,ink);o(c,0,-5,8,6,'#a9c7e8');o(c,0,-5,6,4,ink);
  l(c,0,-6,-13,-21,'#e2ddff',2);b(c,-14,-22,7,6,gold);break;
 case 'lens':
  o(c,0,-8,12,10,ink);o(c,0,-8,10,9,gold);o(c,0,-8,8,7,'#397eb1');o(c,2,-6,5,4,cyan);
  l(c,-6,-9,-2,-13,'#ffffff',2);break;
 case 'mask':
  for(const side of [-1,1]){
   o(c,side*6,-10,8,7,'#e1d5e6');o(c,side*6,-10,4,3,ink);
   l(c,side*12,-11,side*18,-17,gold,2);
  }
  b(c,-3,-13,6,12,'#fff3cd');b(c,-1,-6,2,3,'#90515a');break;
 }
 if(live||(!found&&s?.stage==='search'))star(c,0,-29+Math.round(Math.sin(t*3)*2),live?5:3,light);
 c.restore();
}
