import {wildCloudCover} from './wild-weather.mjs';
import {wildLandsGround} from './wild-lands-world.mjs';
import {DAY_LENGTH} from './night-cycle.mjs';
import {runtimeSun} from './realtime-shadows.mjs';

const views=new WeakMap();
const smooth=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u);};

export function sunrisePhase(elapsed){
 const t=((elapsed%DAY_LENGTH)+DAY_LENGTH)%DAY_LENGTH;
 const morning=t>=450?t-DAY_LENGTH:t;
 if(morning< -30||morning>=62)return null;
 const glow=smooth((morning+30)/22)*(1-smooth((morning-5)/57));
 if(!glow)return null;
 return {glow,gold:smooth((morning+17)/28)};
}

function surface(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 return canvas.getContext('2d');
}

// Extract highlights from this pane before grading it. Keep filtering on the
// small surfaces; the full-resolution scene retains its original pixel edges.
function brightPass(ctx,view,w,h){
 const transform=ctx.getTransform();
 const bw=Math.max(1,Math.round(96*w/Math.max(w,h))),bh=Math.max(1,Math.round(96*h/Math.max(w,h)));
 let buffers=views.get(view);
 if(!buffers||buffers.sample.canvas.width!==bw||buffers.sample.canvas.height!==bh){
  buffers={sample:surface(bw,bh),light:surface(bw,bh)};views.set(view,buffers);
 }
 const {sample,light}=buffers;
 sample.save();
 if(view.splitChild&&view.cell?.poly){
  // Dynamic split panes can share a canvas and have diagonal boundaries.
  // Sample only this pane's interior, including while a seam is moving.
  sample.fillStyle='#000';sample.fillRect(0,0,bw,bh);sample.beginPath();
  const {poly,x,y}=view.cell;
  const mx=poly.reduce((sum,p)=>sum+p.x,0)/poly.length,my=poly.reduce((sum,p)=>sum+p.y,0)/poly.length;
  const inset=Math.max(0,1-4/Math.max(4,Math.min(bw,bh)));
  poly.forEach((p,i)=>{
   const px=(mx+(p.x-mx)*inset-x)*bw/w,py=(my+(p.y-my)*inset-y)*bh/h;
   if(i)sample.lineTo(px,py);else sample.moveTo(px,py);
  });
  sample.closePath();sample.clip();sample.imageSmoothingEnabled=false;
 }
 sample.drawImage(ctx.canvas,transform.e,transform.f,transform.a*w,transform.d*h,0,0,bw,bh);
 sample.restore();
 light.fillStyle='#000';light.fillRect(0,0,bw,bh);
 light.filter='brightness(67%) contrast(470%) blur(1.5px)';
 light.drawImage(sample.canvas,0,0);light.filter='none';
 return light.canvas;
}

function aperture(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+.23,px=x+r*Math.cos(a),py=y+r*Math.sin(a);
  if(i)c.lineTo(px,py);else c.moveTo(px,py);
 }
 c.closePath();c.fill();
}

export function drawSunriseLight(ctx,game,view,w,h){
 if(!game.sky||game.phase!=='play'||!(w>0&&h>0))return;
 const phase=sunrisePhase(game.sky.elapsed);
 if(!phase)return;
 const cloudCover=game.trainTest?.design?.wildLands?wildCloudCover(game,wildLandsGround(game.trainTest.design,view.camera.x,view.camera.y)):
  ['rain','monsoon','snow','blizzard'].includes(game.weather?.type) ? .8 : 0;
 const {glow,gold}=phase,clear=1-Math.min(1,Math.max(0,cloudCover));
 const angle=runtimeSun(game,206,54).azimuth*Math.PI/180;
 const cx=w*.5,cy=h*.5,sx=cx+Math.cos(angle)*w*.54,sy=cy+Math.sin(angle)*h*.72;
 const span=Math.max(w,h),radius=Math.min(w,h),bloom=brightPass(ctx,view,w,h);
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 // Keep the side away from the sun cool. The rose wash precedes the gold.
 const grade=ctx.createLinearGradient(sx,sy,2*cx-sx,2*cy-sy);
 grade.addColorStop(0,'#ffbc7b');grade.addColorStop(.47,'#d09aa1');grade.addColorStop(1,'#8886bc');
 ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=glow*.68;
 ctx.fillStyle=grade;ctx.fillRect(0,0,w,h);
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=glow*(.14+.20*clear);
 ctx.imageSmoothingEnabled=true;ctx.drawImage(bloom,0,0,w,h);
 const haze=ctx.createRadialGradient(sx,sy,0,sx,sy,span*.80);
 haze.addColorStop(0,'rgb(255,'+Math.round(196+45*gold)+','+Math.round(167+4*gold)+')');
 haze.addColorStop(.22,'#ffb574bd');haze.addColorStop(.57,'#f7897e51');haze.addColorStop(1,'#db729300');
 ctx.globalAlpha=glow*(.16+.30*clear);ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
 // The lens ghosts lie on the optical axis from the sun through the pane center.
 ctx.globalAlpha=glow*gold*clear*clear;
 const axisX=cx-sx,axisY=cy-sy;
 aperture(ctx,sx+axisX*.40,sy+axisY*.40,radius*.029,'#ffe69d39');
 aperture(ctx,sx+axisX*1.36,sy+axisY*1.36,radius*.042,'#91d9ce21');
 aperture(ctx,sx+axisX*1.60,sy+axisY*1.60,radius*.079,'#ffbd9521');
 ctx.restore();
}