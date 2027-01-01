import {box,cut,line,oval} from './regions/sister-temple/sister-pixels.mjs';
import {HIVE_VENTS} from './moonblossom-hive-expansion-layout.mjs';
const n=(x,y)=>{let v=Math.imul((x+33)^Math.imul(y+93,7919),0x45d9f3b);return ((v^(v>>>16))>>>0)/4294967296;};
const poly=(c,pts)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
export function drawHiveExpansionGround(c,floor){
 c.save();c.beginPath();c.rect(518,0,482,720);c.clip();
 box(c,518,0,482,720,'#0e1021');
 for(let y=0;y<720;y+=6)for(let x=518;x<1000;x+=6){const v=n(x,y);if(v>.52)box(c,x,y,6,6,v>.82?'#1e2036':'#16172b');}
 c.save();poly(c,floor);c.clip();
 box(c,518,0,482,720,'#493d54');
 for(let y=62;y<660;y+=4)for(let x=518;x<958;x+=6){const v=n(x,y),field=Math.sin(x*.016+y*.011)+Math.cos(y*.027-x*.014)+Math.sin(x*.045+y*.037)*.35;const palette=field>1?['#51425c','#57465f','#5e4c65']:field<-.7?['#30283e','#382e47','#44364d']:['#43364d','#4a3b53','#504159'];box(c,x,y,6,4,palette[v>.78?2:v>.27?1:0]);if(v>.92)box(c,x+2,y+1,2,1,'#786278');}
 // A broad bevel follows the real contour. Keep the crossing itself clear.
 c.lineJoin='round';poly(c,floor);c.strokeStyle='#241c31';c.lineWidth=25;c.stroke();c.strokeStyle='#423049';c.lineWidth=14;c.stroke();c.strokeStyle='#6b4e65';c.lineWidth=5;c.stroke();for(let k=0;k<floor.length;k++){const a=floor[k],b=floor[(k+1)%floor.length];if(a[0]<518&&b[0]<518)continue;const d=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/Math.max(1,d),ny=-(b[0]-a[0])/Math.max(1,d);for(let u=4;u<d-2;u+=8+n(k,u)*7){const x=a[0]+(b[0]-a[0])*u/d,y=a[1]+(b[1]-a[1])*u/d,depth=5+n(k+19,u)*8;line(c,'#302237',[[x,y],[x-nx*depth,y-ny*depth]],3);line(c,'#92677a',[[x+1,y-1],[x-nx*depth*.45+1,y-ny*depth*.45-1]],1);}}
 const chambers=[[711,185,115,83],[822,523,104,88]];
 for(const [x,y,rx,ry] of chambers){for(let i=0;i<11;i++){const a=i*6.28/11,px=x+Math.cos(a)*rx,py=y+Math.sin(a)*ry;line(c,'#3a2c45',[[px,py],[px-(px-x)*.12,py-(py-y)*.14],[px-(px-x)*.2,py-(py-y)*.22]],5);line(c,'#74516c',[[px,py],[px-(px-x)*.12,py-(py-y)*.14]],2);}}
 // Small seams are texture only; physical obstacles have separate art.
 for(let i=0;i<135;i++){const x=532+Math.floor(n(i,12)*416),y=75+Math.floor(n(i,27)*570),w=3+Math.floor(n(i,82)*7);line(c,'#3d3049',[[x,y],[x+w,y+2],[x+w+4,y+1]],1);}
 c.restore();c.restore();
}
export function drawHiveExpansionRock(c,o){const {x,y,rx,ry}=o;oval(c,x,y+2,rx+3,ry+2,'#20172f99');cut(c,'#241b33',[[x-rx,y-8],[x-rx+4,y-28],[x-3,y-43],[x+rx-7,y-34],[x+rx,y-8],[x+rx-3,y+ry-3],[x-rx+2,y+ry-2]]);cut(c,'#66506b',[[x-rx+3,y-12],[x-rx+7,y-27],[x-3,y-39],[x+6,y-33],[x+3,y-10],[x-rx+3,y-1]]);cut(c,'#45364f',[[x+6,y-33],[x+rx-6,y-28],[x+rx-2,y-7],[x+rx-4,y+ry-4],[x+3,y+4],[x+3,y-10]]);line(c,'#a77b91',[[x-rx+7,y-27],[x-3,y-38],[x+6,y-33]],2);line(c,'#96647a',[[x-9,y-18],[x-4,y-9],[x-7,y],[x+1,y+6]],2);for(let k=0;k<54;k++){const a=x-rx+5+Math.floor(n(k,o.seed)*Math.max(1,rx*2-10)),b=y-28+Math.floor(n(k+89,o.seed)*31);if(Math.abs(a-x)<rx*(b<y-14?.58:.83)){box(c,a,b,1+(k%4===0),1,k%3?'#56425d':'#987489');}}line(c,'#32273d',[[x+4,y-25],[x+9,y-15],[x+7,y-6],[x+rx-5,y-1]],2);}
let cache;
function sprites(){if(cache)return cache;cache=new Map();for(const facing of ['down','left','up']){const im=document.createElement('canvas');im.width=64;im.height=64;const c=im.getContext('2d');c.translate(32,32);if(facing==='left')c.rotate(Math.PI/2);if(facing==='up')c.rotate(Math.PI);oval(c,0,1,26,14,'#23182e');cut(c,'#39263e',[[-25,6],[-23,-8],[-16,-23],[-5,-27],[9,-25],[21,-14],[25,6],[17,12],[-16,12]]);cut(c,'#120e21',[[-17,6],[-15,-7],[-8,-17],[5,-20],[14,-13],[18,6],[11,11],[-11,11]]);line(c,'#84617e',[[-24,3],[-20,-12],[-12,-22],[1,-25],[14,-20],[21,-10]],3);for(let k=-2;k<=2;k++){const x=k*8;line(c,'#72516b',[[x,-22+Math.abs(k)*3],[x-2,-12+Math.abs(k)*2]],2);}line(c,'#754661',[[-17,8],[-8,12],[4,12],[15,8]],2);cache.set(facing,im);}return cache;}
export function drawHiveVents(c,g,time){const pending=g.trainTest?.moonblossomHiveExpansion?.pending;for(const v of HIVE_VENTS){c.drawImage(sprites().get(v.facing),v.x-32,v.y-32);if(pending?.vent===v.id){const a=.5+.5*Math.sin(time*15);c.save();c.globalAlpha=.45+a*.55;oval(c,v.x,v.y,3+a*2,2,'#eab284');for(let i=0;i<4;i++){const u=(time*.8+i*.25)%1;box(c,v.spawn.x+Math.floor((v.exit.x-v.spawn.x)*u)+i-2,v.spawn.y+Math.floor((v.exit.y-v.spawn.y)*u),2,2,'#a77891');}c.restore();}}}
