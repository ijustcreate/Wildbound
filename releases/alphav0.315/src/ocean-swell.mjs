// World-space prevailing swell: from north-northwest toward southeast.
// Shore-facing normals refract it locally; leeward strands are sheltered.
// No globe wrapping, camera anchoring, terrain/collision or random state.
export const OCEAN_SWELL=Object.freeze({x:.36,y:Math.sqrt(1-.36*.36),period:6.4,spacing:146});
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};
export const waveFraction=n=>n-Math.floor(n);
export function oceanArrivalPhase(x,y){
 return (x*OCEAN_SWELL.x+y*OCEAN_SWELL.y)/OCEAN_SWELL.spacing
   +.018*Math.sin(x*.027-y*.011);
}
export const shoreArrival=(phase,time)=>waveFraction(time/OCEAN_SWELL.period-phase);
export const shoreExposure=(outX,outY)=>.27+.73*Math.max(0,Math.min(1,-outX*OCEAN_SWELL.x-outY*OCEAN_SWELL.y));
// A crest travels toward land, slows as it breaks, then fades. It never
// animates backwards as a bright reverse wave. A new crest spawns offshore.
export const advanceShoreWave=p=>{const u=clamp(p/.83);return 1-(1-u)*(1-u);};
export const shoreCrestLife=p=>smooth(p/.13)*(1-smooth((p-.70)/.30));
export const offshoreRippleLife=p=>smooth(p/.11)*(1-smooth((p-.76)/.24));

function hash(a,b){
 let n=Math.imul(a+193,0x45d9f3b)^Math.imul(b+971,0x119de1f3);
 n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295;
}
// Curved broken crest strips sampled in absolute world coordinates, shared
// across viewports. One low-opacity stroke and one accent stroke, no raster
// texture allocation, no simulation or per-pixel objects.
export function directionalCrestSegments(area,time,visit){
 const {x:dx,y:dy,spacing,period}=OCEAN_SWELL,tx=-dy,ty=dx;
 const {left,top,width,height}=area;
 const corners=[[left,top],[left+width,top],[left,top+height],[left+width,top+height]];
 let lo=Infinity,hi=-Infinity,aLo=Infinity,aHi=-Infinity;
 for(const [x,y] of corners){const d=x*dx+y*dy,a=x*tx+y*ty;lo=Math.min(lo,d);hi=Math.max(hi,d);aLo=Math.min(aLo,a);aHi=Math.max(aHi,a);}
 const travel=(time/period)*spacing;
 const first=Math.floor((lo-travel-12)/spacing),last=Math.ceil((hi-travel+12)/spacing);
 // Quantized, shared grid; bounded work even on unusually zoomed-out views.
 const step=24*Math.max(1,Math.ceil((aHi-aLo)/4200));
 const start=Math.floor((aLo-24)/step)*step,end=aHi+24;
 for(let k=first;k<=last&&k<first+80;k++){
  const crest=k*spacing+travel;
  for(let a=start;a<=end;a+=step){
   const id=Math.round(a/step),grain=hash(k,id);
   if(grain<.25)continue;
   const span=step*(grain>.71?1.02:.74);
   const curve=u=>crest+Math.sin(u*.024+k*.73)*6+Math.sin(u*.061+k*.31)*2;
   const u=a+span*.5,v=a+span,m=curve(u),d0=curve(a),d1=curve(v);
   visit(Math.round(a*tx+d0*dx),Math.round(a*ty+d0*dy),
     Math.round(u*tx+m*dx),Math.round(u*ty+m*dy),Math.round(v*tx+d1*dx),Math.round(v*ty+d1*dy),grain>.79);
  }
 }
}
const crestPaths=new WeakMap();
export function drawDirectionalOceanCrests(c,area,mask,time){
 // The caller supplies the same quantized water beat as its wash renderer.
 // Reuse path geometry on extra presentation frames and stationary views.
 let cached=crestPaths.get(c);
 const {left,top,width,height}=area;
 if(!cached||cached.time!==time||cached.left!==left||cached.top!==top||cached.width!==width||cached.height!==height){
  const path=new Path2D(),accents=new Path2D();
  directionalCrestSegments(area,time,(ax,ay,mx,my,bx,by,bright)=>{
   const p=bright?accents:path;p.moveTo(ax,ay);p.lineTo(mx,my);p.lineTo(bx,by);
  });
  crestPaths.set(c,cached={left,top,width,height,time,path,accents});
 }
 c.save();c.clip(mask);c.lineWidth=1.25;c.strokeStyle='#cdece766';c.stroke(cached.path);
 c.lineWidth=1.65;c.strokeStyle='#eff8e5a0';c.stroke(cached.accents);c.restore();
}
