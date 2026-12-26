// Two arena units per texel. Body parts share the physics foot pivot.
const colors={
 k:'#1b1c2a',s:'#42304b',p:'#724482',v:'#b565c5',l:'#eda3e5',w:'#fff4c8',
 b:'#713b32',r:'#be5838',o:'#ed8b3e',y:'#ffcf62',a:'#ffe597',
 g:'#21424b',t:'#267277',u:'#47bdac',m:'#a2f7d1',d:'#41475a',h:'#798995',i:'#b9cfc5'
};
const parts=new Map();
function stamp(c,rows,x,y){
 let image=parts.get(rows);
 if(!image){
  image=document.createElement('canvas');image.width=Math.max(...rows.map(s=>s.length));image.height=rows.length;
  const ink=image.getContext('2d');
  rows.forEach((row,j)=>[...row].forEach((p,i)=>{if(colors[p]){ink.fillStyle=colors[p];ink.fillRect(i,j,1,1);}}));
  parts.set(rows,image);
 }
 c.drawImage(image,Math.round(x),Math.round(y));
}
const helm=[
 '........kkk','.......kguk','......kgmk','.....kkkkkk','...kkyooyorkk',
 '..kyaoyororbok','.kyaoyororobrbk','.kyoyorororbrbk',
 'kwwwyyyyyyyyyook','kiihhhhhhhhhhhdk','.kkkkkkkkkkkkkk'];
const cuirass=[
 '...kkkkkkkkk','..khdggggggdk','.khdgkkakkakk','.kidgkkwkkwkk',
 '..khdggggggdk','..kkyoyyyyokk','..krbbrrrbbk','...kkkkkkkk'];
const shield=['.kkkkk','kiihhdk','kiyyodk','khyaydk','kdoyrdk','.kdhdk','..kkk'];
const shoe=['.kkkk','kdhhhk','kkkkkk'];
const cap=[
 '......kkkkk','....kkllvvvkk','...klwwvvkvvpk','..klwwvvkakvppk',
 '.klvvvppvkvvppsk','.kvvappppvpppssk','kvvpppppppppssssk',
 'ksskkkkkkkkkkkkssk','.kkmuuummuuummukk','...kkkkkkkkkkkk'];
const stalk=[
 '..kkkkkkkk','.kppssggggk','.kpsgkmkkmk','.ksggkwkkwk',
 'kpuuugggggk','.kmummummuk','..kpssssppk','...kkkkkkk'];
const moth=[
 '..k......k','..kyk..kyk','...kgkkgk','..kgummugk',
 '..kgkkgkkk','..ktkwgkwk','..kguuutgk','...kyyyyk',
 '...koawk','...kyayk','....kok','....kkk'];
const mothWing=[
 'kkkkk','kmmuukk','kmuutttkk','.kuttguyuk','.ktggkyytuk',
 '..kgutuutuk','...kuttgtk','....kgggk','.....kkk'];
const thorn=[
 '.........kk','.......kkok','....kkkork','..kkyoorkkk','.kyarrbkkwwk',
 'kyorbrrkkwkk','krrbkkbbrrrk','.kbk..koyyk','..k....krk','........k'];
const blade=['.......kk','.....kkmk','...kkmuk','..kmuutk','.kmuutk','kuutgk','ktggk','kk'];
const leaf=['....kk','..kkmk','.kumk','kutk','kgk'];
function wings(c,e,phase,mothType){
 const fold=Math.sin(phase),wing=mothType?mothWing:blade;
 for(const side of [-1,1]){
  c.save();c.translate(side*(mothType?2:1),mothType?-9:-7);
  c.scale(side,1);
  if(mothType){
   c.rotate(fold*.52-.2);stamp(c,wing,-1,-6);
   c.rotate(.84);c.scale(.66,.7);stamp(c,wing,0,-4);
  }else{
   c.rotate(fold*.72-.38+(side===1?-.55:0));stamp(c,wing,0,-7);
  }
  c.restore();
 }
}
export function drawCanopyCreature(c,e,time){
 const knight=e.kind==='vaultnut',caster=e.kind==='sporecap',mothType=e.kind==='lanternwing';
 if(!knight&&!caster&&!mothType&&e.kind!=='thornwing')return false;
 const phase=time*(mothType?17:29),step=Math.sin((e.stride||0)*.22);
 const wind=e.windup?e.windup.age/e.windup.duration:0;
 const dead=e.alive===false?Math.min(1,e.deathAge/.4):0;
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(e.x),Math.round(e.y+e.emerging*56-dead*(1-dead)*60));
 c.scale(e.face*2,2);c.globalAlpha*=1-dead;
 if(dead)c.rotate(-dead*2.6);
 if(e.hit>.15)c.translate(-1,1);
 if(knight||caster){
  const air=e.leap!=null;
  for(const side of [-1,1]){
   const lift=air?2:Math.max(0,side*step)*1.5;
   stamp(c,shoe,side*3-3+side*Math.cos((e.stride||0)*.22)*1.6,-3-lift);
  }
  const landing=knight&&e.rest>0?Math.max(0,(e.rest-.64)*12):0;
  const bob=air?-1:wind*2+landing-Math.abs(step);
  if(knight){
   stamp(c,cuirass,-7,-10+bob);
   stamp(c,helm,-8,-19+bob+(air?-1:0));
   stamp(c,shield,wind?Math.round(-7+wind*8):-7,-9+bob-(air?2:0));
  }else{
   const cast=e.cast?e.cast.time/.85:0;
   stamp(c,stalk,-6,-10+bob);
   stamp(c,cap,-9,-18+bob+Math.sin(time*4)*.65-cast);
   if(cast){c.fillStyle=colors.l;c.fillRect(6,-10,2,2);c.fillStyle=colors.w;c.fillRect(7,-11,1,2);}
   for(let j=0;j<3;j++){
    const t=(time*1.2+j/3)%1;
    c.fillStyle=colors.m;c.fillRect(Math.round(-6+6*j+2*Math.sin(t*6)),Math.round(-13-t*10),1,1);
   }
  }
 }else{
  c.translate(0,mothType?-1:-2);
  if(e.swoop?.time>.55)c.rotate(.44);
  wings(c,e,phase,mothType);
  stamp(c,mothType?moth:thorn,-6,mothType?-12:-10);
  if(mothType&&e.volley){
   const size=1+Math.floor(e.volley.age*3);
   c.fillStyle=colors.y;c.fillRect(-size,-4-size,size*2,size*2);
   c.fillStyle=colors.w;c.fillRect(-1,-5,2,2);
  }
 }
 c.restore();return true;
}

// Keep the player's editable cap and shell rigs, adding secondary movement.
export function drawArenaAccents(c,e,time){
 if(e.emerging>0||!e.alive||!['mossback','bramblecap'].includes(e.kind))return;
 c.save();c.translate(Math.round(e.x),Math.round(e.y));c.scale(e.face*2,2);
 if(e.kind==='mossback'&&!e.shell&&!e.champion&&!(e.retractTime>0)){
  c.save();c.translate(-3,-13);c.rotate(-.4+Math.sin(time*5)*.2);
  stamp(c,leaf,-1,-4);c.restore();
 }
 if(e.shellSpeed||e.rush>0){
  for(let j=0;j<3;j++){
   c.fillStyle=j===1?colors.y:colors.w;
   c.fillRect(-13-Math.floor((time*34+j*3)%6),-2-j*3,4+j,1);
  }
 }else if(e.kind==='bramblecap'){
  c.save();c.translate(-2,-16-Math.round(Math.abs(Math.sin((e.stride||0)*.2))));
  c.rotate(Math.sin(time*6)*.25-.3);stamp(c,leaf,-1,-4);
  c.scale(-1,1);stamp(c,leaf,-2,-3);c.restore();
 }
 c.restore();
}
export function drawCanopyShot(c,s){
 const spark=s.kind==='spark';
 c.save();c.translate(Math.round(s.x),Math.round(s.y));c.scale(Math.sign(s.vx)||1,1);
 const rim=s.friendly?colors.u:colors.o,core=s.friendly?colors.m:colors.y;
 if(spark){
  c.rotate(Math.atan2(s.vy,Math.abs(s.vx)));
  for(let j=1;j<=3;j++){c.fillStyle=rim;c.fillRect(-5-j*5,-3+j,5-j,5-j);}
  c.fillStyle=colors.k;c.fillRect(-7,-5,14,10);c.fillRect(-5,-7,10,14);
  c.fillStyle=rim;c.fillRect(-5,-5,10,10);c.fillStyle=core;c.fillRect(-3,-6,6,12);
  c.fillStyle=colors.w;c.fillRect(-4,-1,8,2);c.fillRect(-1,-4,2,8);
 }else{
  for(let j=0;j<4;j++){
   const h=16-4*j+Math.round(Math.sin(s.age*36+j)*2);
   c.fillStyle=colors.k;c.fillRect(-j*5,6-h,7,h);
   c.fillStyle=rim;c.fillRect(1-j*5,8-h,4,h-3);
   c.fillStyle=core;c.fillRect(1-j*5,7-h,4,3);
  }
 }
 c.restore();
}
