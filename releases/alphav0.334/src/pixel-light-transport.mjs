// Bounded first-bounce irradiance and atmosphere for an orthographic 2.5D
// scene. No frame readback, ray-march or inferred hidden geometry.
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {runtimeSun,pointLightVisibility} from './realtime-shadows.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const CELL=72,MAX_CELLS=96,MAX_PROPS=192;
const palette={grass:[112,151,75],forest:[86,133,71],wood:[154,108,67],stone:[154,155,146],sand:[202,173,116],snow:[179,210,230],water:[61,140,160],caverns:[117,98,86],shadow:[97,75,137]};
let qaMask=null;
export const setLightTransportFeatures=names=>{qaMask=names==null?null:new Set(names);};
export function transportEnabled(name,q=pixelLightQuality()){
 const n=name==='contact'||name==='penumbra'?q.softShadows:name==='refraction'?q.water:q.atmosphere;
 return !!n&&(!qaMask||qaMask.has(name));
}
export const transportDrama=q=>(q??pixelLightQuality()).tier==='rich';
const chroma=(rgb,f)=>{const y=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];return rgb.map(v=>clamp(y+(v-y)*f,0,255));};
const stats={cells:0,fieldRebuilds:0,probeSamples:0,bounceDraws:0,rayDraws:0,gradeDraws:0,scatterDraws:0};
export const lightTransportStats=()=>({...stats});
const color=(v)=>'rgb('+v.map(x=>Math.round(clamp(x,0,255))).join(',')+')';
function materialColor(name){
 name=String(name||'').toLowerCase();
 return /snow|ice|frost/.test(name)?palette.snow:/sand|beach|desert/.test(name)?palette.sand:/water|shallow|ocean/.test(name)?palette.water:/shadow|twilight/.test(name)?palette.shadow:/cave|cavern/.test(name)?palette.caverns:/wood|house|stump|log/.test(name)?palette.wood:/ruin|wall|stone|rock|grave|mountain|tower/.test(name)?palette.stone:/tree|forest|bush|palm|leaf/.test(name)?palette.forest:palette.grass;
}
function propColor(p){const v=p.lightMaterialColor??p.color;return /^#[a-f0-9]{6}$/i.test(v||'')?[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)):materialColor(p.kind);}
const fields=new WeakMap(),stamps=new Map();
function bounceStamp(rgb){
 const q=rgb.map(v=>Math.round(v/12)*12),key=q.join(',');
 if(stamps.has(key))return stamps.get(key);
 if(typeof OffscreenCanvas==='undefined'&&!globalThis.document)return null;
 const cv=typeof OffscreenCanvas==='function'?new OffscreenCanvas(32,32):document.createElement('canvas');cv.width=cv.height=32;
 const c=cv.getContext('2d');if(!c)return null;const gr=c.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,color(q));gr.addColorStop(1,'rgba('+q.join(',')+',0)');c.fillStyle=gr;c.fillRect(0,0,32,32);
 if(stamps.size>=24)stamps.delete(stamps.keys().next().value);stamps.set(key,cv);return cv;
}
export function transportFrame(view,g,{scenery=[],sources=[],field,groundAt,sun=0,ambient=0,quality=pixelLightQuality(g)}={}){
 if(!transportEnabled('gi',quality)&&!transportEnabled('probes',quality))return null;
 let f=fields.get(view);
 const epoch=Math.floor((g.time||0)*2),signature=(!f||f.epoch!==epoch||f.scenery!==scenery)?scenery.slice(0,MAX_PROPS).map(p=>[p.id,p.x,p.y,p.destroyed,p.depleted,p.falling].join(':')).join('|'):f.signature;
 if(!f||f.scenery!==scenery||f.g!==g||f.signature!==signature){
  const bins=new Map(),props=[];
  // Scene membership comes from the actual renderer's visible light casters.
  for(const p of scenery){if(props.length>=MAX_PROPS)break;if(!Number.isFinite(p.x+p.y)||p.destroyed||p.depleted||p.falling||p.hidden)continue;
   const x=p.x,y=p.rootY??p.y,r=clamp((p.size||32)*.65,24,108),entry={x,y,r,color:propColor(p),prop:p};props.push(entry);
   const k=Math.floor(x/CELL)+','+Math.floor(y/CELL);let b=bins.get(k);if(!b)bins.set(k,b=[]);b.push(entry);
  }
  f={g,scenery,bins,props,cells:new Map(),signature};fields.set(view,f);stats.fieldRebuilds++;
 }
 f.epoch=epoch;f.admitted=0;f.sources=sources;f.field=field;f.groundAt=groundAt;f.sun=sun;f.ambient=ambient;f.quality=quality;return f;
}
function cell(f,ix,iy){
 const k=ix+','+iy;let value=f.cells.get(k);if(value)return value;
 const x=ix*CELL,y=iy*CELL,base=materialColor(f.groundAt?.(x,y)||'grass'),sum=base.map(v=>v*1.5);let total=1.5;
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)for(const p of f.bins.get((ix+i)+','+(iy+j))||[]){
  const d=Math.hypot(p.x-x,p.y-y),w=clamp(1-d/(p.r+55))**2;if(w<=0)continue;
  for(let k=0;k<3;k++)sum[k]+=p.color[k]*w;total+=w;
 }
 value=sum.map(n=>n/total);if(f.cells.size>=MAX_CELLS)f.cells.delete(f.cells.keys().next().value);f.cells.set(k,value);stats.cells++;return value;
}
export function sampleTransportProbe(f,a){
 if(!f||!transportEnabled('probes',f.quality))return null;
 // Keep party members lit on every view. At most four nearby non-player
 // recipients receive the extra clipped raster; distant crowds use the
 // existing direct light/art paths only.
 const party=f.g.players||[],hero=party.some(p=>p===a||p.id===a.id);
 if(party.length&&!hero){const limit=globalThis.wildboundHandheld?.enabled?2:f.quality.atmosphere>1?4:2;if(f.admitted>=limit||!party.some(p=>Math.hypot(p.x-a.x,p.y-a.y)<180))return null;f.admitted++;}

 const x=a.x/CELL,y=a.y/CELL,ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;
 const c=[cell(f,ix,iy),cell(f,ix+1,iy),cell(f,ix,iy+1),cell(f,ix+1,iy+1)],w=[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];
 const rgb=[0,1,2].map(k=>c.reduce((s,v,i)=>s+v[k]*w[i],0));
 let strength=.12+.14*f.ambient,lit=0;
 // First bounce from nearby actual lamps. Geometric occlusion attenuates its
 // local contribution; ordinary direct lighting remains independently intact.
 for(const s of f.sources){if(lit>=2)break;const d=Math.hypot(a.x-s.x,a.y-s.y),r=s.radius||0;if(d>r*.75||!(r>0))continue;
  const v=clamp(1-d/r)**2*(s.intensity??1)*pointLightVisibility(f.field,s,{x:a.x,y:a.y,z:6},'actor:'+a.id)*.28;
  if(v<.018)continue;
  const k=propColor(s);for(let i=0;i<3;i++)rgb[i]=rgb[i]*(1-v)+k[i]*v;strength+=v*.25;lit++;
 }
 const drama=transportDrama(f.quality),tint=drama?chroma(rgb,1.7):rgb;stats.probeSamples++;return {rgb:tint,color:color(tint),strength:clamp(strength*(drama?2.35:1)*(1-clamp((a.jumpHeight||0)/85)*.6),.05,drama?.62:.32),drama};
}
export function paintTransportBounce(c,f,camera){
 if(!f||!transportEnabled('gi',f.quality)||!camera)return;
 const drama=transportDrama(f.quality),n=f.quality.atmosphere>1?6:3,near=[];
 for(const p of f.props){const d=Math.hypot(p.x-camera.x,p.y-camera.y);if(d>420)continue;let i=near.findIndex(e=>d<e.d);if(i<0&&near.length>=n)continue;near.splice(i<0?near.length:i,0,{p,d});if(near.length>n)near.pop();}
 c.save();c.globalCompositeOperation='screen';
 for(const {p} of near){let irradiance=.07+.15*f.ambient,rgb=p.color;
  for(let i=0,seen=0;i<f.sources.length&&seen<2;i++){const s=f.sources[i],d=Math.hypot(p.x-s.x,p.y-s.y),r=s.radius||0;if(!r||d>=r)continue;
   const a=clamp(1-d/r)**2*(s.intensity??1)*pointLightVisibility(f.field,s,{x:p.x,y:p.y,z:Math.min(28,p.r)},p.prop.id?'prop:'+p.prop.id:null)*.4;if(a<.015)continue;
   const light=propColor(s);rgb=rgb.map((v,k)=>v*(1-a)+v*light[k]/255*a);irradiance+=a*.45;seen++;
  }
  const bounced=drama?chroma(rgb,1.55):rgb;const warm=drama&&/ruin|stone|wall|tower|rock|castle/.test(p.prop.kind||'');if(warm){bounced[0]=clamp(bounced[0]*1.25,0,255);bounced[1]*=.93;bounced[2]*=.62;}const stamp=bounceStamp(bounced);if(!stamp)continue;
  const strength=clamp(irradiance*(drama?2.85:1),0,drama?.67:.29)*(1-clamp(Math.hypot(p.x-camera.x,p.y-camera.y)/480)*.5),r=p.r*(drama?1.52:1.18);
  c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=strength;c.drawImage(stamp,Math.round(p.x-r),Math.round(p.y-r*.65),Math.round(r*2),Math.round(r*1.3));c.restore();stats.bounceDraws++;
 }
 c.restore();
}
export function penumbraRadius(elevation,tier,drama=false){return tier>0?Math.max(1,Math.min(drama?(tier>1?6:4):(tier>1?3:2),Math.round((drama?6.8:3.1)-(drama?4.2:2.5)*clamp(elevation/70)))):0;}
const waterViews=new WeakMap();
export function transportWaterVisible(view,g,bounds,surfaceAt){
 const key=[g.seed,g.trainTest?.design?.activeRoom,...[bounds.left,bounds.top,bounds.right,bounds.bottom].map(v=>Math.floor(v/48))].join(':');
 const old=waterViews.get(view);if(old?.g===g&&old.key===key)return old.wet;
 let wet=false;
 for(const u of [.12,.5,.88])for(const v of [.12,.5,.88]){
  if(wet)break;const k=surfaceAt(bounds.left+(bounds.right-bounds.left)*u,bounds.top+(bounds.bottom-bounds.top)*v);wet=k==='water'||k==='shallow';
 }
 waterViews.set(view,{g,key,wet});return wet;
}
const exposureViews=new WeakMap();
export function transportExposure(view,scene,dt,drama=false){
 const target=clamp((.50-scene)*(drama?1.05:.48),drama?-.30:-.10,drama?.38:.19);let ev=exposureViews.get(view);
 if(ev==null)ev=target;else ev+=(target-ev)*(1-Math.exp(-clamp(dt,0,.10)*2.3));exposureViews.set(view,ev);return ev;
}
export function paintTransportAtmosphere(c,g,view,{w,h,camera,scenery=[],sources=[],sun=0,ambient=0,dt=.016,outdoors=true,rain=0,quality=pixelLightQuality(g)}={}){
 if(!camera||!(w>0&&h>0)||!Number.isFinite(camera.x+camera.y+camera.zoom))return;
 sun=clamp(sun);ambient=clamp(ambient);
 const scatter=outdoors&&transportEnabled('scatter',quality),rays=outdoors&&transportEnabled('rays',quality),grade=transportEnabled('exposure',quality);
 if(!scatter&&!rays&&!grade)return;
 const sky=runtimeSun(g,206,40),elevation=sky.elevation,az=sky.azimuth*Math.PI/180,low=clamp((58-elevation)/53),humid=Math.max(.32+clamp(rain)*.55,(g.weather?.type==='rain'||g.weather==='rain')?.68:(g.weather?.type==='fog'||g.weather==='fog')?.88:.32);
 const drama=transportDrama(quality);c.save();
 if(scatter&&sun>.05){
  // Approximate wavelength-dependent path scatter from real sun elevation
  // and weather. Screen-space atmospheric perspective is deliberately subtle.
  const p=w*(.5+.42*Math.cos(az)),q=h*(.46+.35*Math.sin(az)),gr=c.createRadialGradient(p,q,0,p,q,Math.hypot(w,h)*.80);
  gr.addColorStop(0,'rgba(255,218,147,'+((drama?.175:.085)*sun*(.6+low)+humid*.023)+')');gr.addColorStop(1,'rgba(125,172,191,'+(drama?.012:(.013+humid*.025))+')');c.globalCompositeOperation='screen';c.fillStyle=gr;c.fillRect(0,0,w,h);if(drama){const shade=c.createLinearGradient(p,q,w-p,h-q);shade.addColorStop(0,'rgba(251,208,134,0)');shade.addColorStop(.45,'rgba(78,112,148,.06)');shade.addColorStop(1,'rgba(41,72,122,.37)');c.globalCompositeOperation='multiply';c.fillStyle=shade;c.fillRect(0,0,w,h);}stats.scatterDraws++;
 }
 if(rays&&sun>.18&&low>.13){
  // Shafts align with the actual light vector, originate at tree crown
  // gaps and terminate within their local footprint, not a global overlay.
  const dx=-Math.cos(az),dy=-Math.sin(az)*.69,k=camera.zoom;
  const candidates=[],limit=quality.atmosphere>1?4:2;
  for(const p of scenery){if(!/tree|palm|cedar|oak/.test(p.kind||'')||p.depleted||p.fallen)continue;const d=Math.hypot(p.x-camera.x,p.y-camera.y);if(d>=330)continue;
   const pos=candidates.findIndex(o=>d<o.d);if(pos<0&&candidates.length>=limit)continue;candidates.splice(pos<0?candidates.length:pos,0,{p,d});if(candidates.length>limit)candidates.pop();
  }
  c.globalCompositeOperation='screen';
  for(const {p} of candidates){const sz=p.size||70,x=w/2+(p.x-camera.x)*k,y=h/2+(p.y-camera.y-sz*.43)*k,len=Math.min(drama?300:175,sz*((drama?1.6:1)+low))*k;
   const nx=-dy,ny=dx,offset=sz*.16*k,ay=y+ny*offset,ax=x+nx*offset;
   const ex=ax+dx*len,ey=ay+dy*len,gr=c.createLinearGradient(ax,ay,ex,ey);gr.addColorStop(0,'rgba(255,230,163,0)');gr.addColorStop(.22,'rgba(255,224,150,'+((drama?.43:.095)*sun*low*(.7+humid))+')');gr.addColorStop(1,'rgba(255,227,170,0)');
   c.fillStyle=gr;if(drama){const oldAlpha=c.globalAlpha;for(const [width,opacity] of [[30,.34],[21,.46],[11,.56]]){c.globalAlpha=oldAlpha*opacity;const tip=width*.10;c.beginPath();c.moveTo(ax+nx*tip,ay+ny*tip);c.lineTo(ax-nx*tip,ay-ny*tip);c.lineTo(ex-nx*width*k,ey-ny*width*k);c.lineTo(ex+nx*width*k,ey+ny*width*k);c.closePath();c.fill();}c.globalAlpha=oldAlpha;}else{c.beginPath();c.moveTo(ax+nx*2,ay+ny*2);c.lineTo(ax-nx*2,ay-ny*2);c.lineTo(ex-nx*13*k,ey-ny*13*k);c.lineTo(ex+nx*13*k,ey+ny*13*k);c.closePath();c.fill();}stats.rayDraws++;
  }
 }
 if(grade){
  const light=sources.reduce((v,s)=>Math.max(v,clamp(s.intensity??1)*clamp(1-Math.hypot(s.x-camera.x,s.y-camera.y)/(s.radius||1))),0);
  const scene=clamp((outdoors?ambient*.83:.19)+light*.27),ev=transportExposure(view,scene,dt,drama);
  c.globalCompositeOperation=ev>=0?'screen':'multiply';c.globalAlpha=Math.abs(ev)*(drama?.73:.44);c.fillStyle=ev>=0?(drama?'#d2d5e7':'#aaaebd'):(drama?'#8c9db6':'#b9b1a2');c.fillRect(0,0,w,h);
  c.globalCompositeOperation='soft-light';c.globalAlpha=(drama?.49:.075)+(1-ambient)*(drama?.12:.03);if(drama&&outdoors){const g0=c.createLinearGradient(w*(.5+.42*Math.cos(az)),h*(.46+.35*Math.sin(az)),w*(.5-.42*Math.cos(az)),h*(.54-.35*Math.sin(az)));g0.addColorStop(0,'#f5bc70');g0.addColorStop(.49,'#b4b6a0');g0.addColorStop(1,'#526dbe');c.fillStyle=g0;}else c.fillStyle=outdoors&&low>.5?'#dbaf86':ambient>.5?'#acbea6':drama?'#728bc3':'#8a9fbd';c.fillRect(0,0,w,h);stats.gradeDraws++;
 }
 c.restore();
}
