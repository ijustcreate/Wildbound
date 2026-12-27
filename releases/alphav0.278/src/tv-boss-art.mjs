import {ATTACKS,bossPosition,beamLanes} from './tv-bosses.mjs';

// Parts use a two-unit grid. Art is painted at the feet, mirrored as a unit,
// with independent pivots for the fists, moth wings and forge hammers.
const ink='#191929',white='#fff2bf',gold='#ffc351',copper='#bd5934';
const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const parts=new Map();
function tile(c,rows,palette,x,y){
 let surface=parts.get(rows);
 if(!surface){
  surface=document.createElement('canvas');surface.width=Math.max(...rows.map(s=>s.length));surface.height=rows.length;
  const g=surface.getContext('2d');
  rows.forEach((row,j)=>[...row].forEach((p,i)=>{if(palette[p])box(g,palette[p],i,j,1,1);}));
  parts.set(rows,surface);
 }
 c.drawImage(surface,x,y);
}
const stone={k:ink,d:'#28323b',s:'#3d5150',h:'#728477',i:'#adb585',g:'#396242',m:'#71a43d',l:'#c5d658',y:gold,w:white};
const mask=[
 '.......kkk.......kkk',
 '.....kkmlmkk...kkmmgkk',
 '...kkllmlmmmkkkmlmmggk',
 '..klmmmgmmmlmmlmmgmgggk',
 '.kmmggghhggmmmgghhggsggk',
 'kgghhhiihhhggghhihhhsshgk',
 'kshhhsssshhsshhssssshhssk',
 'kdssskkkssshhssskkkssdsdk',
 '.kddskyykkdssdkkyyksddsk',
 '.kgdskwwwykkkkkywwksddgk',
 '..kgdskkkkshhsskkksdggk',
 '..kgshhhdshihhsdhhhsgdk',
 '...kdsssdshhhhsdsssdk',
 '....kkdskkkkkkkksdkk',
 '.....kdkikikikikdkk',
 '......kkdkdkdkdkk',
 '........kkkkkkk'];
const boulder=[
 '...kkkkkk','..klmmgggk','.kmggghhssk','kgghhiihhssk','kdshhssshhsk',
 'kdssdkksssdk','.kddshhdsdk','.khhhssshhk','khiihkhihhsk','kshhskshhssk','kddsdkdssddk','.kkkkkkkkkk'];
const moon={k:ink,d:'#312756',p:'#583d87',v:'#8657ac',l:'#d59bed',b:'#375594',t:'#398fa9',m:'#72e4da',w:'#ffefbf',y:gold};
const wing=[
 '................kkk','.............kkkmmk','..........kkkmmmtk','........kkmmttbbbk',
 '......kkmttbbpppdk','....kkmttbppllppk','...kmtbbpplwwylpk','..kmtbppylwkkwypk',
 '.kmtbpplwkkmmkwpk','.ktbpplywkmwwkypk','ktbpppplwkyykypk','kbbpppvvlywwypdk',
 'kdpplvvvppppvdk','kdpvvppdkkddkk','kdpvppdk..kk','.kdpddk','..kkk'];
const body=[
 'k...........k','kwk.......kwk','kwwk.kkk.kwwk','.kwwklylkwwk',
 '..kkpdydpkk','..kddpkpddk','..kwmkkkmwk','..kdmmkmmdk',
 '...kddyddk','..kkpkkkpkk','.kwyvvdvvywk','kypplvmvlppyk',
 'kddkpmwmpkddk','.kk.kvmvk.kk','....kpypk','....kdddk','...kywwwyk',
 '...kppdppk','..kvpkdkpvk','..kdkdkdkdk','..kkk...kkk'];
const forge={k:ink,d:'#382438',s:'#643344',r:'#a54930',o:'#ed7335',y:gold,w:white,h:'#887370',i:'#d8b58b'};
const helm=[
 '.........kkk','.......kkoyokk','.....kkkorryrkkk','...kkhhiihhhhiihhkk',
 '..khhhhosssysssohhhk','.kihhssdrrywyrdsshhik','.khssddsskoyokssddshk',
 'kwwyyyyyyykkyyyyyyywwk','kyorrssrrrhhrrrssrroyk','.kskkkkrsshhssrkkkksk',
 '.kdkwwykkshhskkywwkdk','..kskoywwkhhkwyyooksk','..kdskkkkshhskkkksdk',
 '...ksrrshhiihhsrrsk','...khyskddddddksyhk','....kyskoyoyokssyk','....kkhkoyoyoyokhkk',
 '.....kskoyoyoksk','......kkrrrrkkk','........kkkkk'];
const mallet=[
 '..kkkkkkkkkk','..kiihhhhhhk','.kwwyyyyyyyok','.khrssddssrhk','.khsdkoykdsshk',
 '.khsskwwksshk','.khrssyyssrhk','.kyyyyyyyyyok','..khhhhhhssk','...kkkkkkkk'];
function rootmaw(c,e,t,w,s){
 const swing=Math.sin(t*6),lift=Math.round(w*7-s*3);
 for(const d of [-1,1]){
  const x=d*8;
  box(c,ink,x-5,-8,10,8);box(c,stone.s,x-4,-7,8,6);
  for(let j=0;j<3;j++)box(c,stone.i,x-4+j*3,-3,2,2);
  box(c,ink,d*11-4,-19,9,12);
 }
 box(c,ink,-11,-22,22,17);box(c,stone.s,-9,-20,18,14);
 const y=Math.round(Math.sin(t*4)-w*2+s*2);
 for(const d of [-1,1]){
  c.save();c.scale(d,1);
  for(let j=0;j<8;j++){
   box(c,ink,6+j,-24-j+y,4,6);box(c,stone.g,7+j,-23-j+y,2,5);
   if(j===4||j===7)box(c,stone.l,7+j,-25-j+y,2,3);
  }
  tile(c,boulder,stone,10,-16-lift+Math.round(d*swing));
  if(e.stage>=2)box(c,e.stage===3?'#ff8842':gold,12,-9-lift+Math.round(d*swing),8,1);
  c.restore();
 }
 tile(c,mask,stone,-12,-28+y);
 const gem=e.stage===3?'#ff663b':e.stage===2?gold:'#99f6a6';
 for(let j=-3;j<=3;j++)box(c,gem,-3+Math.abs(j),-9+j,7-2*Math.abs(j),1);
 box(c,white,-1,-11,2,3);
 if(e.stage===3)for(const d of [-1,1])for(let j=0;j<4;j++)box(c,gold,d*(4+j),-23+y-j,1,2);
}
function vesper(c,e,t,w,s){
 const beat=Math.sin(t*(7+e.stage)),dive=e.attack?.kind==='dive'&&s>0;
 c.translate(0,-14);if(dive)c.rotate(.62);
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  c.save();c.translate(3,-1);c.rotate(.72+beat*.22);
  c.scale(.65+e.stage*.07,.69);tile(c,wing,moon,0,-8);c.restore();
  c.save();c.translate(3,-2);c.rotate(-.18+beat*.34-w*.26+(dive?.93:0));
  c.scale(.80+e.stage*.19+beat*.12,1);tile(c,wing,moon,-1,-15);
  if(e.stage>=2)for(let j=0;j<3;j++)box(c,e.stage===3?'#ff98bb':white,7+j*3,-10-j,2,2);
  c.restore();
  c.save();c.translate(2,5);c.rotate(side*.16*beat-.13);
  box(c,ink,-2,0,4,9);box(c,moon.p,-1,0,2,7);
  box(c,moon.l,-1,4,2,1);box(c,gold,-1,6,2,1);
  box(c,ink,0,8,3,2);c.restore();
  c.save();c.translate(5,-2);c.rotate(.25+w*1.25-s*.6);
  box(c,ink,-1,0,4,9);box(c,moon.v,0,0,2,6);
  box(c,gold,0,4,2,1);box(c,moon.m,0,6,2,2);c.restore();
  c.restore();
 }
 const y=Math.round(-17+Math.sin(t*4));
 box(c,gold,-5,y,11,1);box(c,gold,-5,y+2,11,1);for(const d of [-1,1])box(c,white,d*6,y+1,1,1);
 box(c,white,-4,y,5,1);
 tile(c,body,moon,-6,-12);
 if(e.stage===3)for(let i=0;i<6;i++){
  const a=i*Math.PI/3+t*2;
  box(c,white,Math.cos(a)*12,Math.sin(a)*10,2,2);
 }
}
function kiln(c,e,t,w,s){
 const rise=Math.round(Math.sin(t*4)*1.5-w*2);
 for(let i=-7;i<=7;i++){
  const height=Math.round(5+Math.cos(i*3+t*11)*2+e.stage);
  box(c,copper,i,-height-3,1,height);box(c,gold,i,-height-4,1,height-3);
  box(c,i%2?gold:copper,i,-27+rise-height*.65,1,height);
 }
 for(const d of [-1,1]){
  c.save();c.scale(d,1);
  for(let j=0;j<9;j++){
   box(c,ink,8+j,-22-j+rise,4,6);
   box(c,forge.i,9+j,-21-j+rise,2,3);
   box(c,gold,9+j,-21-j+rise,1,2);
  }
  for(let j=0;j<e.stage-1;j++){
   const y=-24-j*5+rise;
   box(c,ink,12+j*2,y,7,5);box(c,forge.o,13+j*2,y+1,5,3);
   box(c,white,13+j*2,y+1,3,1);
  }
  const lift=Math.round(w*11-s*4+Math.sin(t*5+d));
  for(let j=0;j<5;j++)box(c,j%2?forge.h:ink,8+j*2,-15-j*lift/5,3,4);
  tile(c,mallet,forge,11,-16-lift);
  c.restore();
 }
 tile(c,helm,forge,-11,-26+rise);
 if(e.stage>=2)for(let j=0;j<5;j++)box(c,e.stage===3?white:gold,-4+j*2,-11+rise,1,3+Math.round(w*2));
}
export function drawBoss(c,e,time){
 const t=e.age??time,f=Math.min(1,e.timer/e.duration),w=e.state==='warn'?f:0;
 const strike=e.state==='strike'?Math.sin(f*Math.PI):0;
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(e.x),Math.round(e.y));
 if(e.state==='enter')c.globalAlpha*=.2+.8*f;
 if(!e.alive){c.globalAlpha*=1-e.deathAge/.4;c.translate(0,e.deathAge*60);}
 if(e.hit>.08)c.translate(Math.sin(e.hit*110)*3,0);
 c.scale((e.face||1)*2,2);
 if(e.boss.id==='rootmaw')rootmaw(c,e,t,w,strike);
 else if(e.boss.id==='vesper')vesper(c,e,t,w,strike);
 else kiln(c,e,t,w,strike);
 if(e.state==='shift'||e.state==='enter'||!e.alive){
  const r=!e.alive?e.deathAge*92:e.state==='shift'?f*29:(1-f)*28;
  for(let i=0;i<18;i++){
   const a=i*Math.PI/9+t*3;
   box(c,i%2?white:e.boss.color,Math.cos(a)*r,Math.sin(a)*r-15,2,2);
  }
 }
 c.restore();
}
function line(c,x,y,u,v){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
export function drawBossAttack(c,e){
 const a=e.attack;if(!a)return;
 const t=Math.min(1,e.timer/e.duration),warn=e.state==='warn',color=e.boss.color;
 c.save();c.lineWidth=2;c.strokeStyle=color;
 if(warn){
  c.setLineDash([6,5]);c.lineDashOffset=-t*18;
  if(a.arc!==undefined){
   c.beginPath();
   for(let j=0;j<=18;j++){const p=bossPosition(a,j/18);c.lineTo(p.x,p.y-e.h/2);}
   c.stroke();
  }
  if(a.angles)for(const angle of a.angles)line(c,e.x,e.y-27,e.x+Math.cos(angle)*140,e.y-27+Math.sin(angle)*140);
  if(a.kind==='pound'||a.kind==='bound'){
   const x=a.kind==='bound'?a.tx:a.x;
   line(c,x-300,430,x+300,430);
  }
 }
 if(a.columns)for(const x of a.columns){
  const y=a.ty;
  if(!warn)for(let j=-4;j<=4;j++){
   const drift=j*9*t;
   box(c,j%2?white:color,x+drift,y-4-(44-j*j*2)*4*t*(1-t),3,4);
  }
  if(warn){
   box(c,'#20162f9c',x-20,y-66,40,66);
   box(c,color,x-20,y-5,40,4);box(c,white,x-20*t,y-9,40*t,3);
   line(c,x,y-95,x,y-12);
   for(const d of [-1,1]){
    box(c,ink,x+19*d-2,y-69,5,69);box(c,color,x+19*d-1,y-68,3,67);
    for(let j=0;j<5;j++)box(c,white,x+d*(5-j),y-81+j+Math.round(3*t),3,3);
   }
   if(a.kind==='hammer'){c.save();c.translate(x,y-114+58*t**4);c.scale(2,2);tile(c,mallet,forge,-7,0);c.restore();}
  }else if(a.kind==='hammer'){
   box(c,copper,x-15,y-66,30,66);box(c,gold,x-9,y-63,18,62);
   c.save();c.translate(x,y-39);c.scale(3,3);tile(c,mallet,forge,-7,0);c.restore();
  }else{
   for(let j=0;j<13;j++){
    const w=17-j+Math.round(2*Math.sin(t*6+j*.5));
    box(c,stone.g,x-w,y-5-j*5,w*2,5);box(c,stone.l,x-w+3,y-5-j*5,w,4);
    box(c,white,x-w+3,y-5-j*5,2,3);
   }
  }
 }
 for(const [x,y,width]of beamLanes(a,warn?0:t)){
  if(warn){line(c,x,y,x+width,y);if(a.kind==='forge')line(c,x+width/2,y,a.tx,y);}
  else{box(c,copper,x,y-8,width,16);box(c,gold,x,y-5,width,10);box(c,white,x,y-2,width,4);}
 }
 c.restore();
}
export function drawBossHud(c,e,x,left,right){
 c.save();c.textAlign='left';c.font='bold 13px system-ui';
 const arrow=e.x<left?'◀ ':e.x>right?'▶ ':'';
 c.fillStyle=e.boss.color;c.fillText(arrow+e.boss.name.toUpperCase()+'   ·   '+['I','II','III'][e.stage-1],x,16,276);
 box(c,ink,x,21,272,9);box(c,e.boss.color,x+1,22,270*e.hp/e.maxHp,7);
 for(const n of [1,2])box(c,ink,x+n*90,21,2,9);
 c.font='12px system-ui';c.fillStyle=white;
 const label=e.attack?ATTACKS[e.attack.kind][0]:e.state==='shift'?'Phase change':e.state==='enter'?'Guardian arriving':e.boss.tip;
 c.fillText(label,x,46,270);c.restore();
}
export function drawBossPreview(c,boss,center,time){
 c.save();c.translate(center-385,274);c.scale(1.45,1.45);
 drawBoss(c,{x:0,y:0,boss,state:'rest',stage:1,timer:0,duration:1,alive:true},time);c.restore();
 c.save();c.textAlign='center';c.fillStyle=boss.color;c.font='bold 15px Georgia';
 c.fillText(boss.name,center-385,302,150);c.fillText('GUARDIAN',center+385,238);
 c.fillStyle=white;c.font='13px system-ui';
 boss.tip.split('. ').forEach((line,i)=>c.fillText(line,center+385,264+18*i,146));c.restore();
}
