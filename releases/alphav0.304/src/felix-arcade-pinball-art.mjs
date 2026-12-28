// Original native pixel-art pinball planes. Renderer and physics use the same
// 1px coordinate grid, so a contact surface never drifts away from the art.
import {PINBALL_RAILS,PINBALL_TABLES} from './felix-arcade-pinball-physics.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
const PALETTES={
 west:{ink:'#201a20',deep:'#402a28',mid:'#81513b',base:'#bc8350',light:'#dbb272',bright:'#ffe2a1',edge:'#b77743',metal:'#d9c295',metalDark:'#674e3a',lane:'#635247',accent:'#ae4b37',glow:'#ffd48b',text:'#f8dab1',bg:'#30252b',shadow:'#2d221f'},
 jungle:{ink:'#152524',deep:'#284137',mid:'#3f5b49',base:'#63856c',light:'#9bb393',bright:'#e0ddaa',edge:'#78856c',metal:'#acb8a3',metalDark:'#4b685b',lane:'#354b46',accent:'#a8793e',glow:'#a4ffd3',text:'#e2e6b5',bg:'#172e2b',shadow:'#152923'},
};
const P=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)))};
function word(c,s,x,y,col,size=9,align='left'){pixword(c,String(s),x,y,col,size>=14?2:1,align);}
function disk(c,x,y,r,col){x=Math.round(x);y=Math.round(y);for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(Math.max(0,r*r-j*j)));P(c,x-w,y+j,w*2+1,1,col)}}
function pixword(c,s,x,y,col,scale=1,align='center',shadow=null){const w=pixelChatTextWidth(s)*scale;let left=x-(align==='center'?w/2:align==='right'?w:0);c.save();c.translate(Math.round(left),Math.round(y));c.scale(scale,scale);if(shadow)drawPixelChatText(c,s,1,1,shadow);drawPixelChatText(c,s,0,0,col);c.restore();}
function line(c,a,b,col,width=1){const dx=b[0]-a[0],dy=b[1]-a[1];if(!dx||!dy){P(c,Math.min(a[0],b[0])-(width-1)/2,Math.min(a[1],b[1])-(width-1)/2,Math.abs(dx)+width,Math.abs(dy)+width,col);return;}const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));for(let i=0;i<=n;i++){const t=n?i/n:0;P(c,a[0]+dx*t-(width-1)/2,a[1]+dy*t-(width-1)/2,width,width,col)}}
function path(c,a,col,w=1){a.slice(1).forEach((v,i)=>line(c,a[i],v,col,w));}
function polygon(c,points,col){const ys=points.map(p=>p[1]);for(let y=Math.ceil(Math.min(...ys));y<=Math.floor(Math.max(...ys));y++){const xs=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)P(c,Math.ceil(xs[i]),y,Math.floor(xs[i+1])-Math.ceil(xs[i])+1,1,col);}}
function frame(c,x,y,w,h,p){P(c,x,y,w,h,p.ink);P(c,x+2,y+2,w-4,h-4,p.mid);P(c,x+3,y+3,w-6,h-6,p.deep);P(c,x+3,y+3,w-6,1,p.light);P(c,x+4,y+h-4,w-8,1,p.ink);}
function cactus(c,x,y,s=1){const d=(a,b,w,h,col)=>P(c,x+a*s,y+b*s,w*s,h*s,col);d(6,0,5,31,'#254538');d(5,4,2,24,'#476a43');d(1,8,4,12,'#254538');d(0,9,2,8,'#6c8250');d(3,17,5,5,'#32573d');d(12,9,5,13,'#254538');d(15,10,2,7,'#5b7951');d(9,19,6,5,'#3d6546');d(6,1,3,2,'#6c8352');}
function saloon(c,x,y,s=1){const q=(a,b,w,h,col)=>P(c,x+a*s,y+b*s,w*s,h*s,col);q(3,15,57,31,'#412b2b');q(8,18,48,25,'#996546');q(11,23,42,14,'#b58151');for(let j=18;j<44;j+=4)q(10,j,44,1,'#76513d');q(1,12,61,4,'#3a2d29');q(7,5,49,8,'#654536');q(11,7,40,4,'#cbad71');q(7,36,48,4,'#60452f');q(25,23,14,22,'#3c2d2c');q(27,29,5,9,'#8e6047');q(32,29,5,9,'#8e6047');for(const a of [12,45]){q(a,22,9,13,'#3d3735');q(a+1,23,7,7,'#d4b67f');q(a+5,23,1,12,'#71533c');q(a+1,29,7,1,'#71533c');}q(3,40,3,9,'#33272b');q(57,40,3,9,'#33272b');
 for(let k=0;k<5;k++){q(10+k*10,5,1,3,'#d9b27a');q(10+k*10,13,2,2,'#996f48');}
 q(2,14,59,1,'#b08758');q(8,17,47,1,'#e2b77c');q(11,38,41,1,'#d4a26c');q(25,24,1,20,'#d1a46b');q(38,24,1,20,'#50392f');q(32,34,2,1,'#e2bc76');q(31,40,2,4,'#30262a');
 if(s>=1.5)pixword(c,'SALOON',x+30*s,y+6*s,'#44312c',1,'center');
}
function palm(c,x,y,s=1){const q=(a,b,w,h,col)=>P(c,x+a*s,y+b*s,w*s,h*s,col);q(14,6,6,39,'#5e5540');q(14,12,2,31,'#9e9264');for(let k=14;k<43;k+=5)q(15,k,5,1,'#373f34');
 polygon(c,[[x+16*s,y+3*s],[x+1*s,y+13*s],[x+9*s,y+9*s],[x+15*s,y+9*s]],'#2e6945');polygon(c,[[x+16*s,y+4*s],[x+30*s,y+13*s],[x+34*s,y+18*s],[x+22*s,y+12*s]],'#4c8a57');polygon(c,[[x+16*s,y+4*s],[x+19*s,y+14*s],[x+28*s,y+23*s],[x+20*s,y+11*s]],'#2b5d40');polygon(c,[[x+15*s,y+4*s],[x+4*s,y+23*s],[x+10*s,y+15*s],[x+16*s,y+10*s]],'#3b7850');q(13,4,7,3,'#7aab60');}
function idol(c,x,y,s=1,lit=false){const q=(a,b,w,h,col)=>P(c,x+a*s,y+b*s,w*s,h*s,col);q(2,2,26,23,'#253e37');q(5,0,21,4,'#6d8b72');q(1,5,29,4,'#95b18c');q(4,9,24,13,'#577c6c');q(5,11,8,7,'#223d38');q(19,11,8,7,'#223d38');q(8,12,4,2,lit?'#c1ffbe':'#b4cf99');q(20,12,4,2,lit?'#c1ffbe':'#b4cf99');q(14,10,4,11,'#93ac8d');q(7,22,18,4,'#36544a');q(10,22,12,2,'#1b3832');q(3,26,26,3,'#839a80');q(0,29,32,4,'#2d5145');q(2,29,28,1,'#9bb08b');q(3,5,5,1,'#bfca9c');q(23,17,5,1,'#3b6151');}
function mesa(c,x,y,w,h,col){polygon(c,[[x,y+h],[x+w*.16,y+h*.45],[x+w*.25,y],[x+w*.70,y],[x+w*.82,y+h*.34],[x+w,y+h]],col)}
function torch(c,x,y,t,p){P(c,x-2,y+8,4,7,'#604c40');P(c,x-3,y+7,6,2,p.metal);const wave=Math.round(Math.sin(t*10+x)*2);P(c,x-3,y-3,6,10,'#9d4e32');P(c,x-2,y-4+wave,4,9,'#f2b654');P(c,x-1,y-3+wave,2,6,'#fff3b2');P(c,x-5,y+4,1,2,'#c3894b');P(c,x+4,y+2,1,3,'#e1aa52')}
function silver(c,x,y){disk(c,x+1,y+2,4,'#161f25');disk(c,x,y,4,'#657785');disk(c,x,y-1,3,'#b8c7c0');P(c,x-2,y-2,3,1,'#fff6dc');P(c,x-2,y-1,1,2,'#e8f0d8');P(c,x+1,y+1,2,1,'#414957');}
function scan(c,pts,w,p){path(c,pts,p.ink,w+2);path(c,pts,p.metalDark,w);path(c,pts.map(([x,y])=>[x,y-1]),p.metal,1);}
function spark(c,x,y,t,p){const n=Math.floor(t*5);P(c,x+(n%3)-1,y-(n%4),1,2,p.glow);P(c,x-3,y+1,1,1,p.bright)}
function pinballBackground(c,theme,t){
 const p=PALETTES[theme];P(c,0,0,384,216,p.bg);
 if(theme==='west'){
  for(let i=0;i<7;i++)P(c,0,0+i*12,384,12,['#563845','#704548','#9a5950','#bd765b','#d69b70','#cf9372','#ad755c'][i]);
  disk(c,46,40,22,'#ffe0a1');mesa(c,-8,53,90,53,'#67423e');mesa(c,299,52,90,65,'#7c4739');mesa(c,20,71,74,47,'#93563e');
  polygon(c,[[0,112],[384,112],[384,216],[0,216]],'#9e754f');for(let i=0;i<9;i++){P(c,0,123+i*9,384,1,i%2?'#8c6145':'#c28a58');}
  saloon(c,19,118,1);cactus(c,83,155,.7);cactus(c,334,149,1);P(c,289,154,24,33,'#6d4935');for(let i=0;i<4;i++)P(c,290,158+i*7,23,1,'#d2a46f');
 }else{
  P(c,0,0,384,216,'#142e2b');for(let i=0;i<5;i++)mesa(c,-40+i*100,28+(i%2)*10,150,152,i%2?'#24493c':'#2d5445');
  polygon(c,[[0,89],[98,75],[100,216],[0,216]],'#3a6250');polygon(c,[[275,62],[384,83],[384,216],[267,216]],'#2e574d');
  palm(c,12,21,1.8);palm(c,309,10,1.7);
  for(let i=0;i<8;i++){P(c,321+i*2,65+(i%2)*1,1,110,['#739c95','#557f84','#a2c2b2'][(i+Math.floor(t*6))%3]);}
  for(let i=0;i<5;i++){P(c,20+i*8,167+(i%2)*9,28,15,'#567a63');P(c,20+i*8,167+(i%2)*9,27,2,'#8da17e');}
 }
}
function boardSurface(c,theme,layout){
 const p=PALETTES[theme];P(c,0,0,154,204,p.deep);P(c,3,3,148,198,p.base);P(c,7,8,139,190,p.mid);P(c,9,10,126,181,p.base);
 if(theme==='west'){
  for(let j=15;j<190;j+=16){P(c,9,j,126,1,'#9b6648');P(c,10,j+1,124,1,'#cb9560');for(let i=13+(j%9);i<134;i+=23){P(c,i,j+5,7,1,'#956849');P(c,i+2,j+9,3,1,'#d3a66b');}}
  polygon(c,[[19,142],[31,91],[63,29],[83,29],[70,80],[93,141],[71,176]],'#ae744a');
  polygon(c,[[31,136],[51,94],[69,143],[86,116],[104,147],[101,161],[32,161]],'#9a6545');
  // The faded poker-star medallion is inlaid into the playfield, not collision art.
  disk(c,73,130,22,'#966044');disk(c,73,130,19,'#b9804d');polygon(c,[[73,111],[77,124],[90,125],[80,133],[84,146],[73,138],[62,146],[66,133],[56,125],[69,124]],'#d7ab67');
  P(c,71,126,5,7,'#a56a42');
 }else{
  for(let row=0;row<12;row++){const y=10+row*15;P(c,9,y,126,1,'#496b59');for(let i=0;i<6;i++){const x=10+i*22+(row%2?8:0);if(x<132)P(c,x,y,1,14,'#4e715e');P(c,x+4,y+3,11,1,'#78957b');}}
  polygon(c,[[71,13],[124,69],[109,117],[72,178],[27,116],[20,71]],'#527666');polygon(c,[[71,32],[105,73],[95,110],[72,155],[45,110],[38,75]],'#6b8e76');
  disk(c,72,130,20,'#3f6253');disk(c,72,130,16,'#7d9c7d');polygon(c,[[72,115],[88,130],[72,145],[56,130]],'#436d60');polygon(c,[[72,121],[82,130],[72,139],[62,130]],'#a2b693');
  P(c,70,127,4,5,'#6b8b74');
  for(const [x,y] of [[10,16],[119,19],[10,111],[121,116]]){P(c,x,y,12,7,'#395e4d');P(c,x+2,y+2,10,2,'#487e54');}
 }
 P(c,138,52,8,142,p.lane);for(let y=61;y<190;y+=10)P(c,142,y,1,6,p.metalDark);
 // Shaded apron and real drain opening.
 polygon(c,[[6,157],[42,183],[72,195],[102,183],[147,157],[147,202],[6,202]],p.deep);
 polygon(c,[[8,159],[42,185],[63,196],[8,194]],p.mid);
 polygon(c,[[146,159],[102,185],[82,196],[146,194]],p.mid);
 P(c,60,196,25,7,p.ink);P(c,61,196,23,1,p.shadow);
}
function makeBumper(c,e,theme,p){const {x,y,r,lit}=e;disk(c,x+1,y+2,r+2,p.shadow);disk(c,x,y,r+1,p.ink);disk(c,x,y,r,p.metalDark);disk(c,x,y-1,r-1,lit>0?p.glow:p.light);disk(c,x,y-1,r-3,theme==='west'?'#8b4e32':'#365b4f');
 if(theme==='west'){
  if(e.i===1){disk(c,x,y-1,5,'#6a4430');disk(c,x,y-1,3,'#d4aa63');line(c,[x-5,y],[x+5,y],'#d5b075');line(c,[x,y-6],[x,y+4],'#996d41');disk(c,x,y-1,2,'#f1cc80');}
  else if(e.i===2){P(c,x-6,y-6,12,11,'#926039');P(c,x-5,y-4,10,1,'#cf9f61');P(c,x-6,y+2,12,2,'#5a4030');P(c,x-1,y-5,2,9,'#d8b46e');P(c,x-5,y-1,10,2,'#c6a271');}
  else{P(c,x-5,y-6,10,3,'#e4bf77');P(c,x-7,y-3,14,5,'#a77440');P(c,x-5,y+1,10,2,'#6a4531');P(c,x-2,y-5,4,8,'#805335');P(c,x-3,y-4,4,2,'#e8bb70');}
  for(const [dx,dy] of [[-5,-5],[5,-4],[-5,4],[5,4]])P(c,x+dx,y+dy,1,1,lit>0?p.bright:'#f2d39a');
 }else{P(c,x-6,y-4,12,2,'#8aa88c');P(c,x-5,y-1,4,3,p.ink);P(c,x+1,y-1,4,3,p.ink);P(c,x-4,y-1,2,1,lit>0?'#f2ffb4':'#95dd9d');P(c,x+2,y-1,2,1,lit>0?'#f2ffb4':'#95dd9d');P(c,x-1,y-3,2,6,'#a3b89b');P(c,x-3,y+4,6,1,'#adc197');P(c,x-7,y-5,2,4,'#4c705b');P(c,x+5,y+1,2,3,'#385847');P(c,x-7,y+4,4,2,'#4c855d');}
}
function paddle(c,f,theme,p){const a=f.angle,co=Math.cos(a),si=Math.sin(a),tr=([x,y])=>[f.x+x*co-y*si,f.y+x*si+y*co];
 const poly=(pts,col)=>polygon(c,pts.map(tr),col);
 const contour=[[-3,-3],[1,-5],[21,-3],[24,0],[21,3],[1,5],[-3,3]];
 poly(contour,p.ink);poly([[-2,-3],[1,-4],[21,-2],[23,0],[21,2],[1,4],[-2,2]],theme==='west'?'#8d633b':'#698c78');
 poly([[1,-4],[21,-2],[22,-1],[2,-2]],theme==='west'?'#e0b571':'#c0c5a4');
 poly([[1,1],[21,1],[20,3],[1,4]],theme==='west'?'#503c32':'#385c50');
 for(const x of [5,10,15]){const q=tr([x,0]);P(c,q[0]-1,q[1]-1,2,2,theme==='west'?'#b99554':'#466c59');}
 disk(c,f.x,f.y,3,p.ink);disk(c,f.x,f.y,2,p.metal);P(c,f.x-1,f.y-1,1,1,p.bright);
}
export function drawPinballTitle(c,theme,t=0){
 const p=PALETTES[theme],l=PINBALL_TABLES[theme];c.imageSmoothingEnabled=false;pinballBackground(c,theme,t);
 if(theme==='west'){
  // Original saloon face, twin lanterns, dusty rail and tumbling metal ball.
  saloon(c,12,59,2);saloon(c,263,67,1.6);cactus(c,5,108,1.2);cactus(c,350,98,1.1);
  P(c,0,148,384,3,'#5d3f35');for(let x=0;x<384;x+=20)P(c,x,151,12,3,'#674932');
  for(let i=0;i<14;i++){let x=(i*39+t*6)%384,y=109+(i%5)*7;P(c,x,y,4+(i%3),1,'#d8ab72');}
  torch(c,122,98,t,p);torch(c,279,104,t+.3,p);
  // Warm rail ties, distant water tower, wagon wheel and ground-level dust.
  P(c,146,111,92,2,'#80543b');P(c,140,142,104,2,'#ae8753');
  for(let i=0;i<9;i++){P(c,137+i*13,140,8,3,'#644632');P(c,138+i*13,140,5,1,'#cb9a5a');}
  P(c,232,72,7,42,'#49332f');P(c,257,72,5,42,'#49332f');P(c,227,69,40,28,'#654333');P(c,227,70,40,3,'#bd945a');for(let a=230;a<267;a+=6)P(c,a,75,1,19,'#96633c');P(c,227,94,40,3,'#3a2d2b');P(c,225,66,45,4,'#a9794a');
  line(c,[237,97],[260,114],'#765337',2);line(c,[258,97],[233,113],'#765337',2);
  for(const [x,y] of [[27,144],[356,141]]){disk(c,x,y,10,'#271f24');disk(c,x,y,8,'#a17542');disk(c,x,y,6,'#61442f');line(c,[x-6,y],[x+6,y],'#c19558');line(c,[x,y-6],[x,y+6],'#c19558');disk(c,x,y,2,'#d5b776');}
  for(let i=0;i<13;i++){const x=(i*47+t*10)%384,y=139+i%5*2;P(c,x,y,6,1,'#deb77c');}

 }else{
  // Moss-covered basalt temple; river cascades, vines and flickering torch.
  for(let row=0;row<8;row++){const y=61+row*10,x=122-row*9,w=140+row*18;P(c,x,y,w,9,'#446c5a');P(c,x,y,w,2,'#a3b18c');P(c,x,y+8,w,1,'#253e37');for(let j=0;j<w;j+=18)P(c,x+j,y+2,1,6,'#355648');}
  P(c,167,90,50,51,'#182e2b');P(c,165,90,2,51,'#adc397');P(c,218,90,2,51,'#2c5044');P(c,170,94,43,2,'#365c4a');
  for(let j=0;j<6;j++){P(c,171+j*7,137,6,2,'#9aaa8b');P(c,171+j*7,139,6,6,'#496d5a');}
  for(let i=0;i<10;i++){let x=118+i*16,y=68+(i%3)*6;P(c,x,y,2,12,'#346745');P(c,x-2,y+6,4,3,'#5e965e');P(c,x+2,y+11,4,2,'#76ad6c');}
  idol(c,43,79,2.2,true);idol(c,275,82,2.2,true);palm(c,0,41,1.6);palm(c,320,40,1.4);
  for(const x of [137,245]){torch(c,x,117,t,p);P(c,x-3,131,6,6,'#8da184');for(let j=0;j<6;j++)P(c,x-8+j*2,135+j,2,1,'#274939');}
  for(let i=0;i<18;i++){let x=(i*31+12)%384,y=(i*13+Math.floor(t*(2+i%3)))%140;P(c,x,y,1,1,i%3?p.glow:'#8eb08c');}
 }
 frame(c,77,9,230,52,p);P(c,83,13,218,2,p.edge);P(c,83,55,218,1,p.metal);
 for(const x of [84,299]){disk(c,x,18,3,p.ink);disk(c,x,18,2,p.metal);P(c,x-1,17,1,1,p.bright);disk(c,x,51,2,p.metalDark);}
 pixword(c,l.title,192,18,p.bright,theme==='west'?3:2,'center',p.ink);pixword(c,'P I N B A L L',192,43,p.glow,1,'center',p.ink);
 pixword(c,theme==='west'?'DUST & THUNDER':'THE EMERALD VAULT',192,66,p.bright,1,'center',p.ink);

 const bx=192+Math.sin(t*2.1)*25,by=117+Math.sin(t*4)*6;
 disk(c,bx+2,by+6,16,p.shadow);disk(c,bx,by,15,p.ink);disk(c,bx,by,13,p.metalDark);disk(c,bx,by-2,12,p.metal);disk(c,bx-4,by-5,5,p.bright);
 P(c,bx-8,by-2,2,5,'#f7f4d3');P(c,bx+4,by+6,6,2,p.metalDark);P(c,bx+3,by+8,4,1,p.ink);P(c,bx-5,by+4,11,1,p.bright);
 paddle(c,{x:136,y:142,angle:-.26+Math.sin(t*3)*.24},theme,p);
 paddle(c,{x:248,y:142,angle:Math.PI+.26-Math.sin(t*3+.5)*.24},theme,p);
 if(theme==='west')spark(c,Math.round(bx+9),by+1,t,p);else spark(c,Math.round(bx+10),by-3,t,p);
 P(c,0,153,384,63,p.bg);P(c,0,153,384,2,p.edge);pixword(c,l.bonus+' MULTIBALL',192,157,p.glow,1,'center');
}
export function drawPinballPlay(c,theme,m){
 const p=PALETTES[theme],layout=PINBALL_TABLES[theme],s=m.physics;c.imageSmoothingEnabled=false;pinballBackground(c,theme,m.t);
 frame(c,5,5,104,206,p);frame(c,275,5,104,206,p);
 pixword(c,theme==='west'?'WILD WEST':'JUNGLE TEMPLE',57,13,p.bright,1,'center');pixword(c,'PINBALL',57,27,p.text,1,'center');
 P(c,12,43,90,34,p.ink);word(c,'SCORE',57,46,p.metal,8,'center');pixword(c,String(m.score).padStart(7,'0'),57,55,p.glow,2,'center');
 P(c,12,81,90,27,p.ink);word(c,'PERSONAL BEST',57,83,p.metal,7,'center');pixword(c,String(m.best).padStart(7,'0'),57,95,p.bright,1,'center');
 word(c,'BALLS',57,119,p.text,8,'center');for(let i=0;i<3;i++)if(i<m.ballsLeft)silver(c,38+i*19,136);else disk(c,38+i*19,136,3,p.ink);
 if(theme==='west'){saloon(c,22,148,1.1);word(c,'FRONTIER',57,197,p.text,7,'center')}else{idol(c,40,151,1.1,m.physics.multiball);torch(c,29,177,m.t,p);torch(c,86,177,m.t+.5,p);word(c,'ANCIENT VAULT',57,197,p.text,7,'center')}
 word(c,layout.bank,327,13,p.bright,10,'center');word(c,'TARGET BANK',327,27,p.text,7,'center');
 for(let i=0;i<3;i++){frame(c,291+i*25,39,22,21,p);word(c,String(i+1),302+i*25,45,s.bank&(1<<i)||s.multiball?p.glow:p.metalDark,11,'center')}
 word(c,layout.ramp,327,72,p.bright,9,'center');
 for(let i=0;i<3;i++){disk(c,304+i*23,93,5,p.ink);disk(c,304+i*23,92,4,s.rolloverMask&(1<<i)?p.glow:p.metalDark);}
 P(c,284,105,86,30,s.multiball?p.accent:p.ink);word(c,s.multiball?layout.bonus:'MULTIBALL',327,110,p.glow,theme==='west'?9:7,'center');word(c,s.multiball?'DOUBLE SCORE':'COMPLETE BANK',327,122,p.text,7,'center');
 word(c,m.controllerLayout?'A RIGHT FLIP':'Z/A LEFT FLIP',327,142,p.text,8,'center');word(c,m.controllerLayout?'X LEFT FLIP':'X RIGHT FLIP',327,155,p.text,8,'center');word(c,'HOLD DOWN',327,169,p.text,8,'center');word(c,'RELEASE TO FIRE',327,181,p.bright,7,'center');
 P(c,288,195,78,5,p.ink);P(c,289,196,Math.round(76*m.charge),3,p.glow);
 c.save();c.translate(115,6);P(c,-3,-3,160,210,p.ink);P(c,-2,-2,158,208,p.edge);boardSurface(c,theme,layout);
 for(const [a,b] of PINBALL_RAILS)scan(c,[a,b],2,p);
 const [ra,rb]=layout.ramps;for(let j=1;j<Math.min(ra.length,rb.length);j++){
  const a=ra[j-1],b=ra[j],d=rb[j-1],e=rb[j];
  for(let k=0;k<Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/7);k++){
   const f=k/Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/7);
   line(c,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],[d[0]+(e[0]-d[0])*f,d[1]+(e[1]-d[1])*f],theme==='west'?'#8b583b':'#466c55',2);
  }
 }
 for(const ramp of layout.ramps)scan(c,ramp,2,p);
 for(const [a,b] of layout.slings){scan(c,[a,b],4,p);line(c,a,b,p.accent,2)}
 for(const e of s.entities){
  if(e.kind==='bumper')makeBumper(c,e,theme,p);
  else if(e.kind==='post'){disk(c,e.x+1,e.y+1,e.r+1,p.shadow);disk(c,e.x,e.y,e.r+1,p.ink);disk(c,e.x,e.y,e.r,p.metalDark);P(c,e.x-1,e.y-2,2,1,p.light);}
  else if(e.kind==='target'){const co=Math.cos(e.angle||0),si=Math.sin(e.angle||0),tr=([x,y])=>[e.x+x*co-y*si,e.y+x*si+y*co];polygon(c,[[-6,-3],[6,-3],[6,3],[-6,3]].map(tr),p.ink);polygon(c,[[-5,-2],[5,-2],[5,2],[-5,2]].map(tr),e.active?(theme==='west'?'#c45935':'#a6b994'):p.metalDark);const q=tr([0,-1]);P(c,q[0]-3,q[1],6,1,e.lit>0?p.glow:e.active?p.bright:p.deep);
   if(e.active){const ql=tr([-2,1]),qr=tr([2,1]);P(c,ql[0],ql[1],1,1,p.ink);P(c,qr[0],qr[1],1,1,p.ink);const center=tr([0,1]);P(c,center[0],center[1],1,1,theme==='west'?p.glow:p.light);}}
  else if(e.kind==='rollover'){disk(c,e.x,e.y,e.r,p.metalDark);disk(c,e.x,e.y,e.r-1,e.lit>0||s.rolloverMask&(1<<e.i)?p.glow:p.accent);disk(c,e.x,e.y,e.r-3,p.deep);P(c,e.x-1,e.y-1,2,2,p.bright);}
 }
 s.flippers.forEach(f=>paddle(c,f,theme,p));
 // Plunger handle actually travels with charge.
 const py=194+Math.round(m.charge*5);P(c,142,py-6,3,8,p.metalDark);P(c,140,py,7,3,p.ink);P(c,140,py,7,1,p.bright);
 for(const b of s.balls)silver(c,b.x,b.y);
 for(const e of s.events.slice(-14)){const age=s.time-e.time;if(age>.6||!e.points)continue;const y=e.y-3-age*15;word(c,'+'+e.points,e.x,y,p.glow,6,'center');if(age<.24)spark(c,e.x,e.y,age,p);}
 c.restore();
 if(m.notice){P(c,124,3,134,15,p.ink);word(c,m.notice,192,6,p.glow,8,'center');}
 if(m.mode!=='playing'){P(c,0,0,384,216,'#0b201bc9');frame(c,87,58,210,83,p);word(c,m.mode==='paused'?'PAUSED':'BALLS LOST',192,67,p.glow,17,'center');word(c,'SCORE '+m.score,192,91,p.bright,12,'center');word(c,'BEST '+m.best,192,111,p.text,9,'center');}
}
