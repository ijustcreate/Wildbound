import {drawCastleStack} from '../../wild-castle-stack.mjs';
import {axis,door,font,halls} from '../../sister-layout.mjs';
import {basalt as s,ivory as bone,jade,brass,box,line,cut,oval,gem,skull,bone as femur,glow,vigil,rune,relief,pick} from './sister-pixels.mjs';
import {witchMist} from './sister-chasm.mjs';

// Fixed stone volumes use the same ground-up slices as the Greyhaven fixtures.
// Chamfer the corners at every height so the end faces meet the upper rim.
function course(layers,rx,ry,bevel,tone,height=1){
 for(let i=0;i<height;i++){
  const row=[];
  for(let y=-ry;y<=ry;y++){
   const w=rx-Math.max(0,Math.abs(y)+bevel-ry);
   row.push([-w,y,2*w+1,1,tone]);
  }
  layers.push(row);
 }
}
function pedestal(){
 const layers=[];
 for(const [w,d,t,h] of [[16,10,0,2],[15,10,2,3],[15,10,4,1],[14,9,5,1],[13,8,2,3],
  [13,8,4,1],[13,8,5,1],[12,7,3,1],[11,6,1,3],[12,7,4,1],[12,7,5,1]])
  course(layers,w,d,3,s[t],h);
 return layers;
}
function bier(){
 const layers=[];
 for(const [w,d,t,h] of [[25,13,0,2],[24,12,3,2],[23,11,4,1],[22,10,1,6],
  [23,11,3,1],[24,12,0,1],[24,12,4,2],[23,11,6,1],[22,10,4,1],[20,8,2,1],[19,7,3,1]])
  course(layers,w,d,4,s[t],h);
 return layers;
}
const plinth=pedestal(),sarcophagus=bier();
function obelisk(c,side,variant){
 drawCastleStack(c,0,0,plinth);
 for(const v of [-1,1]){
  box(c,v*9-1,-6,3,6,s[1]);box(c,v*9,-5,1,5,brass[3]);
  box(c,v*6,-13,1,4,s[0]);
 }
 const h=variant===1?48:55;
 // The obelisk has a narrow lit plane, a cut panel and a chipped crown.
 cut(c,s[0],[[-11,-12],[-9,-h],[-4,-h-6],[7,-h-6],[10,-h+1],[11,-13],[7,-10],[-8,-10]]);
 cut(c,s[4],[[-10,-14],[-8,-h],[-5,-h-4],[-5,-14]]);
 cut(c,s[2],[[-7,-12],[-6,-h],[6,-h],[7,-12]]);
 cut(c,s[1],[[7,-12],[6,-h],[9,-h+1],[10,-14]]);
 line(c,s[5],[[-10,-16],[-8,-h],[-6,-h-3]]);
 box(c,-6,-h+3,1,h-17,s[3]);box(c,5,-h+4,1,h-19,s[0]);
 for(let j=0;j<18;j++){
  const x=pick(16,j,variant)-8,y=-16-pick(h-18,variant+1,j);
  box(c,x,y,1,1+j%3,j%2?'#9395a53b':'#0c102366');
 }
 cut(c,s[5],[[-8,-h],[-4,-h-5],[6,-h-5],[9,-h],[-6,-h+1]]);
 line(c,s[6],[[-8,-h],[-4,-h-5],[5,-h-5]]);
 line(c,s[3],[[0,-h-5],[1,-h-3],[4,-h-2],[4,-h]]);
 for(const y of [-h+2,-18]){
  relief(c,-11,y,22,5);box(c,-7,y+1,14,1,brass[3]);box(c,-5,y+1,5,1,brass[5]);
 }
 for(const direction of [-1,1]){
  const x=direction*6;
  line(c,s[0],[[x,-22],[direction*3,-23],[0,-20]]);
  line(c,brass[3],[[x,-23],[direction*3,-24],[0,-21]]);
 }
 if(variant===1||variant===2){
  const edge=[[side*9,-h+4],[side*12,-h+13],[side*10,-h+25],[side*8,-h+18]];
  cut(c,'#4e1830',edge);line(c,'#a03743',edge.slice(0,2));
  line(c,s[0],[[-9,-h+7],[-2,-h+11],[9,-h+7]],4);
  line(c,'#912840',[[-9,-h+6],[-2,-h+10],[9,-h+6]],3);
  line(c,'#d36659',[[-9,-h+5],[-2,-h+9],[8,-h+5]]);
 }
 if(variant===2){
  line(c,s[0],[[-8,-43],[-6,-39],[-7,-37],[-4,-34]]);
  box(c,-9,-42,2,2,s[2]);
 }
 const y=-23-Math.floor((h-48)/2);
 box(c,-4,y-15,9,14,s[1]);rune(c,0,y);
 if(variant===0||variant===3){
  for(const dx of [-1,1]){
   line(c,jade[3],[[dx*2,y-11],[dx*4,y-14],[dx*4,y-16]]);
   box(c,dx*4,y-16,1,2,jade[5]);
  }
 }
 glow(c,0,y-8,19,'#50ffc02e');
 if(variant%2===0)skull(c,0,-11);
 else gem(c,0,-14,5);
 vigil(c,-side*11,8);
}
function tomb(c){
 drawCastleStack(c,0,0,sarcophagus);
 for(const x of [-16,13]){
  box(c,x,-28,4,30,brass[0]);box(c,x+1,-28,2,23,brass[3]);
  box(c,x+1,-26,1,20,brass[4]);box(c,x+1,-4,2,3,brass[2]);
  for(const y of [-24,-11,-5])box(c,x+1,y,2,1,brass[5]);
 }
 for(const side of [-1,1]){
  box(c,side*20-1,-21,3,5,brass[1]);
  box(c,side*20-1,-21,2,4,brass[3]);
  box(c,side*20,-21,1,2,brass[5]);
  line(c,s[1],[[0,-25],[side*11,-19],[0,-13]],2);
  line(c,brass[4],[[0,-25],[side*11,-19],[0,-13]]);
  relief(c,side*9-4,-7,8,5,s,2);
 }
 gem(c,0,-19,6);
 skull(c,0,1);
}
export function relic(c,a){
 c.save();c.translate(a.x,a.y);
 if(a.kind==='pillar')obelisk(c,a.side,a.variant);
 else tomb(c);
 c.restore();
}
export function relicFoot(c,a){
 const {x,y,rx,ry,side}=a;
 const pillar=a.kind==='pillar';
 const cast=pillar?21:10;
 cut(c,'#1312245c',[[x-rx,y-ry],[x+rx,y-ry],[x+rx+cast,y+1],[x+rx+cast-3,y+ry+10],[x-rx+cast,y+ry+9],[x-rx,y+ry]]);
 oval(c,x+2,y+2,rx+6,ry+3,'#0c0c1da1');
 oval(c,x,y+1,rx+1,ry,'#0a0c1dde');
 if(pillar)glow(c,x-side*11,y+5,48,'#ffad5036',.74);
 else{
  for(let i=0;i<12;i++){
   const u=x+pick(45,x,i)-24,b=y+ry+pick(9,y,i)-3;
   box(c,u,b,3+i%3,2,s[1]);box(c,u,b-1,2+i%3,1,i%2?bone[2]:bone[3]);
  }
  femur(c,x+side*12,y+22);skull(c,x-side*18,y+22);
  femur(c,x+side*27,y+11);
  vigil(c,x-side*29,y+10);
 }
}

// Frayed mourning cloth pinned between a tusk and the adjacent stonework.
export function hanging(c,x,y,side){
 c.save();c.translate(x,y);c.scale(side,1);
 const folds=['#261326','#461833','#611e40','#842c4c','#a44659'];
 const hem=[8,11,14,12,17,19,22,18,12,11,8,9,13,16,19,22,28,26,23,19,19,13,11,9,8,14,20,23,19,17,14,16,13,12,8,7];
 for(let i=0;i<hem.length;i++){
  const k=i/(hem.length-1),sag=Math.round(41*k*(1-k));
  const b=sag-Math.floor(k*4),h=hem[i]+2;
  const v=[2,3,4,2,1,1,2,3,2,1,2,3][i%12];
  box(c,i,b,1,h+2,folds[0]);
  box(c,i,b+1,1,h-2,folds[v]);
  box(c,i,b+2,1,1,folds[4]);
  box(c,i,b+4+Math.floor(sag*.35),1,2,folds[v>2?3:1]);
  box(c,i,b+1,1,1,i%4?brass[3]:brass[4]);
  if(h>18)box(c,i,b+h-5,1,2,folds[v-1]);
 }
 for(const u of [0,35]){
  const b=u?-4:0;
  relief(c,u-3,b-4,7,8,brass);box(c,u-1,b-2,2,3,brass[5]);
 }
 for(let j=0;j<5;j++){
  box(c,16,17+j*3,2,2,brass[1]);box(c,16,17+j*3,1,1,brass[4]);
 }
 box(c,15,32,4,3,bone[1]);box(c,16,32,2,6,bone[4]);
 c.restore();
}
export function tusk(c,x,y,sign){
 c.save();c.translate(x,y);c.scale(sign,1);
 cut(c,bone[0],[[-9,1],[-15,-18],[-14,-38],[-8,-55],[3,-70],[15,-78],[9,-66],[5,-51],[5,-34],[11,-17],[13,-5],[6,2]]);
 cut(c,bone[2],[[-8,-1],[-14,-20],[-13,-37],[-7,-55],[3,-69],[13,-76],[7,-64],[3,-48],[4,-34],[11,-7],[6,0]]);
 cut(c,bone[3],[[-4,-2],[-11,-27],[-9,-43],[-2,-59],[6,-70],[11,-74],[4,-59],[0,-41],[4,-20],[9,-5]]);
 cut(c,bone[4],[[2,-5],[-6,-24],[-7,-40],[-1,-56],[6,-68],[1,-49],[0,-36],[4,-19],[9,-6]]);
 line(c,bone[5],[[8,-8],[4,-22],[2,-36],[3,-50],[7,-65],[12,-74]]);
 line(c,bone[1],[[-12,-35],[-8,-33],[-8,-29],[-4,-26]]);
 line(c,bone[2],[[-9,-42],[-4,-39],[-2,-39]]);
 for(const b of [-20,-14,-10]){
  line(c,'#36132c',[[-12,b+4],[0,b+2],[8,b-1]],4);
  line(c,'#90314b',[[-12,b+3],[0,b+1],[8,b-2]],2);
  box(c,1,b-1,5,1,'#c8605f');
 }
 line(c,brass[2],[[-11,-26],[-3,-23],[6,-27]],3);
 line(c,brass[5],[[-10,-27],[-2,-24],[6,-28]]);
 gem(c,-2,-17,6);
 c.restore();
}

// Individual voussoirs. Each block has a dark joint, a narrow highlight on
// the back and an inner face; the well uses a foreshortened horizontal rim.
export function stoneRing(c,x,y,w,h,width,count){
 const point=(a,rise)=>[x+Math.cos(a)*(w+rise),y+Math.sin(a)*(h+rise*h/w)];
 for(let i=0;i<count;i++){
  const a=(i-.5)*2*Math.PI/count,b=(i+.5)*2*Math.PI/count;
  cut(c,s[0],[point(a,0),point(a,width),point(b,width),point(b,0)]);
  const start=a+.012,end=b-.012;
  cut(c,s[3+i%2],[point(start,1),point(start,width-1),point(end,width-1),point(end,1)]);
  line(c,s[5],Math.sin(a)<0?[point(start,width-1),point(end,width-1)]:[point(start,1),point(end,1)]);
  line(c,s[2],[point(start,1),point(start,width-2)]);
  if(i%3)line(c,s[6],[point(start,width-2),point((start+end)/2,width-2)]);
 }
}
function crescent(c,x,y,sign){
 c.save();c.translate(x,y);c.scale(sign,1);
 cut(c,bone[0],[[8,-18],[2,-10],[-1,-3],[1,8],[8,17],[-2,14],[-10,6],[-11,-5],[-5,-13]]);
 cut(c,bone[3],[[5,-16],[-2,-7],[-2,3],[4,14],[-5,10],[-9,4],[-9,-5],[-4,-12]]);
 cut(c,bone[4],[[4,-15],[-3,-5],[-3,5],[3,13],[-5,8],[-8,0],[-6,-8]]);
 line(c,bone[5],[[-9,0],[-7,-8],[1,-14]]);c.restore();
}
export function spiritWell(c){
 const {x,y}=font;
 oval(c,x+1,y+6,49,35,'#0a091b88');
 oval(c,x,y+3,45,33,s[0]);oval(c,x,y-2,44,33,s[1]);
 stoneRing(c,x,y-4,32,24,13,24);
 oval(c,x,y-4,31,23,jade[0]);
 witchMist(c,x,y-4,30,22);glow(c,x,y-5,64,'#44ec7142',.8);
 for(const sign of [-1,1]){
  crescent(c,x+sign*44,y-4,-sign);
  gem(c,x,y-4+sign*32,7);
 }
}
export function mirror(c){
 const y=halls[2]-196;
 for(let j=0;j<5;j++){
  const w=70-j*5;
  relief(c,axis-w,y+29-j*7,w*2,8,s,4);
  for(let u=13+j%2*9;u<2*w-3;u+=24)box(c,axis-w+u,y+30-j*7,1,5,s[1]);
 }
 oval(c,axis,y-39,52,49,s[0]);
 stoneRing(c,axis,y-39,38,36,15,28);
 oval(c,axis,y-39,37,35,jade[0]);witchMist(c,axis,y-39,35,33);
 glow(c,axis,y-39,77,'#54ff6b43');glow(c,axis,y+6,68,'#5ef48540',.74);
 for(const side of [-1,1]){
  hanging(c,axis+side*56,y-50,side);
  tusk(c,axis+side*49,y+4,-side);
  vigil(c,axis+side*59,y+10);
  vigil(c,axis+side*41,y+16);
  skull(c,axis+side*31,y+9);
 }
 gem(c,axis,y-83,9);
}
export function threshold(c,x=axis,y=door.y+75){
 c.save();c.translate(x,y);
 // The lintel projects south of the walkable sill, leaving the arriving
 // player visible. The paired panels face the camera, as at the shrine.
 oval(c,0,-5,73,14,'#060917c8');
 for(let i=0;i<5;i++){
  const w=60-i*4;
  relief(c,-w,-i*4,w*2,6,s,4);
 }
 cut(c,s[0],[[-43,-16],[-43,-51],[-38,-68],[-24,-81],[0,-88],[24,-81],[38,-68],[43,-51],[43,-16]]);
 stoneRing(c,0,-49,29,27,13,24);
 for(let dx=-29;dx<=29;dx++){
  const top=-49-Math.floor(Math.sqrt(29**2-dx**2)*.9);
  box(c,dx,top,1,-16-top,s[1]);
  if(dx%7)box(c,dx,top+2,1,-20-top,s[2]);
  if(dx%7===1||dx%7===-6)box(c,dx,top+4,1,-24-top,s[3]);
 }
 for(const sign of [-1,1]){
  relief(c,sign*35-6,-48,13,32);
  for(const b of [-43,-26]){
   relief(c,sign>0?4:-28,b,24,5,brass,2);
   for(const d of [8,23])box(c,sign*d,b+1,2,2,brass[4]);
  }
  hanging(c,sign*58,-54,sign);tusk(c,sign*50,-10,-sign);
  vigil(c,sign*35,-12);vigil(c,sign*62,-5);
  line(c,brass[4],[[sign*4,-38],[sign*18,-55],[sign*10,-51],[sign*5,-57]],2);
 }
 box(c,-1,-73,3,56,s[0]);box(c,0,-70,1,50,jade[3]);
 gem(c,0,-43,10);skull(c,0,-72);
 glow(c,0,-42,21,'#42ea8c40');c.restore();
}

// The Reedwatch entrance is smaller than the interior gate. Keep the same
// carved ring, paired gold ribs, bronze keystone and green light on the sill.
let opening;
export function shrineEntrance(c,x,y){
 if(!opening){
  opening=document.createElement('canvas');opening.width=100;opening.height=96;
  const pen=opening.getContext('2d');pen.translate(50,75);
  oval(pen,0,-31,27,26,s[0]);stoneRing(pen,0,-31,17,16,10,18);
  box(pen,-18,-31,37,31,s[0]);oval(pen,0,-31,17,16,s[0]);
  for(let i=0;i<4;i++)relief(pen,-18,-i*4,37,5,s,3-i%2);
  for(const side of [-1,1]){
   for(let j=0;j<3;j++)relief(pen,side*22-5,-31+j*10,11,11,s,3);
   box(pen,side*17,-30,1,28,brass[4]);
   line(pen,brass[4],[[side*17,-30],[side*15,-37],[side*10,-43],[side*5,-46]]);
   gem(pen,side*22,-25,5);vigil(pen,side*27,0);
  }
  gem(pen,0,-51,8);glow(pen,0,-19,28,'#4deda359');
  for(const [u,v] of [[-11,-16],[6,-29],[12,-21],[-7,-33],[1,-18],[-4,-24]])box(pen,u,v,1,2,jade[5]);
 }
 c.drawImage(opening,x-50,y-75);
}
