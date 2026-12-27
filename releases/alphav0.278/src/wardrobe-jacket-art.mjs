import {humanoidChestFrame} from './default-explorer-art.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {wardrobeCoatColors} from './wardrobe-items.mjs';

// Existing articulated chest and long sleeves supply broad body planes and
// the outer body shape. These details follow the same projected chest axis.
export function drawWardrobeJacketDetails(c,p,d,id,material){
 const tones=wardrobeCoatColors(id);
 if(!tones||!p?.chest||!p?.pelvis||!p?.shoulderL||!p?.shoulderR)return false;
 const f=humanoidChestFrame(p,d),end=Math.max(4,f.length),half=f.width;
 const back=d>=3&&d<=5,profile=d===2||d===6;
 const at=(a,b)=>{const [x,y]=f.point(a,b);return{x,y};};
 const poly=(points,color)=>pixelPolygon(c,points.map(([a,b])=>at(a,b)),color);
 const seam=(a,b,k,color,w=0.7)=>pixelLine(c,at(a,k),at(b,k),color,w);
 const cross=(a,from,to,color,w=.8)=>pixelLine(c,at(a,from),at(a,to),color,w);
 const dark=material?.dark||tones.dark,base=material?.base||tones.body,light=material?.light||tones.light;
 const trim=tones.trim;
 const mid=-Math.sin(d*Math.PI/4)*half*.48;
 if(back){
  // Rear yoke and one centered seam, no buttons visible through the back.
  poly([[-1.2,-half*.75],[-1.2,half*.75],[.4,half*.68],[1.8,0],[.4,-half*.68]],tones.fur?trim:dark);
  if(tones.fur)cross(.15,-half*.56,half*.56,tones.light,.5);
  seam(2,end-.65,0,dark,.55);
 }else{
  const collar=profile?1.15:half*.65;
  // Notched lapels in front (near-side only on the true profiles), fixed to
  // shoulder and waist pivots; the rear face never shows them.
  poly([[-1.08,mid-collar],[-.85,mid-.38],[2,mid],[3.25,mid-.7],[.55,mid-collar]],tones.fur?trim:tones.dark);
  if(!profile)poly([[-1.1,mid+collar],[-.85,mid+.4],[2,mid],[3.25,mid+.85],[.55,mid+collar]],tones.fur?trim:light);
  seam(2.2,end-.6,mid,dark,.6);
  if(id==='wardrobe_charcoal_coat'&&!profile){
   for(const t of [.42,.66,.83])for(const side of [-1,1])cross(end*t,mid+side*1.25-.3,mid+side*1.25+.3,trim,.65);
  }else if(id==='wardrobe_green_wool_coat'){
   for(const t of [.43,.69,.86])cross(end*t,mid-.8,mid+.8,trim,.65);
  }else if(!tones.fur){
   for(const t of [.45,.68,.86])cross(end*t,mid-.15,mid+.38,trim,.7);
  }else{
   seam(1,end*.52,mid-.6,tones.light,.7);
   if(!profile)seam(1,end*.52,mid+.6,trim,.75);
  }
  if(!profile&&!tones.fur){
   cross(end*.7,-half*.60,-half*.31,light,.55);
   cross(end*.7,half*.31,half*.60,dark,.55);
  }
 }
 // A short hem follows the pelvis joint (never an independently floating skirt).
 const edge=half*.72;
 poly([[end-.35,-edge],[end-.35,edge],[end+.8,edge*.95],[end+.8,-edge*.95]],tones.fur?trim:dark);
 if(tones.fur)cross(end-.05,-edge*.7,edge*.7,tones.light,.55);
 return true;
}
