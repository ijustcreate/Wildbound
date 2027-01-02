/** Freshwater purple pincer: articulated forearms on the existing scuttle
 * and attack clocks. Other shoreline color/armor variants keep stock art. */
import {projectPoint} from './player-motion.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {crabForm} from './crab-variants.mjs';
import {paintWildEye} from './night-wildlife.mjs';
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>clamp(v)**2*(3-2*clamp(v));
const add=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
const P=projectPoint;
export function useFreshwaterPincerArt(actor,model){
 return actor?.kind==='crab'&&!actor.crabArmor&&!actor.rigOverride&&!Object.keys(model?.boneSprites||{}).length&&crabForm(actor).key==='purple';
}
export function freshwaterPincerPose(pose,action,frame,clip,time,actor={}){
 const t=clamp(frame/Math.max(1,clip.length-1)),u=ease(t);
 let lift=0,lean=0;
 if(action==='raise-claws'){lift=2.1*u;lean=-1.5*u;}
 else if(action==='pinch'||action==='attack'){lift=2.1-1.6*u;lean=-1.5+4.5*u;}
 else if(action==='recover'){lift=.5*(1-u);lean=3*(1-u);}
 else if(actor.moving){lift=.5+.5*Math.sin(t*Math.PI*4);lean=.45*Math.sin(t*Math.PI*2);}
 else lift=.18+.18*Math.sin(time*2.8);
 const body=add(pose.chest,0,lean,lift),head=add(pose.head,0,lean,lift);
 const arms={};
 for(const side of ['L','R']){
  const n=side==='L'?-1:1,actual=pose['claw'+side];
  const spread=Math.max(-2.6,Math.min(2.5,Math.abs(actual[0])-10)),reach=actual[1]-4,raise=actual[2]-8;
  const idle=!['raise-claws','pinch','attack','recover'].includes(action),sway=idle?Math.sin(time*4.2+n*1.6)*.62:0;
  // The shoulder is under the shell. Elbow folds outward then back toward
  // the crab center; wrist and claw aim along its actual forward reach.
  const shoulder=add(body,n*5.8,2.2,-1.4);
  const elbow=add(body,n*(10.6+spread*.6),3.0+reach*.24,-2.5+raise*.35);
  const wrist=add(body,n*Math.max(5.4,8.4+spread*.7)+sway,7.6+reach*.63,-1.8+raise*.72);
  const claw=add(body,n*Math.max(5.0,6.6+spread*.65)+sway,11.4+reach*.92,-1.8+raise);
  arms[side]={shoulder,elbow,wrist,claw};
 }
 return {body,head,arms,lift,lean};
}
const line=(c,a,b,color,width)=>pixelLine(c,{x:Math.round(a.x),y:Math.round(a.y)},{x:Math.round(b.x),y:Math.round(b.y)},color,width);
function taper(c,a,b,wa,wb,pal){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 for(const [extra,col] of [[1.15,pal.outline],[0,pal.body]]){
  const m=(wa+extra)/2,n=(wb+extra)/2;
  pixelPolygon(c,[{x:a.x+nx*m,y:a.y+ny*m},{x:b.x+nx*n,y:b.y+ny*n},{x:b.x-nx*n,y:b.y-ny*n},{x:a.x-nx*m,y:a.y-ny*m}],col);
 }
 c.fillStyle=pal.light;c.fillRect(Math.round(b.x),Math.round(b.y),1,1);
}
function pincer(c,arm,d,pal,shape,opening){
 const p=P(arm.claw,d),w=P(arm.wrist,d),f=arm.claw;
 pixelVolume(c,f,shape.clawWidth*.99,3.7,3.25,d,{...pal,body:pal.claw,light:pal.light,shade:pal.shade});
 // Jaw silhouettes are oriented by the terminal articulated segment, not
 // the radial chest→claw line. Screen-space fallback only for edge-on view.
 let dx=p.x-w.x,dy=p.y-w.y,len=Math.hypot(dx,dy);
 if(len<1){const aim=P(add(f,0,5,0),d);dx=aim.x-p.x;dy=aim.y-p.y;len=Math.hypot(dx,dy)||1;}
 const ux=dx/len,uy=dy/len,nx=-uy,ny=ux,gap=.17+opening*2.65;
 const at=(along,across)=>({x:p.x+ux*along+nx*across,y:p.y+uy*along+ny*across});
 for(const side of [-1,1]){
  const v=(a,b)=>at(a,b*side);
  pixelPolygon(c,[v(-1,.4),v(.8,2.5),v(3.2,gap+1.0),v(6.0,gap),v(4.1,gap*.47),v(2.1,.12)],pal.outline);
  pixelPolygon(c,[v(-.5,.75),v(.9,1.8),v(3.2,gap+.35),v(4.9,gap),v(3.65,gap*.54),v(1.5,.52)],pal.claw);
 }
 line(c,at(.4,-1.55),at(3.1,-gap-.25),pal.light,1);
}
export function drawFreshwaterPincer(c,actor,time,model,pose,d,pal,action,frame,clip,opening){
 const {body,head,arms,lift,lean}=freshwaterPincerPose(pose,action,frame,clip,time,actor),shape=model.shape,root=P(body,d),rear=d>=3&&d<=5;
 const part=side=>Object.fromEntries(Object.entries(arms[side]).map(([k,v])=>[k,P(v,d)]));
 const order=['L','R'].sort((a,b)=>part(a).claw.depth-part(b).claw.depth);
 // Every leg root and first arm segment emerges from underneath the shell.
 // Feet retain their authored planted/lifted tripod positions.
 for(const side of order)for(let i=2;i>=0;i--){
  const a=P(add(pose['leg'+i+side],0,lean*.55,lift),d),b=P(add(pose['knee'+i+side],0,lean*.16,lift*.35),d),f=P(pose['foot'+i+side],d);
  line(c,a,b,pal.outline,shape.legWidth+1.25);line(c,a,b,pal.body,shape.legWidth);
  taper(c,b,f,shape.legWidth+1,.55,pal);
 }
 const upper=side=>{const a=part(side);line(c,a.shoulder,a.elbow,pal.outline,4);line(c,a.shoulder,a.elbow,pal.shade,2.6);line(c,{x:a.shoulder.x-.5,y:a.shoulder.y-1},{x:a.elbow.x-.5,y:a.elbow.y-1},pal.body,1);};
 const fore=side=>{const a=part(side);line(c,a.elbow,a.wrist,pal.outline,4);line(c,a.elbow,a.wrist,pal.body,2.5);line(c,a.wrist,a.claw,pal.outline,3.1);line(c,a.wrist,a.claw,pal.claw,1.7);pincer(c,arms[side],d,pal,shape,opening);};
 for(const side of order)upper(side);
 // Rear views cannot incorrectly put the arm joints in front of the back
 // carapace even when a raised claw projects high on the screen.
 const far=order.filter(side=>rear||part(side).claw.depth<=root.depth+.1),near=order.filter(side=>!far.includes(side));
 for(const side of far)fore(side);
 const eyes=side=>{const eye=P(add(pose['eye'+side],0,lean,lift),d),h=P(head,d);line(c,h,eye,pal.outline,2);line(c,h,eye,pal.body,1);c.fillStyle=pal.outline;c.fillRect(Math.round(eye.x)-2,Math.round(eye.y)-2,4,4);c.fillStyle=pal.eye;c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,2,2);if(actor.nightWildEyes)paintWildEye(c,actor,eye.x,eye.y,pal.eye,2);};
 if(rear){for(const side of order)eyes(side);pixelVolume(c,head,shape.headRadius,3,3,d,{...pal,body:pal.face,light:pal.light});}
 pixelVolume(c,body,shape.bodyWidth,shape.bodyLength,shape.bodyHeight,d,pal);
 pixelVolume(c,body,shape.bodyWidth*.58,shape.bodyLength*.7,shape.bodyHeight*.6,d,{...pal,body:pal.light,shade:pal.body,outline:pal.body});
 if(!rear){pixelVolume(c,head,shape.headRadius,3,3,d,{...pal,body:pal.face,light:pal.light});for(const side of order)eyes(side);}
 for(const side of near)fore(side);
 return {...Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,P(v,d)])),chest:root,head:P(head,d),...Object.fromEntries(order.flatMap(s=>Object.entries(part(s)).map(([k,v])=>[k+s,v]))),rearArmsOccluded:rear};
}
