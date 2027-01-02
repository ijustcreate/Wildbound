// Native-pixel remains. The two old visitors are objects, never enemy actors.
export function drawArcadeFelixRemains(c,o){
 c.save();c.translate(Math.round(o.x),Math.round(o.y));
 const p=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const shadow='#292332',dark='#504633',bone='#a59b77',light='#d9cba1',shade='#81755a';
 p(-9,-1,19,8,'#28233180');
 const slumped=o.id==='slumped';
 if(slumped){
  // Seated at the front-right room corner, with feet at the ground anchor
  // (not extending through the bottom floor border). Skull tilts toward
  // the shoulder, rib cage folds, both knees bend against the wall.
  p(-12,-3,20,5,'#151c2b90');p(-8,-1,12,3,'#272531');
  p(0,-21,8,8,dark);p(-1,-20,8,6,bone);p(0,-20,5,2,light);
  p(0,-17,2,2,shadow);p(4,-17,2,2,shadow);p(2,-15,1,2,shadow);p(1,-14,5,2,shade);p(2,-14,3,1,light);
  p(3,-13,3,10,dark);p(3,-12,2,8,shade);p(4,-11,1,6,light);
  for(const [y,x,w] of [[-12,0,6],[-10,-1,8],[-8,-2,8],[-6,-2,7]]){p(x,y,w,1,bone);p(x,y,2,1,light);}
  p(0,-11,2,5,dark);p(-1,-10,2,5,light);p(-1,-6,3,2,bone);p(2,-4,3,1,shade);
  p(6,-11,2,6,bone);p(7,-6,2,4,shade);p(5,-2,3,1,light);
  // One bent leg extends away from the wall; other is tucked near the hip.
  p(0,-5,5,3,dark);p(-3,-5,5,2,bone);p(-5,-6,3,2,light);p(-6,-5,2,4,bone);
  p(-8,-2,4,2,shade);p(-9,-1,5,1,light);
  p(3,-3,5,2,shade);p(3,-2,3,2,bone);p(1,-1,4,1,light);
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


// Rest the actual native rig horizontally on the existing wide couch, with
// pillow and quilt registered to its top surface. No substitute sprite.
export function drawArcadeFelixSleeper(c,actor,bed,time,animator,size=43){
 const x=bed.x,y=bed.y;
 const r=(a,b,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x+a),Math.round(y+b),w,h);};
 c.save();c.beginPath();c.rect(x-23,y-18,47,18);c.clip();
 // Native D5 sleep is already horizontal, head left and bent legs right.
 // Do not rotate it a second time (that would stand it upright).
 animator.draw(c,{...actor,x,y:y-6,animationAction:'sleep',faceX:-Math.SQRT1_2,faceY:-Math.SQRT1_2,jumpHeight:0,groundHeight:0,moving:false,walking:false,speechMouth:0},time,size);
 c.restore();
 // Folded quilt tucks over the torso/legs while leaving the real beanie,
 // face and arm exposed. A one-pixel breathing shift stays on the mattress.
 const rise=Math.round(Math.sin(time*2.1)*.65);
 r(-2,-14+rise,22,10-rise,'#334b50');r(-1,-13+rise,20,8-rise,'#557f7d');
 r(0,-12+rise,18,2,'#789997');r(1,-7,18,2,'#476c6c');
 for(let i=2;i<18;i+=5){r(i,-10+rise,1,3,'#82a4a0');r(i+1,-7,1,2,'#3e5c60');}
 r(-2,-14+rise,3,10-rise,'#a3b8a5');r(-2,-13+rise,2,7-rise,'#c2d1b6');r(-1,-4,20,1,'#2d444c');
 c.save();c.fillStyle='#d7dabf';c.textAlign='center';c.textBaseline='alphabetic';
 for(let i=0;i<2;i++){c.globalAlpha=.60+.25*Math.sin(time*2+i);c.font='bold '+(6-i)+'px monospace';c.fillText('z',x-13+i*4,y-20-i*5-Math.sin(time*2.4+i)*2);}
 c.restore();
}
