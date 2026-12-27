import {poleBroken,courtStructures} from './maple-court.mjs';
import {anchor,sway,spans,cableHeight,poleView,tip} from './maple-power.mjs';

const ink='#30252c',iron='#35404a',light='#ffeabb';
function box(c,color,x,y,w,h){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function line(c,color,x,y,u,v,w=1){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
 c.fillStyle=color;
 for(let i=0;i<=n;i++)c.fillRect(Math.round(x+(u-x)*i/n-w/2),Math.round(y+(v-y)*i/n-w/2),w,w);
}
export function paintPole(c,g,i,view=poleView(i)){
 const b=(...args)=>box(c,...args),l=(...args)=>line(c,...args);
 b('#25203255',-12,-2,26,6);
 if(poleBroken(g,i)){
  b(ink,-8,-6,16,10);b('#865235',-6,-6,11,8);
  for(const [x,h] of [[-7,10],[-4,6],[-1,8],[2,5],[5,11]]){
   b('#563831',x,-h,3,h);b('#efbb76',x,-h,2,4);
  }
  for(const x of [-17,13,19])l('#aa7146',x,2,x+5,-2,2);
  return;
 }
 const {x,y}=view;
 function tank(){
  c.save();c.translate(Math.round(x*.66),-103+Math.round(y*.55));
  for(const s of [-6,6]){
   b(iron,s-2,-23,5,10);b('#6ba9a3',s-3,-21,7,3);b(light,s-2,-21,3,1);
   l(iron,s,-23,s*1.5,-29,2);
  }
  b(ink,-11,-15,23,31);b(ink,-8,-17,17,35);
  b('#526570',-9,-13,19,27);b('#859996',-8,-12,14,26);
  b('#b4bcaa',-7,-12,9,25);b('#e2d9b1',-6,-11,3,22);
  for(const j of [-15,12]){
   b(iron,-12,j,25,4);b('#a6b6ad',-10,j,18,2);b('#d7d9bf',-8,j,8,1);
  }
  b('#577077',-10,-16,21,2);b('#cbd0b4',-7,-17,15,2);
  b(iron,-3,-5,8,9);b('#f2b445',-2,-4,6,7);
  b(ink,1,-3,2,2);b(ink,0,-1,2,1);b(ink,-1,0,2,2);
  c.restore();
 }
 if(y<0)tank();
 b(ink,-8,-144,16,147);b(ink,-6,-151,12,10);
 b('#68402f',-6,-144,12,145);b('#995d39',-5,-144,8,143);
 b('#c8874b',-5,-144,4,141);b('#e5ac65',-5,-149,2,138);
 b('#a46a43',-4,-150,8,5);b('#f3cb89',-4,-150,7,2);
 for(const j of [-112,-78,-39,-16]){
  b('#78442d',0,j,2,14);b('#a26237',-4,j+6,1,7);b('#593429',2,j+4,2,4);
 }
 for(const j of [-110,-88,-65,-10]){
  b(ink,-9,j,18,5);b('#586473',-8,j,15,3);b('#acb0a0',-6,j,6,1);b(light,-4,j+1,2,2);
 }
 for(const side of [-1,1]){
  l(iron,0,-114,x*side*.85,-134+y*side*.85,4);
  l('#89918b',-1,-115,x*side*.85,-135+y*side*.85,1);
 }
 for(const [dy,col,w] of [[0,ink,10],[0,'#925835',7],[-2,'#e0a05b',3],[-3,light,1]])
  l(col,-1.23*x,-136-1.23*y+dy,1.23*x,-136+1.23*y+dy,w);
 for(const s of [-1,1]){
  const u=s*x,v=s*y-147;
  b(iron,u-4,v-5,9,13);
  for(const k of [-4,0,4]){
   b('#22323b',u-6,v+k,13,4);b('#499396',u-5,v+k,10,2);b('#b4f2d8',u-4,v+k,4,1);
  }
  b(light,u-2,v+10,3,2);
 }
 if(y>=0)tank();
 const cuts=courtStructures(g.trainTest?.finalGame).poles?.[i].sectionDamage?.[0]?.damage||0;
 if(cuts){b(ink,-8,-8,cuts/5+2,4);b('#ffcb7d',-7,-8,cuts/5,2);}
}
function sparks(c,x,y,t){
 const f=Math.floor(t*14);
 box(c,'#4ddaff44',x-7,y-7,14,14);
 for(let k=0;k<5;k++){
  const a=f*2.4+k*3.8,r=9+(f*17+k*7)%13,u=Math.cos(a),v=Math.sin(a);
  const col=k%2?'#86edff':'#ffda69';
  line(c,col,x,y,x+u*6,y+v*6,2);
  line(c,col,x+u*6,y+v*6,x+u*10-v*4,y+v*10+u*4);
  line(c,'#defaff',x+u*10-v*4,y+v*10+u*4,x+u*r,y+v*r);
  box(c,col,x+u*(r+4),y+v*(r+4),2,2);
 }
 box(c,'#fffde4',x-3,y-3,6,6);
}
export function paintCables(c,g,bounds){
 c.save();
 const alpha=c.globalAlpha;
 for(const s of spans){
  const {x,y,dx,dy,length,index}=s;
  if(Math.max(x,x+dx)+80<bounds.left||Math.min(x,x+dx)-80>bounds.right||
     Math.max(y,y+dy)+70<bounds.top||Math.min(y,y+dy)-180>bounds.bottom)continue;
  for(const side of [-1,1]){
   const end=e=>poleBroken(g,index+e)?tip(g,s,e,side):{...anchor(s,e,side),z:147};
   const a=end(0),b=end(1),steps=Math.ceil(length/4);
   let px=a.x,py=a.y-a.z;
   for(let j=1;j<=steps;j++){
    const t=j/steps,u=a.x+(b.x-a.x)*t;
    const wave=sway(g.time,index,t,side);
    const z=Math.max(0,a.z+(b.z-a.z)*t-(147-cableHeight(length,t))+wave);
    const v=a.y+(b.y-a.y)*t-z;
    c.globalAlpha=alpha*(g.players.some(p=>Math.abs(u-p.x)<24&&v>p.y-38&&v<p.y+3)?.22:.87);
    line(c,'#272432',px,py,u,v,2);px=u;py=v;
   }
   c.globalAlpha=alpha;
   for(const q of [a,b])if(q.live){
    c.globalAlpha=alpha*(g.players.some(p=>p.wireShockUntil>g.time&&Math.hypot(p.x-q.x,p.y-q.y)<40)?.26:1);
    sparks(c,q.x,q.y-q.z,g.time+side+index);
   }
   c.globalAlpha=alpha;
  }
 }
 c.restore();
}

export function paintShock(c,p,time){
 const frame=Math.floor((1+p.wireShockUntil-time)*12+.001),flip=frame%2?1:-1;
 c.save();c.translate(Math.round(p.x)+flip,Math.round(p.y));
 const joints=[[-4,-21,-9,-23+flip*3,-12,-28+flip*4],[4,-21,9,-24-flip*3,12,-27-flip*4],
  [-2,-10,-6,-6,-5,-1+flip],[2,-10,6,-7,7,-2-flip]];
 const black='#131122',bone='#fffce5';
 for(const [col,w] of [['#81eaff',7],[black,5],[bone,2]]){
  if(col===bone&&frame%3===2)break;
  for(const [x,y,u,v,a,b] of joints){
   line(c,col,x,y,u,v,w);line(c,col,u,v,a,b,w);
  }
  if(col!==bone){
   box(c,col,-w,-34,w*2,11);box(c,col,-w+1,-24,w*2-2,15);
   continue;
  }
  box(c,bone,-4,-33,8,7);box(c,bone,-3,-26,6,2);
  for(const x of [-3,1])box(c,black,x,-31,2,3);
  box(c,black,-1,-27,2,1);box(c,bone,-1,-23,2,14);
  for(const y of [-21,-18,-15,-11])box(c,bone,-3,y,6,1);
 }
 for(const s of [-1,1]){
  const x=s*(13+2*flip),y=-15+s*flip*3;
  line(c,'#ffdb54',x,y-6,x-3*s,y,2);line(c,bone,x-3*s,y,x+2*s,y-1,2);
  line(c,'#ffd653',x+2*s,y-1,x-2*s,y+6,2);
 }
 c.restore();
}
