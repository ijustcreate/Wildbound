import {pixelPolygon} from './pixel-shapes.mjs';

const stone=['#2d2934','#49404a','#66545a','#8e736b','#a78774'];
const metal=['#372622','#69492e','#a06d3c','#ca9454','#e4b965','#f4d890'];
const oak=['#211c21','#47322a','#69442e','#965c39','#ba8653'];
const prune=['#251e35','#382b49','#543858','#76516d','#94657a'];
const tau=Math.PI*2;
const frac=n=>n-Math.floor(n);
const mote=(x,y)=>frac(Math.sin(x*91.31+y*71.29)*31870.2617);
const fill=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};

// Castles are authored at half scale. Fixtures retain one world pixel per artwork pixel.
function worldArt(c,x,y,paint){
  c.save();c.translate(Math.round(x*2)/2,Math.round(y*2)/2);c.scale(.5,.5);
  paint(c);c.restore();
}

function bakedArt(radius,rise,base,paint){
  const frames=[];
  return (c,frame=0)=>{
    if(typeof document==='undefined'||!c.drawImage){paint(c,frame);return;}
    let layer=frames[frame];
    if(!layer){
      layer=document.createElement('canvas');layer.width=radius*2+1;layer.height=rise+base;
      const pen=layer.getContext('2d');pen.translate(radius,rise);paint(pen,frame);
      frames[frame]=layer;
    }
    c.imageSmoothingEnabled=false;c.drawImage(layer,-radius,-rise);
  };
}

function line(c,x1,y1,x2,y2,color,w=1){
  const span=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));
  for(let i=0;i<=span;i++)fill(c,color,x1+(x2-x1)*i/span,y1+(y2-y1)*i/span,w,1);
}

function orbit(c,x,y,rx,ry,angle,color,glint){
  const cosine=Math.cos(angle),sine=Math.sin(angle);
  const point=a=>({x:x+Math.cos(a)*rx*cosine-Math.sin(a)*ry*sine,y:y+Math.cos(a)*rx*sine+Math.sin(a)*ry*cosine});
  let previous=point(0);
  for(let segment=1;segment<=92;segment++){
    const next=point(segment*tau/92);
    line(c,previous.x,previous.y,next.x,next.y,segment>40&&segment<71&&glint?glint:color);
    previous=next;
  }
}

function spark(c,x,y,color,arm=2){
  fill(c,color,x-arm,y,arm*2+1,1);fill(c,color,x,y-arm,1,arm*2+1);
}

function archTop(x,rise,width){return -rise+Math.round((Math.abs(x)/width)**1.6*rise*.38);}

function nightWindow(c,variation){
  const half=19,height=52,low=-4;
  fill(c,stone[0],-half-6,0,(half+6)*2+1,5);
  for(let x=-half-4;x<=half+4;x++){
    const top=archTop(x,height+5,half+4);
    const edge=Math.abs(x)>half||x<-half+2;
    fill(c,edge?stone[1]:stone[2],x,top,1,low-top+2);
    for(let y=top+1;y<low;y++){
      if(Math.abs(x)<half-4&&y>=archTop(x,height-2,half-4))continue;
      const band=Math.floor((y-top)/7),grain=mote(x+variation*19,y);
      if((y-top)%7===6)fill(c,stone[1],x,y,1,1);
      else if((y-top)%7===0)fill(c,stone[3],x,y,1,1);
      else if((x+64+band*3)%9===0)fill(c,stone[1],x,y,1,1);
      else if(grain>.79)fill(c,stone[4],x,y,1,1);
    }
  }
  for(let x=-half+4;x<=half-4;x++){
    const top=archTop(x,height-2,half-4);
    for(let y=top;y<low;y++){
      const band=Math.max(0,Math.min(4,Math.floor((y+52)/12)));
      fill(c,['#101929','#132038','#162741','#203452','#294664'][band],x,y,1,1);
    }
    const ridge=low-12+Math.round(2*Math.cos(x*.34+variation)+3*Math.sin(x*.15+variation));
    fill(c,'#162638',x,ridge,1,low-ridge);
    const pine=low-9+Math.abs((x+65)%8-4)*2-((x+67)%7===0?3:0);
    fill(c,'#101d2c',x,pine,1,low-pine);
  }
  for(const [i,spot] of [[-8,-42],[3,-47],[9,-27],[-4,-18],[6,-36],[-9,-33]].entries()){
    const [x,y]=spot;
    if(i===variation)spark(c,x,y,'#c5dbdb',1);
    else fill(c,i%2===0?'#83aec8':'#a9c5cf',x,y,1,1);
  }
  fill(c,'#3c3c4f',-1,-49,2,45);
  fill(c,'#354458',0,-47,1,43);
  fill(c,'#293044',-15,-21,31,2);
  for(const x of [-half-3,half+1]){
    fill(c,stone[3],x,-37,3,33);
    fill(c,stone[4],x,-36,1,31);
    fill(c,stone[2],x-2,-38,6,4);
  }
  fill(c,stone[2],-half-5,-5,2*half+11,5);
  fill(c,stone[4],-half-5,-6,2*half+11,2);
  fill(c,stone[3],-half-2,-7,2*half+5,2);
}

function hangingBanner(c){
  for(let y=-50;y<-4;y++)for(let x=-20;x<=20;x++){
    if(y>-15&&Math.abs(x)<(y+15)*1.25)continue;
    const shade=2+Math.round(.6*Math.sin((x+19)*.27));
    const border=Math.abs(x)>17||y<-47||y>-13&&Math.abs(x)<(y+16)*1.25+3;
    const fleck=mote(x+53,y+75);
    fill(c,border?(fleck>.74?metal[4]:metal[2]):prune[Math.min(4,shade+(fleck>.87?1:0))],x,y,1,1);
  }
  orbit(c,0,-30,13,9,-.62,metal[3],metal[4]);
  orbit(c,0,-30,12,4,.39,metal[4],metal[5]);
  line(c,-8,-42,8,-20,metal[3]);
  for(const [x,y] of [[-11,-20],[12,-42],[13,-19],[-14,-42]])spark(c,x,y,metal[3],1);
  fill(c,oak[0],-25,-53,51,4);fill(c,metal[3],-24,-52,49,1);
  for(const x of [-27,23]){fill(c,metal[2],x,-54,5,6);fill(c,metal[4],x+1,-54,3,1);}
}

function booksAndIvy(c){
  fill(c,oak[0],-22,-44,45,47);fill(c,oak[3],-21,-46,43,4);
  fill(c,oak[4],-20,-45,42,1);
  for(const x of [-21,19]){
    fill(c,oak[2],x,-43,3,45);fill(c,oak[3],x+1,-42,1,43);
    fill(c,oak[1],x-1,-3,5,7);
  }
  const covers=['#6b393c','#80642f','#324847','#4c4261','#824e37','#62552f'];
  for(let i=0;i<3;i++){
    const y=-31+i*13;
    for(let j=0;j<8;j++){
      const x=-17+j*4+(i%2),h=6+Math.floor(mote(i,j)*4);
      fill(c,covers[(i*2+j)%covers.length],x,y-h,3,h);
      fill(c,'#bf99565f',x+1,y-2,1,1);
      if((j+i)%3===0)fill(c,'#c2a060',x+1,y-h+2,1,1);
    }
    fill(c,oak[4],-18,y,37,1);fill(c,oak[2],-18,y+1,37,2);
  }
  for(let b=0;b<3;b++){
    let lastX=-16+b*7,lastY=-51;
    for(let i=0;i<11-b;i++){
      const x=-16+b*7+Math.round(Math.sin(i*.79+b)*5),y=-50+i*3;
      line(c,lastX,lastY,x,y,'#4b4c38');
      const dir=(i+b)%2===0?1:-1,stem=x+dir*3;
      fill(c,i%3===0?'#7e7d4b':'#536147',Math.min(x,stem),y-2,4,3);
      fill(c,'#85804f',stem,y-2,2,1);fill(c,'#3e513c',stem,y,2,2);
      lastX=x;lastY=y;
    }
  }
}

function towerPennant(c){
  fill(c,oak[0],-14,-26,29,3);
  fill(c,metal[3],-13,-25,27,1);
  for(const x of [-14,12])fill(c,metal[4],x,-26,3,3);
  for(let x=-10;x<=10;x++){
    const hem=-7+Math.floor(Math.abs(x)*.5);
    fill(c,Math.abs(x)===10?metal[3]:prune[2+Math.round(Math.cos(x*.65))],x,-23,1,23+hem);
    fill(c,metal[3],x,hem,1,1);
  }
  orbit(c,0,-15,7,4,-.55,metal[3],metal[5]);
  spark(c,0,-15,metal[5],2);
  for(const x of [-8,7]){
    fill(c,metal[2],x,-25,2,3);
    fill(c,metal[5],x,-25,1,1);
    fill(c,metal[4],x,-9,1,1);
  }
}

// Keep the upper corners inside the curved wall and the hems above the hearth.
const towerMounts=[{x:524,y:407,paint:towerPennant,radius:15,depth:20,scale:1},
  {x:542,y:407,paint:booksAndIvy,radius:26,depth:10,scale:.75},
  {x:568,y:412,paint:c=>nightWindow(c,1),radius:29,depth:16,scale:.85},
  {x:587,y:429,paint:c=>nightWindow(c,3),radius:29,depth:20,scale:.8}]
  .map(mount=>({...mount,paint:bakedArt(mount.radius,65,8,mount.paint)}));

export function astronomyTowerMounts(view){
  return towerMounts.filter(({x,y,radius})=>!view||x*2-radius<view.right&&x*2+radius>view.left&&
    y*2-68<view.bottom&&y*2+8>view.top).map(mount=>({depth:mount.y*2+mount.depth,
      paint:c=>{c.save();c.translate(mount.x*2,mount.y*2);c.scale(mount.scale,mount.scale);mount.paint(c);c.restore();}}));
}

export function paintAstronomyTowerFloor(c){
  worldArt(c,556,463,pen=>{
    const w=108,h=64;
    fill(pen,'#211c242f',-w/2-2,-h/2+2,w+6,h+5);
    for(let y=-h/2;y<h/2;y++)for(let x=-w/2;x<w/2;x++){
      const nearX=w/2-Math.abs(x),nearY=h/2-Math.abs(y),d=Math.min(nearX,nearY);
      if(d+Math.max(nearX,nearY)<7)continue;
      const weave=mote(x,y);
      const base=weave>.84?'#6c414b':weave>.53?'#633947':weave>.2?'#5b3442':'#56303f';
      const trim=d===2||d===5||d===8;
      fill(pen,trim?(weave>.51?'#a56d50':'#875341'):base,x,y,1,1);
    }
    for(const side of [-1,1])for(let x=-w/2+4;x<w/2-2;x+=3){
      fill(pen,x%6===0?'#c08b5b':'#9a6752',x,side*(h/2+1),1,2+x%2);
    }
    orbit(pen,0,0,25,21,0,'#a0674f','#c28d61');orbit(pen,0,0,22,18,0,'#935347','#b57751');
    for(let n=0;n<12;n++){
      const a=n*tau/12;
      line(pen,Math.cos(a)*25,Math.sin(a)*21,Math.cos(a)*28,Math.sin(a)*24,'#a97055');
    }
    for(let n=0;n<8;n++){
      const a=n*tau/8,long=n%2===0?19:13;
      const x=Math.cos(a)*long,y=Math.sin(a)*long*.84;
      line(pen,x,y,0,0,n%2===0?'#ce925f':'#b27957');
      if(n%2===0)spark(pen,x,y,'#be875c',1);
    }
    spark(pen,0,0,'#d09a65',3);
    for(const x of [-37,37])for(const y of [-17,17]){
      spark(pen,x,y,'#b98059',3);fill(pen,'#da9a62',x,y,1,1);
    }
  });
}

function column(c,x,y,height){
  fill(c,'#251d2280',x-11,y-1,25,5);fill(c,oak[0],x-10,y-4,21,6);
  fill(c,oak[1],x-7,y-height,15,height-3);fill(c,oak[3],x-6,y-height+3,2,height-8);
  fill(c,oak[2],x-2,y-height+3,5,height-7);fill(c,oak[4],x-1,y-height+3,1,height-9);
  fill(c,oak[3],x-9,y-height-2,19,4);fill(c,oak[4],x-8,y-height-2,16,1);
  fill(c,oak[2],x-8,y-6,18,3);
}

function armillary(c,wide,time){
  const r=wide?19:13,y=wide?-37:-29;
  column(c,0,0,wide?17:14);
  fill(c,metal[1],-3,-29,7,11);fill(c,metal[3],-2,-29,2,10);
  orbit(c,0,y,r,r*.89,-.28,metal[0],metal[2]);
  orbit(c,0,y-1,r-1,r*.89,-.28,metal[3],metal[4]);
  orbit(c,0,y,r,r*.39,.36,metal[2],metal[5]);
  orbit(c,0,y,r*.95,r*.34,-.76,metal[3],metal[4]);
  orbit(c,0,y,r*.71,r*.36,1.0+Math.sin(time*.6)*.30,metal[2],metal[4]);
  spark(c,0,y,metal[4],2);fill(c,metal[5],0,y,1,1);
  fill(c,metal[3],-1,y-r*.88-1,3,3);
}

function chartDesk(c){
  fill(c,'#211c225e',-19,-3,42,8);
  for(const x of [-17,13]){
    fill(c,oak[1],x,-16,5,18);fill(c,oak[3],x,-16,1,17);
    fill(c,oak[0],x-1,1,7,3);
  }
  fill(c,oak[2],-19,-24,40,11);fill(c,oak[1],-19,-14,40,5);
  fill(c,oak[4],-19,-25,40,2);fill(c,oak[3],-18,-16,38,1);
  fill(c,'#49343c',-12,-24,10,7);fill(c,'#894749',-12,-25,9,6);
  fill(c,'#c28259',-11,-24,1,5);fill(c,'#bd996e',-10,-19,8,1);
  fill(c,'#b99164',0,-25,15,10);fill(c,'#d6b98c',1,-25,13,8);
  fill(c,'#b08a6b',1,-21,13,1);orbit(c,7,-21,4,3,0,'#795869');
  fill(c,'#664653',11,-24,4,1);fill(c,'#ae6e45',-18,-19,2,2);
}

function hearthMasonry(c){
  const rim=26;
  fill(c,'#211c2370',-rim-4,-6,2*rim+9,10);
  fill(c,stone[0],-rim,-36,2*rim+1,38);
  for(let x=-rim;x<=rim;x++)for(let y=-35;y<-2;y++){
    if(Math.abs(x)<17&&y>archTop(x,29,17))continue;
    const row=Math.floor((y+38)/6),edge=(y+38)%6;
    const crack=(x+66+row*5)%10===0;
    const value=edge===0||crack?1:edge===1?3:mote(x,y)>.8?4:2;
    fill(c,stone[value],x,y,1,1);
  }
  fill(c,stone[4],-rim-2,-38,2*rim+5,2);fill(c,stone[3],-rim-2,-36,2*rim+5,3);
  for(const x of [-23,19]){
    fill(c,stone[3],x,-32,4,24);fill(c,stone[4],x,-31,1,22);
    fill(c,stone[2],x-2,-13,7,4);
  }
  fill(c,stone[4],-rim-2,-4,2*rim+5,2);fill(c,stone[2],-rim-2,-2,2*rim+5,4);
  fill(c,oak[1],-15,-9,32,3);fill(c,oak[0],-14,-7,31,2);
}

const hearthStamp=bakedArt(32,42,9,hearthMasonry);
const deskStamp=bakedArt(24,28,9,chartDesk);
const armillaryStamp={globe:bakedArt(25,63,10,(c,frame)=>armillary(c,false,frame*.85)),
  orrery:bakedArt(25,63,10,(c,frame)=>armillary(c,true,frame*.85))};

function hearth(c,time,green){
  hearthStamp(c);
  const hot=green==='blue'?['#245db8','#66cbff','#d5faff']:green?['#258a5a','#58da82','#a6ffb3']:['#b95b3c','#f99050','#ffe19a'];
  for(let i=0;i<6;i++){
    const x=-14+i*5,h=Math.max(4,Math.round(8+Math.sin(time*8.7+i*1.75)*3+3*(i%3)));
    for(let row=0;row<=h;row++){
      const width=Math.max(1,Math.round(6*(1-row/(h+2))));
      const lean=Math.round(Math.sin(row*.44+time*7+i)*row/h);
      fill(c,hot[0],x-width/2+lean,-8-row,width,1);
      if(row<h-2&&width>2)fill(c,hot[1],x-width/2+lean+1,-8-row,width-2,1);
      if(row<h*.65&&width>3)fill(c,hot[2],x+lean,-8-row,1,1);
    }
  }
}

export function paintAstronomyTowerFixture(c,prop,time,flooGreen){
  const {kind,x,y,w,h}=prop;
  if(prop.hearth?.area==='Astronomy Tower'){
    worldArt(c,prop.hearth.x,prop.hearth.y,pen=>hearth(pen,time,flooGreen?.(prop.hearth.id)));return true;
  }
  if(!prop.astronomy)return false;
  if(kind==='globe'||kind==='orrery'){
    worldArt(c,x+w/2,y+h,pen=>armillaryStamp[kind](pen,Math.floor(time*2)%8));return true;
  }
  if(kind==='vitrine'){
    worldArt(c,x+w/2,y+h,deskStamp);return true;
  }
  return false;
}

const scopeIron=['#292b36','#3c444b','#56646a','#81918e'];
const scopeGlass=['#1a293b','#2f5267','#438492','#70aab0','#b9d5c3'];
const shape=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const aim=[-.12,-.075,-.012,.073,.12,.062,-.02,-.08];

function tripod(c){
  shape(c,'#171c235a',[[-27,3],[-23,-.9],[-10,-5],[8,-4],[26,2],[28,6],[19,10],[-6,11],[-24,7]]);
  const legs=[
    [[3,-34],[7,-28],[13,-10],[11,-5],[7,-5],[5,-16],[1,-25]],
    [[-3,-34],[-7,-32],[-12,-20],[-23,4],[-21,8],[-16,6],[-6,-12],[-2,-24]],
    [[3,-34],[7,-34],[15,-18],[23,3],[21,8],[15,6],[7,-15],[2,-24]],
  ];
  for(const [i,points] of legs.entries()){
    shape(c,oak[0],points);
    const [a,b,c0,d,e,f,g]=points;
    shape(c,i===0?oak[1]:oak[2],[[a[0],a[1]+2],[b[0],b[1]+2],[c0[0]-1,c0[1]],[d[0]-1,d[1]],
      [e[0]+1,e[1]-2],[f[0]+1,f[1]],[g[0]+.4,g[1]]]);
    if(i!==0){
      line(c,b[0]-.6,b[1]+3,c0[0]-.4,c0[1],oak[4],1);
      line(c,c0[0]-.35,c0[1]+1,d[0]-.5,d[1]-2,oak[3],1);
      shape(c,scopeIron[1],[[d[0]-2,d[1]-2],[d[0]+1,d[1]-2],[e[0]+1,e[1]],[e[0]-1,e[1]+1],[f[0]-.7,f[1]+.8]]);
      line(c,e[0]-2,e[1]+.4,e[0]+1,e[1],metal[3],1);
    }
  }
  shape(c,scopeIron[0],[[-22,2],[2,-10],[21,3],[19,6],[1,-4],[-21,6]]);
  line(c,-21,2,1,-8,scopeIron[2]);
  line(c,1,-8,20,2,scopeIron[1]);
  shape(c,metal[0],[[-8,-37],[8,-37],[10,-26],[7,-23],[-7,-23],[-10,-28]]);
  shape(c,metal[2],[[-7,-35],[7,-36],[8,-28],[6,-25],[-6,-25],[-8,-28]]);
  line(c,-7,-32,6,-32,metal[4],2);
  fill(c,scopeIron[0],-2,-29,4,4);fill(c,metal[4],-1,-29,2,1);
  shape(c,scopeIron[0],[[-9,-32],[-13,-36],[-11,-44],[-8,-45],[-5,-40],[-5,-33]]);
  shape(c,metal[2],[[8,-45],[13,-41],[13,-36],[10,-32],[5,-33],[5,-40]]);
  line(c,8,-43,11,-40,metal[4],2);
}

function dialWheel(c,x,y,phase){
  const point=(angle,r)=>[x+Math.cos(angle)*r,y+Math.sin(angle)*r*.84];
  const ring=(color,r)=>shape(c,color,Array.from({length:12},(_,i)=>point(i*tau/12,r)));
  ring(scopeIron[0],6.75);ring(metal[1],5.85);ring(metal[3],4.85);ring(scopeIron[1],3.4);
  for(let i=0;i<6;i++){
    const angle=i*tau/6+phase;
    const [a,b]=point(angle,2.2),[u,v]=point(angle,5.55);
    line(c,a,b,u,v,i%2?metal[3]:metal[4],1);
  }
  fill(c,scopeIron[0],x-1.3,y-1,3,3);fill(c,metal[5],x-.55,y-1,1.5,1);
}

function telescopeTube(c,index,active){
  const angle=-.52+aim[index]*(active?1:.44),cos=Math.cos(angle),sin=Math.sin(angle);
  const at=(along,offset=0)=>[(along-.4)*58*cos-offset*sin,-36+(along-.4)*58*sin+offset*cos];
  const band=(start,end,width,color)=>shape(c,color,[
    at(start,-width),at(end,-width),at(end+.01,-width*.76),at(end+.01,width*.73),at(end,width),
    at(start,width),at(start-.01,width*.66),at(start-.01,-width*.63),
  ]);
  const strip=(start,end,low,high,color)=>shape(c,color,[at(start,low),at(end,low),at(end,high),at(start,high)]);
  const disc=(along,half,radius,color)=>shape(c,color,Array.from({length:16},(_,i)=>{
    const theta=i*tau/16;
    return at(along+Math.cos(theta)*half/58,Math.sin(theta)*radius);
  }));
  band(-.046,.13,4.7,scopeIron[0]);strip(-.033,.126,-3.8,-2,scopeIron[2]);
  band(-.005,.046,5,metal[1]);strip(.004,.04,-4.2,-2.2,metal[4]);
  band(.091,.27,5.6,metal[0]);band(.108,.25,4.87,metal[2]);
  strip(.111,.244,-4.1,-1.55,metal[4]);strip(.12,.236,1.9,4.3,metal[1]);
  band(.21,.84,7.3,metal[0]);band(.225,.83,6.68,metal[2]);
  strip(.23,.825,-5.97,-2.22,metal[4]);strip(.25,.812,-4.93,-3.65,metal[5]);
  strip(.227,.827,2.85,5.99,metal[1]);strip(.242,.808,5.1,6.05,'#72543e');
  band(.315,.394,7.6,metal[1]);strip(.318,.379,-6.73,-3.16,metal[4]);
  strip(.371,.392,-6.33,4.7,metal[3]);
  for(const rail of [[.391,.449,-1.3,.4],[.47,.507,-1.25,.46],[.529,.579,-1.31,.29]]){
    strip(...rail,metal[3]);
  }
  for(const station of [.445,.644]){
    const [x,y]=at(station,2.6);
    fill(c,metal[1],x-1,y-1,3,3);fill(c,metal[5],x,y-1,1,1);
  }
  band(.742,.926,8.32,scopeIron[0]);band(.76,.911,7.46,scopeIron[1]);
  strip(.767,.906,-6,-3.63,scopeIron[3]);strip(.767,.906,-2.9,-1.8,scopeIron[2]);
  strip(.771,.899,3.5,6.1,'#30343a');
  band(.855,.973,9.38,metal[0]);band(.864,.964,8.64,metal[2]);
  strip(.866,.961,-7.9,-4.06,metal[4]);strip(.887,.954,-8.12,-6.22,metal[5]);
  for(let i=0;i<5;i++)strip(.874+i*.018,.881+i*.018,-6.25,5.59,metal[i%2?2:1]);
  disc(.976,5.3,9.63,metal[0]);disc(.992,5,8.98,metal[4]);
  disc(1.015,4.16,7.22,scopeIron[0]);disc(1.025,3.6,6.35,scopeGlass[1]);
  shape(c,scopeGlass[2],[at(.978,-4.5),at(1.019,-5.3),at(1.057,-2.7),at(1.064,.3),at(1.035,.75),at(.991,-1)]);
  shape(c,scopeGlass[0],[at(.985,2.5),at(1.059,.65),at(1.045,3.87),at(1.02,5.22),at(.995,5)]);
  const [glintX,glintY]=at(1.036,-2.42);
  fill(c,scopeGlass[4],glintX-.5,glintY,1.85,1.85);
  fill(c,scopeGlass[3],glintX+1,glintY+2,1,1);
  if(active&&index%4===0)spark(c,glintX,glintY,'#dbebc5',2);
}

const telescopeBase=bakedArt(31,50,14,tripod);
const telescopeRest=bakedArt(48,70,13,(c,frame)=>telescopeTube(c,frame,false));
const telescopeActive=bakedArt(48,70,13,(c,frame)=>telescopeTube(c,frame,true));

export function paintAstronomyTelescope(c,prop,time,active){
  const frame=Math.floor(time*(active?9:2)+80)%aim.length;
  worldArt(c,prop.center.x,prop.center.y,pen=>{
    telescopeBase(pen);
    (active?telescopeActive:telescopeRest)(pen,frame);
    dialWheel(pen,-9,-29,active?frame*.38:.18);
    fill(pen,scopeIron[1],8,-29,5,4);fill(pen,metal[4],12,-28,2,2);
  });
}

export { nightWindow, hangingBanner, armillary, chartDesk, booksAndIvy };
