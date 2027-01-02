import {NEFF_BEANIE_ITEMS,isNeffBeanie} from './neff-beanie-items.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';

// The same fitted skull origin as the Linen Cap and Santa Hat. Each row is
// [head-relative y, left, right] on the native hero grid; the small asymmetric
// crown leans toward the nape, while the soft folded cuff wraps the forehead.
// Face and ear pixels remain exposed; no brim or oversized hat silhouette.
const views=[
 [[-11,-2,2],[-10,-4,4],[-9,-5,5],[-8,-6,6],[-7,-6,6],[-6,-6,6],[-5,-6,6],[-4,-6,6],[-3,-5,5],[-2,-3,3]],
 [[-11,-1,3],[-10,-3,5],[-9,-5,6],[-8,-6,6],[-7,-6,6],[-6,-6,6],[-5,-6,6],[-4,-6,6],[-3,-5,5],[-2,-4,2]],
 [[-11,0,3],[-10,-3,5],[-9,-4,6],[-8,-5,6],[-7,-6,6],[-6,-6,6],[-5,-6,6],[-4,-6,6],[-3,-5,5],[-2,-5,1]],
 [[-11,-2,2],[-10,-4,4],[-9,-6,5],[-8,-6,6],[-7,-6,6],[-6,-6,6],[-5,-6,6],[-4,-6,6],[-3,-5,5],[-2,-3,4]],
 [[-11,-2,2],[-10,-4,4],[-9,-5,5],[-8,-6,6],[-7,-6,6],[-6,-6,6],[-5,-6,6],[-4,-6,6],[-3,-5,5],[-2,-4,4]],
];
const mix=(a,b,t)=>'#'+a.slice(1).match(/../g).map((v,i)=>
 Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(1).match(/../g)[i],16)*t).toString(16).padStart(2,'0')).join('');
function material(id,color){
 const base=color||NEFF_BEANIE_ITEMS[id].artColor;
 return {base,ink:mix(base,'#181e25',.70),dark:mix(base,'#242c38',.35),
  rib:mix(base,'#e6dac0',.16),light:mix(base,'#f6e5bf',.31),
  cuff:mix(base,'#e5d4b5',.07),fold:mix(base,'#242c38',.48),tag:'#d3c5ab',tagShade:'#8d8478'};
}
const key=(x,y)=>x+','+y;
const wornPlans=Array.from({length:8},(_,direction)=>{
 const d=Math.min(direction,8-direction),flip=direction>4?-1:1;
 const rows=views[d].map(([y,l,r])=>[y,flip===1?l:-r,flip===1?r:-l]);
 const mass=new Set(rows.flatMap(([y,l,r])=>Array.from({length:r-l+1},(_,i)=>key(l+i,y))));
 const plan=[];
 for(const [y,left,right] of rows)for(let x=left;x<=right;x++){
  const side=x===left||x===right,under=!mass.has(key(x,y+1)),above=!mass.has(key(x,y-1));
  // Crisp cloth edge; top-left planes catch the same light in every facing.
  let role='base';
  if(side||under||above)role=above&&x<2&&y<-7?'dark':'ink';
  else if(y===-6)role=x<-1?'base':'dark'; // recessed seam, no projecting brim
  else if(y>=-5)role=x>=3?'fold':x<=-2?'rib':'cuff';
  else if(x>=3)role='dark';
  else if(x<=-2&&y<=-8)role='light';
  else if((x===-2||x===1)&&y>=-9&&y<=-7)role='rib';
  // Sparse cuff stitches remain legible when the map camera zooms out.
  if(y>=-5&&y<=-4&&!side&&!under&&[-4,-1,2].includes(x))role=x>0?'dark':'base';
  if(y===-5&&x<1&&!side&&!under&&x!==-4&&x!==-1)role='rib';
  // A centered front woven tab turns away with the face. On the profile
  // only its leading edge shows, while the back is uninterrupted knit.
  const tx=[0,-3,-4][d];
  if(d<3&&y===-3&&!under&&((x*flip===tx)||(d!==2&&x*flip===tx+1)))role='tag';
  plan.push([x,y,role]);
 }
 return plan;
});
export function drawNeffBeanie(c,h,d,id,p){
 if(!isNeffBeanie(id)||!wornPlans[d])return false;
 const colors=material(id,p?.base),x=Math.round(h.x),y=Math.round(h.y);
 for(const [dx,dy,role] of wornPlans[d]){
  c.fillStyle=colors[role];c.fillRect(x+dx,y+dy,1,1);
 }
 return true;
}

// Separate 48px inventory artwork, not a doubled 14px worn stamp. The
// angled crown, rounded folded cuff and the turn of the fabric carry the
// same silhouette/material at the more readable UI scale.
const icon=new Map();
const poly=(vertices,role,clipped=false)=>{
 pixelPolygon({fillRect(x,y,w,h){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
  const k=key(xx,yy);if(!clipped||icon.has(k))icon.set(k,role);
 }}},vertices.map(([x,y])=>({x,y})),false);
};
poly([[6,26],[8,17],[11,11],[17,7],[24,6],[31,7],[36,11],[40,18],[41,27],[43,32],[41,37],[37,40],[27,42],[15,41],[7,38],[5,33]],'ink');
poly([[7,27],[9,18],[13,12],[18,9],[24,8],[30,9],[35,13],[38,19],[39,28],[41,32],[39,36],[35,39],[27,40],[16,39],[9,36],[7,32]],'base');
poly([[9,23],[11,16],[16,11],[23,9],[21,13],[17,17],[15,24],[11,26]],'light',true);
poly([[28,9],[35,12],[39,19],[39,27],[41,31],[36,34],[31,29],[32,23],[31,17]],'dark',true);
poly([[17,13],[19,11],[18,16],[16,19],[16,26],[14,26],[14,20]],'rib',true);
poly([[23,10],[25,10],[25,16],[23,21],[23,28],[21,28],[21,21],[23,16]],'rib',true);
poly([[29,12],[31,15],[30,21],[31,28],[29,28],[28,22]],'rib',true);
poly([[7,28],[11,25],[19,25],[26,27],[34,27],[39,25],[41,28],[42,32],[40,36],[35,39],[27,41],[16,40],[8,37],[6,33]],'cuff',true);
poly([[8,28],[12,26],[20,26],[26,28],[34,28],[39,26],[40,29],[34,31],[26,30],[19,28],[11,28],[7,30]],'light',true);
poly([[7,34],[12,37],[20,38],[28,39],[35,37],[40,34],[39,37],[34,40],[26,41],[16,40],[9,38]],'fold',true);
poly([[12,29],[14,29],[14,35],[12,36]],'rib',true);
poly([[17,29],[19,29],[19,36],[17,37]],'rib',true);
poly([[23,31],[25,31],[25,38],[23,37]],'rib',true);
poly([[30,31],[32,31],[32,37],[30,38]],'dark',true);
poly([[36,29],[38,28],[38,34],[36,36]],'dark',true);
// Small blank woven tab on the fold; edge and top stitch, no wordmark.
poly([[13,31],[20,32],[20,36],[13,35]],'tagShade',true);
poly([[14,31],[19,32],[19,35],[14,34]],'tag',true);
icon.set(key(14,32),'tagShade');icon.set(key(18,34),'tagShade');
export function paintNeffBeanieIcon(c,id,size=48){
 if(!isNeffBeanie(id))return false;
 const p=material(id);
 // Ground art uses the matching 24px silhouette. It is reduced once from
 // the deliberately higher-resolution inventory original, never enlarged.
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const role=icon.get(key(Math.floor((x+.5)*48/size),Math.floor((y+.5)*48/size)));
  if(!role)continue;
  c.fillStyle=p[role];c.fillRect(x,y,1,1);
 }
 return true;
}
