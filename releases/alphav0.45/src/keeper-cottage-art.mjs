import {room,lodge} from './keeper-cottage.mjs';

const ink='#211d28',oak='#764630',honey='#b37945',trim='#daa667',cream='#f8d992';
function brush(c){
 return (x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
}
function warmth(c,x,y,r,power){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'#ffd473');g.addColorStop(.37,'#ff92286e');g.addColorStop(1,'#ff541000');
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=power;
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function masonry(r,x,y,w,h){
 r(x,y,w,h,ink);
 for(let j=0;j+6<=h;j+=7)for(let i=j%2?-7:0;i<w;i+=14){
  const a=Math.max(0,i),b=Math.min(w,i+14);
  r(x+a,y+j,b-a-1,6,['#5f5350','#74645a','#574d50'][(i+7+j)%3]);
  r(x+a,y+j,b-a-2,1,'#96816a');
 }
}
function pane(r,x,y){
 r(x-15,y-19,30,39,ink);r(x-13,y-17,26,34,honey);r(x-11,y-15,22,31,ink);
 for(const dx of [-9,1])for(const dy of [-13,-4,5]){
  r(x+dx,y+dy,8,7,'#da702d');r(x+dx+1,y+dy+1,6,6,'#ffc764');
  r(x+dx+1,y+dy+3,4,4,'#ffe8a1');
 }
 r(x-17,y+16,34,4,oak);r(x-17,y+16,34,1,trim);
}
function flowers(r,x,y,n){
 r(x,y,n*6,7,ink);r(x+1,y+1,n*6-2,4,'#984c32');
 for(let i=0;i<n;i++){
  const u=x+6*i,h=y-2-i%3*2;
  r(u,h,6,6,'#31513f');r(u-1,h+1,4,2,'#71934b');
  r(u+1,h-2,4,4,'#a32e44');r(u+1,h-2,3,2,'#f67862');
 }
}
export function drawLodge(c,time,dark){
 c.save();c.translate(lodge.x,lodge.y);
 const r=brush(c);
 r(-79,-24,158,29,'#14171c66');
 r(-74,-77,148,77,ink);r(-71,-72,142,65,'#b9946a');
 for(let i=-70;i<69;i+=10)r(i,-66,2,61,'#997350');
 masonry(r,-72,-14,144,14);
 for(const x of [-72,-24,18,66]){r(x,-69,7,63,ink);r(x+1,-68,4,61,oak);r(x+1,-55,1,47,honey);}
 for(const x of [-45,45]){pane(r,x,-36);flowers(r,x-15,-18,5);}
 r(-19,-52,38,52,ink);r(-16,-50,32,50,honey);r(-14,-47,28,47,ink);
 for(let i=0;i<5;i++){r(-12+i*5,-45,4,44,i%2?'#365149':'#456554');r(-12+i*5,-45,1,43,'#719176');}
 r(-10,-41,20,13,ink);r(-8,-39,16,9,cream);r(-1,-39,2,10,oak);
 r(6,-20,5,5,ink);r(7,-20,3,3,cream);
 for(let i=0;i<3;i++){r(-20-3*i,-3+i*4,40+i*6,5,ink);r(-19-i*3,-3+i*4,38+i*6,3,'#897865');}
 // Stepped slate courses with staggered seams.
 for(let j=0;j<9;j++){
  const w=59+j*3,y=-117+j*7;
  r(-w-2,y,w*2+4,10,ink);
  for(let x=-w;x<w-4;x+=11){
   const n=Math.min(10,w-x);
   r(x,y,n,7,['#344151','#475261','#404e5b','#52606a'][((x+w)/11+j*3)%4]);
   r(x,y+5,n,1,'#69716e');
  }
 }
 r(-84,-57,168,5,ink);r(-83,-57,166,2,honey);
 for(let i=0;i<39;i++){
  r(-i,-117+i*2,2*i+1,3,ink);
  if(i>6)r(-i+5,-117+i*2,2*i-9,2,i%4?oak:honey);
  for(const side of [-1,1])r(side*i-2,-118+i*2,4,3,trim);
 }
 pane(r,0,-70);
 masonry(r,41,-139,22,44);r(37,-142,30,6,ink);r(39,-141,26,3,'#ab8870');
 for(let i=0;i<6;i++){
  const v=(time*10+i*7)%42;
  r(46+Math.round(v*.4+4*Math.sin(v*.18+time)),Math.round(-147-v),10+Math.floor(v/5),7,'rgba(185,184,171,'+(.32-v*.007)+')');
 }
 for(const side of [-1,1])for(let i=0;i<14;i++){
  const x=side*(74-i%3*3),y=-54+i*3;
  r(x,y,5,6,'#243c36');r(x+1,y,4,3,i%3?'#466342':'#7c8846');
 }
 for(const x of [-45,0,45])warmth(c,x,x?-36:-70,35,.14+dark*.4);
 c.restore();
}

function hearth(c,r,t){
 masonry(r,-38,-142,76,76);
 r(-43,-119,86,9,ink);r(-43,-119,86,5,honey);r(-43,-119,86,2,trim);
 r(-26,-104,52,36,ink);r(-21,-108,42,22,ink);
 r(-39,-70,78,12,ink);r(-37,-70,74,8,'#866652');
 for(let i=-3;i<=3;i++){
  const h=Math.round(16+6*Math.sin(i*2+t*7)+4*Math.cos(i+t*13)-Math.abs(i)*2);
  r(i*5-3,-73-h,7,h,'#cb4324');r(i*5-2,-69-h,5,h-4,'#ff9031');
  r(i*5-1,-67-h/2,3,Math.ceil(h/2),'#fff299');
  r(i*5,Math.round(-75-(i*19+80+t*17)%29),2,2,cream);
 }
 for(let i=-2;i<3;i++){r(i*9-5,-76,10,6,'#451e1b');r(i*9-4,-76,8,2,'#ff7035');}
 flowers(r,-33,-126,3);
 r(17,-134,13,15,ink);r(19,-132,9,11,trim);r(22,-131,2,6,ink);r(23,-126,4,1,ink);
 warmth(c,0,-83,94,.53+.04*Math.sin(t*8));
}
export function drawCottage(c,bounds,t){
 c.save();const r=brush(c);
 r(bounds.left-1,bounds.top-1,bounds.right-bounds.left+2,bounds.bottom-bounds.top+2,'#100f18');
 c.translate(room.x,room.y);
 r(-164,-156,328,265,'#392634');
 for(let j=0;j<17;j++)for(let i=-1;i<5;i++){
  const x=i*64+(j%3)*20-150,y=j*12-100,a=Math.max(x,-150),b=Math.min(x+63,150);
  if(b<=a)continue;
  r(a,y,b-a,11,['#875035','#965a3b','#825039','#965f43'][(j+i+4)%4]);
  r(a,y,b-a,1,'#b6764b');if(b-a>18){r(a+3,y+6,2,2,'#53342c');r(a+8,y+4,10,1,'#76452f');}
 }
 for(let j=0;j<9;j++){r(-155,-153+j*7,310,6,oak);r(-155,-153+j*7,310,1,honey);}
 for(const x of [-160,150]){r(x,-152,10,258,ink);r(x+2,-151,6,255,oak);r(x+3,-150,2,253,honey);}
 for(const x of [-148,-87,81,139])r(x,-152,8,62,'#442932');
 for(const x of [-61,60])pane(r,x,-121);
 for(const x of [-150,22]){r(x,95,128,11,ink);r(x,95,128,5,honey);}
 r(-21,85,42,17,'#413034');r(-20,87,40,12,'#ab7849');
 for(let i=0;i<4;i++)r(-6+i*2,90+i*2,13-i*4,2,cream);
 // Woven rug and brass corner motifs.
 r(-60,-7,113,78,'#482134');r(-57,-4,107,72,'#bd7b4c');r(-55,-2,103,68,'#883d3e');
 for(let i=-12;i<=12;i++){
  const w=36-2*Math.abs(i);
  r(-4-w,32+i*2,2*w,2,Math.abs(i)%5===2?'#df9956':'#612e40');
 }
 for(const x of [-48,36])for(const y of [6,54]){r(x,y,7,7,trim);r(x+2,y+2,3,3,oak);}
 // Bedstead, pillow and patchwork cover.
 r(-146,-95,55,80,ink);r(-143,-94,49,73,honey);r(-141,-92,45,67,'#ead1a1');
 r(-138,-90,39,17,'#fff0ce');r(-134,-74,32,3,'#be936a');
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=-142+i*12,y=-70+j*11;
  r(x,y,12,11,(i+j)%2?'#2b514b':'#47766b');r(x+4,y+4,4,3,'#bfab6c');
 }
 r(-146,-28,55,8,oak);r(-146,-28,55,2,trim);
 // Kitchen shelves, a small supper table and the potting bench.
 r(99,-116,48,52,ink);
 for(let i=0;i<3;i++){
  const y=-104+i*16;
  r(100,y,46,4,honey);
  for(let j=0;j<3;j++){r(104+j*14,y-9,9,9,['#7c9878','#b96143',cream][(j+i)%3]);r(105+j*14,y-11,7,2,honey);}
 }
 for(const [x,y,w,h] of [[67,9,64,35],[-149,25,40,51]]){
  r(x,y,w,h+7,ink);r(x+2,y+2,w-4,h-3,honey);r(x+3,y+3,w-6,2,trim);
  for(let j=1;j<4;j++)r(x+2,y+Math.floor(j*h/4),w-4,1,oak);
 }
 flowers(r,-145,36,5);flowers(r,-139,56,4);
 r(76,17,19,16,cream);r(79,19,13,11,oak);r(80,19,11,8,'#cc6829');
 r(108,20,11,11,cream);r(109,20,9,4,ink);r(119,22,3,5,trim);
 // Low wicker basket, stuffed cushion, collar and water dish.
 for(let i=-10;i<=10;i++){
  const w=23-Math.floor(i*i*.12);
  r(65-w,-46+i,2*w,5,ink);r(66-w,-46+i,2*w-2,3,i%2?oak:honey);
 }
 r(47,-53,36,14,'#782638');r(50,-55,30,14,'#ba4c45');r(51,-54,27,2,'#e27958');
 for(let i=0;i<8;i++)r(49+i*4,-38,2,3,trim);
 r(62,-39,7,5,cream);r(64,-38,3,2,oak);
 r(89,-46,16,9,ink);r(90,-46,14,6,'#799091');r(91,-45,12,3,'#99d6d4');
 hearth(c,r,t);
 c.restore();
}
