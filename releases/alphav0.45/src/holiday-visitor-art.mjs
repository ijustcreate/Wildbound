import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const ink='#2e2532',gold='#dba760',snow='#e9deca';
const looks={
 buddy:['#e4af81','#33574a','#b9874b','#38281e','feather','gift',1.02],
 jovie:['#e7b38a','#955363','#89544f','#b48750','bonnet','songbook',.96],
 kevin:['#ebbf91','#985747','#726351','#a77348','stocking','bell',.73],
 kate:['#dfae86','#674c47','#64483b','#694133','scarf','map',1.04],
 harry:['#d5a383','#473e50','#55424b','#584838','cap','keys',.89],
 marv:['#dfae8e','#64664b','#594a3f','#56392e','brush','shovel',1.1],
 hermey:['#face9b','#475d80','#865b52','#e0a863','stocking','tools',.8],
 yukon:['#e2a175','#34525a','#745646','#9b4e34','stocking','lantern',1.09],
 hermit:['#97a25d','#694451','#687446','#74733d','crooked','letter',.99],
 holly:['#e5b184','#974d57','#795449','#bd8051','holly','lantern',.74],
 jack:['#eae0cc','#373440','#3f3a46','#e9e1cc','skull','candle',1.18],
 sally:['#9eafb0','#97616a','#596682','#904a44','stitches','spool',1],
 mayor:['#e8aa80','#45364a','#4f4050','#583b3b','top','ledger',.98],
 oogie:['#c8a165','#b49157','#a48250','#a78654','sack','die',1.13],
 doctor:['#e6bea0','#64705a','#625d57','#bd9d8e','glasses','ledger',.92],
 lock:['#d9ab91','#a04e4d','#833e41','#593c3d','imp','lantern',.77],
 shock:['#cfb2ac','#755071','#70546f','#84815a','crooked','map',.81],
 barrel:['#dabba0','#514759','#514759','#685044','mask','treats',.78],
 behemoth:['#b2a293','#967f68','#63514a','#8b6f60','braces','broom',1.16],
};
const rear=d=>d>=3&&d<=5,side=d=>d>=5?1:d>=1&&d<=3?-1:0;
const rect=(c,col,x,y,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c,col,ps)=>pixelPolygon(c,ps.map(([x,y])=>({x,y})),col);
const line=(c,col,x,y,a,b,w=1)=>pixelLine(c,{x,y},{x:a,y:b},col,w);
const patch=(c,col,x,y,ps)=>poly(c,col,ps.map(([dx,dy])=>[x+dx,y+dy]));

export function drawHolidayVisitor(c,actor,time,animator,size=71){
 const key=actor.look;
 if(key==='max'){
  drawMax(c,actor,time,size);
  return true;
 }
 if(key==='zero'||key==='rudolph'){
  drawSmallVisitor(c,actor,time,size);
  return true;
 }
 const look=looks[key];
 if(!look)return false;
 const [skin,shirt,pants,hairColor]=look;
 const appearance={skin,shirt,pants,shoes:'#4c3730',hair:['jack','doctor','oogie','barrel'].includes(key)?'bald':
  ['jovie','holly','sally'].includes(key)?'braids':'curls',hairColor,face:'classic'};
 const chair=key==='doctor',scale=size*look[6];
 if(chair)drawChair(c,actor,scale,time,false);
 animator.draw(c,{...actor,kind:'player',sprite:'player',appearance,holidayVisitor:key,
  ...(chair?{y:actor.y-scale*.025,moving:false,animationAction:'idle'}:{})},time,scale);
 if(chair)drawChair(c,actor,scale,time,true);
 return true;
}

export function poseHolidayVisitor(pose,key,singing){
 const prop=looks[key]?.[5];
 if(!singing&&!['gift','songbook','ledger','map','letter'].includes(prop))return;
 const [x,y,z]=pose.chest;
 pose.handR=[x+4.7,y+6.5,z-7];
 pose.handL=[x-4.5,y+6.4,z-7];
}

export function drawHolidayVisitorHead(c,h,d,key,time,singing){
 const [skin,coat,,hair,hat]=looks[key];
 const x=h.x,y=h.y,dir=side(d)||1,behind=rear(d);
 if(['skull','sack','mask'].includes(hat)){
  const wide=hat==='sack'?9:8;
  patch(c,ink,x,y,[[-wide,-5],[-wide+2,-10],[-2,-12],[4,-11],[wide,-7],[wide+1,-2],[wide,3],[4,6],[-4,6],[-wide,2]]);
  patch(c,skin,x,y,[[-wide+1,-5],[-wide+3,-9],[-2,-11],[4,-10],[wide-1,-6],[wide,-2],[wide-1,2],[3,5],[-3,5],[-wide+1,1]]);
  line(c,hat==='sack'?'#edd098':'#f8edd3',x-5,y-8,x+2,y-10);
  if(hat==='sack'){
   patch(c,skin,x,y,[[-7,-6],[-3,-16],[2,-17],[7,-14],[10,-10],[6,-11],[2,-9],[4,-6]]);
   line(c,'#725238',x-2,y-14,x+4,y-14);
   for(let i=0;i<3;i++)rect(c,'#82613d',x-5+i*4,y+3+(i%2));
  }
  if(!behind){
   const maskShift=side(d)*2;
   rect(c,ink,x-5+maskShift,y-4,4,3);rect(c,ink,x+1+maskShift,y-4,3,3);
   line(c,ink,x-4+maskShift,y+2,x+4+maskShift,y+2,2);
   for(let i=0;i<3;i++)rect(c,skin,x-3+maskShift+i*3,y+1);
  }
  return;
 }
 if(['top','stocking','feather','crooked','imp','cap','bonnet'].includes(hat)){
  const tall=hat==='top'?15:hat==='cap'?7:11,width=hat==='crooked'?10:7;
  const tip=hat==='imp'?6:hat==='crooked'?8:hat==='stocking'?4:0;
  patch(c,ink,x,y,[[-width,-7],[-width+2,-9],[-5,-tall],[0,-tall-2],[tip*dir+5,-tall],
   [6,-9],[width,-8],[width,-5],[-width,-5]]);
  const wool=key==='yukon'?'#a54d49':hat==='top'?'#453651':coat;
  patch(c,wool,x,y,[[-width+1,-7],[-4,-9],[-3,-tall],[1,-tall-1],[tip*dir+4,-tall],
   [5,-8],[width-1,-7],[width-1,-6],[-width+1,-6]]);
  line(c,hat==='feather'?gold:hat==='top'?'#ca7949':snow,x-width+2,y-7,x+width-2,y-7);
  if(key==='kevin')line(c,'#c7a37c',x-3,y-10,x+3,y-9,1);
  if(hat==='feather'||hat==='imp'){
   line(c,hat==='feather'?gold:'#c46d51',x-dir*3,y-11,x-dir*8,y-16,2);
   line(c,hat==='feather'?'#f1c37c':'#c46d51',x-dir*7,y-16,x-dir*11,y-15,2);
  }
  if(hat==='stocking')rect(c,snow,x+dir*7-1,y-tall,3,3);
  if(hat==='bonnet'||hat==='crooked')rect(c,'#d98177',x-dir*5-1,y-9,2,2);
 }
 if(!behind){
  if(hat==='glasses'){
   patch(c,skin,x,y,[[-7,-3],[-6,-10],[0,-12],[5,-9],[7,-4],[6,1],[-6,1]]);
   line(c,'#9c796e',x-3,y-9,x+4,y-8);
   rect(c,ink,x-6,y-3,5,4);rect(c,ink,x+1,y-3,5,4);
   rect(c,'#9eb5cb',x-5,y-2,3,2);rect(c,'#bdceda',x+2,y-2,3,2);rect(c,gold,x-1,y-2,2);
  }
  if(key==='yukon'){
   patch(c,'#733c30',x,y,[[-7,0],[-3,2],[0,0],[5,1],[7,0],[6,5],[2,8],[-2,8],[-6,5]]);
   line(c,'#c47448',x-4,y+3,x-1,y+6);
   line(c,'#a9573c',x+3,y+2,x+3,y+6);
  }
  if(hat==='stitches'||hat==='braces'){
   line(c,'#6f5454',x-4,y+1,x+4,y+3);
   rect(c,'#b38774',x-2,y+1,1,3);rect(c,'#b38774',x+2,y+2,1,3);
  }
  if(singing&&Math.sin(time*(key==='buddy'?8:6))>-.18){
   rect(c,'#673d43',x+side(d)*2-1,y+3,3,2);
   rect(c,'#a16465',x+side(d)*2,y+4,2,1);
  }
 }
 if(hat==='holly'){
  patch(c,'#42644c',x-5,y-7,[[-4,-2],[2,-3],[3,2],[0,3],[-3,2]]);
  rect(c,'#c37168',x-6,y-7,3,2);rect(c,snow,x-7,y-9,2,1);
 }
 if(hat==='brush')line(c,hair,x-7,y-8,x-1,y-11,2);
}

export function drawHolidayVisitorCoat(c,p,d,key){
 const {x,y}=p.chest,waist=p.pelvis.y;
 const [,coat,,,hat]=looks[key],w=Math.max(4,Math.abs(p.shoulderL.x-p.shoulderR.x)*.48);
 if(['buddy','jovie','kate','hermit','holly','sally','shock','mayor','jack'].includes(key)){
  patch(c,ink,x,waist,[[-w,-2],[w,-2],[w+2,5],[2,7],[-3,7],[-w-2,5]]);
  patch(c,coat,x,waist,[[-w+1,-2],[w-1,-2],[w+1,4],[2,6],[-3,6],[-w-1,4]]);
  line(c,key==='jack'?'#887a82':key==='shock'?'#a889a2':snow,x-w+.2,waist+4,x+w-.4,waist+4,1);
 }
 if(hat==='sack'){
  const broad=w+4,hem=waist+9;
  poly(c,'#4c392f',[[x-w,y-3],[x+w,y-3],[x+broad,y+4],[x+broad+1,hem-4],[x+w,hem],
   [x-w-1,hem],[x-broad-1,hem-3],[x-broad,y+3]]);
  poly(c,'#9f7449',[[x-w+1,y-2],[x+w-1,y-2],[x+broad-1,y+4],[x+broad,hem-4],[x+w-1,hem-1],
   [x-w,hem-1],[x-broad,hem-4],[x-broad+1,y+3]]);
  poly(c,'#c09a5e',[[x-w+2,y-1],[x+w-1,y-1],[x+w+1,y+4],[x+w,hem-4],
   [x+2,hem-2],[x-w-2,hem-3],[x-w-2,y+4]]);
  line(c,'#735139',x+side(d)*3,waist+1,x+side(d)*3-4,hem-2);
  for(let i=0;i<4;i++)rect(c,'#e4bf7d',x+side(d)*3-4+i%2,waist+i*2,2,1);
  patch(c,'#493e50',x+w-1,waist,[[-1,-2],[3,-2],[4,2],[2,4],[-1,2]]);
  patch(c,'#785873',x+w-1,waist,[[0,-1],[2,-2],[3,1],[1,3],[0,1]]);
  patch(c,'#5f6649',x,y,[[-w-1,-3],[w+2,-3],[w+1,1],[3,5],[1,0],[-3,5],[-w-1,0]]);
  for(const i of [-4,3])rect(c,gold,x+i,y+3,2,2);
 }else if(key==='mayor'||key==='behemoth'){
  line(c,key==='mayor'?'#b97149':'#59473a',x-w,y-2,x+w,waist,2);
  if(key==='behemoth')line(c,'#59473a',x+w,y-2,x+w-1,waist,2);
  rect(c,gold,x+2,y+4,2,2);
 }else if(key==='barrel'){
  line(c,'#d9ba92',x-w,y-1,x+w,y+4,1);
  line(c,'#d9ba92',x+w,y-1,x-w,y+4,1);
 }else if(key==='jack'){
  for(const i of [-2,2])line(c,'#a6a0a4',x+i,y-1,x+i+.5,waist-1,1);
  if(!rear(d))patch(c,'#c9c1b5',x,y,[[-4,-4],[-1,-3],[0,-1],[1,-3],[4,-4],[2,0],[0,1],[-2,0]]);
 }else{
  line(c,key==='kate'?gold:snow,x-w,y-2,x+w,y-1,2);
  if(!rear(d)){line(c,key==='sally'?'#b5a07d':gold,x+1,y+1,x+2,waist,1);rect(c,ink,x-1,waist-2,2,2);}
 }
 if(key==='sally')rect(c,'#b9a56f',x-w+1,y+2,3,3);
}

export function drawHolidayVisitorProp(c,p,d,key,time){
 const type=looks[key][5],h=p.handR;
 const x=h.x,y=h.y;
 if(['map','ledger','letter','songbook','gift'].includes(type)){
  const bx=(p.handL.x+x)/2,by=(p.handL.y+y)/2;
  if(type==='gift'){
   rect(c,ink,bx-4,by-5,8,8);rect(c,'#dfbc83',bx-3,by-4,6,6);
   rect(c,'#9a4548',bx-1,by-5,2,7);rect(c,'#b45751',bx-3,by-2,6,1);
   rect(c,'#e19977',bx-1,by-7,2,2);return;
  }
  patch(c,ink,bx,by,[[-5,-5],[-1,-4],[0,-4],[4,-6],[5,0],[0,3],[-4,2]]);
  patch(c,type==='ledger'?'#ad704b':'#e0cda3',bx,by,[[-4,-4],[-1,-3],[1,-3],[3,-5],[4,0],[0,2],[-3,1]]);
  line(c,'#806351',bx,by-2,bx,by+1);
  if(type==='songbook')rect(c,'#a47b65',bx-3,by-1,2);
  return;
 }
 if(type==='lantern'||type==='candle'){
  const spark=Math.sin(time*11)>.2?'#fff1be':'#f2ca80';
  rect(c,ink,x-2,y-2,5,7);rect(c,'#a46b42',x-1,y,3,4);rect(c,spark,x,y+1,2,2);
  rect(c,gold,x-1,y-1,4,1);return;
 }
 if(type==='broom'||type==='shovel'){
  line(c,'#7f5738',x,y-5,x+2,y+8,2);
  patch(c,type==='broom'?gold:'#aeb5ba',x+2,y+8,[[-1,-1],[2,-1],[4,3],[-2,3]]);
  return;
 }
 const tint={die:'#ebbf81',keys:'#cfaa65',tools:'#a5acb1',bell:'#d4a467',spool:'#ba7581',treats:'#b8794d'}[type];
 rect(c,ink,x-2,y-1,5,5);rect(c,tint,x-1,y,3,3);rect(c,type==='die'?ink:snow,x,y,1,1);
}

function footShadow(c,w){
 patch(c,'#22263542',0,0,[[-w,1],[-w+3,-3],[w-2,-3],[w+2,0],[w,4],[-w+3,4]]);
}

function drawMax(c,a,t,size){
 const dx=a.faceX??0,dy=a.faceY??1,m=Math.hypot(dx,dy),fx=m?dx/m:0,fy=m?dy/m:1;
 const local=(x,y,z=0)=>[fx*y-fy*x,(fy*y+fx*x)*.5-z];
 const near=fy>-.55;
 const place=(x,y,z,scale,paint)=>{
  const [px,py]=local(x,y,z);
  c.save();c.translate(Math.round(px),Math.round(py));c.scale(scale,1);paint();c.restore();
 };
 c.save();c.translate(Math.round(a.x),Math.round(a.y));c.scale(size/71,size/71);
 footShadow(c,13);
 const wiggle=Math.sin(t*(a.moving?7:10))*2;
 const tail=local(wiggle,-14,14),curl=local(wiggle*2,-19,19);
 line(c,'#52362d',tail[0],tail[1],curl[0],curl[1],4);
 line(c,'#be8752',tail[0],tail[1]-1,curl[0],curl[1]-1,2);
 const paws=[[-4,-9],[4,-9],[-4,8],[4,8]].sort((p,q)=>local(...p)[1]-local(...q)[1]);
 const gait=a.moving?Math.sin((a.step||0)*.86)*2.6:0;
 for(const [x,y] of paws){
  place(x,y+gait*Math.sign(x*y),0,1,()=>{
   rect(c,'#654332',-2,-12,4,11);rect(c,'#ad7a4d',-1,-11,2,7);
   rect(c,'#d4ad7c',-2,-4,4,3);rect(c,'#5d4237',-2,-1,4,2);
  });
 }
 const bodyWidth=8+Math.abs(fx)*7;
 patch(c,'#654432',0,-13,[[-bodyWidth,1],[-bodyWidth+2,-5],[-5,-8],[5,-8],
  [bodyWidth-2,-5],[bodyWidth,1],[bodyWidth-1,5],[-bodyWidth+2,5]]);
 patch(c,'#a6744b',0,-13,[[-bodyWidth+1,0],[-bodyWidth+3,-4],[-5,-7],[5,-7],
  [bodyWidth-3,-4],[bodyWidth-1,1],[bodyWidth-2,4],[-bodyWidth+3,4]]);
 patch(c,'#424e3a',0,-13,[[-bodyWidth+2,0],[-bodyWidth+4,-4],[-5,-7],[6,-7],
  [bodyWidth-3,-4],[bodyWidth-2,-1],[bodyWidth-3,2],[-bodyWidth+3,2]]);
 line(c,'#7d8560',-bodyWidth+3,-14,bodyWidth-3,-14,2);
 line(c,'#a77c4e',-Math.abs(fx)*3,-19,Math.abs(fx)*3,-11,2);
 if(near){
  place(0,10,12,1,()=>patch(c,'#ead0a0',0,0,[[-5,-4],[-1,-5],[5,-4],[4,4],[1,6],[-2,4]]));
 }
 const head=local(0,10,23),side=Math.abs(fx)>.45;
 c.save();c.translate(Math.round(head[0]),Math.round(head[1]));
 if(fx<-.12)c.scale(-1,1);
 patch(c,'#4d352d',0,0,[[-8,-4],[-6,-8],[-2,-9],[4,-9],[8,-6],[9,-1],[8,3],[7,7],[3,6],
  [1,3],[-3,4],[-5,7],[-8,5],[-9,1]]);
 patch(c,'#ac754c',0,0,[[-6,-4],[-5,-7],[-2,-8],[4,-8],[7,-5],[6,1],[4,4],[-2,4],[-5,2]]);
 patch(c,'#d29059',0,0,[[-5,-3],[-3,-7],[2,-7],[5,-5],[4,-1],[1,0],[-4,0]]);
 if(near||side){
  const shift=side?3:0,eye=side?2:-3;
  patch(c,'#e3bd88',shift,1,[[-3,-2],[2,-2],[4,0],[3,3],[-2,3],[-4,1]]);
  rect(c,'#433239',shift-1,-1,3,2);
  rect(c,'#473531',eye,-4,2,2);
  if(!side)rect(c,'#473531',3,-4,2,2);
  rect(c,'#f6e5bc',eye,-4);
 }
 line(c,'#785338',-2,-8,-3,-15);line(c,'#936846',-3,-12,-7,-14);line(c,'#ae8152',-3,-13,0,-16);
 rect(c,'#e7e4d1',-4,-16,2);rect(c,'#d87a6b',0,-17,2);
 c.restore();c.restore();
}

function drawChair(c,a,size,time,front){
 const s=size/71,side=Math.abs(a.faceX??0)>.3,back=a.faceY<-.45;
 c.save();c.translate(Math.round(a.x),Math.round(a.y));c.scale(s,s);
 if(!front){
  rect(c,ink,-15,-34,29,11);rect(c,'#73503e',-13,-34,25,8);rect(c,'#b78258',-12,-33,22,2);
 }else{
  const wheels=side?[-13,9]:[-13,11];
  for(const x of wheels){
   patch(c,ink,x,-3,[[-7,-3],[-3,-8],[3,-8],[7,-3],[7,3],[3,6],[-3,6],[-7,3]]);
   patch(c,'#b07e53',x,-3,[[-5,-2],[-2,-6],[2,-6],[5,-2],[5,2],[2,4],[-2,4],[-5,2]]);
   rect(c,'#4a3835',x-3,-6,6,5);
   const angle=a.moving?(a.step??time)*.7:0;
   line(c,gold,x-4*Math.cos(angle),-3-4*Math.sin(angle),x+4*Math.cos(angle),-3+4*Math.sin(angle));
  }
  rect(c,ink,-13,-15,26,4);rect(c,'#a16743',-12,-15,24,2);
  if(back)rect(c,'#74513b',-10,-27,20,11);
 }
 c.restore();
}

function drawSmallVisitor(c,a,t,size){
 const ghost=a.look==='zero',s=size/71,f=a.faceX<-.12?-1:1,back=a.faceY<-.65;
 c.save();c.translate(Math.round(a.x),Math.round(a.y));c.scale(s,s);
 footShadow(c,13);
 const bob=ghost?Math.round(Math.sin(t*3.1)*2):0;
 c.translate(0,bob);c.scale(f,1);
 if(ghost){
  patch(c,'#7b99aa',0,-18,[[-21,4],[-11,-3],[-2,-4],[3,-9],[9,-9],[13,-5],[18,-3],[19,1],[10,3],
   [6,4],[-6,6],[-17,10],[-13,6]]);
  patch(c,'#dce1dc',0,-18,[[-18,4],[-9,-3],[1,-3],[5,-8],[9,-8],[12,-4],[17,-2],[10,1],
   [4,3],[-6,5],[-14,8],[-11,5]]);
  patch(c,'#a6bbc3',-1,-21,[[-5,-4],[-2,-8],[0,-1],[7,1],[5,4],[-1,1]]);
  if(!back)rect(c,'#4e5363',8,-23,1,2);
  rect(c,'#e99162',16,-21,4,3);rect(c,'#f9d08a',17,-21,2,1);
 }else{
  const gait=a.moving?Math.round(Math.sin((a.step||0)*.86)*3):0;
  for(const [i,x] of [-9,-5,5,9].entries()){
   const dx=i%2?gait:-gait;
   line(c,i%2?'#754a36':'#b47b56',x,-12,x+dx,-2,3);
   rect(c,'#483333',x+dx-1,-3,3,3);
  }
  patch(c,'#684637',0,-15,[[-16,-3],[-12,-8],[-2,-9],[7,-7],[13,-10],[17,-7],[13,3],[8,5],[-10,5],[-14,2]]);
  patch(c,'#b47b54',0,-15,[[-14,-4],[-10,-7],[-2,-8],[7,-6],[12,-8],[15,-6],[12,2],[8,4],[-9,3],[-13,1]]);
  patch(c,'#e2bf96',0,-15,[[-6,2],[5,1],[10,-3],[13,-3],[10,3],[5,4],[-6,4]]);
  patch(c,'#9c524e',0,-15,[[6,-9],[10,-10],[13,-7],[10,0],[8,2],[7,7],[4,6],[6,0],[6,-4]]);
  line(c,'#e2c8a5',7,-21,10,-19);
  patch(c,'#754832',7,-25,[[-3,-3],[-1,-8],[3,-10],[6,-7],[7,-4],[11,-2],[11,1],[8,3],[3,2],[-2,1]]);
  patch(c,'#bc8256',7,-25,[[-2,-3],[0,-7],[3,-9],[6,-6],[6,-3],[10,-1],[10,1],[8,2],[3,1],[-1,0]]);
  line(c,'#bca184',9,-33,8,-39);line(c,'#d4bf9d',8,-37,5,-40);
  line(c,'#ceb195',11,-33,13,-40);line(c,'#e3cbab',12,-36,15,-38);
  if(!back)rect(c,ink,11,-29,2,2);
  c.save();c.globalAlpha=.24+Math.sin(t*4)*.06;rect(c,'#d76f68',15,-29,6,6);c.restore();
  rect(c,'#d85f58',16,-27,3,3);rect(c,'#ffbe9d',17,-27,2,1);
 }
 c.restore();
}
