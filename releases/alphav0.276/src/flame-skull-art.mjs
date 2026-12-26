import {drawSpectralTrail} from './cemetery-night.mjs';

const ink='#25453e',shade='#527467',mid='#96b39e',bone='#d1dec0',light='#f0f3d4',
 hollow='#243c35',eye='#72f54a',spark='#d7ff9b',tooth='#d9d5ad';
const tau=Math.PI*2;
export const SKULL_PIXEL_SIZE=1;
export const SKULL_TRAIL_SCALE=5.1;
export function skullFacing(x=0,y=1){
 const index=(Math.round(Math.atan2(x,y)/(Math.PI/4))+8)%8;
 return ['S','SE','E','NE','N','NW','W','SW'][index];
}

// Polygon scan conversion on the native two-unit pixel grid.
function poly(c,points,color){
 c.fillStyle=color;
 const min=Math.min(...points.map(p=>p[1])),max=Math.max(...points.map(p=>p[1]));
 for(let y=min;y<max;y++){
  const yy=y+.5,hits=[];
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [ax,ay]=points[j],[bx,by]=points[i];
   if((ay<=yy&&by>yy)||(by<=yy&&ay>yy))hits.push(ax+(yy-ay)*(bx-ax)/(by-ay));
  }
  hits.sort((a,b)=>a-b);
  for(let i=0;i+1<hits.length;i+=2){const x=Math.ceil(hits[i]-.5),end=Math.ceil(hits[i+1]-.5);if(end>x)c.fillRect(x,y,end-x,1);}
 }
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function socket(c,points,x,y,t){
 poly(c,points,hollow);
 rect(c,x,y,3,2,eye);rect(c,x+1,y,1,1,spark);
 c.save();c.globalCompositeOperation='screen';c.globalAlpha*=.35+.1*Math.sin(t*3);
 const g=c.createRadialGradient(x+1,y+1,0,x+1,y+1,5);
 g.addColorStop(0,'#8dff59');g.addColorStop(1,'#6cff2900');
 c.fillStyle=g;c.fillRect(x-4,y-4,10,10);c.restore();
}
function front(c,t,jaw){
 poly(c,[[7,4],[12,2],[21,2],[26,5],[29,10],[29,17],[27,20],[25,23],[22,25],[10,25],[7,23],[4,19],[3,12],[4,8]],ink);
 poly(c,[[8,5],[13,3],[21,3],[25,6],[27,10],[27,17],[24,21],[21,23],[11,23],[7,20],[5,16],[5,10]],mid);
 poly(c,[[7,8],[12,4],[20,4],[24,6],[25,10],[20,12],[13,11],[6,13]],bone);
 poly(c,[[9,7],[14,4],[20,4],[18,6],[12,7],[7,10]],light);
 poly(c,[[20,5],[22,7],[21,9],[23,11],[22,11],[20,9],[21,7],[19,5]],mid);
 poly(c,[[5,14],[9,12],[14,13],[14,16],[11,19],[7,18]],shade);
 poly(c,[[18,13],[23,12],[27,14],[25,18],[21,19],[18,16]],shade);
 socket(c,[[6,14],[10,13],[14,15],[12,18],[8,18]],8,15,t);
 socket(c,[[18,15],[22,13],[26,14],[24,18],[20,18]],21,15,t);
 poly(c,[[16,16],[18,20],[14,20]],hollow);
 poly(c,[[5,18],[9,19],[12,20],[11,22],[8,22]],bone);
 poly(c,[[20,20],[24,19],[27,18],[24,22],[21,22]],bone);
 rect(c,12,21,8,2,shade);
 for(let x=12;x<20;x+=2)rect(c,x,22,1,2,tooth);
 c.save();c.translate(0,jaw);
 poly(c,[[9,22],[11,23],[12,25],[20,25],[22,23],[24,22],[23,27],[20,29],[12,29],[9,27]],ink);
 poly(c,[[10,23],[12,25],[20,25],[22,23],[22,26],[19,28],[13,28],[10,26]],mid);
 rect(c,13,26,6,1,bone);c.restore();
}
function profile(c,t,jaw){
 // Facing east, with the occipital bone to the west.
 poly(c,[[5,5],[10,2],[18,2],[23,5],[25,9],[25,14],[29,17],[28,19],[24,19],[25,23],[21,25],[12,25],[8,22],[5,18],[3,12]],ink);
 poly(c,[[6,6],[11,3],[18,3],[22,6],[23,10],[23,15],[27,17],[24,18],[23,22],[19,24],[12,23],[8,20],[5,15]],mid);
 poly(c,[[6,8],[11,4],[18,4],[22,7],[21,11],[15,13],[8,12],[5,14]],bone);
 poly(c,[[8,7],[12,4],[18,4],[16,6],[10,8],[6,11]],light);
 poly(c,[[14,13],[19,11],[23,13],[22,17],[18,19],[14,17]],shade);
 socket(c,[[15,14],[19,12],[23,14],[21,17],[17,18]],18,14,t);
 poly(c,[[24,15],[27,17],[24,18]],hollow);
 poly(c,[[10,17],[14,18],[17,20],[21,19],[23,20],[21,22],[15,22],[11,20]],bone);
 rect(c,19,21,5,2,shade);for(let x=19;x<24;x+=2)rect(c,x,21,1,3,tooth);
 c.save();c.translate(0,jaw);
 poly(c,[[10,20],[13,22],[15,25],[21,25],[24,23],[24,26],[21,28],[15,28],[11,25]],ink);
 poly(c,[[11,21],[14,24],[16,26],[21,26],[23,24],[22,26],[19,27],[15,27],[12,24]],mid);
 rect(c,16,25,5,1,bone);c.restore();
}
function quarter(c,t,jaw){
 poly(c,[[6,5],[11,2],[19,2],[25,6],[27,11],[27,15],[29,18],[26,20],[24,24],[20,26],[11,25],[7,22],[4,16],[4,10]],ink);
 poly(c,[[7,6],[12,3],[19,3],[24,7],[25,11],[25,15],[27,18],[24,20],[22,23],[18,24],[10,22],[6,16]],mid);
 poly(c,[[7,8],[12,4],[19,4],[23,7],[23,11],[17,13],[10,12],[6,14]],bone);
 poly(c,[[9,7],[13,4],[19,4],[16,6],[11,8],[7,11]],light);
 poly(c,[[8,15],[12,12],[17,13],[17,17],[13,19],[9,18]],shade);
 socket(c,[[9,15],[13,13],[17,15],[15,18],[11,18]],12,15,t);
 socket(c,[[20,14],[24,13],[26,15],[24,18],[21,18]],22,15,t);
 poly(c,[[19,16],[22,20],[18,20]],hollow);
 poly(c,[[6,18],[11,19],[15,21],[14,23],[10,22]],bone);
 rect(c,16,21,8,2,shade);for(let x=16;x<24;x+=2)rect(c,x,22,1,2,tooth);
 c.save();c.translate(0,jaw);
 poly(c,[[10,22],[14,24],[17,25],[22,25],[25,22],[24,27],[20,29],[15,28],[11,26]],ink);
 poly(c,[[11,23],[15,25],[18,26],[22,26],[24,24],[22,27],[16,27],[12,25]],mid);
 rect(c,16,26,5,1,bone);c.restore();
}
function rear(c,angle,jaw){
 const side=angle==='NE';
 c.save();c.translate(0,jaw*.65);
 poly(c,[[10,21],[14,23],[21,22],[24,20],[23,25],[19,28],[13,27],[10,25]],ink);
 poly(c,[[11,22],[15,24],[21,23],[23,22],[21,25],[18,27],[14,26]],shade);
 rect(c,14,25,5,1,mid);c.restore();
 poly(c,[[7,5],[12,2],[21,2],[26,6],[28,12],[27,18],[24,23],[20,26],[12,26],[7,22],[4,16],[4,10]],ink);
 poly(c,[[8,6],[13,3],[20,3],[25,7],[26,12],[25,18],[21,23],[13,24],[8,20],[6,15]],mid);
 poly(c,[[8,8],[13,4],[20,4],[24,7],[23,13],[18,17],[10,16],[6,12]],bone);
 poly(c,[[9,7],[14,4],[20,4],[16,6],[11,9],[7,11]],light);
 poly(c,[[7,17],[11,19],[17,20],[22,18],[24,17],[22,22],[18,24],[12,23]],shade);
 rect(c,13,22,7,2,mid);rect(c,15,24,4,2,shade);
 poly(c,[[16,5],[17,8],[15,11],[17,14],[15,17],[14,14],[15,11],[14,8]],mid);
 if(side){poly(c,[[24,12],[27,14],[29,18],[26,20],[23,22],[22,19]],bone);
  rect(c,25,16,2,2,hollow);rect(c,25,16,1,1,eye);}
}
function trailPoint(history,age,head){
 if(!history?.length)return head;
 const target=history[0].t-age;
 for(let i=1;i<history.length;i++){
  const a=history[i-1],b=history[i];
  if(b.t<=target){const f=(a.t-target)/(a.t-b.t||1);return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};}
 }
 return null;
}
export function drawFlameSkull(c,e,t){
 const fade=e.hp<=0?Math.max(0,1-(e.deathTimer||0)/1.5):1;if(!fade)return;
 const head={x:e.x,y:e.y-26+Math.sin(t*2.6)*3};
 const phase=e.flameSkull?.phase||1;
 c.save();c.globalAlpha*=fade;
 const history=e.flameSkull?.trail;
 drawSpectralTrail(c,head,age=>{
  const q=history?.length?trailPoint(history,age,history[0]):
   {x:head.x-(e.faceX||0)*age*45,y:head.y-(e.faceY||0)*age*35};
  const curl=Math.sin(age*8-t*3)*age*4;
  return {x:q.x-(e.faceY||0)*curl,y:q.y+(e.faceX||0)*curl};
 },t,1,1,SKULL_TRAIL_SCALE);
 c.save();c.globalCompositeOperation='lighter';
 const halo=c.createRadialGradient(head.x,head.y,11.5,head.x,head.y,28.5);
 halo.addColorStop(0,'#49eac52a');halo.addColorStop(.43,'#55efbf25');halo.addColorStop(1,'#42e9cf00');
 c.fillStyle=halo;c.fillRect(head.x-28.5,head.y-28.5,57,57);c.restore();
 c.translate(Math.round(head.x)-16*SKULL_PIXEL_SIZE,Math.round(head.y)-15*SKULL_PIXEL_SIZE);
 c.scale(SKULL_PIXEL_SIZE,SKULL_PIXEL_SIZE);c.imageSmoothingEnabled=false;
 const facing=skullFacing(e.faceX,e.faceY),mirror=['SW','W','NW'].includes(facing);
 if(mirror){c.translate(32,0);c.scale(-1,1);}
 const jaw=Math.round((1+Math.sin(t*(4+phase)+.5))*1.1);
 if(facing==='S')front(c,t,jaw);
 else if(facing==='SE'||facing==='SW')quarter(c,t,jaw);
 else if(facing==='E'||facing==='W')profile(c,t,jaw);
 else rear(c,facing==='N'?'N':'NE',jaw);
 c.restore();
}
