/**
 * Ironwood Siege original 384x216 arcade title and parallax stage art.
 * Cover art is original, palette-reduced to native cabinet resolution.
 * All stage geometry is authored here, with integer pixel silhouettes.
 */
export const IRONWOOD_TITLE_URL=new URL('../assets/felix-arcade/ironwood-siege-cover.png',import.meta.url);
export const IRONWOOD_TITLE_SIZE=Object.freeze([384,216]);
export const IRONWOOD_SCENERY=Object.freeze(['Bramble Road','Ruined Crossing','Roots of Night','Ironwood Keep']);
const W=384,H=216,S=768,A=448,r=Math.round;
const rect=(c,x,y,w,h,color)=>{if(w>0&&h>0){c.fillStyle=color;c.fillRect(r(x),r(y),Math.max(1,r(w)),Math.max(1,r(h)));}};
const mod=(a,b)=>((a%b)+b)%b;
const hash=(x,y=0,s=0)=>{let n=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,2147483647))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
// Scanline fill produces hard native pixel silhouettes (no antialias blur).
function poly(c,points,color){
 const ymin=Math.ceil(Math.min(...points.map(p=>p[1]))),ymax=Math.floor(Math.max(...points.map(p=>p[1])));c.fillStyle=color;
 for(let y=ymin;y<=ymax;y++){
  const q=[],v=y+.5;
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];if((a[1]>v)===(b[1]>v))continue;
   q.push(a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]));
  }
  q.sort((a,b)=>a-b);for(let j=0;j<q.length-1;j+=2){let a=r(q[j]),b=r(q[j+1]);if(b>a)c.fillRect(a,y,b-a,1);}
 }
}
const pal=[
 {sky:['#274c51','#47605a','#7c8270','#9a8c69'],far:'#526d60',mid:'#3a584a',dark:'#243e36',leaf:'#446a50',lite:'#729067',soil:'#7b7950',lane:'#a18d66',laneDark:'#88764f',edge:'#45593e'},
 {sky:['#31414e','#55666b','#77827a','#a19e86'],far:'#687c78',mid:'#495c59',dark:'#344345',leaf:'#5b7461',lite:'#8e9980',soil:'#6f7d70',lane:'#a29b86',laneDark:'#807c70',edge:'#52615c'},
 {sky:['#242d45','#3a4257','#5c596f','#8b7183'],far:'#4f526a',mid:'#3c4356',dark:'#292c3d',leaf:'#515069',lite:'#82798a',soil:'#666052',lane:'#827867',laneDark:'#655f57',edge:'#423e51'},
 {sky:['#3b3148','#654451','#94665c','#b68b70'],far:'#6e626d',mid:'#61565b',dark:'#3e3848',leaf:'#74605f',lite:'#9d817d',soil:'#77706f',lane:'#998c80',laneDark:'#766e69',edge:'#514652'},
];
function celestial(c,x,y,radius,base,shade){
 for(let j=-radius;j<=radius;j++){const d=Math.floor(Math.sqrt(radius*radius-j*j));rect(c,x-d,y+j,d*2+1,1,base);}
 for(let i=0;i<4;i++)rect(c,x-8+(i*7)%15,y-7+(i*11)%14,3+i%2,2,shade);
}
function ridge(c,y,c0,seed,amplitude,step){
 const pts=[[-step,y]];for(let x=-step;x<=S+step;x+=step)pts.push([x,y-12-hash(Math.floor(mod(x,S)/step),y,seed)*amplitude]);
 pts.push([S+step,120],[-step,120]);poly(c,pts,c0);
}
function drawFar(c,st){
 const p=pal[st],sky=p.sky;rect(c,0,0,S,121,sky[0]);for(let y=21;y<89;y+=3){const k=y<37?1:y<58?2:3;rect(c,0,y,S,3,sky[k]);}
 // Sun, haze and far hills are distant from the combat plane.
 celestial(c,215,58,21,st===2?'#d1c7cc':st===3?'#f3aa70':'#f4d3a0',st===2?'#baadc0':'#deb78f');
 celestial(c,599,58,21,st===2?'#d1c7cc':st===3?'#f3aa70':'#f4d3a0',st===2?'#baadc0':'#deb78f');
 for(let i=0;i<12;i++){const x=hash(i,1,st)*S,y=18+hash(i,9,st)*42;rect(c,x,y,24+hash(i,3,st)*60,2,sky[(i%2)+1]);}
 ridge(c,111,p.far,st+40,42,48);ridge(c,116,p.mid,st+84,26,64);
}
function pine(c,x,y,h,base,face,lite){
 const s=h/72;rect(c,x-3*s,y-25*s,6*s,24*s,base);rect(c,x-1*s,y-22*s,2*s,22*s,'#6d6751');
 for(let t=0;t<4;t++){
  const cy=y-h+t*h*.21,rx=(9+t*5)*s,ry=(22+t*2)*s;
  poly(c,[[x,cy],[x-rx,cy+ry],[x-rx*.52,cy+ry-1],[x-rx*.29,cy+ry+3*s],[x+rx*.33,cy+ry+2*s],[x+rx,cy+ry],[x+rx*.32,cy+ry*.29]],base);
  poly(c,[[x,cy+1*s],[x-rx*.72,cy+ry*.79],[x-rx*.15,cy+ry*.71],[x+rx*.72,cy+ry*.82],[x+rx*.25,cy+ry*.34]],face);
  rect(c,x-rx*.53,cy+ry*.71,rx*.50,2*s,lite);
  rect(c,x-rx*.14,cy+ry*.46,rx*.24,2*s,lite);
 }
}
function broadleaf(c,x,y,h,base,face,lite){
 const s=h/80;
 poly(c,[[x-10*s,y],[x-6*s,y-15*s],[x-7*s,y-49*s],[x-19*s,y-59*s],[x-13*s,y-65*s],[x-1*s,y-53*s],[x+4*s,y-69*s],[x+12*s,y-67*s],[x+6*s,y-44*s],[x+8*s,y-13*s],[x+15*s,y]],base);
 poly(c,[[x-4*s,y-5*s],[x-4*s,y-46*s],[x+2*s,y-53*s],[x+6*s,y-18*s],[x+8*s,y-4*s]],'#625d42');
 rect(c,x-2*s,y-43*s,2*s,28*s,'#887850');
 for(let i=0;i<7;i++){const xx=x+(-27+i*9)*s,yy=y-(62+((i*7)%16))*s;
  poly(c,[[xx-11*s,yy+7*s],[xx-10*s,yy],[xx-4*s,yy-6*s],[xx+7*s,yy-6*s],[xx+12*s,yy+3*s],[xx+10*s,yy+11*s],[xx,yy+15*s],[xx-9*s,yy+12*s]],base);
  poly(c,[[xx-8*s,yy+5*s],[xx-5*s,yy-3*s],[xx+6*s,yy-4*s],[xx+9*s,yy+4*s],[xx+2*s,yy+9*s],[xx-5*s,yy+10*s]],face);
  rect(c,xx-5*s,yy,7*s,2*s,lite);
 }
}
function moss(c,x,y,p,s=1){poly(c,[[x-10*s,y],[x-7*s,y-5*s],[x-2*s,y-7*s],[x+6*s,y-6*s],[x+11*s,y]],p.dark);rect(c,x-7*s,y-4*s,8*s,2*s,p.leaf);rect(c,x-3*s,y-6*s,4*s,2*s,p.lite);}
function oldArch(c,x,y,w,h,p,{cracked=false}={}){
 const wall=p.mid,light=p.lite,dark=p.dark;
 // Continuous arch: genuine hollow opening, masonry voussoirs, capstones.
 poly(c,[[x,y],[x,y-h+14],[x+10,y-h+5],[x+w/2,y-h],[x+w-10,y-h+5],[x+w,y-h+14],[x+w,y],[x+w-13,y],[x+w-13,y-h+25],[x+w/2,y-h+10],[x+13,y-h+25],[x+13,y]],dark);
 poly(c,[[x+2,y-2],[x+2,y-h+15],[x+11,y-h+6],[x+w/2,y-h+2],[x+w-10,y-h+7],[x+w-2,y-h+15],[x+w-2,y-2],[x+w-14,y-2],[x+w-14,y-h+24],[x+w/2,y-h+8],[x+14,y-h+24],[x+14,y-2]],wall);
 rect(c,x+3,y-h+14,3,h-16,light);rect(c,x+w-7,y-h+15,3,h-17,light);
 for(let j=0;j<7;j++){const yy=y-5-j*9;if(yy<y-h+17)break;rect(c,x+3,yy,10,1,dark);rect(c,x+w-12,yy,9,1,dark);rect(c,x+3,yy-1,7,1,light);}
 for(let j=0;j<5;j++){const xx=x+14+j*(w-28)/4,yy=y-h+2+Math.abs(j-2)*3;rect(c,xx,yy,2,7,dark);rect(c,xx+2,yy,3,1,light);}
 if(cracked){poly(c,[[x+w-12,y-h+3],[x+w+3,y-h+2],[x+w+3,y-h+20],[x+w-6,y-h+14]],'#384e50');rect(c,x+w-10,y-h+7,2,6,dark);}
 for(let j=0;j<4;j++){const xx=x+4+(j%2?2:w-12);rect(c,xx,y-4-j*6,3,4,p.leaf);}
}
function brokenPillar(c,x,y,h,p){poly(c,[[x-13,y],[x-10,y-7],[x-10,y-h+8],[x-6,y-h],[x+7,y-h+3],[x+10,y-h+8],[x+9,y-7],[x+14,y]],p.dark);rect(c,x-8,y-h+8,16,h-13,p.mid);rect(c,x-8,y-h+10,3,h-19,p.lite);for(let k=0;k<h/9;k++){rect(c,x-8,y-9-k*9,15,1,p.dark);rect(c,x-6,y-10-k*9,11,1,p.lite);}moss(c,x-11,y,p,.75);}
function rootTree(c,x,y,h,p){
 const s=h/100;
 poly(c,[[x-32*s,y],[x-14*s,y-14*s],[x-10*s,y-46*s],[x-15*s,y-75*s],[x-24*s,y-88*s],[x-17*s,y-h],[x-4*s,y-77*s],[x+5*s,y-h],[x+12*s,y-h],[x+7*s,y-62*s],[x+19*s,y-79*s],[x+25*s,y-77*s],[x+12*s,y-52*s],[x+13*s,y-14*s],[x+31*s,y]],p.dark);
 poly(c,[[x-16*s,y],[x-5*s,y-25*s],[x-7*s,y-68*s],[x-13*s,y-86*s],[x-7*s,y-85*s],[x+1*s,y-61*s],[x+2*s,y-40*s],[x+7*s,y-10*s],[x+22*s,y]],'#554453');
 poly(c,[[x-2*s,y-8*s],[x-2*s,y-45*s],[x-7*s,y-65*s],[x-4*s,y-71*s],[x+2*s,y-47*s],[x+2*s,y-18*s],[x+9*s,y-3*s]],'#806577');
 for(let i=0;i<8;i++){const yy=y-(11+i*9)*s,xx=x-8*s+((i*7)%5)*s;rect(c,xx,yy,2*s,5*s,'#946d78');}
 // Low glowing fungi at rooted bases, not across combat lanes.
 for(let i=0;i<4;i++){let xx=x-21*s+i*11*s,yy=y-3*s-(i%2)*5*s;rect(c,xx,yy-6*s,2*s,6*s,'#b7979a');rect(c,xx-3*s,yy-8*s,8*s,3*s,'#8a709a');rect(c,xx-1*s,yy-9*s,4*s,1*s,'#d9b1d1');}
}
function battlement(c,x,y,w,h,p,tower=false){
 const top=y-h;rect(c,x,y-h,w,h,p.dark);rect(c,x+3,top+4,w-6,h-4,p.mid);rect(c,x+3,top+4,4,h-4,p.lite);
 rect(c,x-3,top,w+6,7,p.dark);rect(c,x-3,top,w+6,2,p.lite);
 for(let i=0;i<w/12;i++){const xx=x+i*12;rect(c,xx,top-7,8,8,p.mid);rect(c,xx,top-8,8,2,p.lite);}
 for(let j=0;j<h/9;j++){let yy=top+8+j*9;rect(c,x+4,yy,w-8,1,p.dark);for(let xx=x+8+(j%2)*8;xx<x+w-5;xx+=16){rect(c,xx,yy,1,8,p.dark);rect(c,xx+1,yy+1,5,1,p.lite);}}
 if(tower){for(let i=0;i<2;i++){const xx=x+w/2-4,yy=top+19+i*24;rect(c,xx,yy,8,14,p.dark);rect(c,xx+2,yy-3,4,5,p.dark);rect(c,xx+5,yy+1,1,12,'#b98765');}}
}
function drawMid(c,st){
 const p=pal[st];
 if(st===0){for(let x=-20;x<S+40;x+=32){let h=55+hash(x,2,st)*39;pine(c,x,116,h,p.dark,p.mid,p.far);}for(let x=36;x<S;x+=130)broadleaf(c,x,116,76,p.dark,p.leaf,p.lite);}
 if(st===1){rect(c,0,104,S,13,'#496e70');for(let i=0;i<38;i++){const x=i*21,y=105+(i%3)*4;rect(c,x,y,12,1,'#8aa0a0');}for(let i=0;i<7;i++)oldArch(c,i*112-34,110,88,64+hash(i,8,1)*13,p,{cracked:i%3===1});}
 if(st===2){for(let i=0;i<10;i++){const x=i*83-22;rootTree(c,x,116,78+hash(i,8,2)*22,p);}}
 if(st===3){for(let i=0;i<4;i++){const x=i*192-14;battlement(c,x,116,192,53,p);battlement(c,x+12,116,51,91,p,true);battlement(c,x+136,116,46,77,p,true);}}
}
function drawNear(c,st){
 const p=pal[st];
 if(st===0){
  for(const [x,h,t]of [[12,92,1],[125,76,0],[236,86,1],[373,92,0],[500,82,1],[660,98,0],[758,86,1]]){t?broadleaf(c,x,116,h,p.dark,p.leaf,p.lite):pine(c,x,116,h,p.dark,p.leaf,p.lite);}
  for(let i=0;i<21;i++)moss(c,i*37,116,p,.65+hash(i,4,0)*.5);
 }else if(st===1){
  // Fallen crossing with arched central river section and visible bank foliage.
  for(const [x,h]of [[35,83],[185,61],[322,91],[493,63],[685,79]])brokenPillar(c,x,117,h,p);
  for(let i=0;i<3;i++)oldArch(c,78+i*268,113,110,87,p,{cracked:i===1});
  for(let i=0;i<13;i++)moss(c,i*56+11,118,p,1);
 }else if(st===2){
  for(const [x,h]of [[52,115],[243,101],[438,111],[634,120],[770,106]])rootTree(c,x,117,h,p);
  for(let i=0;i<18;i++){const x=i*43,y=116;poly(c,[[x-8,y],[x-2,y-4],[x+5,y-4],[x+9,y]],p.dark);rect(c,x,y-3,5,2,p.lite);}
 }else{
  // A single fort curtain per repeated 768px stretch, large recessed gate and banners.
  battlement(c,0,116,S,67,p);
  for(const x of [14,698])battlement(c,x,116,58,101,p,true);
  for(const x of [174,558])battlement(c,x,116,37,82,p,true);
  for(const x of [302,494]){
   const y=116;poly(c,[[x,y],[x,y-53],[x+13,y-71],[x+27,y-75],[x+41,y-66],[x+51,y-49],[x+51,y]],p.dark);
   for(let i=0;i<7;i++)rect(c,x+4+i*7,y-49,3,49,'#857063');rect(c,x+2,y-13,47,3,'#998170');
   rect(c,x+2,y-50,47,4,'#a38b79');rect(c,x+3,y-51,43,1,'#cfaa90');
  }
  for(const x of [106,234,402,640]){rect(c,x-2,51,23,3,'#a88c73');poly(c,[[x,54],[x+18,54],[x+18,90],[x+9,99],[x,90]],'#9c5754');poly(c,[[x+4,57],[x+14,57],[x+14,86],[x+9,92],[x+4,86]],'#bd725a');rect(c,x+8,63,2,17,'#f1c078');rect(c,x+5,70,8,2,'#f1c078');}
  for(const x of [80,270,374,460,626]){rect(c,x,98,3,17,p.dark);rect(c,x-3,96,9,4,'#8b6848');rect(c,x-1,93,5,5,'#dd925d');rect(c,x+1,91,2,5,'#ffe4a7');}
 }
}
function drawGround(c,st){
 const p=pal[st],stone=st===1||st===3;rect(c,0,114,S,102,p.soil);rect(c,0,119,S,6,p.edge);rect(c,0,121,S,3,p.lite);
 rect(c,0,125,S,69,p.lane);rect(c,0,190,S,4,p.laneDark);rect(c,0,194,S,4,p.edge);rect(c,0,198,S,18,p.dark);
 if(stone){
  const rows=[125,134,145,160,177,193];
  for(let j=0;j<rows.length-1;j++){
   const yy=rows[j],hh=rows[j+1]-yy,ww=25+j*7;rect(c,0,yy,S,1,p.laneDark);rect(c,0,yy+1,S,1,st===1?'#c3b69f':'#baa291');
   for(let x=-ww+j*13;x<S;x+=ww){rect(c,x,yy,1,hh,p.laneDark);rect(c,x+1,yy+2,1,hh-3,st===1?'#bcb49e':'#bda498');if(hash(x,j,st)>.8)rect(c,x+ww*.4,yy+hh*.55,7,1,p.laneDark);}
  }
 }else{
  for(let i=0;i<115;i++){
   const x=r(hash(i,5,st)*S),y=126+r(hash(i,9,st)*62),len=2+r(hash(i,4,st)*8);
   rect(c,x,y,len,1,hash(i,8,st)>.53?p.laneDark:st===0?'#bca47c':'#a99385');
   if(i%9===0){rect(c,x+2,y-1,4,1,st===0?'#d0b389':'#b3a093');rect(c,x,y+1,3,1,p.edge);}
  }
 }
 // Native near-edge grass and chipped stone: stay entirely outside the belt.
 for(let i=0;i<65;i++){
  const x=r(hash(i,7,st)*S),y=i%2?116+r(hash(i,1,st)*5):196+r(hash(i,2,st)*8);
  rect(c,x,y,6+i%5,1,p.lite);rect(c,x+1,y-1,2,1,p.leaf);
 }
 if(st===2)for(let i=0;i<12;i++){const x=i*65+12,y=i%2?122:198;poly(c,[[x-5,y],[x-5,y-3],[x,y-9],[x+4,y-3],[x+7,y]],'#48455d');poly(c,[[x-3,y-1],[x,y-7],[x+2,y-2]],'#a1a3c4');}
}
function createCanvas(ctx,w,h){
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);
 const doc=ctx?.canvas?.ownerDocument;if(!doc)return null;const c=doc.createElement('canvas');c.width=w;c.height=h;return c;
}
const stageCache=new WeakMap();
function layers(ctx,st){
 let c=stageCache.get(ctx);if(!c){c=new Map();stageCache.set(ctx,c);}if(c.has(st))return c.get(st);
 const result=[];for(const [name,fn]of [['far',drawFar],['mid',drawMid],['near',drawNear],['ground',drawGround]]){
  const cv=createCanvas(ctx,S,H);if(!cv)return null;const pc=cv.getContext('2d');pc.imageSmoothingEnabled=false;fn(pc,st);result.push(cv);
 }
 c.set(st,result);return result;
}
function tileStrip(ctx,cv,shift){
 const x=-r(mod(shift,S));ctx.drawImage(cv,x,0);if(x+S<W)ctx.drawImage(cv,x+S,0);
}
export function drawIronwoodStageBackdrop(ctx,cam,stage,{arena=A,stageCount=4,gateOpen=false,tiles=null,drawTile=null,text=null}={}){
 const n=mod(Number.isFinite(stage)?Math.floor(stage):0,4),camera=Number(cam)||0,p=pal[n],local=camera-stage*arena;ctx.save();ctx.imageSmoothingEnabled=false;
 const cv=layers(ctx,n);
 if(cv){tileStrip(ctx,cv[0],local*.12);tileStrip(ctx,cv[1],local*.32);tileStrip(ctx,cv[2],local*.62);tileStrip(ctx,cv[3],camera);}
 else { // Headless/testing contexts can draw a bounded, non-cached native scene.
  drawFar(ctx,n);drawMid(ctx,n);drawNear(ctx,n);drawGround(ctx,n);
 }
 // The encounter boundary keeps precisely the prior collision coordinate.
 const gateX=(stage+1)*arena-17-camera;
 if(stage<stageCount-1&&gateX>-25&&gateX<W+30){
  rect(ctx,gateX-5,104,10,92,p.dark);rect(ctx,gateX-3,104,4,92,p.lite);rect(ctx,gateX-8,104,16,5,'#dec393');
  if(!gateOpen){for(let k=0;k<5;k++)rect(ctx,gateX-11+k*5,118,3,74,'#524e48');rect(ctx,gateX-12,137,24,5,'#986a55');}
  else {rect(ctx,gateX-9,111,17,5,'#6ebd99');text?.(ctx,'GO >',gateX-8,89,'#d0f4ae',1,'center');}
 }
 const lamp=stage*arena+64-camera;if(tiles&&lamp>=-30&&lamp<W+20)drawTile?.(ctx,tiles,{id:'lantern',x:lamp,y:98,scale:1.5});
 ctx.restore();return true;
}
const GL={
 'I':['111','010','010','010','010','010','111'],
 'R':['11110','10001','10001','11110','10100','10010','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],
 'N':['10001','11001','10101','10101','10011','10001','10001'],
 'W':['10001','10001','10001','10101','10101','11011','10001'],
 'D':['11110','10001','10001','10001','10001','10001','11110'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],
 'G':['01111','10000','10000','10111','10001','10001','01111'],
};
function logo(ctx,value,y,size){
 const letters=[...value].map(s=>GL[s]);const width=letters.reduce((n,a)=>n+(a[0].length+1)*size,0)-size;let x=r((W-width)/2),blocks=[];
 for(const rows of letters){for(let j=0;j<7;j++)for(let i=0;i<rows[j].length;i++)if(rows[j][i]==='1')blocks.push([x+i*size,y+j*size,j]);x+=(rows[0].length+1)*size;}
 for(let [x,y]of blocks)rect(ctx,x-3,y-2,size+6,size+6,'#201d29');for(let [x,y]of blocks)rect(ctx,x-1,y+2,size+2,size+3,'#8d4e39');
 for(let [x,y,j]of blocks){rect(ctx,x,y,size,size,['#eee2a4','#ffe9a9','#eace86','#e2b666','#c9965e','#b8754c','#e4ad72'][j]);if(j<2)rect(ctx,x,y,size,1,'#fff2c6');}
}
export function loadIronwoodCover(){
 if(typeof Image==='undefined')return Promise.resolve(null);
 return new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=IRONWOOD_TITLE_URL.href;});
}
export function drawIronwoodTitle(ctx,cover,{time=0,highScore=0,text=null}={}){
 if(!ctx)return false;
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(cover&&(cover.complete!==false)&&(cover.naturalWidth||cover.width)>0){ctx.drawImage(cover,0,0,W,H);}
 else {rect(ctx,0,0,W,H,'#253b39');drawFar(ctx,0);drawMid(ctx,0);drawGround(ctx,0);}
 // Strong silhouette logo with a shallow shadow plate: cover illustration stays
 // visible behind the letterforms and the bottom call-to-action.
 logo(ctx,'IRONWOOD',9,4);logo(ctx,'SIEGE',42,3);
 rect(ctx,100,67,184,10,'#24212c');rect(ctx,145,65,94,1,'#d8ae73');text?.(ctx,'THE KING HAS SEALED THE WILDS',192,69,'#f1d9a3',1,'center');
 rect(ctx,108,184,168,30,'#161b23');rect(ctx,110,185,164,27,'#ab774b');rect(ctx,112,187,160,23,'#252737');
 const pulse=Math.sin(time*3.5)>.12?'#fff1bc':'#edca83';
 text?.(ctx,'PRESS START',192,188,pulse,2,'center');
 text?.(ctx,'A / ENTER',192,203,'#dbcfb5',1,'center');
 if(highScore>0){rect(ctx,4,202,82,11,'#211e29');text?.(ctx,'BEST '+String(Math.floor(highScore)).padStart(6,'0'),7,204,'#edd09e',1,'left');}
 ctx.restore();return true;
}
