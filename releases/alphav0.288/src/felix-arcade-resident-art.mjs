// Native-pixel remains. The two old visitors are objects, never enemy actors.
export function drawArcadeFelixRemains(c,o){
 c.save();c.translate(Math.round(o.x),Math.round(o.y));
 const p=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const shadow='#292332',dark='#504633',bone='#a59b77',light='#d9cba1',shade='#81755a';
 p(-9,-1,19,8,'#28233180');
 const slumped=o.id==='slumped';
 if(slumped){
  p(-4,-12,9,9,dark);p(-3,-11,7,6,bone);p(-2,-10,5,2,light);p(-2,-7,2,2,shadow);p(2,-7,2,2,shadow);p(-1,-4,5,2,shade);
  p(-2,-3,6,9,dark);p(-1,-2,4,7,shade);for(const y of [-1,1,3])p(-4,y,10,1,bone);
  p(-6,-1,2,6,bone);p(6,-1,2,5,bone);p(-6,5,5,2,shade);p(5,4,6,2,light);
  p(-3,5,3,2,light);p(-4,7,2,5,bone);p(3,5,3,2,shade);p(5,7,2,5,bone);p(-5,12,4,1,shade);p(5,12,4,1,shade);
 }else{
  p(-7,-6,9,8,dark);p(-6,-5,7,6,bone);p(-5,-4,5,2,light);p(-5,-1,2,2,shadow);p(-1,-1,2,2,shadow);p(-4,2,5,2,shade);
  p(2,0,10,5,dark);p(2,1,9,2,shade);for(const x of [3,5,7,9])p(x,-1,1,6,bone);
  p(2,5,6,2,light);p(7,5,2,2,shade);p(10,4,4,2,bone);p(11,6,2,2,light);p(13,7,4,2,shade);p(9,8,7,2,bone);p(14,7,2,3,light);
 }
 c.restore();
}

export function drawFelixBeanie(c,h,d){
 const x=Math.round(h.x),y=Math.round(h.y-5),w=d===2||d===6?5:6;
 const r=(a,b,l,t,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,l,t);};
 r(-w,-3,2*w,6,'#332c29');r(-w+1,-5,2*w-2,3,'#332c29');r(-w+3,-6,2*w-6,2,'#332c29');
 r(-w+1,-3,2*w-2,4,'#73674c');r(-w+2,-4,2*w-4,2,'#8d7e5b');
 for(let i=-w+2;i<w-1;i+=2)r(i,-2,1,3,'#9d8964');
 r(-w,1,2*w,3,'#4c4537');r(-w+1,1,2*w-2,1,'#958160');
 if(d===0||d===1||d===7)r(w-3,2,2,1,'#c1a76c');
}
export function drawFelixFlannel(c,p,d){
 const x=p.chest.x,y=p.chest.y,dy=p.pelvis.y-y;
 const width=Math.max(3,Math.min(6,Math.abs(p.shoulderL.x-p.shoulderR.x)*.44+1));
 if(dy<=1)return;
 for(let row=1;row<dy-1;row+=1.5){
  const f=row/dy,center=x+(p.pelvis.x-x)*f,half=width*(1-.2*f);
  for(let j=-half;j<half;j+=1.5){
   c.fillStyle=((Math.round(row/1.5)+Math.round(j/1.5))&1)?'#80546b':'#4c3b52';
   c.fillRect(Math.round((center+j)*2)/2,Math.round((y+row)*2)/2,1.25,.75);
  }
 }
 if(d===0||d===1||d===7){c.fillStyle='#302c34';c.fillRect(Math.round(x*2)/2,y,1,Math.max(2,dy-1));}
}
