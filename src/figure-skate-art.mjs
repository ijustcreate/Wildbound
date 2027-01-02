// White leather figure skates: ankle-fitted native sprites, steel runner and a distinct heel.
// Each directional row is built at gameplay density; no rotating an inventory image.
export function drawFigureSkate(c,anchor,d,side){
 const x=Math.round(anchor.x),y=Math.round(anchor.y),rear=d>=3&&d<=5,profile=d===2||d===6,diag=d===1||d===3||d===5||d===7;
 const f=d===1||d===2||d===3?-1:d===5||d===6||d===7?1:0;
 const r=(xx,yy,w,h,col)=>{c.fillStyle=col;c.fillRect(x+xx,y+yy,w,h)};
 const k='#3a424b',shadow='#b4c3c9',base='#e7f0ee',light='#ffffff',steel='#7295aa',shine='#d5ecf1';
 // Tapered upper, tall laced ankle boot; heel, toe and blade lie below the joint.
 r(-1,-6,3,1,k);r(-2,-5,5,5,k);r(-1,-5,3,4,base);
 r(-1,-5,1,3,light);r(1,-4,1,4,shadow);
 if(profile||diag){
  const toe=f<0?-5:-2,wide=profile?8:7;
  r(toe,-1,wide,3,k);r(toe+1,-1,wide-2,2,rear?shadow:base);
  r(f<0?toe+1:toe+wide-2,-1,1,1,light);
  if(!rear)r(f<0?-2:1,-3,1,2,steel);
  r(-1,2,1,1,k);r(f<0?-3:2,2,1,1,k);
  r(toe-1,3,wide+2,1,steel);r(toe,3,wide-1,1,shine);
  r(f<0?toe-1:toe+wide,2,1,1,steel);
 }else{
  r(-3,-1,7,3,k);r(-2,-1,5,2,rear?shadow:base);
  r(-1,-4,3,1,light);if(!rear)r(-1,-2,3,1,steel);
  r(-2,2,5,1,steel);r(-1,2,3,1,shine);r(0,3,1,2,shine);
  if(rear)r(0,-4,1,4,shadow);
 }
}
// Distinct 48px inventory pair, broad white planes, sole and silver runners.
export function paintFigureSkates(c,size=48){
 const factor=size/48;
 const r=(x,y,w,h,col)=>{c.fillStyle=col;const x0=Math.round(x*factor),y0=Math.round(y*factor);c.fillRect(x0,y0,Math.max(1,Math.round((x+w)*factor)-x0),Math.max(1,Math.round((y+h)*factor)-y0));};
 const ink='#3c4752',shadow='#9baeb7',base='#e0eceb',light='#fafffd',sole='#55636a',steel='#8faab9',polish='#e6f8fc';
 function boot(x,y){
  // Profile faces right. Angled calf to laced instep, rounded down toe, heel block.
  r(x+3,y,10,2,ink);r(x+2,y+2,13,13,ink);r(x+3,y+2,11,12,base);
  r(x+4,y+3,3,9,light);r(x+11,y+4,3,11,shadow);
  r(x+2,y+13,16,6,ink);r(x+1,y+18,24,7,ink);r(x+3,y+15,14,6,base);
  r(x+3,y+19,20,4,base);r(x+13,y+17,7,2,base);r(x+22,y+20,2,2,light);
  r(x+16,y+20,6,2,light);r(x+3,y+22,20,2,shadow);r(x+2,y+24,22,2,sole);
  r(x+9,y+5,5,2,shadow);r(x+9,y+9,5,2,shadow);r(x+10,y+13,5,2,shadow);
  r(x+9,y+5,4,1,light);r(x+10,y+9,4,1,light);r(x+11,y+13,4,1,light);
  r(x+4,y+26,4,3,sole);r(x+18,y+26,3,3,sole);
  r(x+2,y+29,25,2,steel);r(x+3,y+30,22,1,polish);r(x+25,y+27,2,2,steel);
  r(x+1,y+28,2,2,steel);
 }
 boot(5,3);boot(14,11);
}
