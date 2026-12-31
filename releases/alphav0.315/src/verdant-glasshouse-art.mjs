import {VERDANT_BOUNDS as W,VERDANT_FLOOR as F,VERDANT_POND as P,VERDANT_ISLAND as I,VERDANT_BRIDGES as BR,VERDANT_BEDS as BEDS,VERDANT_TREE,VERDANT_HEARTH,inEllipse,onBridge} from './verdant-glasshouse-layout.mjs';
import {drawForestTree} from './forest-tree-art.mjs';
import {drawEasterButterfly} from './woodland-butterfly-art.mjs';
import {drawFlooHearth} from './floo-art.mjs';
import {drawFlooRune} from './floo-knowledge.mjs';
import {flooFireTint} from './digital-floo.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
// Hand-placed structural forms, seeded detail and reusable pre-baked layers.
// No expensive world-wide drawing, shaders or per-frame allocations of canvases.
const TAU=Math.PI*2;
const fix=(x)=>Math.round(x);
const rand=(a,b)=>{const q=Math.sin(a*127.1+b*311.7+81.9)*43758.5453;return q-Math.floor(q);};
const r=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(fix(x),fix(y),Math.ceil(w),Math.ceil(h));};
const poly=(c,points,col)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),col);
function line(c,x,y,X,Y,w,color){let steps=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)));for(let a=0;a<=steps;a++)r(c,x+(X-x)*a/steps-w/2,y+(Y-y)*a/steps-w/2,w,w,color);}
function ellipse(c,x,y,rx,ry,color){for(let v=-ry;v<=ry;v+=1){const half=rx*Math.sqrt(Math.max(0,1-v*v/(ry*ry)));if(half>=.8)r(c,x-half,y+v,half*2,1,color);}}
const garden=['#183b2b','#245538','#356c39','#519344','#76b54d','#a1cf64','#c7e17b','#e9ec95'];
const blooms=[['#704564','#b86c87','#e69bad','#ffd7d1'],['#874631','#d37a42','#f8b25e','#ffdd8c'],['#434f74','#7775a7','#bbb1db','#e6d6f3'],['#7b6339','#bfa351','#ecce71','#fff3ad']];
const stone=['#666f60','#788171','#858b76','#a5a38a','#c3bda0','#d4c9ac'];
const frame=['#253e37','#38594d','#66826b','#9d9875','#cab989','#eadca8'];
const water=['#104c5c','#176f80','#238f94','#3aaba8','#76d0bd','#c0f4d6'];
const canvas=(w,h)=>{const s=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');s.width=w;s.height=h;let c=s.getContext('2d');c.imageSmoothingEnabled=false;return s;};
function tile(c,x,y,w,h,s){
 r(c,x,y,w,h,stone[Math.floor(rand(s,x+y)*3)+1]);r(c,x,y,w,1,'#d6c8a188');r(c,x,y,1,h,'#b7a98b88');r(c,x+1,y+h-1,w-1,1,'#505d5487');
 for(let k=0;k<4;k++){let xx=x+3+rand(s,k)*Math.max(1,w-7),yy=y+2+rand(s+5,k)*Math.max(1,h-4);r(c,xx,yy,1+Math.floor(rand(k,s)*4),1,rand(s,k+3)>.45?'#d2c7a951':'#5e6f626a');}
}
function gravel(c,x,y,s){r(c,x,y,2+rand(s,4)*3,1,rand(s,8)>.5?'#a2ab7c':'#7f886a');}
function leaf(c,x,y,dx,dy,size,pal=garden){
 const ex=x+dx*size,ey=y+dy*size,h=size*.31,ox=-dy*h,oy=dx*h;
 poly(c,[[x,y],[x+dx*size*.24+ox,y+dy*size*.24+oy],[ex,ey],[x+dx*size*.46-ox,y+dy*size*.46-oy]],pal[1]);
 poly(c,[[x,y],[x+dx*size*.3+ox*.75,y+dy*size*.3+oy*.75],[ex,ey],[x+dx*size*.5-ox*.77,y+dy*size*.5-oy*.77]],pal[3]);
 line(c,x,y,ex,ey,1,pal[5]);
 if(size>8)r(c,x+dx*size*.48+ox*.44,y+dy*size*.48+oy*.44,2,1,pal[6]);
}
function fern(c,x,y,s,seed){
 ellipse(c,x,y+1,s*.54,s*.19,'#233b31a0');
 for(let k=0;k<7;k++){
  const a=(k-3)*.37,dx=Math.sin(a),dy=-Math.cos(a),len=s*(.76+rand(seed,k)*.32);
  const ex=x+dx*len,ey=y+dy*len;line(c,x,y,ex,ey,1,garden[4]);
  for(let f=1;f<6;f++){const t=f/7,z=len*.19*(1-t*.65),xx=x+dx*len*t,yy=y+dy*len*t;
   leaf(c,xx,yy,-dy,dx,z,garden);leaf(c,xx,yy,dy,-dx,z,garden);
  }
 }
}
function flower(c,x,y,s,seed,type){
 let stem=3+Math.floor(rand(seed,63)*7)*s,xx=x+(rand(seed,45)-.5)*3,yy=y-stem;
 line(c,x,y,xx,yy,1,garden[3]);leaf(c,x,y-2,-.9,-.45,4*s);leaf(c,x,y-4,.89,-.36,3*s);
 const pal=blooms[type%blooms.length],q=Math.max(1,fix(2*s));ellipse(c,xx,yy,q+1,q+1,pal[0]);
 r(c,xx-q,yy-q+1,q*2+1,q*2-1,pal[1]);r(c,xx-q+1,yy-q,q*2-1,q*2+1,pal[2]);r(c,xx,yy,1,1,pal[3]);r(c,xx-1,yy-q,2,1,pal[3]);
}
function tropical(c,x,y,s,seed){
 ellipse(c,x,y+1,s*.53,s*.17,'#1a32269f');
 const palette=['#172e25','#305539','#436d35','#598e42','#82ae53','#a7cb65','#c9d978','#dded8c'];
 for(let n=0;n<7;n++){const a=-Math.PI*.9+n*Math.PI*.13+(rand(seed,n)-.5)*.12,dx=Math.cos(a),dy=Math.sin(a);leaf(c,x,y,dx,dy,s*(.6+rand(seed,n+3)*.55),palette);}
}
function stemVine(c,x,y,dx,dy,n,seed){
 for(let i=0;i<n;i++){let a=x+dx*i+Math.round(Math.sin(i*.65+seed)*4),b=y+dy*i;line(c,a,b,a+dx,b+dy,2,'#475e3a');let side=i%2?1:-1;leaf(c,a,b,side*.84,-.45,5+Math.floor(rand(seed,i)*6));if(rand(seed,i+4)>.89)flower(c,a,b,1,seed+i,1);}
}
function wallPanes(c){
 // A distant blue-green silhouette is seen only through the framed glass.
 r(c,29,15,722,148,'#203c3c');r(c,35,20,710,142,'#345f60');
 for(let i=0;i<23;i++){const x=38+i*31,h=40+rand(i,50)*50;poly(c,[[x-16,163],[x-22,163-h*.6],[x,163-h],[x+18,163-h*.47],[x+27,163]],i%3?'#497c73':'#3b6e69');}
 // Barrel-vault panes: backdrop is fully transparent-looking, but all pixels are
 // baked. Hand placed radial panes convey volume and a curved roof.
 const mid=390,roof=32,shoulder=77;
 for(let row=0;row<3;row++)for(let col=0;col<18;col++){
  let x=39+col*39,y=25+row*43;
  let curve=(Math.abs((x+19-mid)/350)**2)*21;let y1=y+curve;
  const colors=['#80bec0','#7bb6b6','#91c6c3','#69a7af','#9dcfc2'];
  r(c,x+1,y1+2,37,40,colors[Math.floor(rand(col,row)*colors.length)]+'76');
  if((col+row)%3===0)poly(c,[[x+8,y1+3],[x+16,y1+3],[x+33,y1+40],[x+22,y1+40]],'#c8eee052');
  r(c,x+1,y1+3,2,35,'#d4ecce43');
 }
 for(let i=0;i<=18;i++){let x=39+i*39,dy=21*Math.pow(Math.abs((x-mid)/350),2);line(c,x,25+dy,x,162,5,frame[0]);line(c,x-1,25+dy,x-1,161,2,frame[3]);line(c,x-1,25+dy,x-1,161,1,frame[4]);}
 for(let i=0;i<4;i++){const top=26+i*43;for(let j=0;j<18;j++){let x=39+j*39,X=x+39,y=top+21*Math.pow(Math.abs((x-mid)/350),2),Y=top+21*Math.pow(Math.abs((X-mid)/350),2);line(c,x,y,X,Y,4,frame[0]);line(c,x,y-1,X,Y-1,2,frame[3]);}}
 // Deep wall ribs and elegant double arch behind the tree; decorative brass.
 for(const [cx,rx,ry] of [[390,190,95],[390,166,78]]){
  for(let i=0;i<52;i++){let a=Math.PI+i*Math.PI/52,b=Math.PI+(i+1)*Math.PI/52,x=cx+rx*Math.cos(a),y=148+ry*Math.sin(a),X=cx+rx*Math.cos(b),Y=148+ry*Math.sin(b);line(c,x,y,X,Y,8,frame[0]);line(c,x-1,y-2,X-1,Y-2,4,frame[3]);line(c,x-1,y-3,X-1,Y-3,1,frame[5]);}
  for(const x of[cx-rx,cx+rx]){r(c,x-5,145,10,31,frame[0]);r(c,x-4,145,4,29,frame[3]);r(c,x-3,146,1,26,frame[5]);}
 }
 for(const x of[40,131,235,545,649,740]){
  r(c,x-5,81,10,96,frame[0]);r(c,x-4,80,5,94,frame[2]);r(c,x-5,77,10,6,frame[3]);r(c,x-7,172,14,7,frame[0]);r(c,x-5,171,10,3,frame[3]);r(c,x-3,87,1,79,frame[4]);
 }
 // Sill and wall masonry. A few deliberate trailing vines break straight lines.
 r(c,24,157,732,12,'#354c3c');r(c,28,158,724,4,'#b8b18b');r(c,28,163,724,8,'#62786a');
 for(let x=30;x<748;x+=27){r(c,x,166,25,6,'#7b8f77');r(c,x,165,22,1,'#bfb797');}
 for(const [x,y,dx,n,seed] of[[49,17,1.6,35,1],[93,32,.8,27,2],[702,19,-1,32,4],[739,32,-.6,28,6],[235,32,1,24,9],[548,32,-1.1,24,10]])stemVine(c,x,y,dx,4,n,seed);
 // Hanging basket chains and rims.
 for(const [x,y,s] of[[148,98,16],[272,92,15],[508,92,15],[632,98,16]]){
  line(c,x-10,y-21,x,y,1,'#4e6451');line(c,x+10,y-21,x,y,1,'#4e6451');r(c,x-13,y-3,26,5,'#493e38');r(c,x-12,y-4,24,3,'#9c8257');poly(c,[[x-11,y],[x+11,y],[x+7,y+11],[x-6,y+11]],'#795940');
  r(c,x-6,y+10,13,2,'#b48b58');for(let k=0;k<6;k++){let X=x-10+k*4,Y=y+3;stemVine(c,X,Y,Math.sign(k-2.5)*.6,2,5+Math.floor(rand(s,k)*6),x+k);}
 }
}
function pond(c){
 // Ornamental stepped coping is irregular enough to read as old masonry.
 ellipse(c,P.x,P.y+4,P.rx+11,P.ry+9,'#4b665d');ellipse(c,P.x,P.y,P.rx+8,P.ry+7,'#899782');
 ellipse(c,P.x,P.y-2,P.rx+4,P.ry+3,'#c5bd9c');ellipse(c,P.x,P.y,P.rx,P.ry,water[0]);
 for(let yy=-P.ry;yy<=P.ry;yy+=2){const half=P.rx*Math.sqrt(Math.max(0,1-Math.pow(yy/P.ry,2)));if(half<2)continue;let t=(yy+P.ry)/(P.ry*2);
  let k=t<.23?0:t<.57?1:t<.81?2:1;r(c,P.x-half+2,P.y+yy,half*2-4,2,water[k]);
  if(yy%6===0)for(let j=0;j<6;j++){let x=P.x-half+5+rand(yy,j)*Math.max(1,half*2-18);r(c,x,P.y+yy,8+rand(yy,j+10)*13,1,water[3]+'52');}
 }
 // Sparse reflected mullions and the shadow of the vault, clipped to the water.
 for(let j=0;j<12;j++){const x=P.x-201+j*36;for(let k=0;k<18;k++){let y=P.y-77+k*9,X=x+Math.round(Math.sin(k*.77+j)*3);if(inEllipse(P,X,y,-7))r(c,X,y,2,7,'#b5d8bc28');}}
 for(let j=0;j<64;j++){const a=j*TAU/64,xx=P.x+Math.cos(a)*(P.rx+4),yy=P.y+Math.sin(a)*(P.ry+3);line(c,xx,yy,xx+4*Math.cos(a),yy+4*Math.sin(a),1,'#596d60');
  if(Math.sin(a)>.21){const x=P.x+Math.cos(a)*(P.rx+7),y=P.y+Math.sin(a)*(P.ry+6),x2=P.x+Math.cos(a+TAU/64)*(P.rx+7),y2=P.y+Math.sin(a+TAU/64)*(P.ry+6);line(c,x,y+3,x2,y2+3,3,j%3?'#667c70':'#738775');line(c,x,y+1,x2,y2+1,1,'#aaa789');}
 }
 ellipse(c,I.x,I.y+7,I.rx+4,I.ry+5,'#2e5557');ellipse(c,I.x,I.y+4,I.rx+1,I.ry+3,'#637d6c');ellipse(c,I.x,I.y,I.rx,I.ry,'#b7ae8c');
 ellipse(c,I.x,I.y-2,I.rx-5,I.ry-5,'#78934d');ellipse(c,I.x,I.y-1,I.rx-10,I.ry-9,'#91ac60');
 for(let j=0;j<25;j++){let a=j*TAU/25,x=I.x+Math.cos(a)*(I.rx-2),y=I.y+Math.sin(a)*(I.ry-1);line(c,x,y,x-4*Math.cos(a),y-4*Math.sin(a),1,'#5e7158');}
 // Mossy stone border at the tree's crown island and a soft clear walkway ring.
 for(let i=0;i<370;i++){let a=rand(i,41)*TAU,rr=Math.sqrt(rand(i,42)),x=I.x+Math.cos(a)*rr*(I.rx-10),y=I.y+Math.sin(a)*rr*(I.ry-9);r(c,x,y,1+rand(i,44)*2,1,rand(i,43)>.53?'#a9b477':'#687c4c');}
 ellipse(c,VERDANT_TREE.x+12,VERDANT_TREE.y+3,42,17,'#495d3b89');
 // A raised stone root bed visually signals the trunk's circular blocker.
 ellipse(c,390,287,27,15,'#50694a');ellipse(c,390,286,24,12,'#655236');
 // Soft stepping stones inlaid into the island turf, centered on the actual
 // clear navigable route around either side of the living trunk.
 for(const [x,y,rx] of [[390,344,11],[425,329,9],[450,308,10],[434,287,8],[409,254,10],[374,253,9],[349,281,8],[350,306,9],[365,328,8]]){ellipse(c,x,y+1,rx,4,'#607c4b');ellipse(c,x,y-1,rx-1,4,'#b2b88c');r(c,x-rx*.4,y-3,rx*.72,1,'#d9d6ad');}for(let i=0;i<22;i++){let x=367+rand(i,55)*43,y=280+rand(i,56)*15;if(Math.hypot((x-390)/2,y-287)<11)r(c,x,y,3,1,'#a08250');}
}
const pads=[];
for(let j=0;j<72;j++){let x=P.x+(rand(j,220)-.5)*P.rx*1.9,y=P.y+(rand(j,221)-.5)*P.ry*1.75;if(inEllipse(P,x,y,-11)&&!inEllipse(I,x,y,12)&&!onBridge(x,y,-8))pads.push({x:fix(x),y:fix(y),s:5+rand(j,222)*6,flower:j%6===0,seed:j});}
function lily(c,x,y,s,seed,flowering){
 ellipse(c,x+1,y+1,s,s*.55,'#104955');ellipse(c,x,y,s,s*.5,'#497c4c');ellipse(c,x,y-1,s-1,s*.37,'#80ad62');
 poly(c,[[x,y],[x+s,y-1],[x+s*.86,y+3]],water[1]);r(c,x-s*.61,y-2,s*.6,1,'#c8d982');line(c,x,y,x-s*.75,y,1,'#b1c979');
 if(flowering){const C=blooms[0];ellipse(c,x-1,y-3,3.5,2.5,C[1]);r(c,x-3,y-6,2,4,C[2]);r(c,x,y-7,2,6,C[2]);r(c,x+2,y-5,2,3,C[3]);r(c,x-1,y-4,2,1,'#f5e29b');}
}
function pathTiles(c){
 r(c,F.left,F.top,F.right-F.left,F.bottom-F.top,'#7f9276');
 for(let y=F.top;y<F.bottom;y+=16)for(let x=F.left;x<F.right;x+=24){const xx=x+(Math.floor(y/16)%2)*-12;tile(c,xx,y,23,15,x+y);}
 // Narrow brass and green patterned border guides around the perimeter.
 r(c,52,170,676,3,'#777f58');r(c,52,535,676,3,'#777f58');r(c,52,174,3,360,'#777f58');r(c,725,174,3,360,'#777f58');
 for(let j=0;j<260;j++)gravel(c,57+rand(j,52)*665,174+rand(j,53)*353,j);
 // A golden inlay on the southern walk that leads visitors to the Floo hearth.
 for(let y=453;y<538;y+=14)for(const x of [345,432]){r(c,x,y,4,4,'#8e815b');r(c,x+1,y,2,2,'#d3c496');}
}
function bridgeFloor(c,b){
 const vertical=b.kind==='south',w=b.right-b.left,h=b.bottom-b.top;
 // Dark underdeck silhouette and gentle arch are expressed in the rails, not an
 // inconsistent collision elevation. Explorer movement remains planar.
 r(c,b.left-3,b.top+3,w+6,h,'#243e3ea8');r(c,b.left,b.top,w,h,'#654a39');
 if(vertical){for(let y=b.top;y<b.bottom;y+=7){let i=Math.floor((y-b.top)/7);r(c,b.left+2,y,w-4,6, ['#aa8558','#bb9a66','#99754c','#c0a273'][i%4]);r(c,b.left+3,y,w-6,1,'#e0c58d');for(const x of [b.left+5,b.right-7])r(c,x,y+3,2,1,'#493f33');}}
 else{for(let x=b.left;x<b.right;x+=8){let i=Math.floor((x-b.left)/8);r(c,x,b.top+2,7,h-4,['#ae8558','#c0a273','#a17a51','#b59566'][i%4]);r(c,x,b.top+3,1,h-6,'#e0c58d');for(const y of[b.top+5,b.bottom-7])r(c,x+3,y,1,2,'#493f33');}}
}
function rail(c,b,front){
 const v=b.kind==='south',length=v?b.bottom-b.top:b.right-b.left,start=v?b.top:b.left;
 const pos=(z)=>v?[front?b.right-1:b.left+1,z]:[z,front?b.bottom-1:b.top+1];
 for(let q=0;q<length;q+=2){let [x,y]=pos(start+q);const arch=Math.sin(Math.PI*q/length)*7;let [xx,yy]=pos(start+Math.min(length,q+2));let arch2=Math.sin(Math.PI*Math.min(length,q+2)/length)*7;line(c,x,y-9-arch,xx,yy-9-arch2,4,'#644b36');line(c,x,y-11-arch,xx,yy-11-arch2,2,'#bea175');}
 for(let q=0;q<=length;q+=v?25:30){let [x,y]=pos(start+q);let arch=Math.sin(Math.PI*q/length)*7;r(c,x-2,y-12-arch,5,14+arch,'#695039');r(c,x-2,y-12-arch,3,13+arch,'#ad8655');r(c,x-3,y-13-arch,7,3,'#d3ba86');r(c,x-1,y-13-arch,2,1,'#f0d59e');}
}
function bedBase(c,b){
 r(c,b.x-2,b.y+4,b.w+5,b.h+1,'#435b4da0');r(c,b.x,b.y,b.w,b.h,'#566d54');r(c,b.x,b.y,b.w,4,'#d0c19a');r(c,b.x+2,b.y+2,b.w-4,b.h-4,'#8f9b72');
 r(c,b.x+5,b.y+5,b.w-10,b.h-10,'#434f32');r(c,b.x+7,b.y+8,b.w-14,b.h-16,'#54653b');
 for(let x=b.x+2;x<b.x+b.w-2;x+=17){r(c,x,b.y+b.h-4,15,4,'#8c9979');r(c,x,b.y+b.h-4,15,1,'#b7b28c');}
 for(let i=0;i<90;i++){let x=b.x+8+rand(b.seed,i)*Math.max(1,b.w-16),y=b.y+8+rand(b.seed+1,i)*Math.max(1,b.h-16);r(c,x,y,1+rand(i,b.seed)*4,1,rand(i,b.seed+8)>.4?'#667343':'#384c32');}
}
function bedPlants(c,b){
 const positions=[];for(let i=0;i<Math.ceil(b.w*b.h/140);i++){let x=b.x+10+rand(b.seed,i+59)*(b.w-20),y=b.y+15+rand(b.seed+8,i+92)*(b.h-20);positions.push({x:fix(x),y:fix(y),i});}
 positions.sort((a,b)=>a.y-b.y).forEach(({x,y,i})=>{
  const a=rand(b.seed,i);if(b.style==='flowers'){if(a<.27)fern(c,x,y,10+rand(i,b.seed)*9,b.seed+i);else flower(c,x,y,1+rand(i,b.seed+1)*.85,b.seed+i,(i+Math.floor(b.seed/10))%4);}
  else if(a<.57)fern(c,x,y,11+rand(i,b.seed)*16,b.seed+i);else if(a<.93)tropical(c,x,y,13+rand(i,b.seed)*18,b.seed+i);else flower(c,x,y,1.35,b.seed+i,1);
 });
}
function sunRays(c){
 // Dappled diagonal panes on the walkway and pond. Static broad translucent
 // facets sit under all moving actors; no gradient or filters per frame.
 c.save();c.beginPath();c.rect(F.left,F.top,F.right-F.left,F.bottom-F.top);c.clip();
 for(let j=0;j<8;j++){let x=28+j*92;poly(c,[[x,170],[x+32,170],[x+232,540],[x+183,540]],'#d8eab31d');line(c,x+32,170,x+232,540,2,'#ecf0bf22');}
 c.restore();
}
function glassSide(c,x,side){
 // Side supports and vine-covered bases. They are beyond the floor collider.
 const px=side<0?29:731;for(let y=164;y<542;y+=62){r(c,px,y,19,62,'#34584e');r(c,px+2,y,15,61,'#80b6aa66');r(c,px+1,y,17,4,'#bdb28c');r(c,px+2,y+1,2,57,'#d1cf9d');r(c,px+15,y,3,61,'#2f5146');stemVine(c,px+10,y+4,(side<0?1:-1)*.3,3,12,y);}
}
let cached;
export function prepareVerdantArt(){
 if(cached)return cached;
 const ground=canvas(W.w,W.h),c=ground.getContext('2d'),objects=[];
 r(c,0,0,W.w,W.h,'#1b3432');r(c,20,10,740,538,'#395d51');
 wallPanes(c);pathTiles(c);glassSide(c,0,-1);glassSide(c,0,1);pond(c);
 for(const p of pads)lily(c,p.x,p.y,p.s,p.seed,p.flower);
 // Small aquatic reed clusters attach to the pond edge, not the footpath.
 for(const [x,y,seed] of [[196,302,3],[258,404,6],[318,425,8],[548,401,9],[586,363,15],[472,216,16]]){
  if(!onBridge(x,y,-6)){ellipse(c,x,y+1,9,3,'#3e8e81');for(let i=0;i<6;i++){let nx=x-7+i*2.7,ny=y-5-rand(i,seed)*10;line(c,x+Math.sin(i)*3,y,nx,ny,1,'#537846');leaf(c,nx,ny,Math.sin(i)*.8,-.5,5+rand(i,seed+5)*4);if(i%3===0)r(c,nx-1,ny-2,2,3,'#bc7747');}}
 }
 // Add stone urns at the ends of the wide nursery central aisle, visible
 // markers but part of the blocked bed rim itself.
 for(const b of BEDS){bedBase(c,b);const s=canvas(b.w+40,b.h+40),p=s.getContext('2d');p.translate(20-b.x,26-b.y);bedPlants(p,b);objects.push({depth:b.y+b.h-3,plantBed:b,draw:(ctx)=>ctx.drawImage(s,b.x-20,b.y-26)});}
 for(const b of BR){bridgeFloor(c,b);rail(c,b,false);if(b.kind==='east')objects.push({depth:b.bottom-1,draw:ctx=>rail(ctx,b,true)});else { // side rail never crosses a walkable player's feet.
   objects.push({depth:b.bottom-1,draw:ctx=>rail(ctx,b,true)});
 }}
 // Back-left cascade spills from an old tiled basin into the pond. Water
 // strips are drawn dynamically; retaining wall and pool are cached.
 const wx=216,wy=265;
 r(c,wx-28,wy-88,56,77,'#425f59');r(c,wx-26,wy-86,52,76,'#769589');
 for(let y=wy-84;y<wy-12;y+=10){for(let x=wx-25;x<wx+24;x+=13){r(c,x+(y%2),y,11,8,stone[Math.floor(rand(x,y)*stone.length)]);r(c,x,y,10,1,'#d0c6a38c');}}
 r(c,wx-32,wy-88,64,5,'#5d7466');r(c,wx-31,wy-89,62,2,'#c2c7a2');r(c,wx-20,wy-77,40,8,'#305a61');r(c,wx-18,wy-76,36,2,'#91cbbb');ellipse(c,wx,wy+8,29,9,'#4eada7');
 // The big tree is native oak art in a single cached sprite so the overhead
 // canopy doesn't rerasterize every frame on handheld.
 const ts=canvas(330,220),tc=ts.getContext('2d');tc.translate(165-VERDANT_TREE.x,207-VERDANT_TREE.y);drawForestTree(tc,VERDANT_TREE,0,{});
 // Warm canopy highlights: remap native oak leaf hues once. Preserve all
 // bark, outlines, transparent pixels and sprite edges; this is a palette pass,
 // not a blurry filter. A fixed light direction suggests the sunlit glass roof.
 const pixels=tc.getImageData(0,0,ts.width,ts.height),data=pixels.data;
 for(let i=0;i<data.length;i+=4){if(data[i+3]&&data[i+1]>data[i]+3&&data[i+1]>data[i+2]+6){const x=(i/4)%ts.width,y=Math.floor(i/4/ts.width),lit=.82+Math.max(0,1-(x+y)/(ts.width+ts.height)*1.55);data[i]=Math.min(255,data[i]+Math.round(16*lit));data[i+1]=Math.min(255,data[i+1]+Math.round(25*lit));data[i+2]=Math.min(255,data[i+2]+Math.round(5*lit));}}
 tc.putImageData(pixels,0,0);
 objects.push({depth:VERDANT_TREE.y,tree:true,draw:ctx=>ctx.drawImage(ts,VERDANT_TREE.x-165,VERDANT_TREE.y-207)});
 // Clusters planted on the tree island, kept at perimeter visually and off the major bridge routes.
 const florals=canvas(238,150),fc=florals.getContext('2d');fc.translate(119-I.x,75-I.y);
 for(let j=0;j<47;j++){const a=rand(j,81)*TAU,rad=.71+rand(j,82)*.13,x=I.x+Math.cos(a)*I.rx*rad,y=I.y+Math.sin(a)*I.ry*rad;if(onBridge(x,y,-12))continue;
  if(rand(j,114)<.4)fern(fc,x,y,5+rand(j,84)*9,j+79);else flower(fc,x,y,1.15,j+99,j%4);}
 // Island planting is a ground decorative layer, feet may walk through tiny herbs.
 c.drawImage(florals,I.x-119,I.y-75);sunRays(c);
 // Cedar planter and low side glass framing grounds the bottom silhouette.
 r(c,20,545,740,7,'#283f35');r(c,23,545,734,2,'#817a5b');
 cached={ground,objects};return cached;
}
export function drawVerdantWater(c,time){
 // Quantized motion and bounded sprite count. Draws only on open water.
 const tick=Math.floor((time||0)*12),wx=216,wy=265;
 for(let j=0;j<13;j++){const x=wx-17+j*3,top=wy-76,phase=(tick*3+j*9)%81;
  r(c,x,top,2+(j%2),78,'#59c8c087');r(c,x,top+phase,1,Math.min(12,78-phase),'#c8f3deab'); if(j%3===0)r(c,x+1,top+(phase+26)%76,1,6,'#efffe9ad');
 }
 for(let j=0;j<17;j++){const q=(tick+j*5)%19,x=wx-25+j*3,y=wy+4+Math.round(Math.sin(j)*3)+Math.floor(q/6);r(c,x,y,3+(j%3),1,q<10?'#a8e9d9':'#58aaa8');}
 for(let j=0;j<38;j++){const x=P.x+(rand(j,91)-.5)*P.rx*1.75,y=P.y+(rand(j,92)-.5)*P.ry*1.75;if(!inEllipse(P,x,y,-12)||inEllipse(I,x,y,9)||onBridge(x,y,-7))continue;
  if(((tick+j*3)%31)<18)r(c,x+Math.sin((tick+j)*.1)*2,y,4+((tick+j)%7),1,j%3?'#77bcb28a':'#c2f1d077');
 }
}
export function drawVerdantFloo(c,t,g){
 const a=VERDANT_HEARTH;c.save();c.translate(a.x,a.y);
 // A conservatory hearth set on an aged green and gold tile plinth.
 ellipse(c,0,7,32,9,'#4c66519e');r(c,-29,-3,58,7,'#657a53');r(c,-27,-3,54,2,'#d2c28d');
 drawFlooHearth(c,t,flooFireTint(g,a.id),true,g.trainTest?.hearthLit?.[a.id]??true);drawFlooRune(c,19,-40,true);
 c.restore();
}
function bird(c,x,y,tx,phase){
 // Copperwing: a hand-authored orange garden bird, not a generic dot. The
 // wings articulate as it loops around the glass, with a readable forked tail.
 c.save();c.translate(fix(x),fix(y));const flip=tx<0?-1:1;c.scale(flip,1);const flap=Math.sin(phase),t=flap*7;
 poly(c,[[-6,1],[-3,7],[-11,13],[-10,4],[-13,8],[-12,0]],'#5a3933');
 poly(c,[[-9,2],[-1,-4],[7,-1],[10,2],[6,7],[-2,7],[-8,4]],'#a14b35');
 poly(c,[[-6,1],[0,-4],[6,-2],[7,4],[0,6],[-6,3]],'#ef8c48');
 poly(c,[[-2,0],[-9,-6-t],[-16,-4-t],[-12,-1-t*.4],[-5,4]],'#794a3d');
 poly(c,[[-3,0],[-9,-5-t],[-14,-4-t],[-11,-1-t*.45],[-5,3]],'#f3a25a');
 poly(c,[[1,1],[-1,-5+t*.5],[-5,-9+t],[-9,-7+t],[-5,1],[1,5]],'#b05c3c');
 r(c,-2,1,4,2,'#ffd08c');ellipse(c,6,-1,4,3,'#ed9b55');r(c,8,-2,1,1,'#3d3431');r(c,10,-1,3,1,'#f7d889');r(c,3,-4,3,1,'#f1c280');c.restore();
}
export function verdantCritters(time){
 const t=time||0,a=t*.39, x=390+231*Math.cos(a),groundY=320+76*Math.sin(a),y=groundY-106-14*Math.sin(a*2);
 return [{depth:groundY,draw:c=>ellipse(c,x+10,groundY+2,9,2,'#1b3e3788')},{depth:730,draw:c=>bird(c,x,y,-Math.sin(a),t*13)},
  ...[0,1,2,3].map((i)=>{let base=BEDS[[1,3,4,6][i]],a=t*(.7+i*.09)+i*3.1,x=base.x+base.w*.5+Math.cos(a)*base.w*.28,y=base.y+base.h*.51+Math.sin(a*1.47)*base.h*.24;
   return {depth:y+1,draw:c=>drawEasterButterfly(c,{x,y,altitude:15+Math.sin(a*2)*4,phase:t*11+i,heading:Math.sign(-Math.sin(a)),flying:true})};})];
}
