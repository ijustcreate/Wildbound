// Native lot0's wide verandah: a pitched-house roof is not an awning.
// Raised single-slope standing seam canopy, timber brackets, front fascia.
// One cached raster; all furniture/collision and cutaway rules stay native.
const cache=new Map();
const rect=(c,x,y,w,h,color)=>{if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function paint(c,w,h){
 const top=4,front=h+14;
 rect(c,0,top,w,front-top,'#313936');
 rect(c,3,top+2,w-6,front-top-7,'#74867a');
 // Wide restrained weathered cream/sage metal panels, not a giant hip roof.
 for(let x=5,i=0;x<w-5;x+=39,i++){
  const n=Math.min(37,w-5-x);
  rect(c,x,top+4,n,front-top-10,i%2?'#a7b3a0':'#b6beaa');
  rect(c,x,top+5,n,2,'#d6d5b3');
  rect(c,x,top+8,2,front-top-15,'#65766c');
  rect(c,x+2,top+8,1,front-top-15,'#d4d6bd');
  rect(c,x+3,front-19,n-3,3,'#909f90');
  if(i%3===1)rect(c,x+8,top+18,n-13,1,'#c5c9b4');
 }
 // The front edge is a high narrow folded fascia with small rafter ends;
 // no triangular gable or low-valance curtain across the patio furniture.
 rect(c,0,front-8,w,9,'#384740');rect(c,2,front-8,w-4,3,'#d1ceb0');
 rect(c,2,front-4,w-4,3,'#8a987f');
 for(let x=20;x<w-10;x+=39)rect(c,x,front-1,3,2,'#5a5f4e');
 rect(c,0,top,w,3,'#4e5b53');rect(c,2,top,w-4,1,'#d4c9aa');
}
export function drawMaplePorchAwning(c,porch){
 const {x,y,w,h}=porch,ww=w+12,hh=h-8, key=ww+':'+hh;
 // Height geometry: rear meets house wall/purlin at 76px, front rests
 // on 60px high posts near the patio's far edge. High camera projection
 // exposes the foreground 56+ pixels of deck and the furniture below.
 let raster=cache.get(key);
 if(!raster){raster=document.createElement('canvas');raster.width=ww;raster.height=hh+17;paint(raster.getContext('2d'),ww,hh);cache.set(key,raster);}
 c.save();c.imageSmoothingEnabled=false;c.drawImage(raster,x-6,y-76);c.restore();
}
export function drawMapleAwningPost(c,f){
 if(f.destroyed||f.intactFurnitureSections&&!f.intactFurnitureSections.some(r=>f.x+f.w/2>=r.x&&f.x+f.w/2<r.x+r.w&&f.y+f.h/2>=r.y&&f.y+f.h/2<r.y+r.h))return;
 const x=f.x+f.w/2,y=f.y+f.h/2,z=f.awningPostHeight;
 rect(c,x-7,y-2,14,6,'#353d3666');rect(c,x-6,y-z,12,z+4,'#574332');
 rect(c,x-4,y-z+1,8,z,'#a67f55');rect(c,x-4,y-z+1,2,z-3,'#d4b384');
 rect(c,x+3,y-z+1,1,z-3,'#73553e');rect(c,x-7,y-5,14,7,'#775f48');rect(c,x-6,y-5,12,2,'#d4b384');
 rect(c,x-7,y-z,14,5,'#5c5340');rect(c,x-6,y-z,12,1,'#c9c2a5');
}
