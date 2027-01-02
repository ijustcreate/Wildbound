import {projectPoint} from './actor-projection.mjs';
import {pixelVolume,pixelLine,pixelPolygon} from './pixel-shapes.mjs';
const shift=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const ivory={body:'#cdc9bb',shade:'#8b9291',light:'#f2e8d1',outline:'#3d464a'};
const gold={body:'#ba9761',shade:'#806747',light:'#ebcb87',outline:'#423d35'};
export function eagleNeck(c,pose,d){
 const chest=pose.chest,neck=pose.neck,head=pose.head,p=v=>projectPoint(v,d);
 pixelVolume(c,mix(chest,neck,.32),6.7,6.9,7.1,d,ivory);
 pixelVolume(c,mix(neck,head,.12),4.7,4.2,6.5,d,ivory);
 // Overlapping tapered feather locks attach to the breast and neck.
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const r=shift(mix(chest,neck,.15+i*.19),s*(4.7-i*.6),0,2);
  const tip=shift(r,s*.65,-2.8,-3.3),col=i%2?ivory.shade:ivory.body;
  pixelPolygon(c,[p(shift(r,-1.7,0,.3)),p(shift(r,1.7,0,.3)),p(tip)],col);
  pixelLine(c,p(shift(r,-.8,0,.6)),p(mix(r,tip,.66)),ivory.light,1);
 }
}
export function eagleHead(c,pose,d){
 const h=shift(pose.head,0,.65,.25),p=v=>projectPoint(v,d),front=d<3||d>5;
 const a=d*Math.PI/4,near=Math.sin(a)>=0?1:-1;
 const q=(x,y,z)=>p(shift(h,x,y,z)),poly=(v,col)=>pixelPolygon(c,v.map(([x,y,z])=>q(x,y,z)),col);
 pixelVolume(c,h,5.5,5,4.9,d,ivory);
 // Swept feather cheek and brow follow the actual rounded skull.
 for(const s of [-near,near]){
  poly([[s*3.7,-.2,1.4],[s*5,-1.5,-.8],[s*3.3,-4,-2.7],[s*3.1,-1.2,-2.1]],ivory.shade);
  pixelLine(c,q(s*3.5,-.2,1.7),q(s*3.1,-2.7,-1.1),ivory.light,1);
 }
 if(front){
  // Rounded hooked raptor beak with attached cere and a pointed maxilla.
  const root=[0,4.3,-.1],tip=[0,9.1,-.7],hook=[0,8.1,-4.3];
  const sides=[-near,near];for(const s of sides){
   poly([[s*2.2,4.1,1.3],[s*2.6,5.7,.7],tip,hook,[s*1.9,6.0,-2.4],[s*1.8,4.1,-1.1]],gold.outline);
   poly([[s*1.6,4.4,.95],[s*1.9,5.7,.55],[0,8.55,-.7],[0,7.8,-3.3],[s*1.5,5.9,-1.8]],s===near?gold.body:gold.shade);
  }
  poly([[-1.7,4.4,1.0],[1.7,4.4,1.0],[0,8.55,-.55]],gold.light);
  pixelLine(c,q(0,4.2,.55),q(0,7.9,-.4),gold.light,1);
  pixelLine(c,q(-1.5,5.5,-1.65),q(0,7.7,-2.1),gold.shade,1);
  pixelLine(c,q(1.5,5.5,-1.65),q(0,7.7,-2.1),gold.shade,1);
 }
 // Camera-near eye, not the hidden far eye. From directly behind the eyes
 // vanish behind the skull; rear diagonals retain only a visible brow edge.
 if(front)for(const s of [-1,1]){
  if(d!==0&&s!==near)continue;
  const e=q(s*4.15,2.6,1.1);
  c.fillStyle=ivory.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,3);
  c.fillStyle='#dca85c';c.fillRect(Math.round(e.x),Math.round(e.y)-1,2,2);
  c.fillStyle='#31343b';c.fillRect(Math.round(e.x),Math.round(e.y),1,1);
  pixelLine(c,q(s*2.7,2.8,3),q(s*4.65,2.2,2.2),ivory.light,1.4);
 }
}
export function eagleTalons(c,foot,d){
 const p=v=>projectPoint(v,d),a=shift(foot,0,0,-.15);
 pixelVolume(c,a,1.85,2,1.2,d,gold);
 for(const s of [-1,0,1]){const t=shift(a,s*1.9,2.4-Math.abs(s)*.2,-.45);pixelLine(c,p(a),p(t),gold.outline,2);pixelLine(c,p(a),p(t),gold.body,1.3);pixelLine(c,p(t),p(shift(t,0,.4,-.6)),'#45423f',1);}
 pixelLine(c,p(a),p(shift(a,0,-1.8,-.4)),gold.outline,1);
}
