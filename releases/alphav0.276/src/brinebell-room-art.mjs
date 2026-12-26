import {workshop,noise,timber,leaf,stone,iron,copper,clay} from './brinebell-pixel-workshop.mjs';

// The same stitch charts mark the loomed carpet and the sign by the door.
const threads={
 orchard:['#375548','#739159','0010000/0001100/0110110/1111111/1111111/0111110/0010100'],
 bakery:['#72393a','#ac5e49','1001001/1101011/0111110/1001001/0111110/0001000/0001000'],
 herbs:['#573f63','#926690','0001000/0011100/1001001/0101010/0011100/0001000/0011100'],
 hall:['#32425d','#526f95','0001000/0111110/1101011/1011101/1101011/0111110/0001000'],
 inn:['#6a343b','#ac5552','0001111/0001001/0001001/0001011/0011011/0111000/0110000'],
 cooper:['#624132','#b17e44','0111110/0111110/1100011/1101011/1100011/0111110/0111110'],
 nets:['#383958','#746886','1010101/0101010/1010101/0101010/1010101/0101010/1010101'],
 forge:['#553339','#964d39','0000100/0101000/0000010/1111111/0111100/0011000/0111100'],
 boats:['#2c5062','#488497','0001000/0011010/0111011/1111011/0001000/1111111/0111110'],
 fish:['#534353','#ad6451','0000000/0001000/1011110/1111101/1011110/0001000/0000000'],
 chapel:['#275055','#559286','0001000/0101010/1101011/1011101/0111110/0011100/0111110'],
 beacon:['#244464','#46798e','0001000/1001001/0011100/1111111/0011100/1001001/0001000'],
 croft:['#6b3836','#af7345','0001000/0011110/1111111/0011101/0011100/0010100/0010100'],
 marsh:['#3d5440','#789354','0010001/0010101/1010110/0110100/0011101/0010110/1111111'],
 ferry:['#393955','#6b7094','0011100/0001000/0011100/0001000/1001001/1101011/0011100']
};
const cream='#ffe4a6',pale='#fff3ce',shadow='#3b2c31',brass=['#5b3c30','#885235','#bd7f35','#e7b656',cream];
const blue=['#203849','#32556b','#468397','#79b3ba','#bbdad0'];
function emblem(b,key,x,y,s,col=cream){
 const grid=threads[key][2].split('/');
 grid.forEach((row,j)=>{for(let k=0;k<7;k++)if(row[k]==='1')b.r(x+(k-3.5)*s,y+(j-3.5)*s,s,s,col);});
}
export function shopSign(b,k,x,y){
 if(!threads[k])return;
 const [dark,light]=threads[k];
 b.r(x-6,y-5,13,16,shadow);b.r(x-5,y-4,11,14,dark);
 b.r(x-5,y+8,11,1,brass[3]);b.r(x-5,y-4,11,2,light);
 b.beam(x-7,y-6,x+7,y-6,2);emblem(b,k,x,y+3,1);
}
function weave(b,k,w,h){
 const [dark,light]=threads[k],x=Math.floor(w/2),y=Math.floor(h/2);
 const {l,r}=b;
 for(let u=3;u<w-2;u+=3)r(u,1,2,h-1-noise(u,w)*2,'#d2b687');
 for(const [n,col] of [[3,shadow],[4,dark],[6,'#ce9758'],[7,dark],[11,light],[13,dark],[14,light]])r(n,n,w-n*2,h-n*2,col);
 for(let u=10;u<w-8;u+=6)for(const v of [9,h-10]){r(u,v,2,1,cream);r(u+1,v-1,1,3,'#cf9860');}
 for(let v=12;v<h-10;v+=6)for(const u of [9,w-10])r(u,v,1,3,cream);
 for(let v=17;v<h-16;v+=8)for(let u=18+(v%16<8?6:0);u<w-17;u+=12){
  r(u-1,v,3,1,dark);r(u,v-1,1,1,'#dbba85');r(u,v+1,1,1,dark);
 }
 function diamond(X,Y,R,D,color){b.poly([[X-R,Y],[X,Y-D],[X+R,Y],[X,Y+D]],color);}
 const R=Math.min(x-7,34),D=Math.min(y-7,27);
 for(const sign of [-1,1]){
  for(let j=R+11;j<x-19;j+=21){diamond(x+j*sign,y,10,12,dark);diamond(x+j*sign,y,4,6,'#dab071');}
  for(let j=D+11;j<y-18;j+=18){diamond(x,y+j*sign,12,9,dark);diamond(x,y+j*sign,5,4,'#dab071');}
 }
 diamond(x,y,R,D,dark);diamond(x,y,R-3,D-3,'#ddb276');diamond(x,y,R-5,D-5,dark);
 emblem(b,k,x,y,R<25?2:3);
 for(let v=4;v<h-4;v+=2)l(4,v,w-5,v,'#361f3520');
}
const swatches=['#a44d41','#588e96','#d69b42','#81587a'];
export function paintTradeItem(c,f,w,h,keepsake){
 const k=f.brinebellPart,home=f.harborTrade;
 if(k.startsWith('weave_')){weave(workshop(c),home,w,h);return;}
 const b=workshop(c,w/50,h/56),{r,l,oval:o,ring,beam,box,poly,table,barrel,bottle}=b;
 const shine=(x,y)=>{r(x-2,y,5,1,cream);r(x,y-2,1,5,pale);};
 const pearl=(x,y,n,p=brass)=>{o(x,y,n,n,p[0]);o(x,y-1,n-1,n-1,p[2]);o(x-1,y-2,n*.58,n*.56,p[3]);r(x-n*.46,y-n*.68,2,2,p[4]);};
 const rim=(x,y,a,d,p=brass)=>{ring(x,y,a,d,p[0],3);ring(x,y-1,a,d,p[3]);l(x-3,y-d,x+4,y-d,p[4]);};
 const frame=(col)=>{box(3,51,44,34);r(6,20,38,27,col);l(7,46,43,46,timber[4]);};
 const scroll=(x,y,col=cream)=>{box(x,y,12,14);r(x+1,y-14,10,11,col);for(let j=0;j<4;j++)r(x+3,y-11+j*2,5+j%2,1,'#b58b68');};
 const chest=col=>{box(4,53,42,23);box(3,38,44,11);for(const x of [10,35]){r(x,28,4,23,col);r(x,30,1,20,brass[3]);}box(21,42,8,9,brass);r(25,38,1,2,shadow);};
 const leafSpray=(x,y,col)=>{for(let j=-2;j<=2;j++){l(x,y,x+j*3,y-9-Math.abs(j%2)*4,leaf[2],2);r(x+j*3,y-11-Math.abs(j%2)*4,2,5,col);r(x+j*3,y-10-Math.abs(j%2)*4,1,2,cream);}};
 const dial=(x,y,n)=>{o(x,y,n,n,blue[0]);rim(x,y,n,n);for(let j=0;j<12;j++)o(x+Math.sin(j*.524)*(n-3),y+Math.cos(j*.524)*(n-3),.6,.7,cream);};
 const tripod=()=>{for(const x of [10,25,40])beam(25,23,x,x===25?47:52,3);};
 const rope=(x,y)=>{for(let i=0;i<4;i++)ring(x,y-i,8-i,5-i*.7,i%2?cream:timber[2]);};
 const mast=(x,y,s)=>{l(x,y,x,y-20*s,shadow,2);poly([[x+1,y-19*s],[x+1,y-3],[x+12*s,y-4]],pale);l(x+1,y-3,x+11*s,y-4,'#c09661');};
 const stool=(width=42)=>table(25-width/2,52,width,16);
 switch(k){
 case 'honeySkep':
  stool();for(let j=0;j<8;j++){const w=17-j*j/4.5,y=36-j*3;o(23,y,w,6,brass[1]);o(22,y-1,w-1,5,brass[3]);l(19,y+2,18+w*.4,y+2,cream);}
  o(25,38,4,3,shadow);bottle(42,38,brass[3],10);break;
 case 'pearTrellis':
  frame('#434738');for(let i=0;i<4;i++){l(10+i*9,21,10+i*9,43,timber[2],2);l(8,25+i*6,42,25+i*6,timber[3]);}
  for(let i=0;i<14;i++){const x=9+i*13%34,y=21+i*11%23;o(x,y,5,4,leaf[1]);l(x-3,y-1,x+2,y-2,leaf[3],2);pearl(x,y+4,3);r(x,y,2,3,brass[2]);}break;
 case 'scarfChest':
  chest(copper[2]);o(19,26,10,4,keepsake?'#a74746':'#899652');r(10,25,13,17,keepsake?'#b64b4c':'#769159');r(10,38,13,2,cream);
  for(let x=10;x<23;x+=3)r(x,40,1,5,pale);
  if(keepsake){emblem(b,'croft',16,32,1);pearl(35,23,6,clay);r(34,16,4,2,leaf[2]);}break;
 case 'flourMill':
  box(11,54,28,17);for(let j=0;j<2;j++){o(25,35-j*6,20,9,stone[0]);o(25,32-j*6,19,9,stone[2]);o(24,29-j*6,19,8,stone[4]);}
  o(25,23,6,3,shadow);beam(25,22,40,20,3);beam(40,20,40,9,3);r(17,43,15,5,shadow);o(24,47,7,2,pale);break;
 case 'bunScales':
  stool();beam(25,38,25,10,3,brass);beam(10,14,41,18,2,brass);pearl(25,15,3);
  for(const x of [10,40]){const y=x===10?30:34;for(const s of [-1,1])l(x,y-16,x+s*8,y,brass[1]);o(x,y,8,3,brass[2]);l(x-7,y,x+7,y,cream);pearl(x,y-3,4,x===10?iron:brass);}break;
 case 'braidRack':
  frame('#503628');for(let i=0;i<4;i++)for(let j=0;j<6;j++)pearl(11+i*9+j%2*2,22+j*4,4);break;
 case 'copperStill':
  box(4,53,41,8,stone);pearl(16,32,14,clay);rim(16,31,13,4);box(11,23,10,13,brass);beam(15,12,38,17,2,brass);
  for(let j=0;j<5;j++)rim(38,19+j*3,6,2,clay);bottle(39,46,'#8966a1',13);shine(11,26);break;
 case 'moonDial':
  dial(25,33,19);o(24,32,10,10,cream);o(29,29,9,9,blue[0]);shine(29,32);r(25,23,1,1,pale);break;
 case 'birchBroom':
  barrel(20,53,12,24,true);for(let i=0;i<9;i++)l(20,32,5+i*3,7+i%4*4,i%2?timber[3]:leaf[2],2);
  beam(39,4,29,36,2);for(let i=-9;i<10;i++)l(29+i/3,34,25+i,52-i%4,i%2?brass[2]:brass[3]);r(24,35,10,3,swatches[3]);break;
 case 'reliefMap':case 'marshMap':
  frame(k==='marshMap'?leaf[2]:blue[2]);
  for(let y=21;y<46;y++){const x=24+Math.round(Math.sin(y*.5)*4+Math.sin(y*.25)*6);
   r(7,y,x-6,1,leaf[2]);r(x,y,2,1,cream);r(x+2,y,3,1,blue[3]);
   if(y%5===0){r(x-7,y,3,2,timber[1]);r(x+8,y,3,1,blue[4]);}}
  emblem(b,home,36,27,1);if(k==='reliefMap')for(let i=0;i<5;i++)r(21+i*4,43-i,2,1,pale);
  break;
 case 'petitionChest':
  chest(blue[2]);scroll(11,30);scroll(24,29);pearl(27,25,3,clay);break;
 case 'pilotsClock':
  box(13,53,24,43);box(10,54,30,5);r(18,26,14,21,timber[0]);l(25,26,23,42,brass[3]);pearl(23,43,4);
  dial(25,18,13);l(25,18,22,10,pale);l(25,18,31,16,pale);break;
 case 'fiddleCase':
  box(2,37,46,16);r(5,24,39,11,'#682e39');box(2,53,46,18);r(4,36,42,11,'#4e2736');
  l(7,28,42,31,cream);pearl(13,40,7,clay);pearl(21,41,5,clay);beam(21,41,41,42,2);l(11,39,39,41,cream);box(21,52,6,4,brass);break;
 case 'caskPyramid':
  for(const [x,y] of [[14,41],[36,41],[25,23]]){pearl(x,y-6,11,timber);o(x,y,11,11,timber[2]);rim(x,y,10,10,iron);l(x-4,y-7,x-4,y+6,timber[3]);pearl(x,y+3,3);}break;
 case 'gullBoard':
  frame('#293c39');for(let i=0;i<6;i++)r(11,26+i*3,13-i*3%7,1,i%2?cream:stone[3]);
  for(const x of [26,32])l(x,25,x+3,28,pale,2);l(29,28,34,25,pale);
  emblem(b,'inn',34,38,1);break;
 case 'soakingVat':case 'quenchTub':
  barrel(24,52,21,23,true);o(24,30,19,6,blue[1]);o(24,28,16,4,blue[2]);rim(24,29,20,7,k==='quenchTub'?iron:timber);
  if(k==='soakingVat')for(let i=0;i<5;i++)beam(11+i*5,29,7+i*6,8+i*3%5,3);
  else {beam(28,30,43,10,3,iron);beam(25,29,39,8,2,iron);for(let u=12;u<23;u+=6)l(u,20,u-3,11,'#d0e4da88',2);}
  l(15,31,23,32,blue[4]);break;
 case 'hoopGauge':
  frame(timber[1]);for(const n of [19,14,9])rim(24,34,n,n*.7,iron);beam(24,16,24,48,2,brass);for(let i=0;i<8;i++)r(25,i*4+18,3,1,cream);break;
 case 'coopAdze':
  stool();beam(12,36,37,18,4);beam(30,13,41,26,5,iron);l(38,27,44,25,pale,2);for(let j=0;j<4;j++)ring(11+j*9,41,.9+j,2,cream);break;
 case 'netLoom':
  for(const x of [5,44])beam(x,7,x,51,4);r(8,12,34,24,blue[1]);
  for(let x=9;x<41;x+=5)for(let j=0;j<4;j++){const y=j*6+14;l(x,y,x+5,y+6,cream);l(x+5,y,x,y+6,'#cfa664');}
  for(const y of [12,36,44])beam(5,y,44,y,3);for(let x=10;x<39;x+=7)pearl(x,39,3,clay);break;
 case 'corkFloats':
  beam(4,19,46,19,3);for(let i=0;i<5;i++){const x=7+i*9,y=30+i*7%13;
   l(x,20,x,y+8,cream);pearl(x,y,4,[clay,copper,brass][i%3]);r(x-3,y,7,2,pale);}break;
 case 'lobsterPot':
  box(4,53,42,26);r(6,28,38,22,shadow);
  for(let x=8;x<44;x+=5){l(x,20,x,49,brass[2],2);l(x-1,20,x-1,48,brass[3]);}
  for(let y=23;y<51;y+=6)l(5,y,44,y,timber[4],2);o(23,38,8,7,shadow);rim(23,38,7,6);rope(28,21);break;
 case 'coalCart':
  box(5,49,40,23,iron);for(let i=0;i<36;i++){const x=9+i*13%33,y=28-Math.sin(i*8)*6-Math.sin(x/49*3.14)*6;
   o(x,y,4,4,'#242331');l(x-2,y-1,x+1,y-3,i%3?'#555360':'#737786');}
  for(const x of [13,38]){pearl(x,48,6,iron);pearl(x,48,2);}break;
 case 'chainWinch':
  for(const x of [7,43])beam(x,51,x,9,4);beam(5,10,44,10,5);rim(25,17,8,8,iron);pearl(25,17,4);
  for(let j=0;j<7;j++)ring(32,18+j*3,.9+j%2,2,iron[1+j%3]);
  rim(30,41,4,4,iron);l(18,17,11,39,iron[1],2);break;
 case 'shipModel':
  box(2,52,46,11);box(19,51,13,6,brass);r(22,48,7,1,shadow);
  if(keepsake){mast(20,35,1.22);mast(33,33,.81);l(20,10,12,11,swatches[0],2);}
  else {for(let i=0;i<6;i++)l(10+i*6,34,10+i*6,28,timber[3],2);}
  poly([[3,31],[23,35],[47,30],[38,41],[11,41]],blue[0]);l(10,36,36,37,blue[2],2);l(36,37,44,32,blue[2]);l(5,32,27,35,cream);break;
 case 'keelCompass':
  stool();dial(22,28,16);poly([[14,40],[21,25],[31,17],[25,31]],cream);l(22,27,31,17,swatches[0],3);pearl(22,28,2);
  beam(39,35,44,16,2,brass);break;
 case 'sailRolls':
  for(let j=0;j<3;j++){const y=44-j*10,x=6+j%2*4;
   beam(x,y,40,y-4,9,[shadow,'','#d5bb8c',pale]);o(x,y,5,5,cream);ring(x,y,3,3,timber[2]);
   l(26,y-6,27,y+1,swatches[j],3);}rope(35,49);break;
 case 'saltPan':
  stool();box(3,42,44,19,stone);r(6,25,39,12,blue[1]);
  for(let i=0;i<46;i++)o(9+i*17%31,32+Math.sin(i*4)*4,2,2,i%2?pale:'#cbdcd7');
  beam(26,29,42,12,2);o(26,28,5,3,iron[3]);shine(14,24);break;
 case 'fishBoard':
  frame(blue[1]);for(let j=0;j<2;j++){const x=22+j*5,y=26+j*13;poly([[x-6,y],[x-14,y-5],[x-14,y+4]],brass[3]);
   o(x+1,y,11,5,blue[3]);l(x-3,y-2,x+8,y-2,pale);r(x+7,y-1,2,2,shadow);r(x,y+1,3,2,brass[2]);}break;
 case 'pickleJars':
  box(3,53,44,37);r(6,19,38,31,shadow);
  for(let i=0;i<8;i++){const x=11+i%4*9,y=i<4?29:47;pearl(x,y-4,4,i%3?copper:clay);r(x-3,y-3,7,3,cream);r(x-3,y-10,7,3,brass[2]);r(x-3,y-10,6,1,brass[4]);}
  beam(5,31,44,31,2);break;
 case 'nameBook':
  box(14,53,22,23);box(5,38,40,18);scroll(11,34);scroll(24,34,pale);r(25,22,2,21,'#a3434d');
  l(35,24,43,8,pale,2);o(42,11,3,6,'#cfdfc4');bottle(38,33,blue[1],10);break;
 case 'shellFont':
  box(13,52,24,20,stone);
  for(let j=-3;j<=3;j++)beam(25,31,25+j*6,8+j*j,5,stone);
  o(25,34,18,10,stone[2]);o(25,29,19,7,blue[2]);rim(25,29,20,8,stone);pearl(27,26,4);shine(15,29);break;
 case 'votiveFan':
  box(5,52,40,12,stone);for(let i=-3;i<=3;i++){const x=25+i*6,y=21+Math.abs(i)*4;
   r(x-2,y,4,44-y,brass[2]);r(x-1,y,2,42-y,cream);o(x,y-4,5,6,'#ffc34836');b.flame(x,y,.5);r(x,y-3,1,2,pale);}break;
 case 'starScope':
  tripod();beam(6,31,39,11,8,brass);beam(19,23,38,11,11,blue);beam(37,12,40,10,13,brass);
  o(41,11,4,6,blue[0]);o(40,9,2,3,blue[3]);pearl(23,26,4);break;
 case 'oilCans':
  for(const [x,y] of [[14,39],[36,49]]){rim(x,y-22,6,6,iron);box(x-10,y,20,20,copper);box(x-5,y-17,10,6,brass);r(x-5,y-11,11,7,cream);}
  bottle(15,52,brass[3],16);break;
 case 'signalFlags':
  frame(blue[0]);for(let j=0;j<2;j++){beam(8,20+j*14,42,20+j*14,2);
   for(let i=0;i<3;i++){const x=10+i*11,y=21+j*14;r(x,y,9,11,swatches[(i+j)%4]);l(x,y,x+8,y+9,pale,2);if((i+j)%2)l(x+8,y,x,y+9,cream);}}break;
 case 'spindleWheel':
  for(const x of [10,39])beam(x,52,x+3,38,3);beam(7,42,42,42,4);beam(42,43,42,9,2);
  for(let i=0;i<9;i++)l(18,29,18+Math.cos(i*.7)*14,29+Math.sin(i*.7)*14,timber[4],2);
  rim(18,29,15,15,timber);pearl(18,29,3);l(22,14,41,23,cream);o(41,15,5,8,pale);break;
 case 'fleeceBasket':case 'reedCreel':
  o(25,44,20,10,timber[0]);box(6,49,38,17);for(let i=0;i<5;i++)for(let j=0;j<7;j++)r(8+j*5+i%2,35+i*3,4,2,(i+j)%2?timber[2]:brass[3]);
  rim(25,32,20,7,timber);o(25,32,18,6,timber[1]);
  if(k==='reedCreel')for(let j=0;j<5;j++)leafSpray(13+j*6,30+Math.cos(j)*5,j%2?'#ae83b9':leaf[3]);
  else for(let i=0;i<23;i++){const x=12+i*11%26,y=26+Math.cos(i)*6;
   o(x,y,6,6,x<18?'#443847':'#d0bfa9');o(x-1,y-2,5,4,x<18?'#675d70':pale);}break;
 case 'lambSampler':
  frame('#67443c');r(8,22,34,23,leaf[2]);for(const x of [17,30])r(x,32,3,9,shadow);
  for(let i=0;i<5;i++)o(18+i*3,31-i%2,5,6,pale);o(34,31,4,5,shadow);r(34,29,1,1,pale);
  if(keepsake){o(13,32,4,4,cream);r(10,32,3,4,shadow);r(13,36,1,2,shadow);}
  break;
 case 'fieldPress':
  stool();for(let i=0;i<4;i++)box(10,37-i*4,30,6,i%2?stone:timber);
  for(const x of [13,37]){beam(x,28,x,12,2,iron);pearl(x,13,3);}leafSpray(25,24,'#a880a3');break;
 case 'oarRack':
  frame(blue[1]);for(const sign of [-1,1]){
   beam(25-17*sign,47,25+14*sign,22,2);beam(25+9*sign,27,25+16*sign,20,5);}pearl(25,34,4);break;
 case 'tideGlass':
  box(11,53,28,12);for(const x of [14,35])beam(x,46,x,12,2,brass);
  for(const sign of [-1,1]){poly([[17,29+sign*14],[32,29+sign*14],[25,29]],blue[3]);l(19,29+sign*12,23,29+sign*5,blue[4]);}
  poly([[20,21],[30,21],[25,29]],brass[3]);l(25,28,25,39,cream);o(25,41,5,2,cream);box(10,16,30,7,brass);break;
 case 'fareBox':
  chest(blue[1]);r(18,31,15,2,shadow);for(let i=0;i<5;i++)o(10+i%2,30-i*2,4,2,i%2?brass[2]:cream);scroll(33,28);break;
 default:throw Error('Missing Brinebell trade prop: '+k);
 }
}

// Big outdoor pieces are drawn directly at their authored dimensions. A
// timber post stays four pixels wide even along a three-hundred-pixel canopy.
export function paintCourtyard(c,k,w,h){
 const b=workshop(c),{l,r,oval,ring,box,beam}=b;
 if(['flowers','sunflowers','roses','chapelflowers'].includes(k)){
  const tall=k==='sunflowers';
  const p=tall?['#945116','#d99119','#ffe365']:k==='roses'?['#813844','#db534d','#f99568']:['#974964','#d4819a','#ffceba'];
  // The upper half of the original sunflower survey touches the farmhouse.
  // Keep the blooms against the sill rather than painting over the floor.
  const band=tall?12:Math.min(30,h*.39);
  for(let j=3;j>=0;j--)for(let i=0;i<Math.floor((w-5)/7);i++){
   const n=noise(i,j,w),x=6+i*7+n*5,y=h-5-j*band/4-n*3;
   const ht=tall?10+n*9:5+n*11,xx=x+(n-.5)*5;
   oval(x,y,7,3,'#31433083');
   for(const sign of [-1,1]){
    l(x,y,xx+sign*5,y-ht*.55,leaf[1],3);
    l(x,y-1,xx+sign*5,y-ht*.55-1,leaf[n>.3?3:2]);
   }
   if(n<(tall?.53:.37))continue;
   l(x,y,xx,y-ht,leaf[1],2);l(x-1,y-2,xx-1,y-ht,leaf[3]);
   const rad=tall?4:3;
   oval(xx,y-ht,rad,rad,p[0]);oval(xx,y-ht-1,rad,rad-1,p[1]);
   for(let u=0;u<8;u++)r(xx+Math.cos(u*.785)*rad,y-ht+Math.sin(u*.785)*rad,1,2,u<4?p[1]:p[2]);
   oval(xx,y-ht,tall?2:1,tall?2:1,tall?'#774229':cream);r(xx-1,y-ht-1,1,1,brass[3]);
  }
 }else if(k==='casks'||k==='opencask'){
  // Keep upright barrels human-scale even on the long outdoor staging rack.
  const count=k==='opencask'?1:Math.max(2,Math.floor(w/31)),narrow=w/count;
  if(k==='casks'&&count>2)for(const yy of [h-25,h-5])beam(4,yy,w-5,yy,3);
  for(let i=0;i<count;i++){
   const x=(i+.5)*narrow, y=h-5-(count>1&&i%2===0?11:0),a=Math.min(k==='opencask'?22:15,Math.floor(narrow*.48));
   const tall=k==='opencask'?30:29+i%2*5,top=y-tall;
   b.barrel(x,y,a,tall);
   for(const dx of [-.7,-.4,-.12,.26,.61])l(x+a*dx,top+11,x+a*dx*.92,y-6,timber[1]);
   for(const yy of [top+11,y-7])for(const dx of [-.65,.55])r(x+a*dx,yy,2,1,iron[4]);
   oval(x,top,a,7,timber[0]);oval(x,top-1,a-1,6,timber[4]);oval(x,top,a-3,5,k==='opencask'?shadow:timber[3]);
   if(k==='casks'){for(let j=-1;j<=1;j++)l(x-6+j*5,top-4,x-3+j*5,top+3,timber[2]);oval(x+4,top+1,2,1,timber[1]);}
  }
 }else if(k==='fruitbaskets'){
  for(const i of [0,2,1]){
   const x=(i+.5)*w/3,y=h-(i===1?4:11),pal=i===1?brass:clay;
   b.barrel(x,y,13,16,true);for(let j=0;j<13;j++){
    const a=x+Math.sin(j*5)*9,bh=y-20+j*.6;
    oval(a,bh,4,4,pal[0]);oval(a,bh-1,3,3,pal[2]);r(a-2,bh-3,2,1,pal[4]);r(a,bh-4,3,1,leaf[2]);
   }
  }
 }else if(k==='twine'){
  box(1,h-3,w-2,9);
  for(let i=0;i<Math.floor(w/13);i++){
   const x=8+i*13,top=h-27-i%2*5;
   oval(x,h-12,6,3,timber[1]);r(x-5,top,11,h-12-top,swatches[i%4]);oval(x,top,6,3,timber[3]);
   for(let y=top+4;y<h-12;y+=2)l(x-4,y,x+1,y+1,'#ffddb075');
   oval(x,top-1,4,2,timber[4]);r(x,top-1,1,1,timber[1]);l(x+5,top+7,x+6,h-7,cream);
  }
 }else if(k==='tideLamp'){
  const x=w/2;
  box(2,74,14,8,stone);beam(x,66,x,22,4,blue);
  for(const y of [26,30,60])r(x-3,y,7,2,brass[3]);
  box(2,25,14,14,blue);r(4,11,10,11,brass[3]);r(5,12,8,8,cream);r(5,12,3,7,pale);
  r(x,10,1,13,brass[1]);b.poly([[0,11],[9,3],[17,11]],blue[0]);l(2,9,9,3,blue[3]);r(x-1,1,2,4,brass[3]);
  for(let i=0;i<7;i++)b.blossom(3+i*2,72,swatches[i%3],6+i*3%8);
 }else if(k==='handcart'){
  beam(3,51,33,33,3);beam(4,43,36,27,3);
  b.crate(22,45,46,29);r(24,17,42,10,timber[0]);
  for(let j=0;j<4;j++)for(let i=0;i<7;i++){
   const x=26+i*6+j%2*3,y=8+j*5+Math.abs(i-3);
   const col=i>3?clay:brass;
   oval(x,y,3,4,col[0]);oval(x,y-1,2.5,3,col[2]);r(x-1,y-2,1,2,col[4]);r(x,y-4,3,1,leaf[2]);
  }
  beam(20,28,68,28,2);
  for(const x of [31,59]){
   oval(x,45,10,10,shadow);ring(x,44,9,9,timber[3]);for(let j=0;j<8;j++)l(x,44,x+8*Math.cos(j*.785),44+8*Math.sin(j*.785),timber[2],2);
   oval(x,44,3,3,iron[1]);r(x-1,43,2,2,iron[4]);
  }
 }else if(k==='awning'){
  // Timber settle under the wall side of the canopy.
  const left=32,right=w-32;
  r(left,h+7,right-left,6,'#39281e64');
  for(const x of [left+4,right-8]){r(x,h-13,5,23,'#473328');r(x,h-13,2,20,'#bb895a');}
  for(const y of [h-12,h-6,h+1,h+5]){
   r(left,y,right-left,5,'#513427');r(left+1,y,right-left-2,3,'#a66c40');r(left+1,y,right-left-2,1,'#dfae6b');
   for(const x of [left+5,right-7])r(x,y+1,2,2,'#4e372f');
  }
  for(const x of [10,w-10]){
   oval(x,h-4,9,3,'#50342464');box(x-5,h-3,11,9,stone);
   beam(x,44,x,h-9,5);beam(x,88,x+(x<w/2?26:-26),59,3);r(x-3,85,8,2,brass[1]);
  }
  const n=15,span=(w-18)/n;
  for(let j=0;j<n;j++){
   const x=6+j*span,t=j%2?['#967758','#d5ba8b','#f0d9ac','#fff0c6']:['#294b44','#416c54','#739657','#a4bb6b'];
   for(let y=0;y<61;y++){
    const d=Math.round(.18*(60-y)),v=10+y;
    r(x+d,v,span+1,1,y<9?t[1]:y>56?t[1]:t[2]);
    r(x+d,v,1,1,t[1]);r(x+2+d,v,2,1,t[3]);
    if(y>18&&y<40)r(x+span-4+d,v,1,1,t[1]);
   }
   oval(x+span*.5,70,span*.51,9,t[0]);oval(x+span*.5,68,span*.49,9,t[1]);l(x,65,x+span-1,65,t[3]);
   if(j%4===1){const x0=x+8;l(x0,75,x0,82,shadow);box(x0-4,94,9,13,brass);r(x0-2,85,4,5,cream);r(x0-1,86,1,4,pale);}
  }
 }else if(k==='patiofence'){
  const y=h-6;
  for(const v of [9,17])beam(5,y-v,w-6,y-v,3);
  for(let i=0;i<=8;i++){
   const x=6+(w-13)*i/8;beam(x,y,x,y-23,5);oval(x,y-23,4,2,brass[3]);
   if(i<8)for(let j=0;j<4;j++)b.blossom(x+5+j*5,y+2,j%2?'#e4ba60':'#d78586',6+j*3%6);
  }
 }else if(k==='patiotables'){
  const x=w/2;
  for(const side of [-1,1]){const u=x+side*21;box(u-5,34,10,12);oval(u,23,5,3,timber[4]);}
  beam(x,21,x,36,6);oval(x,24,18,10,timber[0]);oval(x,21,18,10,timber[2]);oval(x,19,18,10,timber[4]);
  for(let i=-6;i<=6;i+=4)l(x-16+Math.abs(i),19+i,x+16-Math.abs(i),19+i,timber[3]);
  b.bottle(x-2,19,copper[2],14);
  for(const u of [-9,8]){ring(x+u+2,19,2,2,shadow);box(x+u-2,23,5,7,brass);oval(x+u,16,3,2,pale);}
 }else if(k==='boatframe'){
  for(const x of [22,82])for(const s of [-1,1])beam(x,31,x+12*s,52,3);
  const points=[[3,25],[27,13],[53,9],[84,11],[106,20],[87,34],[59,40],[26,39],[3,25]];
  b.poly(points,shadow);
  for(let i=1;i<points.length;i++)beam(...points[i-1],...points[i],3);
  for(let i=0;i<9;i++){
   const x=14+i*10,y=Math.abs(i-4)**2*.6;
   beam(x,11+y,x+1,37-y,2);
  }
  l(5,27,99,23,timber[3],2);
  for(let i=5;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i];
   l(x,y+4,u,v+4,timber[1],5);l(x,y+2,u,v+2,timber[2],4);l(x,y,u,v,cream);
  }
 }else return false;
 return true;
}

// Front edges stay open in the cutaway. Weight the boards toward the
// perimeter, with the bright working light coming from the rear windows.
export function shadeHarborFloor(c,h){
 const b=workshop(c);
 for(const a of h.walls){
  if(a.destroyed)continue;
  for(const [d,t] of [[18,'#41253219'],[9,'#34212b26'],[4,'#38263238']]){
   if(a.w>a.h)b.r(a.x,a.y+(a.y<=h.base.y?a.h:-d),a.w,d,t);
   else b.r(a.x+(a.x<=h.base.x?a.w:-d),a.y,d,a.h,t);
  }
 }
}
export function dressWindow(c,a,key,night){
 const b=workshop(c),[dark,silk]=threads[key],y=a.y+a.h-28,x=a.x+a.w/2;
 for(const sign of [-1,1]){
  const u=x+sign*18;
  for(let j=0;j<30;j++){
   const d=Math.floor(6*Math.sin(Math.PI*j/44)),left=u+sign*d-6,wd=12-d;
   b.r(left,y+j,wd+2,1,shadow);b.r(left+1,y+j,wd,1,dark);
   b.r(left+2,y+j,Math.ceil(wd/3),1,silk);b.r(left+wd,y+j,1,1,silk);
   if(j===20||j===28)b.r(left,y+j,wd+2,1,brass[3]);
   if(j===21)b.r(left+2,y+j,1,6,cream);
  }
 }
 b.beam(x-26,y-2,x+25,y-2,2);
 for(const dx of [-27,26]){b.oval(x+dx,y-2,2,2,brass[2]);b.r(x+dx-1,y-3,2,1,pale);}
 // A little beeswax candle sitting on the sill, with a dark brass saucer.
 const u=x+6,v=y+25;
 b.oval(u,v,5,2,brass[1]);b.r(u-2,v-10,4,10,'#dbae6e');b.r(u-2,v-10,2,9,pale);
 if(night){b.oval(u,v-12,11,10,'#ffc74730');b.flame(u,v-10,.37);b.r(u,v-12,1,2,pale);}
}
// Cut flagstones beneath muddy trades and the inn's tables.
export function paintWorkyard(c,k,w,h){
 const b=workshop(c),dock=k==='boats'||k==='forge'||k==='fish';
 const shades=dock?['#918876','#a69a80','#b8a98b','#b2a489']:['#ab8463','#bd956e','#cfac84','#c39e77'];
 for(let j=0;j<h-3;j+=11)for(let i=j%2?-10:1;i<w-3;i+=24){
  const n=noise(i,j,w);
  const x=Math.max(2,i),len=Math.min(w-2,i+24)-x;
  if(len<3||j>h-14&&n>.64)continue;
  b.r(x,j,len,11,'#766650');b.r(x+1,j,len-1,9,shades[Math.floor(n*4)]);
  b.r(x+3,j,len-4,1,'#d8c097');b.r(x+1,j+1,1,6,'#c4ae89');
  if(n>.6)b.r(x+len/2,j+6,Math.min(5,len/3),1,'#80604a56');
  if(n>.85)b.r(x+3,j+10,4,1,leaf[2]);
 }
}
