import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {isHockeySkates,isHockeyStick,HOCKEY_PUCK,PUCK_SUMMONER} from './hockey-items.mjs';
const palettes={
 hockey_stick_pink:['#572f46','#a84d79','#de83b2','#f7c1d7'],
 hockey_stick_wood:['#41362e','#8d603b','#bd915e','#e8c48a'],
 hockey_stick_blue:['#263c56','#3f6a9a','#70a7d6','#b8d9f2'],
 hockey_stick_gray:['#383f49','#66727b','#9da6af','#d7e2e7'],
 hockey_skates_pink:['#4c2f46','#984d77','#d877a9','#f2b2cf'],
 hockey_skates_teal:['#234647','#347d80','#57b9b0','#a8e5d6'],
};
const ink='#282d35',rubber='#3d4650',black='#29313a',steel='#7d9dae',shine='#d5f0f2',tape='#e1d5c5';
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const line=(c,a,b,w,color)=>pixelLine(c,a,b,color,w);
const point=(x,y)=>({x,y});
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function hockeyBlade(c,heel,toe,material){
 const dx=toe.x-heel.x,dy=toe.y-heel.y,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
 const edge=(a,x,y)=>point(a.x+ux*x-uy*y,a.y+uy*x+ux*y);
 // Slightly curved black taped blade, squared heel and rounded toe.
 const contour=[edge(heel,-.8,-2.0),edge(toe,-1.25,-2.1),edge(toe,1.0,-1),edge(toe,1,1.0),edge(toe,-1,2),edge(heel,.1,1.7)];
 pixelPolygon(c,contour,ink);
 line(c,edge(heel,.6,-.45),edge(toe,-.8,-.45),2,material);
 line(c,edge(heel,1,.9),edge(toe,-1,.9),1,'#64707a');
}
// Shared authored shaft and blade geometry. The possession solver uses the
// same heel/toe as the native equipment painter, not a larger attack sector.
export function hockeyStickGeometry(hand,d,project,gripAxis=null,gripZ){
 const length=gripAxis?Math.hypot(...gripAxis):0;
 const axis=length>.01?gripAxis.map(v=>v/length):[.17,-.29,.942];
 const lower=Math.max(14,Math.min(25,Number.isFinite(gripZ)?(gripZ-1.5)/Math.max(.60,axis[2]):20));
 const offset=(v,dx=0,dy=0,dz=0)=>[axis[0]*v+dx,axis[1]*v+dy,axis[2]*v+dz];
 const at=v=>{const q=project(v,d);return point(hand.x+q.x,hand.y+q.y);};
 return {top:at(offset(12)),heel:at(offset(-lower)),toe:at(offset(-lower,5.5,10.5,-.2))};
}
export function drawHockeyStick(c,id,hand,d,project,gripAxis=null,carry=false,gripZ){
 const mat=palettes[id];if(!mat)return false;
 const {top,heel,toe}=hockeyStickGeometry(hand,d,project,gripAxis,gripZ);
 line(c,top,heel,3,mat[0]);line(c,top,heel,1.6,mat[2]);line(c,point(top.x-.4,top.y),point(heel.x-.4,heel.y),.65,mat[3]);
 // Distinct tape at the upper grip and thin color band above the black blade.
 line(c,top,mix(top,heel,.16),2,id==='hockey_stick_wood'?tape:rubber);
 if(id==='hockey_stick_wood')for(const f of [.04,.09,.14]){const a=mix(top,heel,f);rect(c,a.x-.6,a.y,1,1,'#71695c');}
 else line(c,mix(top,heel,.22),mix(top,heel,.29),2,mat[3]);
 line(c,mix(heel,top,.13),heel,2,rubber);
 hockeyBlade(c,heel,toe,black);return true;
}
export function drawHockeySkate(c,id,anchor,d,side){
 const mat=palettes[id],x=Math.round(anchor.x),y=Math.round(anchor.y);
 const r=(xx,yy,w,h,col)=>rect(c,x+xx,y+yy,w,h,col);
 const f=[0,-1,-1,-1,0,1,1,1][d],rear=d>=3&&d<=5,profile=d===2||d===6;
 // Compact reinforced ankle pad tumbles into a low hockey toe, not a tall figure boot.
 r(-2,-5,5,5,mat[0]);r(-1,-4,3,4,mat[2]);r(-1,-4,1,3,mat[3]);r(1,-3,1,3,mat[1]);
 if(f){
  const toe=f<0?-5:-2,w=profile?8:7;
  r(toe,-1,w,3,ink);r(toe+1,-1,w-2,2,rear?mat[1]:mat[2]);r(f<0?toe+1:toe+w-2,0,1,1,mat[3]);
  r(toe,2,w,1,black);r(toe+1,3,1,1,rubber);r(toe+w-2,3,1,1,rubber);
  r(toe,4,w,1,steel);r(toe+1,4,w-2,1,shine);r(toe-1,3,1,1,steel);r(toe+w,3,1,1,steel);
  if(!rear){r(-1,-3,3,1,tape);r(-1,-1,2,1,tape);}
 }else{
  r(-3,-1,7,3,ink);r(-2,-1,5,2,rear?mat[1]:mat[2]);r(-2,2,5,1,black);
  r(-1,3,3,1,steel);r(0,4,1,1,shine);
  if(!rear){r(-1,-3,3,1,tape);r(-1,-1,3,1,tape);}else r(0,-4,1,4,mat[1]);
 }
}
export function paintHockeyItem(ctx,id,size=48){
 const scale=size/48,r=(x,y,w,h,col)=>{const a=Math.round(x*scale),b=Math.round(y*scale);ctx.fillStyle=col;ctx.fillRect(a,b,Math.max(1,Math.round((x+w)*scale)-a),Math.max(1,Math.round((y+h)*scale)-b));};
 const p={fillStyle:'',fillRect(x,y,w,h){r(x,y,w,h,this.fillStyle);}};
 if(isHockeyStick(id)){
  const mat=palettes[id]; const a=point(8,4),b=point(30,36),toe=point(43,32);
  line(p,a,b,4,mat[0]);line(p,a,b,2,mat[2]);line(p,point(8,3),point(29,35),1,mat[3]);
  line(p,a,mix(a,b,.19),3,id==='hockey_stick_wood'?tape:rubber);
  if(id==='hockey_stick_wood')for(const f of [.05,.10,.15]){const q=mix(a,b,f);rect(p,q.x,q.y,1,1,'#776d62');}
  line(p,mix(a,b,.82),b,3,rubber);hockeyBlade(p,b,toe,black);return true;
 }
 if(isHockeySkates(id)){
  const mat=palettes[id];
  const boot=(x,y)=>{
   r(x+2,y,11,2,mat[0]);r(x+1,y+2,14,11,mat[0]);r(x+3,y+2,10,10,mat[2]);r(x+3,y+2,3,8,mat[3]);r(x+11,y+4,3,9,mat[1]);
   r(x+1,y+11,19,7,ink);r(x+1,y+15,25,7,ink);r(x+3,y+12,15,5,mat[2]);r(x+3,y+16,21,4,mat[2]);r(x+17,y+15,5,1,mat[3]);r(x+3,y+19,21,2,mat[1]);r(x+1,y+21,25,2,black);
   for(const k of [5,8,11]){r(x+8,y+k,5,1,tape);}
   r(x+4,y+23,3,3,rubber);r(x+20,y+23,3,3,rubber);r(x+1,y+26,24,2,steel);r(x+2,y+27,22,1,shine);r(x,y+24,2,2,steel);r(x+25,y+24,2,2,steel);
  };
  boot(4,4);boot(15,13);return true;
 }
 if(id===HOCKEY_PUCK||id===PUCK_SUMMONER){
  if(id===PUCK_SUMMONER){
   r(19,4,10,2,'#9d794f');r(17,6,14,3,'#f3cb80');r(16,9,3,7,'#d79b55');r(29,9,3,7,'#d79b55');
   r(12,14,24,20,'#583e35');r(10,18,28,12,'#583e35');r(13,15,22,18,'#c79556');r(14,17,20,15,'#f0c886');
  }
  const x=id===PUCK_SUMMONER?15:8,y=id===PUCK_SUMMONER?19:14,w=id===PUCK_SUMMONER?18:32,h=id===PUCK_SUMMONER?10:17;
  r(x+3,y,w-6,2,ink);r(x+1,y+2,w-2,3,ink);r(x,y+4,w,h-5,ink);r(x+3,y+h-1,w-6,2,ink);
  r(x+2,y+3,w-4,5,'#65717b');r(x+4,y+3,w-8,2,'#87929b');r(x+2,y+8,w-4,Math.max(1,h-9),black);
  r(x+3,y+h-2,w-6,1,'#59616b');
  if(id===PUCK_SUMMONER){r(33,28,2,4,'#e7dba7');r(32,29,4,2,'#fff6d1');}
  return true;
 }
 return false;
}
