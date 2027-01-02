import {drawSpriteStackProp} from './sprite-stack-props.mjs';
const ink='#071a2d',dark='#0b2943',stone='#16445f',edge='#2b657b',lit='#38839a';
const r=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const seed=(x,y,n=0)=>((Math.imul(x+17,374761393)^Math.imul(y+31,668265263)^n)>>>0);
function line(c,x,y,xx,yy,color,width=1){const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let i=0;i<=n;i++)r(c,x+(xx-x)*i/n,y+(yy-y)*i/n,width,width,color);}
function ring(c,x,y,radius,color){for(let i=0;i<160;i++){const a=i*Math.PI/80;r(c,x+Math.cos(a)*radius,y+Math.sin(a)*radius,1,1,color);}}
function drawRuneCoffin(c,x,y,opened){
 const box=(dx,dy,w,h,color)=>r(c,x+dx,y+dy,w,h,color);
 // The warden carries the lid as a shield after waking.
 box(-14,6,29,7,ink);box(-11,12,23,3,ink);
 box(-12,7,25,5,edge);box(-10,11,21,2,stone);
 for(const side of [-1,1]){
  box(side*12-2,-15,5,27,ink);
  box(side*12-1,-13,3,23,edge);
 }
 for(let i=0;i<32;i++){
  const half=Math.min(13,8+i,9+Math.floor((31-i)/3));
  const top=i-23;
  box(-half-1,top+3,half*2+3,1,ink);
  box(-half,top,half*2+1,1,i<2?'#6194aa':edge);
  if(i>1&&i<30)box(-half+2,top,half*2-3,1,ink);
  if(!opened&&i>2&&i<29)box(-half+3,top,half*2-5,1,i<8?'#316581':'#22536d');
 }
 for(const dx of [-13,10]){
  box(dx,5,4,5,'#826845');box(dx,5,4,2,'#d9ba78');
 }
 if(opened){
  box(-6,-17,13,2,dark);box(-5,-14,11,1,dark);
  return;
 }
 for(const side of [-1,1]){
  line(c,x+side*6,y-18,x+side*9,y-14,'#bc9d64');
  line(c,x+side*9,y-13,x+side*6,y+1,'#8e815f');
  line(c,x,y-16,x+side*4,y-10,'#60c8d8');
  line(c,x+side*4,y-10,x,y-5,'#60c8d8');
 }
 box(-1,-12,3,5,'#a7eff0');box(0,-5,1,7,'#70bbce');
 box(-2,-2,5,1,'#70bbce');
}
export function blueCryptProp(c,p,time=0){const x=p.x,y=p.y,k=p.kind;if(k==='crypt_door'){
  for(const dx of [-22,17]){
    r(c,x+dx,y-35,6,40,ink);
    for(let i=0;i<5;i++){r(c,x+dx+1,y-33+i*8,4,7,stone);r(c,x+dx+1,y-33+i*8,4,1,edge);}
  }
  r(c,x-23,y-38,47,6,stone);r(c,x-22,y-37,45,2,edge);
  if(!p.opened){
    for(let i=-15;i<17;i+=5){r(c,x+i,y-32,3,35,ink);r(c,x+i,y-31,1,32,lit);}
    for(const h of [-23,-6]){r(c,x-17,y+h,35,4,ink);r(c,x-17,y+h,35,1,edge);}
    r(c,x-3,y-16,7,9,'#3ca1bc');r(c,x,y-14,2,5,ink);
  }
  return;
 }
 if(drawSpriteStackProp(c,k,x,y,time))return;if(k==='crypt_obelisk'){r(c,x-7,y-25,15,27,'#080e20');r(c,x-5,y-24,11,23,'#30364e');r(c,x-4,y-23,8,3,'#4b526a');r(c,x-3,y-15,6,10,'#171d33');r(c,x-2,y-14,1,6,'#58718b');r(c,x+1,y-14,2,2,'#426a86');r(c,x-8,y,17,3,'#3a4258');}else if(k==='crypt_abyss_altar'){r(c,x-13,y-8,27,13,'#080d21');r(c,x-11,y-10,23,12,'#434a63');r(c,x-9,y-9,18,8,'#28364e');r(c,x-5,y-15,11,8,'#092a2a');r(c,x-4,y-18,9,8,'#3a9c48');r(c,x-2,y-19,5,6,'#8cd96c');r(c,x-1,y-17,2,2,'#e6fba3');}else if(k==='crypt_web'){for(let i=0;i<6;i++){const a=i*Math.PI/12;line(c,x-5,y-7,x-5+Math.cos(a)*23,y-7+Math.sin(a)*23,'#52778b');}for(let n=1;n<=4;n++)for(let i=0;i<5;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;line(c,x-5+Math.cos(a)*n*5,y-7+Math.sin(a)*n*5,x-5+Math.cos(b)*n*5,y-7+Math.sin(b)*n*5,'#365a70');}}else if(k==='crypt_chain'){for(let n=0;n<11;n++){const xx=x+Math.sin(n*.23)*12,yy=y+n*3;r(c,xx,yy,4,3,ink);r(c,xx+1,yy,2,1,'#466b7b');r(c,xx+3,yy+1,1,2,'#245064');}}else if(k==='crypt_rubble'){for(let i=0;i<7;i++){const xx=x+(seed(i,2)%23)-11,yy=y+(seed(i,3)%11)-4;r(c,xx,yy,4+i%3,3,ink);r(c,xx,yy-1,4+i%3,2,i%2?stone:edge);}}else if(k==='crypt_crate'||k==='crypt_barrel'){const barrel=k==='crypt_barrel',w=barrel?11:17,h=barrel?17:18;r(c,x-w/2-1,y-h-1,w+2,h+3,ink);r(c,x-w/2,y-h,w,h,stone);for(let n=0;n<3;n++)r(c,x-w/2+2+n*(w-3)/3,y-h+2,1,h-3,dark);r(c,x-w/2,y-h,w,2,edge);if(barrel){r(c,x-w/2,y-h+5,w,2,ink);r(c,x-w/2,y-4,w,2,ink);}else{r(c,x-w/2+2,y-h+3,w-4,1,lit);r(c,x-w/2+2,y-4,w-4,1,edge);r(c,x-w/2+2,y-h+3,1,h-6,edge);r(c,x+w/2-3,y-h+3,1,h-6,edge);}}else if(k==='crypt_rune'){ring(c,x,y,46,'#225f84');ring(c,x,y,41,'#2789a8');ring(c,x,y,34,'#154b69');for(let i=0;i<12;i++){const a=i*Math.PI/6,xx=x+Math.cos(a)*38,yy=y+Math.sin(a)*38;r(c,xx,yy,2,2,'#4b9caf');line(c,xx,yy,xx+Math.cos(a+.6)*3,yy+Math.sin(a+.6)*3,'#3984a0');}}else if(k==='crypt_altar'){r(c,x-15,y-8,31,22,ink);r(c,x-14,y-8,29,18,stone);r(c,x-16,y-11,33,6,edge);r(c,x-14,y-10,29,3,lit);r(c,x-11,y-20,23,12,ink);r(c,x-10,y-19,21,11,'#22536d');r(c,x-8,y-17,17,8,'#326e83');}else if(k==='crypt_arch'){r(c,x-17,y-23,35,26,ink);for(let n=0;n<5;n++){r(c,x-18+n,y-22-n,3,26+n,stone);r(c,x+15-n,y-22-n,3,26+n,edge);}r(c,x-11,y-28,23,3,edge);}}
export function drawBlueCryptBase(c,s,time,{minX=0,maxX=s.width-1,minY=0,maxY=s.height-1,known=null}={}){const tile=s.tile||16,scale=tile/16,floor=(x,y)=>x>=0&&y>=0&&x<s.width&&y<s.height&&s.tiles[y*s.width+x]===1;c.save();c.scale(scale,scale);for(let ty=minY;ty<=maxY;ty++)for(let tx=minX;tx<=maxX;tx++){const i=ty*s.width+tx;if(known&&!known.has(i))continue;const x=tx*16,y=ty*16,n=seed(tx,ty,s.seed);if(s.tiles[i]===2){r(c,x,y,16,16,'#02040c');if(n%37===0)r(c,x+4,y+5,3,3,'#121728');if(floor(tx-1,ty)){r(c,x,y,3,16,'#242b43');r(c,x+3,y,2,16,'#101629');}if(floor(tx+1,ty)){r(c,x+13,y,3,16,'#242b43');r(c,x+11,y,2,16,'#101629');}if(floor(tx,ty-1)){r(c,x,y,16,4,'#2b334a');r(c,x,y+4,16,3,'#12182b');}continue;}if(floor(tx,ty)){r(c,x,y,16,16,'#0c2c43');r(c,x+1,y+1,15,15,(ty>=80?['#1c2036','#22273e','#252a42','#1b2035']:['#153e58','#19465e','#1c4860','#164056'])[n%4]);r(c,x+2,y+1,8+n%5,1,'#23546a');if(n%3===0)r(c,x+1,y+1,1,2,'#0e3249');r(c,x+2,y+15,12,1,'#10354b');if(!floor(tx,ty-1))r(c,x+1,y+1,15,3,'#0c2b42');if(!floor(tx-1,ty))r(c,x+1,y+3,2,12,'#103349');if(n%7===0){line(c,x+8,y+3,x+6,y+8,'#0a2c44');line(c,x+6,y+8,x+11,y+9,'#0a2c44');}if(n%11===0)r(c,x+11,y+4,2,1,'#2b5b6b');}else if([[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]].some(([dx,dy])=>floor(tx+dx,ty+dy))){r(c,x,y,16,16,'#061829');for(let row=0;row<2;row++){const offset=(ty+row)%2?5:0;r(c,x+1,y+row*7+1,14,6,row?'#12334f':'#1d4c67');r(c,x+1,y+row*7+1,14,1,'#2b657c');r(c,x+offset+4,y+row*7+2,1,5,'#0a263e');r(c,x+1,y+row*7+6,14,1,'#0a2438');}r(c,x+2,y+15,12,1,'#040f21');}}
 const visible=p=>!known||known.has(Math.floor(p.y/tile)*s.width+Math.floor(p.x/tile));for(const prop of s.decorations||[])if(visible(prop)){const gate=s.gates?.find(g=>g.id===prop.id);blueCryptProp(c,{...prop,x:prop.x/scale,y:prop.y/scale,opened:gate?.opened},time);}for(const torch of s.candles||[])if(visible(torch)){const x=torch.x/scale,y=torch.y/scale-(torch.y/tile>=80?16:0),flick=Math.sin(time*9+(torch.phase||0));c.save();c.globalAlpha=.07;for(let n=0;n<4;n++){c.fillStyle='#38cefa';if(c.ellipse&&c.fill){c.beginPath();c.ellipse(x,y-10,16+n*6,13+n*4,0,0,7);c.fill();}else r(c,x-16-n*6,y-23-n*4,32+n*12,26+n*8,'#38cefa');}c.restore();r(c,x-3,y-4,7,5,ink);r(c,x-2,y-4,5,2,edge);r(c,x-2,y-11,5,7,'#0586c5');r(c,x-1,y-13-flick,3,9,'#35ddff');r(c,x,y-10-flick,2,6,'#ddfff6');}
 const exit=s.exit;if(exit&&visible(exit)){const x=exit.x/scale,y=exit.y/scale;for(let n=0;n<8;n++){r(c,x-16,y-12+n*4,32,4,ink);r(c,x-15,y-12+n*4,30,2,n%2?stone:edge);}}if(s.coffin&&visible(s.coffin))drawRuneCoffin(c,s.coffin.x/scale,s.coffin.y/scale,s.coffin.opened);if(s.chest&&visible(s.chest)){const x=s.chest.x/scale,y=s.chest.y/scale;r(c,x-13,y-13,27,18,ink);r(c,x-11,y-11,23,14,'#18516c');r(c,x-12,y-(s.chest.opened?23:15),25,7,edge);r(c,x-9,y-14,3,18,'#bfae72');r(c,x+7,y-14,3,18,'#bfae72');r(c,x-2,y-8,5,6,'#f1dc8d');}c.restore();}
