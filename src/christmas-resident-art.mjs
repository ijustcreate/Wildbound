import {box,oval,poly,ink,cream} from './holiday-pixel-art.mjs';
import {pixelLine} from './pixel-shapes.mjs';

const gold='#f5b948',fur='#fff3d8',red='#c33142',green='#156243';
const line=(c,x,y,u,v,t,w=1)=>pixelLine(c,{x,y},{x:u,y:v},t,w);
const back=d=>d>=3&&d<=5;
const turn=d=>d===0||d===4?0:d<=3?-1:1;
// Hair highlight, eyes, lapel, trim, cap style. A face is 13 pixels wide
// on the player rig; hats and loose curls can extend past that silhouette.
const styles={
 santa:['#fff4da','#426e87','#9b2338',fur,'fur'],
 'ribbon-elf':['#f38b49','#76372b','#28553d','#ffda74','curl'],
 'fir-elf':['#956244','#342637','#992436',fur,'spruce'],
 buddy:['#a36738','#436653','#194a2f',fur,'feather'],
 jovie:['#ffdc88','#487784','#9d345c',fur,'bonnet'],
 kevin:['#ffdd81','#405a73','#a4162e','#f6b567','fringe'],
 kate:['#cc6944','#486359','#7d263b','#e1aa68','bob'],
 harry:['#908076','#4b3934','#1c2337','#82859d','watch'],
 marv:['#a26a3c','#527383','#663e27','#cf8140','curls'],
 hermey:['#fff0a1','#4b82a4','#18598e',fur,'fold'],
 yukon:['#f69847','#345768','#163d53','#f0d4a4','knit'],
 hermit:['#bac952','#973f21','#8d2234',fur,'fur'],
 holly:['#ffde86','#4b6d79','#a12445',fur,'bow'],
};
export const hasWinterLook=key=>Object.hasOwn(styles,key);

function tuft(c,x,y,r,shade,light){
 oval(c,x,y,r,r,ink);oval(c,x,y,r-1,r-1,shade);
 box(c,x-1,y-r+1,2,1,light);
}
function bow(c,x,y,color){
 poly(c,[[x-5,y-3],[x,y-1],[x+5,y-3],[x+4,y+3],[x,y+1],[x-4,y+3]],color);
 box(c,x-1,y-1,3,3,gold);box(c,x-4,y-2,2,1,'#ff9991');
}

function winterHat(c,key,hat,coat,edge,hair,light,time){
 const sway=Math.round(Math.sin(time*3));
 if(hat==='feather'){
  poly(c,[[-9,-7],[-6,-12],[2,-17],[6,-15],[9,-7]],ink);
  poly(c,[[-8,-7],[-5,-12],[2,-16],[5,-14],[8,-7]],green);
  line(c,-7,-8,7,-10,gold,2);
  poly(c,[[3,-10],[4,-16],[10,-20],[9,-15]],red);
  line(c,4,-12,9,-18,'#ff8961');
 }else if(hat==='fur'||hat==='bonnet'||hat==='fold'||hat==='curl'){
  const cap=hat==='bonnet'?'#e66091':hat==='fold'?'#4386bf':hat==='curl'?coat:red;
  const sign=hat==='curl'||key==='hermit'?-1:1;
  c.save();c.scale(sign,1);
  const tip=11+sway;
  poly(c,[[-9,-6],[-7,-13],[-2,-17],[4,-16],[tip,-11],[tip,-6],[5,-9],[7,-5]],ink);
  poly(c,[[-8,-7],[-6,-13],[-2,-16],[4,-15],[tip-1,-11],[tip-1,-8],[4,-11],[6,-6]],cap);
  line(c,-5,-13,0,-15,hat==='fold'?'#7bbde3':'#ff8a70',2);
  line(c,2,-12,5,-9,ink);
  tuft(c,tip,-7,3,hat==='curl'?gold:fur,cream);
  box(c,-9,-9,18,4,'#c3a591');box(c,-9,-9,18,2,edge);
  for(let j=-8;j<=7;j+=3)box(c,j,-8,2,2,edge);
  if(hat==='curl')bow(c,-6,-8,red);
  c.restore();
 }else if(hat==='spruce'){
  poly(c,[[-10,-6],[-5,-13],[-7,-13],[0,-21],[7,-13],[5,-13],[10,-6]],ink);
  poly(c,[[-8,-7],[-3,-14],[-5,-14],[0,-20],[5,-14],[3,-14],[8,-7]],green);
  line(c,-6,-10,4,-13,gold);box(c,-9,-8,18,3,red);
  for(const [x,y] of [[-3,-12],[2,-15],[4,-9]])box(c,x,y,2,2,'#ff7153');
  tuft(c,0,-20,2,gold,fur);
 }else if(hat==='watch'||hat==='knit'){
  c.save();c.translate(0,-2);
  const wool=hat==='watch'?'#242333':'#c23831';
  oval(c,0,-8,8,6,ink);oval(c,0,-8,7,5,wool);
  box(c,-9,-9,18,5,ink);box(c,-8,-8,16,3,wool);
  for(let x=-7;x<8;x+=3)box(c,x,-8,1,3,hat==='watch'?'#524861':'#f06c48');
  if(hat==='knit')tuft(c,1,-15,3,fur,cream);
  c.restore();
 }else if(hat==='bow'){
  line(c,0,-8,-3,-17,hair,4);line(c,-3,-17,1,-20,light,3);
  line(c,1,-20,4,-17,hair,2);bow(c,-1,-13,red);
 }
}

// Paint at the same head joint as the town rig. The far eye disappears in profile.
export function winterHead(c,h,d,key,time,singing,skin,hair,coat,mouth){
 const [light,iris,,edge,hat]=styles[key],s=turn(d),profile=d===2||d===6;
 const elf=['curl','spruce','fold','feather'].includes(hat);
 const big=key==='santa'||key==='yukon',greenFace=key==='hermit';
 const chin=big?6:5,width=big?8:7;
 c.save();c.translate(Math.round(h.x),Math.round(h.y));
 for(const k of [-1,1]){
  if(elf){
   poly(c,[[k*5,-2],[k*12,-6],[k*10,0],[k*5,3]],ink);
   poly(c,[[k*6,-1],[k*11,-5],[k*9,0],[k*6,2]],skin);
   box(c,k*9,0,2,2,gold);
  }
  if(['bob','bow','bonnet','curl'].includes(hat)){
   for(let i=0;i<3;i++)tuft(c,k*(7+i%2),-4+i*4,3,hair,light);
   if(hat==='bow'||hat==='curl')bow(c,k*8,5,red);
  }
 }
 oval(c,0,-3,width+1,9,ink);oval(c,0,-3,width,8,hair);
 if(back(d)){
  for(const k of [-1,1]){
   line(c,k*6,-5,k*5,1,light);line(c,k*3,-3,k*2,3,light);
  }
  if(key==='jovie')bow(c,0,3,red);
 }else{
  c.save();c.translate(s*(profile?3:1),0);
  const blush=greenFace?'#819134':key==='fir-elf'?'#b65a42':'#df775e';
  oval(c,0,-1,profile?5:width-1,chin+1,skin);
  box(c,-4,chin-1,8,1,greenFace?'#7c9939':big?'#b56648':'#c37959');
  for(const k of [-1,1]){
   if(profile&&k!==s)continue;
   const x=profile?s*2:k*3;
   const grouchy=greenFace||key==='harry',surprise=key==='marv'||key==='kevin';
   const y=surprise&&key!=='marv'?-4:-3;
   box(c,x-1,y,3,surprise?4:3,greenFace?'#fce574':fur);
   box(c,x+(s>0?0:-1),y,2,3,iris);box(c,x,y,1,3,ink);box(c,x,y,1,1,fur);
   line(c,x-2*k,y-(grouchy?0:2),x+2*k,y-(grouchy?2:1),big?light:hair,grouchy?2:1);
   if(['jovie','kate','holly'].includes(key))line(c,x-1,y-1,x+k*2,y-2,ink);
   box(c,x-1,1,3,1,blush);
   if(key==='santa'){
    line(c,x-2,0,x+2,0,gold);box(c,x-2,-2,1,2,gold);box(c,x+2,-2,1,2,gold);
    line(c,x-2,-2,x,-4,fur);
   }
  }
  if(big||key==='marv'){
   const beard=key==='santa'?fur:hair,depth=big?9:6;
   poly(c,[[-7,-1],[-3,2],[3,2],[7,-1],[6,6],[2,depth],[-3,depth-1],[-7,5]],ink);
   poly(c,[[-6,0],[-3,2],[3,2],[6,0],[5,6],[2,depth-1],[-3,depth-2],[-6,4]],beard);
   for(let i=-4;i<=4;i+=4)line(c,i,4,i+1,depth-3,key==='santa'?'#d8c6b4':light);
   if(big)for(const k of [-1,1]){
    oval(c,k*5,4,2,3,beard);oval(c,k*3,6,2,2,beard);
    line(c,0,1,k*5,3,light,3);
   }
  }
  const nose=profile?4*s:s;
  oval(c,nose,0,big?3:1,big?2:1,blush);box(c,nose-1,-1,2,1,greenFace?'#c5d957':'#ffd19d');
  if(key==='santa'){
   for(const k of [-1,1]){
    oval(c,k*4,6,2,2,'#ded3bb');oval(c,k*4,5,2,2,fur);
    line(c,k,3,k*4,5,'#d3b58e');
   }
   oval(c,0,7,3,2,fur);box(c,-1,8,2,1,'#e4cdb6');
  }
  if(greenFace){
   line(c,-5,1,-1,3,ink);line(c,-1,3,5,0,ink);box(c,3,0,3,1,ink);
  }else if(mouth||singing&&Math.sin(time*(key==='buddy'?8:6))>-.18||key==='kevin'){
   oval(c,0,3,2,1,'#672c38');box(c,-1,4,2,1,'#d76860');
  }else if(key==='buddy'||key==='jovie'||big){
   box(c,-3,2,6,2,'#752f3b');box(c,-2,2,4,1,fur);
  }else{
   box(c,-2,3,4,1,'#703537');box(c,2,key==='harry'?4:2,1,1,'#703537');
   if(key==='harry')box(c,1,3,1,1,gold);
  }
  c.restore();
 }

 if(['curls','bob','feather','curl'].includes(hat)){
  for(let j=-2;j<=2;j++)tuft(c,j*3,(hat==='curls'?-11:-8)-Math.round(Math.cos(j)*2),hat==='curls'?4:3,hair,light);
  if(hat==='curls')for(const k of [-1,1])tuft(c,k*8,-6,3,hair,light);
 }else if(hat==='fringe'||hat==='fold'||hat==='bow'){
  poly(c,[[-7,-3],[-8,-9],[-4,-13],[1,-13],[6,-11],[8,-5],[5,-7],[6,-4],[2,-7],[-3,-5],[-4,-7]],hair);
  line(c,-5,-9,1,-12,light,2);line(c,-2,-6,4,-9,light);
 }
 winterHat(c,key,hat,coat,edge,hair,light,time);
 c.restore();
}

// A fitted waist, flared hem and contrasting lining are projected between
// the moving chest and pelvis. Leave hands and tools on their own layers.
export function winterCoat(c,p,d,key,coat){
 const [,,lapel,edge]=styles[key],s=turn(d);
 const broad=['santa','yukon','marv','harry'].includes(key);
 const skirt=['jovie','holly','kate','buddy','hermit'].includes(key);
 const w=Math.max(4,Math.round(Math.abs(p.shoulderL.x-p.shoulderR.x)*.52))+(broad?3:0);
 const length=Math.round(p.pelvis.y-p.chest.y),hem=length+(skirt?7:broad?5:3),flare=skirt?3:1;
 c.save();c.translate(Math.round(p.chest.x),Math.round(p.chest.y));
 poly(c,[[-w-1,-3],[w+1,-3],[w+flare,hem-1],[w,hem+1],[-w,hem+1],[-w-flare,hem-1]],ink);
 poly(c,[[-w,-3],[w,-3],[w+flare-1,hem-1],[w-1,hem],[-w+1,hem],[-w-flare+1,hem-1]],coat);
 line(c,-w,-1,-w-flare+1,hem-1,lapel,2);
 const seam=s*Math.round(w*.6);
 if(key==='kevin'){
  for(const y of [2,hem-2]){
   box(c,-w,y,w*2+1,1,edge);
   for(let i=-w+1;i<w;i+=4)box(c,i,y-1,2,3,fur);
  }
 }else if(key==='marv'||key==='kate'||key==='harry'){
  for(const k of [-1,1])line(c,k*w,-3,seam,6,lapel,3);
  for(let i=0;i<2;i++)box(c,seam-2+i*4,length,2,2,edge);
 }else{
  box(c,-w-flare+1,hem-2,w*2+flare*2-1,2,edge);
  if(!back(d))line(c,seam,0,seam,hem-2,edge,key==='santa'?3:1);
  box(c,-w,length-2,w*2+1,3,ink);
  if(!back(d)){
   box(c,seam-2,length-2,5,3,gold);box(c,seam-1,length-1,3,1,ink);
  }
 }
 if(key==='hermit'||key==='santa'||key==='buddy'){
  for(let k=-w;k<=w;k+=3)box(c,k,hem-2,2,3,fur);
 }
 if(key==='ribbon-elf'){
  box(c,-4,1,9,8,'#9a5939');box(c,-3,4,7,4,'#ca905f');
  box(c,-2,3,1,3,ink);box(c,1,2,2,4,gold);
 }
 for(const k of [-1,1]){
  line(c,k*(w+1),-3,seam,1,ink,4);
  line(c,k*(w+1),-3,seam,1,edge,3);
 }
 if(['kate','marv','yukon','harry','holly'].includes(key)){
  const end=(s||1)*(w-1);
  const scarf=key==='harry'?'#5d5972':key==='marv'?'#ce7437':red;
  line(c,0,0,-end,hem-1,scarf,4);
  for(let i=0;i<3;i++)box(c,-end-1+i*Math.sign(end),hem-2-i*2,3,1,edge);
  box(c,-w,-3,w*2,3,scarf);
 }else if(!back(d)&&['jovie','hermey','fir-elf'].includes(key))bow(c,seam,0,red);
 c.restore();
}

