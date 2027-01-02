import {sword,swordPalette,drawnSword} from './excalibur-art.mjs';
import {FERN_GLADE,SUNSTONE} from './fern-glade.mjs';
import {excaliburAway,sunstoneMotion} from './excalibur.mjs';
import {drawJungleFern} from './fern-art.mjs';

const banks=[[-80,-76,6],[-54,-83,3],[-40,-74,1],[22,-50,4],[32,-39,0],
 [-106,28,4],[-96,38,5],[-76,51,2],[40,47,7],[31,55,2],[-52,76,1]];
const blooms=['#ffce59','#fff1bf','#e47754','#a6dbef'];
function box(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(x,y,w,h);
}

export function drawFernGladeGround(c,time){
 c.save();c.translate(FERN_GLADE.x,FERN_GLADE.y);
 // Broken, grass-grown tread from the northern landing down to the road.
 const opacity=c.globalAlpha;
 for(let y=-135;y<102;y+=3){
  const x=Math.round(-15+6*Math.sin(y/26)-5*Math.cos(y/17));
  const w=9+Math.round(3*Math.sin(y*.41)+2*Math.sin(y*.83));
  c.globalAlpha=opacity*Math.min(1,(y+135)/47,(102-y)/24);
  box(c,x-w,y,w*2,3,'#c6a86a43');
  const dx=((y+135)*17)%19-10;
  box(c,x+dx,y,3+Math.abs(dx%4),2,'#dfc78667');
  if(y%4===0)box(c,x+w+2,y,3,2,'#d5be796a');
 }
 c.globalAlpha=opacity;
 // Small pieces of the same lichen-covered stone scattered into the tread.
 for(const [x,y] of [[-76,8],[-72,12],[-39,21],[-35,20],[-62,-3],[-29,28],[-84,16]]){
  box(c,x-1,y,5,2,'#39482d');box(c,x,y-1,3,2,'#737759');box(c,x,y-1,2,1,'#a8a27b');
 }
 for(const [x,y,seed] of banks){
  drawJungleFern(c,{x,y,seed},time);
  for(let i=0;i<5;i++){
   const dx=x+(seed*13+i*7)%32-16,dy=y+(seed*5+i*13)%19-6;
   box(c,dx,dy,1,5,'#405932');box(c,dx-2,dy+2,2,1,'#b3bd56');
   box(c,dx-2,dy-1,4,2,blooms[(seed+i)%4]);box(c,dx-1,dy-2,2,2,'#fff8ca');
  }
 }
 c.restore();
}


const palette={...swordPalette,s:'#414840',d:'#545a52',m:'#75776a',l:'#999884',h:'#c5b899',
 v:'#45572f',g:'#718640',p:'#a1ac57'};
// One world pixel per cell. The crack sits on the upper plane, above the contact shadow.
const stone=[
 '..........kkkkkkkkk...........',
 '.......kkkhhllllllhkkk........',
 '.....kkhppplllmlllhhhmkk......',
 '....khppgglllmddmlhlllmmk.....',
 '...kpgvglhmmddksddmllllmdk....',
 '...kggllhlllmmddllhhllmmdk....',
 '..kvvmlhhllmhllmlllmhmmdsdk...',
 '..kvmmlmmhhllllmmmmmdmdssdk...',
 '.ksgmmdmmmmmmmdddddsddsssdk...',
 '.ksgmdsddmmdddddsssdsssvggk...',
 '.ksvddssddddddssssdssvvgpgk...',
 '..ksssssddssssdsssssksvgvsk...',
 '...kkvsskssssssskkkkkksskk....',
 '.....kkkkkkkkkkk......kk......'
];

const skull=[
 '..kkk...',
 '.khhlk..',
 'khhhllk.',
 'klklkkk.',
 '.kkhlsk.',
 '..klmk..',
 '..ksk...'
];
function stamp(c,rows,x,y){
 for(const [j,row] of rows.entries())for(let i=0;i<row.length;){
  const start=i,color=palette[row[i++]];
  while(row[i]===row[start])i++;
  if(color)box(c,x+start,y+j,i-start,1,color);
 }
}
function drawBlade(c,tilt,lift){
 // Shift whole pixel rows around the buried tip to preserve the pixel grid.
 if(!tilt)return stamp(c,lift?drawnSword:sword,-6,-25-lift);
 for(const [i,row] of sword.entries())stamp(c,[row],-6+Math.round(tilt*(19-i)/19),i-25);
}

function gladeBurst(c,age,returning){
 const phase=age/.85;
 c.save();
 if(!returning&&age<.55){
  const lift=Math.round(3+17*(1-(1-age/.55)**3));
  c.globalAlpha=Math.min(1,(.55-age)/.24);
  const light=c.createRadialGradient(0,-14-lift,0,0,-14-lift,17);
  light.addColorStop(0,'#fff4afb0');light.addColorStop(1,'#ffe09b00');
  box(c,-17,-31-lift,34,34,light);
  drawBlade(c,0,lift);
 }
 c.globalAlpha=1-phase;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,r=4+(returning?1-phase:Math.sqrt(phase))*17;
  const x=Math.round(Math.cos(a)*r),y=Math.round(-7+Math.sin(a)*r*.45-phase*(i%3+1)*(returning?5:18));
  const color=i%2?palette.y:palette.i;
  box(c,x,y,1,1,color);
  if(phase<.45&&i%3===0){
   box(c,x-1,y,3,1,color);box(c,x,y-1,1,3,color);
  }
 }
 c.restore();
}

export function drawSunstone(c,time,g){
 // The static overview has no party and must not bake a sword into its cache.
 const away=!g||excaliburAway(g),motion=g&&sunstoneMotion(g.trainTest);
 c.save();c.translate(SUNSTONE.x,SUNSTONE.y);
 box(c,-16,-2,32,4,'#20331f77');
 box(c,-14,2,28,2,'#1b2c2080');box(c,-9,4,18,1,'#23342066');
 stamp(c,stone,-14,-10);
 const age=motion?.age||0;
 if(away){
  box(c,-3,-7,7,1,palette.k);box(c,-1,-6,3,1,palette.s);
  box(c,-2,-5,5,1,palette.h);
 }else{
  const tilt=motion?.kind==='tug'?Math.sin(age*32)*2.4*Math.max(0,1-age/.52):0;
  const lift=motion?.kind==='return'?Math.round(12*Math.max(0,1-age/.22)**2):0;
  drawBlade(c,tilt,lift);
 }
 stamp(c,skull,-12,0);
 for(const [x,y] of [[-15,2],[-5,5],[8,4],[13,2],[16,-2]]){
  box(c,x-2,y-1,5,2,'#405631');box(c,x-1,y-3,1,3,'#799343');
  box(c,x+1,y-2,2,2,'#5f803c');box(c,x+2,y-3,1,1,'#a2ae55');
 }
 if(motion&&motion.kind!=='tug')gladeBurst(c,age,motion.kind==='return');
 if(away){c.restore();return;}
 const pulse=Math.sin(time*2);
 const glow=c.createRadialGradient(0,-10,0,0,-10,12+pulse);
 glow.addColorStop(0,'#ffe67285');glow.addColorStop(1,'#ffb33800');
 box(c,-14,-24,28,28,glow);
 for(let i=0;i<3;i++){
  const phase=(time*.43+i/3)%1;
  c.globalAlpha=Math.sin(phase*Math.PI);
  const x=Math.round(Math.sin(i*5+phase*3)*8),y=-5-Math.round(phase*19);
  box(c,x,y,1,1,palette.w);
  if(phase>.4&&phase<.53){
   box(c,x-1,y,3,1,palette.w);box(c,x,y-1,1,3,palette.w);
  }
 }
 c.restore();
}
