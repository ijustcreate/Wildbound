import {drawForestTree} from './forest-tree-art.mjs';
import {drawBiomeTile} from './biome-art.mjs';
import {drawChristmasGift,drawChristmasTree} from './holiday-decor.mjs';
import {drawIceProp} from './ice-world.mjs';
import {drawNativeSnow} from './native-ice-art.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawWinterFixture} from './winter-night.mjs';
import {HOLIDAY_BOX as townBounds} from './holiday-size.mjs';
import {CHRISTMAS_YARD_PROPS} from './christmas-town-layout.mjs';

export {CHRISTMAS_BUILDINGS,CHRISTMAS_YARD_PROPS} from './christmas-town-layout.mjs';

const wood=['#39363e','#53444a','#795846','#a77b59','#ceaa78'];
const steel=['#344956','#526a78','#72919d','#9fb9c6','#d6e6e9','#eff6f4'];
const snow=['#9bb9cb','#b7d0db','#d7e8eb','#e9f3f1','#f7fbf6'];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,x,y,bx,by,color,w=1)=>pixelLine(c,{x:x+.5,y:y+.5},{x:bx+.5,y:by+.5},color,w);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

const roads=[
 {w:20,points:[[7900,5320],[7903,5260],[7898,5197],[7900,5140],[7899,5107],[7905,5058],[7859,5013],[7835,4947],[7800,4944],[7789,4855],[7705,4836],[7705,4802]]},
 {w:18,points:[[7700,5068],[7700,5113],[7812,5113],[7850,5123],[7900,5140],[7960,5130],[8000,5112],[8080,5112],[8080,5072]]},
 {w:13,points:[[7812,5113],[7845,5014],[7900,4940],[7900,4902]]},
 {w:11,points:[[7900,4910],[7850,4917],[7800,4944]]},
 {w:13,points:[[7900,4940],[7984,4939],[8027,4936],[8089,4953],[8179,4945]]},
 {w:12,points:[[8183,4940],[8189,5003],[8191,5068],[8151,5120],[8080,5112]]},
];

const iceCenter={x:8101,y:4847,rx:109,ry:78};
const pondDistance=(x,y)=>{
 const dx=(x-iceCenter.x)/iceCenter.rx,dy=(y-iceCenter.y)/iceCenter.ry;
 return dx*dx+dy*dy-(.94+Math.sin(x*.051+y*.031)*.10+Math.cos(y*.093)*.07);
};
const isPond=(x,y)=>pondDistance(x,y)<0;
const chunk=32;
const iceBiome={generatedEnvironment:'ice',seed:52};
let groundRaster;

function roadDistance(x,y,path){
 let d=Infinity;
 for(let i=1;i<path.length;i++){
  const [ax,ay]=path[i-1],[bx,by]=path[i],dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  d=Math.min(d,(x-ax-dx*t)**2+(y-ay-dy*t)**2);
 }
 return Math.sqrt(d);
}

function stampSnow(c,x,y,n){
 const colors=['#e4f0ef','#dee9e9','#bed2d9','#cbdde0'];
 rect(c,x,y,3+n%7,2,colors[n%colors.length]);
 if(n%4===0)rect(c,x+2,y-1,3+n%4,1,'#f3f9f5');
}

function frozenPond(c){
 const {x,y,rx,ry}=iceCenter,step=3;
 const l=x-rx-14,r=x+rx+15,t=y-ry-14,b=y+ry+15;
 c.save();c.beginPath();
 for(let py=t;py<b;py+=step){
  let start=null;
  for(let px=l;px<=r;px+=step){
   const inside=px<r&&isPond(px,py);
   if(inside&&start===null)start=px;
   if(!inside&&start!==null){c.rect(start,py,px-start,step);start=null;}
  }
 }
 c.clip();
 for(let py=Math.floor(t/chunk)*chunk;py<b;py+=chunk)for(let px=Math.floor(l/chunk)*chunk;px<r;px+=chunk){
  drawBiomeTile(c,iceBiome,'ice',px,py);
 }
 c.restore();
 // Paint the native shelf's snow and glacial grays along the local bank,
 // using continuous shore distance so its contours do not snap to tiles.
 for(let py=t;py<b;py+=step)for(let px=l;px<r;px+=step){
  const distance=pondDistance(px,py),wind=Math.sin(px*.27+py*.42)*.032;
  if(distance<-.16||distance>.097)continue;
  const color=distance<-.11?'#6c9db1':distance<-.075+wind?'#8bb1c3':distance<-.025+wind?'#afcbd6':
   distance<.026+wind?'#e5eff0':distance<.056+wind?'#d0e2e7':'#d7e8eb80';
  rect(c,px,py,step,step,color);
 }
}

function paintSnowfield(c){
 const {left,top,right,bottom}=townBounds;
 c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
 for(let y=Math.floor(top/chunk)*chunk;y<bottom;y+=chunk)for(let x=Math.floor(left/chunk)*chunk;x<right;x+=chunk){
  drawNativeSnow(c,x,y,x,y);
 }
 frozenPond(c);
 for(let y=top+6;y<bottom;y+=3)for(let x=left+4;x<right;x+=3){
  const road=Math.min(...roads.map(path=>roadDistance(x,y,path.points)-path.w/2));
  const rough=Math.sin(x*.63+y*.21)*1.7+Math.sin(y*.29-x*.17)*1.1;
  if(road>rough+4)continue;
  const ink=road>rough-1?'#ecf4f1':road>rough-4?'#b3c6cc':road>rough-6?'#a5b9be':'#aebfc2';
  rect(c,x,y,3,3,ink);
 }
 for(let y=top+11;y<bottom;y+=11)for(let x=left+11+(y%2)*9;x<right;x+=19){
  const n=(Math.imul(x,69069)^Math.imul(y,1103515245))>>>0;
  const road=Math.min(...roads.map(path=>roadDistance(x,y,path.points)-path.w/2));
  if(road<-4){
   const width=5+n%8;
   rect(c,x,y,width,3,n%2?'#b8c8c8':'#a2b6ba');
   rect(c,x+1,y-1,width-2,1,'#cbd7d4');
   if(n%5===0)rect(c,x,y+3,width,1,'#819da947');
  }else if(n%8===0&&!isPond(x,y))stampSnow(c,x,y,n);
 }
 c.restore();
}

export function drawChristmasGround(c,bounds,time){
 const {left,top,right,bottom}=townBounds;
 rect(c,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,'#476270');
 if(typeof OffscreenCanvas==='function'){
  if(!groundRaster){
   groundRaster=new OffscreenCanvas(right-left,bottom-top);
   const pen=groundRaster.getContext('2d');pen.translate(-left,-top);paintSnowfield(pen);
  }
  c.imageSmoothingEnabled=false;c.drawImage(groundRaster,left,top);
 }else paintSnowfield(c);
 for(const p of CHRISTMAS_YARD_PROPS){
  if(p.kind!=='winter_lantern'&&p.kind!=='town-tree')continue;
  if(p.x+36<bounds.left||p.x-36>bounds.right||p.y+21<bounds.top||p.y-21>bounds.bottom)continue;
  const light=Math.sin(time*4+p.x*.1)>.5?'#f5d79a37':'#efd09e25';
  poly(c,[[p.x-29,p.y-4],[p.x-19,p.y-12],[p.x+14,p.y-15],[p.x+29,p.y-7],[p.x+25,p.y+6],[p.x+10,p.y+12],[p.x-20,p.y+10]],light);
 }
}

const ledge=(c,x,y,w)=>{
 rect(c,x-w/2,y,w,3,steel[2]);rect(c,x-w/2+1,y,w-3,1,snow[3]);
};
function arch(c,x,y,w,h,color){
 const r=w/2;
 poly(c,[[x-r,y],[x-r,y-h*.55],[x-r*.67,y-h*.86],[x-r*.32,y-h],[x+r*.32,y-h],
  [x+r*.67,y-h*.86],[x+r,y-h*.55],[x+r,y]],color);
}
function glass(c,x,y,w,h){
 arch(c,x,y,w+6,h+5,wood[0]);arch(c,x,y-1,w+2,h+1,wood[4]);arch(c,x,y-2,w-2,h-4,'#ca9a60');
 arch(c,x-1,y-4,w-6,h-9,'#efbe7c');rect(c,x-w*.30,y-h*.6,2,h*.42,'#ffe5ab');
 rect(c,x-1,y-h+3,2,h-3,wood[1]);rect(c,x-w*.40,y-h*.42,w*.80,2,wood[2]);ledge(c,x,y,w+9);
}
function roof(c,b,back){
 const eave=back+9,peak=back-50,l=[-b.w/2-10,eave],r=[b.w/2+12,eave-3],tip=[b.gable,peak],ridge=[b.gable+43,peak-7];
 poly(c,[[l[0]-2,l[1]+4],tip,ridge,[r[0]+2,r[1]+6]],wood[0]);
 const r2=[r[0],r[1]-6];
 poly(c,[l,tip,ridge,r2,r],b.roof);poly(c,[ridge,[r[0]+3,r[1]-15],r2,r],steel[0]);
 for(let i=1;i<=5;i++){
  const t=i/6,from=mix(tip,l,t),to=mix(ridge,r,t);
  line(c,from[0]+3,from[1],to[0]-3,to[1],wood[1]);
  for(let x=from[0]+6+i%2*5;x<to[0]-4;x+=12){
   const y=from[1]+(x-from[0])*(to[1]-from[1])/(to[0]-from[0]);
   rect(c,x,y-4,1,4,steel[0]);rect(c,x+1,y-1,5,1,steel[2]);
  }
 }
 const skirt=[l,tip,ridge,r2,[r[0]-7,r[1]-5],[r[0]-17,r[1]-12],[r[0]-31,r[1]-7],
  [20,eave-14],[9,eave-9],[-4,eave-14],[-19,eave-8],[-31,eave-12],[-42,eave-7],[l[0]+7,eave-4]];
 poly(c,skirt,snow[0]);
 const drift=[l,tip,ridge,[r[0]-8,r[1]-9],[r[0]-18,r[1]-15],[r[0]-31,r[1]-11],[20,eave-17],
  [8,eave-12],[-4,eave-18],[-19,eave-11],[-32,eave-15],[-44,eave-10],[l[0]+9,eave-7]];
 poly(c,drift,snow[2]);poly(c,[tip,ridge,[b.gable+27,peak+15],[b.gable+6,peak+19],[l[0]+12,eave-9]],snow[3]);
 for(const [x,y,w] of [[b.gable-11,peak+17,11],[b.gable+8,peak+12,12],[b.gable+23,peak+24,16],[b.gable-16,eave-13,13]]){
  rect(c,x,y,w,2,snow[1]);rect(c,x+2,y-1,w-5,1,snow[3]);
 }
 line(c,l[0]+2,eave+2,r[0],eave-1,wood[0],3);line(c,l[0]+4,eave,r[0]-14,eave-2,steel[2]);
 const cx=b.chimney,cy=peak+(Math.abs(cx-b.gable)>50?8:2);
 poly(c,[[cx,cy],[cx+17,cy-4],[cx+16,cy+23],[cx+1,cy+27]],steel[0]);
 rect(c,cx+2,cy,10,26,'#7f7774');rect(c,cx+2,cy,2,23,'#ad9283');
 for(let y=cy+4;y<cy+24;y+=5){rect(c,cx+2,y,11,1,'#645d61');rect(c,cx+5+y%3,y-4,1,4,'#645d61');}
 rect(c,cx-2,cy-4,19,5,steel[2]);rect(c,cx-3,cy-5,18,2,snow[3]);
 for(const [x,n] of [[l[0]+9,5],[l[0]+18,3],[r[0]-13,7],[r[0]-21,4]]){
  rect(c,x,eave,2,n,steel[3]);rect(c,x,eave,1,n-1,snow[3]);
 }
}

function wreath(c,x,y){
 poly(c,[[x-6,y-2],[x-4,y-7],[x+3,y-7],[x+6,y-4],[x+6,y+2],[x+3,y+5],[x-4,y+4]],'#3c635a');
 poly(c,[[x-5,y-2],[x-3,y-6],[x+1,y-6],[x+4,y-2],[x+3,y+3],[x-3,y+3]],'#7a9770');
 rect(c,x-2,y-3,4,4,wood[2]);rect(c,x-3,y+2,7,2,'#b85f64');rect(c,x,y+4,1,4,'#cb7272');
}
function stoop(c,front,lit){
 poly(c,[[-21,front-3],[18,front-3],[21,front+7],[-22,front+7]],steel[1]);
 rect(c,-19,front,38,3,steel[3]);rect(c,-20,front+3,40,1,snow[4]);
 rect(c,-23,front+6,46,2,steel[2]);rect(c,-19,front+6,38,1,snow[2]);
 if(lit)poly(c,[[-12,front],[13,front],[25,front+16],[18,front+23],[-27,front+22]],'#ffd27d63');
}

export function drawChristmasBuilding(c,b,time,carolStopId){
 const front=b.h/2,back=-b.h/2,half=b.w/2,lit=b.id===carolStopId;
 c.save();c.translate(b.x,b.y);
 poly(c,[[-half-11,front-6],[half+10,front-7],[half+23,front+2],[half+15,front+9],[-half-6,front+10]],'#466b7c58');
 poly(c,[[-half,back],[half,back],[half+9,back-8],[half+10,front-9],[half,front+1],[-half,front+1]],wood[0]);
 rect(c,-half+1,back+1,b.w-1,b.h-1,b.wall);
 poly(c,[[half,back],[half+9,back-8],[half+9,front-9],[half,front]],wood[1]);
 for(let y=back+7,row=0;y<front-5;y+=6,row++){
  rect(c,-half+1,y,b.w-2,1,wood[1]);rect(c,-half+4+row%3*11,y+1,12+row%5,1,b.accent);
  rect(c,half-35-row%3*7,y+1,12+row%4,1,'#ded2b733');
 }
 for(const x of [-half+2,-20,17,half-7]){
  rect(c,x,back+4,5,b.h-5,wood[0]);rect(c,x+1,back+7,3,b.h-9,wood[2]);rect(c,x+1,back+8,1,b.h-15,wood[4]);
 }
 rect(c,-half,front-7,b.w,7,steel[1]);rect(c,-half,front-8,b.w,1,steel[3]);
 glass(c,-half*.63,front-12,23,29);glass(c,half*.62,front-13,23,28);roof(c,b,back);
 const plaque=b.sign,signWidth=pixelChatTextWidth(plaque)+10;
 rect(c,-signWidth/2-2,front-51,signWidth+4,12,wood[0]);rect(c,-signWidth/2,front-50,signWidth,9,b.accent);
 rect(c,-signWidth/2+1,front-50,signWidth-2,1,wood[4]);drawPixelChatText(c,plaque,-pixelChatTextWidth(plaque)/2,front-48,'#fff0bb');
 arch(c,0,front,33,39,wood[0]);arch(c,0,front-1,27,36,wood[4]);arch(c,0,front-2,22,32,lit?'#e6a764':wood[2]);
 if(lit){
  poly(c,[[-11,front-2],[-11,front-28],[-6,front-32],[-6,front-5]],wood[2]);
  rect(c,-5,front-27,13,24,'#f6cd86');rect(c,-1,front-20,6,18,'#c4885a');
 }else{
  for(const x of [-7,-3,4,8])rect(c,x,front-28,1,26,wood[1]);
  wreath(c,0,front-20);rect(c,7,front-12,2,3,'#e7bf84');
 }
 stoop(c,front,lit);
 for(const side of [-1,1]){
  rect(c,side*20-1,front-29,2,8,wood[0]);rect(c,side*20-4,front-23,8,8,wood[0]);
  rect(c,side*20-2,front-22,4,5,lit||Math.sin(time*5+side)>.3?'#ffecae':'#e5ae6e');
  ledge(c,side*(half-10),front+1,18);
 }
 c.restore();
}

function snowball(c,x,y,r){
 poly(c,[[x-r,y-r*.33],[x-r*.77,y-r*.76],[x-r*.32,y-r],[x+r*.36,y-r],[x+r*.78,y-r*.72],[x+r,y-r*.24],
  [x+r*.79,y+r*.25],[x+r*.46,y+r*.49],[x-r*.51,y+r*.47],[x-r*.86,y+r*.27]],snow[0]);
 poly(c,[[x-r*.87,y-r*.30],[x-r*.64,y-r*.73],[x-r*.30,y-r*.90],[x+r*.28,y-r*.90],[x+r*.68,y-r*.63],[x+r*.80,y-r*.28],
  [x+r*.61,y+r*.20],[x+r*.29,y+r*.32],[x-r*.48,y+r*.31],[x-r*.73,y+r*.13]],snow[2]);
 poly(c,[[x-r*.70,y-r*.35],[x-r*.55,y-r*.66],[x-r*.24,y-r*.82],[x+r*.26,y-r*.83],[x+r*.48,y-r*.63],
  [x+r*.12,y-r*.47],[x-r*.25,y-r*.50],[x-r*.48,y-r*.22]],snow[4]);
}

function snowman(c,p){
 const scarf={pine:['#3e6255','#658f70'],berry:['#7d4a5c','#b9606b'],oat:['#a66d42','#d29b53']}[p.variant];
 c.save();c.translate(p.x,p.y);c.scale(p.size/42,p.size/42);
 poly(c,[[-17,0],[-12,-6],[7,-7],[18,-5],[21,1],[14,5],[-12,5]],'#6d9bae75');
 line(c,-8,-17,-20,-29,wood[1],2);line(c,-17,-26,-18,-34,wood[1]);line(c,-18,-27,-24,-28,wood[2]);
 line(c,8,-16,17,-25,wood[1],2);line(c,15,-23,17,-31,wood[2]);line(c,16,-24,21,-25,wood[1]);
 snowball(c,0,-4,13);snowball(c,0,-15,10);snowball(c,-1,-28,8);
 rect(c,-8,-23,17,4,scarf[0]);rect(c,-8,-23,15,2,scarf[1]);rect(c,3,-21,5,10,scarf[0]);
 rect(c,4,-20,3,8,scarf[1]);rect(c,3,-12,5,1,snow[0]);
 rect(c,-4,-31,2,2,wood[1]);rect(c,2,-31,2,2,wood[1]);poly(c,[[-1,-30],[7,-28],[-1,-26]],'#cd844b');
 for(const y of [-15,-9,-4])rect(c,-1,y,2,2,steel[1]);
 if(p.variant==='pine'){
  rect(c,-11,-35,19,3,wood[0]);rect(c,-7,-43,12,10,wood[0]);rect(c,-6,-43,10,2,snow[2]);rect(c,-7,-37,12,2,scarf[1]);
 }else{
  poly(c,[[-10,-34],[-6,-41],[0,-42],[6,-38],[7,-34]],scarf[0]);rect(c,-8,-36,12,3,scarf[1]);rect(c,5,-42,4,4,snow[4]);
 }
 c.restore();
}

export function drawChristmasYardProp(c,p,time){
 switch(p.kind){
 case 'snow_tree':
  drawForestTree(c,{...p,y:p.y-p.size*.35,rootY:p.y,treeType:'pine',season:'winter',seed:p.x+p.y},time,{generatedEnvironment:'ice'});
  break;
 case 'winter_lantern':
  drawWinterFixture(c,{...p,id:p.index%2===0?'winter:lantern:0':p.id,y:p.y-p.size*.19},time+p.x*.02);
  break;
 case 'snowman':snowman(c,p);break;
 case 'town-tree':drawChristmasTree(c,{x:p.x-22,y:p.y-28,w:44,h:28});break;
 case 'presents':
  drawChristmasGift(c,{x:p.x-12,y:p.y-7,w:15,h:8});drawChristmasGift(c,{x:p.x+3,y:p.y-10,w:13,h:8});
  break;
 default:drawIceProp(c,{...p,y:p.y-p.size*.19},time);
 }
}
