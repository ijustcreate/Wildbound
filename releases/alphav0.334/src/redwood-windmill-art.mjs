import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const inks={shadow:'#2b2926',stone:'#76766b',stoneShade:'#55574e',stoneLight:'#9a9a82',
  wood:'#966a48',woodShade:'#6a4937',woodLight:'#c08c5b',roof:'#44605b',roofLight:'#657f6f',
  roofShade:'#324847',roofLine:'#2a3b3a',linen:'#d0bc90',linenShade:'#9e916c',linenLight:'#e4d1a3',
  iron:'#4c4a40',brass:'#bd9060'};
const fill=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,color,x,y,u,v,w=1)=>pixelLine(c,{x,y},{x:u,y:v},color,w);

export function drawRedwoodMillYard(c,mill,time){
  const {x,y}=mill;
  c.save();c.translate(x,y);
  poly(c,'#535b3c88',[[-71,-32],[-46,-43],[49,-43],[71,-28],[82,2],[51,28],[21,33],[-48,30],[-75,12]]);
  poly(c,'#7e7751',[[-41,13],[-29,8],[23,9],[37,20],[42,36],[17,44],[-26,40],[-51,28]]);
  for(let i=0;i<18;i++){
    const px=(i*43)%133-68,py=(i*17)%53-22;
    fill(c,i%3?'#776f4c':'#97906a',px,py,2+i%4,1+i%2);
  }
  for(const side of [-1,1]){
    const bx=side*50;
    poly(c,'#373b2f',[ [bx-7,21],[bx-7,16],[bx-2,11],[bx+3,11],[bx+8,16],[bx+7,22] ]);
    fill(c,inks.stone,bx-5,15,9,5);
    fill(c,inks.stoneLight,bx-3,13,5,1);
  }
  const wind=6+Math.round(Math.sin(time*7)*3);
  line(c,inks.shadow,65,22,65,-23,3);line(c,inks.woodLight,64,20,64,-24);
  poly(c,'#a65a4b',[[66,-23],[76,-23+wind*.2],[85,-20+wind*.45],[73,-14],[66,-14]]);
  line(c,'#d29970',66,-23,83,-20+wind*.45);
  c.restore();
}

function roof(c){
  poly(c,inks.roofShade,[[-59,-111],[-49,-134],[-32,-151],[-5,-161],[22,-152],[47,-138],[60,-114],[50,-105],[-48,-105]]);
  poly(c,inks.roof,[[-55,-112],[-46,-133],[-27,-149],[-5,-157],[6,-151],[26,-112],[14,-106],[-46,-106]]);
  poly(c,inks.roofLight,[[-54,-114],[-46,-133],[-27,-149],[-9,-155],[-17,-138],[-31,-112],[-47,-110]]);
  for(let i=0;i<6;i++){
    const y=-113-i*7,left=-51+i*6,right=54-i*7;
    line(c,inks.roofLine,left,y,right,y-2,2);
    for(let x=left+8+i%2*4;x<right-7;x+=16){
      line(c,inks.roofShade,x,y-6,x-1,y-1);
      fill(c,inks.roofLight,x-5,y-5,4,1);
    }
  }
  line(c,inks.woodShade,-59,-111,59,-112,4);line(c,inks.woodLight,-58,-113,58,-114);
  line(c,inks.roofLight,-50,-132,-6,-158,2);line(c,inks.roofLine,-6,-158,47,-137,2);
}

function masonry(c){
  poly(c,inks.shadow,[[-57,11],[-53,-32],[52,-36],[60,3],[60,12],[25,26],[-27,25]]);
  poly(c,inks.stone,[[-52,7],[-50,-32],[5,-30],[20,-21],[53,-35],[54,6],[24,18],[-25,18]]);
  poly(c,inks.stoneShade,[[19,-20],[52,-34],[55,6],[24,18],[19,16]]);
  for(let i=0;i<6;i++){
    const y=11-i*7;
    line(c,inks.stoneShade,-51,y,18,y+3,2);line(c,inks.shadow,19,y+2,54,y-9);
    for(let x=-46+i%2*6;x<18;x+=13){
      fill(c,inks.stoneLight,x,y-5,6,1);
      line(c,inks.stoneShade,x+6,y-5,x+6,y);
    }
  }
  fill(c,'#748051',-47,13,11,2);fill(c,'#677549',41,9,8,2);
}

function millFace(c){
  poly(c,inks.woodShade,[[-52,-31],[-49,-109],[52,-111],[54,-36],[21,-23],[-29,-26]]);
  poly(c,inks.wood,[[-49,-32],[-46,-106],[17,-105],[20,-24],[-30,-28]]);
  poly(c,'#754f39',[[17,-105],[50,-108],[52,-36],[21,-23]]);
  for(let y=-101;y<-26;y+=7){
    line(c,inks.woodShade,-47,y,19,y+1);
    fill(c,inks.woodLight,-40+(y*y)%12,y+2,12+(y*y)%15,1);
    line(c,'#523c31',21,y+1,51,y-5);
  }
  for(const x of [-47,15,48]){line(c,inks.shadow,x,-106,x+2,-27,4);line(c,inks.woodLight,x-1,-102,x,-34);}
  line(c,inks.woodShade,-46,-44,-15,-75,4);line(c,inks.woodLight,-47,-46,-17,-76,1);
  for(const [x,y] of [[-27,-65],[33,-66]]){
    poly(c,inks.shadow,[[x-8,y+6],[x-8,y-9],[x-2,y-15],[x+6,y-11],[x+7,y+6]]);
    poly(c,'#e7ad64',[[x-5,y+3],[x-5,y-8],[x-1,y-11],[x+4,y-8],[x+4,y+3]]);
    line(c,inks.woodShade,x-1,y-10,x-1,y+4,2);line(c,inks.woodShade,x-5,y-3,x+4,y-3,2);
    fill(c,inks.woodLight,x-9,y+6,17,2);
  }
  poly(c,inks.shadow,[[-19,17],[-19,-15],[-12,-26],[-3,-32],[7,-29],[14,-21],[17,17]]);
  poly(c,inks.woodLight,[[-17,17],[-17,-15],[-10,-25],[-2,-28],[6,-25],[11,-18],[14,17]]);
  poly(c,'#453329',[[-13,16],[-13,-13],[-7,-22],[-1,-24],[6,-20],[10,-14],[10,16]]);
  for(let x=-9;x<=8;x+=5)line(c,'#664836',x,x<-6?-16:-20,x,16);
  fill(c,inks.brass,5,-1,3,2);
  for(let i=0;i<3;i++){
    fill(c,inks.stoneShade,-20-i*2,16+i*3,40+i*4,3);
    fill(c,inks.stoneLight,-18-i*2,16+i*3,36+i*4,1);
  }
}

function rotor(c,rotation){
  const x=-1,y=-111;
  poly(c,inks.iron,[[x-12,y-6],[x-9,y-12],[x+10,y-12],[x+13,y+7],[x+3,y+12],[x-10,y+8]]);
  for(let i=0;i<4;i++){
    const angle=rotation+i*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle);
    const point=(u,v)=>[x+u*dx-v*dy,y+u*dy+v*dx];
    const sail=(ink,points)=>poly(c,ink,points.map(([u,v])=>point(u,v)));
    const beam=(ink,u,v,a,b,w)=>line(c,ink,...point(u,v),...point(a,b),w);
    beam(inks.shadow,0,0,72,0,5);beam(inks.woodLight,4,0,72,0,2);
    sail(inks.shadow,[[23,0],[73,-1],[71,22],[28,20]]);
    sail(inks.linen,[[29,2],[69,1],[68,19],[31,17]]);
    sail(inks.linenShade,[[30,12],[68,14],[68,19],[31,17]]);
    beam(inks.woodShade,26,0,32,21,2);beam(inks.woodShade,72,0,70,21,3);
    for(let u=36;u<69;u+=8){beam(inks.linenLight,u,2,u+1,17,2);beam(inks.woodShade,u-2,0,u-1,19,1);}
    beam(inks.woodLight,30,20,70,21,1);
  }
  poly(c,inks.shadow,[[x-10,y-5],[x-6,y-10],[x+5,y-10],[x+11,y-4],[x+10,y+5],[x+4,y+10],[x-7,y+8],[x-11,y+2]]);
  poly(c,inks.brass,[[x-7,y-4],[x-4,y-7],[x+5,y-6],[x+8,y-1],[x+5,y+6],[x-5,y+5]]);
  fill(c,'#d4aa74',x-4,y-5,7,2);fill(c,inks.iron,x-2,y-1,5,4);
}

function millBody(c){
  poly(c,'#292b246e',[[-66,0],[-48,-19],[36,-29],[71,-17],[81,4],[65,21],[24,31],[-47,28]]);
  poly(c,inks.shadow,[[-53,-2],[-59,-72],[-52,-130],[-33,-151],[-5,-161],[22,-152],[47,-138],[60,-114],[58,-83],[55,-38],[54,5],[11,20],[-24,20]]);
  masonry(c);roof(c);millFace(c);
}

let bodyRaster;
const rotorFrames=new Map(), orientations=48, sweep=Math.PI/2;
function raster(w,h,x,y,paint){
  const canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d');
  ctx.translate(-x,-y);paint(ctx);
  return canvas;
}

export function drawRedwoodWindmill(c,mill,time){
  const angle=time*.47+.30;
  c.save();c.translate(mill.x,mill.y);
  if(typeof OffscreenCanvas==='function'&&c.drawImage){
    bodyRaster??=raster(176,205,-86,-168,millBody);
    const frame=Math.round((angle%sweep)*orientations/sweep)%orientations;
    if(!rotorFrames.has(frame))rotorFrames.set(frame,raster(166,166,-83,-194,ctx=>rotor(ctx,frame*sweep/orientations)));
    c.drawImage(bodyRaster,-86,-168);c.drawImage(rotorFrames.get(frame),-83,-194);
  }else{millBody(c);rotor(c,angle);}
  c.restore();
}
