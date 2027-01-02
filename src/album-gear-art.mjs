import {guardianRavenPose} from './guardian-raven.mjs';
import {drawRavenPose} from './raven-art.mjs';
import {albumKits} from './album-gear.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const iceBlue='#5cd5fe',ink='#251c2b',gold='#e6b456',pale='#fff1bb';
const turn=[0,-.7,-1,-.7,0,.7,1,.7];
function pen(c,origin){
 const point=(x,y)=>({x:origin.x+x,y:origin.y+y});
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(origin.x+x),Math.round(origin.y+y),Math.round(w),Math.round(h));};
 const line=(x,y,u,v,color,w=1)=>pixelLine(c,point(x,y),point(u,v),color,w);
 const poly=(color,...pairs)=>pixelPolygon(c,pairs.map(([x,y])=>point(x,y)),color);
 const gem=(x,y,color)=>{
  box(x-1,y-2,3,5,ink);box(x-2,y-1,5,3,ink);
  box(x-1,y-1,3,3,color);box(x-1,y-1,1,1,pale);
 };
 return {box,line,poly,gem};
}

export function albumClothes(c,p,d,id,time){
 const [,cut,dark,cloth,trim]=albumKits[id];
 const rear=d>=3&&d<=5,side=d===2||d===6;
 const {box,line,poly,gem}=pen(c,p.pelvis);
 const floor=Math.round(Math.max(p.footL.y,p.footR.y)-p.pelvis.y);
 const top=Math.round(p.chest.y-p.pelvis.y)-1;
 const wind=Math.round(Math.sin(time*2)*.8)-turn[d]*2;
 const w=side?3:4,center=turn[d]*w;
 const long=['gown','veil','robe','drape','patch'].includes(cut);
 const end=long?floor-1:cut==='jacket'?2:cut==='leaf'||cut==='mail'?5:floor-4;
 const width=(cut==='gown'?11:cut==='veil'?10:long?9:cut==='petal'?9:cut==='jacket'?5:7)-(side?2:0);
 const split=['coat','tails','leaf','petal','patch','mail'].includes(cut);
 // Taper the waist, then drop fabric toward the feet. The far panel
 // stays in shadow when the centre seam rotates toward the viewer.
 poly(ink,[-w-1,top],[w+1,top],[w+1,0],[width+wind,end],[wind,end-1],[-width+wind,end],[-w-1,0]);
 poly(dark,[-w,top],[w,top],[w,0],[width+wind-1,end-1],[wind,end-2],[1-width+wind,end-1],[-w,0]);
 poly(cloth,[-w,top],[w-1,top],[w-2,0],[width+wind-3,end-2],[wind,end-3],[2-width+wind,end-1],[-w+1,0]);
 if(long){
  for(const f of [-1,1]){
   const hem=wind+f*(width-2);
   line(f*2,1,hem,end-2,dark,2);
   line(f*2,1,hem-f,end-2,cloth);
   line(hem,end-2,wind,end-2,trim);
  }
 }
 if(split){
  for(let i=-1;i<=1;i++){
   const x=i*(width-2)+wind;
   const tip=end+(i===0?cut==='tails'?-5:1:0);
   poly(ink,[i*3-2,0],[i*3+2,0],[x+2,tip-2],[x,tip+1],[x-3,tip-2]);
   poly(i===0?cloth:dark,[i*3-2,0],[i*3+2,0],[x+1,tip-2],[x,tip],[x-2,tip-2]);
   line(i*3-1,1,x-1,tip-1,trim);
  }
 }
 if(cut==='gown'||cut==='veil'){
  for(const f of [-1,1]){
   const x=wind+f*(width-2);
   poly(dark,[f*3,1],[x,end-2],[x-3*f,end-3]);
   line(f*3,2,x,end-3,cloth);
   if(id==='glinda'||id==='snow_queen'){
    const u=x-3*f;
    line(u,end-5,u,end-2,trim);line(u-1,end-4,u+1,end-4,trim);
   }
  }
 }
 if(id==='morgan_le_fay'||id==='medea'){
  line(-4,-1,2,3,trim);line(2,3,4,0,trim);box(1,3,2,2,gold);
 }
 if(cut==='patch'){
  box(-3,4,3,3,id==='baba_yaga'?'#a04436':'#826196');box(2,7,3,3,dark);
  line(-4,2,3,6,'#59423f');
 }
 if(cut==='drape'||cut==='veil'||cut==='jacket'){
  line(rear?w:-w,top,w*(rear?-1:1),-1,dark,3);
  line(rear?w:-w,top,w*(rear?-1:1),-1,trim);
 }
 if(cut==='mail')for(let y=top+1;y<0;y+=2)for(let x=-3;x<4;x+=3)box(x,y,2,1,trim);
 if(cut==='petal'||cut==='leaf'){
  for(let i=-1;i<=1;i++)poly(trim,[i*3-2,top],[i*3+2,top],[i*3,top+3]);
 }
 if(!rear){
  line(center,top,center+wind*.3,-1,trim);
  if(cut==='coat'||cut==='tails')for(let y=top+2;y<-1;y+=2)box(center-2,y,1,1,gold);
  if(cut==='gown'||cut==='robe')line(center,1,center+wind,end-2,trim);
 }
 box(-w-1,-1,w*2+2,2,ink);box(-w,-1,2*w,1,dark);
 if(!rear)box(center-1,-1,2,2,trim);
 if(id==='snow_queen'||id==='godmother'||id==='sun_wukong'||id==='faust'){
  const edge=id==='snow_queen'?'#e9faff':id==='godmother'?'#d7bce9':'#bd3637';
  for(const sign of [-1,1])line(sign*5,top-1,center,top+2,edge,3);
 }else if(!rear&&cut!=='mail')box(center-1,top+1,2,2,trim);
 if(id==='medivh'){
  for(const f of [-1,1]){
   for(let i=0;i<4;i++){
    const u=f*(4+i),v=top-2;
    poly('#100f19',[u,v],[u+f*3,v-1],[u+f*(2+i),v+7-i*2],[u,v+4]);
    line(u,v+1,u+f*(1+i),v+5-i*2,'#36404c');
   }
   line(6*f,top-2,center,top+1,'#89613b',3);
   line(6*f,top-2,center,top+1,trim);
  }
  if(!rear)gem(center,top+2,'#cc3036');
 }
 if(cut==='jacket'&&rear)gem(0,top+3,trim);
}

export function albumHead(c,h,d,id){
 const [,cut,dark,cloth,trim]=albumKits[id];
 const {box,line,poly,gem}=pen(c,h);
 const sign=turn[d],x=Math.round(sign*5),rear=d>=3&&d<=5,side=Math.abs(sign)===1;
 const brim=(width,y,color)=>{box(-width,y,width*2+1,2,ink);box(1-width,y,width*2-1,1,color);};
 const circlet=()=>{
  brim(6,-5,trim);
  if(!rear){box(x-1,-6,3,3,ink);box(x,-6,1,2,id==='glinda'?'#fa574e':id==='snow_queen'?iceBlue:gold);}
 };
 switch(id){
 case 'wizard_of_oz':
  box(-6,-13,13,10,ink);box(-5,-12,11,9,cloth);box(2,-12,4,8,dark);
  box(-4,-12,2,7,'#53a776');brim(6,-6,gold);brim(9,-4,dark);break;
 case 'west_witch': {
  const tip=sign>0?-1:1;
  poly(ink,[-8*tip,-3],[-4*tip,-11],[tip*3,-16],[tip*9,-11],[tip*4,-11],[7*tip,-3]);
  poly(cloth,[-6*tip,-4],[-3*tip,-11],[tip*3,-15],[tip*7,-12],[tip*3,-12],[5*tip,-4]);
  line(-5*tip,-6,tip*2,-14,'#91619d');brim(6,-6,gold);brim(10,-4,dark);
  if(!rear&&sign<1){box(x-3,-1,3,3,ink);line(x-4,-2,x+1,0,ink);}
  break;
 }
 case 'medivh':{
  for(const f of [-1,1]){
   for(let j=0;j<3;j++){
    const u=f*(7+j*2);
    poly('#0b101b',[f*4,4],[u,4-j],[u+f*2,3-j],[u-f,10-j*2]);
    line(f*6,5,u,5-j,'#374455');
   }
   line(f*7,4,f*2,7,'#946440',2);line(f*7,4,f*2,6,trim);
  }
  poly(ink,[-9,5],[-7,-6],[-1,-12],[5,-9],[8,-4],[9,5],[5,3],[3,-4],[0,-7],[-4,-3],[-5,4]);
  poly(dark,[-8,4],[-6,-6],[-1,-11],[5,-8],[7,-3],[8,4],[6,2],[4,-4],[0,-8],[-5,-3],[-6,3]);
  line(-7,1,-6,-5,cloth,2);line(-6,-5,-1,-10,'#bb5860');line(0,-10,5,-7,cloth);
  if(!sign&&!rear){
   // Shade the inside of the cowl and taper the beard over the clasp.
   poly('#281922',[-5,-3],[0,-9],[5,-3]);
   line(-4,-3,0,-4,'#503034');line(0,-4,4,-3,'#503034');
   poly('#321f25',[-4,2],[-2,3],[2,3],[4,2],[3,5],[0,8],[-3,5]);
   line(-3,3,-1,6,'#674037');line(2,4,1,6,'#523135');
   box(-1,4,2,1,'#ab7056');
  }
  if(rear)box(-6,-5,13,10,cloth);
  else {line(-5,-3,0,-8,'#c8845e');line(0,-8,5,-3,'#9b5441');}
  break;
 }
 case 'baba_yaga':case 'godmother':{
  const hood=id==='baba_yaga'?'#a83f34':cloth;
  poly(ink,[-8,1],[-7,-7],[-1,-11],[5,-9],[8,-4],[8,1],[4,-3],[-4,-3]);
  poly(hood,[-7,-1],[-6,-7],[-1,-10],[5,-8],[7,-3],[4,-4],[-4,-4]);
  line(-5,-5,4,-6,trim);
  if(id==='godmother'){
   line(-6,-5,-7,1,trim,2);line(6,-5,7,1,trim,2);
   line(-2,-9,4,-9,'#be9bdf',2);
  }
  if(rear){box(-6,-5,13,10,hood);line(-6,3,0,6,dark,2);line(0,6,6,3,dark,2);}
  if(rear){line(-5,-4,-2,2,dark);line(-2,2,4,4,dark);box(1,-4,3,1,trim);}
  else if(id==='baba_yaga')for(const s of [-1,1])for(let i=0;i<5;i++)box(s*5+(i%2),1+i*2,2,2,i%2?'#b69e89':'#e4d4bb');
  break;
 }
 case 'snow_queen':case 'glinda':case 'morgan_le_fay':
  for(let i=-2;i<=2;i++){
   const u=i*(side?2:3),v=id==='snow_queen'?-13+Math.abs(i):id==='morgan_le_fay'?-7-Math.abs(i)*2:-11+Math.abs(i)*2;
   poly(dark,[u-2,-4],[u,v-1],[u+2,-4]);poly(trim,[u-1,-4],[u,v],[u+1,-4]);
  }
  circlet();break;
 case 'titania':case 'circe':case 'puck':case 'oberon':
  if(id!=='circe')for(const s of [-1,1]){
   poly(ink,[s*5,0],[s*10,-3],[s*6,2]);line(s*5,0,s*8,-1,'#cd8a61');
  }
  for(let i=-2;i<=2;i++){
   const u=i*3,v=-8+Math.abs(i);
   box(u-1,v,3,2,id==='circe'?gold:'#6b913c');
   if(id==='titania'){box(u-1,v-1,3,3,i%2?'#ff86a8':'#f9d7cf');box(u,v,1,1,'#e49b39');}
   if(id==='puck')line(u,v,u+2,v-2,'#a1bd54');
  }
  if(id==='oberon')for(const s of [-1,1]){
   line(s*3,-6,s*8,-10,gold,2);line(s*8,-10,s*8,-13,trim);line(s*5,-8,s*5,-12,gold);
  }
  break;
 case 'nimue':
  for(const s of [-1,1])line(s*5,-4,s*7,5,'#a1e4e5',2);
  brim(6,-6,'#bee9f1');if(!rear)gem(x,-5,'#499bb7');break;
 case 'medea':
  brim(5,-7,gold);if(!rear)box(x-1,-6,2,3,'#ffd78e');if(!rear)for(const s of [-1,1])box(s*5,1,1,4,gold);break;
 case 'sun_wukong':
  for(const s of [-1,1]){box(s*6-1,-1,3,4,'#984622');box(s*6,0,1,2,'#ed9851');}
  if(!rear){box(x-3,1,7,3,'#ffbc7c');box(x-1,1,2,1,ink);box(x-1,3,3,1,'#813d26');}
  circlet();break;
 case 'kit_volt':
  if(!rear){line(-6,-4,-9,-1,'#ef5543',2);line(-6,-4,-10,-5,'#ef5543');}
  brim(6,-4,'#ef5543');box(-5,-4,3,1,pale);break;
 case 'dot_dash':
  line(-5,-7,-3,-9,trim,2);line(-3,-9,3,-9,trim,2);line(3,-9,5,-7,trim,2);
  for(const s of [-1,1])if(!side||s===-sign){
   const u=side?0:6*s;
   line(u,-1,u-side*sign,-7,trim,2);box(u-2,-2,5,6,ink);box(u-1,-1,3,4,trim);box(u,0,2,2,'#84eeef');
  }
  break;
 }
}
export const mantles=new Set(['morgan_le_fay','snow_queen','prospero','faust','glinda','godmother','nimue','oberon','medivh']);
export function albumMantle(c,p,d,id,time){
 const {poly,line,box}=pen(c,p.chest),[,cut,dark,cloth,trim]=albumKits[id];
 const side=Math.abs(turn[d])===1,back=d>=3&&d<=5;
 const n=Math.max(p.footL.y,p.footR.y)-p.chest.y-(id==='oberon'?6:2);
 const w=(cut==='gown'||cut==='veil'?12:10)-(side?6:0),off=-turn[d]*6+Math.round(Math.sin(time*2));
 const outer=id==='snow_queen'||id==='nimue'?cloth:dark;
 poly(ink,[-5,-2],[5,-2],[off+w,n-3],[off+w-2,n],[off-w,n-1]);
 poly(outer,[-4,-1],[4,-1],[off+w-1,n-3],[off+w-3,n-1],[off-w+1,n-2]);
 for(const sign of [-1,1]){
  line(4*sign,0,off+sign*(w-2),n-3,trim);
  line(3*sign,2,off+sign*(w-4),n-4,outer===dark?cloth:dark,2);
 }
 if(back){
  const u=off*.7;
  if(id==='nimue'||id==='prospero'){
   for(let i=-2;i<=2;i++)line(u+i*2,n-5+(i%2),u+i*2+1,n-5-((i+1)%2),trim);
  }else if(id==='snow_queen'||id==='godmother'){
   line(u-3,n-7,u+3,n-7,trim);line(u,n-10,u,n-4,trim);
   line(u-2,n-9,u+2,n-5,trim);line(u+2,n-9,u-2,n-5,trim);
  }else if(id!=='medivh'){
   line(u-2,n-7,u,n-5,trim);line(u,n-5,u+2,n-7,trim);box(u,n-9,1,3,trim);
  }
 }
}
export function albumTail(c,p,d,time){
 const {line}=pen(c,p.pelvis),s=turn[d]>=0?-1:1,y=2+Math.sin(time*3);
 for(const [a,b,u,v] of [[0,1,7*s,5],[7*s,5,13*s,y],[13*s,y,13*s,y-5],[13*s,y-5,10*s,y-6]]){
  line(a,b,u,v,'#542735',3);line(a,b,u,v,'#bd6034');
 }
}

// Use the same articulated NPC as a wild raven. Its local ground plane
// is the staff cap, so no second shadow or world altitude is applied.
export function drawGuardianRaven(c,p,d,actor,time){
 const cap={x:p.handR.x+staffLean(d),y:p.handR.y-19};
 const pet=guardianRavenPose(actor.guardianFlight??{moving:!!actor.moving,amount:Number(!!actor.moving)},time,cap,
  {...p.chest,faceX:actor.faceX,faceY:actor.faceY});
 c.save();c.translate(Math.round(pet.x-pet.faceX),Math.round(pet.y));c.scale(.43,.43);
 drawRavenPose(c,pet,time);c.restore();
}
const staffLean=d=>d===0?0:d>=1&&d<=4?-8:8;

export function albumProp(c,hand,d,tool,time,icon=false){
 const {box,line,poly,gem}=pen(c,hand),s=d>=3&&d<=5?-1:1;
 const shaft=(y,end=1,color='#a06740')=>{line(0,y,0,end,ink,3);line(0,y,0,end,color);};
 const wood='#ae673d',ice='#88e3ff';
 const staff=icon?-8:-19,base=icon?7:11;
 switch(tool){
 case 'crook':
  shaft(staff,base);line(0,staff,3,staff-2,wood,2);line(3,staff-2,5,staff,wood,2);gem(3,staff+1,ice);break;
 case 'apple':
  gem(0,-5,'#d43648');box(0,-8,3,1,'#9ac652');box(0,-7,1,2,wood);break;
 case 'blade':
  shaft(-4);box(-1,-3,3,icon?11:14,'#4f7ba6');box(0,-3,1,icon?12:15,'#c3edff');
  box(-4,0,9,1,gold);gem(0,-5,ice);break;
 case 'cup':
  box(-4,-8,8,3,ink);box(-3,-7,6,3,gold);box(-2,-7,4,1,'#a54283');
  box(-2,-4,4,1,wood);box(-1,-3,2,4,gold);box(-3,1,6,1,gold);break;
 case 'phial':
  box(-2,-9,4,3,ink);box(-1,-9,2,4,'#bfdfc8');box(-3,-6,6,5,ink);
  box(-2,-5,4,4,'#70bb67');box(-2,-5,1,2,'#baff8e');box(-1,-10,2,2,wood);break;
 case 'pestle':
  shaft(staff,base);box(-2,staff,5,6,ink);box(-1,staff,3,6,'#c99665');box(-2,staff+4,5,1,'#754128');break;
 case 'ice':case 'sun':case 'flower':{
  const y=icon?-5:tool==='sun'?-13:-8;
  shaft(y,tool==='sun'?base:1,tool==='flower'?'#669553':gold);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,r=tool==='ice'?5:4;
   line(0,y,Math.cos(a)*r,y+Math.sin(a)*r,tool==='ice'?ice:tool==='sun'?gold:'#df7ab7',tool==='ice'?1:2);
  }
  gem(0,y,tool==='ice'?'#edffff':pale);break;
 }
 case 'book':case 'scroll':
  box(-4,-8,9,9,ink);box(-3,-7,7,7,'#e9c892');
  for(const y of [-6,-4,-2])box(-2,y,5,1,'#ad774e');
  if(tool==='book'){box(-1,-8,2,8,wood);box(-5,0,11,1,'#8f3e25');}
  else{box(-5,-8,11,2,pale);gem(2,-1,'#bd3138');}
  break;
 case 'bell':
  shaft(-7,1,gold);box(-1,-9,5,1,gold);box(2,-8,1,2,gold);gem(2,-5,'#ffd2e7');box(1,-3,4,1,pale);break;
 case 'lamp':
  box(-3,-1,7,8,ink);box(-2,0,5,5,'#68b588');box(-1,1,3,3,Math.sin(time*4)>0?'#edffa9':'#aeef82');box(-3,5,7,1,gold);break;
 case 'cane':shaft(-3,base,darkWood);gem(0,-3,'#63cb82');break;
 case 'broom':
  shaft(staff,base-2);poly('#643c31',[-1,3],[2,3],[5,base+1],[-4,base+1]);
  for(const u of [-3,0,3])line(0,3,u,base,'#c69753');box(-2,4,5,1,gold);break;
 case 'rod':
  shaft(staff,base,'#df3725');box(-1,staff,3,4,gold);box(-1,base-3,3,4,gold);break;
 case 'pumpkin':
  shaft(-7,2,gold);box(-4,-9,8,5,'#ad4f21');box(-3,-10,6,6,'#f09b36');box(0,-10,1,6,'#d35824');box(0,-11,3,1,'#70b955');
  box(-2,-9,1,3,pale);box(2,-9,1,4,'#cd6429');break;
 case 'stick':
  box(-4,-4,9,4,ink);box(-4,-4,9,1,'#94a0b8');box(-2*s,-7,1,3,ink);gem(-2*s,-8,'#f13554');box(2*s,-5,2,1,'#ef4851');break;
 case 'atiesh':{
  const y=icon?-9:-19,tip=icon?0:staffLean(d);
  const foot=icon?base:d===0?19:base;
  line(0,foot,0,0,ink,3);line(0,0,tip,y,ink,3);
  line(0,foot,0,0,'#87543d');line(0,0,tip,y,'#ab7151');
  box(tip-3,y,7,2,ink);box(tip-2,y,5,1,gold);
  gem(tip,y+3,'#238acf');box(tip-1,y+2,2,1,'#7feaff');box(tip+1,y+4,1,1,'#3250a8');box(tip-2,y+6,4,1,gold);
  break;
 }
 }
}
const darkWood='#734437';
export function paintAlbumGear(c,item){
 const [,cut,dark,cloth,trim]=albumKits[item.albumKit];
 if(item.albumTool)return albumProp(c,{x:12,y:12},0,item.albumTool,0,true);
 const {box,poly,line}=pen(c,{x:12,y:1});
 const width=['jacket','leaf','mail'].includes(cut)?6:9;
 poly(ink,[-3,1],[-9,4],[-10,12],[-5,11],[-width,21],[width,21],[5,11],[10,12],[9,4],[3,1]);
 poly(dark,[-3,2],[-8,5],[-9,11],[-4,10],[1-width,20],[width-1,20],[4,10],[9,11],[8,5],[3,2]);
 poly(cloth,[-3,2],[-6,6],[-4,10],[2-width,19],[1,19],[2,4]);
 if(cut==='drape'||cut==='jacket'||cut==='veil')line(-5,3,4,10,trim,2);
 else box(-1,3,2,16,trim);
 if(cut==='gown'||cut==='robe'||cut==='petal')for(const f of [-1,1])line(2*f,11,(width-2)*f,19,trim);
 if(cut==='mail'||cut==='patch')for(const i of [-4,0,4])box(i-1,14,3,3,trim);
 box(-5,10,11,2,ink);box(-1,10,3,2,gold);
}
