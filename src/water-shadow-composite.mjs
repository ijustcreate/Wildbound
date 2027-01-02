import {OCEAN_SWELL} from './ocean-swell.mjs';
// World-space depth clips. The original projected alpha is intersected only
// once per destination pixel; no backdrop reads, texture rebuilds or full-screen CPU loop.
const cache=new WeakMap();
export function waterShadowPaths(wet,shallow=null){if(!wet)return null;
 const deep=new Path2D(wet);if(shallow)deep.addPath(shallow);return {wet,shallow,deep};}
export function boardWaterShadowPaths(g,bounds,at){
 if(typeof Path2D==='undefined'||!bounds)return null;
 const step=g.generatedEnvironment==='swamp'?8:32,left=Math.floor(bounds.left/step)*step,top=Math.floor(bounds.top/step)*step,right=Math.ceil(bounds.right/step)*step,bottom=Math.ceil(bounds.bottom/step)*step;
 const signature=[left,top,right,bottom,Math.floor((g.time||0)*2),g.seed,g.generatedEnvironment].join(':');
 const old=cache.get(g);if(old?.signature===signature&&old.terrain===g.terrain)return old.paths;
 const wet=new Path2D(),shallow=new Path2D();let n=0,s=0;
 // Merge each row of material into runs instead of one canvas path per tile.
 for(let y=top;y<bottom;y+=step){
  let start=left,prev=null;
  for(let x=left;x<=right;x+=step){const k=x<right?at(x+step/2,y+step/2):null;
   const m=k==='shallow'?'shallow':k==='water'||k==='floodbridge'?'water':null;
   if(m===prev&&x<right)continue;
   if(prev){wet.rect(start,y,x-start,step);n++;if(prev==='shallow'){shallow.rect(start,y,x-start,step);s++;}}
   start=x;prev=m;
  }
 }
 const paths=n?waterShadowPaths(wet,s?shallow:null):null;cache.set(g,{signature,terrain:g.terrain,paths});return paths;
}
export function shadowWorldBounds(x,y,r=96){return {left:x-r,top:y-r,right:x+r,bottom:y+r};}
// Refraction follows the prevailing swell along world Y, with a short ripple
// riding it. This is the transverse component of the water wave, not a
// camera-relative wobble. Shallows bend less and deep water bends further.
const swellWaveY=2*Math.PI*OCEAN_SWELL.y/OCEAN_SWELL.spacing;
const swellWaveTime=2*Math.PI/OCEAN_SWELL.period;
export function shadowWaterOffset(y,time,depth){
 return Math.round(depth*(2.2*Math.sin(y*swellWaveY-time*swellWaveTime)+.7*Math.sin(y*.088-time*1.83)));
}
export function paintShadowWithWater(c,paths,bounds,time,paint,{strip=16,stripPaint=null}={}){
 if(!paths||!bounds){paint();return;}
 const {left,top,right,bottom}=bounds;
 const land=new Path2D();land.rect(left,top,right-left,bottom-top);land.addPath(paths.wet);
 c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
 c.save();c.clip(land,'evenodd');paint();c.restore();
 for(const [path,alpha,depth,rule]of [[paths.shallow,.77,1,'nonzero'],[paths.deep,.58,2,'evenodd']]){
  if(!path)continue;
  c.save();c.clip(path,rule);c.globalAlpha*=alpha;
  // Horizontal strips are globally registered to water, so nearby shadows
  // deform coherently. Original land artwork remains bit-for-bit unchanged.
  for(let y=Math.floor(top/strip)*strip;y<bottom;y+=strip){
   const y0=Math.max(top,y),y1=Math.min(bottom,y+strip),shift=shadowWaterOffset(y+strip*.5,time||0,depth);
   c.save();c.beginPath();c.rect(left,y0,right-left,y1-y0);c.clip();c.translate(shift,0);
   if(stripPaint)stripPaint(y0,y1);else paint();
   c.restore();
  }c.restore();
 }
 c.restore();
}
export function shadowWaterContact(paths,x,y,time,size=48,previous=null){
 if(!paths)return previous;
 const b=shadowWorldBounds(x,y,Math.ceil(size*1.8));
 return (c,paint)=>{const draw=()=>paintShadowWithWater(c,paths,b,time,paint,{strip:8});if(previous)previous(c,draw);else draw();};
}
