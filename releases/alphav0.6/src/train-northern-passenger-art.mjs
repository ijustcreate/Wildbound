import {pixelPolygon} from './pixel-shapes.mjs';

const r=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const shape=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const side=d=>d>=5?1:d>=1&&d<=3?-1:0;

export function drawTrainPassengerCoat(c,p,d,style){
 const x=p.chest.x,y=p.chest.y,waist=p.pelvis.y,half=Math.max(3,Math.abs(p.shoulderL.x-p.shoulderR.x)*.46),profile=d===2||d===6,back=d>=3&&d<=5;
 if(style==='jasper'){
  shape(c,[[x-half-1,y-3],[x-2,y-6],[x+2,y-6],[x+half+1,y-3],[x+half,waist-1],[x+2,waist+1],[x-half,waist-1]],'#344d3e');
  if(!back){shape(c,[[x-half,y-3],[x-2,y-5],[x, y-3],[x-1,waist-1],[x-half+1,waist-1]],'#467451');shape(c,[[x+half,y-3],[x+2,y-5],[x,y-3],[x+1,waist-1],[x+half-1,waist-1]],'#56835c');r(c,x-1,y-3,2,3,'#efe2c8');for(const dy of [1,4])r(c,x+2,dy+y,1,1,'#d4b566');}
  else{r(c,x-half+1,y-1,2,waist-y+1,'#456f50');r(c,x+half-2,y-1,2,waist-y+1,'#456f50');}
 }else if(style==='anya'){
  shape(c,[[x-half-2,y-3],[x-2,y-6],[x+2,y-6],[x+half+2,y-3],[x+half+1,waist+10],[x+half-2,waist+14],[x,waist+11],[x-half+2,waist+14],[x-half-1,waist+9]],'#a95024');
  shape(c,[[x-half,y-3],[x-2,y-5],[x+2,y-5],[x+half,y-3],[x+half-1,waist+8],[x+1,waist+10],[x-half+1,waist+8]],'#d99b31');
  if(!back){r(c,x-1,y-2,2,waist-y+8,'#f2cf62');for(const dy of [0,3,6])r(c,x+2,y+dy,1,1,'#925126');}
  r(c,x-half-2,y-1,3,6,'#e0ad3e');r(c,x+half-1,y-1,3,6,'#efbf4a');
 }else if(style==='brindle'){
  shape(c,[[x-half-2,y-3],[x-2,y-6],[x+2,y-6],[x+half+2,y-3],[x+half+1,waist+4],[x-half-1,waist+4]],'#50382f');
  shape(c,[[x-half,y-3],[x-2,y-5],[x+2,y-5],[x+half,y-3],[x+half-1,waist+2],[x-half+1,waist+2]],'#86503a');
  if(!back){shape(c,[[x-4,y-2],[x+4,y-2],[x+3,waist+1],[x-3,waist+1]],'#bd8a35');r(c,x-1,y,2,1,'#ead078');for(const dy of [3,6])r(c,x,dy+y,1,1,'#60472e');}
  else if(!profile)r(c,x-2,y+1,4,1,'#6a4434');
 }
}

export function drawTrainPassengerHat(c,h,d,style){
 if(style!=='anya')return;
 const x=Math.round(h.x+side(d)*(d===2||d===6?1:0)),y=Math.round(h.y-8);
 r(c,x-7,y+3,14,2,'#552d2a');r(c,x-5,y,10,4,'#934323');r(c,x-4,y-3,8,4,'#b54e25');
 r(c,x-3,y-5,6,3,'#c9602a');r(c,x-2,y-7,4,3,'#d67635');r(c,x-4,y+2,8,1,'#dfab48');
}

export function drawTrainPassengerMustache(c,p,d,style){
 if(style!=='brindle'||d>=3&&d<=5||!p.mouth)return;
 const q=p.mouth,s=d===2?-1:d===6?1:0;
 r(c,q.x-4+s,q.y-1,8,2,'#49322c');r(c,q.x-5+s,q.y,3,2,'#604033');r(c,q.x+2+s,q.y,3,2,'#604033');
}
