import {drawShelfBinding} from './book-bindings.mjs';
import {paintTradeItem,paintCourtyard,paintWorkyard} from './brinebell-room-art.mjs';
import {drawHerbPlot} from './brinebell-flora.mjs';
import {workshop,raster,noise,timber,iron,leaf,clay,copper,stone} from './brinebell-pixel-workshop.mjs';
import {drawTownBell} from './brinebell-bell.mjs';
import {paintHarborInterior} from './brinebell-interior-art.mjs';
const cache=new Map();
const cream='#eddebb',gold='#e9b859',blue='#60889a',plum='#95677f';
function gardenBridge(c,w,h){
 const {r,l,oval}=workshop(c),rise=x=>Math.round(10*Math.sin(Math.PI*x/w));
 const back=x=>Math.round(h*.31)-rise(x),front=x=>back(x)+47;
 const posts=[6,Math.round(w*.25),Math.round(w*.5),Math.round(w*.75),w-7];
 for(let x=0;x<w;x+=2){
  const y=front(x);
  r(x,y,2,17,'#1428346e');r(x,y-2,2,11,timber[0]);r(x,y,2,6,timber[1]);
  r(x,y+1,2,1,timber[2]);
 }
 for(const x of posts){
  const y=front(x);
  r(x-4,y,9,15,timber[0]);r(x-2,y,3,13,timber[2]);r(x-3,y+9,7,3,iron[1]);
  if(x>w*.15&&x<w*.85)r(x-5,y+15,10,1,'#94c6bc');
 }
 const count=Math.round(w/10);
 for(let i=0;i<count;i++){
  const x=Math.round(i*w/count),width=Math.round((i+1)*w/count)-x,y=back(x+4);
  r(x,y-3,width,53,timber[0]);r(x+1,y,width-1,47,['#9c6b46','#b18050','#ae784b','#a16d42'][i%4]);
  r(x+1,y+1,1,44,'#e0ac6b');r(x+width-1,y,1,47,'#774730');
  for(let j=0;j<6;j++){
   const n=noise(i,j,46);
   r(x+2+Math.floor(n*5),y+4+j*6,1,3+Math.floor(noise(j,i)*8),n>.4?'#7d4f35':'#d19b60');
  }
  for(const v of [5,40]){r(x+4,y+v,2,2,timber[0]);r(x+4,y+v,1,1,iron[4]);}
 }
 for(const side of [back,front]){
  for(let i=1;i<posts.length;i++){
   const a=posts[i-1],b=posts[i];
   for(let x=a;x<b;x++){
    const f=(x-a)/(b-a),y=side(x)-14+Math.round(4*Math.sin(f*Math.PI));
    r(x,y,1,4,timber[0]);r(x,y,1,2,x%5?'#ce9d61':'#a57545');
    r(x,side(x)-1,1,3,timber[1]);r(x,side(x)-1,1,1,timber[4]);
   }
  }
  for(const x of posts){
   const y=side(x);
   r(x-4,y-19,9,23,timber[0]);r(x-3,y-18,6,20,timber[2]);r(x-2,y-17,2,18,timber[3]);
   for(const gap of [14,10]){r(x-5,y-gap,11,3,timber[0]);r(x-4,y-gap,8,1,'#cda974');}
   oval(x,y-19,5,3,timber[0]);oval(x,y-20,4,2,timber[4]);r(x-2,y-20,3,1,timber[2]);
  }
 }
}
function hull(b,x,y,rx,ry,color){
 const points=[[x-rx,y-3],[x-rx*.62,y-ry],[x+rx*.38,y-ry-1],[x+rx,y-3],[x+rx*.72,y+ry*.4],[x+rx*.38,y+ry],[x-rx*.5,y+ry-1]];
 b.poly(points,timber[0]);b.poly(points.map(([X,Y])=>[x+(X-x)*.95,y+(Y-y)*.82]),color);
 b.oval(x,y-3,rx*.82,ry*.58,timber[3]);b.ring(x,y-3,rx*.82,ry*.58,timber[4]);
}
function paint(c,k,sx=1,sy=1){
 const b=workshop(c,sx,sy),{r,l,oval,poly,ring,beam,box,blossom,barrel,table,bottle,crate,flame}=b;
 const plank=(x,y,w,h)=>{box(x,y,w,h);for(let i=8;i<w-3;i+=8)l(x+i,y-h+3,x+i-2,y-5,timber[1]);};
 const coil=(x,y,s)=>{for(let i=0;i<3;i++)ring(x+i*.6,y-i*.7,s-i*1.8,(s-i*1.8)*.55,'#c69c62');};
 const bed=(x,w,color)=>{box(x,46,w,40);r(x+3,8,w-6,8,cream);r(x+3,16,w-6,26,color);for(let i=0;i<3;i++)l(x+4,19+i*7,x+w-5,19+i*7,cream);r(x,41,w,4,timber[2]);};
 const chair=(x,y)=>{r(x-5,y-9,10,10,timber[0]);r(x-4,y-8,8,5,blue);box(x-5,y+3,10,5);};
 const loaf=(x,y,s=1)=>{oval(x,y,5*s,3*s,'#955b32');oval(x-1,y-1,4*s,2*s,gold);l(x-2,y-2,x-1,y,cream);};
 const log=(x,y,w)=>{beam(x,y,x+w,y-3,4);oval(x,y,3,3,timber[4]);r(x,y,1,1,timber[1]);};
 const fish=(x,y,s=1)=>{poly([[x-2*s,y],[x+3*s,y],[x+3*s,y+8*s],[x,y+12*s],[x+3*s,y+14*s],[x-3*s,y+14*s],[x-1*s,y+10*s],[x-3*s,y+6*s]],iron[2]);l(x-1*s,y+2*s,x,y+8*s,iron[4]);r(x+1,y+2,1,1,iron[0]);};
 const net=(x,y,w,h)=>{
  const drape=u=>k==='netrack'?Math.sin(Math.PI*u)*h*.28:0;
  const count=Math.max(6,Math.round(w*sx/7)),rows=Math.max(3,Math.round(h*sy/5));
  for(let row=0;row<rows;row++)for(let col=0;col<=count;col++){
   const u=(col+(row%2)*.5)/count;if(u>1)continue;
   for(const side of [-1,1]){
    const v=u+side*.5/count;if(v<0||v>1)continue;
    l(x+w*u,y+row*h/rows+drape(u),x+w*v,y+(row+1)*h/rows+drape(v),side===1?'#ecd7a1':'#a98d60',.55);
   }
   if(row===0&&u<1)l(x+w*u,y+drape(u),x+w*(u+1/count),y+drape(u+1/count),'#dec084',1.2);
  }
 };
 const plants=(cols=8,color='#e6a8b4')=>{for(let i=0;i<cols;i++){const x=4+(i+.4)*52/cols,y=36+noise(i,5)*8;for(let j=0;j<4;j++)blossom(x+j-2,y-j*3,color,k==='sunflowers'?14+j:5+j);}};
 const rack=()=>{beam(5,46,5,9,4);beam(55,46,55,9,4);beam(3,10,57,10,4);};
 const firebox=()=>{
  const forge=k==='forgefire',brick=forge?['#443b36','#6e5042','#96725a','#b58b6b','#deb486']:stone;
  box(5,46,49,29,brick);oval(29,21,24,18,brick[1]);
  for(let row=0;row<7;row++){
   const y=5+row*5,half=Math.min(23,Math.sqrt(Math.max(0,1-((y-22)/20)**2))*24);
   for(let j=-28+(row%2)*4;j<27;j+=8){
    const x=Math.max(-half,j),w=Math.min(half,j+7)-x;if(w<1)continue;
    r(29+x,y,w,4,brick[noise(row,j)>.46?2:3]);r(29+x,y,w*.6,1,brick[3]);
   }
  }
  oval(29,33,15,11,'#554139');oval(29,34,12,10,'#362d2a');r(17,33,24,9,'#392b27');
  for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8,x=29+Math.cos(a)*15,y=34+Math.sin(a)*13;
   l(x,y,x+Math.cos(a)*4,y+Math.sin(a)*4,brick[1],3);l(x,y-1,x+Math.cos(a)*3,y+Math.sin(a)*3,brick[3]);}
  if(forge){for(let i=0;i<19;i++){const x=17+noise(i,2)*25,y=35+noise(i,4)*7;oval(x,y,2,2,'#873f2c');r(x,y-1,2,1,i%3?'#dd8747':'#f8c372');}}
  else{log(19,41,19);flame(25,40,.65);flame(32,40,.82);flame(36,40,.43);}
  box(5,47,50,5,stone);
 };
 const paper=(x,y)=>{r(x,y,16,9,'#684c37');r(x,y-1,7,9,cream);r(x+8,y,8,8,'#ddcda4');for(let j=1;j<=2;j++)l(x+1,y+j*2,x+5,y+j*2,'#9f8765');};
 const herb=(x,y)=>{for(let j=-2;j<=2;j++){l(x,y,x+j*2,y-10,leaf[2]);oval(x+j*2,y-10+Math.abs(j),2,3,j%2?plum:leaf[3]);}};
 const lamp=(x,y)=>{r(x-2,y-18,5,3,timber[0]);ring(x,y-14,3,4,iron[1]);box(x-6,y,12,12,copper);r(x-4,y-10,8,7,gold);r(x-2,y-8,3,4,cream);};
 switch(k){
 case 'bluebed':case 'yellowbed':case 'redbed':case 'quilt':case 'twinbeds':case 'bunks':
  if(k==='bunks'||k==='twinbeds'){bed(3,24,k==='bunks'?blue:leaf[3]);bed(32,24,k==='bunks'?blue:leaf[3]);}
  else{bed(12,37,k==='redbed'?clay[2]:k==='yellowbed'?gold:k==='quilt'?clay[3]:blue);if(k==='quilt')for(let j=0;j<3;j++)for(let i=0;i<4;i++)r(17+i*7,18+j*7,5,5,(i+j)%2?blue:cream);}break;
 case 'oven':case 'smoker':case 'forgefire':case 'hearth':firebox();if(k==='smoker'){rack();for(let i=0;i<4;i++)fish(10+i*11,12,.7);}break;
 case 'fruitbaskets':for(let i=0;i<3;i++){const x=11+i*18,y=34+i%2*7;barrel(x,y,9,13,true);for(let j=0;j<7;j++)oval(x-5+j%3*4,y-12-Math.floor(j/3)*2,3,2,i%2?gold:clay[2]);}break;
 case 'casks':for(const [x,y,sz] of [[13,26,7],[35,22,6],[21,40,9],[46,43,10]])barrel(x,y,sz,sz*2.3);break;
 case 'metalbucket':case 'opencask':case 'fishtub':case 'tub':barrel(29,44,19,25,true);oval(29,21,15,5,k==='tub'?leaf[2]:k==='opencask'?timber[0]:iron[2]);if(k==='fishtub'){beam(52,42,51,33,2);beam(57,42,57,33,2);oval(54,32,5,3,timber[3]);for(let i=0;i<4;i++)fish(18+i*7,16,.48);}if(k==='metalbucket')ring(29,21,19,12,iron[1],2);break;
 case 'hearthtools':case 'toolrack':case 'ironrods':case 'shackles':case 'sawrack':case 'peel':case 'staves':
  if(k!=='peel')rack();for(let i=0;i<(k==='peel'?1:5);i++){const x=k==='peel'?12:9+i*10;if(k==='shackles')ring(x,20,4,7,iron[2],2);else{beam(x,43,x+(k==='peel'?26:4),12,2,k==='ironrods'?iron:timber);if(k==='peel')oval(43,10,10,6,timber[3]);if(k==='sawrack'||k==='toolrack')poly([[x+1,27],[x+7,12],[x+11,12],[x+5,30]],iron[3]);}}break;
 case 'anvil':box(20,46,23,12,timber);poly([[4,15],[52,13],[58,16],[45,22],[37,24],[35,30],[43,32],[43,36],[17,36],[17,33],[24,29],[22,23],[11,21]],iron[0]);l(5,15,54,14,iron[3],3);r(24,23,11,7,iron[2]);break;
 case 'grindstone':beam(12,46,22,22);beam(46,46,35,22);oval(30,23,18,17,stone[0]);oval(28,21,16,15,stone[2]);ring(28,21,12,11,stone[3]);r(26,20,6,4,iron[0]);beam(29,22,43,28,2);break;
 case 'bellows':poly([[5,33],[20,21],[36,18],[51,28],[35,42],[15,42]],timber[0]);for(let j=0;j<4;j++)l(13,33+j*2,39,23+j*3,clay[j%3+1],2);beam(35,25,55,9,3);break;
 case 'workapron':
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
   const x=i*10-(j%2)*4,y=10+j*6;
   r(x,y,10,6,stone[1]);r(x+1,y,8,5,noise(i,j)>.5?stone[2]:stone[3]);l(x+1,y,x+5,y,stone[3]);
  }break;
 case 'banner':poly([[10,9],[49,9],[48,33],[32,45],[12,36]],k==='banner'?blue:clay[1]);beam(6,8,54,8,2);ring(30,23,7,6,gold);l(29,14,29,33,gold,2);break;
 case 'roundtable':case 'patiotables':case 'counciltable':{const many=k==='patiotables';for(let i=0;i<(many?3:1);i++){const x=many?[13,44,28][i]:30,y=many?[18,19,34][i]:29,rx=many?10:21;chair(x-7,y-12);chair(x+7,y-13);beam(x,y-1,x,y+10,5);oval(x,y+1,rx,9,timber[0]);oval(x,y-2,rx,8,timber[3]);if(k==='counciltable')paper(x-4,y-4);else{bottle(x+1,y,leaf[2]);for(const j of [-5,5]){ring(x+j+2,y-3,1,1,timber[1]);r(x+j-1,y-5,3,4,timber[1]);r(x+j,y-5,2,3,cream);}}chair(x-6,y+12);}break;}
 case 'bottles':case 'breadrack':case 'ropeshelf':case 'bookcase':rack();for(let j=0;j<3;j++){const y=15+j*13;beam(5,y,56,y,3);for(let i=0;i<5;i++){const x=10+i*9;if(k==='breadrack')loaf(x,y-4,.8);else if(k==='ropeshelf')coil(x,y-4,4);else if(k==='bottles')bottle(x,y-4,[blue,leaf[2],gold][i%3],8);else drawShelfBinding(c,x-2,y-12,5,10,(i+j)%6);}}break;
 case 'ciderpress':barrel(30,44,16,21,true);beam(9,43,9,8,4);beam(51,43,51,8,4);beam(6,9,53,9,5);beam(30,25,30,5,4,iron);for(let j=0;j<4;j++)l(28,12+j*3,32,10+j*3,cream);beam(17,4,42,4,2);break;
 case 'twine':
  for(const [x,y,color] of [[12,22,'#a95544'],[32,22,'#667d8e'],[48,32,'#ae9158']]){
   beam(x,y+6,x,y-12,3);for(let j=0;j<6;j++)oval(x,y-j*1.7,5,2,j%3?color:timber[3]);
   oval(x,y-11,6,2,timber[2]);r(x-1,y-12,2,1,timber[4]);}
  for(let j=0;j<2;j++){const x=4+j*12;poly([[x,42],[x+11,34],[x+22,31],[x+16,37]],timber[2]);l(x+5,40,x+17,33,timber[4]);}break;
 case 'hoops':case 'ropecoils':for(let i=0;i<4;i++){if(k==='hoops')ring(20+i*6,24+i%2*3,12,17,i%2?timber[4]:iron[2],2);else coil(17+i%2*26,21+Math.floor(i/2)*16,11);}break;
 case 'bar':
  for(let j=0;j<15;j++){const x=3+j*3.6,y=18+5*Math.sin(j*Math.PI/14);
   r(x,y,4,13,timber[1]);r(x+.5,y+3,2.6,8,timber[2]);r(x,y-7,4,8,timber[3]);r(x,y-1,4,1,timber[4]);}
  for(const x of [10,25,39,50]){bottle(x,17,x<30?leaf[2]:clay[2]);beam(x,43,x,37,2);oval(x,37,4,3,timber[1]);oval(x,36,3,2,timber[3]);}break;
 case 'doughtable':case 'breadtable':case 'mortar':case 'nettable':case 'writingdesk':case 'planebench':case 'shavingbench':case 'cuttingtable':case 'altar':case 'logdesk':
  table(3,43,54,24);
  if(k==='breadtable')for(let i=0;i<8;i++)loaf(11+i%4*12,19+Math.floor(i/4)*5,.85);
  else if(k==='mortar'||k==='doughtable'){oval(20,22,9,5,stone[1]);oval(20,20,8,3,stone[3]);if(k==='mortar'){beam(18,21,28,11,3,stone);herb(40,23);}else{loaf(38,23,1.2);r(34,20,10,4,cream);}}
  else if(k==='writingdesk'||k==='logdesk'){paper(15,17);lamp(46,22);}
  else if(k==='altar'){r(14,18,28,11,cream);lamp(9,21);lamp(49,21);}
  else if(k==='nettable')net(10,16,38,14);
  else if(k==='cuttingtable'){
   beam(12,21,31,20,4);beam(35,24,41,13,2);beam(37,12,45,15,3,iron);
   for(let n=0;n<5;n++)r(17+n*2,24+n%2,1,1,timber[4]);
  }
  else {plank(7,24,32,7);box(28,19,14,6,iron);beam(29,16,33,12,2);}break;
 case 'herbbeds':case 'herbpots':case 'hangingherbs':for(let i=0;i<4;i++){const x=15+i%2*29,y=23+Math.floor(i/2)*21;if(k==='herbbeds'){plank(x-12,y,24,15);r(x-9,y-12,18,8,'#665339');}else if(k==='herbpots')barrel(x,y,8,11,true);if(k==='hangingherbs'){l(4,6,56,6,timber[2],2);l(x,6,x,y-6,cream);}herb(x,y-5);}break;
 case 'pews':for(const x of [3,34])for(const y of [13,27,40]){
  beam(x+2,y+5,x+2,y,2);beam(x+21,y+5,x+21,y,2);box(x,y,23,8);l(x,y-7,x+22,y-7,timber[4]);
 }break;
 case 'hydrangeabench':{const y=35;plank(7,y,46,8);beam(11,y+5,11,y,3);beam(48,y+5,48,y,3);}if(k==='hydrangeabench'){barrel(9,45,7,10);for(let i=0;i<6;i++)blossom(4+i*2,36,blue,7+i%3);}break;
 case 'netrack':case 'floats':case 'fishrack':rack();if(k==='netrack')net(6,12,48,25);else for(let i=0;i<6;i++){const x=8+i*8;l(x,10,x,17,cream);if(k==='fishrack')fish(x,16,.98);else{oval(x,29,4,9,i%2?cream:clay[2]);r(x-3,26,7,3,cream);}}break;
 case 'firewood':case 'planks':for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){const x=6+j*4+i*6,y=42-j*9;if(k==='firewood')log(x,y,32);else plank(x,y,37,7);}break;
 case 'boatframe':hull(b,30,29,26,12,timber[2]);for(let i=-3;i<=3;i++)beam(30+i*6,20+Math.abs(i),30+i*6,36-Math.abs(i),2);beam(13,32,7,46);beam(46,32,52,45);break;
 case 'hullplan':r(5,5,50,35,timber[1]);r(7,7,46,31,cream);ring(30,22,18,7,timber[2]);l(8,22,52,22,timber[2]);for(let i=0;i<5;i++)l(18+i*6,16,18+i*6,28,timber[2]);break;
 case 'floursack':oval(30,30,15,14,timber[1]);oval(29,29,14,13,'#cfb18b');r(22,13,15,5,cream);l(22,19,36,18,timber[1],2);r(4,37,19,6,cream);break;
 case 'awning':beam(5,45,8,17,3);beam(53,45,52,17,3);for(let i=0;i<8;i++){const x=3+i*7,color=i%2?cream:leaf[3];poly([[x+4,5],[x+11,5],[x+7,25],[x,26]],color);oval(x+3,26,4,3,i%2?'#c6ab74':'#526f49');oval(x+3,25,3.6,2.5,color);
   l(x+4,5,x,24,i%2?'#c9ae7e':'#608044',.7);l(x+5,5,x+1,20,i%2?'#f3e7c2':'#afbc7c',.55);
   r(x,23,7,1,i%2?'#dcc193':'#799355');l(x+5,6,x+10,6,i%2?'#f8e5b8':'#bcc98a');}break;
 case 'patiofence':for(let i=0;i<4;i++)beam(4+i*17,44,4+i*17,13,3);for(const y of [23,33])beam(4,y,55,y-4,3);break;
 case 'boulders':for(let i=0;i<5;i++){const x=10+i*9,y=22+i%3*7;poly([[x-8,y],[x-5,y-8],[x+2,y-12],[x+9,y-6],[x+10,y+3],[x,y+7]],stone[1]);poly([[x-6,y-1],[x-4,y-7],[x+2,y-10],[x+7,y-5],[x+2,y-1]],i%2?leaf[2]:stone[3]);}break;
 case 'steps':for(let j=0;j<3;j++)box(10-j*2,15+j*9,40+j*4,9,stone);break;
 case 'watersteps':
  for(let i=0;i<9;i++){
   const x=5+i*5.5,y=6+noise(i,35)*3;
   r(x,y,6,34,timber[0]);r(x+.5,y,5,32,timber[i%3?2:3]);
   r(x+1,y,1,30,timber[4]);r(x+3,y+8,1,11,timber[1]);
  }
  for(const x of [6,51]){barrel(x,35,4,10);oval(x,25,4,2,timber[4]);}
  break;
 case 'isletgarden':case 'shellmosaic':{
  // A flush run of old flagstones instead of a raised fan or false staircase.
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const n=noise(i,j,74);
   if((i===0||i===4)&&(j===0||j===3)||n<.12)continue;
   const x=4+i*10+3*(j%2),y=9+j*8+Math.floor(n*3);
   r(x,y,9,6,'#8f826a');r(x+1,y-1,8,5,n<.6?'#bba98a':'#c8b69a');r(x+1,y-1,5,1,'#dcc9a7');
  }
  if(k==='isletgarden')plants(12);
  break;
 }
 case 'rose':case 'flowers':case 'roses':case 'chapelflowers':case 'sunflowers':plants(17,k==='sunflowers'?gold:k==='roses'?clay[3]:'#efb9cc');break;
 case 'stonebridge':for(let i=0;i<12;i++){const x=2+i*4.8,arch=Math.sin(i*Math.PI/11)*8;
   const p=stone;for(let j=0;j<5;j++){
    const y=15-arch+j*4.3;r(x,y,5,5,p[1]);r(x+.4,y,4.4,3.8,p[(i+j)%6?3:2]);
    if(j>0&&j<4){r(x+.5,y,3.6,.8,p[4]);r(x+1+(i+j)%2,y+1.7,1.4,.8,p[2]);}}
   r(x,34-arch,5,4,p[1]);r(x,32-arch,5,3,p[4]);r(x,11-arch,5,6,p[2]);r(x,10-arch,5,2,p[4]);}break;
 case 'stainedglass':for(const [x,top] of [[12,13],[30,4],[48,13]]){
  oval(x,top+9,8,9,stone[1]);r(x-8,top+9,17,32-top,stone[1]);
  for(let j=0;j<6;j++){const y=top+4+j*(36-top)/6,hw=j===0?3:j===1?5:6;
   r(x-hw,y,hw,(36-top)/6-1,[blue,copper[3],copper[2]][j%3]);r(x+1,y,hw,(36-top)/6-1,[copper[2],blue,copper[3]][j%3]);}
  if(x===30){l(x,top+5,x,37,gold,2);l(x-5,top+13,x+5,top+13,gold,2);}
  r(x-9,41,19,3,stone[3]);
 }break;
 case 'kelp':for(let i=0;i<4;i++){let x=3+i*5,y=40;for(let j=0;j<7;j++){let X=x+4,Y=y-3+Math.sin(i+j)*3;l(x,y,X,Y,leaf[3],2);x=X;y=Y;}}break;
 case 'starfish':{const v=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-.9,s=i%2?7:19;return [30+Math.cos(a)*s,25+Math.sin(a)*s*.75];});poly(v,clay[1]);for(let i=0;i<10;i+=2){
  const tip=v[i],side=v[(i+1)%10];poly([[30,25],tip,side],i%4?clay[3]:clay[2]);
  for(const t of [.23,.44,.64])r(30+(tip[0]-30)*t,25+(tip[1]-25)*t,1.5,1,gold);
 }oval(30,25,3,2,clay[3]);break;}
 case 'beaconlamp':lamp(31,35);break;
 case 'handcart':beam(4,42,23,25,2);box(19,34,32,15);crate(23,27,23,17);ring(24,36,7,7,timber[1],3);ring(48,33,7,7,timber[1],3);break;
 case 'musicStand':beam(29,46,29,20,3);beam(29,39,17,46,2);beam(29,39,42,46,2);plank(9,24,42,19);paper(19,11);break;
 case 'graftingKit':table(3,44,54,26);for(let j=0;j<4;j++){beam(17+j*6,29,22+j*6,17,2);l(22+j*6,18,26+j*6,15,leaf[3],2);}coil(46,29,7);break;
 case 'caulkingBox':crate(5,44,50,23);for(let j=0;j<3;j++){beam(14+j*9,26,17+j*9,11,3);l(16+j*9,12,20+j*9,11,iron[3],3);}coil(43,23,8);break;
 default:throw Error('Missing Brinebell fitting: '+k);
 }
}
export function drawBrinebellFixture(c,f,g){if(f.destroyed)return;
 if(f.plantIndex!=null){drawHerbPlot(c,f,g);return;}
 if(f.brinebellPart==='bell'){drawTownBell(c,f,g?.trainTest?.time||0,null,!!g?.trainTest?.activeTwilightReality);return;}const k=f.brinebellPart;
 const progress=k==='shipModel'?'ship':k==='scarfChest'?'crush':k==='lambSampler'?'lost':null;
 const earned=!!progress&&!!g?.players?.some(p=>p.npcQuests?.brinebell?.[progress]===(progress==='ship'?'owned':'done'));
 const w=Math.max(1,Math.round(f.w)),h=Math.max(1,Math.round(f.h+f.artLift)),key=k+'/'+w+'/'+h+'/'+earned;
 let image=cache.get(key);
 if(!image){image=raster(w,h,pen=>{
  if(k==='footbridge'){gardenBridge(pen,w,h);return;}
  if(k.startsWith('flagstones_')){paintWorkyard(pen,k.slice(11),w,h);return;}
  if(f.harborTrade){paintTradeItem(pen,f,w,h,earned);return;}
  if(paintCourtyard(pen,k,w,h))return;
  if(paintHarborInterior(pen,k,w,h))return;
  paint(pen,k,w/60,h/48);
 });if(cache.size>=256)cache.delete(cache.keys().next().value);cache.set(key,image);}
 c.save();c.imageSmoothingEnabled=false;
 if(!f.ground&&f.solid){
  const b=workshop(c),floor=f.y+f.h-3;
  b.oval(f.x+f.w/2+2,floor,f.w*.47,6,'#462f2c30');
  b.oval(f.x+f.w/2,floor,f.w*.4,3,'#34242632');
 }
 c.drawImage(image,Math.round(f.x),Math.round(f.y-f.artLift));c.restore();
}
