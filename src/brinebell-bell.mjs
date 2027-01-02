import {brinebellBuildings,brinebellAt} from './brinebell-layout.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const swings=new WeakMap();
export function townBell(g){
 const d=g.trainTest?.design;
 if(!d?.wildLands||d.activeRoom)return;
 return brinebellBuildings(d).find(h=>h.key==='hall')?.furniture.find(f=>f.brinebellPart==='bell'&&!f.destroyed);
}
function contact(g,p,reach){
 if(!g.trainTest?.design?.wildLands||p.room||p.brinebellBoat||p.hp<=0)return;
 // Broad phase covers the actual village, not a stale landmark centre.
 if(!g.trainTest.design.liveEditPlacements&&!brinebellAt(p.x,p.y,reach+90))return;
 const f=townBell(g);if(!f)return;
 const x=f.x+f.w/2,y=f.y+f.h/2,d=Math.hypot(x-p.x,y-p.y);
 if(d<=reach)return {x,y,d,f};
}
export const canRingBell=(g,p)=>!!contact(g,p,59);
export function ringBell(g,p,reach=59,strike=false,spin=false){
 const hit=contact(g,p,reach);
 if(!hit||strike&&!spin&&((hit.x-p.x)*p.faceX+(hit.y-p.y)*p.faceY)<hit.d*.25)return false;
 const now=g.trainTest.time,realm=g.trainTest.activeTwilightReality?'twilight':'ordinary';
 let state=swings.get(hit.f);if(!state){state={};swings.set(hit.f,state);}
 const last=state[realm];if(last&&now-last.time<.32)return true;
 state[realm]={time:now,sign:p.x<hit.x?1:-1};g.onSound?.('brinebellToll',{x:hit.x,y:hit.y});return true;
}
// The yoke turns with the oak frame. Bell wall and clapper swing on separate pivots.
const profile=[[4,0],[8,2],[12,5],[13,10],[14,18],[17,26],[22,33],[25,35],[25,38],[23,40]];
const metal=['#3b4034','#596048','#84754c','#ab8c51','#cfac69','#e5c889'];
export function drawTownBell(c,f,time=0,previewSwing=null,twilight=false){
 const cx=Math.round(f.x+f.w/2),cy=Math.round(f.y+f.h*.55),yaw=((f.bellFacing??((f.artTurn||0)*2))*Math.PI/4);
 const swing=swings.get(f)?.[twilight?'twilight':'ordinary'];
 const cs=Math.cos(yaw),sn=Math.sin(yaw),age=time-(swing?.time??-Infinity);
 const a=previewSwing??(age>=0&&age<3.1?Math.sin(age*10.5)*Math.exp(-age*1.35)*.62*(swing?.sign||1):0);
 const pt=(x,y,z)=>({x:cx+x*cs-y*sn,y:cy+(x*sn+y*cs)*.55-z});
 const ln=(a,b,col,w=1)=>pixelLine(c,a,b,col,w);
 const beam=(a,b,w)=>{ln(a,b,'#493a2f',w+3);ln(a,b,'#94623c',w);ln({x:a.x-2,y:a.y-1},{x:b.x-2,y:b.y-1},'#c79a65',1);};
 const post=x=>{beam(pt(x,-11,2),pt(x,10,2),8);beam(pt(x,0,3),pt(x,0,62),7);
  beam(pt(x,0,48),pt(x*.65,0,61),4);ln(pt(x-3,0,9),pt(x+3,0,9),'#58625b',3);};
 const rear=sn>0?-33:33;post(rear);
 const project=(radius,drop,t)=>{const x=Math.cos(t)*radius,y=Math.sin(t)*radius;
  return pt(x*Math.cos(a)+drop*Math.sin(a),y,54+x*Math.sin(a)-drop*Math.cos(a));};
 const n=32,order=Array.from({length:n},(_,i)=>i).sort((i,j)=>Math.sin(yaw+(i+.5)*2*Math.PI/n)-Math.sin(yaw+(j+.5)*2*Math.PI/n));
 const cl=pt(Math.sin(a*1.7)*42,0,2+Math.abs(a)*5);ln(pt(Math.sin(a)*30,0,22),cl,'#5d5141',3);
 pixelPolygon(c,[{x:cl.x-4,y:cl.y-2},{x:cl.x+1,y:cl.y-4},{x:cl.x+5,y:cl.y},{x:cl.x+2,y:cl.y+4},{x:cl.x-3,y:cl.y+3}],'#756342');
 const lip=Array.from({length:n},(_,i)=>project(23,40,i*2*Math.PI/n));pixelPolygon(c,lip,'#493f32');
 // From above, the shoulder covers the far rim and the mouth.
 for(let k=profile.length-1;k>0;k--){const [r0,d0]=profile[k-1],[r1,d1]=profile[k];
  for(const i of order){const t=i*2*Math.PI/n,u=(i+1)*2*Math.PI/n,light=Math.cos(t+yaw-2.65);
   const band=k===2||k===7?1:0,index=Math.max(0,Math.min(5,Math.round(2+light*1.75)+band));
   pixelPolygon(c,[project(r0,d0,t),project(r0,d0,u),project(r1,d1,u),project(r1,d1,t)],metal[index]);}}
 pixelPolygon(c,order.map((_,i)=>project(4,0,i*2*Math.PI/n)),metal[4]);
 post(-rear);beam(pt(-39,0,62),pt(39,0,62),7);
 pixelPolygon(c,[pt(-42,-5,66),pt(42,-5,66),pt(42,5,66),pt(-42,5,66)],'#c79a65');
 for(const x of [-8,7]){ln(pt(x,0,65),pt(x,0,55),'#4d554d',4);ln(pt(x-1,0,62),pt(x-1,0,57),'#b6b392');}
 const rope=pt(23,6,12+a*7);ln(pt(25,0,58),rope,'#b69c68',2);ln(rope,{x:rope.x+2,y:rope.y+5},'#795931',3);
 if(age>=0&&age<1.9){for(let i=0;i<3;i++){const t=(age-i*.19)/1.25;if(t<0||t>1)continue;
  c.save();c.globalAlpha*=(1-t)*.86;
  for(const side of [-1,1]){let prev;for(let j=-4;j<=4;j++){const q=j*.17,v={x:cx+side*(28+34*t)*Math.cos(q),y:cy-29+(17+13*t)*Math.sin(q)};if(prev)ln(prev,v,i%2?'#c4d6bb':'#f1da9b',2);prev=v;}}
  c.restore();}}
}
