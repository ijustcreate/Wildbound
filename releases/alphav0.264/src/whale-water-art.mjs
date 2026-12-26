import {r,line,oval,poly,contour,whaleWaterClip} from './whale-scene-art.mjs';
import {whaleFish,whaleInflow,withWhaleBoat} from './whale-fluid.mjs';

let waterFrames;
const reflectionSprites=new Map();
function reflectionSprite(warm){
 if(reflectionSprites.has(warm))return reflectionSprites.get(warm);
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=48;
 const c=canvas.getContext('2d'),image=c.createImageData(96,48),d=image.data;
 for(let y=0;y<48;y++)for(let x=0;x<96;x++){
  const dx=(x-48)/(40-y*.35),dy=(y-21)/25;
  const wave=Math.sin(y*1.7+x*.08)+Math.sin(y*.7-x*.11)*.6;
  const fall=Math.max(0,1-dx*dx-dy*dy),level=Math.min(3,Math.floor(fall*Math.max(0,wave+.65)*2));
  if(!level)continue;
  const col=warm?[[115,105,64],[161,128,68],[207,165,82],[234,198,116]][level]:[[49,103,106],[70,133,127],[99,167,150],[146,195,168]][level];
  const n=(y*96+x)*4;d[n]=col[0];d[n+1]=col[1];d[n+2]=col[2];d[n+3]=Math.round(fall*105);
 }
 c.putImageData(image,0,0);reflectionSprites.set(warm,canvas);return canvas;
}
export function drawWhaleReflections(c,time){
 c.save();whaleWaterClip(c,whaleInflow(time)*.7);c.imageSmoothingEnabled=false;
 for(const [x,y,w,h,warm] of [[195,278,74,36,true],[340,367,90,43,true],[477,411,98,48,true],[616,427,75,38,true],[665,450,66,27,false],[817,378,75,40,false]]){
  const sprite=reflectionSprite(warm);
  for(let row=0;row<48;row+=3){
   const shift=Math.sin(time*1.4+row*.29+x)*2+Math.sin(time*.8+row*.6)*1.5;
   c.drawImage(sprite,0,row,96,3,Math.round(x-w/2+shift),Math.round(y+row*h/48),w,Math.ceil(h/16));
  }
 }
 c.restore();
}
function waterTexture(time){
 if(!waterFrames){
  waterFrames=Array.from({length:16},(_,frame)=>{
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=200;
   const c=canvas.getContext('2d'),image=c.createImageData(320,200),d=image.data,t=frame/16*Math.PI*2;
   for(let y=0;y<200;y++)for(let x=0;x<320;x++){
    const wave=Math.sin(x*.035+y*.42+t)+Math.sin(x*.055-y*.31-t*2)*.7+Math.sin(x*.018+y*.16+t)*.8;
    const band=wave>1.7?3:wave>.9?2:wave< -1.2?0:1;
    const colors=[[8,30,40,34],[34,85,90,18],[73,137,126,35],[139,194,164,55]],col=colors[band],i=(y*320+x)*4;
    d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=col[3];
   }
   c.putImageData(image,0,0);return canvas;
  });
 }
 return waterFrames[Math.floor(((time*1.1%1)+1)%1*waterFrames.length)];
}
export function drawWhaleWaterSurface(c,time){
 c.save();whaleWaterClip(c,whaleInflow(time)*.7);c.imageSmoothingEnabled=false;
 c.drawImage(waterTexture(time),0,0,960,600);
 // Broken arcs of reflected light spread across the surface.
 for(let i=0;i<26;i++){
  const x=90+(i*173.31+time*(7+i%3*3))%790,y=170+(i*79.7)%315;
  const a=.12+Math.sin(time*.8+i)*.055;c.globalAlpha=a;
  const span=15+i%4*6,crest=3+i%3;
  poly(c,i%3?'#8bb9a6':'#b3d2b1',[[x-span,y+2],[x-span*.4,y-crest],[x+span*.2,y-crest-1],[x+span,y],[x+span*.16,y-crest+1],[x-span*.4,y-crest+2]]);
 }
 for(let i=0;i<65;i++){
  const x=70+(i*97.31+time*(5+i%4*2))%850,y=150+(i*53.7)%345;
  const pulse=Math.pow(Math.max(0,Math.sin(time*.9+i*2.7)),3);
  c.globalAlpha=.16+pulse*.22;
  const len=4+i%5*2,dy=Math.sin(time+i)*1.5;
  line(c,'#83b7a4',x,y,x+len,y+dy,1);
  if(i%3===0)line(c,'#a7c9ad',x+len+2,y+2,x+len+5,y+2,1);
 }
 c.globalAlpha=1;
 for(const fish of whaleFish(time)){
  if(!fish.visible||fish.alpha<=0)continue;
  const {x,y,size:s,phase,alpha,dir}=fish,tail=Math.sin(phase)*2;
  c.save();c.globalAlpha=alpha*.8;
  c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
  oval(c,0,4,s+3,2,'#0c252d88');
  poly(c,'#528c87',[[-s+1,0],[-s-5,-4+tail],[-s-3,tail],[-s-5,4+tail],[-s+1,2]]);
  poly(c,'#3f7777',[[-4,-2],[0,-6],[4,-2]]);
  oval(c,0,0,s,Math.max(2,s*.35),'#367078');
  oval(c,1,-1,s-2,Math.max(1,s*.2),'#91b3a0');
  line(c,'#bad0ac',0,-2,s-3,-2,1);line(c,'#416c69',-2,1,-5,4,1);r(c,s-2,-1,1,1,'#182d34');c.restore();
 }
 c.restore();
}
export function drawWhaleInflow(c,time,motionTime=time){
 const strength=whaleInflow(time);if(strength<.005)return;
 c.save();c.globalAlpha=strength;
 // A curved sheet with broad shaded planes and broken moving highlights.
 const point=(t,u)=>{
  const q=1-t,x=q*q*q*-45+3*q*q*t*38+3*q*t*t*24+t*t*t*230;
  const y=q*q*q*92+3*q*q*t*140+3*q*t*t*287+t*t*t*327;
  const dx=3*q*q*83+6*q*t*(24-38)+3*t*t*(230-24);
  const dy=3*q*q*48+6*q*t*(287-140)+3*t*t*(327-287),n=Math.hypot(dx,dy);
  const end=Math.max(0,Math.min(1,(1-t)/.16));
  const width=(23+Math.sin(t*Math.PI)*30+t*17)*(.18+.82*end);
  return [Math.round(x-dy/n*u*width),Math.round(y+dx/n*u*width)];
 };
 const ribbon=(a,b,start=0,end=1,wobble=0)=>{
  const left=[],right=[];
  for(let j=0;j<=32;j++){
   const t=start+(end-start)*j/32,fade=start===0&&end===1?1:Math.sin(j/32*Math.PI);
   const shift=Math.sin(t*12-motionTime*2)*wobble;
   left.push(point(t,(a+b)/2+(a-b)/2*fade+shift));right.push(point(t,(a+b)/2-(a-b)/2*fade+shift));
  }
  return [...left,...right.reverse()];
 };
 poly(c,'#1d404c',ribbon(-1.14,1.14));
 poly(c,'#356b70',ribbon(-1,1));
 poly(c,'#488887',ribbon(-.75,.62));
 poly(c,'#69a69a',ribbon(-.44,.17));
 poly(c,'#28565f',ribbon(.5,.86));
 for(let i=0;i<90;i++){
  const t=(motionTime*(.27+i%5*.025)+i*.6180339)%1;
  const u=Math.sin(i*71.7)*.93,span=.009+i%4*.006;
  const a=point(Math.max(0,t-span),u),b=point(Math.min(1,t+span),u+.015);
  c.globalAlpha=strength*Math.sin(t*Math.PI)*(.32+i%4*.13);
  line(c,i%4?'#9fc8b1':'#e0e4c7',...a,...b,i%7===0?2:1);
 }
 c.globalAlpha=strength;
 for(let i=0;i<14;i++){
  const t=(motionTime*.31+i*.173)%1,start=Math.max(0,t-.13),end=Math.min(1,t+.045);
  if(end>start){const u=-.88+(i%7)*.28;
   poly(c,i%3?'#9bc6af':'#d0dfbd',ribbon(u-.055,u+.055,start,end,.025));}
 }
 for(let i=0;i<32;i++){
  const p=(motionTime*.9+i*.173)%1,x=150+(i*37%77)+p*24,y=326+Math.sin(i*2)*5-p*(1-p)*(18+i%5*6);
  oval(c,x,y,2+(1-p)*4,1+(1-p)*1.5,i%3?'#95bfa9':'#d3dfbd');
 }
 for(let i=0;i<28;i++){
  const p=(motionTime*(.7+i%3*.14)+i*.3819)%1;
  const x=175+(i*29%47)+p*(14+i%5*4),y=327-Math.sin(p*Math.PI)*(8+i%7*3)+i%3*2;
  c.globalAlpha=strength*(1-p)*.8;r(c,x,y,1+i%2,1+i%2,'#d6e3c7');
 }
 // Foam gathers in irregular clusters where the sheet breaks into the pool.
 for(let i=0;i<18;i++){
  const x=181+(i*23%52),y=321+(i*17%16)+Math.sin(motionTime*1.7+i)*2;
  oval(c,x,y,3+i%4,1+i%3,i%3?'#a5c8b0':'#d1ddbc');
 }
 for(let i=0;i<5;i++){
  const p=(motionTime*.45+i*.2)%1;
  c.globalAlpha=strength*(1-p)*.7;
  const points=[];for(let j=0;j<12;j++){const a=-.1+j*.22;points.push([199+Math.cos(a)*(9+p*52),332+Math.sin(a)*(3+p*11)]);}
  for(let j=1;j<points.length;j++)line(c,'#a8d0b6',...points[j-1],...points[j],1);
 }
 c.restore();
}

export function drawWhaleWake(c,time,front=false){
 withWhaleBoat(c,time,()=>{
  if(!front){
   // Cool reflected hull and a broken fringe of displaced water.
   poly(c,'#10293188',contour([[257,278],[361,329],[537,390],[736,404],[800,357],[792,392],[740,432],[533,419],[350,364],[278,318]]));
   for(let i=0;i<7;i++){
    const p=(time*.23+i/7)%1,x=777+p*76,y=367+p*23+Math.sin(i*2+time)*3;
    const pts=contour([[x,y],[x+10,y-3],[x+20,y-2],[x+29,y+1]],false);
    c.globalAlpha=(1-p)*.6;
    for(let j=1;j<pts.length;j++)line(c,'#9fc6ad',...pts[j-1],...pts[j],1);
   }
  }else{
   for(const [x,y,len] of [[301,301,37],[355,340,40],[417,366,49],[493,391,47],[570,407,37],[645,408,52],[720,415,31],[762,392,26]]){
    const d=Math.sin(time*2+x)*2;
    line(c,'#668f83',x,y+d,x+len*.45,y+3+d,2);
    line(c,'#a4c0a0',x+4,y-1+d,x+len*.3,y+1+d,1);
    line(c,'#426f6c',x+len*.57,y+3+d,x+len,y+2+d,1);
   }
  }
  c.globalAlpha=1;
 });
}
