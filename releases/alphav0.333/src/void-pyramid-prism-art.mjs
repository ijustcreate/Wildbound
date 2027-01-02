import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {TWILIGHT_PYRAMID_CHAMBER as center} from './twilight-pyramid-layout.mjs';

// Tall amethyst levitates above the existing triangle: wide asymmetric
// six-sided crystal, two tapered ends, dark violet rim and lilac glints.
// Authored on a 1-world-pixel grid at ~43x67, with eight distinct key
// facings and three interpolated geometric poses between each key.
export const PRISM_FACINGS=8, PRISM_STEPS=32;
const TAU=Math.PI*2, radius=[1,.87,1.06,.83,1.13,.95],offset=[0,.09,-.055,.035,-.065,.075];
const purple=['#271737','#422453','#63317d','#8250ae','#a273d2','#c59bea','#ecceff'];
const golden=['#443018','#654719','#96712e','#c5993d','#e8c15e','#f8e38d','#fff3bc'];
const pt=(x,y,z)=>({x,y,z});
const average=(v,k)=>v.reduce((a,p)=>a+p[k],0)/v.length;
const mix=(a,b,t)=>pt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
const screen=p=>({x:Math.round(p.x),y:Math.round(.52*p.y-p.z)});
const normal=([a,b,c])=>{const u=pt(b.x-a.x,b.y-a.y,b.z-a.z),v=pt(c.x-a.x,c.y-a.y,c.z-a.z),n=pt(u.y*v.z-u.z*v.y,u.z*v.x-u.x*v.z,u.x*v.y-u.y*v.x),d=Math.hypot(n.x,n.y,n.z)||1;return pt(n.x/d,n.y/d,n.z/d)};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function prismRotationFrame(time=0,turns=time*.19){return Math.floor(((turns%1+1)%1)*PRISM_STEPS)%PRISM_STEPS}
export function prismPose(frame){
 const angle=frame/PRISM_STEPS*TAU,co=Math.cos(angle),si=Math.sin(angle),turn=(x,y,z)=>pt(x*co-y*si,x*si+y*co,z);
 const ring=(r,z)=>radius.map((v,i)=>{const a=i*TAU/6+offset[i];return turn(Math.cos(a)*v*r,Math.sin(a)*v*r*.88,z+(i%3-1)*1.8)});
 const upper=ring(19,53),lower=ring(15.5,20),top=turn(-4,2,77),base=turn(2,-3,4),faces=[];
 for(let i=0;i<6;i++){
  const j=(i+1)%6;
  for(const [kind,vertices] of [['side',[lower[i],lower[j],upper[j],upper[i]]],['crown',[upper[i],upper[j],top]],['point',[lower[j],lower[i],base]]]){
   const n=normal(vertices);
   if(n.y+.52*n.z<=.015)continue;
   const light=-.54*n.x-.31*n.y+.79*n.z;
   const value=clamp(Math.round(2.9+light*2.6+(i%3-1)*.5+(kind==='crown'?.6:kind==='point'?-.6:0)),1,6);
   faces.push({kind,i,vertices,value,depth:average(vertices,'y')+.52*average(vertices,'z')});
  }
 }
 return faces.sort((a,b)=>a.depth-b.depth);
}
function poly(c,vertices,color){pixelPolygon(c,vertices.map(screen),color)}
function line(c,a,b,color,width=1){pixelLine(c,screen(a),screen(b),color,width)}
function surface(c,f,ramp){
 const v=f.vertices,col=ramp[f.value];poly(c,v,col);
 // Long interior facet streaks stay anchored to each rotating side.
 if(f.kind==='side'){
  const [a,b,d,e]=v,side=f.i%2?.20:.36;
  const lo=mix(a,b,side),hi=mix(e,d,side+.04),lo2=mix(a,b,side+.18),hi2=mix(e,d,side+.12);
  poly(c,[mix(lo,hi,.11),mix(lo2,hi2,.18),mix(lo2,hi2,.89),mix(lo,hi,.84)],ramp[clamp(f.value-1,0,6)]);
  const crest=f.i%2?.78:.12,at0=mix(a,b,crest),at1=mix(e,d,crest);
  line(c,mix(at0,at1,.57),mix(at0,at1,.93),ramp[Math.min(6,f.value+1)]);
  // One irregular internal cleavage line, never a painted texture grid.
  if(f.i===2||f.i===5)line(c,mix(a,e,.35),mix(b,d,.56),ramp[Math.max(0,f.value-2)]);
 }else if(f.kind==='crown'){
  const [a,b,t]=v;
  poly(c,[mix(a,b,.2),mix(a,b,.48),mix(t,a,.27)],ramp[Math.min(6,f.value+1)]);
 }
 // Draw only selective edges; one darker seam gives the facets real depth.
 line(c,v[0],v[1],ramp[Math.max(0,f.value-1)]);
 if(f.kind==='side')line(c,v[0],v.at(-1),ramp[Math.max(0,f.value-2)]);
 if(f.kind==='crown'&&f.value>=4)line(c,v[0],v[2],ramp[Math.min(6,f.value+1)]);
}
let frames=[[],[]],glows=[],buffers=new Map();
function canvas(w,h){const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c}
function stamp(frame,gold){
 const cache=frames[gold?1:0];if(cache[frame])return cache[frame];
 const a=canvas(64,96),c=a.getContext('2d');c.translate(32,88);
 const faces=prismPose(frame);
 for(const f of faces)surface(c,f,gold?golden:purple);
 return cache[frame]=a;
}
function glowStamp(gold){
 const idx=gold?1:0;if(glows[idx])return glows[idx];
 const glow=canvas(64,64);const c=glow.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,gold?'#fff099a0':'#c68effa0');g.addColorStop(.35,gold?'#eac05662':'#9e55ee62');g.addColorStop(.68,gold?'#b0813430':'#6d3fa630');g.addColorStop(1,gold?'#b0813400':'#6d3fa600');c.fillStyle=g;c.fillRect(0,0,64,64);
 return glows[idx]=glow;
}
function halo(c,x,y,rx,ry,alpha,gold=false){
 c.save();c.globalCompositeOperation='screen';c.globalAlpha*=alpha;c.imageSmoothingEnabled=true;c.drawImage(glowStamp(gold),x-rx,y-ry,rx*2,ry*2);c.restore();
}
function paintGround(c,time,gold=false){
 c.save();
 // Soft contact shadow at the exact floor triangle, then purple illumination.
 c.fillStyle='#160d2d58';c.beginPath();c.ellipse(center.x,center.y+2,22,9,0,0,TAU);c.fill();
 halo(c,center.x,center.y,68,40,.65+.06*Math.sin(time*1.7),gold);
 c.restore();
}
const orbits=[
 {rx:35,ry:13,tilt:-.42,phase:0,speed:1.38},
 {rx:31,ry:15,tilt:.62,phase:2.1,speed:-1.12},
 {rx:29,ry:10,tilt:.04,phase:4.4,speed:1.74}
];
function orbitPoint(orbit,t,motion){
 const drift=(motion?.wispTwist??(t*.19*.22))*TAU,lag=motion?.lag??0;
 // Each tilted ellipse responds independently to the drifting gravitational
 // plane; phases and directions remain separate from prism solid rotation.
 const tilt=orbit.tilt+.19*Math.sin(drift+orbit.phase)+.22*lag*Math.cos(orbit.phase);
 const ang=t*orbit.speed+orbit.phase+.14*Math.sin(drift+orbit.phase*.7),co=Math.cos(tilt),si=Math.sin(tilt),u=Math.cos(ang)*orbit.rx,v=Math.sin(ang)*orbit.ry*(1+.09*Math.sin(drift+orbit.phase));

 return {x:u*co-v*si,y:u*si+v*co,depth:Math.sin(ang)};
}
export function prismWisps(time,motion){return orbits.map(o=>({...orbitPoint(o,time,motion),orbit:o}));}
function wisp(c,x,y,t,w,gold,motion){
 const o=w.orbit;
 // Soft localized pinprick, then a short taper of native square particles.
 halo(c,x+w.x,y+w.y,11,11,.7,gold);
 for(let i=5;i>0;i--){
  const q=orbitPoint(o,t-i*.044,motion);c.globalAlpha=.76*(1-i/6);
  c.fillStyle=gold?(i>2?'#c9a956':'#fbe7a8'):(i>2?'#a587d5':'#e4b9f8');const size=i>2?1:2;
  c.fillRect(Math.round(x+q.x),Math.round(y+q.y),size,size);
 }
 c.globalAlpha=1;c.fillStyle=gold?'#f0cb6d':'#c994f8';c.fillRect(Math.round(x+w.x)-1,Math.round(y+w.y)-1,4,4);
 c.fillStyle=gold?'#fff6d8':'#fcddff';c.fillRect(Math.round(x+w.x),Math.round(y+w.y),2,2);
}
function paintPrism(c,time,gold=false,motion){
 const x=center.x,bob=Math.round(Math.sin(time*1.15)*3),baseY=center.y-17-bob,cy=baseY-40,ws=prismWisps(time,motion);
 // Damped bob: the field trails the crystal's vertical acceleration instead
 // of moving like three particles glued to its sprite.
 const wx=x-(motion?.lag??0)*5,wy=center.y-57-Math.sin(time*1.15-.37)*3;
 c.save();c.imageSmoothingEnabled=false;
 halo(c,x,cy,48,53,.49+.05*Math.sin(time*2.4),gold);
 for(const w of ws)if(w.depth<0)wisp(c,wx,wy,time,w,gold,motion);
 c.drawImage(stamp(prismRotationFrame(time,motion?.turns),gold),x-32,baseY-88);
 for(const w of ws)if(w.depth>=0)wisp(c,wx,wy,time,w,gold,motion);
 c.restore();
}

// Use only the same Dreamember lantern sources and spatial gradient as reality
// restoration. The object-sized mask avoids a fullscreen image copy and never
// uses an equipped-item global toggle. Mixed-reality light edges feather.
function paintReality(c,time,lights,paint,top,bottom,motion){
 const x=center.x-78,y=center.y+top,w=156,h=bottom-top;
 const visible=(lights||[]).filter(s=>s.kind==='lantern'&&s.x+s.radius>x&&s.x-s.radius<x+w&&s.y+s.radius>y&&s.y-s.radius<y+h);
 if(!visible.length)return paint(c,time,false,motion);
 if(visible.some(s=>[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].every(([a,b])=>Math.hypot(a-s.x,b-s.y)<=s.radius*.78)))return paint(c,time,true,motion);
 let local=buffers.get(paint);if(!local){local={buf:canvas(w,h),goldBuf:canvas(w,h),mask:canvas(w,h)};buffers.set(paint,local);}
 const {buf,goldBuf,mask}=local;
 const pen=buf.getContext('2d'),m=mask.getContext('2d');m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,w,h);m.globalCompositeOperation='source-over';m.globalAlpha=1;
 for(const s of visible){
  const sx=s.x-x,sy=s.y-y,r=s.radius,g=m.createRadialGradient(sx,sy,0,sx,sy,r);
  g.addColorStop(0,'#fff');g.addColorStop(.78,'#fff');g.addColorStop(.97,'#ffffff28');g.addColorStop(1,'#ffffff00');m.fillStyle=g;m.fillRect(sx-r,sy-r,r*2,r*2);
 }
 pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,w,h);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';pen.save();pen.translate(-x,-y);paint(pen,time,false,motion);pen.restore();
 pen.globalCompositeOperation='destination-out';pen.drawImage(mask,0,0);
 // Complementary premultiplied colors are combined inside a transparent
 // object buffer first, keeping the crystal opaque through the feather.
 const warm=goldBuf.getContext('2d');warm.setTransform(1,0,0,1,0,0);warm.clearRect(0,0,w,h);warm.globalAlpha=1;warm.globalCompositeOperation='source-over';warm.save();warm.translate(-x,-y);paint(warm,time,true,motion);warm.restore();
 warm.globalCompositeOperation='destination-in';warm.drawImage(mask,0,0);warm.globalCompositeOperation='source-over';
 pen.globalCompositeOperation='lighter';pen.drawImage(goldBuf,0,0);pen.globalCompositeOperation='source-over';c.drawImage(buf,x,y);
}
export function drawVoidPrismGround(c,time=0,lights=[]){paintReality(c,time,lights,paintGround,-46,46)}
export function drawVoidPrism(c,time=0,lights=[],motion){paintReality(c,time,lights,paintPrism,-118,4,motion)}
