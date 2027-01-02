import {expeditionReality} from './expedition-player-layers.mjs';
import {dreamRealmSources} from './iri-dream.mjs';

// A quiet dry-straw material, not a luminous actor or a post-process.
export const twilightWheatPalette=['#4a4057','#64546f','#7c6987','#95839e'];
export const twilightWheatActive=g=>!!g&&expeditionReality(g);
// Only the genuine Dreamember reality-restoration sources, never ordinary lamps.
export const twilightWheatLights=g=>twilightWheatActive(g)?dreamRealmSources(g).filter(s=>s.kind!=='window').slice(0,8):[];
export const wheatDreamCore=s=>s.kind==='candle'?.90:.78;
export function wheatDreamLightAt(lights,x,y){
 let a=0;
 for(const s of lights){if(s.clip&&(x<s.clip.x||y<s.clip.y||x>s.clip.x+s.clip.w||y>s.clip.y+s.clip.h))continue;
  const r=Math.hypot(x-s.x,y-s.y)/s.radius,k=wheatDreamCore(s),t=Math.max(0,Math.min(1,(r-k)/(1-k)));
  a=Math.max(a,1-t*t*(3-2*t));
 }
 return a;
}

// CPU crop variant must be clipped in world space, even as the native tuft
// bends and sways. Only boundary-intersecting tufts need a miniature mask.
let mask,lit;
export function drawTwilightWheatSprite(c,muted,gold,lights,p,half,above,scale,shear,vertical){
 if(!lights.length){c.drawImage(muted,-half,-above);return;}
 const root=p.rootY??p.y+p.size*.4,x=p.x,y=root-25*scale;
 const span=Math.hypot(half*(scale+Math.abs(shear)),above*vertical);
 const nearby=lights.filter(s=>Math.hypot(s.x-x,s.y-y)<s.radius+span);
 if(!nearby.length){c.drawImage(muted,-half,-above);return;}
 if(nearby.some(s=>!s.clip&&Math.hypot(s.x-x,s.y-y)+span<=s.radius*wheatDreamCore(s))){c.drawImage(gold,-half,-above);return;}
 c.drawImage(muted,-half,-above);
 mask??=document.createElement('canvas');lit??=document.createElement('canvas');
 if(mask.width!==gold.width||mask.height!==gold.height){mask.width=lit.width=gold.width;mask.height=lit.height=gold.height;}
 const m=mask.getContext('2d'),l=lit.getContext('2d');
 m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,mask.width,mask.height);
 // Invert the same affine matrix used by the destination tuft.
 m.setTransform(1/scale,0,-shear/(scale*vertical),1/vertical,half-Math.round(p.x)/scale+shear*Math.round(root)/(scale*vertical),above-Math.round(root)/vertical);
 m.globalCompositeOperation='source-over';
 for(const s of nearby){
  m.save();if(s.clip){m.beginPath();m.rect(s.clip.x,s.clip.y,s.clip.w,s.clip.h);m.clip();}
  const gr=m.createRadialGradient(s.x,s.y,s.radius*wheatDreamCore(s),s.x,s.y,s.radius);
  gr.addColorStop(0,'#fff');gr.addColorStop(.55,'#ffffff9c');gr.addColorStop(1,'#ffffff00');
  m.fillStyle=gr;m.fillRect(s.x-s.radius,s.y-s.radius,s.radius*2,s.radius*2);m.restore();
 }
 l.setTransform(1,0,0,1,0,0);l.globalCompositeOperation='copy';l.drawImage(gold,0,0);l.globalCompositeOperation='destination-in';l.drawImage(mask,0,0);l.globalCompositeOperation='source-over';
 c.drawImage(lit,-half,-above);
}
