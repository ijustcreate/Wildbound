// Water movement is an independent low-cost native pixel overlay. Generate
// only once; actual terrain/shore collision never changes and ground chunks
// remain cached. Absolute world anchors prevent the effect from following camera.
import {huntWater,HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT} from './felix-arcade-survivor-world.mjs';
const BIN=96,STEP=14,TAU=Math.PI*2;
const hash=(x,y)=>((Math.imul(x+71,0x45d9f3b)^Math.imul(y+37,0x119de1f3))>>>0);
let ripples=null;
function construct(){
 const bins=new Map();let total=0;
 for(let y=8;y<HUNT_WORLD_HEIGHT;y+=STEP)for(let x=8;x<HUNT_WORLD_WIDTH;x+=STEP){
  const h=hash(x,y),a=x+(h%9)-4,b=y+((h>>>7)%9)-4,depth=huntWater(a,b);
  if(depth!=='deep'&&depth!=='shallow')continue;
  // All possible animated stroke offsets must remain in the same wet class.
  const len=depth==='deep'?6:4;
  if(![-3,0,len+3].every(dx=>[0,1].every(dy=>huntWater(a+dx,b+dy)===depth)))continue;
  if(h%6===0)continue;
  const r={x:a,y:b,depth,len,phase:(h%251)/251*TAU,speed:.63+(h%11)*.027};
  const k=Math.floor(a/BIN)+':'+Math.floor(b/BIN);
  if(!bins.has(k))bins.set(k,[]);bins.get(k).push(r);total++;
 }
 return {bins,total};
}
export function drawHuntWaterRipples(c,cx,cy,width,height,time){
 if(!c||!Number.isFinite(time))return 0;
 ripples??=construct();
 let count=0;
 c.save();
 for(let by=Math.floor((cy-2)/BIN);by<=Math.floor((cy+height+2)/BIN);by++)for(let bx=Math.floor((cx-10)/BIN);bx<=Math.floor((cx+width+10)/BIN);bx++){
  const bucket=ripples.bins.get(bx+':'+by);if(!bucket)continue;
  for(const r of bucket){
   if(r.x<cx-10||r.x>cx+width+10||r.y<cy-2||r.y>cy+height+2)continue;
   const phase=time*r.speed*TAU+r.phase,s=Math.sin(phase);
   const shift=Math.round(Math.cos(phase)*2),length=Math.max(2,Math.round(r.len*(.70+.25*s)));
   c.fillStyle=r.depth==='deep'?'#80abb5':'#c2d2af';
   c.globalAlpha=(r.depth==='deep'?.10:.13)+Math.max(0,s)*(r.depth==='deep'?.12:.15);
   c.fillRect(Math.round(r.x-cx)+shift,Math.round(r.y-cy),length,1);
   count++;
  }
 }
 c.restore();return count;
}
