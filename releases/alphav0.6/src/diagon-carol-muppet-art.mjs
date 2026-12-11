import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const MUPPET_RENDER_SCALE = .75;

// Adapted from the two generated Diagon Alley Carol concept boards. The
// directional head and costume shapes follow Wildbound's own rig joints.
const looks={
  bob:{head:'frog',scale:1.05,build:'slender',skin:'#8ea848',shirt:'#656373',pants:'#78614c',shoes:'#4c3b33',
    cloth:['#35313f','#5c5b6d','#84818b','#a85538','#d79057']},
  'tiny-tim':{head:'frog',scale:.7,build:'slender',skin:'#a2b850',shirt:'#666e47',pants:'#856448',shoes:'#554333',
    cloth:['#3c3f35','#606848','#88885a','#a75636','#d68e52']},
  emily:{head:'pig',scale:1.04,build:'broad',skin:'#b76979',shirt:'#754052',pants:'#aa8071',shoes:'#50363b',
    cloth:['#482c42','#783f59','#a25e71','#bd8c78','#dfb39f']},
  dickens:{head:'gonzo',scale:1.05,build:'slender',skin:'#648aca',shirt:'#a14b48',pants:'#695045',shoes:'#503d39',
    cloth:['#513039','#963f3f','#bd6256','#c68a52','#ead09a']},
  rizzo:{head:'rat',scale:.72,build:'slender',skin:'#bb8170',shirt:'#bfac83',pants:'#806045',shoes:'#af705e',
    cloth:['#433c32','#696a42','#898551','#8c4e46','#bf9853']},
  fozziwig:{head:'bear',scale:1.12,build:'broad',skin:'#cb9a60',shirt:'#a75970',pants:'#695453',shoes:'#52393b',
    cloth:['#543143','#a15872','#c27c89','#d49873','#ecd0a7']},
  'jacob-marley':{head:'statler',scale:1.08,build:'slender',skin:'#a9d3dd',shirt:'#396779',pants:'#376579',shoes:'#54798e',
    cloth:['#293e54','#385e72','#6496a7','#ab9d83','#ccdbd1']},
  'robert-marley':{head:'waldorf',scale:1.07,build:'broad',skin:'#b1cbe2',shirt:'#625179',pants:'#505978',shoes:'#5c7196',
    cloth:['#39334f','#594776','#8174a0','#b49272','#dad7cc']},
};

const front=[1,.75,.26,0,0,0,.26,.75];
const rear=[0,0,0,.66,1,.66,0,0];
const side=[0,-1,-1,-1,0,1,1,1];
const offset=[0,1.75,3.7,1.1,0,1.1,3.7,1.75];
const pixel=(c,color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const drawLine=(c,color,x,y,ex,ey,width=1)=>pixelLine(c,{x,y},{x:ex,y:ey},color,width);

function headPen(c,h,d){
  const x=Math.round(h.x),y=Math.round(h.y);
  const direction=side[d]||1;
  return {
    shape:(color,points)=>poly(c,color,points.map(([px,py])=>[x+px*direction,y+py])),
    dot:(color,px,py,w=1,height=1)=>pixel(c,color,x+px*direction-(direction<0?w-1:0),y+py,w,height),
    line:(color,ax,ay,bx,by)=>drawLine(c,color,x+ax*direction,y+ay,x+bx*direction,y+by),
  };
}

function eye(p,x,y,white,ink,width=2){
  p.dot(white,x,y,width,3);
  if(width===3)p.dot(white,x+1,y-1);
  p.dot(ink,x+width-1,y+1);
  p.dot(ink,x+width-1,y+2);
}

function topHat(p,d,{base,shadow,rim,band,tall=11}){
  const turn=offset[d]*.32;
  p.shape(shadow,[[-6+turn,-tall],[-4+turn,-tall-1],[3+turn,-tall-1],[5+turn,-tall],
    [4+turn,-8],[7+turn,-8],[7+turn,-6],[4+turn,-6],[-4+turn,-6],[-7+turn,-7],[-4+turn,-9]]);
  p.shape(base,[[-5+turn,-tall],[3+turn,-tall],[4+turn,-tall+1],[3+turn,-8],[-3+turn,-8]]);
  p.line(rim,-3+turn,-tall,2+turn,-tall);
  p.line(band,-3+turn,-9,3+turn,-9);
  p.line(base,-6+turn,-7,6+turn,-7);
}

function frog(p,d,child){
  const f=offset[d],w=front[d]>.55?6:5,back=rear[d]>.4;
  const ink='#33412e',shade=child?'#6d833e':'#5f793e',base=child?'#a2b850':'#8aa74b';
  p.shape(ink,[[-w,-3],[-w+1,-6],[-4,-8],[-1,-8],[0,-6],[2,-8],[5,-8],[w,-6],[w+f*.63,-2],
    [w+f*.85,1],[w-1,4],[f,5],[-w+1,3],[-w,0]]);
  p.shape(shade,[[-w+1,-3],[-w+2,-6],[-3,-7],[-1,-7],[0,-5],[3,-7],[5,-7],[w-1,-4],[w+f*.71,0],
    [w-.7,3],[f,4],[-w+1,2]]);
  p.shape(base,[[-w+1,-3],[-w+2,-5],[-2,-6],[2,-5],[4,-6],[w-1,-4],[w+f*.7,-1],[w-1,1],[-3,1]]);
  if(back){
    p.line(base,-3,-5,2,-6);
    p.dot(shade,2,2,3,2);
  }else{
    const lip=front[d]>.45?-4:0;
    p.shape(ink,[[lip,1],[w+f*.48,.2],[w-1,2.45],[f*.6,3.55],[lip+.5,2.5]]);
    p.line('#864942',lip+1,2,w-1.5,2);
    p.line(child?'#b9c464':'#a5b660',-1,3,w-2,2.9);
  }
  if(child){
    p.shape('#674632',[[-6,-7],[-5,-10],[-2,-12],[3,-12],[6,-10],[8,-7],[4,-6],[2,-8],[-4,-7]]);
    p.shape('#ae7b46',[[-5,-8],[-4,-10],[-1,-11],[3,-11],[5,-9],[3,-8]]);
    p.line('#d3a467',-3,-9,2,-11);
    p.line('#bc8b56',-4,-8,7,-7);
  }else topHat(p,d,{base:'#626172',shadow:'#393343',rim:'#89818a',band:'#393c4d',tall:15});
  if(!back){
    const eyes=front[d]>.45?[-4,1]:[Math.round(f*.62)];
    for(const pos of eyes){
      p.shape(shade,[[pos-1,-6],[pos,-8],[pos+2,-8],[pos+3,-6],[pos+3,-3],[pos,-3]]);
      p.dot('#ebe3bd',pos,-6,3,3);
      p.dot('#eee8c9',pos+1,-7);
      p.dot(ink,pos+2,-6);
      p.dot(ink,pos+1,-5,2);
    }
  }
}

function pig(p,d){
  const f=offset[d],back=rear[d]>.35;
  p.shape('#523144',[[-10,1],[-10,-6],[-8,-10],[-4,-13],[2,-13],[7,-11],[9,-8],[9,-2],[7,3],[2,6],[-6,5]]);
  p.shape('#864a68',[[-9,0],[-9,-6],[-7,-10],[-3,-12],[2,-12],[7,-10],[8,-7],[7,-2],[6,3],[2,5],[-6,4]]);
  p.line('#b8798d',-8,-7,-3,-10);
  p.line('#63384f',-9,-2,-6,2);
  if(back){
    p.shape('#965673',[[-8,-6],[-7,-9],[-3,-11],[2,-11],[6,-9],[7,-6],[4,-1],[-4,0],[-8,-2]]);
    p.line('#b97589',-5,-9,1,-10);
    p.dot('#cf947b',-3,2,6,2);
    p.dot('#64404f',-2,4,4,2);
    return;
  }
  p.shape('#604b3c',[[-7,-6],[-5,-10],[1,-11],[6,-10],[8,-6],[7,-2],[9,4],[7,8],
    [3,7],[0,5],[-4,8],[-8,7],[-9,4],[-7,0]]);
  p.shape('#b68e56',[[-6,-6],[-4,-9],[1,-10],[5,-9],[7,-6],[6,-1],[8,4],[6,7],[3,6],[1,4],
    [-4,7],[-7,6],[-8,4],[-6,0]]);
  p.shape('#d6ae70',[[-6,-4],[-5,-7],[-1,-9],[2,-9],[2,-7],[-2,-5],[-4,1],[-3,4],[-5,6],[-7,4]]);
  p.shape('#754c47',[[-5,-5],[-5,-9],[-1,-7],[4,-7],[7,-9],[7,-5],[6+f*.7,-1],[5+f*.55,2],
    [3+f*.45,5],[-2,5],[-5,2]]);
  p.shape('#d69e86',[[-4,-5],[-4,-7],[-1,-6],[4,-6],[6,-7],[6,-4],[5+f*.72,-1],[4+f*.49,3],
    [2+f*.42,4],[-2,4],[-4,1]]);
  p.shape('#eebca0',[[-3,-3],[-2,-5],[3,-5],[5+f*.55,-3],[4+f*.5,1],[1+f*.4,3],[-3,2]]);
  if(front[d]>.44)eye(p,-3,-4,'#f2ded0','#664155');
  eye(p,Math.round(f*.62+1),-4,'#fff0d7','#554151');
  const nose=f*.85;
  p.shape('#ac6d6d',[[nose-2,-.15],[nose-1,-1],[nose+2,-1],[nose+4,.5],[nose+3,2],[nose,2],[nose-2,1]]);
  p.dot('#da9588',nose-1,0,4,2);
  p.line('#f1b2a0',nose-1,0,nose+2,0);
  p.dot('#845256',nose+1,1);
  if(front[d]>.44)p.dot('#845256',nose-1,1);
  p.line('#edba99',-7,-6,-4,-10);
  p.line('#ca8e85',-8,-5,-8,0);
  p.dot('#edc477',-6,-1,3,2);p.dot('#be8c55',-6,1,2,3);p.dot('#efc485',-5,3,2,2);
  p.dot('#5b3b45',nose,3,2);
}

function gonzo(p,d){
  const f=offset[d],back=rear[d]>.35;
  p.shape('#413e58',[[-5,-5],[-3,-9],[3,-9],[6,-5],[6,0],[5,3],[2,5],[-3,4],[-5,1]]);
  p.shape('#5570a6',[[-4,-5],[-2,-8],[2,-8],[5,-5],[5,0],[4,3],[1,4],[-3,3],[-4,0]]);
  p.shape('#718ec5',[[-4,-5],[-2,-7],[2,-7],[4,-5],[2,-2],[-2,1],[-4,0]]);
  if(!back){
    if(front[d]>.43)eye(p,-3,-5,'#eee1b6','#403754',3);
    eye(p,Math.round(f*.38+1),-5,'#f1e2ad','#43364d',3);
    p.shape('#3a517b',[[f-2,-2],[f+1,-2.8],[f+5,-2.35],[f+8,-1.3],[f+9,0],
      [f+9,1.5],[f+7,2.5],[f+3,2.6],[f-2,1.3]]);
    p.shape('#639acc',[[f-1,-1.2],[f+1,-2],[f+5,-1.6],[f+7.5,-.6],[f+8.1,.2],
      [f+8.1,1.1],[f+6.6,1.8],[f+3.1,1.8],[f-1,.6]]);
    p.line('#9dc5df',f+.5,-1.4,f+5.2,-.65);
    p.line('#703e4e',f-2,2,f+3,2.5);
  }else p.line('#a19cba',-4,-3,0,-6);
  topHat(p,d,{base:'#b37a45',shadow:'#643f39',rim:'#d4a66b',band:'#9d4e4c',tall:15});
  p.shape('#395583',[[-4,-10],[-11,-14],[-14,-13],[-12,-16],[-10,-17],[-7,-16],[-4,-12]]);
  p.line('#8096ca',-12,-15,-6,-13);
}

function rat(p,d){
  const f=offset[d],back=rear[d]>.35;
  p.shape('#553b34',[[-10,-9],[-8,-12],[-5,-12],[-2,-9],[-2,-5],[-4,-3],[-8,-4],[-10,-6]]);
  p.shape('#91604e',[[-9,-9],[-7,-11],[-5,-11],[-3,-9],[-3,-5],[-5,-4],[-8,-5],[-9,-7]]);
  if(front[d]>.43||back){
    p.shape('#543b35',[[2,-9],[4,-12],[8,-12],[10,-9],[10,-5],[8,-3],[4,-4],[2,-6]]);
    p.shape('#9d6e56',[[3,-9],[5,-11],[8,-11],[9,-9],[9,-5],[7,-4],[4,-5],[3,-7]]);
  }
  p.shape('#523b33',[[-8,-7],[-6,-10],[-3,-10],[-1,-7],[2,-7],[4,-10],[7,-10],[8,-7],[7,-4],
    [5,-2],[6+f,1],[5+f,3],[2,5],[-3,4],[-5,1],[-6,-4]]);
  p.shape('#986853',[[-7,-7],[-6,-9],[-4,-9],[-2,-6],[2,-6],[4,-9],[6,-9],[7,-7],[6,-5],
    [4,-2],[5+f*.8,1],[5+f*.62,2],[2,4],[-3,3],[-4,0],[-4,-4]]);
  if(back){
    p.dot('#925c50',-6,-8,2,3);p.dot('#a97866',5,-8,2,3);
  }else{
    p.shape('#bf8474',[[-8,-9],[-6,-10],[-4,-9],[-3,-7],[-5,-5],[-8,-6]]);
    if(front[d]>.43)p.shape('#c68c78',[[5,-10],[8,-10],[9,-8],[8,-5],[5,-5],[4,-7]]);
  }
  if(back)p.line('#b17e63',-3,-4,2,-5);
  else{
    p.shape('#b78868',[[-3,-3],[2,-4],[3+f*.65,-2],[5+f*.9,1],[3+f*.58,2],[1,3],[-3,1]]);
    if(front[d]>.45)eye(p,-3,-4,'#eddbb0','#3f3031');
    eye(p,Math.round(f*.36+1),-4,'#eddbb0','#3f3031');
    p.dot('#c37d70',Math.round(f+4),0,2,2);
    p.dot('#75454b',Math.round(f+5),1);
    p.line('#755145',f*.7+1,2,f+4,2);
    p.dot('#ebc794',f+4,2);
    p.dot('#dbc1a1',f+7,1,2);
  }
}

function bear(p,d){
  const f=offset[d],back=rear[d]>.4;
  p.shape('#6d4738',[[-10,-8],[-10,-11],[-7,-13],[-4,-12],[-3,-8],[-5,-6],[-8,-6]]);
  p.shape('#c59258',[[-9,-8],[-9,-11],[-7,-12],[-5,-11],[-4,-8],[-6,-7],[-8,-7]]);
  if(front[d]>.43||back){
    p.shape('#6d4738',[[4,-9],[4,-12],[7,-14],[10,-12],[10,-9],[8,-7],[6,-7]]);
    p.shape('#d2a063',[[5,-9],[5,-12],[7,-13],[9,-12],[9,-9],[7,-8]]);
  }
  p.shape('#614539',[[-8,-8],[-7,-10],[-4,-10],[-3,-8],[3,-8],[5,-10],[7,-10],[8,-8],[7,-4],
    [7,1],[4+f*.45,5],[-3,5],[-6,2],[-7,-3]]);
  p.shape('#b88753',[[-7,-7],[-6,-9],[-4,-9],[-3,-7],[3,-7],[5,-9],[7,-8],[6,-4],[6,1],
    [4+f*.35,4],[-3,4],[-6,1],[-6,-4]]);
  p.shape('#d6a469',[[-6,-5],[-3,-8],[1,-8],[4,-6],[4,0],[2,2],[-4,2],[-6,0]]);
  if(!back){
    if(front[d]>.45)eye(p,-4,-5,'#f2e1be','#584040');
    eye(p,Math.round(1+f*.46),-5,'#f2e1be','#584040');
    p.shape('#e4bb80',[[f-4,0],[f-2,-2],[f+2,-2],[f+4,0],[f+3,3],[f,4],[f-3,2]]);
    p.dot('#79444f',f-1,-1,3,3);
    p.dot('#d48e93',f-1,-1,2,2);
    p.shape('#694342',[[f-2,2],[f+3,1.5],[f+2.4,3.5],[f-.7,4.1]]);
    p.dot('#c28077',f-.6,3,2);
  }
  p.shape('#726567',[[-7,-9],[-5,-12],[-1,-13],[2,-12],[6,-12],[8,-9],[7,-5],[6,-4],[5,-7],
    [2,-9],[-2,-10],[-5,-8],[-5,-5],[-7,-5]]);
  p.shape('#c8b8aa',[[-6,-9],[-4,-11],[-1,-12],[2,-11],[6,-11],[7,-9],[6,-6],[5,-8],[1,-10],
    [-2,-10],[-5,-8],[-5,-6],[-6,-6]]);
  p.line('#ecdbc2',-4,-10,-.5,-11);
  p.dot('#e9d7c0',-6,-7,2,2);p.dot('#e4ceb0',5,-6,2,2);
  if(back){p.line('#ded0b8',-4,-8,4,-8);p.dot('#9c656f',-1,-5,3,2);}
}

function marley(p,d,waldorf){
  const f=offset[d],back=rear[d]>.4,wide=waldorf?6:5;
  const ink='#344759',shade=waldorf?'#7486a4':'#628b9d',base=waldorf?'#9db0cb':'#99bbc5';
  p.shape(ink,[[-wide,-3],[-wide,-7],[-wide+2,-10],[wide-2,-10],[wide,-7],[wide,-1],
    [wide-1,3],[2,6],[-wide+2,5],[-wide,1]]);
  p.shape(shade,[[-wide+1,-3],[-wide+1,-7],[-wide+3,-9],[wide-2,-9],[wide-1,-6],[wide-1,0],
    [wide-2,3],[2,5],[-wide+2,4],[-wide+1,1]]);
  p.shape(base,[[-wide+1,-5],[-wide+2,-7],[-wide+3,-9],[wide-2,-9],[wide-1,-6],[wide-2,-2],
    [2,2],[-wide+2,2]]);
  const silver=waldorf?'#c3d2e0':'#bddee2';
  if(back){
    p.shape('#657d95',[[-wide,-5],[-wide+2,-7],[-wide+2,-4],[wide-2,-4],[wide-2,-7],[wide,-5],
      [wide,1],[wide-2,4],[-wide+2,4],[-wide,1]]);
    p.line(silver,-wide+1,-5,-wide+1,1);p.line(silver,wide-1,-5,wide-1,1);
    p.line('#9db4c9',-wide+1,2,wide-1,2);
    return;
  }
  p.line(silver,-wide,-5,-wide+1,-1);
  if(front[d]>.43)p.line(silver,wide,-5,wide-1,-1);
  if(front[d]>.45)eye(p,-4,-4,'#dddccd',ink);
  eye(p,Math.round(f*.47+1),-4,'#dddccd',ink);
  p.line(ink,Math.round(f*.45),-5,Math.round(f*.45)+3,-5);
  if(!waldorf)p.shape('#789eb0',[[f-.8,-4],[f+1,-3],[f+5,.5],[f+3,2],[f+.8,2],[f-.2,0]]);
  if(waldorf){
    p.shape('#c6d8e1',[[f-3,1],[f-1,0],[f+3,0],[f+4,2],[f+3,3],[f-3,2]]);
    p.line('#716971',f-1,3,f+2,3);
    p.dot('#c4d6e1',-wide,-3,3,2);p.dot('#aac1d3',-wide-1,-1,3,2);
  }else p.line('#47596c',f-2,3,f+2,3);
  p.shape(silver,[[-wide-3,-7],[-wide,-7],[-wide+1,-10],[-wide+4,-12],[2,-12],[4,-10],
    [1,-10],[-2,-10],[-wide+2,-8],[-wide,-5],[-wide-2,-5]]);
}

export function drawDiagonMuppetHead(c,head,d,kind){
  const p=headPen(c,head,d);
  switch(looks[kind]?.head){
    case 'frog':frog(p,d,kind==='tiny-tim');break;
    case 'pig':pig(p,d);break;
    case 'gonzo':gonzo(p,d);break;
    case 'rat':rat(p,d);break;
    case 'bear':bear(p,d);break;
    case 'statler':marley(p,d,false);break;
    case 'waldorf':marley(p,d,true);break;
  }
}

export function drawDiagonMuppetCoat(c,p,d,kind){
  const [ink,base,light,accent,linen]=looks[kind].cloth;
  const x=p.chest.x,y=p.chest.y,waist=p.pelvis.y;
  const w=Math.max(4.5,Math.abs(p.shoulderL.x-p.shoulderR.x)*.52);
  const seam=x+side[d]*Math.min(w-2,offset[d]*.75);
  poly(c,ink,[[x-w,y-1],[x-3,y-3],[x+3,y-3],[x+w,y-1],[x+w-.1,waist],[x+1,waist+2],[x-w,waist+1]]);
  poly(c,base,[[x-w+1,y],[x-2.5,y-2],[x+2.5,y-2],[x+w-1,y],[x+w-.9,waist-.5],[x+1,waist+1],[x-w+1,waist]]);
  if(front[d]>.15){
    poly(c,light,[[x-w+.6,y-1],[seam-1,y-2],[seam-1,y],[seam+.7,y+5],[seam-2,y+2]]);
    if(front[d]>.43)poly(c,light,[[seam+1,y-2],[x+w-.6,y-1],[seam+3,y+1],[seam+.3,y+5]]);
    pixel(c,linen,seam-1,y-2,3,2);
    drawLine(c,accent,seam,y+1,seam-1,waist-1,2);
    pixel(c,linen,seam+1,y+4);
    pixel(c,linen,seam+1,waist-1);
  }else{
    drawLine(c,light,x-w+1,y-.5,x+w-1,y+.1);
    drawLine(c,ink,x,waist-1,x+side[d]*.7,y+2);
    drawLine(c,accent,x-w+1,waist,x+w-1,waist-.4);
  }
  if(['bob','tiny-tim','rizzo','emily'].includes(kind)){
    const scarf=kind==='emily'?'#9b5876':kind==='rizzo'?'#a35849':accent;
    drawLine(c,ink,x-w+.4,y-1,x+w-.3,y-1,3);
    drawLine(c,scarf,x-w+1,y-2,x+w-1,y-1,2);
    drawLine(c,kind==='emily'?'#d6a08e':linen,x-w+2,y-2,x+1,y-2);
    if(front[d]>.2&&kind!=='rizzo'){
      poly(c,scarf,[[seam+1,y-1],[seam+3,y-1],[seam+4,y+4],[seam+4,waist],[seam+2,waist],
        [seam+2,y+4]]);
      pixel(c,linen,seam+2,y+3,2);pixel(c,linen,seam+2,y+6,2);
    }
  }
  if(front[d]>.45&&kind==='bob'){
    poly(c,'#a9b954',[[x-4,y-3],[x+4,y-3],[x+2,y+.7],[x+.5,y-1],[x-1,y+1],[x-1.9,y-.8],[x-3.3,y+.1]]);
  }
  if(front[d]>.2&&kind==='fozziwig'){
    poly(c,'#edd4b6',[[seam-3,y-2],[seam+2,y-2],[seam+3,y+1],[seam+1,y+3],[seam-2,y+2]]);
    drawLine(c,'#ae8b79',seam-.2,y-1,seam+1,y+2);
    pixel(c,'#d9b078',x+w-1,y+3);pixel(c,'#d9b078',x+w-1,y+6);
  }
}

export function drawDiagonMuppetDetails(c,p,d,kind){
  const x=p.pelvis.x,y=p.pelvis.y;
  if(kind==='rizzo'&&front[d]<.76){
    const to=side[d]||1;
    drawLine(c,'#573d42',x,y,x-to*6,y+7,2);
    drawLine(c,'#9d665e',x-to*6,y+7,x-to*10,y+6,2);
    drawLine(c,'#9d665e',x-to*10,y+6,x-to*12,y+1,2);
    drawLine(c,'#c3877c',x-to*12,y+1,x-to*10,y-3);
    drawLine(c,'#c3877c',x-to*10,y-3,x-to*8,y-2);
  }
  if(['bob','tiny-tim','dickens'].includes(kind)){
    const [ink,base,light]=looks[kind].cloth,seam=side[d]*2;
    const length=kind==='tiny-tim'?7:10;
    poly(c,ink,[[x-5,y-.5],[x+5,y-.5],[x+7,y+length],[x+2,y+length],[x+seam,y+2],
      [x-2,y+length],[x-7,y+length-1]]);
    poly(c,base,[[x-4,y],[x+4,y],[x+6,y+length-1],[x+3,y+length-1],[x+seam,y+1],
      [x-3,y+length-1],[x-6,y+length-2]]);
    drawLine(c,light,x-4,y+1,x-5,y+length-2);
  }
  if(kind==='emily'||kind==='fozziwig'){
    const [ink,base,light]=looks[kind].cloth;
    const emily=kind==='emily',skirt=emily?14:7,width=emily?9:8;
    poly(c,ink,[[x-5,y-.6],[x+5,y-.6],[x+width,y+skirt-2],[x+width-1,y+skirt],[x-width+1,y+skirt],
      [x-width,y+skirt-2]]);
    poly(c,base,[[x-4,y],[x+4,y],[x+width-1,y+skirt-2],[x+width-2,y+skirt-1],
      [x-width+2,y+skirt-1],[x-width+1,y+skirt-2]]);
    drawLine(c,light,x-width+2,y+skirt-2,x+width-2,y+skirt-2);
    if(emily&&front[d]>.2){
      const seam=x+side[d]*3;
      poly(c,'#b28a78',[[seam-1,y],[seam+2,y],[seam+4,y+skirt-1],[seam-3,y+skirt-1]]);
      drawLine(c,'#dfb5a0',seam-2,y+skirt*.55,seam+3,y+skirt*.55);
      drawLine(c,'#d8a98e',seam-3,y+skirt-2,seam+4,y+skirt-2);
    }
  }
  if(kind.endsWith('marley')){
    const end=side[d]||1,[ink,base,light]=looks[kind].cloth,drift=side[d]*3;
    poly(c,'#365a75',[[x-6,y],[x+7,y],[x+7+drift,y+8],[x+4+drift,y+14],[x+2+drift,y+17],
      [x-1+drift,y+15],[x+1+drift,y+12],[x-2+drift,y+11],[x-5+drift,y+16],[x-6+drift,y+14],
      [x-5+drift,y+9],[x-8+drift,y+12],[x-9+drift,y+9]]);
    poly(c,'#629eb6',[[x-3,y+5],[x+6,y+3],[x+3+drift,y+12],[x+2+drift,y+15],
      [x+4+drift,y+16],[x+1+drift,y+16],[x-1+drift,y+14],[x+1+drift,y+10],[x-3+drift,y+10],
      [x-6+drift,y+14],[x-6+drift,y+10]]);
    poly(c,ink,[[x-6,y-1],[x+6,y-1],[x+7+drift,y+8],[x+9+drift,y+10],[x+4+drift,y+9],
      [x+2+drift,y+6],[x-2+drift,y+7],[x-5+drift,y+10],[x-5+drift,y+6],[x-9+drift,y+9]]);
    poly(c,base,[[x-5,y],[x+5,y],[x+6+drift,y+7],[x+2+drift,y+5],[x-2+drift,y+6],
      [x-5+drift,y+8],[x-5+drift,y+5],[x-7+drift,y+7]]);
    drawLine(c,light,x-5,y+1,x-6+drift,y+6);
    drawLine(c,'#4b5765',x-end*3,y-8,x+end*6,y+7,2);
    for(let step=0;step<5;step++){
      const link=x+end*(-3+2.1*step),row=y-8+step*3.5;
      pixel(c,'#b8c6c9',link,row,2);
      pixel(c,'#8194a0',link+end,row+1,2);
    }
  }
}

function crutch(c,hand,ground,out){
  const x=hand.x,y=hand.y;
  const foot=x+out*4;
  drawLine(c,'#5b4334',x-1,y-5,foot,ground,3);
  drawLine(c,'#b08a52',x,y-4,foot,ground-2,2);
  drawLine(c,'#d3ac68',x,y-3,foot,ground-3);
  pixel(c,'#d5ad6b',x-3,y-6,6,2);
  pixel(c,'#6a5850',foot-1,ground-1,3,2);
}

export function drawDiagonMuppetHandProp(c,p,d,kind){
  if(kind==='tiny-tim'){
    crutch(c,p.handR,Math.max(p.footL.y,p.footR.y),Math.sign(p.handR.x-p.pelvis.x)||1);
    return;
  }
  if(rear[d]>.5)return;
  if(kind==='dickens'){
    const {x,y}=p.handL;
    const s=side[d]||1;
    poly(c,'#553836',[[x-s*2,y-7],[x+s*2,y-6],[x+s*6,y-9],[x+s*8,y-7],
      [x+s*5,y],[x+s*2,y+1],[x-s*2,y-.8]]);
    poly(c,'#e8c89b',[[x-s*1.7,y-7],[x+s*2,y-6],[x+s*6,y-8.5],[x+s*6.7,y-7],
      [x+s*3,y-4],[x-s,y-5]]);
    drawLine(c,'#ab7652',x+s*2,y-5,x+s*2,y-1);
  }
  if(kind==='robert-marley'){
    const x=(p.handR.x+p.handL.x)*.5+side[d]*2;
    const y=(p.handR.y+p.handL.y)*.5-2,w=front[d]<.3?4:6;
    poly(c,'#453340',[[x-w,y-2],[x-w+2,y-4],[x+w-1,y-4],[x+w,y-2],[x+w,y+4],[x-w,y+4]]);
    pixel(c,'#895e51',x-w+1,y-1,w*2-2,4);
    drawLine(c,'#b4a2a0',x-w+1,y-2,x+w-1,y-2);
    pixel(c,'#d0a16a',x-1,y-1,3,3);
    pixel(c,'#4a3e46',x,y);
  }
}

export function carolMuppetKind(actor){
  const role=actor.carolKind??String(actor.npcId??actor.id??'').replace(/^diagon-carol-/,'');
  return Object.hasOwn(looks,role)?role:null;
}

export function carolMuppetFit(actor,time,size=43){
  const kind=carolMuppetKind(actor);
  if(!kind)return null;
  const lift=kind.endsWith('marley')?(4+Math.sin(time*2+(kind==='jacob-marley'?0:1)))*size/43:0;
  return {kind,lift,size:size*looks[kind].scale*MUPPET_RENDER_SCALE};
}

export function drawDiagonCarolMuppet(c,actor,time,animator,size=43){
  const fit=carolMuppetFit(actor,time,size);
  if(!fit)return false;
  const {skin,shirt,pants,shoes,build}=looks[fit.kind];
  animator.draw(c,{...actor,y:actor.y-fit.lift,kind:'player',sprite:'player',carolMuppet:fit.kind,
    appearance:{skin,shirt,pants,shoes,build,hair:'none',hairColor:skin}},time,fit.size);
  return true;
}
