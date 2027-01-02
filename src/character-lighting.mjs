import {blackHoleLightSources} from './black-hole-wand.mjs';
import {sampleTransportProbe,transportFrame} from './pixel-light-transport.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {daylight,lightSources} from './night-cycle.mjs';
import {worldLightField} from './world-lighting.mjs';
import {pointLightVisibility} from './realtime-shadows.mjs';

export function characterLightingFrame(game,room=null,{occluded=true}={}){
 const sources=room?lightSources(game,room):lightSources(game,room).concat(blackHoleLightSources(game));
 const quality=pixelLightQuality(game),field=occluded?worldLightField(game,sources,room):null,probe=transportFrame(game,game,{scenery:game.scenery||[],sources,field,groundAt:()=>room?'caverns':game.generatedEnvironment,sun:daylight(game),ambient:daylight(game),quality});
 return {probe,sun:game.generatedEnvironment==='forest'?daylight(game)*(!game.weather?1:.45):0,ambient:daylight(game),sources,field,room,time:game.time||0,quality};
}
export function characterLightingAt(frame,actor,{lift=(actor.jumpHeight||0)+(actor.groundHeight||0),bodyHeight=22}={}){
 if(!frame)return null;
 if((frame.room||null)!==(actor.room||null))return null;
 const surfaceLift=actor.characterSurfaceLift||0,y=actor.y+surfaceLift;
 const pointHeight=surfaceLift+lift+bodyHeight,point={x:actor.x,y,z:pointHeight};
 const lights=[],limit=(frame.quality||pixelLightQuality()).lightBudget;
 for(const source of frame.sources){
  const sourceHeight=source.height??36,radius=Math.max(1,source.radius||1);
  const distance=Math.hypot(actor.x-source.x,y-source.y,pointHeight-sourceHeight);
  const unoccluded=Math.max(0,1-distance/radius)**2*(source.intensity??1)*(source.flicker??1);
  if(unoccluded<=.015)continue;
  const strength=unoccluded*pointLightVisibility(frame.field,source,point,`actor:${actor.id}`);
  if(strength>.015){
   // Keep a stable, bounded list; weaker offscreen lights never allocate
   // copies or enter a per-actor full-array sort.
   const pos=lights.findIndex(v=>strength>v.strength);
   if(pos>=0||lights.length<limit){lights.splice(pos<0?lights.length:pos,0,{...source,strength,dx:source.x-actor.x,dy:source.y-y+pointHeight-sourceHeight});if(lights.length>limit)lights.pop();}
  }
 }
 return {sun:frame.sun||0,ambient:Math.max(0,Math.min(1,frame.ambient)),bodyHeight,lights,probe:sampleTransportProbe(frame.probe,actor)};
}
// Alpha-clipped palette tint: keeps silhouettes and pixel edges intact, affects
// hair, skin AND equipment, and never changes the unlit animation cache.
let characterRim=null;
export function shadeCharacterSurface(surface,lighting,{pixelsPerWorld=1}={}){
 if(!lighting||(!lighting.lights.length&&!lighting.sun&&!lighting.probe))return;
 const c=surface.getContext('2d'),w=surface.width,h=surface.height;c.save();
 c.globalCompositeOperation='source-atop';
 if(lighting.probe){const b=lighting.probe,fill=c.createLinearGradient(0,h*(b.drama?.31:.22),0,h*.52);fill.addColorStop(0,'rgba('+b.rgb.map(Math.round).join(',')+',0)');fill.addColorStop(1,b.color);c.globalAlpha=b.strength;c.fillStyle=fill;c.fillRect(0,0,w,h);}
 if(lighting.sun){
  const sun=c.createLinearGradient(w*.25,h*.25,w*.65,h*.7);sun.addColorStop(0,'#ffe4a0');sun.addColorStop(.6,'#ffe4a000');sun.addColorStop(1,'#326856');
  c.globalAlpha=lighting.sun*.13;c.fillStyle=sun;c.fillRect(0,0,w,h);
 }
 // Scene night shading already supplies ambient darkness. Only add local
 // source color here, never a second blue night wash over each character.
 const cx=w/2,cy=h/2-(lighting.bodyHeight??22)*pixelsPerWorld,radius=24*pixelsPerWorld;
 for(const source of lighting.lights){
  const distance=Math.hypot(source.dx,source.dy)||1;
  const dx=source.dx/distance*radius,dy=source.dy/distance*radius;
  const gradient=c.createLinearGradient(cx+dx,cy+dy,cx-dx,cy-dy);
  const color=/^#[\da-f]{6}$/i.test(source.color||'')?source.color:'#ffd28b';
  gradient.addColorStop(0,color);gradient.addColorStop(1,color+'00');
  // Keep palette/outline contrast. The scene halo supplies broad illumination;
  // this restrained directional tint supplies source-facing color, not paint.
  c.globalAlpha=Math.min(.24,source.strength*.23);c.fillStyle=gradient;c.fillRect(0,0,w,h);
 }
 c.restore();
 // A thin inner-silhouette rim, never an external halo or a uniformly traced
 // outline. This surface is a lit copy; animation/wardrobe caches stay unlit.
 if(!lighting.lights.length||typeof document==='undefined'||!c.drawImage)return;
 characterRim??=document.createElement('canvas');
 if(characterRim.width!==w||characterRim.height!==h){characterRim.width=w;characterRim.height=h;}
 const rim=characterRim.getContext('2d'),step=Math.max(1,Math.round(pixelsPerWorld));
 c.save();c.globalCompositeOperation='source-atop';
 for(const light of lighting.lights){
  const len=Math.hypot(light.dx,light.dy)||1;
  rim.globalCompositeOperation='source-over';rim.clearRect(0,0,w,h);rim.drawImage(surface,0,0);
  rim.globalCompositeOperation='destination-out';rim.drawImage(surface,-light.dx/len*step,-light.dy/len*step);
  rim.globalCompositeOperation='source-in';rim.fillStyle=/^#[\da-f]{6}$/i.test(light.color||'')?light.color:'#ffd28b';rim.fillRect(0,0,w,h);
  c.globalAlpha=Math.min(.35,light.strength*.48);c.drawImage(characterRim,0,0);
 }
 c.restore();
}
