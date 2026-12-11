import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const cedar=['#302b26','#4c3a2d','#68513d','#8b6949','#b18a60','#cda875'];
const slate=['#2c3835','#40504a','#57665a','#69766a','#8a927c'];
const granite=['#464d46','#686c5d','#838372','#a29b82','#bcb091'];
const moss=['#445544','#59634e','#70805b'];
const amber=['#5d4936','#936c44','#d09f5a','#efcb83','#ffe4a7'];
const poly=(c,p,fill)=>pixelPolygon(c,p.map(([x,y])=>({x,y})),fill);
const line=(c,[x,y],[a,b],color,w=1)=>pixelLine(c,{x,y},{x:a,y:b},color,w);
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const hash=(x,y)=>{
 let n=Math.imul(x+27,61529)^Math.imul(y+71,58787);
 n=Math.imul(n^(n>>>11),744827);
 return ((n^(n>>>15))>>>0)/4294967296;
};

function shadow(c,x,y,rx,ry,alpha='#263c2f51'){
 poly(c,[[x-rx,y],[x-rx*.75,y-ry],[x+rx*.36,y-ry],[x+rx,y-ry*.21],[x+rx*.85,y+ry*.63],
  [x+rx*.22,y+ry],[x-rx*.75,y+ry*.72]],alpha);
}

function makeRaster(w,h,x,y,draw){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const pen=canvas.getContext('2d');pen.translate(x,y);draw(pen);return canvas;
}

function forecourt(c){
 shadow(c,6,19,103,49,'#43594555');shadow(c,20,15,69,35,'#645f4b52');
 for(let n=0;n<138;n++){
  const x=(hash(n,3)-.48)*186,y=12+(hash(n,13)-.43)*81;
  if((x/98)**2+((y-19)/53)**2>.94)continue;
  const ground=n%7===0?granite[3]:n%5===0?moss[1]:n%2?granite[1]:granite[2];
  rect(c,x,y,2+n%6,1+(n%9===0),ground);
  if(n%23===0){rect(c,x,y-1,4,2,granite[4]);rect(c,x+4,y+1,3,1,granite[0]);}
 }
 for(const [x,y] of [[-77,20],[-64,37],[46,59],[78,23],[91,10],[-82,47]]){
  shadow(c,x,y,8,2,'#2e433d55');
  line(c,[x,y],[x-4,y-5],moss[1],2);line(c,[x,y],[x+2,y-7],moss[2],2);line(c,[x+1,y],[x+6,y-3],moss[0],2);
 }
}

function beam(c,a,b,w){
 line(c,a,b,cedar[0],w+2);line(c,a,b,cedar[2],w);
 line(c,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],cedar[4],Math.max(1,w*.23));
}

function ironWork(c,x,y,w,h){
 rect(c,x,y,w,h,'#333934');rect(c,x+1,y,w-2,1,'#7a7b67');
 rect(c,x+2,y+Math.floor(h/2),1,1,'#c6ab79');rect(c,x+w-3,y+Math.floor(h/2),1,1,'#a58f6a');
}

function roof(c){
 const rim=[[-51,-57],[-38,-80],[-24,-88],[26,-88],[42,-71],[53,-57],[42,-51],[-49,-53]];
 poly(c,rim,cedar[0]);
 poly(c,[[-49,-59],[-32,-82],[-20,-86],[25,-86],[39,-67],[48,-58]],slate[2]);
 poly(c,[[-32,-81],[-22,-87],[24,-87],[27,-82]],slate[3]);
 poly(c,[[28,-85],[38,-72],[51,-57],[42,-53],[36,-63],[26,-79]],slate[1]);
 for(let row=0;row<5;row++){
  const y=-83+row*5,l=-29-row*4,r=28+row*4;
  for(let n=0;n<8;n++){
   const x=l+((row+n*3)%4)+n*11;
   if(x+6>r)continue;
   rect(c,x,y,9+row%3,1,slate[1]);rect(c,x+1,y+1,1,3,slate[0]);
   if((n+row)%3!==0)rect(c,x+2,y-1,5+(n%2),1,slate[4]);
  }
 }
 for(const [x,y,w] of [[-35,-70,14],[-43,-62,11],[10,-66,12],[26,-58,9]]){
  rect(c,x,y,w,2,moss[0]);rect(c,x+1,y,w*.6,1,moss[2]);
 }
 beam(c,[-48,-56],[47,-56],4);beam(c,[-35,-80],[28,-81],4);
 for(const x of [-38,-19,0,22,43]){rect(c,x-2,-57,4,5,cedar[3]);rect(c,x-2,-56,3,1,cedar[5]);}
}

function downBay(c){
 shadow(c,6,-14,54,22);
 poly(c,[[-41,-45],[39,-49],[42,-8],[34,4],[-40,2]],cedar[1]);
 poly(c,[[-39,-41],[35,-43],[39,-9],[33,0],[-37,-1]],'#847052');
 for(let n=0;n<54;n++){
  const x=(hash(n,2)-.5)*76,y=-3-hash(n,7)*38;
  const tint=n%4===0?amber[2]:n%2?cedar[2]:'#ab8b5b';
  line(c,[x,y],[x+1+(n%5),y-(n%3)],tint);
 }
 rect(c,-40,-62,80,22,cedar[0]);rect(c,-39,-61,77,18,cedar[2]);
 for(let x=-38;x<37;x+=6){rect(c,x,-59,1,15,cedar[1]);rect(c,x+1,-57,2,13,cedar[3]);}
 rect(c,-40,-46,80,4,cedar[1]);rect(c,-40,-48,80,2,cedar[3]);
 for(const [x,s] of [[-40,1],[37,-1]]){
  beam(c,[x,-55],[x,0],6);beam(c,[x,-36],[x+s*13,-54],4);
  rect(c,x-4,-4,8,6,granite[1]);rect(c,x-3,-4,6,1,granite[4]);
  ironWork(c,x-3,-32,6,5);
 }
 roof(c);
 rect(c,28,-67,16,18,cedar[0]);rect(c,29,-65,13,15,cedar[1]);
 for(let i=0;i<11;i++)line(c,[29+hash(i,6)*12,-55],[29+hash(i,12)*13,-62-i%3],amber[(i%3)+1]);
 beam(c,[26,-51],[45,-51],3);
 line(c,[40,-43],[49,-43],slate[1],2);line(c,[49,-43],[49,-35],slate[2],2);
 poly(c,[[43,-36],[54,-36],[54,-24],[49,-20],[43,-24]],slate[0]);
 const shoe=[[45,-33],[46,-27],[49,-26],[52,-28],[52,-32]];
 for(let i=1;i<shoe.length;i++)line(c,shoe[i-1],shoe[i],granite[4],2);
 rect(c,29,-33,12,3,cedar[3]);rect(c,31,-31,2,9,cedar[1]);rect(c,34,-31,2,8,cedar[1]);
 rect(c,37,-30,5,9,'#b3a486');rect(c,37,-25,5,1,'#8f625b');
}

function joineryGate(c,open){
 for(const [x,w] of [[-43,24],[19,25]]){
  rect(c,x,-15,w,18,cedar[0]);rect(c,x+1,-14,w-2,14,cedar[2]);
  for(let at=x+3;at<x+w-1;at+=5){rect(c,at,-13,1,13,cedar[1]);rect(c,at+1,-12,1,10,cedar[3]);}
  rect(c,x,-14,w,3,cedar[3]);rect(c,x+1,-14,w-2,1,cedar[5]);rect(c,x,-2,w,3,cedar[1]);
 }
 for(const x of [-20,18]){
  rect(c,x-2,-20,5,23,cedar[0]);rect(c,x-1,-19,3,18,cedar[3]);rect(c,x-1,-21,3,2,cedar[5]);
  ironWork(c,x-3,-12,7,4);
 }
 const end=open?-11:17;
 for(const y of [-13,-5,0]){beam(c,[-18,y],[end,y+(open?3:0)],y===-13?3:2);}
 for(let x=-16;x<end;x+=6)beam(c,[x,-12],[x,-1],2);
 if(!open){ironWork(c,3,-11,12,4);rect(c,12,-12,3,5,amber[2]);}
}

const building=new Map();
export function drawGreyhavenStableSite(c,open,foreground,time){
 const key=foreground?(open?'opened':'closed'):'bay';
 let sprite=building.get(key);
 if(!sprite){
  sprite=makeRaster(226,181,108,105,pen=>{
   if(foreground)joineryGate(pen,open);
   else {forecourt(pen);downBay(pen);}
  });
  building.set(key,sprite);
 }
 c.save();c.translate(17964,2238);c.imageSmoothingEnabled=false;c.drawImage(sprite,-108,-105);
 if(!foreground){
  const x=-36,y=-34,light=c.createRadialGradient(x,y,1,x,y,17);
  light.addColorStop(0,'#d29f6058');light.addColorStop(1,'#d29f6000');
  rect(c,x-17,y-17,34,34,light);
  rect(c,x-3,y-4,6,8,slate[0]);rect(c,x-2,y-3,4,5,amber[2]);
  rect(c,x-1,y-3,2,4,Math.sin(time*7)>.1?amber[4]:amber[3]);rect(c,x-4,y-4,8,1,slate[1]);
 }
 c.restore();
}

function trough(c,time,full){
 shadow(c,0,-1,22,7);
 poly(c,[[-19,-6],[-14,-14],[16,-14],[21,-7],[18,3],[-17,4]],granite[0]);
 poly(c,[[-17,-7],[-12,-14],[13,-13],[17,-7],[14,3],[-16,3]],granite[2]);
 poly(c,[[-17,-8],[-12,-14],[13,-14],[18,-8],[15,-3],[-15,-3]],granite[4]);
 poly(c,[[-12,-9],[-9,-12],[11,-12],[15,-8],[12,-5],[-11,-5]],full?'#5e918f':'#4c635f');
 rect(c,-16,-1,32,1,granite[1]);rect(c,-6,-3,1,6,granite[1]);rect(c,8,-3,1,5,granite[1]);
 beam(c,[-15,-7],[-15,-22],3);line(c,[-15,-20],[-7,-18],slate[1],2);
 if(full){
  for(let i=0;i<5;i++)rect(c,-7,-18+((time*19+i*2)%10),1,2,'#9bc3b2');
  rect(c,-9+Math.sin(time*4)*2,-7,8,1,'#b5cdb5');
 }
}

function bales(c,full){
 shadow(c,1,-1,24,8);
 for(const [x,y,i] of [[-15,-10,0],[2,-8,1],[-7,-19,2]]){
  const face=full?'#b59959':'#9a7f4e';
  poly(c,[[x-2,y+10],[x-2,y],[x+3,y-4],[x+16,y-4],[x+20,y],[x+18,y+10]],cedar[1]);
  poly(c,[[x,y],[x+16,y],[x+17,y+9],[x,y+9]],face);
  poly(c,[[x,y-1],[x+4,y-4],[x+14,y-4],[x+17,y-1]],'#dec18a');
  for(let n=0;n<17;n++)rect(c,x+hash(n,i)*14,y+hash(n,i+7)*8,2,1,n%3?'#c5a873':'#8e6f46');
  for(const band of [3,11]){rect(c,x+band,y-3,1,12,cedar[1]);rect(c,x+band+1,y-3,1,11,'#c9af7b');}
 }
}

export function drawCraftStableChore(c,kind,time,active,full){
 if(kind==='trough'){trough(c,time,full);return true;}
 if(kind==='hay'){bales(c,full);return true;}
 if(kind!=='lantern')return false;
 shadow(c,0,0,9,3);beam(c,[-5,1],[-5,-21],3);beam(c,[-5,-22],[6,-22],2);
 rect(c,3,-22,1,5,slate[1]);rect(c,0,-19,8,12,cedar[0]);rect(c,1,-17,6,7,active?amber[2]:amber[1]);
 rect(c,3,-17,2,6,active&&Math.sin(time*6)>-.3?amber[4]:amber[2]);rect(c,-1,-8,10,2,slate[1]);
 return true;
}
