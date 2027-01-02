// Stockton's Collegiate Gothic campus brick-and-ivy material study.
// All artwork remains inside existing facade bounds; this module has no
// geometry, collision, gameplay state, external textures or new assets.
export const CAMPUS_BRICK=Object.freeze({mortar:'#766454',body:['#995a4b','#a16653','#8c5147','#a96b54','#935348','#9d5d4c'],light:'#ba7d60',shade:'#79473f',trim:'#b7a88a'});
const grain=(x,y)=>{const n=Math.imul(Math.round(x),374761393)^Math.imul(Math.round(y),668265263);return((n^(n>>>13))>>>0)%4096/4096;};
const r=(c,x,y,w,h,color)=>{if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
export function drawCampusBrickCourses(c,left,top,right,bottom,seed=0){
 const w=right-left,h=bottom-top,bw=16,bh=7;const p=CAMPUS_BRICK;
 c.save();c.beginPath();c.rect(left,top,w,h);c.clip();r(c,left,top,w,h,p.mortar);
 for(let row=0,y=top;y<bottom;y+=bh,row++)for(let x=left-(row%2)*bw/2,col=0;x<right;x+=bw,col++){
  const n=grain(col+seed,row+13),color=p.body[Math.floor(n*p.body.length)];
  r(c,x+1,y+1,bw-2,bh-1,color);
  if(n>.27)r(c,x+2,y+1,bw-4,1,n>.72?p.light:'#ad7158');
  if(n<.32)r(c,x+2,y+bh-1,bw-4,1,p.shade);
  if(n>.86)r(c,x+5,y+3,4,1,'#c28a6b');
 }
 // Recessed eaves and foundation joint keep the individual brick planes clear.
 r(c,left,top,w,3,'#563e3766');r(c,left,bottom-3,w,3,'#63453c55');c.restore();
}
const greens=['#293d2b','#375132','#466239','#587641','#6f8749','#8b9853'];
function leaf(c,x,y,size,tone,side){
 // Stepped leaf lobes remain readable at the half-resolution native bake.
 const s=Math.max(3,size);r(c,x-s*.3,y-s*.6,s*.7,s,greens[Math.max(0,tone-1)]);
 r(c,x-s*.55,y-s*.33,s*1.1,s*.52,greens[tone]);r(c,x-s*.36,y-s*.47,s*.7,s*.45,greens[tone]);
 if(tone>=2)r(c,x+(side<0?-s*.3:0),y-s*.5,s*.36,1,greens[Math.min(5,tone+1)]);
}
export function drawCampusIvy(c,{left,right,top,bottom},roots,protectedRects=[]){
 const inside=(x,y,w=0)=>x-w>=left+1&&x+w<=right-1&&y-w>=top+2&&y+w<=bottom&&
  !protectedRects.some(p=>x+w>=p.left&&x-w<=p.right&&y+w>=p.top&&y-w<=p.bottom);
 c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
 for(const [root,reach,lean,seed] of roots){
  const by=bottom-4,height=Math.max(12,Math.min(reach,bottom-top-12)),points=[];
  for(let i=0;i<=Math.ceil(height/4);i++){
   const step=i*4,u=Math.min(1,step/height),x=root+lean*u+Math.sin(u*7+seed)*5*u,y=by-step;
   if(inside(x,y,0)){points.push({x,y,u,i});r(c,x-1,y,2,5,'#34462e');}
  }
  // Thick mature growth gathers along a few branching nodes, with open red
  // brick between stems. The top narrows into young leaves and tendrils.
  for(let pass=0;pass<2;pass++)for(const {x,y,u,i} of points){
   const n=grain(seed*17+i,seed+4),spread=(5+Math.sin(u*Math.PI)*15+n*6)*(1-u*.55);
   if(i%3===1&&u<.82){const side=i%2?1:-1,tipX=x+side*spread*1.35,tipY=y-8;
    if(pass&&inside(tipX,tipY,2))leaf(c,tipX,tipY,4,2,side);
    for(let j=0;j<5;j++){const px=x+(tipX-x)*j/4,py=y+(tipY-y)*j/4;if(inside(px,py,1))r(c,px,py,2,2,'#34462e');}
   }
   for(let j=0;j<(u<.72?4:2);j++){
    const angle=grain(seed+i*13,j+6)*Math.PI*2,rad=spread*(.28+grain(seed+j*7,i)*.74),px=x+Math.cos(angle)*rad,py=y+Math.sin(angle)*6;
    const size=4+Math.floor(grain(i+j,seed)*5),tone=2+Math.floor(grain(seed+i,j)*3);
    if(!inside(px,py,size*.55))continue;
    if(!pass)leaf(c,px+1,py+1,size+1,0,Math.cos(angle));else leaf(c,px,py,size,tone,Math.cos(angle));
   }
  }
 }
 c.restore();
}
export function campusWingIvy(wing){
 const {x,y,w,d,h,kind}=wing,base=y+d;
 if(kind==='glasshouse'||kind==='stores')return [];
 // A restrained selection rather than identical decoration on every facade.
 if(kind==='library')return [[x+18,h*.8,16,11],[x+w-18,h*.64,-18,23],[x+w*.53,h*.38,-12,31]];
 if(kind==='entrance')return [[x+18,h*.72,30,43],[x+w-18,h*.48,-20,52]];
 if(kind==='hall'||kind==='training')return [[x+26,h*.52,35,67],[x+w-20,h*.7,-27,83]];
 if(kind==='staff'||kind==='clock')return [[x+w-18,h*.73,-13,97]];
 if(kind==='gallery'&&Math.round(x)%3!==0)return [[x+15,h*.55,12,113]];
 return [];
}
