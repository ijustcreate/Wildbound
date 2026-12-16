import {tau,ink,cream,noise,box,poly,oval,glow,glint,flower,stamp} from './holiday-pixel-art.mjs';
import {easterCreekY,easterCreekHalfWidth,EASTER_CROSSINGS} from './easter-wilds-layout.mjs';

function rosette(c){
 oval(c,0,0,86,56,'#392d426b');
 for(const [r,n] of [[78,40],[63,32],[48,24],[33,16]]){
  for(let i=0;i<n;i++){
   const a=tau*(i+.25)/n,b=a+tau*.91/n;
   const p=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r*.64];
   poly(c,[p(a,r+7),p(b,r+7),p(b,r-6),p(a,r-6)],['#584155','#69505c','#5f4854','#74575b'][i%4]);
   poly(c,[p(a,r+7),p(b,r+7),p(b,r+5),p(a,r+5)],'#ae846b85');
   if(i%2===0)glint(c,...p((a+b)/2,r),2,'#d59559');
  }
 }
 for(let i=0;i<8;i++){
  const a=i*tau/8;
  const pt=(r,t)=>[r*Math.cos(t),r*.64*Math.sin(t)];
  poly(c,[[0,0],pt(31,a-.3),pt(i%2?45:59,a),pt(31,a+.3)],'#432f48');
  poly(c,[[0,0],pt(29,a-.22),pt(i%2?41:54,a)],'#ba774c');
 }
}
function carpet(c){
 box(c,-22,-83,45,168,'#54372a60');
 for(let i=-19;i<=19;i+=3){
  box(c,i,-85,2,5,cream);box(c,i,80,2,5,cream);
 }
 box(c,-20,-81,41,162,'#573235');box(c,-19,-80,39,160,'#993e33');
 for(const side of [-1,1]){
  box(c,side*16,-80,2,160,'#d59c52');box(c,side*12,-80,1,160,'#733035');
  for(let y=-76;y<80;y+=8)glint(c,side*14,y,1,'#ffe0a0');
 }
 for(let y=-64;y<=64;y+=32){
  const diamond=(r,color)=>poly(c,[[0,y-r],[r,y],[0,y+r],[-r,y]],color);
  diamond(13,'#db9554');diamond(10,'#642d35');diamond(8,'#57715a');diamond(5,'#edbb6e');
  glint(c,0,y,3,'#fff0b2');
 }
 for(let i=0;i<650;i++)box(c,noise(i)*36-18,noise(i+320)*158-79,2,1,'#51263036');
}
function orchard(c){
 const petals=['#f6c3d5','#f9e8bc','#d491b2','#ebb2c1','#faf0db','#b99ed0'];
 for(let i=0;i<440;i++){
  const a=tau*i/440;
  if(Math.abs(Math.cos(a))<.27||Math.abs(Math.sin(a))<.26)continue;
  const r=66+noise(i)*20+5*Math.sin(6*a);
  const x=Math.cos(a)*r,y=Math.sin(a)*r*.69;
  oval(c,x,y,5,2,i%2?'#668447':'#597849');
  if(i%2)flower(c,x,y,petals[Math.floor(noise(i+7)*6)]);
 }
}
// Leave the snowman's side of the pond clear, including carriage overhang.
const railPoint=a=>[62*Math.cos(a)-21,50*Math.sin(a)];
function tracks(c){
 for(let i=0;i<96;i++){
  const a=i*tau/96,[x,y]=railPoint(a);
  box(c,x-2,y,5,2,'#52779589');
  for(const s of [-1,1])box(c,x+s*3*Math.cos(a),y+s*2*Math.sin(a),2,2,'#eeffff');
 }
}
function creekGarden(c){
 for(let i=0;i<880;i++){
  const x=noise(i)*840-420,wx=x+7900;
  if(EASTER_CROSSINGS.some(u=>Math.abs(u-wx)<34))continue;
  const y=easterCreekY(wx)-4929+(i%2?1:-1)*(easterCreekHalfWidth(wx)+5+noise(i+2)*13);
  box(c,x-2,y,6,2,'#3e714e');box(c,x,y-4,2,5,'#a0b956');
  if(i%3===0)flower(c,x,y,['#ffedb4','#f4b1c5','#efddfb'][i%7%3]);
 }
}
function wheat(c){
 for(let i=0;i<90;i++){
  const x=Math.cos(i*2.4)*noise(i)*47,y=Math.sin(i*2.4)*noise(i)*19;
  const h=7+Math.floor(9*noise(i+12));
  box(c,x-2,y,6,2,'#66482384');box(c,x,y-h,1,h,'#ae7436');
  for(let j=0;j<4;j++)box(c,x+(j%2?-1:0),y-h+j*2,2,2,j?'#e4a94f':'#ffe39a');
 }
}
function border(c,theme,seed){
 // The carriage lanes stay open down the centre between the flower beds.
 for(let i=0;i<42;i++){
  const x=(12+noise(seed)*9)*Math.sin(i*3.9+seed),y=(7+noise(seed+1)*5)*Math.cos(i*2.3+seed);
  if(theme==='thanksgiving'){
   box(c,x-2,y,6,2,'#72432a70');
   box(c,x,y-2,4,2,i%2?'#c46b2b':'#e7a348');
   box(c,x+1,y-3,2,2,'#ffc669');
  }else if(theme==='halloween'){
   box(c,x,y,6,2,'#33283d68');
   box(c,x+2,y-3,1,4,'#8c6953');
   if(i%5===0){
    box(c,x,y-5,6,3,'#9b4b4c');box(c,x+1,y-6,4,2,'#d57554');box(c,x+2,y-5,1,1,'#ffd396');
   }
  }else if(theme==='christmas'){
   box(c,x,y,5,3,'#819ea960');box(c,x-1,y-1,5,2,'#ffffff');
   if(i%6===0){box(c,x,y-4,6,3,'#387164');box(c,x+2,y-5,2,2,'#e66651');}
  }else flower(c,x,y,['#ffdbaf','#eda9bf','#e4cef4'][i%3]);
 }
}
const borders={
 halloween:[[7818,5097],[7992,5110],[7853,4990],[7952,5006],[7666,5113],[8125,5110],[7854,5200],[7952,5224]],
 thanksgiving:[[7813,5109],[7848,5124],[7956,5132],[8000,5051],[8060,5136],[7745,5147],[7859,4971],[7955,4968]],
 christmas:[[7647,5082],[7757,5052],[7821,5071],[7976,5131],[8107,5094],[7954,5193],[7850,5167],[7800,4809]],
 easter:[[7768,5097],[7824,5073],[7850,5110],[7950,5135],[7994,5051],[8047,5106],[7656,5129],[8174,5022]],
};
export function festivalGround(c,theme,bounds,state){
 const near=(x,y,w,h)=>bounds.left<x+w&&bounds.right>x-w&&bounds.top<y+h&&bounds.bottom>y-h;
 c.save();
 for(const [x,y] of borders[theme]){
  if(near(x,y,28,20))stamp(c,'border-'+theme+x,x,y,56,40,pen=>border(pen,theme,x));
 }
 if(theme==='halloween'){
  if(near(7900,5102,92,65))stamp(c,'dial',7900,5102,184,130,rosette);
 }else if(theme==='christmas'){
  if(near(8101,4847,90,60))stamp(c,'rail',8101,4847,180,120,tracks);
  if(near(7972,5057,65,45)){
   oval(c,7972,5057,56,26,'#799db965');oval(c,7972,5054,51,24,'#fffafaaf');
   for(let i=0;i<30;i++)box(c,7972+45*Math.cos(i*tau/30),5054+20*Math.sin(i*tau/30),4,2,i%2?'#c04b52':'#489387');
  }
 }else if(theme==='thanksgiving'){
  if(near(7900,5065,26,90))stamp(c,'rug',7900,5065,52,180,carpet);
  for(const [x,y] of [[7820,5014],[7984,5004],[7662,5154],[8170,5180],[7865,4780],[8010,5220]]){
   if(near(x,y,52,40))stamp(c,'grain',x,y,108,80,wheat);
  }
  if(state==='toast'||state==='quiet')for(let i=0;i<10;i++){
   const x=7900+(i%2?19:-19),y=4995+i*15;
   box(c,x-2,y-2,5,4,'#783b23');box(c,x-1,y-2,3,3,'#ffcf63');box(c,x,y-2,1,1,cream);
  }
 }else if(theme==='easter'){
  if(near(7900,5016,100,72))stamp(c,'wreath',7900,5016,200,144,orchard);
  if(near(7900,4929,430,80))stamp(c,'banks',7900,4929,860,160,creekGarden);
 }
 c.restore();
}

function jack(c){
 oval(c,0,0,25,6,'#321c39a0');
 for(let i=-2;i<=2;i++){
  const x=i*7,y=-15+Math.abs(i);
  oval(c,x,y,9,15,'#49223b');oval(c,x,y,8,14,'#a13e2e');
  oval(c,x-1,y-2,7,12,i%2?'#d85927':'#ee7628');
  oval(c,x-3,y-9,3,3,'#ffad45');
 }
 for(const s of [-1,1]){
  poly(c,[[s*4,-14],[s*16,-21],[s*14,-13],[s*8,-12]],'#662434');
  poly(c,[[s*6,-14],[s*14,-19],[s*12,-14]],'#fff888');
 }
 poly(c,[[-15,-11],[-6,-8],[-5,-10],[4,-10],[5,-8],[15,-11],[10,-6],[3,-4],[2,-6],[-2,-6],[-3,-4],[-10,-6]],'#ffe674');
 poly(c,[[-27,-27],[-15,-33],[-10,-48],[2,-61],[17,-57],[22,-47],[9,-51],[13,-37],[28,-32],[23,-26],[0,-23],[-17,-23]],'#271b32');
 poly(c,[[-22,-28],[-12,-32],[-8,-47],[3,-58],[15,-55],[18,-51],[7,-54],[12,-33],[22,-30],[1,-26]],'#493158');
 poly(c,[[-12,-33],[-6,-47],[3,-56],[-1,-44],[1,-34]],'#745078');
 poly(c,[[-14,-35],[12,-38],[14,-33],[-14,-30]],'#af523b');
 box(c,-4,-38,9,7,'#ffc266');box(c,-2,-36,5,3,'#6d3436');
 glint(c,2,-47,3,'#e7a568');
}
function fir(c){
 oval(c,0,0,41,9,'#4b577d64');box(c,-7,-17,14,18,'#674237');
 for(let j=0;j<4;j++){
  const w=42-j*8,y=-13-j*20;
  const skirt=(offset,color)=>poly(c,[[0,y-41+offset],[w*.55,y-21+offset],[w,y-4+offset],
   [w*.69,y-3+offset],[w*.76,y+2+offset],[w*.3,y+offset],[0,y+6+offset],
   [-w*.44,y+1+offset],[-w*.89,y+3+offset],[-w*.77,y-4+offset],[-w,y-5+offset],[-w*.46,y-23+offset]],color);
  skirt(3,'#193542');skirt(0,'#215047');skirt(-4,'#287258');
  poly(c,[[0,y-38],[-w*.9,y-10],[-w*.46,y-13],[-w*.55,y-7],[0,y-13],[w*.4,y-9]],'#448a66');
  for(let k=-w;k<w;k++){
   const u=k/w,drift=y-7-Math.round(8*u*u);
   box(c,k,drift,1,2,'#e8ab56');
   if(Math.abs(u)>.46&&Math.cos(k*.4+j)>.15)box(c,k,drift-6,2,3,'#d0e9e4');
  }
  for(let i=-2;i<=2;i++){
   const x=i*w*.36,v=y-5-i*i;
   oval(c,x,v,3,4,'#213c3f');oval(c,x,v,2,3,['#e85448','#ffd368','#6fc9d7'][(i+j+2)%3]);box(c,x-1,v-2,2,2,cream);
  }
 }
 poly(c,[[0,-123],[3,-116],[11,-115],[5,-110],[7,-102],[0,-106],[-7,-102],[-5,-110],[-11,-115],[-3,-116]],'#d28230');
 glint(c,0,-112,7,'#fff6a2');oval(c,0,-112,3,3,'#fff9d1');
}
function train(c,time,state){
 const sleepers=state==='mice',elves=state==='elves';
 const cars=sleepers||elves?4:2;
 for(let i=cars-1;i>=0;i--){
  const a=time*.46-i*.37;
  const [x,y]=railPoint(a).map(Math.round);
  c.save();c.translate(x,y);if(Math.sin(a)>0)c.scale(-1,1);
  oval(c,0,1,11,2,'#4964836b');
  for(const s of [-6,6]){oval(c,s,-1,3,3,ink);box(c,s-1,-2,3,2,'#c3914c');}
  box(c,-10,-6,21,4,'#70323b');box(c,-10,-6,21,1,'#f3b854');
  if(!i){
   box(c,-9,-17,10,11,'#bc4041');box(c,-11,-18,13,3,'#483342');box(c,-7,-14,5,5,cream);
   box(c,1,-12,9,6,'#236359');box(c,5,-17,3,6,ink);box(c,4,-18,5,2,'#a95237');
   glow(c,11,-9,10,'#ffca6299');box(c,10,-10,2,3,'#ffffcd');
   for(let n=0;n<4;n++){
    const age=(time*1.3+n*.25)%1;
    oval(c,6-age*15,-21-age*16,2+n,2,'#fffefa99');
   }
  }else{
   box(c,-9,-10,18,5,'#23605c');box(c,-9,-10,18,1,'#ebb852');
   for(const u of [-5,3]){
    if(sleepers){
     oval(c,u,-13,3,3,'#926d60');oval(c,u-3,-16,2,2,'#bc9080');box(c,u,-14,2,1,ink);
    }else if(elves){
     box(c,u-2,-15,5,5,'#d8a77b');poly(c,[[u-4,-15],[u,-23],[u+4,-15]],'#c74043');box(c,u,-23,2,2,cream);
    }else{
     box(c,u-3,-16,7,6,'#c14d4d');box(c,u,-17,1,7,cream);
    }
   }
  }
  c.restore();
 }
}
function feast(c,state){
 box(c,-23,-22,47,9,'#953d31');
 for(let x=-22;x<22;x+=4)box(c,x,-16,2,4,'#e8ac53');
 for(const x of [-16,-4,9]){
  oval(c,x,-23,7,3,'#6c3d30');oval(c,x,-24,7,3,'#ffe2a3');
  oval(c,x,-25,5,2,x===-4?'#819350':'#aa512c');
  box(c,x-3,-26,5,1,'#ffd16c');
 }
 for(const x of [-24,21]){
  oval(c,x,-3,9,7,'#82382a');oval(c,x,-5,8,6,'#d16a25');oval(c,x,-5,4,6,'#f68a32');
  box(c,x-1,-14,3,5,'#566136');box(c,x-5,-8,2,2,'#ffbf56');
 }
 box(c,17,-37,3,15,'#e6bf74');box(c,16,-38,5,2,'#834435');
 glow(c,18,-40,19,'#ffb22c9a');oval(c,18,-40,1,3,cream);
 if(state==='toast'){
  for(const x of [-12,2,14]){
   box(c,x,-34,5,5,'#d99238');box(c,x,-35,5,2,cream);box(c,x+2,-30,1,4,'#9f6630');
  }
 }else if(state==='quiet'){
  oval(c,0,-28,7,5,'#835533');box(c,-7,-33,14,3,cream);oval(c,-1,-33,6,2,'#733c28');
 }
}

const swatches={
 halloween:['#ffa245','#b594ef','#ffda84','#d47442'],
 christmas:['#ff7771','#ffdf74','#86e6d0','#f5f9fe'],
 thanksgiving:['#d86738','#ffcd6f','#9ca453','#a83e36'],
 easter:['#ec94b9','#fff0ac','#ae9ad4','#88c6bb'],
};
function garland(c,width,theme,time){
 const tones=swatches[theme];
 const sag=x=>13*(1-(x/width)**2);
 for(let x=-width;x<=width;x++)box(c,x,sag(x),1,2,theme==='christmas'?'#27584a':'#563843');
 for(let x=-width+6,i=0;x<width;x+=12,i++){
  const y=Math.round(sag(x)),tone=tones[i%4];
  if(theme==='thanksgiving'||theme==='easter'){
   poly(c,[[x-5,y+1],[x+5,y+1],[x+Math.round(2*Math.sin(time*2+x)),y+12]],tone);
   box(c,x-3,y+2,7,1,'#ffe1a590');
  }else{
   box(c,x-1,y,3,4,ink);glow(c,x,y+5,10,tone+'66');
   oval(c,x,y+5,2,3,tone);box(c,x-1,y+4,2,2,'#fffad4');
  }
 }
}
function roseArch(c){
 for(const x of [-30,30]){
  oval(c,x,0,8,3,'#334e4066');box(c,x-3,-45,7,46,'#694735');
  box(c,x-2,-44,4,44,'#ad8055');box(c,x-2,-43,1,41,'#f1cb8c');
  for(let j=0;j<5;j++){
   box(c,x-4,-42+j*8,9,3,'#b85978');box(c,x-3,-42+j*8,7,1,'#ffe0c1');
  }
 }
 for(let j=0;j<=60;j++){
  const x=j-30,y=-43-Math.round(Math.sqrt(900-x*x)*.69);
  oval(c,x,y,3,5,'#416141');
  if(j%3===0)oval(c,x,y-3,4,3,j%2?'#75a257':'#99b768');
 }
 for(let i=0;i<17;i++){
  const a=i*Math.PI/16,x=30*Math.cos(a),y=-42-21*Math.sin(a);
  oval(c,x,y,4,4,i%2?'#cc6685':'#eedca7');
  flower(c,x,y+1,i%2?'#ffb4c7':'#fff5d6');
 }
 for(const side of [-1,1]){
  poly(c,[[0,-62],[side*13,-70],[side*17,-63],[side*13,-56],[0,-59]],'#ac4867');
  poly(c,[[0,-62],[side*13,-68],[side*14,-62],[0,-60]],'#f58fa7');
 }
 oval(c,0,-62,4,4,'#ffc17c');
}
function butterfly(c,x,y,t){
 const w=1+Math.round((Math.sin(t*9)+1)*1.6);
 for(const s of [-1,1]){
  oval(c,x+s*w,y-2,w,3,'#684965');oval(c,x+s*w,y-2,w-1,2,'#f9a4be');
  oval(c,x+s*w,y+2,w-1,2,'#f2bf6c');
 }
 box(c,x,y-3,1,6,ink);
}

// Place upright details on the same depth axis as residents and existing props.
export function festivalSubjects(theme,time,state,visible,party){
 const list=[];
 function add(x,y,paint,width=42,height=84){
  if(!visible({x,y},Math.max(width,height)+15))return;
  const covered=party.some(p=>Math.abs(p.x-x)<width&&p.y<y&&p.y>y-height);
  list.push({x,y,layoutProp:true,festival(c){
   c.translate(x,y);
   if(covered)c.globalAlpha*=.42;
   paint(c);
  }});
 }
 if(theme==='halloween'){
  add(7900,5103,c=>{
   c.translate(0,-21);stamp(c,'jack',0,0,64,76,jack,29);
   glow(c,0,-14,36,'#ff962664');glow(c,0,-13,14,'#ffcb474d');
  },28,87);
  for(const x of [7683,8151]){
   add(x,x===7683?4870:4874,c=>{
    for(let i=0;i<3;i++){
     const a=time*1.3+i*tau/3;
     const u=7+20*Math.cos(a),v=-49+7*Math.sin(a*2);
     glow(c,u,v,14,'#90ffe591');oval(c,u,v,2,3,'#b4f9de');box(c,u,v-2,1,2,'#ffffff');
    }
   });
  }
  if(state==='steps'||state==='kitchen'){
   const steps=state==='steps';
   add(steps?7882:8125,steps?5104:5069,c=>{
    c.translate(0,steps?-9:-21);oval(c,0,0,10,4,'#e7c5aa');oval(c,0,-2,7,4,'#9b4928');
    oval(c,0,-4,7,3,'#f1a54d');glint(c,0,-4,2,cream);
    for(let i=0;i<3;i++)glint(c,i*4-4,-12-i*4+Math.sin(time*2+i)*2,2,'#aaffdd');
   });
  }
 }else if(theme==='christmas'){
  add(7972,5057,c=>{
   stamp(c,'fir',0,0,100,144,fir,58);
   glow(c,0,-112,26+Math.sin(time*2)*4,'#ffde759a');glint(c,0,-112,4,'#ffffff');
   for(let j=0;j<4;j++)for(let i=-2;i<=2;i++){
    const x=i*(42-j*8)*.36,y=-18-j*20-i*i;
    if(Math.sin(time*3+i*2+j)>0){
     glow(c,x,y,10,'#ffdb7288');glint(c,x,y,2,cream);
    }
   }
  },43,132);
  add(8101,4847,c=>train(c,time,state),98,0);
 }else if(theme==='thanksgiving'){
  add(7767,5110,c=>feast(c,state),31,40);
 }else if(theme==='easter'){
  add(7898,4950,c=>{
   stamp(c,'arch',0,0,90,94,roseArch,33);
   garlandAt(c,0,-45,30,theme,time);
  },34,74);
  add(7971,4885,c=>{
   for(let i=0;i<4;i++){
    const t=time*.9+i*tau/4;
    butterfly(c,Math.cos(t)*23,-23+Math.sin(t*2)*10,t);
   }
  });
  if(state==='pears'||state==='wings'){
   for(let i=0;i<9;i++)add(7884-15*i,5036+5*i,c=>{
    if(state==='wings')butterfly(c,Math.sin(time+i)*5,-12+Math.cos(time*2+i)*5,time+i);
    else{
     oval(c,0,-3,5,4,'#c99549');oval(c,0,-6,3,4,'#f2d55c');
     box(c,-3,-5,3,3,'#ffe69e');box(c,0,-12,1,3,'#624331');box(c,1,-11,4,2,'#72954e');
    }
   },7,18);
  }
 }
 if(theme==='halloween')add(7895,5143,c=>garlandAt(c,7,-35,55,theme,time),60,35);
 if(theme==='christmas')add(7916,5227,c=>garlandAt(c,-8,-27,31,theme,time),38,32);
 if(theme==='thanksgiving'){
  add(7900,5171,c=>garlandAt(c,9,-35,29,theme,time),42,38);
  add(7900,5064,c=>{
   // A harvest canopy strung from the lamp across the runner.
   box(c,35,-44,5,45,'#553532');box(c,36,-44,2,44,'#b17842');
   box(c,33,-44,9,3,'#dfac61');
   garlandAt(c,7,-37,31,theme,time);
   for(const x of [-24,37]){
    for(let i=0;i<7;i++){
     const a=i*1.41;
     oval(c,x+Math.sin(a)*5,-37+Math.cos(a)*5,3,4,i%2?'#ad4924':'#e3a834');
    }
    oval(c,x,-37,4,4,'#66352c');glint(c,x,-37,2,'#ffdc72');
   }
  },43,48);
 }
 return list;
}
function garlandAt(c,x,y,width,theme,time){
 c.save();c.translate(x,y);garland(c,width,theme,time);c.restore();
}

const fixtures={
 halloween:[[7900,5068],[7847,5107],[7957,5107],[7787,5036],[8022,5036],[7945,4914],[7690,4836],[8158,4840]],
 thanksgiving:[[7885,5037],[7928,4935],[7881,5144],[7938,5144],[7785,5070]],
 christmas:[[7972,4945],[7877,5195],[7919,5131],[7927,4893],[7755,5067],[8109,5060]],
 easter:[[7904,4940],[7878,5209],[7924,5209],[7971,4857]],
};
export function festivalAir(c,theme,bounds,time){
 const {left,right,top,bottom}=bounds;
 c.save();
 if(theme==='halloween')box(c,left,top,right-left+2,bottom-top+2,'#29164122');
 for(const [x,y] of fixtures[theme]){
  if(x<left-80||x>right+80||y<top-80||y>bottom+80)continue;
  const r=52+Math.sin(time*3+x)*4;
  glow(c,x,y,r,theme==='halloween'?'#ff883f61':'#ffb74f43');
  glow(c,x,y,17,'#ffe19755');
 }
 // Anchor each drifting flake or leaf to a world cell so split views agree.
 const winter=theme==='christmas',harvest=theme==='thanksgiving';
 const step=winter?58:harvest?83:107;
 for(let j=Math.floor(top/step)-1;j<=Math.ceil(bottom/step);j++)
 for(let i=Math.floor(left/step)-1;i<=Math.ceil(right/step);i++){
  const seed=noise(i*131+j),phase=(time*(.17+seed*.12)+seed*73)%1;
  const x=(i+seed)*step+Math.sin(time*1.2+j+seed*32)*13;
  const y=(j+phase)*step;
  c.globalAlpha=Math.sin(Math.PI*phase)*.85;
  if(winter){
   if(seed>.87)glint(c,x,y,2,'#ffffff');
   else box(c,x,y,seed>.5?2:1,2,'#ffffff');
  }else if(harvest){
   const turn=Math.sin(time*4+seed*21);
   box(c,x,y,4,2,seed>.5?'#dd6426':'#ffba41');box(c,x+2,y+turn*2,2,2,'#ffd879');
   box(c,x-1,y-turn,2,1,'#8a4729');
  }else if(theme==='halloween'){
   glow(c,x,y,9,'#c592fc6a');glint(c,x,y,1,'#ffd695');
  }else box(c,x,y,3,2,seed>.5?'#ffdbed':'#fff1b2');
 }
 c.restore();
}
