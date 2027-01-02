import {drawMerlinRobe} from './merlin-outfit-art.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const robe={ink:'#2d2638',dark:'#413345',base:'#5d495d',light:'#826779',trim:'#b29177'};
const fringe='#c89d6b',pearl='#e1d6ad',copper='#aa6c58',berry='#bc748e';
const fill=(c,x,y,w,h,color)=>{
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
};

export function drawTrelawneyRobe(c,pose,direction) {
  drawMerlinRobe(c,pose,direction,robe);
  const hem=Math.max(pose.footL.y,pose.footR.y)-2;
  const middle=(pose.footL.x+pose.footR.x)/2;
  for (const x of [-4,-1,2,5]) fill(c,middle+x,hem,1,1,'#a17886');
}

export function drawTrelawneyShawl(c,p,d,time) {
  const {x,y}=p.chest;
  const back=d>=3&&d<=5,side=d===2||d===6;
  const turn=d===0||d===4?0:d<4?-1:1;
  const narrow=side?.72:1;
  const point=(dx,dy)=>({x:x+dx*narrow,y:y+dy});
  const paint=(points,color)=>pixelPolygon(c,points.map(([dx,dy])=>point(dx,dy)),color);
  const dot=(dx,dy,color)=>fill(c,x+dx*narrow,y+dy,1,1,color);
  const tail=turn||1;
  const long=back?9:7;
  paint([[-3,-3],[3,-3],[8,-1],[9,2],[8,5],[tail*4,long],[0,6],[-7,6],[-9,2],[-8,-1]],'#342b42');
  paint([[-3,-2],[3,-2],[7,0],[8,2],[7,5],[tail*4,long-1],[0,5],[-6,5],[-8,2],[-7,0]],'#6e6c91');
  paint([[0,-2],[6,-1],[8,2],[7,5],[tail*4,long-1],[0,5],[3,2]],'#4f527c');
  paint([[-7,0],[-3,-2],[0,-2],[-2,0],[-5,2],[-7,3]],'#9c92b0');
  if (back) {
    paint([[-2,2],[0,0],[2,2],[0,5]],'#9a7e8b');
    dot(0,2,pearl);
  } else {
    paint([[-2,-2],[3,-2],[2,2],[1,6],[-1,5],[-2,2]],'#493447');
    for (const points of [ [[-4,-1],[-2,2],[0,3],[2,2],[3,-1]], [[-5,0],[-3,4],[0,6],[3,4],[4,0]] ]) {
      for (let i=1;i<points.length;i++) pixelLine(c,point(...points[i-1]),point(...points[i]),copper);
      for (const [dx,dy] of points) dot(dx,dy,dy>=3?pearl:berry);
    }
    fill(c,x,y+6,2,2,'#522c53');
    dot(0,6,'#f4bf9f');
  }
  const stars=[[-6,1],[-5,3],[-3,1],[4,1],[6,2],[6,4],[-7,3]];
  const sparkle=Math.floor(time*3)%stars.length;
  stars.forEach(([dx,dy],i)=>dot(dx,dy,i===sparkle?pearl:i%2?fringe:'#a8add0'));
  for (const [dx,dy] of [[-7,5],[-5,6],[-3,6],[3,long-1],[5,6],[7,5]]) {
    fill(c,x+dx*narrow,y+dy,1,2,dx<0?fringe:'#926f81');
  }
}

const glassesInk='#492f37',brass='#b98252',brassLight='#f1d59b';
const frontRim=[[-1,-3,3,1],[-2,-2,1,1],[2,-2,1,1],[-3,-1,1,3],[3,-1,1,3],[-2,2,1,1],[2,2,1,1],[-1,3,3,1]];
const profileRim=[[-1,-3,2,1],[-2,-2,1,1],[1,-2,1,1],[-3,-1,1,3],[2,-1,1,3],[-2,2,1,1],[1,2,1,1],[-1,3,2,1]];

export function drawTrelawneySpectacles(c,points,d,visible) {
  const profile=d===2||d===6,back=d>=3&&d<=5;
  const turn=d===0||d===4?0:d<4?-1:1;
  if (back) {
    if (turn) fill(c,points.head.x-turn*5,points.head.y,2,1,brass);
    return;
  }
  const lenses=['eyeL','eyeR'].filter(visible).map(name=>points[name]).sort((a,b)=>a.x-b.x);
  if (lenses.length===2) {
    const [left,right]=lenses;
    fill(c,left.x+2,(left.y+right.y)/2-1,Math.max(1,Math.round(right.x-left.x)-4),1,brassLight);
  } else if (profile && lenses.length) {
    const eye=lenses[0];
    fill(c,eye.x+(turn<0?2:-5),eye.y-1,3,1,brass);
  }
  for (const {x,y} of lenses) {
    const rim=profile?profileRim:frontRim;
    fill(c,x-2,y-1,profile?4:5,3,'#b9ceb5');
    fill(c,x-1,y-2,profile?2:3,1,'#dadcc2');
    fill(c,x-1+turn*.55,y-1,2,3,'#5d6951');
    fill(c,x+turn*.55,y,1,2,'#2c2931');
    for (const [rx,ry,w,h] of rim) fill(c,x+rx,y+ry,w,h,glassesInk);
    fill(c,x-1,y-3,profile?2:3,1,brassLight);
    fill(c,x-2,y-2,1,1,brass);
    fill(c,x-1,y-2,1,1,'#f7efcf');
    fill(c,x-1,y+3,2,1,brass);
  }
}
