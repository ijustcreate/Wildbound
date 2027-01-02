// Hand-authored native pixel shapes, no imported creature assets.
// The organic pod has four independently peeling shell petals; the juvenile
// uses eight articulated joint chains plus one long, animated segmented tail.
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
export const BROOD_EGG_ART_KIND='hive_brood_egg',BROOD_SKITTER_ART_KIND='hive_skitterling';
export const isBroodArtKind=k=>k===BROOD_EGG_ART_KIND||k===BROOD_SKITTER_ART_KIND;
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n)),TAU=Math.PI*2;
const box=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function oval(c,x,y,rx,ry,color){
 for(let row=-Math.ceil(ry);row<=Math.floor(ry);row++){const s=Math.sqrt(Math.max(0,1-(row/ry)**2))*rx;box(c,color,x-s,y+row,Math.max(1,2*s),1);}
}
const EGG={ink:'#211c26',deep:'#4d3c3a',body:'#655b48',mid:'#8f8260',light:'#b4ad77',crease:'#514b39',tip:'#bcaa78',inner:'#523545',innerLight:'#bb776d',core:'#271e2f'};
function eggFrame(c,open=0,crushed=false,variant=0){
 const o=clamp(open),wide=crushed?1.17:1,short=crushed?.45:1,base=-1;
 c.save();c.scale(wide,short);
 oval(c,0,1,14,4,'#161421a9');
 // Native ground contact and textured, crooked ovate shell.
 const hull=[{x:-11,y:-6},{x:-13,y:-16},{x:-10,y:-25},{x:-6,y:-30},{x:2,y:-32},{x:9,y:-28},{x:13,y:-19},{x:12,y:-8},{x:7,y:0},{x:-6,y:0}];
 pixelPolygon(c,hull,EGG.ink);
 pixelPolygon(c,[{x:-10,y:-7},{x:-12,y:-16},{x:-9,y:-24},{x:-5,y:-29},{x:2,y:-30},{x:8,y:-27},{x:11,y:-19},{x:10,y:-8},{x:6,y:-2},{x:-6,y:-2}],EGG.body);
 pixelPolygon(c,[{x:-9,y:-7},{x:-11,y:-16},{x:-8,y:-23},{x:-5,y:-28},{x:2,y:-29},{x:5,y:-22},{x:4,y:-11},{x:0,y:-3},{x:-6,y:-3}],EGG.mid);
 pixelPolygon(c,[{x:-8,y:-23},{x:-5,y:-27},{x:-1,y:-27},{x:0,y:-18},{x:-3,y:-12},{x:-5,y:-16}],EGG.light);
 pixelPolygon(c,[{x:6,y:-25},{x:10,y:-18},{x:9,y:-8},{x:5,y:-3},{x:3,y:-8},{x:6,y:-17}],EGG.deep);
 for(let i=0;i<17;i++){const x=(i*13+variant*5)%17-8,y=-5-((i*17+variant*7)%20);if((x/12)**2+((y+15)/15)**2<.75)box(c,i%4===0?EGG.tip:EGG.crease,x,y,1+(i%5===0),1);}
 // Bottom root seam, carved organic grooves, not smooth plastic.
 for(const side of [-1,1])for(const shift of [0,4]){
  const x=side*(5+shift),pts=[{x:x*.55,y:-3},{x:x*.85,y:-10},{x:x,y:-18},{x:x*.70,y:-25}];
  for(let j=0;j<pts.length-1;j++)pixelLine(c,pts[j],pts[j+1],EGG.crease,1);
  for(let j=0;j<2;j++)box(c,EGG.tip,pts[j+1].x-side*1,pts[j+1].y,1,3);
 }
 if(o>.01){
  oval(c,0,-25,10,5,EGG.deep);oval(c,0,-25,8,4,EGG.core);oval(c,0,-24,5,2,'#241b29');
 }
 // Petals share four radial axes. The tip starts at the central seam;
 // then folds outward/down independently, exposing a dark hollow lip.
 const petals=[];
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx;
  const baseR=7,tipR=1+o*21,tipY=-33+o*15;
  const v=(r,w,z)=>({x:dx*r+px*w,y:-25+dy*r*.40+py*w*.55+z});
  const b1=v(baseR,-5.5,1),b2=v(baseR,5.5,1),m1=v(6+o*9,-6.5,-3+o*7),m2=v(6+o*9,6.5,-3+o*7),tip={x:dx*tipR,y:tipY+dy*tipR*.43};
  petals.push({depth:dy,draw:()=>{
   pixelPolygon(c,[b1,m1,tip,m2,b2],EGG.ink);
   const m=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
   pixelPolygon(c,[m(b1,b2,.09),m(m1,m2,.12),m(tip,{x:dx*baseR,y:-25},.08),m(m2,m1,.08),m(b2,b1,.08)],o>.3?EGG.inner:EGG.mid);
   pixelLine(c,m(b1,b2,.5),tip,o>.4?EGG.innerLight:EGG.tip,1);
   pixelLine(c,b1,m1,o>.5?EGG.tip:EGG.light,1);
  }});
 }
 petals.sort((a,b)=>a.depth-b.depth).forEach(p=>p.draw());
 if(o<.08){pixelLine(c,{x:-6,y:-29},{x:0,y:-32},EGG.crease,1);pixelLine(c,{x:6,y:-29},{x:0,y:-32},EGG.crease,1);box(c,'#4c4239',-1,-33,2,2);}
 if(crushed){pixelLine(c,{x:-7,y:-10},{x:6,y:-3},EGG.ink,2);box(c,'#453c45',-4,-8,4,2);}
 c.restore();
}
const P={ink:'#34313c',shadow:'#68606a',mid:'#a79d8f',bone:'#d5c8ab',light:'#eee4c9',knuckle:'#8a8173',ridge:'#9b9482',dark:'#564d53',tail:'#b2a28a',tailHi:'#d2c7a2'};
const point=(x,y,z)=>[x,y,z],lerp=(a,b,t)=>a+(b-a)*t;
const stages=['idle','walk','run','windup','swipe','recover','pop','hit','death'];
function poseFor(actor,phase,u,cycle){
 const moving=phase==='walk'||phase==='run',run=phase==='run',dead=phase==='death',pop=phase==='pop';
 const active=phase==='swipe'?Math.sin(Math.PI*u):0,wind=phase==='windup'?u:0;
 const flatten=dead?u:0,tuck=pop?Math.pow(1-u,2)*.9:0;
 const lift=dead?lerp(4,0,flatten):4+(moving?.65*Math.sin(cycle*TAU*2):0)+wind*1.5;
 const bodyY=active*6-wind*3;
 const legs=[];
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const y=[5,1,-3,-7][i],splay=[11,17,18,13][i],toeY=[16,6,-7,-19][i];
  const wave=Math.sin(cycle*TAU+(i%2)*Math.PI+(side===1?Math.PI:0));
  const step=moving?wave*(run?5:3):0,swing=moving?Math.max(0,Math.cos(cycle*TAU+i*Math.PI+(side===1?Math.PI:0)))*(run?3:2):0;
  const hip=point(side*4,y+bodyY,lift+1);
  const knuckle=point(side*splay*(1-.36*tuck),y+(i-1.5)*-2+step*.45+bodyY,dead?2*flatten:lift+5-2*tuck);
  const foot=point(side*(splay+3+flatten*2)*(1-.45*tuck),toeY+step+active*(i===0?6:0),dead?0:swing*(1-tuck)+tuck*2);
  const digit=point(foot[0]-side*2,foot[1]+(i<2?2:-2),Math.max(0,foot[2]-.5));
  legs.push({side,i,hip,knuckle,foot,digit});
 }
 const tail=[];
 for(let i=0;i<=8;i++){
  const q=i/8,curve= (Math.sin(cycle*TAU*(run?1.1:.72)-q*4.5)*(.9+q*8)+Math.sin(q*2.5)*4)*(1-flatten*.55);
  tail.push(point(curve*q,-7-q*33+bodyY*(1-q),dead?Math.max(0,2*(1-q)*(1-flatten)):lift*(1-q)+q*1.3+Math.sin(q*Math.PI)*3+wind*q*2));
 }
 return {legs,tail,lift,bodyY,active,wind,flatten,tuck};
}
function drawLimb(c,a,b,d,thickness=3){
 const A=projectPoint(a,d),B=projectPoint(b,d);
 pixelLine(c,A,B,P.ink,thickness+2);pixelLine(c,A,B,P.shadow,thickness);pixelLine(c,{x:A.x-.5,y:A.y-.6},{x:B.x-.5,y:B.y-.6},P.bone,Math.max(1,thickness-1));
}
function skitterFrame(c,actor,phase,u,cycle,d){
 const pose=poseFor(actor,phase,u,cycle),{legs,tail,lift,bodyY,flatten,tuck}=pose,entries=[];
 const proj=p=>projectPoint(p,d),add=(p,fn,bias=0)=>entries.push({depth:proj(p).depth+bias,fn});
 // Tail is a single bounded animated chain, rather than emitting loose
 // physics bodies or per-frame world particles. Segments lag across the gait.
 for(let i=0;i<8;i++){
  const a=tail[i],b=tail[i+1],w=lerp(4,1.4,i/8),mid=a.map((v,j)=>(v+b[j])*.5);
  add(mid,()=>{const A=proj(a),B=proj(b);pixelLine(c,A,B,P.ink,w+2);pixelLine(c,A,B,P.tail,w);pixelLine(c,{x:A.x-.4,y:A.y-.5},{x:B.x-.4,y:B.y-.5},P.tailHi,Math.max(1,w-1));if(i<6)box(c,P.knuckle,B.x-1,B.y,2,1);},-.1);
 }
 for(const {i,hip,knuckle,foot,digit} of legs){
  add(hip.map((v,j)=>(v+knuckle[j])*.5),()=>drawLimb(c,hip,knuckle,d,3.1));
  add(knuckle.map((v,j)=>(v+foot[j])*.5),()=>{drawLimb(c,knuckle,foot,d,1.9);drawLimb(c,foot,digit,d,1.0);const k=proj(knuckle);box(c,P.ridge,k.x-1,k.y-1,2,2);});
 }
 // Low broad shell and belly plates read as spider-hand anatomy rather
 // than upright humanoid. Separate the shell highlight from each finger.
 const poly=(qs,col)=>pixelPolygon(c,qs.map(proj),col);
 const cy=bodyY,z=lift+2;
 add(point(0,cy,z),()=>{
  const hull=[point(-6,cy+7,z),point(-8,cy+2,z+1),point(-6,cy-7,z+1),point(-2,cy-10,z),point(4,cy-9,z),point(8,cy-3,z+1),point(7,cy+5,z+1),point(3,cy+9,z)];
  poly(hull.map(([x,y,z])=>[x*1.12,y,z-.7]),P.ink);poly(hull,P.mid);
  poly([point(-5,cy+6,z+1),point(-6,cy-5,z+2),point(-2,cy-8,z+3),point(4,cy-6,z+2),point(5,cy+3,z+2),point(2,cy+7,z+1)],P.bone);
  poly([point(-4,cy-5,z+3),point(-1,cy-7,z+3),point(2,cy-5,z+3),point(1,cy+2,z+3),point(-3,cy+3,z+3)],P.light);
  for(let i=0;i<3;i++)pixelLine(c,proj(point(-4,cy-4+i*3,z+3)),proj(point(4,cy-4+i*3,z+2)),P.knuckle,1);
  const mouth=[point(-3,cy+8,z-.5),point(3,cy+8,z-.5),point(2,cy+11,z-1),point(-2,cy+11,z-1)];poly(mouth,P.dark);
  for(const side of [-1,1])pixelLine(c,proj(point(side*3,cy+7,z)),proj(point(side*5,cy+11,z-1)),P.shadow,1);
 },.15);
 entries.sort((a,b)=>a.depth-b.depth).forEach(e=>e.fn());
}
const eggCache=new Map(),skitterCache=new Map(),MAX_EGG=24,MAX_SKITTER=64;
function cached(cache,key,w,h,max,paint){
 let cv=cache.get(key);if(cv){cache.delete(key);cache.set(key,cv);return cv;}
 if(!globalThis.document?.createElement)return null;
 cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');if(!c)return null;
 c.imageSmoothingEnabled=false;c.translate(w/2,h*.72);paint(c);
 if(cache.size>=max)cache.delete(cache.keys().next().value);cache.set(key,cv);return cv;
}
export const broodArtCacheStats=()=>({eggFrames:eggCache.size,skitterFrames:skitterCache.size,maxEgg:MAX_EGG,maxSkitter:MAX_SKITTER,maxPixelBytes:MAX_EGG*64*64*4+MAX_SKITTER*104*80*4});
function eggDraw(c,e,time,size,spent=false){
 const phase=e.broodPhase||'closed',o=spent?1:phase==='peel'?clamp((e.broodAge||0)/Math.max(.1,e.broodDuration||.72)):0,dead=!spent&&e.hp<=0;
 const step=Math.round(o*8),v=Number(String(e.broodEggKey||e.key||'').length%2),key=[step,dead,v].join('/'),s=size/48;
 const cv=cached(eggCache,key,64,64,MAX_EGG,p=>eggFrame(p,step/8,dead,v));
 c.save();c.translate(Math.round(e.x+(phase==='wiggle'?Math.sin((e.broodAge||time)*23)*1.25:0)),Math.round(e.y));c.scale(s,s);c.imageSmoothingEnabled=false;
 if(cv)c.drawImage(cv,-32,-64*.72);else eggFrame(c,step/8,dead,v);
 // A tiny organic seam pulse emphasizes the nearby wiggle without an
 // oversized warning overlay or repeatedly allocated effects.
 if(phase==='wiggle'&&!dead&&Math.floor(time*7)%2===0){box(c,'#d0b58d',-1,-31,2,1);}
 c.restore();return true;
}
export function drawHiveBroodShell(c,s,time=0){return eggDraw(c,{...s,hp:1,broodPhase:'spent'},time,42,true);}
export function drawHiveBroodActor(c,a,time=0,size=48){
 if(a.kind===BROOD_EGG_ART_KIND)return eggDraw(c,a,time,42,false);
 if(a.kind!==BROOD_SKITTER_ART_KIND)return false;
 let phase=a.hp<=0?'death':a.flash>.05&&a.broodPhase!=='pop'?'hit':a.broodPhase||'idle';if(!stages.includes(phase))phase='idle';
 const dur=a.broodDuration||.55,u=phase==='death'?clamp((a.deathTimer||0)/.6):phase==='hit'?clamp(1-(a.flash||0)/.2):clamp((a.broodAge||0)/dur);
 const loop=['idle','walk','run'].includes(phase),cycles=phase==='idle'?.8:phase==='walk'?4.2:6.2,cycle=((time*cycles+(Number(a.id)||0)*.19)%1+1)%1,n=loop?8:9,i=loop?Math.floor(cycle*n):Math.round(u*(n-1)),d=facingIndex(a.faceX,a.faceY);
 const key=[phase,d,i].join('/'),cv=cached(skitterCache,key,104,80,MAX_SKITTER,p=>skitterFrame(p,a,phase,loop?0:i/(n-1),loop?i/n:0,d)),s=size/48*.82,alt=a.broodLift||0;
 c.save();c.imageSmoothingEnabled=false;oval(c,a.x,a.y+1,5,2,'#16142180');
 c.translate(Math.round(a.x),Math.round(a.y-alt));c.scale(s,s);
 if(cv)c.drawImage(cv,-52,-80*.72);else skitterFrame(c,a,phase,u,cycle,d);
 if(a.moving){const tip=projectPoint([Math.sin(time*7)*7,-42,1],d);for(let k=0;k<3;k++){c.globalAlpha=(3-k)*.11;box(c,'#b6c1aa',tip.x+Math.sin(time*13+k)*3,tip.y+k,1,1);}c.globalAlpha=1;}
 c.restore();return true;
}
