/** Small details follow the animated chest and remain on the visible side. */
export function mapleTailoring(c,p,d,role){
 if(d>=3&&d<=5)return;
 const x=Math.round(p.chest.x+(d===2?-2:d===6?2:d===7?3:-3));
 const y=Math.round(p.chest.y-2);
 const dot=(color,dx,dy,w,h)=>{c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h)};
 if(role==='sheriff'){
  dot('#48302c',-2,-1,5,4);dot('#48302c',-1,-2,3,6);
  dot('#c58b39',-2,0,5,2);dot('#eec66d',-1,-1,3,4);
  dot('#fff0aa',0,-2,1,3);dot('#805329',0,1,1,1);
 }else if(['banker','innkeeper','postmaster'].includes(role)){
  dot('#55402f',-1,0,3,4);dot('#dcb65f',-1,0,3,2);
  dot('#e8cc82',1,-2,1,3);dot('#f5d98d',0,1,1,1);
 }else{
  dot('#725036',-2,1,5,3);dot('#b68b52',-2,0,5,1);
  dot('#e4c383',0,1,1,1);
 }
}
