import {drawPlayer,playerMotion} from '../../player-motion.mjs';
import {spirits,spiritPose,spiritOffset} from '../../cemetery-spirit-motion.mjs';

// Composite the complete outfit before fading it, so overlaps between body
// parts and clothing never become opaque seams.
let layer;
function spiritLayer(){
 if(!layer){
  const canvas=document.createElement('canvas');
  canvas.width=72;canvas.height=72;
  layer=canvas.getContext('2d');layer.imageSmoothingEnabled=false;
 }
 layer.clearRect(0,0,72,72);
 return layer;
}
function costume(c,a,t){
 const {actor,pose,wave,beat}=spiritPose(a,t);
 const [shade,mid,light]=spirits[a.id].colors;
 const p=drawPlayer(c,actor,t,playerMotion,pose);
 const s=a.face;
 c.save();c.scale(s,1);
 const point=q=>[Math.round(q.x*s),Math.round(q.y)];
 const [hx,hy]=point(p.head),[x,y]=point(p.pelvis),[cx,cy]=point(p.chest);
 const [u,v]=point(p.handR),[l,k]=point(p.handL);
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(x,y,X,Y,color,w=1)=>{
  const steps=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y),1));
  for(let j=0;j<=steps;j++)r(x+(X-x)*j/steps,y+(Y-y)*j/steps,w,w,color);
 };
 function rose(x,y){
  r(x-2,y-1,5,3,shade);r(x-1,y-2,3,5,shade);
  r(x-1,y-1,3,3,'#ff739c');r(x-1,y-1,2,1,light);r(x,y,1,1,shade);
 }
 if(a.id===0||a.id===1){
  // Pleated skirts flare from the hips, catching the hem on the breeze.
  for(let j=0;j<14;j++){
   const w=5+Math.floor(j*(a.id===0?.54:.32)),dx=Math.round(wave*j*.19);
   r(x-w+dx,y-1+j,w*2,1,j===13?light:shade);
   if(j<13)r(x-w+dx+1,y-1+j,2*w-2,1,j===11?light:mid);
   for(let i=-1;i<=1;i++)r(x+dx+Math.floor(i*w*.55),y+j-1,1,1,i===0?light:shade);
  }
 }else{
  for(const side of [-1,1]){
   for(let j=0;j<10;j++)r(x+side*(3+Math.floor(j/4))-1+wave*j*.2,y+j,3,1,j===9?light:shade);
  }
 }
 r(x-5,y-2,10,2,shade);r(x,y-2,3,2,light);
 switch(a.id){
  case 0:{
   // Scalloped bridal veil and a folding fan.
   for(let j=0;j<19;j++){
    const m=hx-7-Math.floor(j*.22)+Math.sin(j*.24+t*2);
    r(m,hy-6+j,3,1,mid);r(m,hy-6+j,1,1,light);
   }
   r(hx-7,hy-7,13,2,mid);
   for(let i=-2;i<=2;i++)r(hx+3*i,hy-10+Math.abs(i),2,3,light);
   for(let j=-4;j<=4;j++){
    const spread=1+.36*wave,dx=j*spread;
    line(u,v,u+dx,v-8+Math.abs(j),j%2?light:shade);
    r(u+dx,v-8+Math.abs(j),2,2,mid);
   }
   break;
  }
  case 1:
   for(let j=-2;j<=2;j++)rose(hx+j*3,hy-7+Math.abs(j));
   r(x-3,y,7,8,light);r(x-2,y+4,5,3,mid);
   line(u,v+4,u+1,v-5,'#559681',2);r(u-2,v-3,3,2,'#8cdeaf');rose(u+1,v-6);
   break;
  case 2:{
   r(hx-6,hy-14,12,10,shade);r(hx-5,hy-13,2,8,mid);
   r(hx-6,hy-8,12,2,mid);r(hx-9,hy-6,19,2,shade);r(hx+3,hy-8,2,2,light);
   r(cx-4,cy-1,8,2,shade);r(cx,cy-1,2,2,light);
   c.save();c.translate(u,v);c.rotate(-beat*.65);
   r(-1,-1,2,5,shade);r(-3,3,6,5,mid);r(-2,3,2,4,light);
   r(-5,7,10,2,shade);r(-4,7,8,1,light);r(-1+beat,9,2,2,mid);c.restore();
   break;
  }
  case 3:{
   r(hx-7,hy-10,14,6,shade);r(hx-5,hy-12,10,3,mid);
   r(hx-9,hy-6,18,2,shade);r(hx,hy-10,3,3,light);
   for(const side of [-1,1]){
    r(cx+side*5-2,cy-1,4,3,light);
    for(let j=0;j<3;j++)r(cx+side*2,cy+2+j*2,1,1,light);
   }
   line(cx-4,cy,x+4,y-2,shade,2);
   r(u-3,v-2,12,4,shade);r(u-2,v-2,10,1,'#dbb56a');
   r(u+6,v-3,4,6,'#c58a55');r(u+9,v-2,2,4,light);
   break;
  }
  case 4:
   r(hx-8,hy-8,14,3,shade);r(hx-6,hy-11,9,4,mid);
   line(hx-5,hy-7,hx-11,hy-14+wave*2,light,2);
   r(cx-4,cy-1,9,3,mid);line(cx-3,cy,cx-8,cy+7,light,2);
   line(u+2,v-2,-2,-15,shade,4);line(u+2,v-2,-2,-15,light);
   r(-7,-19,10,10,shade);r(-9,-17,14,6,shade);
   r(-7,-18,10,8,mid);r(-3,-16,4,4,shade);
   line(-6,-13,u+2,v,light);r(l-1,k-1,3,3,light);
   break;
 }
 r(u-1,v,3,2,light);
 c.restore();
}
export function drawSpirit(c,a,t){
 const [shade,mid,light]=spirits[a.id].colors;
 const now=spiritOffset(a.id,t,a.duet);
 const pen=spiritLayer();
 pen.save();pen.translate(36,56);
 costume(pen,a,t);
 pen.globalCompositeOperation='source-atop';pen.globalAlpha=.18;
 pen.fillStyle=mid;pen.fillRect(-36,-56,72,72);
 pen.globalAlpha=1;pen.globalCompositeOperation='destination-in';
 const fade=pen.createLinearGradient(0,-22,0,7);
 fade.addColorStop(0,'#fff');fade.addColorStop(.65,'#ffffffa0');fade.addColorStop(1,'#fff0');
 pen.fillStyle=fade;pen.fillRect(-36,-56,72,72);pen.restore();
 c.save();c.translate(Math.round(a.x),Math.round(a.y));c.imageSmoothingEnabled=false;
 const alpha=c.globalAlpha;
 const glow=c.createRadialGradient(0,-23,1,0,-23,33);
 glow.addColorStop(0,mid+'62');glow.addColorStop(.6,mid+'26');glow.addColorStop(1,shade+'00');
 c.fillStyle=glow;c.fillRect(-33,-56,66,66);
 for(let j=24;j>0;j--){
  const h=j/24,past=spiritOffset(a.id,t-h*1.65,a.duet);
  const dx=past.x-now.x,dy=past.y-now.y-past.lift;
  if(j===8||j===16){
   c.globalAlpha=alpha*.105*(1-h);
   c.drawImage(pen.canvas,Math.round(dx)-36,Math.round(dy)-56);
  }
  c.globalAlpha=alpha*.19*(1-h);
  for(let strand=0;strand<3;strand++){
   const angle=t*2.2-j*.28+strand*2;
   c.fillStyle=strand===1?light:mid;
   c.fillRect(Math.round(dx+Math.cos(angle)*(3+h*6)),Math.round(dy-1+Math.sin(angle)*3-h*6),j>15?1:2,2);
  }
 }
 c.globalAlpha=alpha*(.72+.04*Math.sin(t*2+a.id));
 c.drawImage(pen.canvas,-36,-56-Math.round(now.lift));
 c.globalAlpha=alpha*.52;
 for(let i=0;i<3;i++){
  const age=(t*.42+i/3)%1, x=Math.round((14+3*Math.sin(t+i))*a.face),y=Math.round(-16-age*33);
  c.fillStyle=light;c.fillRect(x,y,2,1);
  if(a.duet||a.id===4){c.fillRect(x+1,y-3,1,4);c.fillRect(x+2,y-3,1,1);}
 }
 c.restore();
}
