// Detached upholstery, frame, stuffing, and cloth at the missing floor section.
const shards=[
 [.32,.34,0,[
  ['#29352855',-6,2,13,4],['#2c433a',-6,-2,12,5],['#2c433a',-5,-4,9,8],
  ['#486750',-5,-3,9,6],['#719073',-4,-3,6,3],['#a1bc93',-4,-3,5,1],
  ['#b2a485',3,-2,3,2],['#b2a485',4,0,2,2],['#dfcca0',4,-2,2,1],['#dfcca0',5,1,2,1],
 ]],
 [.72,.68,1,[
  ['#30292355',-6,1,12,4],['#372c26',-6,-1,10,3],['#714e34',-5,-2,9,3],
  ['#a77b4f',-4,-2,7,1],['#714e34',3,0,2,1],['#b69368',4,-1,2,1],['#a77b4f',5,1,2,1],
 ]],
 [.27,.74,2,[
  ['#352f2755',-3,1,7,2],['#81715f',-3,-1,6,3],['#b2a485',-2,-2,4,3],
  ['#e2d1a5',-1,-2,2,2],['#b2a485',2,0,2,1],
 ]],
 [.72,.28,3,[
  ['#2c433a',-3,-1,6,2],['#486750',-2,-2,4,2],['#719073',0,-2,2,1],['#719073',1,1,2,1],
 ]],
];

export const sofaFragmentColors=['#719073','#b2a485','#714e34'];

export function paintSofaDebris(c,r,index){
 if(r.w<5||r.h<5)return;
 const scale=Math.min(1,r.w/27,r.h/27);
 const alternate=index%2===1,stagger=index%3-1;
 c.save();c.beginPath();c.rect(r.x,r.y,r.w,r.h);c.clip();
 for(const [u,v,turn,parts] of shards){
  c.save();
  c.translate(Math.round(r.x+r.w*(alternate?1-u:u)),Math.round(r.y+r.h*v+stagger*(u>.5?-2:2)*scale));
  c.scale(scale,scale);c.rotate(((turn+index)%4)*Math.PI/2);
  for(const [color,x,y,w,h] of parts){c.fillStyle=color;c.fillRect(x,y,w,h);}
  c.restore();
 }
 c.restore();
}
