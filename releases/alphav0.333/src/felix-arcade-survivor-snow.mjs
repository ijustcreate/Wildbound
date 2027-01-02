import {huntClimate} from './felix-arcade-survivor-world.mjs';

// Cosmetic weather takes no samples from the encounter/combat RNG and needs
// no saved mutable state: the existing run seed and elapsed time define it.
const unit=(x,y,seed)=>{
 let n=Math.imul(x+357,0x45d9f3b)^Math.imul(y+83,0x119de1f3)^Math.imul((seed|0)+31,0x27d4eb2d);
 n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;
};
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
const cycleSeconds=44;
export function huntSnowIntensity(seed,time){
 if(!Number.isFinite(time)||time<0)return 0;
 const cycle=Math.floor(time/cycleSeconds),phase=time-cycle*cycleSeconds;
 const start=5+unit(cycle,71,seed)*12, duration=9+unit(cycle,72,seed)*6;
 const age=phase-start;
 if(age<=0||age>=duration)return 0;
 return smooth(age/1.8)*smooth((duration-age)/2.4);
}

// Two world-anchored fields translate continuously through the camera. Small
// variation in brightness, size and local sideways flutter avoids a grid of
// identical particles. Only candidates in the exact snowy climate are drawn.
const layers=[{spacing:45,wind:4.8,fall:12.8,alpha:.52},{spacing:64,wind:8.2,fall:23,alpha:.67}];
export function visitHuntSnow(seed,time,cx,cy,w,h,visit){
 const strength=huntSnowIntensity(seed,time);if(strength<=0)return 0;
 let count=0;
 for(let layer=0;layer<layers.length;layer++){
  const {spacing,wind,fall,alpha}=layers[layer],dx=time*wind,dy=time*fall;
  const left=Math.floor((cx-dx)/spacing)-1,right=Math.ceil((cx+w-dx)/spacing)+1;
  const top=Math.floor((cy-dy)/spacing)-1,bottom=Math.ceil((cy+h-dy)/spacing)+1;
  for(let gy=top;gy<=bottom;gy++)for(let gx=left;gx<=right;gx++){
   const k=(seed|0)+layer*73;
   const x=gx*spacing+unit(gx,gy,k)*spacing+dx+Math.sin(time*.9+unit(gx,gy,k+11)*6.28)*3;
   const y=gy*spacing+unit(gx,gy,k+5)*spacing+dy;
   const size=layer&&unit(gx,gy,k+12)>.48?2:1;
   const px=Math.floor(x),py=Math.floor(y);
   if(px<cx||py<cy||px+size>cx+w||py+size>cy+h)continue;
   if(huntClimate(px,py)!=='snow'||size===2&&huntClimate(px+1,py+1)!=='snow')continue;
   visit(px-cx,py-cy,size,strength*alpha*(.65+.35*unit(gx,gy,k+17)),px,py);
   count++;
  }
 }
 return count;
}
export function drawHuntSnow(c,seed,time,cx,cy,w,h){
 if(huntSnowIntensity(seed,time)<=0)return 0;
 c.save();c.fillStyle='#ecf5f8';
 const count=visitHuntSnow(seed,time,cx,cy,w,h,(x,y,size,opacity)=>{
  c.globalAlpha=opacity;c.fillRect(x,y,1,size);
  if(size===2)c.fillRect(x+1,y,1,1);
 });
 c.restore();return count;
}
