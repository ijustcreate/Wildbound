import {facingIndex,projectPoint} from './actor-projection.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {drawPlayer,playerMotion,playerPose} from './player-motion.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

export const DIAGON_CAROL_SPIRIT_KINDS=Object.freeze([
  'scrooge','christmas-past','christmas-present','christmas-yet-to-come','fred','belle',
]);

const INK='#29242c';
const FACE_SIDE=[0,-1,-1,-1,0,1,1,1];
const FRONT=[1,.8,.3,0,0,0,.3,.8];
const HUMAN_LOOKS={
  scrooge:{skin:'#d9b08c',hair:'sidepart',hairColor:'#a5a2a0',shirt:'#373b48',pants:'#3c3435',shoes:'#282626',eyeColor:'#65707a'},
  fred:{skin:'#dc9f70',hair:'curls',hairColor:'#794329',shirt:'#5b6644',pants:'#75513d',shoes:'#45332e',eyeColor:'#774a36'},
  belle:{skin:'#dca47b',hair:'waves',hairColor:'#553530',shirt:'#704959',pants:'#33544e',shoes:'#4a3435',eyeColor:'#65453d'},
};
const COATS={
  scrooge:{fill:'#493e3a',lit:'#786049',middle:'#605046',shade:'#342c2d',lining:'#31394b',vest:'#454d5b',trim:'#bb9057',width:5,length:9},
  fred:{fill:'#4b583a',lit:'#778353',middle:'#606e46',shade:'#35402f',lining:'#534235',vest:'#706044',trim:'#e2a44e',width:6,length:8},
  belle:{fill:'#7f5369',lit:'#a97889',middle:'#91677d',shade:'#603d55',lining:'#32554e',vest:'#4c7266',trim:'#d0ad96',width:7,length:6},
};

function dot(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}
function shape(c,points,color,x=0,y=0){
  pixelPolygon(c,points.map(([dx,dy])=>({x:x+dx,y:y+dy})),color);
}
function seam(c,x,y,xx,yy,color,w=1){
  pixelLine(c,{x:x+.5,y:y+.5},{x:xx+.5,y:yy+.5},color,w);
}
function hem(c,points,base,lit){
  for(let i=1;i<points.length;i++){
    const [x0,y0]=points[i-1], [x1,y1]=points[i];
    seam(c,x0,y0,x1,y1,base,2);
    const n=Math.ceil(Math.hypot(x1-x0,y1-y0));
    for(let j=0;j<n;j+=2)dot(c,x0+(x1-x0)*j/n-1,y0+(y1-y0)*j/n,1,1,lit);
  }
}

function cane(c,hand,moving,side){
  const x=hand.x+(side||1), y=hand.y+1, foot=x+(moving?(side||1)*2:1);
  seam(c,x+1,y,foot+1,-1,'#33252a',2);
  seam(c,x,y,foot,-1,'#a06b40');
  dot(c,x-1,y-2,3,2,'#c79259');
  dot(c,foot,-2,1,2,'#dbad66');
}

function bonnet(c,x,y,side,front){
  shape(c,[[-10,-1],[-9,-7],[-5,-11],[2,-12],[8,-9],[10,-5],[8,1],[5,3],[4,-3],[-4,-5],[-6,2]],INK,x,y);
  shape(c,[[-8,-2],[-7,-7],[-3,-10],[3,-10],[7,-8],[8,-4],[7,0],[5,-3],[-3,-5],[-5,0]],'#806283',x,y);
  shape(c,[[-7,-7],[-3,-10],[2,-10],[6,-8],[2,-8],[-2,-7],[-4,-3],[-7,-2]],'#ac83a0',x,y);
  if(front){
    const s=side||1;
    hem(c,[[x-7*s,y],[x-5*s,y-5],[x-2*s,y-8],[x+2*s,y-9],[x+6*s,y-6],[x+7*s,y-3]],'#bda290','#f0d0aa');
    seam(c,x+s*5,y+1,x+s*3,y+7,'#b389a5',2);
    dot(c,x+s*3-1,y+6,3,2,'#c8a0b1');
  }else{
    shape(c,[[-6,-2],[-4,-6],[4,-7],[7,-4],[6,0],[3,0],[-5,0]],'#61435e',x,y);
    seam(c,x-6,y-1,x+6,y-2,'#957195');
  }
}

function topHat(c,x,y,side,front){
  const off=side*2;
  shape(c,[[-10,-3],[-8,-5],[-5,-5],[-8,-14],[-5,-17],[3,-18],[8,-16],[8,-13],[6,-6],[10,-5],[10,-3],[5,0],[-4,0]],'#201f29',x,y);
  shape(c,[[-7,-13],[-4,-15],[4,-16],[7,-14],[5,-6],[-4,-5]],'#39333b',x+off,y);
  shape(c,[[-7,-14],[-4,-16],[4,-17],[7,-15],[4,-13],[-2,-12]],'#675952',x,y);
  shape(c,[[-7,-13],[-4,-12],[-2,-5],[-5,-5]],'#57515a',x+off,y);
  shape(c,[[-5,-7],[5,-8],[6,-5],[3,-3],[-4,-4]],'#4f4458',x,y);
  shape(c,[[-9,-4],[-5,-4],[-2,-3],[5,-4],[8,-5],[9,-4],[5,-2],[-3,-1],[-8,-2]],'#79717a',x,y);
  if(front)dot(c,x-1+off,y-6,2,2,'#c0935d');
}

function winterCollar(c,h,ch,palette,front,side,kind){
  const x=ch.x,y=ch.y-2;
  if(kind==='fred'){
    shape(c,[[-8,-1],[-6,-5],[-2,-4],[2,-3],[6,-5],[8,-2],[5,2],[-2,3]],'#6e4426',x,y);
    shape(c,[[-7,-2],[-5,-4],[-1,-2],[3,-2],[6,-4],[7,-2],[4,1],[-2,2]],'#c28035',x,y);
    seam(c,x-5,y-2,x-1,y,'#f0b651',2);
    if(front){
      const sx=x+(side||1)*2;
      shape(c,[[-1,-1],[2,0],[2,8],[4,12],[-2,12],[-3,8]],'#aa662c',sx,y);
      seam(c,sx-1,y+1,sx-1,y+10,'#dca14c',2);
      for(let i=-2;i<4;i+=2)dot(c,sx+i,y+12,1,2,'#d29843');
    }
  }else if(kind==='belle'){
    hem(c,[[x-7,y-1],[x-4,y+2],[x+side*2,y+4],[x+5,y+1],[x+7,y-2]],'#a68486','#dbb4a0');
    if(front)dot(c,h.x+side,y+2,2,2,'#dfba8e');
  }else if(front){
    shape(c,[[-5,-3],[0,0],[4,-3],[2,5],[-2,5]],palette.lining,x+side,y);
    shape(c,[[-3,-3],[-1,-3],[0,-1],[2,-4],[3,-3],[1,1],[-1,0]],'#ccbba9',x+side,y);
    dot(c,x+side-1,y-1,3,2,'#2d2936');
  }
}

function drawCoat(c,p,kind,d){
  const [h,ch,hip]=[p.head,p.chest,p.pelvis];
  const {length,width,...pal}=COATS[kind];
  const side=FACE_SIDE[d],front=FRONT[d];
  const top=ch.x,mid=hip.x,lower=hip.y+length;
  const coatHalf=width-(d===2||d===6?1:0);
  if(kind==='belle'){
    shape(c,[[mid-4,hip.y-4],[mid+4,hip.y-4],[mid+6,hip.y+3],[mid+9,lower+5],
      [mid+5,lower+8],[mid-5,lower+8],[mid-9,lower+6],[mid-8,lower+1]],INK);
    shape(c,[[mid-3,hip.y-3],[mid+3,hip.y-3],[mid+8,lower+5],[mid+4,lower+7],
      [mid-5,lower+7],[mid-8,lower+5]],pal.lining);
    shape(c,[[mid-2,hip.y-2],[mid,hip.y-1],[mid+2,lower+7],[mid-5,lower+7],[mid-4,lower+2]],pal.vest);
    seam(c,mid-7,lower+4,mid+6,lower+5,'#819185');
    seam(c,mid-4,hip.y+2,mid-6,lower+6,'#6b8b77',2);
  }

  const left=top-coatHalf-1,right=top+coatHalf+1;
  const shoulders=[[left,ch.y-3],[top-3,ch.y-5],[top+4,ch.y-5],[right,ch.y-2]];
  const outline=[...shoulders,[mid+coatHalf,hip.y+1],[mid+coatHalf+2,lower-1],[mid+coatHalf,lower+1],
    [mid-2,lower],[mid-coatHalf,lower+2],[mid-coatHalf-2,lower],[mid-coatHalf,hip.y+1]];
  shape(c,outline,INK);
  shape(c,[[left+1,ch.y-2],[top-2,ch.y-4],[top+4,ch.y-4],[right-1,ch.y-1],[mid+coatHalf-1,hip.y+1],
    [mid+coatHalf+1,lower-1],[mid+coatHalf,lower],[mid-2,lower-1],[mid-coatHalf,lower+1],
    [mid-coatHalf-1,lower],[mid-coatHalf+1,hip.y+1]],pal.fill);
  shape(c,[[left+1,ch.y-2],[top-2,ch.y-4],[top-3,hip.y+1],[mid-3,lower-1],
    [mid-coatHalf-1,lower],[mid-coatHalf+1,hip.y+1]],pal.middle);
  seam(c,left+2,ch.y-3,top-2,ch.y-4,pal.lit);
  seam(c,mid+coatHalf-1,hip.y+1,mid+coatHalf,lower-1,pal.shade,2);
  if(front){
    const x=top+side*2, gap=mid+side*2;
    shape(c,[[x-2,ch.y],[x+2,ch.y],[gap+1,hip.y+2],[gap+3,lower-1],[gap,lower-2],
      [gap-2,lower+1],[gap-2,hip.y+1]],pal.lining);
    shape(c,[[x-2,ch.y+2],[x+1,ch.y+2],[gap+1,hip.y],[gap-1,hip.y+2]],pal.vest);
    seam(c,x-3,ch.y-2,x-4,ch.y+1,pal.lit);
    seam(c,x-4,ch.y+1,gap-2,hip.y+2,pal.middle);
    if(kind==='scrooge'){
      dot(c,gap+1,hip.y+4,2,2,pal.trim);
      seam(c,gap-1,hip.y+1,gap+1,hip.y+4,'#8e6d47');
    }
    if(kind==='fred')for(let i=0;i<3;i++)dot(c,gap+2,hip.y-1+i*2,1,1,pal.trim);
  }else{
    seam(c,top,ch.y-2,mid-1,lower-2,pal.shade);
    seam(c,mid-2,hip.y+1,mid-1,lower-1,pal.lit);
  }
  if(kind==='belle')hem(c,[[mid-coatHalf-1,lower],[mid-coatHalf+1,lower+1],[mid-2,lower-1],
    [mid+coatHalf-1,lower],[mid+coatHalf+1,lower-1]],'#9e7c80','#d0ab95');

  const hands=[['L',p.handL],['R',p.handR]].sort((a,b)=>a[1].depth-b[1].depth);
  for(const [name,hand] of hands){
    const elbow=p['elbow'+name],shoulder=p['shoulder'+name];
    if(hand.depth<ch.depth-2&&Math.abs(hand.x-top)<coatHalf-1)continue;
    seam(c,shoulder.x,shoulder.y+1,elbow.x,elbow.y,INK,5);
    seam(c,elbow.x,elbow.y,hand.x,hand.y-1,INK,5);
    seam(c,shoulder.x,shoulder.y+1,elbow.x,elbow.y,pal.fill,4);
    seam(c,elbow.x,elbow.y,hand.x,hand.y-1,pal.middle,3);
    seam(c,elbow.x-1,elbow.y,hand.x-1,hand.y-1,pal.lit);
    dot(c,hand.x-1,hand.y-1,3,2,kind==='belle'?'#ceb29a':'#a79681');
    dot(c,hand.x-1,hand.y+1,3,2,kind==='scrooge'?'#b48771':'#55403a');
  }
  winterCollar(c,h,ch,pal,front,side,kind);
}

function drawHuman(c,actor,time,kind,d){
  const model=playerMotion;
  const figure={...actor,sprite:'player',kind:'player',appearance:{...DEFAULT_APPEARANCE,...HUMAN_LOOKS[kind]},equipment:{}};
  const pose=playerPose(figure,time,model);
  const p=Object.fromEntries(Object.entries(pose).map(([name,value])=>[name,projectPoint(value,d)]));
  const side=FACE_SIDE[d],front=FRONT[d];
  if(kind==='scrooge'&&p.handR.depth<p.chest.depth)cane(c,p.handR,actor.moving,side);
  drawPlayer(c,figure,time,model,pose);
  drawCoat(c,p,kind,d);
  const h=p.head;
  if(kind==='scrooge'){
    topHat(c,h.x,h.y,side,front);
    if(p.handR.depth>=p.chest.depth)cane(c,p.handR,actor.moving,side);
    if(front){
      dot(c,h.x-5,h.y+4,2,3,'#bab0a6');
      seam(c,h.x+2+side,h.y+8,h.x+4+side,h.y+7,'#79584c');
    }
  }else{
    if(kind==='belle')bonnet(c,h.x,h.y,side,front);
    if(front){
      const hand=p.handL.depth>p.handR.depth?p.handL:p.handR;
      const x=hand.x,y=hand.y;
      shape(c,[[-3,-2],[2,-4],[4,-1],[2,2],[-3,2]],'#715347',x,y);
      shape(c,[[-2,-1],[2,-3],[3,-1],[2,1],[-2,1]],'#e3ca9c',x,y);
      dot(c,x+1,y,1,1,kind==='fred'?'#a04f45':'#9a785f');
    }
  }
}

const SPIRIT_FACE={
  past:{skin:'#e8cbb2',light:'#f7e2b8',shade:'#b28677',eye:'#777675'},
  present:{skin:'#ca8968',light:'#e8a87b',shade:'#9b5948',eye:'#54382f'},
};

function spiritFace(c,x,y,d,palette){
  const side=FACE_SIDE[d],front=FRONT[d];
  shape(c,[[-6,-3],[-4,-7],[3,-7],[6,-3],[6,1],[3,5],[-2,5],[-6,2]],palette.shade,x,y);
  if(!front)return;
  shape(c,[[-5+side,-3],[-3+side,-6],[3+side,-6],[5+side,-2],[4+side,2],[2+side,4],[-2+side,3],[-5+side,1]],
    palette.skin,x,y);
  dot(c,x-3+side,y-2,2,2,palette.light);
  dot(c,x+(side===-1?-4:2)+side,y,1,1,palette.eye);
  if(front>.5)dot(c,x-2+side,y,1,1,palette.eye);
  dot(c,x+side+1,y+2,2,1,palette.light);
}

function candle(c,x,y,time,phase){
  const sway=Math.sin(time*9+phase)>.45?1:0;
  dot(c,x-1,y-1,3,5,'#c8a76f');
  dot(c,x,y-1,1,4,'#f9e2a7');
  dot(c,x,y-2,1,1,'#665059');
  shape(c,[[0,-7+sway],[-1,-5],[-1,-3],[1,-3],[1,-5]],'#edb979',x,y);
  dot(c,x,y-5,1,2,'#fff0b4');
}

function drawPast(c,d,time){
  const side=FACE_SIDE[d],front=FRONT[d];
  const rise=Math.sin(time*2.3)*1.7, sway=Math.sin(time*3.5)*2.1;
  c.translate(0,-3+rise);
  const veil='#72908d',mist='#adc1ac',linen='#ddd7b6',lit='#f1e7c6',shade='#a4a990';
  shape(c,[[-5,-28],[-11,-24],[-12,-13],[-17,-9+sway],[-15,-5+sway],[-9,-6],[-4,-15]],veil);
  shape(c,[[-7,-22],[-10,-15],[-15,-8+sway],[-14,-7+sway],[-9,-9],[-5,-16]],mist);
  shape(c,[[4,-26],[8,-27],[13,-30+sway],[19,-32+sway],[23,-30+sway],[21,-26+sway],
    [17,-22+sway],[10,-22],[6,-19]],veil);
  shape(c,[[5,-24],[10,-26],[16,-29+sway],[21,-29+sway],[20,-26+sway],[16,-24+sway],[9,-23]],mist);
  shape(c,[[6,-17],[14,-16+sway],[18,-20+sway],[22,-20+sway],[20,-16+sway],[17,-12+sway],
    [11,-12],[5,-10]],'#869e8d');
  seam(c,8,-15,16,-15+sway,'#bac6ad',2);
  shape(c,[[-4,-26],[4,-26],[7,-22],[5,-16],[6,-12],[8,-9],[5,-4],[sway-1,1],
    [sway-4,3],[sway-7,1],[-11,-2],[-9,-7],[-6,-15],[-7,-23]],veil);
  shape(c,[[-3,-25],[3,-25],[5,-21],[3,-16],[5,-11],[6,-7],[2,-4],[sway-3,1],
    [sway-6,1],[-9,-2],[-7,-7],[-4,-15],[-6,-22]],linen);
  shape(c,[[-3,-22],[0,-22],[-1,-17],[1,-12],[-1,-7],[sway-5,1],[-7,-2],[-4,-8]],lit);
  shape(c,[[3,-19],[3,-15],[5,-10],[4,-5],[sway-1,0],[sway-2,-2],[1,-7],[1,-13]],shade);
  shape(c,[[-4,-27],[-7,-25],[-10,-23],[-12,-25],[-12,-22],[-9,-18],[-5,-19]],linen);
  shape(c,[[4,-27],[7,-24],[10,-22],[11,-18],[8,-18],[7,-20],[5,-21]],linen);
  dot(c,-11,-20,3,2,SPIRIT_FACE.past.skin);
  dot(c,9,-19,2,2,SPIRIT_FACE.past.skin);
  shape(c,[[-7,-31],[-9,-35],[-5,-40],[0,-41],[7,-39],[9,-35],[7,-29],[8,-26],[3,-26],
    [4,-31],[-4,-29],[-4,-26],[-8,-27]],'#aa9479');
  shape(c,[[-7,-35],[-4,-39],[-1,-40],[5,-38],[7,-35],[6,-31],[4,-31],[2,-36],
    [-2,-32],[-4,-31],[-5,-27],[-7,-28]],'#d6bc91');
  spiritFace(c,side,-33,d,SPIRIT_FACE.past);
  if(!front)shape(c,[[-6,-36],[-3,-39],[2,-39],[6,-36],[4,-31],[0,-29],[-4,-31]],'#ceba8b');
  hem(c,[[-6,-37],[-3,-39],[2,-40],[5,-37]],'#c5ac82','#f5deaa');
  candle(c,0,-42,time,0);
  candle(c,-4,-40,time,2);
  candle(c,4,-41,time,4);
  const spark=Math.floor(time*6)%5;
  dot(c,-11+spark*5,-38+spark%2,1,1,'#e9d7a3');
}

function lantern(c,x,y,phase){
  const gold=phase>.3?'#ffe1a2':'#f3c675';
  shape(c,[[-4,1],[1,-2],[4,1],[4,8],[1,11],[-4,9]],'#372b2a',x,y);
  shape(c,[[-3,2],[0,0],[3,2],[3,8],[0,9],[-3,8]],'#a7774b',x,y);
  dot(c,x-2,y+3,5,5,'#d49756');
  dot(c,x-1,y+3,3,4,gold);
  dot(c,x+1,y+2,1,7,'#5f4537');
  dot(c,x-4,y+8,8,2,'#694a38');
  seam(c,x-2,y+1,x,y-3,'#aa8050');
  seam(c,x,y-3,x+2,y,'#aa8050');
}

function drawPresent(c,d,time,moving){
  const side=FACE_SIDE[d],front=FRONT[d],pace=moving?Math.sin(time*11):0;
  const chestSide=side*3,arm=side===-1?1:-1, bob=Math.round(Math.sin(time*3.3));
  const dark='#30362f',pine='#3d5340',green='#5c7250',moss='#819068',fur='#bd9e7e',cream='#e0c29d';
  for(const s of [-1,1]){
    const dy=s*pace*2;
    shape(c,[[s*8-3,-6+dy],[s*8+2,-6+dy],[s*8+4,-2+dy],[s*8+3,1+dy],[s*8-4,1+dy]],INK);
    dot(c,s*8-3,-3+dy,6,3,'#75513c');
    dot(c,s*8-3,-3+dy,4,1,'#b08256');
  }
  shape(c,[[-17,-4],[-14,-14],[-15,-22],[-12,-30],[-7,-34],[7,-34],[12,-31],
    [16,-24],[14,-17],[17,-6],[12,-2],[1,-4],[-5,-2]],dark);
  shape(c,[[-15,-5],[-12,-15],[-13,-22],[-11,-29],[-6,-33],[6,-33],[11,-30],
    [14,-24],[12,-17],[15,-6],[10,-3],[1,-5],[-6,-3]],pine);
  shape(c,[[-11,-29],[-5,-32],[-4,-23],[-7,-15],[-8,-6],[-13,-6],[-11,-15],[-12,-22]],green);
  shape(c,[[5,-31],[10,-29],[13,-23],[11,-16],[13,-7],[9,-5],[7,-9],[7,-20]],'#4a654a');
  seam(c,-12,-26,-10,-20,moss,2);
  seam(c,-10,-17,-11,-9,'#718060',2);
  if(front){
    shape(c,[[chestSide-4,-29],[chestSide+3,-29],[chestSide+4,-6],[chestSide-5,-6]],'#71523f');
    shape(c,[[chestSide-3,-27],[chestSide+1,-26],[chestSide+2,-7],[chestSide-4,-7]],'#947052');
    shape(c,[[chestSide-1,-31],[chestSide+4,-30],[chestSide+3,-23],[chestSide+6,-15],
      [chestSide+2,-13],[chestSide,-16],[chestSide-2,-24]],'#a65d44');
    seam(c,chestSide+1,-28,chestSide+3,-16,'#cd8257',2);
    dot(c,chestSide-4,-13,10,3,'#4d382e');
    dot(c,chestSide-1,-14,5,4,'#bd8b50');
    dot(c,chestSide,-13,3,2,'#554033');
  }else seam(c,chestSide,-29,chestSide-1,-8,'#344a3a',2);
  hem(c,[[-15,-5],[-9,-3],[-4,-5],[3,-5],[10,-3],[15,-6]],fur,cream);
  hem(c,[[-12,-28],[-8,-32],[-5,-31],[6,-31],[10,-32],[13,-28]],fur,cream);
  const armX=arm*16;
  shape(c,[[arm*8,-27],[arm*13,-28],[arm*14,-32+bob],[arm*18,-31+bob],
    [arm*19,-26],[arm*16,-21],[arm*12,-19],[arm*9,-22]],dark);
  shape(c,[[arm*9,-26],[arm*13,-27],[arm*14,-30+bob],[arm*17,-30+bob],
    [arm*18,-26],[arm*15,-22],[arm*12,-21]],green);
  hem(c,[[arm*14,-30+bob],[arm*17,-30+bob],[arm*18,-26]],fur,cream);
  dot(c,armX-1,-33+bob,4,3,SPIRIT_FACE.present.skin);
  if(front){
    shape(c,[[-arm*8,-25],[-arm*14,-25],[-arm*17,-22],[-arm*17,-18],[-arm*14,-17],[-arm*12,-20],[-arm*9,-20]],dark);
    seam(c,-arm*9,-23,-arm*15,-20,green,4);
    seam(c,-arm*15,-22,-arm*16,-18,cream,2);
    dot(c,-arm*18-(arm<0?2:0),-22,4,3,'#d3916d');
  }
  const hx=side*2;
  shape(c,[[-9,-3],[-9,-7],[-6,-11],[-1,-13],[5,-11],[9,-7],[9,-1],[6,5],
    [3,8],[-4,7],[-7,4]],'#713e32',hx,-33);
  shape(c,[[-8,-6],[-5,-10],[0,-11],[6,-9],[8,-6],[6,-3],[-5,-4],[-7,-2]],'#a95e3d',hx,-33);
  spiritFace(c,hx,-35,d,SPIRIT_FACE.present);
  shape(c,[[-8,-4],[-6,-3],[-3,0],[1,1],[5,-2],[7,-4],[7,2],[4,6],[0,7],[-5,5],[-7,2]],'#ad6341',hx,-33);
  seam(c,hx-6,-34,hx-3,-29,'#cc8555',2);
  seam(c,hx-1,-28,hx+4,-31,'#ca8051');
  if(front){
    dot(c,hx+side-1,-33,4,1,'#824c37');
    dot(c,hx+side,-32,2,1,'#ae6750');
  }
  shape(c,[[-8,-5],[-8,-7],[-4,-9],[-2,-8],[1,-10],[3,-9],[6,-10],[8,-7],[8,-5],[3,-5],[-3,-6]],'#445742',hx,-36);
  seam(c,hx-7,-43,hx-3,-44,'#80936a',2);
  seam(c,hx+1,-44,hx+5,-44,'#728758');
  for(const [x,y] of [[-5,-44],[0,-45],[5,-44],[7,-42]])dot(c,hx+x,y,2,2,'#ac5042');
  lantern(c,armX,-30+bob,Math.sin(time*7));
}

function drawFuture(c,d,time){
  const side=FACE_SIDE[d],front=FRONT[d];
  const drift=Math.sin(time*2.7)*2.3, arm=side||1;
  const ink='#262538',deep='#35334b',cloth='#464663',light='#5d5c80',rim='#77728e';
  shape(c,[[-5,-35],[-10,-29],[-12,-20],[-12,-11],[-18,-2],[-12+drift,-2],
    [-15+drift,2],[-6,0],[-2+drift,3],[4,0],[7+drift,2],[10,0],[17+drift,-1],[12,-6],
    [10,-14],[10,-28],[5,-37]],ink);
  shape(c,[[-4,-34],[-9,-28],[-11,-21],[-11,-11],[-15,-4],[-10+drift,-3],[-11+drift,0],
    [-6,-1],[-2+drift,1],[3,-1],[7+drift,1],[9,-1],[14+drift,-2],[10,-6],[8,-16],[9,-27],[4,-35]],deep);
  shape(c,[[-8,-28],[-3,-30],[-5,-20],[-6,-10],[-8,-4],[-11+drift,-1],[-10,-11],[-10,-21]],cloth);
  shape(c,[[-1,-29],[3,-31],[3,-21],[0,-13],[-1,-6],[-2+drift,1],[-4,-2],[-3,-11],[-2,-20]],light);
  shape(c,[[5,-26],[8,-27],[7,-17],[7,-9],[11,-3],[7+drift,1],[4,-3],[4,-10]],cloth);
  seam(c,-7,-21,-8,-11,'#57546e');
  seam(c,0,-17,-2,-5,'#736b8a');
  seam(c,8,-10,10,-5,'#575572');
  const pointX=arm*(20+(front>0?1:0)), pointY=-28+Math.round(drift*.55);
  shape(c,[[arm*5,-29],[arm*11,-28],[pointX-3*arm,pointY-1],[pointX-2*arm,pointY+2],
    [arm*16,-24],[arm*14,-19],[arm*12,-14],[arm*10,-17],[arm*8,-25]],ink);
  shape(c,[[arm*6,-28],[arm*11,-27],[pointX-2*arm,pointY],[arm*16,-25],[arm*13,-18],
    [arm*12,-17],[arm*11,-22]],cloth);
  seam(c,arm*7,-28,pointX-2*arm,pointY,light);
  seam(c,arm*15,-24,arm*12,-18,light);
  seam(c,pointX-2*arm,pointY+1,pointX+3*arm,pointY-1,'#a39795',2);
  dot(c,pointX-arm,pointY+2,2,1,'#827882');
  const hx=side*2,hy=-34;
  shape(c,[[-10,6],[-8,2],[-7,-6],[-4,-11],[1,-13],[5,-12],[8,-8],[10,0],[8,5],
    [5,9],[-2,10],[-8,8]],ink,hx,hy);
  shape(c,[[-8,6],[-7,1],[-6,-6],[-3,-10],[1,-12],[5,-10],[8,-6],[9,1],[6,5],[4,7],
    [-2,8],[-7,7]],cloth,hx,hy);
  shape(c,[[-6,0],[-5,-6],[-2,-9],[1,-11],[4,-10],[0,-8],[-3,-3],[-4,4],[-7,6]],light,hx,hy);
  if(front){
    const fx=hx+side*2;
    shape(c,[[-5,1],[-4,-5],[0,-8],[3,-8],[6,-4],[5,1],[2,5],[-3,5]],'#191924',fx,hy);
    shape(c,[[-3,-2],[-1,-6],[2,-7],[4,-4],[3,3],[-1,4]],'#11121b',fx,hy);
    seam(c,fx-5,hy+1,fx-2,hy+5,rim);
    seam(c,fx-2,hy+5,fx+4,hy+3,light);
  }else{
    seam(c,hx+1,hy-10,hx+3,hy+4,deep,2);
    seam(c,hx-7,hy+4,hx+5,hy+6,light);
  }
  seam(c,hx-7,hy+7,hx+3,hy+9,'#514b6a');
}

function spiritKind(actor){
  const id=actor.carolKind||String(actor.id||'').replace(/^diagon-carol-/,'');
  return DIAGON_CAROL_SPIRIT_KINDS.includes(id)?id:null;
}

export function drawDiagonCarolSpirit(c,actor,time,animator,size=43){
  const kind=spiritKind(actor);
  if(!kind)return false;
  const direction=facingIndex(actor.faceX??0,actor.faceY??1);
  const frame=Number.isFinite(time)?time:0;
  // The hand-painted human coats and hats use the full pose coordinates.
  // Scale the whole figure about its feet, leaving the spirits at their authored size.
  const scale=size/43*(kind==='christmas-past'?.5:Object.hasOwn(HUMAN_LOOKS,kind)?34/46:1);
  c.save();
  c.translate(Math.round(actor.x),Math.round(actor.y));
  c.scale(scale,scale);
  if(kind==='christmas-past')drawPast(c,direction,frame);
  else if(kind==='christmas-present')drawPresent(c,direction,frame,actor.moving);
  else if(kind==='christmas-yet-to-come')drawFuture(c,direction,frame);
  else drawHuman(c,actor,frame,kind,direction);
  c.restore();
  return true;
}
