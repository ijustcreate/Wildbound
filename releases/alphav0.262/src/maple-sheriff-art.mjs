// Sheriff Bell study. Each contour is resolved on the native character grid.
const ink='#392830',shade='#48333e',blue='#465872',lit='#73899a',edge='#a5a6a0';
const leather='#845139',gold='#dfaa5d';
function shape(c,color,points){
 c.fillStyle=color;
 const ys=points.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
 for(let y=lo;y<hi;y++){
  const hits=[];
  for(let i=0;i<points.length;i++){
   const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];
   if((y1<=y+.5&&y2>y+.5)||(y2<=y+.5&&y1>y+.5))
    hits.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1));
  }
  hits.sort((a,b)=>a-b);
  for(let i=0;i+1<hits.length;i+=2){
   const x=Math.ceil(hits[i]-.5),end=Math.ceil(hits[i+1]-.5);
   if(end>x)c.fillRect(x,y,end-x,1);
  }
 }
}
export function drawSheriffStudy(c,a){
 const d=(Math.round(Math.atan2(a.faceX||0,a.faceY||0)*4/Math.PI)+8)%8;
 const side=d===2||d===6,back=d>=3&&d<=5,diag=d%2===1;
 const sign=d>=5?-1:1;
 const poly=(col,...pts)=>shape(c,col,pts);
 c.save();c.translate(Math.round(a.x),Math.round(a.y));c.scale(a.size/50,a.size/50);
 // A profile exposes the near shoulder and a narrower coat front.
 if(side)c.scale(sign,1);
 if(side){
  poly(ink,[-6,-29],[-2,-32],[5,-29],[7,-23],[5,-17],[7,-12],[-6,-12],[-8,-19]);
  poly(blue,[-5,-28],[-1,-30],[4,-27],[5,-22],[3,-17],[5,-14],[-5,-14],[-6,-20]);
  poly(lit,[-3,-28],[1,-28],[3,-24],[1,-21],[-4,-23]);
  poly(shade,[1,-21],[5,-23],[3,-16],[-1,-15]);
 }else{
  const s=diag?sign*2:0;
  poly(ink,[-8+s,-28],[-4+s,-32],[4+s,-32],[9+s,-27],[8+s,-20],[10+s,-12],[3+s,-12],[s,-15],[-7+s,-12],[-9+s,-20]);
  poly(blue,[-7+s,-27],[-3+s,-30],[4+s,-30],[7+s,-26],[6+s,-20],[8+s,-14],[3+s,-14],[s,-17],[-6+s,-14],[-7+s,-20]);
  poly(lit,[-6+s,-27],[-2+s,-30],[2+s,-29],[0+s,-25],[-5+s,-23]);
  poly(shade,[4+s,-26],[7+s,-25],[6+s,-19],[8+s,-14],[4+s,-15]);
  if(back)poly(lit,[-5+s,-24],[4+s,-25],[5+s,-23],[-4+s,-22]);
  else{
   poly(edge,[-3+s,-30],[0+s,-28],[-2+s,-23],[-5+s,-28]);
   poly(edge,[3+s,-30],[5+s,-28],[1+s,-23],[1+s,-27]);
   poly(shade,[-1+s,-24],[1+s,-25],[2+s,-17],[-1+s,-18]);
  }
 }
 poly(leather,[-7,-19],[0,-18],[7,-20],[7,-17],[0,-16],[-7,-17]);
 if(!back){
  const x=side?4:diag?3*sign:3;
  poly(gold,[x,-26],[x+2,-25],[x+3,-23],[x+1,-22],[x-1,-24]);
 }
 // Keep the face opening below the brim clear of the hair silhouette.
 if(!back){
  const x=side?sign*4:diag?sign*3:0, w=side?4:diag?6:8;
  poly('#76504a',[x-w,-38],[x+w,-38],[x+w-1,-33],[x+2,-30],[x-3,-31],[x-w,-34]);
  poly(a.appearance?.skin||'#c18b68',[x-w+1,-37],[x+w-1,-37],[x+w-2,-34],[x+1,-32],[x-3,-33]);
  c.fillStyle='#38282b';
  if(side)c.fillRect(x+sign*2,-36,2,2);
  else if(diag)c.fillRect(x+sign,-36,2,2);
  else{c.fillRect(-5,-36,2,2);c.fillRect(2,-36,2,2);}
 }
 // Hat silhouette follows the head, with a curved brim and a pinched crown.
 const shift=side?3:diag?sign*2:0,wide=side?11:15;
 c.translate(shift,0);
 poly(ink,[-wide-2,-41],[-wide+1,-43],[-8,-43],[-7,-49],[-4,-52],[1,-53],[5,-51],[8,-48],[9,-43],[wide,-43],[wide+2,-41],[wide-1,-38],[5,-37],[-5,-38],[-wide,-39]);
 poly(leather,[-wide,-41],[-7,-42],[-5,-49],[-2,-51],[2,-51],[6,-48],[7,-42],[wide-1,-42],[wide,-41],[wide-3,-40],[4,-39],[-5,-40]);
 poly('#b37d4c',[-6,-46],[-4,-49],[-1,-51],[2,-50],[0,-47],[-3,-46]);
 poly(shade,[-7,-44],[-1,-43],[7,-44],[7,-42],[-1,-41],[-7,-42]);
 poly('#c99158',[-wide+1,-41],[-6,-42],[-2,-41],[-6,-40],[-wide+3,-40]);
 c.restore();
}
