import {workshop,timber,leaf,stone,noise} from './brinebell-pixel-workshop.mjs';

const blankets={bluebed:['#435b73','#678ba0'],yellowbed:['#a7793e','#d3a85e'],redbed:['#934944','#bb7560'],quilt:['#986554','#bea174'],twinbeds:['#61765b','#94a975'],bunks:['#506c7c','#7296a1']};
function bed(b,x,y,w,h,k){
 const [dark,light]=blankets[k],bottom=y+h-2;
 b.box(x,bottom,w,h-4);b.box(x+1,y+13,w-2,11);
 for(const a of [x+2,x+w-5]){b.r(a,y+1,3,h-1,timber[1]);b.oval(a+1,y+1,2,2,timber[4]);b.r(a,y+6,1,h-10,timber[3]);}
 b.r(x+4,y+10,w-8,h-16,'#c4b897');b.oval(x+w/2,y+15,w*.33,5,'#f3e5c3');b.l(x+7,y+18,x+w-9,y+19,'#bfb19b');
 b.r(x+4,y+22,w-8,h-29,dark);b.r(x+6,y+22,w-13,h-31,light);
 for(let row=25;row<h-9;row+=9)for(let col=8;col<w-8;col+=8){
  const px=x+col+(row%2),py=y+row;
  if(k==='quilt')b.r(px-2,py-1,6,7,['#998782','#a85b4e','#d59e6d','#78879b'][(row+col/8)%4]);
  if(k==='bluebed')b.l(px,py-1,px,py+6,'#b3caca',2);
  b.l(px-2,py,px,py-2,'#cbc3a0');b.l(px,py-2,px+2,py,dark);b.r(px,py+1,1,1,'#e4d6ac');
 }
 b.l(x+5,y+22,x+w-6,y+22,'#e0d4ac');b.box(x,bottom-2,w,6);
}
function lavender(b,x,y,k,seed,h){
 const hanging=k==='hangingherbs',sign=hanging?1:-1;
 for(let i=0;i<9;i++){
  const n=noise(i,seed),dx=(i-4)*1.5,top=y+sign*(h*(.55+n*.45));
  b.l(x,y,x+dx,top,leaf[i%2+1]);
  for(let j=0;j<4;j++){
   const t=.43+j*.13,px=x+dx*t,py=y+(top-y)*t;
   b.l(px,py,px+(j%2?2:-2),py-sign*2,j<2?leaf[3]:'#866f93');
   if(j>1)b.r(px-1,py-1,2,2,i%3?'#ac87ad':'#d5bbd2');
  }
 }
 if(hanging){b.l(x-3,y+2,x+3,y+3,'#c8ab78');b.r(x-1,y-2,2,4,'#cfb88a');}
}
export function paintHarborInterior(c,k,w,h){
 const b=workshop(c);
 if(k==='lavenderRunner'){
  const mid=w/2,thread='#d9bd82',dark='#554352';
  for(let x=3;x<w-3;x+=2){b.r(x,1+x%3,1,h-2-x%3,'#c1a472');}
  b.r(1,4,w-2,h-8,dark);b.r(3,6,w-6,h-12,thread);b.r(4,7,w-8,h-14,'#745265');
  b.r(7,10,w-14,h-20,'#5d4359');
  for(let y=10;y<h-9;y+=5)for(const x of [5,w-6])b.r(x,y,1,2,thread);
  for(let y=22;y<h-13;y+=20){
   for(const side of [-1,1]){
    b.l(mid,y-9,mid+side*8,y,thread);b.l(mid+side*8,y,mid,y+9,thread);
    b.l(mid,y+2,mid+side*4,y-1,'#9cab83');b.r(mid+side*2,y-3,1,2,'#d9aec8');
   }
   b.r(mid,y-4,1,10,'#aba76d');b.r(mid-1,y-4,2,3,'#e8cadd');
  }
 }else if(blankets[k]){
  const pair=k==='twinbeds'||k==='bunks',bw=Math.min(pair?(w-8)/2:w-4,31),bh=Math.min(h-3,56);
  if(k==='bunks'){
   // Full length guest beds. Pull the blue privacy drapes back onto
   // the end posts so the cutaway still reads as two sleeping places.
   for(const x of [2,w-bw-2])bed(b,x,h-bh-2,bw,bh,'bluebed');
   b.beam(3,4,w-4,4,2);
   for(const x of [3,w-10]){
    b.poly([[x,5],[x+8,5],[x+4,23],[x+6,35],[x,35]],'#35566f');
    b.l(x+2,5,x+2,35,'#719cb1',2);b.r(x,22,6,2,timber[4]);
   }
  }else if(pair){bed(b,2,h-bh,bw,bh,k);bed(b,w-bw-2,h-bh,bw,bh,k);}else bed(b,(w-bw)/2,h-bh,bw,bh,k);
  if(['twinbeds','redbed','yellowbed'].includes(k)){
   const mid=k==='twinbeds'?w/2:w-9;b.beam(mid,3,mid+8,3,2);
   b.poly([[mid,4],[mid+8,4],[mid+5,22],[mid+7,35],[mid+1,33]],'#64765a');b.l(mid+3,5,mid+3,18,'#a6ab7d');b.r(mid+1,21,5,2,'#bea06b');
  }
 }else if(k==='bottles'){
  b.box(1,h-1,w-2,h-3);b.r(5,5,w-10,h-8,'#4e4636');
  for(let tier=0;tier<3;tier++){const y=Math.round((tier+1)*(h-5)/3);
   b.r(4,y,w-8,3,timber[1]);b.r(4,y-1,w-8,1,timber[4]);
   for(let i=0;i<Math.floor((w-12)/9);i++){const x=10+i*9,hh=Math.min(12,Math.floor(h/3)-4)-i%3;
    const colors=[['#265d6a','#56a8ab'],['#496445','#83a55e'],['#885327','#d2933e'],['#6d405b','#ae677d']][(tier+2*i)%4];
    const foot=y-2,wide=i%3?2:3;
    b.r(x-1,foot-hh,3,2,'#b38b58');b.r(x-1,foot-hh+2,3,3,colors[0]);b.r(x,foot-hh+1,1,3,'#d0e0c1');
    b.oval(x,foot-hh+5,wide,2,colors[1]);b.r(x-wide,foot-hh+5,wide*2+1,hh-5,colors[0]);
    b.r(x-wide,foot-hh+4,2,hh-5,colors[1]);b.r(x-wide,foot-hh+4,1,2,'#d9e1bf');
    if(i%3)b.r(x-1,y-5,3,2,'#d7cbaa');}
  }
 }else if(k==='mortar'){
  const top=h*.47;
  for(const x of [4,w-9]){b.beam(x,h-2,x,top+3,4);b.r(x+1,h-11,1,7,timber[4]);}
  b.box(1,top+9,w-2,13);for(let i=0;i<w/10;i++)b.l(5+i*9,top-1,8+i*9,top-1,timber[2]);
  b.r(6,top+6,w-12,6,'#69462e');
  for(const f of [.29,.71]){const x=w*f;b.r(x-w*.185,top+6,w*.37,5,'#976340');b.r(x-w*.17,top+6,w*.34,1,'#ba854d');b.oval(x,top+8,2,1,'#654329');b.r(x-1,top+7,2,1,'#dfb465');}
  b.r(w*.07,top-4,w*.13,12,'#ac8971');b.r(w*.08,top-4,w*.12,10,'#d8c4a3');b.r(w*.09,top+3,w*.1,1,'#916477');
  b.bottle(w*.17,top-2,'#629174',13);b.bottle(w*.10,top,'#688fa1',9);
  b.oval(w*.4,top,11,5,stone[1]);b.oval(w*.4,top-4,12,5,stone[3]);b.oval(w*.4,top-4,8,3,stone[1]);
  b.oval(w*.4,top+1,9,3,stone[2]);b.r(w*.4-6,top-1,4,2,stone[4]);
  b.oval(w*.4,top-3,6,2,'#485440');b.r(w*.4-3,top-4,3,1,leaf[3]);
  b.l(w*.4-2,top-5,w*.4+7,top-15,stone[1],4);b.l(w*.4-2,top-6,w*.4+6,top-15,stone[3],2);
  b.oval(w*.75,top-1,9,5,timber[1]);b.oval(w*.75,top-3,9,4,timber[3]);b.oval(w*.75,top-3,7,3,timber[1]);
  for(let i=0;i<5;i++)b.r(w*.75-6+i*3,top+1,1,1,timber[4]);
  lavender(b,w*.75,top-3,k,7,13);
 }else if(['herbbeds','herbpots','hangingherbs'].includes(k)){
  if(k==='hangingherbs'){b.beam(2,4,w-3,4,2);for(let i=0;i<5;i++){const x=8+(w-17)*i/4,y=9+i%3*3;b.l(x,5,x,y,'#a48b60');lavender(b,x,y,k,12+i,Math.min(h-y-3,20));}}
  else for(let i=0;i<(k==='herbpots'?3:4);i++){const x=k==='herbpots'?w*(i+.5)/3:w*(.25+i%2*.5),y=k==='herbpots'?h*.92:h*(i<2?.46:.96),rx=k==='herbpots'?Math.min(w*.14,15):w*.215;
   if(k==='herbpots')b.barrel(x,y,Math.min(rx,11),13,true);
   else{const depth=Math.max(12,h*.38);
    b.box(x-rx,y,rx*2,depth);b.r(x-rx+3,y-depth+3,rx*2-6,depth-8,'#574732');
    for(let row=0;row<Math.floor((depth-4)/9);row++){
     for(let col=0;col<Math.floor((rx*2-8)/10);col++){
      const seed=noise(row,col,i),xx=x-rx+8+col*10+seed*5,yy=y-depth+9+row*9+seed*3;
      b.oval(xx,yy,6,3,'#383b2c');b.oval(xx,yy-2,6,4,i===2?'#43614d':leaf[1]);
      for(let side=-1;side<=1;side++){
       const tip=yy-6-seed*4+side*2;
       b.l(xx,yy,xx+side*5,tip,i===2?'#688566':leaf[2],3);
       b.l(xx+side,yy-3,xx+side*5,tip-1,i===2?'#93aa78':leaf[3]);
       if(i===1){b.oval(xx+side*5,tip-3,1.3,3,'#816592');b.r(xx+side*5,tip-5,1,3,'#c9aace');}
      }
      if(i===3&&seed>.25){b.oval(xx,yy-6,2,2,'#ecd695');b.r(xx,yy-6,1,1,'#bb8135');}
     }
    }
    b.l(x-rx+1,y-2,x+rx-3,y-2,'#aa8052');b.r(x-rx+3,y-4,1,1,'#48423a');b.r(x+rx-5,y-4,1,1,'#48423a');}
   if(k==='herbpots')for(let j=-1;j<=1;j++)lavender(b,x+j*rx*.45,y-10,k,11+i+j,11+(i+j)%3*3);
  }
 }else return false;
 return true;
}
