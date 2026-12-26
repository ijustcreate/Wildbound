import {limb,ellipse} from './player-motion.mjs';
import {drawWreckPirateHat} from './pirate-wreck-hat.mjs';
import {drawTurnaroundSkull} from './explorer-turnaround-art.mjs';
import {drawWitchHat} from './witch-hat-art.mjs';

// Bones follow the same animated attachment points as the living humanoid.
// Paired forearm/shin bones and open rib gaps distinguish this from a grey body.
function bone(c,a,b,p,width=2){
 limb(c,a,b,width+1,p.outline);limb(c,a,b,width,p.headShade);
 limb(c,{x:a.x-.4,y:a.y-.4},{x:b.x-.4,y:b.y-.4},Math.max(.7,width-.7),p.head);
 for(const q of [a,b])ellipse(c,q.x,q.y,width/2+.3,width/2,p.head);
}
function paired(c,a,b,p){
 const length=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/length*.7,ny=(b.x-a.x)/length*.7;
 for(const s of [-1,1])bone(c,{x:a.x+nx*s,y:a.y+ny*s},{x:b.x+nx*s,y:b.y+ny*s},p,1);
}
export function drawSkeletonLimb(c,p,side,pal,leg=false){
 const [a,b,end]=leg?['hip','knee','foot']:['shoulder','elbow','hand'];
 bone(c,p[a+side],p[b+side],pal,leg?2.3:2);paired(c,p[b+side],p[end+side],pal);
 if(!leg){const q=p[end+side];ellipse(c,q.x,q.y,1.6,1.5,pal.headShade);c.fillStyle=pal.head;c.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,2,2);}
 return true;
}
export function drawSkeletonTorso(c,p,d,pal,heartTime){
 bone(c,p.pelvis,p.chest,pal,1.7);bone(c,p.chest,{x:p.head.x,y:p.head.y+3.5},pal,1.5);
 const point=(t,x)=>({x:p.chest.x+(p.pelvis.x-p.chest.x)*t+x,y:p.chest.y+(p.pelvis.y-p.chest.y)*t});
 const width=d===2||d===6?2.6:4.3;
 for(let i=0;i<4;i++){
  const t=.12+i*.17,w=width*(1-i*.1);
  for(const s of [-1,1]){
   const a=point(t,s*.6),b=point(t+.06,s*w),end=point(t+.17,s*(w-.8));
   bone(c,a,b,pal,1);bone(c,b,end,pal,1);
  }
 }
 if(Number.isFinite(heartTime)){
  const heart=point(.43,d===2?-1:d===6?1:0);
  const x=Math.round(heart.x),y=Math.round(heart.y),beat=Math.sin(heartTime*8)>.26;
  c.fillStyle=beat?'#ee52614f':'#f457653a';c.fillRect(x-4,y-3,9,7);
  c.fillStyle='#792f50';c.fillRect(x-3,y-2,7,3);c.fillRect(x-2,y+1,5,1);c.fillRect(x-1,y+2,3,1);
  c.fillStyle=beat?'#ff8691':'#e15868';c.fillRect(x-2,y-2,2,1);c.fillRect(x+1,y-2,2,1);
  c.fillRect(x-2,y-1,5,2);c.fillRect(x-1,y+1,3,1);c.fillRect(x,y+2,1,1);
  c.fillStyle='#ffe1c7';c.fillRect(x-2,y-2,1,1);if(beat)c.fillRect(x+1,y-1,1,1);
 }
 for(const s of [-1,1])bone(c,p.chest,p['shoulder'+(s<0?'L':'R')],pal,1.4);
 bone(c,p.hipL,p.hipR,pal,2);
 for(const side of ['L','R']){
  const h=p['hip'+side],edge={x:h.x+(side==='L'?-1.3:1.3),y:h.y-1.5};
  bone(c,p.pelvis,edge,pal,1.8);bone(c,edge,h,pal,1.8);
 }
}
export function drawSkeletonSkull(c,p,d,pal,visible,scale=1){
 const h=p.head;c.save();c.translate(h.x,h.y);c.scale(scale,scale);c.translate(-h.x,-h.y);
 const points=scale===1?p:Object.fromEntries(Object.entries(p).map(([key,v])=>[key,{...v,x:h.x+(v.x-h.x)/scale,y:h.y+(v.y-h.y)/scale}]));
 try{return paintSkeletonSkull(c,points,d,pal,visible);}finally{c.restore();}
}

export function drawDeckhandHeadwear(c,head,d,tricorn){
 if(tricorn){drawWreckPirateHat(c,head,d,tricorn);return;}
 const x=Math.round(head.x),y=Math.round(head.y),side=d===2||d===6;
 const l=x-(side?4:5),w=side?9:11;
 c.fillStyle='#493234';c.fillRect(l,y-5,w,4);
 c.fillStyle='#805052';c.fillRect(l+1,y-5,w-2,2);
 c.fillStyle='#ae7c62';c.fillRect(l+2,y-5,Math.max(3,w-5),1);
 const knot=d>=5?l+w-2:l+1;
 c.fillStyle='#5d3c42';c.fillRect(knot,y-3,3,4);
 c.fillStyle='#99705b';c.fillRect(knot,y-3,2,1);
}
function paintSkeletonSkull(c,p,d,pal,visible){
 const h=p.head,profile=d===2||d===6,back=d>=3&&d<=5;
 const rect=(x,y,w,height,color)=>{c.fillStyle=color;c.fillRect(Math.round(h.x+x),Math.round(h.y+y),w,height);};
 const width=profile?6.3:7.6,ink='#302b29',cream='#f5ebd1',shadow='#aaa38e';
 c.save();c.translate(h.x,h.y-1);
 c.scale(width/5.5,1.35);
 drawTurnaroundSkull(c,{x:0,y:0},d,cream);
 c.restore();
 if(back)return;
 // Cheek pads and three little teeth finish a fitted skeletal jaw.
 rect(-4,3,8,3,ink);rect(-3,3,6,3,cream);rect(-2,6,4,1,shadow);
 for(const name of ['eyeL','eyeR'])if(visible(name)){
  const q=p[name],x=Math.round(Math.max(h.x-width+2,Math.min(h.x+width-2,q.x))),y=Math.round(q.y);
  c.fillStyle='#262523';
  // Separate round-ended socket clusters; no brow bar joining the eyes.
  c.fillRect(x-1,y-1,3,1);c.fillRect(x-2,y,4,3);c.fillRect(x-1,y+3,3,1);
  c.fillStyle=shadow;c.fillRect(x-1,y+3,1,1);
 }
 if(visible('nose')){const q=p.nose;c.fillStyle=ink;c.fillRect(Math.round(q.x)-.5,Math.round(q.y),1.5,1);}
 rect(-2,4,4,1,shadow);
 for(const x of [-2,0,2])rect(x,4,1,2,cream);
}

// Actual purchasable plum witch hat, fitted to the smaller native skeletal
// skull. Keep the existing hat's authored eight directional silhouettes,
// felt shading, leather band, metal clasp, and render-only cloth motion.
// The native living fit sits lower; raise the skull-local anchor so sockets
// and jaw remain uncovered, including the lower nape brim in north views.
export function drawSkeletonWizardHat(c,h,d,motion){
 const lift=[3,3,3,5,6,5,3,3][d]??3;
 return drawWitchHat(c,{x:h.x,y:h.y-lift},d,'witch_hat_plum',motion);
}
