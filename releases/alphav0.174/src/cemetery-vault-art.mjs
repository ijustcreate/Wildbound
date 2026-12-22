import {drawBlueCryptBase} from './mausoleum-art.mjs';
import {vaultFloor as floor,vaultOrigin,stairs,vaultColors} from './cemetery-vaults.mjs';


function memorial(c,x,y,index){
 const [cloth,trim]=vaultColors[index];
 const box=(u,v,w,h,color)=>{c.fillStyle=color;c.fillRect(x+u,y+v,w,h);};
 for(const side of [-1,1]){
  const u=side*72;
  box(u-15,-58,30,52,'#081928');
  box(u-13,-60,26,46,'#304258');
  box(u-12,-61,23,40,'#567083');
  box(u-10,-59,19,36,'#22384e');
  box(u-8,-58,15,33,'#40596d');
  box(u-2,-53,4,18,'#839597');box(u-6,-49,12,3,'#839597');
  box(u-11,-16,21,2,'#63717c');
  const b=side*33;
  box(b-12,-71,24,3,'#a38654');
  for(let i=-9;i<=9;i++){
   box(b+i,-68,1,39-Math.abs(i),i%7===0?'#192539':cloth);
   box(b+i,-31-Math.abs(i),1,2,trim);
  }
  box(b-1,-60,3,17,trim);box(b-5,-56,11,3,trim);
 }
 box(-22,-11,44,23,'#0a1825');box(-20,-20,40,25,'#384d60');
 box(-23,-23,46,11,'#607b88');box(-22,-24,44,3,'#9aa7a1');
 box(-15,-10,30,11,'#13283b');box(-11,-8,22,2,'#b79a65');box(-7,-4,14,1,'#88774c');
 for(let i=0;i<7;i++){
  const u=i*5-15,v=-21-(i%3)*2;
  box(u,v,6,5,cloth);box(u+1,v,3,2,trim);
 }
}
export function drawVaults(c,bounds,time,story){
 const {x,y}=vaultOrigin,tile=floor.tile;
 c.save();
 c.fillStyle='#050d19';c.fillRect(bounds.left-1,bounds.top-1,bounds.right-bounds.left+2,bounds.bottom-bounds.top+2);
 c.translate(x,y);
 drawBlueCryptBase(c,floor,time,{
  minX:Math.max(0,Math.floor((bounds.left-x)/tile)-1),maxX:Math.min(floor.width-1,Math.ceil((bounds.right-x)/tile)),
  minY:Math.max(0,Math.floor((bounds.top-y)/tile)-1),maxY:Math.min(floor.height-1,Math.ceil((bounds.bottom-y)/tile))
 });
 for(const [i,s] of stairs.entries()){
  const u=s.x-x,v=s.y-y;
  memorial(c,u,v-216,i);
  if(i===3&&story?.shell===1){
   const y=v-253+Math.round(Math.sin(time*3)*2);
   const glow=c.createRadialGradient(u,y,1,u,y,29);
   glow.addColorStop(0,'#8dfaeaab');glow.addColorStop(1,'#46d8cd00');
   c.fillStyle=glow;c.fillRect(u-30,y-30,60,60);
   for(let k=-3;k<=3;k++){
    c.fillStyle=k%2?'#ffbf94':'#fff9d9';
    c.fillRect(u+2*k,y-4+Math.abs(k),2,10-2*Math.abs(k));
   }
   c.fillStyle='#ffd79b';c.fillRect(u-3,y+5,6,2);
  }
  c.fillStyle='#061625';c.fillRect(u-33,v-24,66,48);
  for(let j=0;j<7;j++){
   c.fillStyle=j%2?'#476170':'#385060';c.fillRect(u-24,v+15-6*j,48,5);
   c.fillStyle='#b6ad86';c.fillRect(u-24,v+15-6*j,48,1);
  }
  for(const side of [-1,1]){
   c.fillStyle='#254052';c.fillRect(u+side*29-4,v-23,8,46);
   c.fillStyle='#caa974';c.fillRect(u+side*29-4,v-23,8,3);
  }
  const glow=c.createRadialGradient(u,v-25,1,u,v-25,79);
  glow.addColorStop(0,'#ffe49170');glow.addColorStop(1,'#ffd48200');
  c.fillStyle=glow;c.fillRect(u-80,v-105,160,160);
 }
 c.restore();
}
