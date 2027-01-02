import {pixelLightQuality} from './pixel-light-quality.mjs';
// Local optical response of the carried Dreamember source. The world and
// lens rim are already composited; no new texture, readback or gameplay state.
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
function edgeWeight(x,y,w,h,pad){
 return smooth(Math.min(x,y,w-x,h-y)/Math.max(1,pad));
}
export function dreamemberFlarePose(s,w,h,time=0,reduced=false){
 if(s.kind!=='lantern'||!Number.isFinite(s.x+s.y+s.radius)||s.radius<8)return null;
 const scale=Math.max(.55,Math.min(1.75,s.radius/150)),t=reduced?0:time;
 const edge=edgeWeight(s.x,s.y,w,h,26*scale);
 if(edge<=0)return null;
 const dx=w/2-s.x,dy=h/2-s.y,d=Math.hypot(dx,dy),max=s.radius*.84;
 const pulse=.81+.12*Math.sin(t*5.8+.6)+.07*Math.sin(t*9.9+1.1);
 const ghosts=[];
 // Ghost images lie on the actual light-to-optical-center axis. A centered
 // lantern has no displaced ghost artifacts; they emerge while panning.
 const strength=smooth((d-14*scale)/(82*scale));
 if(strength>.005)for(const [i,f,r,color]of [[0,.42,12,'#74ddd2'],[1,.91,18,'#a591da'],[2,1.38,7,'#edcc98']]){
  const length=Math.min(max,d*f),x=s.x+dx/d*length,y=s.y+dy/d*length;
  const opacity=edge*strength*edgeWeight(x,y,w,h,14*scale)*(i===1?.24:i===0?.30:.29);
  if(opacity>.005)ghosts.push({x,y,r:r*scale,color,opacity});
 }
 return {x:s.x,y:s.y,radius:s.radius,scale,pulse,edge,ghosts};
}
function legacyGlow(c,x,y,rx,ry,color,alpha,angle=0){
 if(alpha<=.002||rx<=0||ry<=0)return;
 c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(rx,ry);c.globalAlpha=alpha;
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(.22,color+'c0');g.addColorStop(.58,color+'31');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function legacyGhost(c,g,pulse){
 const {x,y,r,color,opacity}=g;
 c.save();c.globalAlpha=opacity*pulse;
 const lens=c.createRadialGradient(x,y,0,x,y,r);
 lens.addColorStop(0,color+'10');lens.addColorStop(.63,color+'35');lens.addColorStop(.82,color+'c0');lens.addColorStop(1,color+'00');
 c.fillStyle=lens;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
export function drawDreamemberLensFlare(c,lights,w,h,time=0,reduced=false,quality=pixelLightQuality()){
 if(!lights?.length)return;
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip();c.globalCompositeOperation='screen';
 for(const s of lights){
  const p=dreamemberFlarePose(s,w,h,time,reduced);if(!p)continue;
  const {x,y,scale:k,pulse,edge}=p,a=pulse*edge;
  if(!quality.atmosphere){legacyGlow(c,x,y,18*k,13*k,'#87c3b5',a*.36);legacyGlow(c,x,y,42*k,2.9*k,'#a9e5ce',a*.58);legacyGlow(c,x,y,2.0*k,15*k,'#a6e5d6',a*.34);legacyGlow(c,x,y,4.0*k,4.0*k,'#f4ffe7',a*.83);for(const ghost of p.ghosts)legacyGhost(c,ghost,pulse);continue;}
  // Same bounded native gradient taps, after profiling a sprite-cache approach.
  // A green-white source pin, a wide thin optical streak and a very soft
  // secondary perpendicular streak. Deliberately smaller than the actor.
  legacyGlow(c,x,y,18*k,13*k,'#87c3b5',a*.36);
  legacyGlow(c,x,y,42*k,2.2*k,'#a9e5ce',a*.51,-.09);
  legacyGlow(c,x,y,1.65*k,19*k,'#a6e5d6',a*.26,.09);
  legacyGlow(c,x,y,3.4*k,3.4*k,'#f4ffe7',a*.83);
  for(const g of p.ghosts)legacyGhost(c,g,pulse*.84);
 }
 c.restore();
}
