import {drawCastleMaterial} from './wild-castle-interior-art.mjs';
import {drawCastleStack} from './wild-castle-stack.mjs';

const tau=Math.PI*2;
const walnut=['#221a23','#332532','#563440','#795044','#a46f50','#c79361'];
const brass=['#382734','#66423a','#96664b','#c49658','#f3c879'];
const fabric=[['#2e2033','#512837','#793544','#a8505e','#c17875'],
 ['#242135','#3a2d49','#5e426b','#855f8a','#a681a3'],['#242338','#343754','#4f5273','#706f9d','#9792b7']];
const mortar=['#292431','#3c3340','#554349','#71545b','#93726c'];
const backdrop=new WeakMap();
const edge=(c,color,x,y,w,h)=>{
 if(w<=0||h<=0)return;
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
};
const rand=(x,y)=>((Math.imul(x+11,19349663)^Math.imul(y+17,83492791))>>>0)%32768/32768;
const visible=(view,x,y,rx,top,bottom)=>!view||x+rx>=view.left&&x-rx<=view.right&&y+bottom>=view.top&&y-top<=view.bottom;

function trace(c,points){
 c.beginPath();
 for(const [i,{x,y}] of points.entries())if(i)c.lineTo(x,y);else c.moveTo(x,y);
 c.closePath();
}

function line(c,color,ax,ay,bx,by,size=1){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(by-ay))));
 for(let i=0;i<=n;i++)edge(c,color,ax+(bx-ax)*i/n,ay+(by-ay)*i/n,size,size);
}

// Scanline ellipses keep an integer pixel boundary at gameplay zoom.
function oval(c,color,x,y,rx,ry){
 for(let row=-ry;row<=ry;row++){
  const span=Math.round(rx*Math.sqrt(Math.max(0,1-(row/ry)**2)));
  edge(c,color,x-span,y+row,span*2+1,1);
 }
}

function ring(c,color,x,y,rx,ry){
 const n=Math.ceil(rx*tau);
 for(let i=0;i<n;i++){
  const a=i/n*tau;
  edge(c,color,x+Math.cos(a)*rx,y+Math.sin(a)*ry,1,1);
 }
}

function diamond(c,x,y,r,base,light){
 for(let i=-r;i<=r;i++){
  const w=r-Math.abs(i);edge(c,base,x-w,y+i,w*2+1,1);
  if(light&&i<=0)edge(c,light,x-w,y+i,1,1);
 }
}

const aisleRunner={x:280,y:246,w:76,h:174};
function rug(c,x,y,w,h,palette,medallionWidth=Math.min(27,w*.21)){
 const [shadow,body,trim,light]=palette;
 const left=x-w/2,top=y-h/2;
 edge(c,'#120f1f88',left-2,top+3,w+6,h+4);
 edge(c,shadow,left,top,w,h);
 edge(c,trim,left+3,top+3,w-6,h-6);
 edge(c,shadow,left+4,top+4,w-8,h-8);
 edge(c,body,left+9,top+9,w-18,h-18);
 edge(c,trim,left+10,top+10,w-20,1);
 edge(c,trim,left+10,top+h-11,w-20,1);
 for(let col=13;col<w-10;col+=7){
  for(const dy of [6,h-7])diamond(c,left+col,top+dy,2,trim,light);
 }
 for(let row=13;row<h-10;row+=7){
  for(const dx of [6,w-7])diamond(c,left+dx,top+row,2,trim,light);
 }
 for(let row=14;row<h-13;row+=5)for(let col=14;col<w-13;col+=7){
  const tone=rand(col,row);
  if(tone>.35)edge(c,tone>.75?'#f2b99b24':'#251c3062',left+col,top+row,2+Math.floor(tone*3),1);
 }
 for(const offset of [-1,1])for(let i=3;i<w-3;i+=3){
  const ty=y+offset*h/2;
  edge(c,rand(i,h)>.45?trim:light,left+i,ty+(offset<0?-3:0),1,2+(i%2));
 }
 const rx=medallionWidth,ry=Math.min(19,h*.28);
 ring(c,trim,x,y,rx,ry);
 ring(c,shadow,x,y,rx-4,ry-3);
 for(let i=0;i<8;i++){
  const a=i*tau/8;
  line(c,trim,x,y,x+Math.cos(a)*(rx-7),y+Math.sin(a)*(ry-5));
  diamond(c,x+Math.cos(a)*(rx+4),y+Math.sin(a)*(ry+3),2,trim,light);
 }
 diamond(c,x,y,5,trim,light);
 for(const dx of [-1,1])for(const dy of [-1,1]){
  diamond(c,x+dx*(w/2-18),y+dy*(h/2-18),4,trim,light);
 }
}

function wallStone(c,left,right,from,to,variation){
 edge(c,mortar[0],left,from,right-left,to-from);
 for(let y=from;y<to;y+=9){
  const row=Math.floor((y-from)/9);
  for(let x=left-(row%2)*9;x<right;x+=23){
   const px=Math.max(left,x+1),w=Math.min(right,x+22)-px,shade=rand(x+variation,y);
   edge(c,mortar[shade>.72?3:shade>.36?2:1],px,y+1,w,Math.min(7,to-y-1));
   edge(c,'#bc92804a',px+1,y+1,w-2,1);
   if(shade>.65)edge(c,'#1f1d2d70',px+3,y+5,Math.min(w-4,7),1);
  }
 }
}

function drape(c,x,y,w,h,{pinch=false,flip=false,shade=0}={}){
 const folds=['#291b2e','#3e2035','#542336','#6d2d43','#8d4158','#ac5d67'];
 for(let row=0;row<h;row++){
  const p=row/(h-1);
  const hem=pinch?Math.round((Math.sin(p*Math.PI)*.66+(p*p)*.19)*w):0;
  for(let j=0;j<w-hem;j++){
   const col=flip?w-j-1:j;
   const fold=Math.round(2+1.7*Math.sin(j*.46+p*.75+Math.cos(p*2)*1.2));
   const seam=j===w-hem-1||row>=h-1||j===0;
   const tuft=seam&&((row+j)%4<2);
   const tone=Math.max(0,Math.min(folds.length-1,fold+shade-(p>.88?1:0)+(rand(j,row)>.93?1:0)));
   edge(c,tuft?brass[2]:seam?brass[1]:folds[tone],x+col,y+row,1,1);
  }
 }
 if(pinch){
  const tieX=x+(flip?w-12:10),tieY=y+Math.round(h*.58);
  line(c,brass[2],tieX-6,tieY+2,tieX+7,tieY+5,2);
  line(c,brass[3],tieX-4,tieY+1,tieX+6,tieY+4);
  line(c,brass[1],tieX+1,tieY+4,tieX+4,tieY+15);
  diamond(c,tieX+4,tieY+15,2,brass[2],brass[3]);
 }
}

function window(c,x,y){
 for(let i=-23;i<=23;i++){
  const cap=Math.round(Math.abs(i)*.69+Math.abs(i)**2*.022);
  edge(c,mortar[0],x+i,y-58+cap,1,58-cap);
  if(Math.abs(i)>17){
   edge(c,Math.abs(i)<21?mortar[3]:mortar[2],x+i,y-57+cap,1,55-cap);
  }else{
   edge(c,'#272039',x+i,y-54+cap,1,52-cap);
   edge(c,'#46416b',x+i,y-49+cap,1,43-cap);
   const hill=y-16+Math.round(Math.sin(i*.2)*4+Math.cos(i*.38)*2);
   edge(c,'#2d2d4e',x+i,hill,1,y-hill-6);
   const pine=y-10+Math.abs((i+27)%8-4)*2;
   edge(c,'#1d2136',x+i,pine-7,1,Math.max(0,y-pine+1));
  }
 }
 diamond(c,x-8,y-32,2,'#d9bbcf','#f6dcca');
 edge(c,'#9f91b1',x+8,y-34,1,1);
 edge(c,'#332839',x-1,y-54,3,52);
 edge(c,'#7e6373',x,y-50,1,46);
 edge(c,'#3f3548',x-17,y-26,35,2);
 edge(c,mortar[3],x-25,y-4,51,3);
 edge(c,mortar[1],x-23,y-1,47,4);
}

function backWall(c){
 wallStone(c,104,456,34,101,3);
 for(const [x,w] of [[109,84],[228,104],[366,85]]){
  drape(c,x,39,w,56,{shade:x===228?0:-1});
 }
 for(const x of [210,351]){
  window(c,x,97);
  drape(c,x-31,38,23,55,{pinch:true,shade:1});
  drape(c,x+8,38,23,55,{pinch:true,flip:true,shade:1});
 }
 edge(c,'#39292f',104,34,352,7);edge(c,'#815a51',106,35,348,2);
 edge(c,'#b17e59',108,38,344,1);
 for(const x of [116,176,237,280,323,384,445])diamond(c,x,38,2,brass[1],brass[3]);
 for(let x=232;x<328;x++){
  const sag=Math.round((1-((x-280)/48)**2)*16);
  edge(c,'#442337',x,39,1,sag+3);
  edge(c,rand(x,81)>.56?'#a25262':'#703245',x,40,1,sag);
  edge(c,brass[2],x,40+sag,1,1);
 }
 // Wide gilded moon tapestry centered over the reading desk.
 oval(c,'#2e2136',280,75,18,16);
 ring(c,brass[2],280,75,18,16);
 oval(c,brass[3],279,75,8,10);
 oval(c,'#2e2136',283,72,7,9);
 diamond(c,269,70,2,brass[3],brass[4]);diamond(c,289,78,2,brass[2],brass[4]);
 edge(c,'#332533',103,95,354,6);edge(c,'#8b5a52',106,96,348,1);
}

function cheekWalls(c){
 for(const side of [-1,1]){
  for(let i=0;i<=62;i++){
   const x=280+side*(176+i),floorY=95+Math.round(i*50/62);
   const fold=(i%10<3?1:i%10>7?3:2)+Math.round(rand(i,side));
   edge(c,mortar[1],x,floorY-61,1,62);
   edge(c,['#291b2e','#3e2035','#542336','#6a303f','#8b4454'][fold],x,floorY-55,1,51);
   edge(c,mortar[3],x,floorY-61,1,2);edge(c,brass[2],x,floorY-6,1,1);
   edge(c,'#2d2131',x,floorY-4,1,4);
  }
  const x=280+side*238,inner=x+(side===-1?0:-7);
  wallStone(c,inner,inner+8,143,362,side*13);
  edge(c,'#78565b',inner+(side===1?0:6),145,2,214);
 }
}

function hatch(c,x,y){
 const rx=30,ry=19;
 oval(c,'#16131f9c',x+2,y+4,rx+5,ry+2);
 oval(c,walnut[0],x,y,rx+3,ry+2);
 oval(c,brass[1],x,y,rx,ry);
 ring(c,brass[3],x,y-1,rx,ry);
 oval(c,'#110f1a',x,y,rx-4,ry-3);
 oval(c,'#282239',x,y+3,rx-8,ry-7);
 // Broad brass ladder rungs and the dark shaft below the opening.
 for(const dx of [-8,7])line(c,brass[2],x+dx,y-ry+4,x+dx*.73,y+ry-4,2);
 for(let j=0;j<5;j++){
  const yy=y-ry+6+j*(ry*2-11)/5;
  edge(c,j<3?brass[3]:brass[2],x-8+Math.floor(j/2),yy,16-Math.floor(j/2)*2,2);
 }
 for(const sign of [-1,1])for(const dy of [-1,1])edge(c,brass[4],x+sign*(rx-7),y+dy*(ry-6),2,1);
 // The cover is hinged up above the facing edge, leaving the climb readable.
 oval(c,walnut[0],x,y-ry-5,rx+1,8);
 oval(c,walnut[3],x,y-ry-6,rx-1,6);
 ring(c,brass[2],x,y-ry-6,rx-1,6);
 edge(c,walnut[2],x-rx+4,y-ry-7,rx*2-8,1);
 edge(c,brass[3],x-4,y-ry-10,9,2);
 edge(c,walnut[0],x-2,y-ry-9,5,1);
}

function architecture(c,map){
 edge(c,'#15121e',0,0,map.width,map.height);
 c.save();trace(c,map.floor);c.clip();
 drawCastleMaterial(c,map.width,map.height,'oak');
 edge(c,'#301b3e3b',0,0,map.width,map.height);
 const aisle=aisleRunner;
 rug(c,aisle.x,aisle.y,aisle.w,aisle.h,['#33253c','#4b3558','#a37478','#d7a57d'],23);
 rug(c,166,212,116,132,['#462731','#60313e','#a3685c','#c48a6f']);
 rug(c,394,212,116,132,['#38293f','#503852','#906172','#b57b85']);
 rug(c,183,338,104,56,['#302738','#48344f','#875b6e','#ae8180']);
 rug(c,377,338,104,56,['#422936','#633342','#9a5a5d','#ba7e69']);
 for(const x of [58,502])glow(c,x,326,142,148,'18,13,32',.44);
 glow(c,280,125,236,109,'20,9,26',.24);
 c.restore();
 trace(c,map.floor);c.strokeStyle=mortar[0];c.lineWidth=12;c.stroke();
 trace(c,map.floor);c.strokeStyle=mortar[2];c.lineWidth=7;c.stroke();
 trace(c,map.floor);c.strokeStyle=mortar[3];c.lineWidth=2;c.stroke();
 for(let i=2;i<map.floor.length-1;i++){
  const a=map.floor[i],b=map.floor[i+1];
  const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/18);
  for(let j=0;j<n;j++){
   const x=a.x+(b.x-a.x)*j/n,y=a.y+(b.y-a.y)*j/n;
   edge(c,mortar[0],x,y-2,2,6);
   edge(c,mortar[3],x+1,y-2,1,4);
  }
 }
 cheekWalls(c);backWall(c);
 const {x,y}=map.ports[0];
 hatch(c,x,y);
}

function projectTable(palette,wide=false){
 const layers=[];
 const rx=wide?28:23,ry=wide?12:13;
 const add=(z,x,y,w,d,color)=>(layers[z]??=[]).push([x,y,w,d,color]);
 const foot=[[-rx+6,-5],[rx-10,-5],[-rx+9,6],[rx-13,6]];
 for(let z=0;z<28;z++)for(const [x,y] of foot){
  const taper=z<5||z>22?4:3;
  add(z,x,y,taper,5,z===0?walnut[0]:walnut[2]);
  add(z,x,y,1,4,walnut[3]);
 }
 for(let z=25;z<=33;z++)for(let y=-ry;y<ry;y++){
  const span=Math.round((rx-(z<27?2:0))*Math.sqrt(Math.max(0,1-(y/ry)**2)));
  if(span===0)continue;
  add(z,-span,y,span*2+1,1,z<27?walnut[1]:y>3?walnut[2]:walnut[4]);
  if(z===33){
   add(z,-span+1,y,span*2-1,1,palette[y>6?2:y<-4?3:2]);
   if(Math.abs(y)>ry-3||y%4===0)add(z,-span+2,y,span*2-3,1,palette[Math.abs(y)>ry-3?4:3]);
  }
 }
 // Scalloped cloth tassels projected from the front edge.
 for(let z=21;z<=32;z++)for(let x=-rx+6;x<rx-5;x+=4){
  if(z<24+(x+rx)%3)continue;
  const y=Math.round(ry*Math.sqrt(Math.max(0,1-(x/rx)**2)))-1;
  add(z,x,y,3,1,z===24+(x+rx)%3?brass[2]:palette[x%8?1:2]);
 }
 return Array.from(layers,row=>row||[]);
}

function projectStool(palette,backed=false){
 const layers=[];
 const add=(z,x,y,w,d,color)=>(layers[z]??=[]).push([x,y,w,d,color]);
 for(let z=0;z<13;z++)for(const [x,y] of [[-8,-4],[5,-4],[-6,4],[4,4]]){
  add(z,x,y,3,3,z<2?walnut[0]:walnut[2]);add(z,x,y,1,2,walnut[4]);
 }
 for(let z=11;z<19;z++)for(let y=-9;y<9;y++){
  const span=Math.round((z>16?12:13)*Math.sqrt(1-(y/9)**2));
  if(!span)continue;
  add(z,-span,y,span*2+1,1,palette[z<13?0:z<16?1:y<1?3:2]);
  if(y>5&&z===13)add(z,-span+1,y,span*2-1,1,brass[2]);
  if(z===18&&y%4===0)add(z,-span+4,y,Math.max(0,span-4),1,palette[4]);
 }
 if(backed){
  for(let z=13;z<=31;z++){
   const inset=z>27?Math.round((z-27)*1.45):0;
   add(z,-12+inset,-9,25-2*inset,4,z===31?palette[3]:palette[1]);
   add(z,-11+inset,-6,23-2*inset,2,z>29?palette[4]:palette[2]);
   if(z<21)for(const x of [-13,10])add(z,x,-6,4,9,z>18?palette[3]:palette[1]);
   if(z===25)for(const x of [-7,0,7])add(z,x,-4,2,1,palette[4]);
  }
 }
 return layers;
}

const tables=fabric.map(palette=>projectTable(palette));
const stools=fabric.map(palette=>projectStool(palette));
const classChairs=fabric.map(palette=>projectStool(palette,true));
const readingTable=projectTable(fabric[1],true);

function spark(c,x,y,color,size=2){
 edge(c,color,x-size,y,size*2+1,1);edge(c,color,x,y-size,1,size*2+1);
}

function fixtureRaster(width,height,anchorX,anchorY,paint){
 let image;
 return (c,x,y)=>{
  if(typeof document==='undefined'){paint(c,x,y);return;}
  if(!image){
   image=document.createElement('canvas');image.width=width;image.height=height;
   paint(image.getContext('2d'),anchorX,anchorY);
  }
  c.imageSmoothingEnabled=false;c.drawImage(image,Math.round(x-anchorX),Math.round(y-anchorY));
 };
}

function glow(c,x,y,rx,ry,color,strength){
 c.save();c.translate(x,y);c.scale(1,ry/rx);
 const wash=c.createRadialGradient(0,0,0,0,0,rx);
 wash.addColorStop(0,`rgba(${color},${strength})`);
 wash.addColorStop(.4,`rgba(${color},${strength*.45})`);
 wash.addColorStop(1,`rgba(${color},0)`);
 edge(c,wash,-rx,-rx,rx*2,rx*2);c.restore();
}

function flame(c,x,y,time,seed=0){
 const n=Math.floor(time*8+seed)%4;
 edge(c,'#9d4a3b',x-3,y-4,7,5);edge(c,'#db783d',x-2,y-7+n%2,5,7-n%2);
 edge(c,'#f7ac58',x-1,y-8-(n===1?2:0),3,9+(n===1?2:0));
 edge(c,'#ffe19b',x,y-6,2,6);edge(c,'#fff3c0',x,y-3,1,3);
 if(n===2)edge(c,'#cc824c',x+2,y-10,1,1);
}

function candle(c,x,y,h,t,seed){
 oval(c,brass[1],x,y,5,2);oval(c,brass[3],x,y-1,4,1);
 edge(c,'#58425c',x-2,y-h,5,h);
 edge(c,'#ad8799',x-2,y-h,3,h-1);edge(c,'#e7c3b4',x-2,y-h,2,2);
 edge(c,'#d1a8ad',x+1,y-h+2,1,h-5);
 glow(c,x,y-h-5,18,16,'245,149,86',.13);
 flame(c,x,y-h,t,seed);
}

function crystal(c,x,y,t,{r=10,seed=0,active=false}={}){
 oval(c,'#331f36',x,y,r,3);oval(c,brass[2],x,y-1,r-2,2);
 const stand=Math.round(r*.5);
 edge(c,brass[1],x-stand,y-6,stand*2+1,6);edge(c,brass[3],x-stand+1,y-5,2,3);
 const py=y-r-4;
 const phase=t*(active?3.7:1.67)+seed;
 const pulse=Math.sin(phase);
 glow(c,x,py,r*(active?3.8:2.7),r*(active?3.2:2.3),active?'189,97,251':'143,107,219',active?.58+pulse*.12:.23+pulse*.055);
 oval(c,'#32233f',x,py,r+1,r+1);oval(c,active?'#713da6':'#564174',x,py,r,r);
 oval(c,active?'#a655d2':'#795a9b',x-1,py-2,r-2,r-3);
 oval(c,active?'#d994f5':'#af84c3',x-3,py-4,r-5,2);
 ring(c,active?'#e5aeff':'#8e73ac',x,py,r,r);
 const flecks=active?7:4;
 for(let i=0;i<flecks;i++){
  const f=phase*.8+i*1.5;
  const dx=Math.cos(f)*(r-4),dy=Math.sin(f*.87)*(r-5);
  edge(c,active?'#fbd4ff':i%2?'#ad8bbb':'#dcb0e1',x+dx,py+dy,i%2+1,1);
 }
 spark(c,x-3,py-4,'#eed0e4',2);
 if(active){
  for(let i=0;i<6;i++){
   const a=phase*.72+i*tau/6;
   const sx=x+Math.cos(a)*(r+9),sy=py+Math.sin(a)*(r+5)*.72;
   if(i%2===0)diamond(c,sx,sy,2,'#a96fef','#f7c6ff');
   else spark(c,sx,sy,'#e6aaff',1);
  }
 }
}

export function drawDivinationCrystalPortrait(c,time,{reducedMotion=false}={}){
 const t=reducedMotion?0:time;
 glow(c,0,-21,25,28,'44,20,69',.74);
 oval(c,'#1e132b',0,3,20,4);
 for(const side of [-1,1]){
  line(c,brass[0],side*7-1,-8,side*15-1,2,4);
  line(c,brass[2],side*8,-7,side*14,0,2);
  oval(c,brass[1],side*14,2,4,2);
  edge(c,brass[3],side*14-2,1,5,1);
 }
 oval(c,brass[0],0,-3,14,4);
 oval(c,brass[2],0,-5,13,3);
 edge(c,brass[3],-9,-6,19,1);
 diamond(c,0,-3,2,'#9e5298','#e8a1df');
 crystal(c,0,-8,t,{r:14,seed:3,active:true});
}

function cup(c,x,y,color='#b496ac'){
 oval(c,'#463147',x,y,6,2);oval(c,'#ae879b',x,y-1,5,2);
 edge(c,color,x-3,y-7,7,5);edge(c,'#e6c5be',x-3,y-7,7,1);
 edge(c,'#633647',x-2,y-6,5,1);edge(c,'#e7bdae',x+4,y-5,2,2);
}

function cards(c,x,y){
 for(let i=0;i<3;i++){
  edge(c,'#2b2133',x+i*5,y-(i%2),6,8);edge(c,'#c49a72',x+i*5,y-1-(i%2),5,7);
  edge(c,i===1?'#603b54':'#765467',x+i*5+1,y-(i%2),3,4);
  edge(c,'#d5b187',x+i*5+2,y+2-(i%2),1,1);
 }
}

function pendulum(c,x,y,t){
 oval(c,brass[1],x,y,9,3);oval(c,brass[2],x,y-1,7,2);
 line(c,brass[2],x-7,y-2,x-7,y-23,2);
 line(c,brass[3],x-7,y-23,x+4,y-23,2);
 edge(c,brass[4],x-3,y-24,7,1);
 const swing=Math.sin(t*2.5)*6;
 line(c,'#c7a37c',x+2,y-22,x+2+swing,y-9);
 diamond(c,x+2+swing,y-8,3,brass[3],brass[4]);
}

function steam(c,x,y,t,seed=0){
 for(let i=0;i<4;i++){
  const progress=(t*.38+i*.23+seed)%1;
  if(progress<.08||progress>.92)continue;
  c.globalAlpha=.35*Math.sin(progress*Math.PI);
  const dx=Math.sin(progress*9+seed)*5;
  edge(c,'#e4c2d9',x+dx,y-progress*29,3,1);
  edge(c,'#b49bc3',x+dx+2,y-progress*29-1,2,1);
 }
 c.globalAlpha=1;
}

function classTable(c,x,y,i,t,active){
 const p=i%fabric.length;
 oval(c,'#1c14276e',x+3,y+2,25,13);
 drawCastleStack(c,x,y,tables[p],{squash:.84,angle:(i%3-1)*.18});
 candle(c,x+(i===2?17:13),y-29,9,t,i);
 if(i===2){
  pendulum(c,x-11,y-37,t);
  crystal(c,x+7,y-38,t,{r:7,seed:p,active});
  cup(c,x-11,y-25,'#d1a1a8');cup(c,x-1,y-30,'#977696');
  edge(c,'#735449',x-11,y-31,2,1);edge(c,'#8b614c',x-1,y-36,2,1);
  steam(c,x-11,y-32,t,.32);
 }else if(i===5){
  crystal(c,x-4,y-37,t,{seed:p,active});
  edge(c,'#a47a6c',x-16,y-31,18,9);edge(c,'#dac49c',x-15,y-31,16,7);
  ring(c,'#a0777c',x-8,y-28,4,3);diamond(c,x-6,y-28,1,brass[2],brass[3]);
 }else{
  crystal(c,x-4,y-37,t,{seed:p,active});
  if(i%2===0){
   cup(c,x-15,y-26);steam(c,x-15,y-32,t,i*.16);
  }else cards(c,x-21,y-32);
 }
}

function professorTable(c,x,y,t,active){
 oval(c,'#1c14276e',x+2,y+2,30,13);
 drawCastleStack(c,x,y,readingTable,{squash:.84});
 // Brass keeper, oversized clothbound ledger, and an incense bowl.
 crystal(c,x+14,y-34,t,{r:12,seed:3,active});candle(c,x-18,y-31,12,t,2);
 edge(c,'#2c2335',x-13,y-30,21,9);edge(c,'#8d6168',x-14,y-31,22,7);
 edge(c,'#d6b088',x-12,y-30,19,5);edge(c,'#f4cc97',x-11,y-28,17,1);
 edge(c,'#90676b',x-3,y-31,1,6);edge(c,'#93626e',x+1,y-27,5,1);
 oval(c,brass[1],x+24,y-24,5,2);oval(c,brass[3],x+24,y-26,5,2);
 edge(c,'#d5814a',x+24,y-27,1,1);steam(c,x+24,y-27,t,.15);
}

function wingback(c,x,y){
 const p=fabric[0];
 oval(c,'#1c142788',x+3,y+3,20,12);
 for(const dx of [-13,11])edge(c,walnut[2],x+dx,y-6,3,9);
 for(let i=-16;i<=16;i++){
  const y0=y-47+Math.round((Math.abs(i)/16)**3*12);
  edge(c,p[0],x+i,y0,1,y-y0-6);
  edge(c,Math.abs(i)>12?p[1]:p[2],x+i,y0+2,1,y-y0-10);
  edge(c,Math.abs(i)>12?p[3]:p[4],x+i,y0+2,1,1);
 }
 for(const dx of [-8,0,8])for(const dy of [-39,-29])diamond(c,x+dx,y+dy,2,p[1],p[3]);
 oval(c,p[1],x,y-13,16,7);oval(c,p[3],x,y-16,14,6);
 edge(c,p[4],x-9,y-17,15,1);edge(c,brass[2],x-13,y-9,27,1);
 for(const dx of [-18,12]){
  edge(c,p[0],x+dx,y-23,7,18);edge(c,p[2],x+dx,y-24,7,4);
  edge(c,p[3],x+dx,y-25,6,2);edge(c,walnut[2],x+dx+1,y-7,4,8);
 }
}

function shelving(c,x,y,variant){
 edge(c,'#1b152867',x-20,y-4,42,9);
 edge(c,walnut[0],x-17,y-56,35,57);
 edge(c,walnut[4],x-20,y-59,41,4);edge(c,walnut[5],x-18,y-59,37,1);
 for(const sign of [-1,1]){
  edge(c,walnut[2],x+sign*15-1,y-55,4,56);
  edge(c,walnut[4],x+sign*15,y-54,1,55);
 }
 const glazes=['#8b6179','#a57c6f','#718798','#904e65','#b58358'];
 for(let row=0;row<4;row++){
  const yy=y-43+row*14;
  if(row===1){
   cup(c,x-7,yy-1,'#a487a4');cup(c,x+7,yy-1,'#c1a39d');
  }else if(row===2&&variant){
   cards(c,x-8,yy-7);
  }else if(row===2){
   edge(c,'#76526a',x-7,yy-5,9,5);edge(c,'#b18288',x-7,yy-6,9,1);
   line(c,'#d4b5a4',x-4,yy-5,x-10,yy-11);line(c,'#a98b9e',x-2,yy-5,x+3,yy-12);
   line(c,'#e0c3ac',x-1,yy-5,x+7,yy-10);edge(c,'#d7b891',x+7,yy-7,4,6);
  }else{
   for(let i=0;i<5;i++){
    const xx=x-12+i*5,h=5+Math.round(rand(i,row+variant)*6);
    edge(c,glazes[(i+variant+row*2)%glazes.length],xx,yy-h,4,h);
    if((i+row+variant)%3===0)edge(c,brass[3],xx,yy-h-1,4,2);
    edge(c,'#dec2a583',xx,yy-h+2,1,h-3);
   }
  }
  edge(c,walnut[3],x-13,yy,27,3);edge(c,walnut[5],x-13,yy,27,1);
 }
}

function teaBoard(c,x,y,t){
 edge(c,'#20182977',x-22,y-3,45,7);
 edge(c,walnut[0],x-21,y-27,43,29);
 edge(c,walnut[3],x-18,y-22,37,18);
 for(const dx of [-17,2]){
  edge(c,walnut[2],x+dx,y-18,15,11);
  edge(c,walnut[4],x+dx,y-18,15,1);
  edge(c,brass[3],x+dx+7,y-15,3,2);
 }
 edge(c,walnut[4],x-22,y-31,45,7);edge(c,walnut[5],x-21,y-31,43,1);
 oval(c,'#553247',x-5,y-32,10,3);oval(c,'#a46b64',x-5,y-37,7,5);
 edge(c,'#e0a486',x-8,y-39,6,2);edge(c,'#b78265',x-5,y-43,2,2);
 ring(c,brass[2],x+2,y-37,4,4);line(c,'#c88d79',x-11,y-36,x-16,y-41,2);
 cup(c,x+14,y-27,'#af7e8d');steam(c,x-15,y-41,t,.2);
}

const hearthStone=fixtureRaster(69,59,34,51,(c,x,y)=>{
 oval(c,'#1b162887',x+4,y+3,31,13);
 edge(c,mortar[0],x-29,y-47,59,48);
 for(let i=-28;i<29;i++){
  const arch=Math.abs(i)<18?Math.round(Math.abs(i)**1.7*.15):35;
  for(let row=-45;row<0;row++){
   if(row>-35+arch&&Math.abs(i)<18)continue;
   const joint=(row+47)%8===0||(i+72+Math.floor((row+47)/8)*8)%17===0;
   const glint=rand(i,row)>.78;
   edge(c,mortar[joint?1:(row+46)%8===0?4:glint?3:2],x+i,y+row,1,1);
  }
 }
 edge(c,mortar[3],x-31,y-48,63,5);edge(c,mortar[4],x-30,y-49,61,2);
 edge(c,mortar[2],x-29,y-5,59,9);edge(c,mortar[4],x-28,y-6,57,2);
});

function fireplace(c,x,y,t){
 hearthStone(c,x,y);
 glow(c,x,y-17,32,21,'224,108,62',.24+.035*Math.sin(t*5));
 for(const [i,dx] of [-11,-5,0,6,11].entries())flame(c,x+dx,y-9-(i%3)*3,t,i);
 edge(c,walnut[0],x-15,y-9,31,4);edge(c,'#9c533f',x-14,y-9,29,1);
 edge(c,'#512e35',x-11,y-10,24,2);edge(c,'#c37148',x-5,y-11,14,1);
 // Kettle on the mantle with a warm cluster of copper highlights.
 oval(c,'#433144',x+16,y-50,8,5);oval(c,'#aa6955',x+16,y-52,6,4);
 edge(c,brass[3],x+13,y-54,4,1);ring(c,brass[1],x+16,y-57,5,4);
 edge(c,brass[3],x+21,y-55,4,2);
}

function sconce(c,x,y,t,i){
 glow(c,x,y-20,42,39,'236,125,77',i<4?.17:.24);
 edge(c,'#432735',x-5,y-10,11,15);edge(c,'#a05b52',x-3,y-11,3,14);
 oval(c,brass[2],x,y-11,6,2);
 candle(c,x,y-11,8,t,i);
}

const wallLamps=[[118,77],[243,83],[318,83],[442,77],[49,201],[511,201]];
const limits=[[147,135,82,54,'244,143,84',.38],[280,150,86,59,'202,114,175',.21],
 [448,225,63,43,'231,124,80',.20]];

function animatedGround(c,map,t,view,reducedMotion){
 c.save();trace(c,map.floor);c.clip();
 const lighting=[...limits,...map.tables.map(({x,y},i)=>[x,y+6,68,46,i%2?'179,130,231':'239,144,109',.22])];
 for(const [i,[x,y,rx,ry,color,level]] of lighting.entries()){
  if(visible(view,x,y,rx,ry,ry))glow(c,x,y,rx,ry,color,level*(.95+Math.sin(t*4+i)*.05));
 }
 glow(c,280,374,67,33,'137,107,196',.22);
 if(!reducedMotion)for(let i=0;i<22;i++){
  const phase=(t*.11+i*.249)%1;
  const x=123+(i*73)%310+Math.sin(t*.41+i*23)*17,y=140+(i*37)%205-phase*20;
  c.globalAlpha=Math.sin(phase*Math.PI)*.43;
  edge(c,i%3?'#dabcba':'#e0c1f3',x,y,i%7===0?2:1,1);
 }
 c.restore();
}

export function drawDivinationTowerGround(c,map,time,view,{reducedMotion=false}={}){
 if(view)edge(c,'#15121e',view.left,view.top,view.right-view.left,view.bottom-view.top);
 if(typeof document==='undefined')architecture(c,map);
 else {
  let image=backdrop.get(map);
  if(!image){
   image=document.createElement('canvas');image.width=map.width;image.height=map.height;
   architecture(image.getContext('2d'),map);backdrop.set(map,image);
  }
  c.imageSmoothingEnabled=false;c.drawImage(image,0,0);
 }
 const t=reducedMotion?0:time;
 animatedGround(c,map,t,view,reducedMotion);
 for(const [i,[x,y]] of wallLamps.entries())if(visible(view,x,y,25,40,10))sconce(c,x,y,t,i);
}

export function divinationTowerSubjects(map,time,view,{reducedMotion=false,crystalActive}={}){
 const t=reducedMotion?0:time;
 const subjects=[];
 const fixture=({x,y,ry},w,h,paint)=>{
  if(visible(view,x,y,w,h,ry+8))subjects.push({depth:y+ry,paint:c=>paint(c,x,y)});
 };
 const {hearth,westShelf,eastShelf,sideboard,wingback:chair,readingTable:desk}=map.furniture;
 fixture(hearth,37,69,(c,x,y)=>fireplace(c,x,y,t));
 fixture(westShelf,22,60,(c,x,y)=>shelving(c,x,y,0));
 fixture(eastShelf,22,60,(c,x,y)=>shelving(c,x,y,2));
 fixture(sideboard,24,64,(c,x,y)=>teaBoard(c,x,y,t));
 fixture(chair,21,50,wingback);
 const deskActive=crystalActive?.(desk.id);
 fixture(desk,deskActive?60:41,deskActive?89:74,(c,x,y)=>professorTable(c,x,y,t,deskActive));
 for(const [i,table] of map.tables.entries()){
  const active=crystalActive?.(table.id);
  fixture(table,active?47:32,active?81:72,(c,x,y)=>classTable(c,x,y,i,t,active));
  for(const seat of table.chairs)fixture(seat,16,39,(c,x,y)=>{
   oval(c,'#1c14276d',x+1,y+2,14,7);
   const {side,upholstered}=seat;
   const layers=upholstered?classChairs:stools;
   drawCastleStack(c,x,y,layers[i%fabric.length],{squash:.84,angle:side*(upholstered?.44:.28)});
  });
 }
 return subjects;
}

export function drawDivinationTowerMinimap(c,map){
 edge(c,'#211a29',0,0,map.width,map.height);
 trace(c,map.floor);c.fillStyle='#77515b';c.fill();
 c.strokeStyle='#bb8c7a';c.lineWidth=8;c.stroke();
 const aisle=aisleRunner;
 edge(c,'#63506b',aisle.x-aisle.w/2,aisle.y-aisle.h/2,aisle.w,aisle.h);
 for(const {x,y} of map.tables)oval(c,'#a77b86',x,y,23,13);
}

export function divinationTowerEntranceSubject(port,time){
 const {x,y}=port;
 return {depth:y,paint:c=>{
  const pivot=x-12;
  oval(c,'#1d11276e',pivot+3,y+5,19,7);
  glow(c,pivot,y-24,29,39,'209,139,197',.21+.055*Math.sin(time*1.7));
  // This ladder starts on the Watch Tower floor and rises into the ceiling.
  oval(c,'#26202e',pivot,y-48,20,9);
  oval(c,brass[1],pivot,y-50,19,8);
  ring(c,brass[3],pivot,y-51,19,8);
  oval(c,'#221a30',pivot,y-51,15,5);
  for(const side of [-1,1]){
   const foot=pivot+side*12,head=pivot+side*9;
   line(c,walnut[0],foot-1,y+4,head-1,y-52,6);
   line(c,walnut[3],foot,y+2,head,y-52,3);
   line(c,walnut[5],foot,y+1,head,y-52);
   edge(c,brass[1],foot-2,y,8,4);edge(c,brass[3],foot-2,y,8,1);
  }
  for(let rung=0;rung<8;rung++){
   const height=rung*7-1,width=23-Math.round(rung*.72);
   const py=y-3-height;
   edge(c,walnut[1],pivot-width/2+3,py,width,4);
   edge(c,walnut[4],pivot-width/2+3,py,width,2);
   edge(c,brass[2],pivot-width/2+4,py,3,2);
  }
  edge(c,brass[2],pivot-15,y-45,31,3);
  edge(c,brass[4],pivot-13,y-45,27,1);
 }};
}

export { drape as drawVelvetDrape, rug as drawWovenRug, window as drawDivinationWindow };
