import {forestHash,forestNoise} from './forest-landscape.mjs';

export const meadowColors=['#45672f','#537535','#62813c','#718f46'];
export const bladeColors=[[.25,.39,.20],[.40,.54,.25],[.60,.70,.36]];
export const tuftSpacing=12;

export function meadowTone(x,y,seed){
  const n=forestNoise(x/130,y/130,seed)*.82+forestNoise(x/23,y/23,seed+91)*.18;
  return Math.min(3,Math.floor(n*4));
}

export function meadowTuft(x,y,n,add,height=7){
  for(let i=0;i<4;i++){
    add(x+(n-.5)*8+i*2,y+forestHash(y+i,x)*7,height+forestHash(x+i,y)*height,
      1.65+forestHash(y,x+i)*1.1,(i-1.5)*1.55);
  }
}

// Cached scenery uses the meadow's two-unit pixel grid at rest.
const bladeShades=[.9,.98,1.06].map(light=>bladeColors.map(rgb=>
  'rgb('+rgb.map(v=>Math.round(v*255*light)).join(',')+')'));
export function drawMeadowPatch(c,x,y,w,h,seed,{blades=true}={}){
  const ox=Math.floor(forestHash(seed,11)*100)*tuftSpacing;
  const oy=Math.floor(forestHash(seed,23)*100)*tuftSpacing;
  for(let dy=0;dy<h;dy+=4)for(let dx=0;dx<w;dx+=4){
    c.fillStyle=meadowColors[meadowTone(ox+dx,oy+dy,seed)];
    c.fillRect(x+dx,y+dy,4,4);
  }
  if(!blades)return; // Chess camera rotates ground, not vertical foliage.
  function blade(px,py,height,width,lean){
    const colors=bladeShades[Math.min(2,Math.floor(forestNoise(px*.018,py*.018,seed)*3))];
    for(let row=0;row<height;row+=2){
      const t=row/height,center=px-ox+lean*t*t,r=width*(1-t*.93);
      const left=Math.floor((center-r)/2)*2,right=Math.floor((center+r)/2)*2;
      c.fillStyle=colors[t<.34?0:t<.82?1:2];
      c.fillRect(x+left,y+Math.floor((py-oy)/2)*2-row,Math.max(2,right-left),2);
    }
  }
  for(let dy=6;dy<h+6;dy+=tuftSpacing)for(let dx=2;dx<w;dx+=tuftSpacing){
    const n=forestHash(ox+dx+seed,oy+dy);
    if(n<=.72)meadowTuft(ox+dx,oy+dy,n,blade);
  }
}
