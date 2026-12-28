import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {TWILIGHT_PYRAMID_CHAMBER,TWILIGHT_PYRAMID_EXIT,TWILIGHT_PYRAMID_FLOOR,voidPyramidChamberBlocked} from './twilight-pyramid-layout.mjs';

const chamber=TWILIGHT_PYRAMID_CHAMBER;
const pixel=2;
const rasterBounds={left:-236,top:-226,width:472,height:414};
const palette={
 void:'#151323',outline:'#191522',wallShadow:'#292238',wall:'#4d3e53',wallLight:'#685369',
 seam:'#302839',floor:['#544552','#655260','#5d4a59','#6b5561'],worn:'#856c79',
 bronzeShade:'#5e424a',gate:'#271d36',
};
const braziers=[[-169,-157],[-99,-160],[99,-160],[169,-157]];
const snap=n=>Math.round(n/pixel)*pixel;
function rect(c,color,x,y,w,h){
 const left=snap(x),top=snap(y);
 c.fillStyle=color;c.fillRect(left,top,Math.max(pixel,snap(x+w)-left),Math.max(pixel,snap(y+h)-top));
}

function clipFloor(c){
 c.beginPath();
 for(let y=-snap(chamber.halfDepth);y<chamber.halfDepth;y+=pixel){
  let half=snap(chamber.halfWidth);
  while(half>0&&voidPyramidChamberBlocked(chamber.x+half-pixel/2,chamber.y+y+pixel/2))half-=pixel;
  if(half>0)c.rect(-half,y,half*2,pixel);
 }
 c.clip();
}

function face(c,color,points){
 c.save();c.scale(pixel,pixel);
 pixelPolygon(c,points.map(([x,y])=>({x:x/pixel,y:y/pixel})),color);
 c.restore();
}

function seam(c,color,points,width=1){
 c.save();c.scale(pixel,pixel);
 const stepped=points.map(([x,y])=>({x:x/pixel,y:y/pixel}));
 for(let i=1;i<stepped.length;i++)pixelLine(c,stepped[i-1],stepped[i],color,width/pixel);
 c.restore();
}

function tileMark(row,column){
 return Math.abs(Math.imul(row+37,73856093)^Math.imul(column+53,19349663))%127;
}

function paintFloor(c){
 const silhouette=TWILIGHT_PYRAMID_FLOOR.map(([x,y])=>[x*1.115,y*1.12+7]);
 face(c,palette.outline,silhouette.map(([x,y])=>[x+5,y+9]));
 face(c,palette.wallShadow,silhouette);
 face(c,palette.wall,silhouette.map(([x,y])=>[x*.98,y*.96-3]));
 face(c,palette.bronzeShade,silhouette.map(([x,y])=>[x*.945,y*.94-2]));
 c.save();clipFloor(c);
 rect(c,palette.seam,-200,-156,400,312);
 for(let row=0;row<15;row++){
  const y=row*22-156;
  for(let column=0;column<13;column++){
   const x=column*37-247+(row%2)*19,mark=tileMark(row,column);
   const edge=x+36,chipped=mark%6===0;
   face(c,palette.floor[mark%4],[[x+2,y],[edge-2,y],[edge,y+2],[edge,y+18],[edge-4,y+20],
    [x+(chipped?6:2),y+20],[x,y+(chipped?14:18)],[x,y+4]]);
   const lip=10+mark%14;
   rect(c,mark%2?palette.worn:'#75616e',x+4,y,lip,2);
   rect(c,'#77616b',x+2,y+2,Math.min(14,lip),2);
   rect(c,'#443646',x+6+mark%14,y+18,12+mark%8,2);
   if(chipped){
    rect(c,'#392c3e',x,y+16,6,4);rect(c,'#75616e',x+4,y+14,6,2);
   }
   if(mark%7===1)seam(c,'#403343',[[x+18,y+4],[x+14,y+8],[x+14,y+12],[x+10,y+16]]);
   if(mark%5<2){
    const chip=x+10+mark%14;
    rect(c,'#78626f',chip,y+8,6,2);rect(c,'#6c5866',chip-4,y+10,8,2);
   }
  }
 }
 // The path is an inlay and leaves the full chamber open for walking.
 face(c,'#6c515a',[[-27,151],[-20,-150],[20,-150],[27,151]]);
 face(c,'#584451',[[-21,151],[-15,-150],[15,-150],[21,151]]);
 for(let y=-139;y<151;y+=14){
  const half=17+(y+125)/75;
  rect(c,'#816060',-half,y,half*2,1);
  const end=Math.round(half)-4;
  rect(c,'#bc9171',-end,y+2,2,3);rect(c,'#bc9171',end-1,y+2,2,3);
 }
 const compass=[[-67,-29],[-43,-54],[43,-54],[67,-29],[67,14],[43,38],[-43,38],[-67,14]];
 face(c,'#3b2b3d',compass.map(([x,y])=>[x*1.1,y*1.13+3]));
 face(c,palette.bronzeShade,compass);
 face(c,'#a58370',compass.map(([x,y])=>[x*.96,y*.94]));
 face(c,'#4b3a55',compass.map(([x,y])=>[x*.91,y*.88]));
 face(c,'#64516a',compass.map(([x,y])=>[x*.8,y*.73]));
 face(c,'#3d304a',compass.map(([x,y])=>[x*.76,y*.68]));
 const emblem=[[0,-40],[43,20],[-43,20]];
 face(c,'#936e73',emblem);
 face(c,'#665267',[[0,-34],[34,16],[0,6],[-34,16]]);
 face(c,'#b58e7c',[[0,-34],[34,16],[0,6]]);
 face(c,'#7c5a6c',[[0,-17],[13,2],[0,11],[-13,2]]);
 face(c,'#d9a98d',[[0,-15],[8,-2],[0,6],[-8,-2]]);
 for(const [x,y] of [[-52,-22],[-52,12],[52,-22],[52,12]]){
  rect(c,'#2f273d',x-2,y-2,6,6);rect(c,'#ab847b',x,y,2,2);
 }
 for(const [x,y,dx] of [[-36,-43,12],[16,-43,18],[-46,24,8],[28,23,14],[-30,10,10],[12,11,8]]){
  rect(c,'#9e7481',x,y,dx,2);rect(c,'#6c546f',x+4,y+2,Math.max(4,dx-6),2);
 }
 face(c,'#2619324d',[[-197,-155],[195,-155],[195,-128],[140,-118],[-153,-130],[-195,-92]]);
 face(c,'#301e391f',[[-197,-154],[-195,112],[-171,140],[-169,-136]]);
 face(c,'#301e391f',[[197,-154],[195,112],[171,140],[169,-136]]);
 c.restore();
}

function paintWall(c){
 const back=[[-213,-112],[-160,-170],[-160,-218],[160,-218],[160,-170],[213,-112],[195,-110],[152,-153],[-152,-153],[-195,-110]];
 face(c,palette.outline,back.map(([x,y])=>[x,y-5]));
 face(c,palette.wallShadow,back);
 face(c,palette.wallLight,[[-160,-218],[160,-218],[153,-206],[-153,-206]]);
 face(c,'#66516a',[[-153,-207],[153,-207],[153,-155],[-153,-155]]);
 for(let row=0;row<3;row++){
  const y=-205+row*17;
  rect(c,palette.wall,-153,y+13,306,4);
  for(let x=-149+(row%2)*15;x<147;x+=38){
   const width=Math.min(35,149-x);
   const wear=tileMark(row,x);
   rect(c,'#816784',x+2,y,width-2-wear%9,2);
   rect(c,'#756176',x,y+2,Math.min(width-1,10+wear%9),2);
   if(wear%3===0){rect(c,'#5c475f',x+4,y+8,8,2);rect(c,'#75576b',x+12,y+10,6,2);}
   rect(c,'#4e4058',x+width-1,y+2,2,13);
  }
 }
 for(const dir of [-1,1]){
  const points=(list)=>list.map(([x,y])=>[x*dir,y]);
  face(c,'#44354d',points([[154,-205],[210,-148],[212,-113],[195,-110],[152,-153]]));
  for(let i=0;i<4;i++){
   const x=155+i*11,y=-196+i*11;
   seam(c,'#6a5268',points([[x,y],[x+13,y+12],[x+13,y+35]]),2);
  }
  face(c,'#5a4358',points([[194,-109],[212,-113],[212,109],[195,111]]));
  for(let i=0;i<9;i++){
   const y=i*24-98;
   face(c,i%3?'#694e5e':'#765565',points([[197,y],[210,y-2],[210,y+17],[197,y+20]]));
   seam(c,'#302439',points([[197,y+20],[211,y+17]]),1);
   seam(c,'#8b687a',points([[198,y+2],[204+i%3*2,y]]));
  }
  const sunken=[ [199,112],[211,108],[174,150],[152,153] ];
  face(c,'#5d4256',points(sunken));
  face(c,'#916a68',points([[197,113],[207,110],[170,150],[154,152]]));
 }
 rect(c,palette.wallShadow,-153,-155,306,3);
}

function paintSealedGate(c){
 face(c,'#39253780',[[-71,-151],[74,-151],[61,-135],[-47,-135]]);
 // Carry the inlay through the gate shadow up to the underside of the sill.
 rect(c,'#624956',-20,-148,40,14);
 rect(c,'#503b4b',-16,-148,32,14);
 rect(c,'#866162',-18,-140,36,2);
 for(const side of [-1,1])rect(c,'#bc9171',side*14-1,-138,2,3);
 face(c,'#302336',[[-56,-154],[-56,-192],[-42,-208],[42,-208],[56,-192],[56,-154]]);
 face(c,'#89656b',[[-49,-155],[-49,-191],[-36,-203],[36,-203],[49,-191],[49,-155]]);
 face(c,'#bc8b77',[[-47,-183],[-47,-190],[-35,-201],[35,-201],[47,-190],[43,-189],[33,-197],[-33,-197],[-43,-189]]);
 face(c,palette.gate,[[-40,-155],[-40,-186],[-30,-194],[30,-194],[40,-186],[40,-155]]);
 for(const dir of [-1,1]){
  face(c,'#4b3856',[[3*dir,-191],[27*dir,-191],[36*dir,-184],[36*dir,-158],[3*dir,-158]]);
  seam(c,'#785769',[[8*dir,-163],[16*dir,-174],[16*dir,-185],[28*dir,-185]]);
  seam(c,'#ad7c76',[[30*dir,-163],[30*dir,-177],[24*dir,-182]],2);
  rect(c,'#bf957c',31*dir-1,-165,3,3);
 }
 face(c,'#231a2b',[[0,-188],[13,-175],[0,-161],[-13,-175]]);
 face(c,'#a17579',[[0,-184],[10,-175],[0,-165],[-10,-175]]);
 face(c,'#594768',[[0,-182],[7,-175],[0,-167],[-7,-175]]);
 rect(c,'#caa08b',-1,-178,2,6);
 for(const dir of [-1,1]){
  rect(c,'#d29c84',dir*39-4,-200,8,2);
  rect(c,'#5d4559',dir*44-3,-174,6,3);
  rect(c,'#c08b83',dir*18-3,-183,6,2);
  rect(c,'#2d233d',dir*23-5,-160,10,2);
 }
 rect(c,'#96706a',-53,-154,106,4);
 rect(c,'#4a3549',-53,-150,106,3);
}

// Use exactly the same marked door at both ends of the Void maze.
let ordinaryGate;
export function drawVoidMarkedDoor(c,x,y,{ordinary=false}={}){
 c.save();
 if(ordinary){
  if(!ordinaryGate){const a=makeRaster(144,100),pen=a.getContext('2d');pen.translate(72,216);paintSealedGate(pen);ordinaryGate=warmStoneRaster(a);}
  c.drawImage(ordinaryGate,x-72,y-62);
 }else{c.translate(x,y+154);paintSealedGate(c);}
 c.restore();
}

function paintThreshold(c){
 const threshold=TWILIGHT_PYRAMID_EXIT.y-chamber.y;
 face(c,palette.outline,[[-44,threshold+39],[-37,threshold-13],[37,threshold-13],[44,threshold+39]]);
 face(c,'#2d213a',[[-34,threshold+32],[-29,threshold-9],[29,threshold-9],[34,threshold+32]]);
 for(let i=0;i<6;i++){
  const y=threshold-9+i*7,half=29+i;
  rect(c,i%2?'#554261':'#63506b',-half,y,half*2,5);
  rect(c,'#8c6980',-half,y,half*2,1);
  rect(c,'#352941',-half,y+5,half*2,2);
 }
 for(const dir of [-1,1]){
  const steps=[[30,threshold-10],[37,threshold-10],[46,threshold+33],[36,threshold+33]].map(([x,y])=>[dir*x,y]);
  face(c,'#433149',steps);
  seam(c,'#a4777c',[[37*dir,threshold-10],[46*dir,threshold+33]],2);
  rect(c,'#9b7679',37*dir-4,threshold+28,8,6);
  rect(c,'#d0a28c',37*dir-4,threshold+27,8,2);
 }
 seam(c,'#be91a2',[[-29,threshold-9],[29,threshold-9]],2);
}

function paintBrazier(c,x,y){
 face(c,'#322438a6',[[x-12,y+4],[x+10,y+2],[x+21,y+9],[x+18,y+14],[x-7,y+11]]);
 face(c,'#35273b',[[x-10,y+9],[x-8,y+2],[x-4,y],[x-3,y-13],[x+3,y-13],[x+4,y],[x+8,y+2],[x+10,y+9]]);
 face(c,'#8a615f',[[x-7,y+7],[x-4,y+1],[x-2,y],[x-2,y-11],[x+2,y-11],[x+2,y],[x+4,y+1],[x+7,y+7]]);
 rect(c,'#ba8b74',x-6,y+5,12,2);
 face(c,'#483243',[[x-12,y-16],[x+12,y-16],[x+8,y-8],[x-8,y-8]]);
 rect(c,'#c09276',x-11,y-17,22,2);
 rect(c,'#2e233b',x-8,y-16,16,2);
}

function makeRaster(width,height){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 return canvas;
}

// One-time material variant of the same carved structure, not a global color
// filter. Preserve all hand-authored texture and tiered shadows in warm stone.
function warmStoneRaster(source){
 const a=makeRaster(source.width,source.height),c=a.getContext('2d');c.drawImage(source,0,0);
 const image=c.getImageData(0,0,a.width,a.height),d=image.data;
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue;
  const v=d[i]*.38+d[i+1]*.47+d[i+2]*.15;
  const density=Math.max(0,Math.min(1,(v-18)/160)),warm=density*15;
  d[i]=Math.min(255,v*1.20+8+warm);d[i+1]=Math.min(255,v*1.05+6);d[i+2]=Math.max(0,v*.86+4-warm*.36);
 }
 c.putImageData(image,0,0);return a;
}
let chamberRaster,ordinaryChamberRaster;
function chamberBackground(ordinary=false){
 if(ordinary)return ordinaryChamberRaster??=warmStoneRaster(chamberBackground());
 if(chamberRaster)return chamberRaster;
 const {left,top,width,height}=rasterBounds,canvas=makeRaster(width,height);
 const c=canvas.getContext('2d');c.translate(-left,-top);
 paintFloor(c);paintWall(c);paintSealedGate(c);paintThreshold(c);
 for(const [x,y] of braziers)paintBrazier(c,x,y);
 chamberRaster=canvas;
 return canvas;
}

const glowPixel=4;
function lightRaster(rx,ry,tint){
 const width=Math.ceil(rx/glowPixel)*2,height=Math.ceil(ry/glowPixel)*2;
 const canvas=makeRaster(width,height),c=canvas.getContext('2d'),image=c.createImageData(width,height);
 const bands=[76,56,36,22,11,4];
 for(let row=0;row<height;row++)for(let column=0;column<width;column++){
  const x=(column+.5-width/2)*glowPixel/rx,y=(row+.5-height/2)*glowPixel/ry;
  const distance=Math.hypot(x,y)+(tileMark(row,column)%9-4)*.012;
  const alpha=bands[Math.floor(Math.max(0,distance)*bands.length)];
  if(alpha)image.data.set([...tint,alpha],(row*width+column)*4);
 }
 c.putImageData(image,0,0);
 return canvas;
}

function lightPool(c,x,y,raster){
 const width=raster.width*glowPixel,height=raster.height*glowPixel;
 c.drawImage(raster,snap(x-width/2),snap(y-height/2),width,height);
}

let brazierGlow,thresholdGlow,ordinaryBrazierGlow,ordinaryThresholdGlow;
function paintBrazierLight(c,x,y,time,phase,ordinary=false){
 const flicker=Math.sin(time*7+phase)*1.7+Math.cos(time*13+phase)*.7;
 const sway=Math.round(Math.sin(time*4+phase)*3),tip=y-34-Math.round(flicker);
 brazierGlow??=lightRaster(43,26,[214,150,233]);
 if(ordinary)ordinaryBrazierGlow??=lightRaster(56,36,[255,198,90]);
 lightPool(c,x,y-4,ordinary?ordinaryBrazierGlow:brazierGlow);
 face(c,ordinary?'#cc7627':'#985dc7',[[x-7,y-16],[x-9,y-21],[x-4,y-25],[x+sway,tip],[x+6,y-27],[x+8,y-22],[x+5,y-16]]);
 face(c,ordinary?'#ffc85d':'#d3a0ed',[[x-5,y-16],[x-6,y-21],[x+sway+1,tip+7],[x+4,y-23],[x+5,y-18],[x+2,y-16]]);
 rect(c,ordinary?'#fff1aa':'#f8d8f8',x-2,y-22,4,6);
 for(let i=0;i<3;i++){
  const rise=(time*11+phase+i*9)%29;
  c.globalAlpha=.75*(1-rise/29);
  rect(c,ordinary?(i%2?'#dc943b':'#ffe49d'):(i%2?'#ac6ed3':'#f5c9f2'),x+Math.sin(rise*.26+i)*5,y-25-rise,i%2?1:2,2);
 }
 c.globalAlpha=1;
}

export function drawVoidPyramidChamber(c,game,bounds,{ordinary=false}={}){
 const {left,top,width,height}=rasterBounds;
 c.save();
 rect(c,ordinary?'#211d19':palette.void,bounds.left,bounds.top,bounds.right-bounds.left+1,bounds.bottom-bounds.top+1);
 c.translate(chamber.x,chamber.y);c.imageSmoothingEnabled=false;
 c.drawImage(chamberBackground(ordinary),left,top,width,height);
 const time=game.trainTest?.time??game.time??0,threshold=TWILIGHT_PYRAMID_EXIT.y-chamber.y;
 for(const [i,[x,y]] of braziers.entries())paintBrazierLight(c,x,y,time,i*1.7,ordinary);
 const pulse=.6+.25*Math.sin(time*2.8);
 c.globalAlpha=pulse;
 thresholdGlow??=lightRaster(63,34,[203,151,255]);
 if(ordinary)ordinaryThresholdGlow??=lightRaster(63,34,[224,171,88]);
 lightPool(c,0,threshold+3,ordinary?ordinaryThresholdGlow:thresholdGlow);
 rect(c,ordinary?'#d5ac68':'#c998ec',-27,threshold-10,54,1);
 for(let i=0;i<8;i++){
  const x=(i*37%51)-25,y=(time*8+i*13)%32;
  rect(c,ordinary?(i%2?'#b79054':'#efd29c'):(i%2?'#ac84d0':'#e5b9ee'),x+Math.sin(y*.2+i)*3,threshold+12-y,i%2?1:2,2);
 }
 c.restore();
}

export function voidPyramidChamberMapBounds(w,h){
 const scale=Math.min((w-8)/(chamber.halfWidth*2),(h-8)/(chamber.halfDepth*2));
 const width=w/scale,height=h/scale;
 return {left:chamber.x-width/2,top:chamber.y-height/2,width,height};
}

export function voidPyramidChamberMapPoint(x,y,w,h,worldX,worldY){
 const bounds=voidPyramidChamberMapBounds(w,h);
 return {x:x+(worldX-bounds.left)*w/bounds.width,y:y+(worldY-bounds.top)*h/bounds.height};
}

export function drawVoidPyramidChamberMap(c,x,y,w,h){
 const map=(dx,dy)=>{
  const point=voidPyramidChamberMapPoint(x,y,w,h,chamber.x+dx,chamber.y+dy);
  return {x:Math.round(point.x),y:Math.round(point.y)};
 };
 c.save();
 c.fillStyle='#211630';c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 pixelPolygon(c,TWILIGHT_PYRAMID_FLOOR.map(([dx,dy])=>map(dx*1.025,dy*1.03)),'#806693');
 pixelPolygon(c,TWILIGHT_PYRAMID_FLOOR.map(([dx,dy])=>map(dx*.98,dy*.98)),'#594568');
 pixelPolygon(c,[map(-21,-147),map(21,-147),map(22,153),map(-22,153)],'#745c83');
 pixelPolygon(c,[map(-47,-41),map(47,-41),map(54,22),map(-54,22)],'#9d77a7');
 c.restore();
}
