import {pixelLine} from './pixel-shapes.mjs';
import {tau,ink,cream,noise,box,poly,oval,glow,glint,flower,stamp} from './holiday-pixel-art.mjs';

const gold='#edb350',berry='#b83142',snow='#fff9e4',wood='#633836',pine='#295748';
const line=(c,x,y,u,v,color,w=1)=>pixelLine(c,{x,y},{x:u,y:v},color,w);
function bow(c,x,y,color=berry){
 for(const s of [-1,1]){
  poly(c,[[x,y],[x+9*s,y-5],[x+10*s,y+3],[x+6*s,y+4],[x,y+2]],color);
  line(c,x+s,y,x+7*s,y-3,'#ffad88');
  poly(c,[[x,y],[x+3*s,y+1],[x+7*s,y+10],[x+3*s,y+8]],color);
 }
 box(c,x-2,y-2,5,5,'#843044');box(c,x-1,y-2,3,3,gold);
}
function bell(c,x,y){
 oval(c,x,y+6,2,3,wood);
 poly(c,[[x-8,y+5],[x-5,y],[x-4,y-6],[x,y-9],[x+4,y-6],[x+5,y],[x+8,y+5]],'#733f2f');
 oval(c,x,y-1,4,6,'#d6802d');box(c,x-6,y+2,13,3,gold);
 box(c,x-3,y-5,2,6,'#ffec91');box(c,x-5,y+2,8,1,cream);
}
function egg(c,x,y,p){
 oval(c,x,y-3,5,7,'#674462');oval(c,x,y-3,4,6,p);
 box(c,x-4,y-3,9,2,cream);box(c,x-2,y-7,2,2,snow);box(c,x,y-3,2,2,'#be675d');
}
function pumpkin(c,x,y,r=8){
 oval(c,x,y,r+1,r-1,'#5d2e31');
 for(const s of [-1,1,0])oval(c,x+s*r*.5,y-1,Math.ceil(r*.44),r-2,s===0?'#ed852c':'#c75421');
 box(c,x-1,y-r-2,3,4,'#556234');box(c,x-2,y-r+2,2,2,'#ffd070');
}
function web(c,x,y,s){
 for(let i=0;i<=4;i++){
  const a=i*Math.PI/8;
  line(c,x,y,x+s*22*Math.cos(a),y+22*Math.sin(a),'#d7c7dc99');
  if(!i)continue;
  for(const r of [7,13,19])line(c,x+s*r*Math.cos(a),y+r*Math.sin(a),x+s*r*Math.cos(a-Math.PI/8),y+r*Math.sin(a-Math.PI/8),'#e4d9e07a');
 }
}
function starWindow(c,x,y,r,tone){
 oval(c,x,y,r+2,r+2,ink);oval(c,x,y,r,r,tone);
 for(let i=0;i<8;i++){
  const a=tau*i/8;
  line(c,x,y,x+Math.cos(a)*r,y+Math.sin(a)*r,'#543b53',2);
 }
 oval(c,x,y,4,4,gold);glint(c,x,y,3,cream);
}
function moon(c,x,y){
 oval(c,x,y,13,13,'#593248');oval(c,x,y,11,11,'#ffbd50');
 oval(c,x+4,y-3,9,9,'#523452');glint(c,x+6,y-2,3,'#fff7b9');
}
function butterfly(c,x,y){
 for(const s of [-1,1]){
  oval(c,x+s*10,y-5,9,10,ink);oval(c,x+s*10,y-5,7,8,'#e57493');
  oval(c,x+s*8,y+6,7,6,ink);oval(c,x+s*8,y+6,5,5,'#f2b65f');
  oval(c,x+s*12,y-8,3,3,cream);line(c,x,y-6,x+s*5,y-13,ink);
 }
 box(c,x-1,y-6,3,15,ink);
}
function bunny(c,x,y,chocolate=false){
 const fur=chocolate?'#995038':'#fff1d6';
 for(const s of [-1,1]){
  oval(c,x+s*5,y-12,4,10,wood);oval(c,x+s*5,y-12,3,9,fur);
  oval(c,x+s*5,y-12,1,6,chocolate?'#e5945a':'#f198a1');
 }
 oval(c,x,y,11,9,wood);oval(c,x,y,10,8,fur);
 for(const s of [-1,1]){
  box(c,x+s*4-1,y-2,2,3,ink);box(c,x+s*4-1,y-2,1,1,snow);
  box(c,x+s*7-1,y+2,3,2,'#eb8579');
 }
 box(c,x-1,y+1,3,2,'#a63853');box(c,x,y+3,1,2,ink);
}
function pineBough(c,x,y,w){
 for(let i=-w;i<=w;i+=3){
  const v=y+Math.round(5*(1-(i/w)**2));
  oval(c,x+i,v,4,3,pine);box(c,x+i-1,v-2,3,2,'#508352');
  if((i+w)%12===0)box(c,x+i,v,3,3,'#ef4a44');
 }
}
function lantern(c,x,y,color){
 box(c,x-1,y-10,3,6,ink);box(c,x-5,y-6,11,3,ink);
 box(c,x-4,y-4,9,11,ink);box(c,x-3,y-3,7,8,color);box(c,x-1,y-2,2,6,cream);
 box(c,x-5,y+5,11,2,ink);box(c,x-1,y+7,3,2,gold);
}
function quilt(c,x,y,w,h,color){
 box(c,x,y,w,h,wood);box(c,x+1,y+1,w-2,h-2,color);
 for(const s of [2,w-4])box(c,x+s,y+2,2,h-4,gold);
 for(let j=0;j<2;j++){
  const u=x+w/2,v=y+(j+.5)*h/2,r=Math.min(w/2-5,h/4-1);
  for(const [a,fill] of [[r,cream],[r-2,'#773549'],[r-4,gold]])if(a>0)poly(c,[[u,v-a],[u+a,v],[u,v+a],[u-a,v]],fill);
 }
 for(let i=1;i<w;i+=3)box(c,x+i,y+h,2,3,cream);
}
function dormer(c,x,y,r,color){
 poly(c,[[x-r,y+7],[x-r,y-10],[x,y-r-14],[x+r,y-10],[x+r,y+7]],ink);
 box(c,x-r+2,y-10,r*2-3,16,color);
 poly(c,[[x-r+2,y-9],[x,y-r-11],[x+r-2,y-9]],color);
 for(const s of [-1,1]){
  line(c,x,y-r-14,x+s*(r+4),y-8,ink,6);
  line(c,x,y-r-15,x+s*(r+4),y-9,'#bc8762',3);
 }
 box(c,x-r-1,y+4,r*2+3,4,wood);box(c,x-r-1,y+4,r*2+3,1,'#edb978');
}
function exterior(c,b,theme){
 const id=b.id,h=b.h?b.w/2:b.halfWidth,f=b.h?b.h/2:b.front;
 if(theme==='halloween'){
  if(id==='lantern-workshop'){
   // Bent witch's cap rising out of the old slate roof.
   poly(c,[[-41,-47],[-23,-58],[-8,-94],[15,-108],[26,-91],[13,-95],[8,-78],[23,-56],[34,-46]],ink);
   poly(c,[[-24,-54],[-5,-92],[14,-104],[20,-96],[10,-99],[4,-78],[18,-56]],'#49305a');
   poly(c,[[-19,-58],[-4,-89],[6,-94],[-6,-65]],'#755481');
   box(c,-23,-64,40,7,'#ad4538');box(c,-9,-66,12,11,gold);box(c,-6,-64,7,6,ink);
   oval(c,-4,-49,39,8,ink);oval(c,-4,-51,37,5,'#60426b');
   for(let i=-1;i<=1;i++)lantern(c,i*24-4,-35+i*2,i?'#fb8338':'#9decbb');
  }else if(id==='mooncake-bakery'){
   dormer(c,8,-56,18,'#80424a');moon(c,8,-61);
   for(let i=-3;i<=3;i++){
    const x=i*12;box(c,x-6,-27,12,5,i%2?'#dc7842':'#713348');oval(c,x,-22,6,4,i%2?'#f39e51':'#a84a56');
   }
  }else{
   starWindow(c,0,-36,11,'#ca8de9');
   for(const s of [-1,1]){
    const x=s*48;box(c,x-4,-54,9,68,'#362c4b');
    poly(c,[[x-7,-52],[x,-88],[x+7,-52]],ink);
    line(c,x-4,-54,x,-81,'#915d87',2);glint(c,x,-88,4,'#ffc770');
    lantern(c,x,-43,'#bc89e6');
   }
  }
  for(const s of [-1,1]){web(c,s*(h-4),-17,-s);pumpkin(c,s*(h-10),f-3);pumpkin(c,s*(h-21),f,6);}
 }else if(theme==='christmas'){
  const base=-f-15;
  for(const s of [-1,1]){
   const x=s*(h-5);
   box(c,x-4,-f+7,9,b.h-10,wood);box(c,x-3,-f+8,7,b.h-12,snow);
   for(let k=-f+10;k<f-8;k+=10)line(c,x-3,k+4,x+3,k,berry,3);
   pineBough(c,s*h*.63,f-10,12);box(c,x-5,f-6,12,5,snow);
  }
  pineBough(c,0,base+15,h);
  for(let i=-h+4;i<h;i+=6){
   const v=base+18+Math.round(5*(1-(i/h)**2));
   box(c,i,v,2,3+Math.floor(noise(i+79)*6),'#d6f6ff');
  }
  if(id==='holly-cottage'){
   dormer(c,-9,base-9,19,'#a85738');starWindow(c,-9,base-14,10,gold);
   for(let i=-3;i<=3;i++)oval(c,-9+i*6,base-34+Math.abs(i)*6,4,3,snow);
  }else if(id==='ribbon-house'){
   // Cedar fascia supports the three gift boxes above the workshop.
   box(c,-42,base+10,85,6,wood);box(c,-42,base+10,85,2,snow);
   for(let i=-1;i<=1;i++){
    const x=i*26,y=base-24+(i?12:0);
    box(c,x-12,y,25,24,ink);box(c,x-11,y+1,23,21,i?'#27745d':'#b93247');
    box(c,x+7,y+1,4,21,'#341f344d');box(c,x-11,y+18,22,4,'#341f344d');
    box(c,x-2,y,5,23,gold);box(c,x-12,y+7,25,4,gold);
    box(c,x-12,y+1,24,2,snow);box(c,x-2,y+3,1,18,cream);
    bow(c,x,y-1,i?berry:'#4a966c');
   }
  }else if(id==='winter-lodge'){
   for(const s of [-1,1]){
    dormer(c,s*38,base-5,13,'#783b34');starWindow(c,s*38,base-11,7,gold);
   }
   dormer(c,0,base-13,21,'#304f48');
   for(let j=0;j<3;j++)poly(c,[[-8-j*4,base-24+j*7],[0,base-40+j*6],[8+j*4,base-24+j*7]],j%2?'#6fab75':'#548955');
   glint(c,0,base-41,6,'#fff8ae');
  }else{
   box(c,-16,base-35,33,37,ink);box(c,-13,base-32,27,31,'#733d3d');
   poly(c,[[-23,base-32],[0,base-58],[23,base-32]],ink);
   poly(c,[[-20,base-35],[0,base-57],[20,base-35]],'#65859c');
   poly(c,[[-20,base-35],[0,base-57],[20,base-35],[3,base-44],[-12,base-38]],snow);
   for(const s of [-1,1])box(c,s*13-1,base-32,3,31,'#c0804c');
   bell(c,0,base-15);bow(c,0,base-27);glint(c,0,base-60,5,gold);
  }
  for(const s of [-1,1])bow(c,s*(h-6),base+14);
 }else if(theme==='thanksgiving'){
  const y=-f-9;
  for(let i=0;i<96;i++){
   const x=(noise(i+1)-.5)*h*1.72;
   const v=y+13-noise(i+13)*34*(1-Math.abs(x)/h);
   box(c,x,v,4,2,i%2?'#c47439':'#d9a454');box(c,x+1,v-1,2,1,'#edc259');
  }
  if(id==='harvest-kitchen'){
   dormer(c,-6,y-9,22,'#8d4031');
   oval(c,-6,y-12,19,9,wood);oval(c,-6,y-15,17,8,'#da8137');
   for(let i=-2;i<=2;i++){
    line(c,i*5-10,y-21,i*5-2,y-10,'#ffbc60',2);line(c,i*5-10,y-10,i*5-2,y-21,'#ffd978',2);
   }
   for(const s of [-1,1]){pumpkin(c,s*48,f-9,10);pumpkin(c,s*37,f-4,7);}
  }else if(id==='pelt-and-rug-shop'){
   for(let i=-1;i<=1;i++)quilt(c,i*28-12,y-16,24,i?38:44,['#935142','#346561','#943c51'][i+1]);
  }else{
   dormer(c,0,y-9,20,'#683d32');starWindow(c,0,y-15,13,'#557c7a');
   for(const s of [-1,1]){
    line(c,s*24,y-15,s*44,y-24,cream,3);
    for(let j=0;j<3;j++)line(c,s*(28+j*7),y-17-j*3,s*(30+j*7),y-26-j*4,cream,2);
   }
  }
  for(const s of [-1,1]){
   const x=s*(h-6);
   for(let n=-2;n<=2;n++){
    line(c,x,f-3,x+n*4,f-33,'#bf8536',2);oval(c,x+n*4,f-34+Math.abs(n)*2,2,6,n%2?'#eca946':'#ffd578');
   }
   bow(c,x,f-18,'#a93e28');
  }
 }else{
  if(id==='orchard-cottage'){
   dormer(c,0,-42,18,'#86577a');bunny(c,0,-51);
  }else if(id==='cocoa-workshop'){
   for(let i=-2;i<=2;i++){
    box(c,i*14-7,-46,14,22,'#512b36');box(c,i*14-6,-45,11,17,'#874536');
    box(c,i*14-5,-44,9,2,'#c67450');oval(c,i*14,-25,6,4+i%2,'#582934');
   }
   bunny(c,0,-53,true);bow(c,0,-43,'#eb7492');
  }else{
   oval(c,0,-57,36,33,'#3f675e');oval(c,0,-58,33,31,'#8ecbc3');
   poly(c,[[-31,-64],[-18,-81],[-5,-86],[-16,-74],[-29,-56]],'#c6ead3');
   poly(c,[[4,-28],[23,-39],[31,-58],[27,-47],[14,-35]],'#428683');
   for(let i=-2;i<=2;i++)line(c,i*13,-42,i*8,-84,'#e1ecbb',2);
   box(c,-32,-65,65,2,'#fff1cc');butterfly(c,0,-60);
  }
  for(const s of [-1,1]){
   for(let j=0;j<14;j++){
    const x=s*(h-j*3),v=-19+Math.round(4*Math.sin(j/4));
    oval(c,x,v,4,4,'#4f7749');flower(c,x,v-1,j%2?'#ffc8d1':'#fff7c8');
   }
   for(let i=0;i<3;i++)egg(c,s*(h-6-i*9),f-1,['#ef97a0','#93c9c4','#b994db'][i]);
  }
 }
}

export function houseTrim(c,b,theme,time){
 c.save();c.translate(b.x,b.y);
 stamp(c,'facade-'+b.id,0,0,206,202,pen=>exterior(pen,b,theme),40);
 const h=b.w?b.w/2:b.halfWidth;
 const front=b.h?b.h/2:b.front;
 for(const s of [-1,1]){
  const x=s*h*.63,y=front-21;
  glow(c,x,y,h*.4+Math.sin(time*2+s),theme==='easter'?'#fff2c636':'#ffb95745');
 }
 if(theme==='christmas'){
  for(let i=-6;i<=6;i++){
   const x=i*h/7,y=-b.h/2+5+4*Math.cos(i*.44);
   const bulb=['#ff6e55','#fada72','#8ae8d9'][(i+6)%3];
   glow(c,x,y,10+Math.sin(time*3+i)*3,bulb+'88');oval(c,x,y,2,2,bulb);box(c,x-1,y-1,1,1,snow);
  }
 }
 if(theme==='halloween'){
  const workshop=b.id==='lantern-workshop';
  glow(c,0,workshop?-35:-20,33+Math.sin(time*3)*4,workshop?'#94ffc64a':'#f58a4140');
  const y=-31+Math.sin(time*1.6)*6;
  line(c,h-8,-48,h-8,y,'#ded9ea');oval(c,h-8,y+2,3,4,ink);
  for(const s of [-1,1])for(let i=0;i<3;i++)line(c,h-8,y+2,h-8+6*s,y+i*3-1,ink);
 }
 c.restore();
}

function parcel(c,x,y,color){
 box(c,x-6,y-10,13,11,wood);box(c,x-5,y-9,11,9,color);
 box(c,x-1,y-10,3,10,gold);box(c,x-6,y-10,13,2,cream);
 for(const s of [-1,1])oval(c,x+2*s,y-12,2,1,gold);
}
function candle(c,x,y,t){
 box(c,x-2,y-7,5,8,'#b36b36');box(c,x-1,y-7,3,7,cream);
 const flame=y-10+Math.round(Math.sin(t*6+x));
 glow(c,x,flame,15,'#ffb33a80');oval(c,x,flame,2,3,'#ffa836');box(c,x,flame-1,1,3,snow);
}
function shutter(c,x,y,r,color){
 for(const s of [-1,1]){
  const u=x+s*r;
  poly(c,[[u-s*8,y-30],[u+s*4,y-30],[u+s*3,y-12],[u+s*6,y-2],[u-s*3,y-2],[u-s*1,y-13]],color);
  box(c,u-2,y-15,5,2,gold);box(c,u,y-29,1,12,'#fff6bc65');
 }
}
function runner(c,x,y,h,base,trim){
 box(c,x-11,y,23,h,wood);box(c,x-10,y+1,21,h-2,base);
 for(const s of [-1,1])box(c,x+s*9,y+1,1,h-2,trim);
 for(let v=y+7;v<y+h-4;v+=12){
  poly(c,[[x,v-5],[x+6,v],[x,v+5],[x-6,v]],trim);
  glint(c,x,v,2,base);
 }
}
// Back-wall ornaments and floor textiles sit below depth-sorted actors.
export function roomTrim(c,b,theme,time){
 const h=b.halfWidth,top=b.back+4,bottom=b.front-4;
 c.save();c.translate(b.x,b.y);
 if(theme==='halloween'){
  const chapel=b.id==='bell-chapel',baker=b.id==='mooncake-bakery';
  for(const s of [-1,1]){
   web(c,s*(h-2),top-(chapel?49:37),-s);
   if(chapel){
    starWindow(c,s*26,top-26,9,s===1?'#ed8599':'#8b85ed');
    poly(c,[[s*26-6,top],[s*26+6,top],[s*15+9,15],[s*15-9,15]],s===1?'#ff7dac50':'#a699ff70');
   }else{
    shutter(c,s*25,top,10,baker?'#993951':'#533159');
    glow(c,s*25,top-15,20,'#ff894239');
   }
  }
  if(chapel){
   for(const x of [-14,14])for(const y of [-9,4,16])candle(c,x,y,time);
  }else if(baker){
   moon(c,0,top-24);
   for(const x of [-38,38])pumpkin(c,x,bottom-4,7);
  }else{
   for(const x of [-14,0,14]){
    line(c,x,top-37,x,top-22,ink);lantern(c,x,top-19-Math.abs(x)/3,x?'#ff883a':'#8debd6');
   }
   pumpkin(c,-36,13);pumpkin(c,-24,15,6);
  }
  for(let v=top+13;v<bottom;v+=14){
   poly(c,[[-8,v-3],[-2,v],[0,v-3],[2,v],[8,v-3],[5,v+2],[0,v+4],[-5,v+2]],'#40263f');
   box(c,-1,v,2,1,gold);
  }
 }else if(theme==='thanksgiving'){
  const kitchen=b.id==='harvest-kitchen',textiles=b.id==='pelt-and-rug-shop';
  runner(c,0,-17,bottom+15,textiles?'#7e3346':kitchen?'#9b492c':'#355957','#efbf78');
  for(let i=-h+5;i<h-5;i+=4){
   const v=top-36+Math.cos(i*.14)*3;
   oval(c,i,v,4,3,'#785134');box(c,i-2,v-3,4,5,i%3?'#cc7036':'#ebb13f');
  }
  for(const s of [-1,1]){
   shutter(c,s*h*.59,top,12,kitchen?'#9a3c30':'#425748');
   if(textiles)quilt(c,s*(h-10)-6,top-24,13,36,s>0?'#47725d':'#883a39');
   else lantern(c,s*(h-9),top-16,'#ffa64a');
  }
  if(kitchen){
   for(const x of [-12,0,12]){
    box(c,x,top-35,2,11,wood);oval(c,x,top-23,5,6,'#773a26');
    oval(c,x,top-24,4,4,'#d88147');box(c,x-3,top-26,2,4,'#ffe497');
   }
  }else if(textiles)quilt(c,-14,top-32,28,31,'#397063');
  else{starWindow(c,0,top-23,12,'#4c847e');glint(c,0,top-23,9,cream);}
 }else{
  const glass=b.id==='butterfly-glasshouse',cocoa=b.id==='cocoa-workshop';
  runner(c,0,-9,29,cocoa?'#874557':glass?'#468880':'#956586','#f7d899');
  for(let x=-h+5;x<h-3;x+=4){
   const y=top-36+4*Math.cos(x*.15);
   oval(c,x,y,4,3,'#4c7449');flower(c,x,y,x%3?'#f59eb4':'#ffeda4');
  }
  for(const s of [-1,1]){
   if(!glass)shutter(c,s*24,top,10,cocoa?'#80454d':'#bb6b78');
   for(let i=0;i<3;i++)egg(c,s*(h-7)-s*2*i,top-28+8*i,['#f090ae','#79bab0','#ffe398'][i]);
  }
  if(glass){
   butterfly(c,0,top-17);
   for(const s of [-1,1]){
    const x=s*(21+5*Math.sin(time+s)),y=-8+5*Math.cos(2*time+s);
    oval(c,x,y,3,2,'#f89fbc');oval(c,x+4,y-1,2,3,'#fff0b9');
   }
  }else{
   c.save();c.translate(0,top-15);c.scale(.78,.78);bunny(c,0,0,cocoa);c.restore();
   for(const x of [-35,-25,-15])egg(c,x,16,x===-25?'#8cd6cf':'#f89baa');
  }
 }
 for(const s of [-1,1]){
  glow(c,s*h*.62,top+5,30,theme==='easter'?'#ffefb342':theme==='thanksgiving'?'#ffc07148':'#e38ade27');
  box(c,s*(h-3)-2,top,5,Math.floor(bottom-top),'#2a192a30');
 }
 c.restore();
}

// Small details painted at their furnishing's own depth.
export function furnishingTrim(c,b,f,time){
 c.save();c.translate(b.x+f.x,b.y+f.y);
 switch(f.kind){
  case 'repair-bench':lantern(c,0,-14,'#7fefd9');break;
  case 'tea-counter':pumpkin(c,0,-11,6);candle(c,10,-8,time);break;
  case 'altar':candle(c,0,-15,time);break;
  case 'lamp-rack':for(const x of [-8,6])glow(c,x,-10,12,'#ffb93b88');break;
  case 'forge':case 'moon-oven':case 'hearth':case 'cocoa-stove':
   glow(c,0,-10,22+2*Math.sin(time*5),'#ff782477');break;
  case 'preserve-hutch':case 'orchard-table':case 'cocoa-table':
   for(const x of [-7,0,7]){
    c.save();c.translate(x,f.kind==='preserve-hutch'?-24:-13);c.scale(.65,.65);
    egg(c,0,0,x===0?'#93cbb8':'#f6a5bf');c.restore();
   }break;
  case 'glass-bench':case 'propagation-table':
   for(let i=-2;i<=2;i++)flower(c,i*4,-22-Math.abs(i)*2,i%2?'#ffc1ce':'#ffdf77');break;
  case 'feast-table':pumpkin(c,3,-24,7);candle(c,-17,-20,time);break;
  case 'rug-loom':quilt(c,-11,-19,22,18,'#784152');break;
  case 'wool-trunks':for(const x of [-8,1,9])oval(c,x,-14,4,4,x>0?'#ad4642':'#de9d4c');break;
  case 'lodge-bench':quilt(c,-7,-13,15,14,'#37634e');break;
  case 'map-crate':candle(c,-19,-21,time);break;
  case 'kitchen-hutch':for(const x of [-11,0,11])pumpkin(c,x,-12,6);break;
 }
 c.restore();
}

const winterColors={
 'holly-cottage':['#91333b','#487259'],'ribbon-house':['#226666','#b54e45'],
 'winter-lodge':['#3b595c','#ad5038'],'bell-cottage':['#524373','#8a526c'],
};
export function christmasInterior(c,b,time){
 const [primary,secondary]=winterColors[b.id],h=b.w/2,f=b.h/2,y=-f+4;
 c.save();c.translate(b.x,b.y);
 box(c,-h,-f,b.w,b.h,ink);
 for(let j=0;j<b.h-4;j+=5){
  box(c,-h+2,y+j,b.w-4,4,j%2?'#ae714b':'#96583d');
  for(let i=0;i<4;i++)box(c,-h+5+(i*33+j*3)%(b.w-18),y+j,9,1,'#cf9564');
 }
 runner(c,0,y+3,b.h-12,primary,'#ffc981');
 box(c,-h,y-42,b.w,43,wood);
 for(let i=3;i<b.w-5;i+=6){
  box(c,i-h,y-40,5,35,primary);
  box(c,i-h,y-40,1,34,'#f6d19938');
 }
 for(const s of [-1,1]){
  const x=s*(h-21);
  box(c,x-13,y-33,27,28,ink);box(c,x-11,y-31,23,24,'#78a8c2');
  for(let i=0;i<9;i++)box(c,x-9+noise(i)*18,y-29+noise(i+15)*19,2,2,snow);
  box(c,x-11,y-12,23,5,'#d8e5de');box(c,x-1,y-31,3,25,wood);
  box(c,x-12,y-21,24,2,wood);shutter(c,x,y-3,12,secondary);
  box(c,s*h-2,y,5,b.h-5,wood);box(c,s*h,y,2,b.h-5,'#cc9465');
 }
 pineBough(c,0,y-42,h);
 for(let i=-h+5;i<h;i+=10){
  const yy=y-35+Math.cos(i*.1)*2;
  glow(c,i,yy,9,'#ffc74680');box(c,i,yy,3,4,i%3?cream:'#fc655a');
 }
 if(b.id==='bell-cottage'){
  for(const s of [-1,0,1])bell(c,s*11,y-19+Math.abs(s)*5);
 }else{
  for(let i=0;i<20;i++)oval(c,10*Math.cos(i*tau/20),y-20+10*Math.sin(i*tau/20),4,3,i%2?pine:'#507946');
  bow(c,0,y-12);
 }
 for(const s of [-1,1])candle(c,s*17,y+1,time);
 box(c,-15,f-4,30,6,'#bb8a60');box(c,-15,f-4,30,1,cream);
 c.restore();
}
function winterFixture(c,f,time){
 const w=f.w;
 oval(c,0,-2,w/2,5,'#42242b66');
 if(f.kind==='stockings'){
  box(c,-16,-32,33,33,ink);
  for(let j=0;j<6;j++)for(let i=-15;i<14;i+=8)box(c,i,-30+j*5,7,4,j%2?'#8f4c3b':'#b16142');
  box(c,-10,-17,21,17,'#371e28');
  for(let i=-2;i<=2;i++){
   const height=9+Math.round(Math.sin(time*7+i)*3);
   box(c,i*3-1,-height-1,3,height,'#f47524');box(c,i*3-1,-height/2,2,5,cream);
  }
  glow(c,0,-7,24,'#ff823879');pineBough(c,0,-36,15);
  for(const x of [-12,0,12]){
   box(c,x-2,-27,5,9,berry);box(c,x-2,-21,8,4,berry);box(c,x-3,-28,7,3,snow);
  }
 }else if(f.kind==='fir'){
  box(c,-3,-10,7,10,wood);
  for(let j=0;j<3;j++){
   const y=-6-j*11,r=16-j*4;
   poly(c,[[-r,y],[0,y-r-11],[r,y]],j%2?'#42805c':pine);
   for(let i=-1;i<=1;i++)oval(c,i*(r/2),y-4+i%2,2,2,i?gold:'#fa6353');
  }
  glint(c,0,-47,5,cream);glow(c,0,-47,13,'#ffe46296');parcel(c,-10,-1,berry);
 }else if(f.kind==='armchair'){
  oval(c,0,-18,11,11,wood);box(c,-11,-19,23,18,wood);oval(c,0,-19,9,8,berry);
  box(c,-9,-19,19,13,'#ac4143');box(c,-9,-10,19,6,'#d86450');
  for(const s of [-1,1])box(c,s*10-2,-14,5,12,'#7d3335');
  glint(c,0,-17,4,cream);
 }else if(f.kind==='parcels'){
  parcel(c,0,-9,'#398478');parcel(c,-7,0,berry);parcel(c,7,0,'#486c9c');
 }else if(f.kind==='drum'){
  box(c,-10,-13,21,13,berry);
  for(let i=-10;i<10;i+=5)line(c,i,-12,i+4,-2,cream);
  oval(c,0,-14,11,4,gold);oval(c,0,-15,10,3,cream);box(c,-10,-2,21,2,gold);
  line(c,-8,-19,6,-13,wood,2);line(c,7,-18,-7,-12,wood,2);
 }else{
  box(c,-w/2,-16,w,16,wood);box(c,-w/2+2,-13,w-4,11,'#945337');
  box(c,-w/2,-17,w,5,'#dda360');
  if(f.kind==='toy-shelf'){
   box(c,-16,-37,32,22,wood);
   for(const y of [-18,-30]){
    box(c,-16,y,32,2,'#ce8f57');
    for(const i of [-1,0,1]){box(c,i*10-3,y-7,7,7,i?berry:pine);glint(c,i*10,y-4,2,cream);}
   }
  }else if(f.kind==='train-bench'){
   box(c,-12,-29,10,10,berry);box(c,-10,-27,5,5,cream);
   box(c,-2,-25,13,6,pine);box(c,5,-31,3,6,ink);
   for(const x of [-9,0,8])oval(c,x,-18,3,3,ink);
   bow(c,0,-8);
  }else if(f.kind==='feast'){
  box(c,-13,-17,26,6,berry);oval(c,0,-18,8,4,snow);oval(c,0,-21,6,4,wood);
   box(c,-5,-24,11,3,snow);candle(c,-10,-17,time);candle(c,10,-17,time);
  }else if(f.kind==='bells'){
   for(const x of [-13,12])box(c,x,-42,3,27,wood);
   box(c,-13,-42,28,4,gold);
   for(const x of [-7,7])bell(c,x,-30);
  }else{
   if(f.kind==='organ')for(let i=-3;i<=3;i++){
    const h=17+Math.abs(i)*4;box(c,i*4-1,-17-h,3,h,gold);box(c,i*4,-17-h,1,h,cream);
   }
   for(let x=-11;x<12;x+=3){box(c,x,-16,2,6,snow);if(x%2)box(c,x,-16,2,3,ink);}
   if(f.kind==='music'){
    box(c,-9,-30,19,13,cream);
    for(let i=0;i<3;i++)box(c,-7,-27+i*3,15,1,'#a88a68');
    for(const x of [-4,2]){box(c,x,-28,1,6,ink);box(c,x-2,-23,3,2,ink);}
   }
  }
 }
}
export function christmasSubjects(b,time){
 const items=b.furniture.map(f=>({x:b.x+f.x,y:b.y+f.y,paint(c){
  c.save();c.translate(b.x+f.x,b.y+f.y);
  oval(c,2,0,f.w/2+1,4,'#381c2b59');
  winterFixture(c,f,time);
  if(f.kind==='fir'||f.kind==='stockings'||f.kind==='bells')glow(c,0,-19,31,'#ffb1503d');
  c.restore();
 }}));
 items.push({x:b.x,y:b.front,paint(c){
  for(const x of [b.x-b.w/2,b.x+b.doorHalf]){
   const w=b.w/2-b.doorHalf;
   box(c,x,b.front-5,w,7,wood);box(c,x,b.front-5,w,2,'#ffc776');
  }
 }});
 return items;
}
