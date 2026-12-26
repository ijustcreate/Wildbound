import {forestHash} from './forest-landscape.mjs';

export const WHEAT_STEM=2,WHEAT_HEAD=3,LAVENDER_STEM=4,LAVENDER_HEAD=5,REED_GRASS=6,CAVE_GRASS=7;
export const isTallCrop=p=>['wheat','lavender','reedgrass','cavegrass'].includes(p?.grassVariant);
const leafCrop=p=>p.grassVariant==='reedgrass'||p.grassVariant==='cavegrass';

// Stagger narrow stalks across the grass footprint. The two renderers share
// their roots and silhouettes so the crop holds its shape at different zooms.
export function forEachWheatStalk(p,visit){
 const seed=p.tuftSeed??Math.floor(forestHash(p.x,p.y)*10000);
 const leaf=leafCrop(p),lavender=p.grassVariant==='lavender';
 const heightScale=leaf&&!p.cropBorder ? .88 : 1;
 const drift=lavender?(forestHash(seed,51)-.5)*14:0;
 for(let row=0;row<4;row++)for(let col=0;col<12;col++){
  const i=row*12+col,n=forestHash(seed,i),m=forestHash(i+31,seed);
  const x=-35+col*6+row%2*2+n*4,y=-10+row*6+m*3;
  if((x/39)**2+(y/13)**2>1+n*.15)continue;
  const height=((leaf?39:35)+n*16+m*5)*heightScale;
  const width=leaf?2.15+m*.86:(lavender?1.8:2.45)+m*1.25;
  const tone=forestHash(seed+67,i);
  if(lavender)visit(x+4*(m-.5),y+5*(n-.5),height*(1-.24*(x/39)**2),drift+(n-.45)*10,width,.81+tone*.3);
  else visit(x,y,height,(n-.45)*(leaf?23:8),width,.84+tone*.24);
 }
}

export function paintWheatPatch(c,p,palette,isBurned){
 const scale=p.size/80,root=p.rootY??p.y+p.size*.4;
 forEachWheatStalk(p,(x,y,height,lean,width,tone)=>{
  if(isBurned(p,p.x+x*scale,root+y*scale))return;
  const leafy=leafCrop(p),lavender=p.grassVariant==='lavender';
  const earStart=height*(leafy?1:lavender?.6:.73);
  for(let h=0;h<earStart;h+=3){
   const t=h/height;
   c.fillStyle=palette[t<.25?0:t<.53||tone<.97?1:2];
   if(leafy&&t>.65)c.fillStyle=palette[t>.83?3:2];
   c.fillRect(Math.round(x+lean*t*t),Math.round(y-h),leafy?Math.max(1,Math.round(width*(1-t))):2,3);
  }
  for(let h=0;h<height-earStart;h+=2){
   const t=(earStart+h)/height,px=Math.round(x+lean*t*t),py=Math.round(y-earStart-h);
   const rim=Math.max(1,Math.round(width*(1-Math.abs((t-.85)/.16)*.8)));
   c.fillStyle=palette[lavender?2:tone<.94?1:2];c.fillRect(px-rim,py,rim*2+1,2);
   c.fillStyle=palette[lavender?3:tone<.94?2:3];c.fillRect(px-(h%4===0?rim-1:0),py,rim,1);
  }
 });
}
