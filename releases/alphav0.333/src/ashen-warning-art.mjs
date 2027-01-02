// Painted combat effects. Only the exact engine shape defines the area;
// organic mineral texture, heat, dust and blade wisps live inside that mask.
// One persistent 270×210 native pixel raster; no WebGL/filter/blur work.
import {ASHEN_ATTACK_SHAPES as shape} from './ashen-duel.mjs';
const TAU=Math.PI*2,W=270,H=210,clamp=t=>Math.max(0,Math.min(1,t));
const palettes={
 lunge:[[69,28,38],[142,56,45],[203,91,49],[248,166,83],[255,229,166]],
 combo:[[69,25,44],[153,49,55],[217,97,59],[250,178,92],[255,237,184]],
 slam:[[66,37,30],[147,64,42],[214,105,50],[251,174,85],[255,229,163]],
 smoke:[[35,30,57],[72,53,91],[123,82,139],[190,130,209],[233,190,240]],
 rain:[[42,28,53],[99,57,93],[175,98,139],[226,152,181],[255,219,212]],
 sweep:[[70,31,43],[151,60,49],[217,95,53],[248,171,90],[255,229,174]],
 ring:[[65,25,35],[158,55,38],[223,99,42],[255,169,73],[255,234,164]],
 cross:[[33,27,56],[81,53,116],[152,96,184],[204,157,244],[251,221,255]],
 retreat:[[30,47,52],[65,91,90],[106,148,141],[173,211,197],[228,245,228]],
 phase:[[45,26,64],[91,59,127],[151,93,183],[220,167,234],[255,232,254]]
};
const hash=(x,y,k=0)=>{let n=Math.imul(x+1297,0x45d9f3b)^Math.imul(y+4831,0x119de1f3)^Math.imul(k+133,0x27d4eb2d);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
const sm=t=>t*t*(3-2*t);
function noise(x,y,s,k=0){const X=x/s,Y=y/s,ix=Math.floor(X),iy=Math.floor(Y),fx=sm(X-ix),fy=sm(Y-iy);const a=hash(ix,iy,k),b=hash(ix+1,iy,k),c=hash(ix,iy+1,k),d=hash(ix+1,iy+1,k);return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;}
let texture,cv,pen,frame;
function setup(){
 if(cv)return;cv=document.createElement('canvas');cv.width=W;cv.height=H;pen=cv.getContext('2d');frame=pen.createImageData(W,H);
 // Pre-authored-style pixel clusters: broad ash, fine grain, cellular cracked
 // veins, and mineral fragments. Spatially coherent in world coordinates.
 texture=new Float32Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,wx=x*2+1,wy=y*2+1;
  const n=.56*noise(wx,wy,27,1)+.28*noise(wx,wy,9,2)+.16*noise(wx,wy,3,3),fine=hash(x,y,4);
  const px=wx+noise(wx,wy,28,5)*14,py=wy+noise(wx,wy,31,6)*14,ix=Math.floor(px/21),iy=Math.floor(py/21);
  let d0=1e6,d1=1e6;
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const X=(ix+u+hash(ix+u,iy+v,7)*.8+.1)*21,Y=(iy+v+hash(ix+u,iy+v,8)*.8+.1)*21,d=Math.hypot(px-X,py-Y);if(d<d0){d1=d0;d0=d;}else if(d<d1)d1=d;}
  texture[i]=n;texture[i+1]=fine;texture[i+2]=clamp(1-(d1-d0)/2.8);texture[i+3]=noise(wx,wy,47,9);
 }
}
const masks=new WeakMap();
function geometry(m,b){
 const name=m.name,goal=m.goal||b,dir=m.dir||{x:1,y:0},a=Math.atan2(dir.y??0,dir.x??1),dx=Math.cos(a),dy=Math.sin(a);
 const x=name==='combo'?b.x:goal.x,y=name==='combo'?b.y:goal.y,st=m.start||b,len=Math.hypot(goal.x-st.x,goal.y-st.y)||1,lx=(goal.x-st.x)/len,ly=(goal.y-st.y)/len;
 const radius=name==='combo'?shape.comboRange:name==='slam'?shape.slamRadius:name==='smoke'?m.r||shape.smokeRadius:name==='rain'?m.r||23:name==='sweep'?shape.sweepRadius:name==='ring'?shape.ringOuter:name==='cross'?shape.crossRange:name==='lunge'?shape.lungeRadius:m.r||110;
 return {name,x,y,dx,dy,a,st,len,lx,ly,radius};
}
function maskFor(owner,m,b,impact=false){
 setup();const g=geometry(m,b),{name,x,y,a,dx,dy,st,len,lx,ly,radius:r}=g;
 // Impact lunge is local and directional, not the prior full warning lane.
 const localLunge=impact&&name==='lunge';
 const key=[name,x,y,a,st.x,st.y,len,r,localLunge].join(':');const prev=masks.get(owner);if(prev?.key===key)return prev;
 const list=[];let x0=x-r-2,x1=x+r+2,y0=y-r-2,y1=y+r+2;
 if(name==='lunge'&&!localLunge){x0=Math.min(st.x,x)-r;x1=Math.max(st.x,x)+r;y0=Math.min(st.y,y)-r;y1=Math.max(st.y,y)+r;}
 if(name==='cross'){x0=x-r-shape.crossHalfWidth;x1=x+r+shape.crossHalfWidth;y0=y-r-shape.crossHalfWidth;y1=y+r+shape.crossHalfWidth;}
 for(let j=Math.max(0,Math.floor(y0/2));j<Math.min(H,Math.ceil(y1/2));j++)for(let i=Math.max(0,Math.floor(x0/2));i<Math.min(W,Math.ceil(x1/2));i++){
  const X=i*2+1,Y=j*2+1,u=X-x,v=Y-y,along=u*dx+v*dy,side=-u*dy+v*dx;
  let edge=-1,motion=0,lateral=0,grain=0,d,theta,delta;
  if(name==='cross'){
   const A=Math.abs(along),B=Math.abs(side),h=shape.crossHalfWidth;edge=Math.max(Math.min(r-A,h-B),Math.min(r-B,h-A));
   if(edge<0)continue;
   motion=Math.max(A,B)/r;lateral=Math.min(A,B)/h;grain=Math.abs(Math.sin(Math.min(A,B)*.35+Math.sin(Math.max(A,B)*.035)*1.7));
   d=Math.hypot(u,v);theta=Math.atan2(v,u);
  }else if(name==='lunge'&&!localLunge){
   const A=X-st.x,B=Y-st.y,axis=A*lx+B*ly,cross=-A*ly+B*lx,cap=clamp(axis/len)*len;
   edge=r-Math.hypot(A-lx*cap,B-ly*cap);if(edge<0)continue;
   motion=clamp(axis/len);lateral=Math.abs(cross)/r;
   grain=Math.abs(Math.sin(cross*.23+Math.sin(axis*.05)*.9));d=Math.hypot(u,v);theta=Math.atan2(v,u);
  }else{
   d=Math.hypot(u,v);edge=r-d;if(edge<0)continue;
   if(name==='ring'){edge=Math.min(d-shape.ringInner,edge);if(edge<0)continue;}
   theta=Math.atan2(v,u);delta=theta-a;if(delta>Math.PI)delta-=TAU;else if(delta< -Math.PI)delta+=TAU;
   motion=d/r;lateral=Math.abs(side)/r;
   if(name==='combo'){
    const diff=shape.comboAngle-Math.abs(delta);edge=diff<0?-1:Math.min(edge,d*Math.sin(diff));if(edge<0)continue;
    motion=clamp((delta+shape.comboAngle)/(2*shape.comboAngle));grain=Math.abs(Math.sin(d*.26+Math.sin(delta*8)*.8));
   }else if(name==='ring'){
    motion=clamp((d-shape.ringInner)/(shape.ringOuter-shape.ringInner));grain=Math.abs(Math.sin(theta*13+Math.sin(d*.11)*1.5));
   }else{
    if(name==='sweep')motion=(delta/TAU+1)%1;
    grain=Math.abs(Math.sin(theta*(name==='smoke'?7:12)+Math.sin(d*.15)*1.8));
   }
  }
  const rnorm=d/r,index=(j*W+i)*4;
  list.push(index,edge,clamp(motion),clamp(lateral),clamp(grain),clamp(rnorm),theta);
 }
 const value={key,points:new Float32Array(list),g};masks.set(owner,value);return value;
}
function write(data,idx,rgb,alpha){
 alpha=Math.max(0,Math.min(255,Math.round(alpha)));if(alpha<=data[idx+3])return;
 data[idx]=rgb[0];data[idx+1]=rgb[1];data[idx+2]=rgb[2];data[idx+3]=alpha;
}
function warning(owner,m,b,p,time){
 const M=maskFor(owner,m,b),name=M.g.name,colors=palettes[name]||palettes.phase,A=M.points,data=frame.data;
 for(let i=0;i<A.length;i+=7){
  const idx=A[i],edge=A[i+1],u=A[i+2],lat=A[i+3],grain=A[i+4],rad=A[i+5],theta=A[i+6],grainA=texture[idx],fine=texture[idx+1],crack=texture[idx+2],cloud=texture[idx+3];
  const rim=clamp(1-edge/7),rimCore=clamp(1-edge/2.6),spark=grainA>.61&&fine>.79;
  let flow=0,pattern=0;
  if(name==='lunge'){flow=clamp(1-Math.abs(u-p)/.22);pattern=(1-grain)*(.65+.35*cloud)*(.45+.55*(1-lat));}
  else if(name==='combo'){flow=clamp(1-Math.abs(u-p)/.22)*(.35+.65*rad);pattern=(1-grain)*rad;}
  else if(name==='slam'||name==='rain'){flow=clamp(1-Math.abs(rad-(1-p*.82))/.16);pattern=crack*.8+(1-grain)*.22;}
  else if(name==='smoke'){flow=clamp((cloud+p*.3-.25)*1.3);pattern=grainA*.62+crack*.12;}
  else if(name==='sweep'){const d=Math.abs(u-p),wrap=Math.min(d,1-d);flow=clamp(1-wrap/.21)*rad;pattern=(1-grain)*rad;}
  else if(name==='ring'){flow=clamp(1-Math.abs(u-p)/.2);pattern=(1-grain)*.5+crack*.35;}
  else if(name==='cross'){flow=clamp(1-Math.abs(u-p)/.26);pattern=(1-grain)*(.35+.65*(1-lat));}
  // Base is transparent wet ash, not opaque debug fill. The heat seam
  // remains recognizable even during the first frame, with clusters of
  // hot flakes instead of a stroked vector outline.
  let heat=clamp(.10+rim*.46+rimCore*.20+pattern*.19+crack*.23+flow*.18+grainA*.14);
  if(spark&&rim>.22)heat=clamp(heat+.18);
  const color=colors[Math.min(4,Math.floor(heat*4.8))];
  let alpha=45+grainA*35+rim*78+rimCore*24+crack*49+flow*38+pattern*22;
  if(spark&&heat>.65)alpha+=29;
  if(name==='smoke')alpha+=16*cloud;
  if(name==='ring'&&rim>.5)alpha+=17;
  if(p>.75&&rimCore>.2)alpha+=28*(p-.75)/.25;
  write(data,idx,color,alpha);
 }
}
function impactPaint(h){
 const x=h.x,y=h.y,kind=h.kind,m={name:kind,goal:h,start:h,r:h.r,dir:h.dir||{x:1,y:0}},M=maskFor(h,m,h,true),A=M.points,data=frame.data;
 const f=clamp(h.age/h.life),life=1-f,colors=palettes[kind]||palettes.phase;
 for(let i=0;i<A.length;i+=7){
  const idx=A[i],edge=A[i+1],u=A[i+2],lat=A[i+3],grain=A[i+4],rad=A[i+5],theta=A[i+6],n=texture[idx],fine=texture[idx+1],crack=texture[idx+2],cloud=texture[idx+3];
  let energy=0,ash=0;
  if(kind==='cross'){
   // Four coursing sword eruptions. Ragged outer tongues, a narrow core,
   // longitudinal variation and sparks inside the exact cross footprint.
   const tongue=clamp((1-lat)*1.8+cloud*.60-.53);
   const core=clamp(1-Math.abs(lat-(n-.48)*.26)/(.19+cloud*.08));
   energy=Math.max(core*.96,tongue*(.43+.57*(1-grain))*(.67+.33*clamp(1-Math.abs(u-f*1.1)/.70)));
   ash=clamp(tongue*.55+crack*.25+n*.25);
  }else if(kind==='combo'){
   const edgeBand=clamp(1-Math.abs(rad-(.83+f*.12))/.16);
   energy=edgeBand*clamp(.35+n*.7)*(1-grain*.22);ash=edgeBand*.32;
  }else if(kind==='lunge'){
   energy=clamp((1-lat)*1.3-.4)*(1-grain*.4)*clamp(1-rad*.7);ash=crack*.28+n*.15;
  }else if(kind==='sweep'){
   const d=Math.abs(u-f),wrap=Math.min(d,1-d),crescent=clamp(1-wrap/.26);
   energy=clamp(1-Math.abs(rad-(.81+f*.13))/.19)*(.32+.68*crescent)*clamp(.5+n*.6);ash=clamp((rad-.50)*.8)*n*.5;
  }else if(kind==='ring'){
   const rims=clamp(1-Math.min(u,1-u)*8),wave=clamp(1-Math.abs(u-f)/.16);
   energy=clamp(rims*.78+wave*.55)*(1-grain*.15);ash=crack*.45+n*.2;
  }else if(kind==='smoke'){
   energy=clamp(n+cloud*.3-rad*.8)*.8;ash=clamp(n*1.5-rad*.65);
  }else{
   const front=clamp(1-Math.abs(rad-(.14+.84*f))/.14);
   energy=clamp(front*(.46+n*.54)+crack*.35*clamp(1-rad)+clamp(1-rad/.46)*(1-f)*.82);ash=clamp(n*.5+crack*.45)*(1-rad*.35);
  }
  energy=clamp(energy);const heat=clamp(.15+energy*.87+fine*.08);
  if(energy<.12&&ash<.2)continue;
  const color=colors[Math.min(4,Math.floor(heat*5))];
  const alpha=(energy*245+ash*77+(fine>.94&&energy>.4?35:0))*life;
  write(data,idx,color,alpha);
 }
}
function composite(c){pen.putImageData(frame,0,0);c.save();c.imageSmoothingEnabled=false;c.drawImage(cv,0,0,W*2,H*2);c.restore();}
export function warmAshenEffectArt(){setup();}
export function drawAshenWarningLayer(c,s,time=0){
 const m=s.move,b=s.boss,warn=m&&(s.mode==='windup'||s.mode==='strike'&&!m.committed)&&!['retreat','rain'].includes(m.name);
 const rain=s.hazards.filter(h=>h.kind==='blade'&&h.age<h.delay),smoke=s.hazards.filter(h=>h.kind==='smoke'&&h.age<h.delay);
 if(!warn&&!rain.length&&!smoke.length)return;setup();frame.data.fill(0);
 for(const h of rain)warning(h,{name:'rain',goal:h,r:h.r},b,clamp(h.age/h.delay),time);
 for(const h of smoke)warning(h,{name:'smoke',goal:h,r:h.r},b,clamp(h.age/h.delay),time);
 if(warn){const p=s.mode==='windup'?clamp((1-s.timer/Math.max(.001,s.phaseDuration||1))*.78):clamp(.78+.22*m.elapsed/Math.max(.001,m.hitAt));warning(m,m,b,p,time);}
 composite(c);
}
export function drawAshenImpactLayer(c,s){const h=s.impact;if(!h)return;setup();frame.data.fill(0);impactPaint(h);composite(c);}
export function drawAshenRetreatCue(c,s,time=0){
 const m=s.move;if(!m||m.name!=='retreat'||!['windup','strike'].includes(s.mode))return;
 // The retreat is non-damaging: pale dust and small ash grains only,
 // contrasting with the large warm/cold dangerous floor effects.
 const x=m.start.x,y=m.start.y,dx=m.goal.x-x,dy=m.goal.y-y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
 c.save();for(let i=1;i<24;i++){const d=i/24,off=(hash(i,3)-.5)*20,X=x+dx*d-uy*off,Y=y+dy*d+ux*off,sz=hash(i,5)>.65?3:2;c.globalAlpha=(1-d)*.72;c.fillStyle=i%3===0?'#d0d6c7':'#8da0a0';c.fillRect(Math.round(X/2)*2,Math.round(Y/2)*2,sz,sz);}c.restore();
}
export function drawAshenActiveSmoke(c,s,time=0){
 const active=s.hazards.filter(h=>h.kind==='smoke'&&h.age>=h.delay);if(!active.length)return;setup();frame.data.fill(0);
 for(const h of active){
  const M=maskFor(h,{name:'smoke',goal:h,r:h.r},h),A=M.points,data=frame.data,colors=palettes.smoke;
  const life=clamp(1-(h.age-h.delay)/Math.max(.01,h.life));
  for(let i=0;i<A.length;i+=7){const idx=A[i],edge=A[i+1],rad=A[i+5],n=texture[idx],fine=texture[idx+1],cloud=texture[idx+3];
   const swirl=.5+.5*Math.sin(A[i+6]*3+rad*4-h.age*1.6),opacity=clamp(n*.8+cloud*.5+swirl*.12-rad*.28);
   const heat=clamp(.12+opacity*.55+(fine>.9?.11:0));write(data,idx,colors[Math.floor(heat*4)],(70+opacity*130+Math.max(0,1-edge/5)*38)*Math.min(1,life*4+.15));}
 }
 composite(c);
}
