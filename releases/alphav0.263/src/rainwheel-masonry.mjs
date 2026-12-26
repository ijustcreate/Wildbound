// Sprites use limestone from Greyhaven, moss from the native forest and brass
// from the station lamps. Dimensions are world units on a two-unit pixel grid.
export const stone={deep:'#293c39',shade:'#40544c',side:'#53675b',face:'#728170',light:'#a1ac8b',edge:'#c5c7a0'};
export const metal={dark:'#493e31',shade:'#79613d',body:'#aa814a',lit:'#d6ad65',glint:'#f2d595'};
const moss=['#354c3b','#536b43','#7a894d','#a0a460'];
export function box(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
export function panel(c,points,color){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fillStyle=color;c.fill();
}
export function tileSeed(x,y){
  const n=Math.imul(x+7411,374761393)^Math.imul(y+571,668265263);
  return ((Math.imul(n^(n>>>13),1274126177)>>>0)%65536)/65536;
}
export function stoneBand(c,x,y,w,h,cap=4){
  box(c,x,y,w,h,stone.deep);
  box(c,x+2,y+cap,w-4,h-cap-2,stone.side);
  box(c,x+2,y+cap,w-8,Math.max(2,h-cap-5),stone.face);
  box(c,x,y,w,cap,stone.light);box(c,x+2,y,w*.64,2,stone.edge);
  box(c,x+w-7,y+cap,5,h-cap-2,stone.shade);
}
export function blockFace(c,x,y,w,h,unit=22){
  box(c,x,y,w,h,stone.deep);
  const rows=Math.max(1,Math.round(h/11)),rh=h/rows;
  for(let row=0;row<rows;row++)for(let j=-1;j<w/unit+1;j++){
    const start=j*unit+(row%2)*unit*.5,left=Math.max(0,start),right=Math.min(w,start+unit-2);
    if(right-left<2)continue;
    const v=tileSeed(j+Math.round(x),row+Math.round(y)),bx=x+left,by=y+row*rh;
    box(c,bx,by,right-left,rh-1,v>.77?'#75806c':v>.46?'#667766':'#5b6d5f');
    box(c,bx,by,Math.max(2,(right-left)*.74),2,'#88967b');
    if(v>.67)box(c,bx+3,by+rh-3,Math.min(6,right-left-2),2,stone.side);
  }
}
export function vine(c,x,y,length,seed=0){
  let dx=0;
  for(let i=0;i<length;i+=5){
    dx+=tileSeed(i,seed)>.45?2:-2;
    box(c,x+dx,y+i,2,6,moss[0]);
    const left=(i+seed)%2===0;
    box(c,x+dx+(left?-5:2),y+i,5,3,moss[1]);
    box(c,x+dx+(left?-6:4),y+i-1,4,2,moss[2]);
  }
}
export function fern(c,x,y,size=1,variant=0){
  c.save();c.translate(x,y);c.scale(size,size);
  box(c,-13,-1,28,4,'#30403277');
  for(const [dx,dy] of [[-19,-4],[19,-7],[-14,-15],[13,-20],[-5,-24],[5,-9]]){
    const endX=dx+(variant-1)*2,endY=dy+variant;
    panel(c,[[0,1],[endX*.6,endY*.25],[endX,endY],[endX*.68,endY*.72],[-1,-1]],moss[0]);
    for(let j=1;j<6;j++){
      const f=j/6,l=(1-f)*7+2,px=endX*f,py=endY*f;
      panel(c,[[px,py+3],[px-l,py-l],[px,py-2],[px+l,py-l-1]],j<3?moss[1]:moss[2]);
      box(c,px-1,py-2,3,2,j<4?moss[2]:moss[3]);
    }
  }
  c.restore();
}
// Pixel mask shared by the carved spouts, stelae and the upper shrine.
const jaguar=[
 '  0110       0110  ',' 01221000000012210 ',' 01333344444333310 ',
 '  023344444443320  ',' 01244333333344210 ','0124432211122344210',
 '0123225440445223210',' 01221011311012210 ','  022333222333220  ',
 '   0234455544320   ','   0125542455210   ','    03711111730    ',
 '    03710001730    ','     012333210     ','       00000       '
];
export function catMask(c,cx,y,px=2,bronze=false){
  const ramp=bronze?['#343932','#534b36','#84653b','#ad864f','#d0a757','#e5ca82','#4faaa0','#fff0bc']:
    ['#263934','#415747','#5d7560','#83977a','#a5ac85','#e0bc6f','#69b0a0','#d3cfaa'];
  for(let row=0;row<jaguar.length;row++)for(let col=0;col<jaguar[row].length;col++){
    const ink=jaguar[row][col];if(ink!==' ')box(c,cx+(col-9.5)*px,y+row*px,px,px,ramp[Number(ink)]);
  }
}
export function ring(c,x,y,rx,ry,width,color){
  c.save();c.translate(x,y);c.scale(1,ry/rx);c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.arc(0,0,rx,0,Math.PI*2);c.stroke();c.restore();
}
export function sunWheel(c,x,y,r,angle=0){
  c.save();c.translate(x,y);
  for(let i=0;i<12;i++){
    c.save();c.rotate(angle+i*Math.PI/6);box(c,-4,-r-4,8,9,metal.dark);
    box(c,-3,-r-4,6,6,i<8?metal.body:metal.lit);
    box(c,-2,-r+3,4,r-9,metal.dark);box(c,-2,-r+4,2,r-11,metal.lit);c.restore();
  }
  ring(c,0,0,r-2,r-2,7,metal.dark);ring(c,-1,-1,r-2,r-2,4,metal.body);
  ring(c,-1,-2,r-5,r-5,1,metal.glint);ring(c,0,0,r*.43,r*.43,4,metal.lit);
  box(c,-5,-5,10,10,metal.dark);panel(c,[[-4,0],[0,-5],[5,-1],[1,5]],'#64a794');box(c,-2,-3,3,2,'#acdbc1');
  c.restore();
}
export function glyph(c,x,y,variant=0){
  const colors=['#5f9a84','#ae9558'],edge='#344f49';
  const w=12;box(c,x-w/2-1,y-7,w+2,15,edge);box(c,x-w/2,y-6,w,12,'#4f6859');
  const rows=variant%2?['01110','10001','10101','00100','01110']:['00100','01110','11011','01110','00100'];
  rows.forEach((line,r)=>{for(let i=0;i<5;i++)if(line[i]==='1')box(c,x-5+i*2,y-5+r*2,2,2,colors[variant%2]);});
}
export function shrine(c){
  // The low stepped wings support a taller corbelled shrine and a pierced roof comb.
  stoneBand(c,-72,-10,144,12,4);blockFace(c,-66,-31,132,20);
  stoneBand(c,-67,-34,134,6);blockFace(c,-60,-47,120,13);
  stoneBand(c,-61,-51,122,7);blockFace(c,-48,-78,96,27);
  for(const side of [-1,1]){
    const x=side*50;
    stoneBand(c,x-9,-57,18,24,5);box(c,x-4,-50,7,13,stone.deep);
    box(c,x-2,-49,3,9,metal.body);vine(c,x-6,-48,17,side+6);
  }
  panel(c,[[-34,-12],[-34,-64],[-25,-64],[-25,-71],[-15,-71],[-15,-75],[17,-75],[17,-71],[26,-71],[26,-64],[34,-64],[34,-12]],stone.deep);
  box(c,-18,-60,36,42,'#314e43');box(c,-12,-58,24,37,'#1f3632');
  for(const x of [-37,37]){
    stoneBand(c,x-7,-77,14,55,4);glyph(c,x,-53,x<0?0:1);
    stoneBand(c,x-10,-26,20,8,3);stoneBand(c,x-11,-18,22,8,4);
  }
  stoneBand(c,-49,-83,98,10,4);blockFace(c,-40,-101,80,18,16);
  stoneBand(c,-44,-104,88,7,3);blockFace(c,-30,-118,60,14,16);
  stoneBand(c,-33,-122,66,7,3);
  for(const x of [-18,0,18]){stoneBand(c,x-4,-140,8,18,3);box(c,x-2,-143,5,4,metal.body);}
  stoneBand(c,-23,-144,46,5,2);vine(c,-56,-48,22,3);vine(c,35,-100,18,5);
  for(let i=0;i<3;i++)stoneBand(c,-22-i*4,-19+i*6,44+i*8,7,2);
}
export function column(c,variant,broken=false){
  stoneBand(c,-19,-7,38,8,3);stoneBand(c,-16,-13,32,8,3);
  const h=broken?20:52;
  blockFace(c,-11,-13-h,22,h,20);
  box(c,-10,-13-h,4,h,'#93a083');box(c,6,-13-h,5,h,stone.shade);
  if(broken){
    panel(c,[[-13,-32],[-8,-37],[-2,-34],[3,-41],[11,-35],[8,-30]],stone.light);
    box(c,10,-1,10,4,stone.shade);box(c,14,-4,7,3,stone.light);
  }else{
    stoneBand(c,-15,-68,30,8,3);stoneBand(c,-18,-75,36,9,4);
    glyph(c,0,-42,variant);vine(c,variant%2?9:-9,-69,16+variant,variant);
  }
}
// Overlapping light and shadow faces give the split leaves their folded shape.
export function jungleBed(c,variant){
  const colors=['#365944','#44724d','#638a51','#86a15c','#a9b970'];
  c.save();c.scale(variant===1?-1:1,1);
  for(const [dx,dy,lean] of [[-24,-14,-1],[23,-22,1],[-11,-32,-1],[12,-38,1],[-3,-22,-1]]){
    const bx=dx*.57,by=dy*.53;
    panel(c,[[0,0],[bx-5,by+6],[dx-lean*6,dy+8],[dx,dy],[bx+lean*8,by-2],[3,-2]],colors[0]);
    panel(c,[[1,-2],[bx,by],[dx,dy],[bx+lean*7,by-4],[3,-5]],colors[variant===2?2:1]);
    panel(c,[[0,-2],[bx-2,by+2],[dx,dy],[bx-lean*6,by-1]],colors[variant===2?3:2]);
    box(c,bx-1,by-1,5,2,colors[3]);
    box(c,bx+lean*5,by-7,2,4,colors[0]);
  }
  for(const [x,h] of [[7,12],[14,18]]){
    box(c,x,-h,2,h,colors[0]);box(c,x-3,-h-2,7,3,'#b88042');box(c,x-1,-h-4,4,3,'#dba856');
  }
  c.restore();
}
export function gatePier(c,h){
  stoneBand(c,-16,-5,32,6,3);stoneBand(c,-14,-12,28,9,3);
  blockFace(c,-11,-h+3,22,h-14,19);box(c,-11,-h+4,4,h-17,'#96a182');
  box(c,7,-h+4,4,h-17,stone.shade);glyph(c,0,-h*.55,0);stoneBand(c,-15,-h-1,30,7,3);
}
export function lintel(c,w,h,mask){
  const l=-w/2,r=w/2;
  // Three overlapping corbels rise towards the open central bay.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let n=0;n<3;n++)stoneBand(c,w/2-15-n*6,-h-4-n*5,28+n*5,7,3);
    c.restore();
  }
  blockFace(c,l-8,-h-30,w+16,16,21);
  stoneBand(c,l-11,-h-34,w+22,7,4);
  box(c,l-7,-h-18,w+14,4,'#456657');
  for(let x=l+2;x<r;x+=12){box(c,x,-h-26,8,3,'#a59561');box(c,x,-h-23,3,3,'#7c8d6f');}
  if(mask){
    stoneBand(c,-22,-h-41,44,9,4);stoneBand(c,-14,-h-48,28,8,4);
    catMask(c,0,-h-43,1.6,true);vine(c,l+11,-h-28,26,3);
  }else{glyph(c,0,-h-24,1);vine(c,r-7,-h-29,18,5);}
}
export function turret(c,variant){
  stoneBand(c,-29,-7,58,9,3);blockFace(c,-25,-29,50,22);
  stoneBand(c,-27,-33,54,8);blockFace(c,-20,-60,40,27,16);
  box(c,-8,-54,16,17,stone.deep);box(c,-3,-51,6,13,'#997a41');box(c,-2,-49,3,9,'#e2b968');
  stoneBand(c,-23,-65,46,8,4);blockFace(c,-15,-75,30,11,13);
  stoneBand(c,-18,-80,36,6,3);stoneBand(c,-9,-89,18,10,4);
  vine(c,variant?17:-20,-61,22,5);
}
export function jadeChest(c,opened){
  stoneBand(c,-25,-4,50,6,2);stoneBand(c,-21,-8,42,6,3);
  box(c,-19,-23,38,17,'#293b37');box(c,-17,-21,34,12,'#477264');
  box(c,-16,-13,31,3,'#3d6054');box(c,-18,-10,36,3,metal.shade);
  if(opened){
    box(c,-18,-36,36,13,'#263e39');box(c,-16,-34,32,8,'#507364');
    box(c,-18,-25,36,4,metal.body);box(c,-15,-21,30,4,'#233a35');
  }else{
    panel(c,[[-20,-21],[-18,-28],[-12,-32],[13,-32],[19,-28],[20,-21]],'#284c47');
    box(c,-16,-29,32,5,'#64927e');box(c,-12,-31,24,2,'#9cb197');
    box(c,-19,-23,38,4,'#927445');
  }
  for(const x of [-13,10]){
    box(c,x,opened?-34:-29,4,opened?9:19,metal.shade);
    box(c,x,opened?-34:-29,2,opened?8:17,metal.lit);
  }
  panel(c,[[-5,-22],[0,-26],[5,-22],[4,-16],[0,-13],[-4,-16]],metal.lit);
  box(c,-2,-21,4,4,'#377d70');box(c,-1,-22,2,2,'#9dc4a2');
}
export function spout(c){
  stoneBand(c,-28,-6,56,8,4);blockFace(c,-23,-39,46,32);
  stoneBand(c,-27,-43,54,8,4);catMask(c,0,-49,2.3);
  box(c,-10,-22,20,12,stone.deep);box(c,-8,-20,16,5,'#246779');
  vine(c,-23,-37,19,4);vine(c,19,-36,11,2);
}
export function waterDrops(c,x,from,to,time,phase){
  const length=to-from;
  box(c,x-12,from,24,length,'#205f69');
  box(c,x-10,from,14,length,'#378f97');box(c,x+4,from,6,length,'#64afab');
  box(c,x-7,from,4,length,'#88cfc0');
  for(let i=0;i<10;i++){
    const v=(time*45+i*13+phase)%length;
    box(c,x-10+(i*7)%19,from+v,2,Math.min(length-v,5+i%4),'#b3e4d3');
  }
  for(let i=0;i<4;i++){
    const v=(time*1.4+i*.22)%1;box(c,x-16+i*9,to-2-Math.round(Math.sin(v*Math.PI)*4),5,2,'#d0ead0');
  }
}
