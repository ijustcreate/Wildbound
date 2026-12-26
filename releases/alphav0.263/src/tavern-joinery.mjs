import {shape,line} from './diagon-shop-brush.mjs';

// Furniture is built in local coordinates and sampled every eighth turn.
export const joinery=['settle','bench','lantern','tap','tankard','coat','crate','stool'];
export function tavernPiece(c,kind,x,y,view=0){
 const a=view*Math.PI/4,cs=Math.cos(a),sn=Math.sin(a);
 const point=(u,v,h)=>[Math.round(x+u*cs-v*sn),Math.round(y+(u*sn+v*cs)*.57-h)];
 const oak=['#51342c','#78482f','#af7140'],iron=['#292233','#423a40','#75665a'],brass=['#976033','#c0883c','#ffd87d'];
 function board(u,v,h,w,d,z,colors=oak){
  const points=[[u,v],[u+w,v],[u+w,v+d],[u,v+d]],top=points.map(q=>point(...q,h+z)),base=points.map(q=>point(...q,h));
  for(const i of [cs>=0?2:0,sn>=0?1:3]){
   const j=(i+1)%4;
   shape(c,colors[i%2?0:1],[base[i],base[j],top[j],top[i]]);
   line(c,'#31242b',...base[i],...base[j]);
  }
  shape(c,colors[2],top);
 }
 const sides=cs>=0?[-1,1]:[1,-1];
 if(kind==='bench'||kind==='settle'||kind==='stool'){
  const r=kind==='stool'?6:16;
  for(const s of sides){
   for(const u of [-r,r-3])board(u,s*5-1,0,3,3,8);
   if(s<0&&r>6){
    for(const u of [-r,r-3])board(u,-7,6,3,3,14);
    for(let i=0;i<3;i++)board(-r,-7,10+i*4,2*r,3,3);
   }
  }
  for(let i=-1;i<=1;i++)board(-r-1,i*4-2,7,r*2+2,4,2);
  if(kind==='settle')board(-14,-3,9,28,9,3,['#692931','#953735','#c25a3e']);
 }else if(kind==='lantern'){
  board(-6,-5,0,12,10,3,iron);board(-2,-2,3,4,4,9,brass);
  board(-5,-4,12,10,8,2,iron);board(-4,-3,14,8,6,10,['#dc762c','#ffd363','#fff4b3']);
  for(const u of [-5,4])for(const v of [-4,3])board(u,v,13,1,1,11,iron);
  board(-6,-5,24,12,10,2,iron);board(-3,-3,26,6,6,2,brass);board(0,-1,28,1,2,3,iron);
 }else if(kind==='tap'){
  board(-4,-3,0,8,6,2,iron);board(-2,-2,2,4,4,11,brass);
  board(-2,-2,10,4,9,3,brass);board(-1,5,7,2,2,4,iron);board(-1,-1,13,2,2,5,oak);
  board(-2,-2,18,4,4,3,brass);
 }else if(kind==='tankard'){
  board(-3,-3,0,6,6,8,oak);board(-3,-3,6,6,6,2,brass);
  board(-3,-3,8,6,6,1,['#ecdca4','#fff5d4','#fffce3']);
  board(4,-1,2,1,2,5,brass);for(const h of [2,6])board(2,-1,h,3,2,1,brass);
 }else if(kind==='coat'){
  board(-15,-3,19,30,3,5);for(const u of [-11,0,11])board(u,0,21,2,4,2,brass);
  board(-10,0,2,9,4,20,['#5c3030','#953f35','#c06e43']);board(3,0,4,6,4,18,iron);
  for(let j=0;j<4;j++)board(-10,4,j*5+4,9,1,2,brass);
 }else if(kind==='crate'){
  for(let j=0;j<4;j++)board(-10,-7,j*4,20,14,3);
  for(let u of [-9,7])board(u,6,0,2,2,16,iron);
 }
}
