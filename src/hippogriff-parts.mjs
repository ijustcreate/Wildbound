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
 const h=shift(pose.head,0,.4,-.25),p=v=>projectPoint(v,d),front=d<3||d>5;
 pixelVolume(c,h,4.9,4.6,4.3,d,ivory);
 // Broad feathered cheeks with a short swept nape, no horse ears/muzzle.
 for(const s of [-1,1]){
  const a=shift(h,s*3,0,1.6),b=shift(h,s*4,-1,-.7),tip=shift(h,s*2.7,-4,-3.3);
  pixelPolygon(c,[p(a),p(b),p(tip),p(shift(h,s*2.4,-1,-2))],ivory.shade);
  pixelLine(c,p(a),p(mix(a,tip,.75)),ivory.light,1);
 }
 if(!front)return;
 const root=shift(h,0,3.4,-.15),tip=shift(h,0,8.1,-1.3),hook=shift(h,0,7,-4.0);
 pixelPolygon(c,[p(shift(root,-2.15,0,.7)),p(shift(root,2.15,0,.7)),p(tip),p(hook),p(shift(root,-1.4,1,-1.25))],gold.outline);
 pixelPolygon(c,[p(shift(root,-1.3,.1,.4)),p(shift(root,1.3,.1,.4)),p(shift(tip,0,-.45,0)),p(shift(hook,0,-.2,.7))],gold.body);
 pixelLine(c,p(shift(root,0,0,.6)),p(shift(tip,0,-.65,.3)),gold.light,1);
 for(const s of [-1,1]){
  if(d===2&&s>0||d===6&&s<0||d===1&&s>0||d===7&&s<0)continue;
  const e=p(shift(h,s*3.4,2.15,.7));c.fillStyle=ivory.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,2);
  c.fillStyle='#e7b95f';c.fillRect(Math.round(e.x),Math.round(e.y),1,1);
  pixelLine(c,p(shift(h,s*2.1,2.2,2.6)),p(shift(h,s*4.1,2.1,1.7)),ivory.shade,1.2);
 }
}
export function eagleTalons(c,foot,d){
 const p=v=>projectPoint(v,d),a=shift(foot,0,0,-.15);
 pixelVolume(c,a,1.85,2,1.2,d,gold);
 for(const s of [-1,0,1]){const t=shift(a,s*1.9,2.4-Math.abs(s)*.2,-.45);pixelLine(c,p(a),p(t),gold.outline,2);pixelLine(c,p(a),p(t),gold.body,1.3);pixelLine(c,p(t),p(shift(t,0,.4,-.6)),'#45423f',1);}
 pixelLine(c,p(a),p(shift(a,0,-1.8,-.4)),gold.outline,1);
}
