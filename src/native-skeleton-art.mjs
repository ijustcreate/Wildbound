import {limb,ellipse} from './player-motion.mjs';
import {drawDeckhandVariant} from './deckhand-variants.mjs';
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

export function drawDeckhandHeadwear(c,head,d,actor){
 return drawDeckhandVariant(c,head,d,typeof actor==='string'?{pirateWreckHat:actor}:actor||{deckhandVariant:'bandana'});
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

// Low open-faced helmet, native half-pixel grid: exposed bone sockets and
// jaw, metal cap and a short plated nape, no closed human face mask.
export function drawArmoredArcherCap(c,h,d){
 // Same fitted native skull (.76 of the base skeletal head), with its crown
 // contour covered by iron instead of leaving a bone halo round a small cap.
 const x=Math.round(h.x*2)/2,y=Math.round(h.y*2)/2,side=d===2||d===6,back=d>=3&&d<=5,w=side?5:6.0;
 const rect=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};
 const rows=[[-8,1.5],[-7.5,3],[-7,4],[-6.5,w-.5],[-6,w],[-5.5,w],[-5,w],[-4.5,w],[-4,w],[-3.5,w],[-3,w]];
 for(const [dy,q] of rows)rect(-q,dy,q*2,.5,'#252b30');
 for(const [dy,q] of rows.slice(1,-1))rect(-q+.5,dy,q*2-1,.5,dy<-6?'#a2a7a5':dy<-4?'#858f91':'#737c81');
 rect(-w+.5,-3,w*2-1,.5,'#b6bdb9');rect(-w,-2.5,w*2,.5,'#31383e');
 if(back){for(const [dy,q] of [[-2,w-.3],[-1.5,w-.5],[-1,w-.7],[-.5,w-1],[0,w-1.3],[.5,w-1.6]])rect(-q,dy,q*2,.5,dy<-.5?'#535d62':'#343b41');}
 else if(side){const sign=d===2?1:-1;rect(sign*(w-1.3)-.7,-2.5,1.5,4,'#424b51');rect(sign*(w-1.3)-.6,-2.5,.5,2,'#8c9698');}
 else for(const sign of [-1,1])rect(sign*(w-1)-.55,-2.5,1.1,1.9,'#535d62');
}


export function drawArmoredArcherPauldron(c,p,d,side){
 const x=Math.round(p.x*2)/2,y=Math.round(p.y*2)/2,profile=d===2||d===6,back=d>=3&&d<=5,w=profile?2.5:3.5;
 const rect=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};
 for(const [dy,q] of [[-3,1.4],[-2.5,2.1],[-2,w],[-1.5,w],[-1,w],[-.5,w],[0,w],[.5,w-.5],[1,w-.5],[1.5,w-1],[2,w-1]])rect(-q,dy,q*2,.5,'#242a2e');
 for(const [dy,q] of [[-2.5,1.4],[-2,2],[-1.5,w-.5],[-1,w-.5],[-.5,w-.5],[0,w-.5],[.5,w-1]])rect(-q,dy,q*2,.5,dy<-.8?'#a2aaa9':back?'#5b666c':'#69767c');
 rect(-w+.5,.5,w*2-1,.5,'#a6b0b0');rect(-w+1,1,w*2-2,.5,'#475259');rect(-w+1,-1,.5,.5,'#e0e1d6');
 if(!profile)rect(w-1.5,0,.7,.7,'#a3a9a3');
}

// Deckhands use a direct integer-raster skull instead of the scaled
// turnaround mask. Stable socket/jaw spans keep the pirate head crisp.
export function drawDeckhandSkull(c,h,d){
 const x=Math.round(h.x),y=Math.round(h.y),profile=d===2||d===6,back=d>=3&&d<=5,sign=d===2?-1:d===6?1:0;
 const rect=(dx,dy,w,h,col)=>{c.fillStyle=col;c.fillRect(x+dx,y+dy,w,h);};
 const ink='#302b29',shade='#aaa38e',cream='#f5ebd1',light='#fff4d9';
 const rows=profile?[[-5,2],[-4,4],[-3,5],[-2,5],[-1,5],[0,5],[1,4],[2,4],[3,3],[4,2]]:[[-5,3],[-4,5],[-3,6],[-2,6],[-1,6],[0,6],[1,5],[2,4],[3,4],[4,3]];
 for(const [dy,w]of rows){const q=profile?sign:0;rect(-w+q,dy,w*2,1,ink);if(dy>-5&&w>2)rect(-w+q+1,dy,w*2-2,1,dy<-2?light:cream);}
 if(back){rect(-3,0,6,1,shade);rect(-2,2,4,2,shade);return;}
 if(profile){rect(sign*2-1,-1,3,2,ink);rect(sign*4,1,1,1,ink);rect(sign*2-2,3,4,1,shade);rect(sign*2-1,4,1,1,cream);}
 else{for(const k of [-3,2]){rect(k,-1,3,2,ink);rect(k+1,1,1,1,shade);}rect(-1,1,2,1,ink);rect(-3,3,6,1,shade);for(const k of [-2,0,2])rect(k,3,1,2,cream);}
}
