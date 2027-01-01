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

// Natural Wild Lands meadow: a small pixel palette shared by baked carpet
// and live grass. Keep cultivated, indoor, shadow-realm and chess palettes
// separate. All variation is world-aligned/stateless (no visible tile seam).
export const wildMeadowPalette=[
 [49,71,39],[57,81,41],[64,88,43],[71,96,45],[78,103,46],
 [85,110,48],[92,116,49],[100,122,51],[108,129,53],[117,137,57],
 [127,143,60],[138,150,64],[150,161,68],[165,173,74],[180,181,81]
];
export function wildMeadowLight(x,y,seed=42){
  const broad=forestNoise(x/94,y/94,seed+418);
  const clump=forestNoise(x/27,y/27,seed+927);
  // Reserve the brighter olive/gold tones for localized dapple clusters.
  return Math.max(0,Math.min(1,(broad*.59+clump*.41-.19)*1.57));
}
export function wildMeadowPixel(x,y,light,seed=42){
  // Integer avalanche avoids trigonometry for every 2-world-pixel texel.
  let n=(Math.imul(x|0,374761393)^Math.imul(Math.floor(y/4),668265263)^Math.imul(seed|0,1274126177))|0;
  n=Math.imul(n^(n>>>13),1274126177);n=(n^(n>>>16))>>>0;
  const grain=(n&255)/255-.5;
  // A small upright highlight/root pair suggests short meadow shoots in
  // the baked substrate. It is 2 native pixels, not another rendered prop.
  // In shade these stay muted; warm patches have clustered golden tips.
  const stem=(n>>>8&255)/255;
  const stroke=stem<.34&&light>.40
    ? (Math.floor(y/2)%2===0?1.6+Math.min(1,light)*2.75:-.9)
    : 0;
  return wildMeadowPalette[Math.max(0,Math.min(wildMeadowPalette.length-1,
    Math.round(light*(wildMeadowPalette.length-1)+grain*1.25+stroke)))];
}
export function wildMeadowTuft(x,y,n,add,seed=42){
  const light=wildMeadowLight(x,y,seed);
  const ox=(forestHash(x+seed+13,y)-.5)*11,oy=(forestHash(y+seed+41,x)-.5)*10;
  // A few high tufts, many short shoots. Four blade instances at most;
  // never exceed the previous meadow's geometry budget per tuft.
  const count=n>.55?3:4;
  const high=forestHash(x-192,y+seed)>.78;
  for(let i=0;i<count;i++){
    const k=forestHash(x+i*17+seed,y+31),j=forestHash(y+i*23,x-seed);
    const px=x+ox+(i-(count-1)*.5)*2.1+(j-.5)*2.8;
    const py=y+oy+(k-.5)*8;
    const h=5.5+k*7.4+(high?3.1:0)+(light>.65?1.5:0);
    const w=1.25+j*.92,lean=(i-(count-1)*.5)*1.05+(k-.5)*2.2;
    add(px,py,h,w,lean,Math.max(0,Math.min(1,light+(j-.5)*.24)));
  }
}
