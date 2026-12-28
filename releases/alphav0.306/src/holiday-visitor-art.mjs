import {hasWinterLook,winterHead,winterCoat} from './christmas-resident-art.mjs';
import {oval} from './holiday-pixel-art.mjs';
import {festivalMask} from './holiday-faces.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const ink='#2e2532',gold='#dba760',snow='#e9deca';
const looks={
 santa:['#edb18a','#c72c3d','#a42538','#e9ddce','fur',null,1],
 'ribbon-elf':['#d09070','#973541','#31635a','#b76754','elf','train',.89],
 'fir-elf':['#97684e','#246151','#7f373a','#533b2a','elf','star',.94],
 buddy:['#e4af81','#23714b','#edb541','#38281e','feather','gift',1.02],
 jovie:['#e7b38a','#d25582','#91435b','#b48750','bonnet','songbook',.96],
 kevin:['#ebbf91','#ba3136','#634946','#d28c3d','stocking','bell',.73],
 kate:['#dfae86','#925439','#663e36','#694133','scarf','map',1.04],
 harry:['#d5a383','#393748','#483941','#584838','cap','keys',.89],
 marv:['#dfae8e','#83543b','#494455','#56392e','brush','shovel',1.1],
 hermey:['#face9b','#2776af','#cb3945','#e0a863','stocking','tools',.8],
 yukon:['#e2a175','#276d86','#674331','#9b4e34','stocking','lantern',1.09],
 hermit:['#aec849','#be293d','#839737','#789135','crooked','letter',.99],
 holly:['#e5b184','#d83951','#994365','#bd8051','holly','lantern',.74],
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
 animator.draw(c,{...actor,kind:'player',sprite:'player',appearance,holidayVisitor:key,winterResident:hasWinterLook(key),
  ...(chair?{y:actor.y-scale*.025,moving:false,animationAction:'idle'}:{})},time,scale);
 if(chair)drawChair(c,actor,scale,time,true);
 return true;
}

export function poseHolidayVisitor(pose,key,singing){
 const prop=looks[key]?.[5];
 if(!singing&&!['gift','train','songbook','ledger','map','letter'].includes(prop))return;
 const [x,y,z]=pose.chest;
 pose.handR=[x+4.7,y+6.5,z-7];
 pose.handL=[x-4.5,y+6.4,z-7];
}

export function drawHolidayVisitorHead(c,h,d,key,time,singing,mouth){
 const [skin,coat,,hair,hat]=looks[key];
 if(hasWinterLook(key))return winterHead(c,h,d,key,time,singing,skin,hair,coat,mouth);
 const x=h.x,y=h.y,dir=side(d)||1,behind=rear(d);
 if(['skull','sack','mask'].includes(hat)){
  if(hat==='sack'){
   patch(c,ink,x,y,[[-8,-5],[-4,-17],[2,-18],[8,-15],[11,-9],[7,-10],[3,-8],[6,-5]]);
   patch(c,skin,x,y,[[-7,-6],[-3,-16],[2,-17],[7,-14],[10,-10],[6,-11],[2,-9],[4,-6]]);
   line(c,'#725238',x-2,y-14,x+4,y-14);
   for(let i=0;i<3;i++)rect(c,'#82613d',x-5+i*4,y+3+(i%2));
  }
  festivalMask(c,x,y,hat,side(d),behind);
  return;
 }
 if(['top','crooked','imp'].includes(hat)){
  const tall=hat==='top'?15:11,width=hat==='crooked'?10:7;
  const tip=hat==='imp'?6:hat==='crooked'?8:0;
  patch(c,ink,x,y,[[-width,-7],[-width+2,-9],[-5,-tall],[0,-tall-2],[tip*dir+5,-tall],
   [6,-9],[width,-8],[width,-5],[-width,-5]]);
  const wool=hat==='top'?'#453651':coat;
  patch(c,wool,x,y,[[-width+1,-7],[-4,-9],[-3,-tall],[1,-tall-1],[tip*dir+4,-tall],
   [5,-8],[width-1,-7],[width-1,-6],[-width+1,-6]]);
  line(c,hat==='top'?'#ca7949':snow,x-width+2,y-7,x+width-2,y-7);
  if(hat==='imp'){
   line(c,'#c46d51',x-dir*3,y-11,x-dir*8,y-16,2);
   line(c,'#c46d51',x-dir*7,y-16,x-dir*11,y-15,2);
  }
  if(hat==='crooked')rect(c,'#d98177',x-dir*5-1,y-9,2,2);
 }
 if(!behind){
  if(hat==='glasses'){
   patch(c,skin,x,y,[[-7,-3],[-6,-10],[0,-12],[5,-9],[7,-4],[6,1],[-6,1]]);
   line(c,'#9c796e',x-3,y-9,x+4,y-8);
   rect(c,ink,x-6,y-3,5,4);rect(c,ink,x+1,y-3,5,4);
   rect(c,'#9eb5cb',x-5,y-2,3,2);rect(c,'#bdceda',x+2,y-2,3,2);rect(c,gold,x-1,y-2,2);
  }
  if(hat==='stitches'||hat==='braces'){
   line(c,'#6f5454',x-4,y+1,x+4,y+3);
   rect(c,'#b38774',x-2,y+1,1,3);rect(c,'#b38774',x+2,y+2,1,3);
  }
 }
 if(!behind&&['sally','mayor','lock','shock','behemoth','doctor'].includes(key)){
  const turn=side(d),cx=x+turn;
  if(key==='sally'){
   patch(c,'#87b4b6',cx,y,[[-6,-4],[6,-4],[6,1],[3,5],[-2,5],[-6,1]]);
   for(const sign of [-1,1]){
    const edge=x+sign*6;
    line(c,'#702f36',edge,y-6,edge+sign*2,y+8,3);
    line(c,'#ad4536',edge,y-6,edge+sign,y+6);
   }
   for(const s of [-1,1]){
    const ex=cx+s*3;
    rect(c,ink,ex-2,y-4,5,4);rect(c,ink,ex-1,y-5,3,6);
    rect(c,'#fff4db',ex-1,y-4,3,4);rect(c,'#fff4db',ex-2,y-3,5,2);
    rect(c,ink,ex+turn,y-3,1,2);
    line(c,ink,ex+s,y-4,ex+s*3,y-6);
    line(c,ink,ex,y-4,ex,y-6);
   }
   line(c,'#783745',cx-4,y+1,cx,y+3);line(c,'#783745',cx,y+3,cx+5,y+1);
   rect(c,'#bf5459',cx-1,y+2,3,2);
   for(const i of [-3,3])rect(c,ink,cx+i,y+1,1,3);
  }else if(key==='mayor'){
   patch(c,'#e89965',cx,y,[[-6,-4],[6,-4],[5,2],[1,8],[-2,7],[-5,1]]);
   for(const s of [-1,1]){
    rect(c,ink,cx+s*3-2,y-3,5,3);rect(c,ink,cx+s*3-1,y-4,3,5);
    rect(c,s<0?'#ffdd8d':'#f4edca',cx+s*3-1,y-3,3,3);
    rect(c,ink,cx+s*3,y-2);
   }
   patch(c,ink,cx,y,[[-4,1],[4,1],[1,5],[-1,5]]);rect(c,snow,cx-2,y+1,5,1);
   patch(c,'#b75943',cx,y,[[-1,-2],[2,1],[-1,1]]);
  }else if(key==='lock'||key==='shock'){
   const devil=key==='lock';
   patch(c,ink,cx,y,[[-6,-4],[6,-4],[5,2],[1,6],[-4,4]]);
   patch(c,devil?'#ec6547':'#b597c8',cx,y,[[-5,-4],[5,-4],[4,2],[1,5],[-3,3]]);
   for(const s of [-1,1]){
    line(c,ink,cx+s,y-2,cx+s*5,y-4,2);
    rect(c,'#fff1b3',cx+s*3-1,y-2,3,2);rect(c,ink,cx+s*3,y-2,1,2);
   }
   line(c,ink,cx-3,y+2,cx+3,y+1,2);rect(c,snow,cx-2,y+1,4,1);
   if(devil)for(const s of [-1,1])patch(c,'#db5542',x,y,[[s*4,-7],[s*8,-16],[s*8,-7]]);
   else patch(c,'#8c5e89',cx,y,[[0,-2],[5,1],[0,1]]);
  }else if(key==='doctor'){
   rect(c,'#d9b69d',cx-1,y-1,2,3);
   line(c,ink,cx-3,y+3,cx+3,y+2);
   for(const s of [-1,1])line(c,'#e2f3df',cx+s*3-1,y-1,cx+s*3+1,y-3);
  }else{
   line(c,ink,cx-5,y-4,cx-1,y-3,2);line(c,ink,cx+1,y-3,cx+5,y-4,2);
   rect(c,'#967565',cx-2,y-1,4,3);rect(c,snow,cx+2,y+3,2,2);
  }
 }

}

export function drawHolidayVisitorCoat(c,p,d,key){
 if(hasWinterLook(key))return winterCoat(c,p,d,key,looks[key][1]);
 const {x,y}=p.chest,waist=p.pelvis.y;
 const [,coat,,,hat]=looks[key],w=Math.max(4,Math.abs(p.shoulderL.x-p.shoulderR.x)*.48);
 if(['sally','shock','mayor','jack'].includes(key)){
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
  line(c,snow,x-w,y-2,x+w,y-1,2);
  if(!rear(d)){line(c,key==='sally'?'#b5a07d':gold,x+1,y+1,x+2,waist,1);rect(c,ink,x-1,waist-2,2,2);}
 }
 // Shoulder mantles, striped scarves and contrasting fastenings stay on the rig.
 const cloth={
  sally:['#55517a','#e1b765'],shock:['#443554','#c893de'],lock:['#7d2739','#f59038'],
  mayor:['#502a49','#faab47'],doctor:['#364c49','#a5e4c7'],behemoth:['#664339','#e4a465'],
 }[key];
 if(cloth){
  const [base,edge]=cloth,s=side(d)||1;
  patch(c,ink,x,y,[[-w-3,1],[-w,-5],[w,-5],[w+3,1],[0,4]]);
  patch(c,base,x,y,[[-w-2,0],[-w,-4],[w,-4],[w+2,0],[0,3]]);
  line(c,edge,x-w-1,y-1,x,y+1);
  line(c,edge,x,y+1,x+w+1,y-1);
  if(!rear(d)){
   rect(c,gold,x-1,y,3,3);rect(c,snow,x-1,y,1,1);
  }
 }
 if(key==='sally')rect(c,'#b9a56f',x-w+1,y+2,3,3);
}

export function drawHolidayVisitorProp(c,p,d,key,time){
 const type=looks[key][5],h=p.handR;
 if(!type)return;
 const x=h.x,y=h.y;
 if(type==='train'){
  const bx=Math.round((x+p.handL.x)/2);
  rect(c,ink,bx-7,y-5,15,6);rect(c,'#4d9478',bx-6,y-4,12,4);
  rect(c,'#a13b41',bx-6,y-8,6,8);rect(c,gold,bx-5,y-7,3,3);
  rect(c,gold,bx+3,y-7,2,4);
  for(const j of [-5,0,4]){rect(c,ink,bx+j,y,3,3);rect(c,gold,bx+j+1,y+1);}
  rect(c,snow,bx+3+Math.sin(time*6),y-8-(time*6)%5,2,2);return;
 }
 if(type==='star'){
  line(c,gold,x,y,x,y+6);
  patch(c,ink,x,y,[[0,2],[2,5],[6,5],[3,8],[4,12],[0,10],[-4,12],[-3,8],[-6,5],[-2,5]]);
  patch(c,'#f8b939',x,y,[[0,3],[1,6],[5,6],[2,8],[3,11],[0,9],[-3,11],[-2,8],[-5,6],[-1,6]]);
  rect(c,'#fff3ba',x-1,y+6,2,2);return;
 }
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
 if(type==='keys'){
  rect(c,gold,x-2,y,5,4);rect(c,ink,x-1,y+1,3,2);
  for(const j of [-2,1]){rect(c,gold,x+j,y+3,1,5+j);rect(c,snow,x+j,y+6+j,3,1);}return;
 }
 if(type==='bell'){
  patch(c,ink,x,y,[[0,-2],[3,1],[4,5],[6,7],[-5,7],[-3,4],[-2,0]]);
  patch(c,gold,x,y,[[0,-1],[2,1],[3,5],[4,6],[-4,6],[-2,4],[-1,1]]);
  rect(c,snow,x-1,y+2,1,3);rect(c,gold,x,y+7,2,2);return;
 }
 if(type==='tools'){
  line(c,snow,x,y,x+3,y-6);rect(c,ink,x,y-10,7,6);rect(c,'#86c2c8',x+1,y-9,5,4);
  line(c,snow,x+1,y-6,x+4,y-9);return;
 }
 if(type==='spool'){
  line(c,snow,p.handL.x,p.handL.y,x,y+3);
  rect(c,'#cc6981',x-2,y-2,5,6);
  for(const j of [-3,4])rect(c,gold,x-3,y+j,7,1);return;
 }
 if(type==='treats'){
  rect(c,ink,x-4,y,9,7);rect(c,'#cd6732',x-3,y+1,7,5);
  for(const j of [-2,1])rect(c,ink,x+j,y+2,2,2);
  rect(c,'#a4bf58',x,y-2,2,3);return;
 }
 rect(c,ink,x-4,y-3,9,9);rect(c,'#ebbf81',x-3,y-2,7,7);
 for(const j of [-2,0,2])rect(c,ink,x+j,y+1+j,1,1);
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
 line(c,'#327255',-bodyWidth+3,-16,bodyWidth-3,-16,4);
 line(c,'#da4b3b',-bodyWidth+3,-13,bodyWidth-3,-13,2);
 for(let i=4-bodyWidth;i<bodyWidth-2;i+=5){
  line(c,'#ffc858',i,-18,i+2,-13);
  rect(c,snow,i,-13,2);
 }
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
 for(const k of [-1,1]){
  const x=k*(side?6:7);
  oval(c,x,-1,3,6,ink);oval(c,x,0,2,5,'#71412d');
  line(c,'#ac603a',x-1,-4,x-1,1);
 }
 if(near||side){
  const shift=side?3:0,eye=side?2:-3;
  const tilt=Math.round(5*(a.holidayLift||0));
  line(c,'#663b2d',shift-8,5+tilt,shift+10,5-tilt,3);
  line(c,'#d99e61',shift-8,4+tilt,shift+10,4-tilt);
  line(c,'#b07146',shift+7,5-tilt,shift+9,1-tilt,2);
  patch(c,'#e3bd88',shift,1,[[-3,-2],[2,-2],[4,0],[3,3],[-2,3],[-4,1]]);
  oval(c,shift,0,2,1,ink);rect(c,snow,shift,-1);
  for(const ex of side?[eye]:[eye,3]){
   oval(c,ex,-4,2,2,'#ffe7b7');rect(c,ink,ex-1,-5,3,3);rect(c,snow,ex-1,-5);
   line(c,'#643824',ex-1,-7,ex+1,-7);
  }

 }
 line(c,'#b83137',-7,-8,6,-8,2);rect(c,gold,-2,-10,4,3);
 line(c,'#785338',-2,-8,-3,-15,2);line(c,'#936846',-3,-12,-7,-14);line(c,'#ae8152',-3,-13,0,-16);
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
  if(!back){rect(c,ink,7,-24,3,4);rect(c,snow,8,-24);line(c,ink,10,-19,15,-20);}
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
  patch(c,'#982c33',0,-20,[[-11,-2],[1,-2],[4,5],[1,8],[-10,7]]);
  line(c,gold,-10,-14,2,-14);line(c,'#ef5750',-10,-21,1,-21,2);
  for(const x of [-7,-3,1])rect(c,snow,x,-18,2,2);
  line(c,'#722f32',6,-23,11,-17,4);line(c,'#e94738',6,-24,11,-18,2);
  oval(c,10,-16,3,3,ink);oval(c,10,-16,2,2,gold);rect(c,snow,9,-17,2);
  patch(c,'#ffe2b5',0,-25,[[5,-4],[0,-5],[-3,-10],[3,-9],[7,-6]]);
  line(c,'#a96449',1,-33,4,-30,2);
  patch(c,'#754832',7,-25,[[-3,-3],[-1,-8],[3,-10],[6,-7],[7,-4],[11,-2],[11,1],[8,3],[3,2],[-2,1]]);
  patch(c,'#bc8256',7,-25,[[-2,-3],[0,-7],[3,-9],[6,-6],[6,-3],[10,-1],[10,1],[8,2],[3,1],[-1,0]]);
  line(c,'#bca184',9,-33,8,-39);line(c,'#d4bf9d',8,-37,5,-40);
  line(c,'#ceb195',11,-33,13,-40);line(c,'#e3cbab',12,-36,15,-38);
  if(!back){
   oval(c,13,-25,4,2,'#ffe1aa');line(c,'#693c30',12,-25,15,-24);
   oval(c,10,-29,3,3,'#ffeacd');oval(c,11,-29,2,2,ink);
   rect(c,'#fff7ed',11,-30,2);rect(c,'#85462b',9,-33,4);
   rect(c,'#e78a67',7,-26,3,1);
  }
  c.save();c.globalAlpha=.24+Math.sin(t*4)*.06;rect(c,'#d76f68',15,-29,6,6);c.restore();
  oval(c,18,-26,3,3,'#a81e31');oval(c,18,-27,2,2,'#ff3a31');rect(c,'#fff3bc',18,-28,2);
 }
 c.restore();
}
