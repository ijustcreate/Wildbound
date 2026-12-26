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
 // Finish visible swept locks on the back above generic head planes and
 // under the unchanged brim. A small tied low lock avoids a solid hair block.
 if(d>=3&&d<=5){
  const hx=Math.round(h.x),hy=Math.round(h.y),s=side(d)||1;
  const lock=(pts,col)=>shape(c,pts.map(([x,y])=>[hx+x*s,hy+y]),col);
  lock([[-4,-3],[-1,-5],[2,-3],[1,-1],[-2,2],[-3,5],[-4,3]],'#cc773e');
  lock([[1,-1],[4,-3],[5,0],[3,3],[0,6],[-1,5]],'#b65830');
  lock([[-2,4],[1,3],[2,6],[0,9],[-2,8]],'#b96132');
  r(c,hx-1,hy+7,3,1,'#6d362b');r(c,hx,hy+9,2,1,'#d0783e');
 }
 const x=Math.round(h.x+side(d)*(d===2||d===6?1:0)),y=Math.round(h.y-8);
 r(c,x-7,y+3,14,2,'#552d2a');r(c,x-5,y,10,4,'#934323');r(c,x-4,y-3,8,4,'#b54e25');
 r(c,x-3,y-5,6,3,'#c9602a');r(c,x-2,y-7,4,3,'#d67635');r(c,x-4,y+2,8,1,'#dfab48');
}

export function drawTrainPassengerMustache(c,p,d,style){
 if(style!=='brindle'||d>=3&&d<=5||!p.mouth)return;
 const q=p.mouth,s=d===2?-1:d===6?1:0;
 r(c,q.x-4+s,q.y-1,8,2,'#49322c');r(c,q.x-5+s,q.y,3,2,'#604033');r(c,q.x+2+s,q.y,3,2,'#604033');
}
/** Native Anya-specific auburn hair, tucked beneath existing hat. Draws
 * separately behind skull and across fringe in normal humanoid hair passes. */
export function drawAnyaTrainHair(c,h,d,pass){
 const x=Math.round(h.x),y=Math.round(h.y),mirror=side(d),back=d>=3&&d<=5,profile=d===2||d===6;
 const ink='#602b23',shade='#863a29',main='#a94a2b',hi='#ca7039';
 const rearOffset=back&&d!==4?mirror:0;
 const put=(p,color)=>shape(c,p.map(([a,b])=>[x+a+rearOffset,y+b]),color);
 const lock=(p,color)=>put(p.map(([a,b])=>[a*(mirror||1),b]),color);
 if(pass==='rear'){
  if(profile||d===1||d===7){
   lock([[-6,-5],[-3,-8],[2,-7],[4,-3],[2,2],[0,5],[-3,8],[-4,12],[-8,11],[-9,8],[-6,4],[-7,0]],ink);
   lock([[-6,-4],[-3,-6],[1,-6],[2,-3],[0,3],[-4,6],[-5,10],[-8,9],[-7,5]],shade);
   lock([[-5,-4],[-2,-5],[-1,-2],[-3,3],[-5,5],[-6,8],[-7,7]],main);
  }else{
   // This nape queue renders above the rear-facing skull. Its top starts
   // below the actual hat brim, and the broad swept masses need to live
   // in this layer rather than beneath it in the head's front pass.
   put([[-6,-3],[-4,-4],[3,-4],[6,-3],[7,1],[6,6],[3,8],[2,10],[0,12],[-3,10],[-4,7],[-7,4],[-7,0]],ink);
   put([[-5,-3],[-3,-3],[3,-3],[5,-2],[6,1],[5,5],[2,7],[1,10],[-2,9],[-3,6],[-6,3]],main);
   put([[-4,-2],[-1,-3],[2,-2],[1,0],[-2,3],[-3,5],[-4,3]],hi);
   put([[3,-2],[5,0],[4,3],[1,5],[-1,6],[0,3]],shade);
   put([[-2,5],[1,4],[2,7],[0,9],[-2,8]],hi);
   r(c,x-1+rearOffset,y+8,3,1,'#6d3628');r(c,x+rearOffset,y+9,2,2,main);
  }
  return true;
 }
 if(back){
  put([[-6,-5],[-4,-8],[3,-8],[6,-5],[7,-1],[5,5],[3,7],[-1,8],[-4,6],[-6,2]],ink);
  put([[-5,-4],[-3,-7],[3,-7],[5,-4],[6,-1],[4,4],[2,6],[-2,6],[-5,2]],main);
  put([[-4,-5],[-1,-6],[2,-5],[3,-2],[1,2],[-1,5],[-3,4],[-2,0]],hi);
  put([[3,-4],[5,-2],[4,2],[2,5],[1,6],[1,4]],shade);
  r(c,x-2,y+7,4,1,'#6d3628');r(c,x-1,y+8,2,2,main);
 }else if(profile||d===1||d===7){
  lock([[-6,-6],[-3,-8],[3,-7],[6,-4],[5,-2],[2,-4],[-1,-3],[-3,-1],[-4,4],[-6,7],[-7,3]],ink);
  lock([[-5,-5],[-3,-7],[3,-6],[5,-4],[3,-4],[0,-4],[-3,-2],[-4,3],[-6,5],[-6,1]],main);
  lock([[-4,-5],[-2,-6],[2,-6],[3,-5],[-1,-4],[-3,-2]],hi);
  r(c,x-5*mirror,y+2,1,3,shade);
 }else{
  put([[-6,-6],[-4,-8],[4,-8],[6,-6],[6,-3],[4,-2],[2,-4],[-1,-3],[-4,-2],[-6,-3]],ink);
  put([[-5,-6],[-3,-7],[3,-7],[5,-5],[4,-4],[2,-5],[-1,-4],[-3,-3],[-5,-4]],main);
  put([[-3,-6],[1,-6],[3,-5],[-1,-5]],hi);
  put([[-6,-3],[-4,-3],[-4,1],[-5,5],[-7,4]],main);put([[5,-3],[7,-1],[6,4],[4,6],[4,2]],main);
 }
 return true;
}
