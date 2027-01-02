// Native pixel optical point spread: core and halo size follow catalogued
// magnitude. A dim chart member gets only enough luminous light to read a
// junction, never a disconnected locator cross or oversized chart icon.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export function starGlowProfile(magnitude,{night=1,gain=0,chart=false,centered=0,flicker=1}={}){
 const mag=Number.isFinite(magnitude)?clamp(magnitude,-3,16):16;
 const flux=10**(-.4*mag),light=clamp(night)*clamp((1.2+.48*clamp(gain))*flux**.32)*clamp(flicker,.9,1.1);
 const minimum=chart?clamp(night)*(.18+.18*clamp(centered)):0;
 const halo=mag<-.55?4:mag<.75?3:mag<2.35?2:mag<4?1:0;
 return {intensity:clamp(Math.max(light,minimum)),haloRadius:Math.max(halo,chart?1:0),coreRadius:mag<.70?1:0};
}
const kernels=new Map();
function kernel(radius){if(kernels.has(radius))return kernels.get(radius);const points=[];
 for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
  if(x===0&&y===0)continue;const d=Math.hypot(x,y);if(d>radius+.45)continue;
  const alpha=.26*Math.exp(-d*d/(2*Math.max(.53,radius*.49)**2));if(alpha>=.013)points.push([x,y,alpha]);
 }kernels.set(radius,points);return points;}
function paleCore(shade){if(!/^#[0-9a-f]{6}$/i.test(shade))return '#f0f2fa';return '#'+[1,3,5].map(i=>Math.round(parseInt(shade.slice(i,i+2),16)*.64+255*.36).toString(16).padStart(2,'0')).join('');}
export function paintStarGlow(c,x,y,shade,profile){
 const {intensity,haloRadius,coreRadius}=profile;if(!(intensity>0))return;
 c.fillStyle=shade;
 for(const [dx,dy,weight] of kernel(haloRadius)){c.globalAlpha=intensity*weight;c.fillRect(x+dx,y+dy,1,1);}
 if(coreRadius){
  c.globalAlpha=intensity*.49;c.fillRect(x-1,y,3,1);c.fillRect(x,y-1,1,3);
  c.globalAlpha=intensity*.23;for(const dy of [-1,1])for(const dx of [-1,1])c.fillRect(x+dx,y+dy,1,1);
 }
 c.globalAlpha=intensity;c.fillStyle=coreRadius?paleCore(shade):shade;c.fillRect(x,y,1,1);
}
