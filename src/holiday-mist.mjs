import {HOLIDAY_CIRCLE} from './holiday-size.mjs';
import {creekOpening} from './holiday-layout.mjs';

const colors={
 christmas:['#a3cced','#fffbe4'],halloween:['#a78bc6','#ffae52'],
 thanksgiving:['#e89754','#ffdb81'],easter:['#ffd2dc','#fff0ac'],
};

// Use the Wild Lands twilight palette outside the last line of trees.
export function drawHolidayMist(c,theme,bounds,time){
 const {x,y,radius:r}=HOLIDAY_CIRCLE;
 const {left,top,right,bottom}=bounds;
 if(Math.hypot(Math.max(x-left,right-x),Math.max(y-top,bottom-y))<r-156)return;
 const [mist,spark]=colors[theme];
 c.save();
 const veil=c.createRadialGradient(x,y,r-86,x,y,r+180);
 veil.addColorStop(0,mist+'00');
 veil.addColorStop(.18,mist+'34');
 veil.addColorStop(.285,'#424d6870');
 veil.addColorStop(.33,'#343e55bb');
 veil.addColorStop(.43,'#2a304b');
 veil.addColorStop(.7,'#20243d');
 veil.addColorStop(1,'#0d1124');
 c.fillStyle=veil;c.fillRect(left,top,right-left,bottom-top);
 for(let i=0;i<98;i++){
  const a=i*Math.PI/49,d=r+14+37*Math.sin(i*32.7);
  const u=x+d*Math.cos(a)+Math.sin(time*.23+i)*13,v=y+d*Math.sin(a)+Math.cos(time*.31+i)*5;
  if(u<left-100||u>right+100||v<top-40||v>bottom+40)continue;
  c.save();c.translate(u,v);c.rotate(a+Math.PI/2);c.scale(1,.39);
  const cloud=c.createRadialGradient(0,0,0,0,0,96);
  cloud.addColorStop(0,mist+'42');cloud.addColorStop(1,mist+'00');
  c.fillStyle=cloud;c.fillRect(-96,-96,192,192);c.restore();
  const age=(time*.19+i*.617)%1;
  c.globalAlpha=Math.sin(age*Math.PI)*.92;
  c.fillStyle=spark;
  c.fillRect(Math.round(u-36*Math.cos(a)),Math.round(v-36*Math.sin(a)-age*19),2,2);
  c.globalAlpha=1;
 }
 c.restore();
}

// A broken trail of seasonal flecks follows the open inner loop.
export function drawSeasonalVerge(c,theme,bounds,time){
 const {x,y,radius}=HOLIDAY_CIRCLE,[dark,light]=colors[theme];
 for(let i=0;i<320;i++){
  const a=i*Math.PI/160,d=radius-105+22*Math.sin(5*a)+16*Math.cos(i*47);
  const u=Math.round(x+Math.cos(a)*d),v=Math.round(y+Math.sin(a)*d);
  if(u<bounds.left-12||u>bounds.right+12||v<bounds.top-8||v>bounds.bottom+8)continue;
  if(theme==='easter'&&creekOpening({x:u,y:v}))continue;
  c.fillStyle='#30253630';c.fillRect(u-2,v+1,7,2);
  c.fillStyle=dark;c.fillRect(u,v-1,4,2);c.fillRect(u-4,v+2,2,1);
  c.fillStyle=light;c.fillRect(u+1,v-2,2,2);
  if(i%5!==0)continue;
  if(theme==='christmas'){
   c.fillStyle='#ffffff';c.fillRect(u-3,v-1,8,1);
   if(Math.sin(time*2+i)>.4)c.fillRect(u,v-5,1,8);
  }else if(theme==='halloween'){
   const ember=c.createRadialGradient(u,v,0,u,v,19);
   ember.addColorStop(0,'#ffc14d99');ember.addColorStop(1,'#ff9e2a00');
   c.fillStyle=ember;c.fillRect(u-19,v-19,38,38);
   c.fillStyle='#503344';c.fillRect(u-5,v-6,11,8);
   c.fillStyle='#d77331';c.fillRect(u-4,v-6,9,7);
   c.fillStyle='#6c7742';c.fillRect(u,v-9,2,3);
   c.fillStyle=Math.sin(time*5+i)>.2?'#fff0a0':'#ffbc54';
   c.fillRect(u-3,v-5,2,2);c.fillRect(u+2,v-5,2,2);c.fillRect(u-1,v-2,3,1);
  }else{
   for(let j=-1;j<=1;j++){
    const h=6+(i+j+2)%4,k=u+j*4;
    c.fillStyle=theme==='easter'?'#3b6345':'#805333';c.fillRect(k,v-h,1,h+1);
    c.fillStyle=dark;c.fillRect(k-1,v-h,3,4);
    if(theme==='easter')c.fillRect(k-2,v-h+1,5,2);
    c.fillStyle=light;c.fillRect(k,v-h+1,1,2);
   }
  }
 }
}
