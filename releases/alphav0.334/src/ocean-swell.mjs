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
// World-anchored long-wave roughness. Sparse cached geography samples
// measure upstream shelter; two coherent noise scales vary wave energy
// without a random per-frame reset or a second water simulation.
const FIELD=384,ROUGH_LIMIT=768,roughFields=new WeakMap(),defaultSample=()=>({depth:1,exposure:1});
const mix=(a,b,t)=>a+(b-a)*t;
function noise(x,y,scale,seed){
 const u=x/scale,v=y/scale,ix=Math.floor(u),iy=Math.floor(v),fx=smooth(u-ix),fy=smooth(v-iy);
 return mix(mix(hash(ix+seed,iy),hash(ix+1+seed,iy),fx),mix(hash(ix+seed,iy+1),hash(ix+1+seed,iy+1),fx),fy);
}
function fieldCell(sample,x,y){
 let cache=roughFields.get(sample);if(!cache){cache=new Map();roughFields.set(sample,cache);}
 const key=x+':'+y;if(cache.has(key))return cache.get(key);
 const raw=sample(x*FIELD,y*FIELD)||{},cell={depth:clamp(raw.depth??1),exposure:clamp(raw.exposure??1)};
 if(cache.size>=ROUGH_LIMIT)cache.delete(cache.keys().next().value);cache.set(key,cell);return cell;
}
export function oceanRoughnessAt(x,y,time=0,{sample=defaultSample,weather=0}={}){
 const ix=Math.floor(x/FIELD),iy=Math.floor(y/FIELD),fx=smooth(x/FIELD-ix),fy=smooth(y/FIELD-iy);
 const a=fieldCell(sample,ix,iy),b=fieldCell(sample,ix+1,iy),d=fieldCell(sample,ix,iy+1),e=fieldCell(sample,ix+1,iy+1);
 const blend=key=>mix(mix(a[key],b[key],fx),mix(d[key],e[key],fx),fy);
 const depth=blend('depth'),exposure=blend('exposure');
 // Broad gust lanes travel downwind slowly while stationary geography
 // keeps a sheltered bay quiet. Fine variation remains anchored in world.
 const drift=time*2.2;
 const broad=noise(x-OCEAN_SWELL.x*drift,y-OCEAN_SWELL.y*drift,610,11);
 const fine=noise(x-OCEAN_SWELL.x*drift*.45,y-OCEAN_SWELL.y*drift*.45,190,29);
 const swell=clamp(.10+broad*.68+fine*.20);
 return clamp(.08+swell*(.27+.73*exposure)*(.40+.60*depth)+clamp(weather)*(.16+.20*exposure));
}
export function oceanRoughnessCacheSize(sample=defaultSample){return roughFields.get(sample)?.size||0;}
// Distinct smooth stretches, broken whitecaps and trailing ripples are
// sampled in one bounded world-space crest traversal. Existing callback
// arguments and main swell phase/speed remain compatible with shore wakes.
export function directionalCrestSegments(area,time,visit,options={}){
 const {x:dx,y:dy,spacing,period}=OCEAN_SWELL,tx=-dy,ty=dx;
 const {left,top,width,height}=area;
 const corners=[[left,top],[left+width,top],[left,top+height],[left+width,top+height]];
 let lo=Infinity,hi=-Infinity,aLo=Infinity,aHi=-Infinity;
 for(const [x,y] of corners){const d=x*dx+y*dy,a=x*tx+y*ty;lo=Math.min(lo,d);hi=Math.max(hi,d);aLo=Math.min(aLo,a);aHi=Math.max(aHi,a);}
 const travel=(time/period)*spacing;
 const first=Math.floor((lo-travel-28)/spacing),last=Math.ceil((hi-travel+28)/spacing);
 const baseStep=options.portable?30:24;
 const step=baseStep*Math.max(1,Math.ceil((aHi-aLo)/4200));
 const start=Math.floor((aLo-32)/step)*step,end=aHi+32;
 let count=0;const limit=options.portable?1100:1900;
 for(let k=first;k<=last&&k<first+80&&count<limit;k++){
  const crest=k*spacing+travel;
  for(let a=start;a<=end&&count<limit;a+=step){
   const id=Math.round(a/step),grain=hash(k,id),mid=a+step*.5;
   const wx=mid*tx+crest*dx,wy=mid*ty+crest*dy;
   const rough=oceanRoughnessAt(wx,wy,time,options);
   if(grain<.49-rough*.34)continue;
   // The same crest line through its adjoining segments has similar energy
   // and gently varied width. Deep troughs don't abruptly flicker on/off.
   const span=step*(.38+.60*rough+grain*.22);
   const amp=2+rough*8,curve=u=>crest+Math.sin(u*.024+k*.73)*amp+Math.sin(u*.061+k*.31)*(1+rough*2.7)+Math.sin(u*.009+k*.24)*4;
   const u=a+span*.5,v=a+span,m=curve(u),d0=curve(a),d1=curve(v);
   const style=rough<.37?0:rough<.63?1:2;
   const whitecap=rough>.60&&grain>.66;
   visit(Math.round(a*tx+d0*dx),Math.round(a*ty+d0*dy),Math.round(u*tx+m*dx),Math.round(u*ty+m*dy),Math.round(v*tx+d1*dx),Math.round(v*ty+d1*dy),whitecap,whitecap?3:style,rough);count++;
   // Short broken parallel ripples ride behind exposed crests, not expanding
   // circles. At high quality more small rough wakes, but same primary swell.
   if(rough>.57&&grain>(options.quality>0?.68:.80)&&count<limit){
    const offset=11+rough*9,half=span*.48,va=a+half;
    const l=curve(a)-offset,n=curve(va)-offset,r=curve(a+half*2)-offset;
    visit(Math.round(a*tx+l*dx),Math.round(a*ty+l*dy),Math.round(va*tx+n*dx),Math.round(va*ty+n*dy),Math.round((a+half*2)*tx+r*dx),Math.round((a+half*2)*ty+r*dy),false,4,rough);count++;
   }
  }
 }
 return count;
}
const crestPaths=new WeakMap();
const crestStyles=[['#b8e0d52e',1],['#cdece76a',1.2],['#deefdf8f',1.45],['#f6fbd5b6',1.7],['#a4d6d348',1]];
export function drawDirectionalOceanCrests(c,area,mask,time,options={}){
 let cached=crestPaths.get(c);
 const {left,top,width,height}=area,weather=Math.round(clamp(options.weather??0)*8)/8,quality=options.quality||0,portable=!!options.portable;
 if(!cached||cached.time!==time||cached.left!==left||cached.top!==top||cached.width!==width||cached.height!==height||cached.weather!==weather||cached.quality!==quality||cached.portable!==portable||cached.sample!==options.sample){
  const paths=crestStyles.map(()=>new Path2D()),counts=new Uint16Array(paths.length);
  const total=directionalCrestSegments(area,time,(ax,ay,mx,my,bx,by,bright,style)=>{
   const p=paths[style];p.moveTo(ax,ay);p.lineTo(mx,my);p.lineTo(bx,by);counts[style]++;
  },{...options,weather,quality,portable});
  crestPaths.set(c,cached={left,top,width,height,time,weather,quality,portable,sample:options.sample,paths,counts,total});
 }
 c.save();c.clip(mask);
 for(let i=0;i<crestStyles.length;i++)if(cached.counts[i]){c.strokeStyle=crestStyles[i][0];c.lineWidth=crestStyles[i][1];c.stroke(cached.paths[i]);}
 c.restore();return cached.total;
}
export function oceanCrestStats(c){const s=crestPaths.get(c);return s?{segments:s.total,styles:Array.from(s.counts),weather:s.weather,quality:s.quality,portable:s.portable,limit:s.portable?1100:1900}:null;}
