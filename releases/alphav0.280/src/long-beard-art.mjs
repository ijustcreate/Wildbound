// Native floor-sized face accessory. Long beard tip follows motion, but
// roots do not move and the idle pose is fixed. Quantized sway bounds cache.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const beardSway=(d,motion={})=>{
 const act=motion.action,amp=act==='run'?1.0:act==='dash'?1.2:act==='walk'?.55:act==='jump'||act==='jump_takeoff'||act==='land'?.65:['slash','punch'].includes(act)?.42:0;
 if(!amp||d>=3&&d<=5)return 0;
 const phase=(Number(motion.phase)||0)*Math.PI*2,dir=d===0?0:d<4?1:-1;
 const wind=motion.hairWind==null?1:clamp(motion.hairWind+.35,.45,1.2);
 return Math.round(clamp(amp*wind*(Math.sin(phase*2-1.1)*.62+dir*.50),-1.25,1.25)*4)/4;
};
const cache=new Map();
function beardRows(c,h,d,p,sway){
 const view=Math.min(d,8-d),flip=d>4,profile=view===2,diagonal=view===1;
 const span=profile?2.25:diagonal?3:3.7,offset=profile?-1.75:diagonal?-.6:0;
 const rect=(x,y,w,height,color)=>{const a=Math.round((flip?-x-w:x)*4)/4,b=Math.round((flip?-x:x+w)*4)/4;
 c.fillStyle=color;c.fillRect(h.x+a,h.y+Math.round(y*4)/4,b-a,height);};
 // Attached cheek pads taper to the rooted jaw; lips stay clear.
 if(!profile){rect(-span,2.1,.75,1.75,p.shade);rect(span-.75,2.1,.75,1.75,p.shade);}
 else{rect(offset+span-.75,1.9,.75,1.75,p.shade);}
 const rows=[[3.4,.5],[3.9,0],[4.4,0],[4.9,0],[5.4,.25],[5.9,.25],[6.4,.5],[6.9,.75],[7.4,1],[7.9,1.25],[8.4,1.65],[8.9,2],[9.4,2.45],[9.9,2.9],[10.4,3.25]];
 for(const [y,taper]of rows){
  const k=clamp((y-3.6)/6.8,0,1),bend=(flip?-1:1)*sway*k*k;
  const w=Math.max(.6,span-taper*(profile?.52:diagonal?.79:1));
  const m=offset+bend+(profile?.3*k:0),left=m-w,right=m+w;
  rect(left,y,right-left,.5,p.ink);
  if(w>.65&&y<10.4){rect(left+.45,y,right-left-.9,.5,p.base);
   if(w>1.2)rect(right-.9,y,.45,.5,p.shade);
   if(y>4&&y<8.8&&w>1.25)rect(m-w*.48,y,.5,.5,p.light);
  }
 }
}
export function paintLongBeard(c,h,d,palette,motion=c.__motion){
 if(d>=3&&d<=5)return false;
 const sway=beardSway(d,motion),key=JSON.stringify([d,palette.ink,palette.shade,palette.base,palette.light,sway]);
 if(!c.drawImage||typeof document==='undefined'){beardRows(c,h,d,palette,sway);return true;}
 let tile=cache.get(key);
 if(!tile){tile=document.createElement('canvas');tile.width=64;tile.height=56;const pen=tile.getContext('2d');pen.scale(4,4);beardRows(pen,{x:8,y:1},d,palette,sway);if(cache.size>=96)cache.delete(cache.keys().next().value);cache.set(key,tile);}
 c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,h.x-8,h.y-1,16,14);c.restore();return true;
}
