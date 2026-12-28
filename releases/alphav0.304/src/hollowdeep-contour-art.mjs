import {hollowdeepContourDistance} from './hollowdeep-contour.mjs';
import {hollowdeepChamberAt} from './hollowdeep-gallery.mjs';
import {drawCaveFloorCell,drawCavePoolCell} from './cave-floor-art.mjs';
const SIZE=32,STEP=2,cache=new Map(),LIMIT=384;
const voidInk='#101923';
const ramps={moonstone:['#78989516','#78add326'],amber:['#ad98621a','#b49b7928'],fungal:['#778c6c1a','#5e87742a'],slime:['#648d7916','#54786a24']};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function ink(x,y,d,depth,north){
 const fault=Math.sin(x*.054+y*.047)+Math.cos(x*.091-y*.038),bed=Math.sin(x*.015+y*.109);
 if(d<0){if(d> -2)return '#29363b';if(d> -5)return '#26373e9c';if(d>-9)return '#1b30384a';return null;}
 // Broad stone planes break the curve vertically, instead of drawing a
 // topographic stack of equal-width rings. The seams run through the face.
 const band=north?x-y*.43+Math.sin(y*.069)*5:y+x*.33+Math.sin(x*.057)*4;
 const plane=Math.floor(band/59),joint=((band%59)+59)%59,grain=(Math.imul(plane+91,374761393)>>>12)&3;
 const lit=grain===0||grain===3,chip=Math.sin(x*.19+y*.17)+Math.cos(x*.11-y*.25);
 if(d<2.5)return '#222f38';
 if(depth<6+fault*1.7)return bed>.42?'#697e79':'#4a6164';
 if(joint<2.8&&depth<35+fault*2&&depth>8)return '#2c4048';
 if(joint<5.3&&depth<28&&depth>10&&lit)return '#687e78';
 if(north){
  if(depth<13+fault*2.2)return lit?'#728680':'#596e6e';
  if(depth<29+fault*3.4)return chip>1.7&&bed>.2?'#7e8c7d':lit?'#5d7470':'#465d62';
  if(Math.abs(depth-31-fault*3)<2&&bed>.1&&joint>9)return '#40575b';
  if(depth<43+fault*4.3)return lit?'#465a60':'#364b55';
  if(depth<52+fault*4.2)return '#283a44';
 }else{
  if(depth<15+fault*2.6)return lit?'#536d6a':'#42585d';
  if(depth<24+fault*3.2)return lit?'#41565d':'#354953';
  if(Math.abs(depth-25-fault*3)<2&&lit&&bed>.3)return '#536568';
  if(depth<38+fault*4)return '#2a3c47';
 }
 return voidInk;
}
function makeCanvas(){if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(SIZE,SIZE);if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=c.height=SIZE;return c;}
function paint(c,tx,ty,grid,kind){
 const wx=tx*32,wy=ty*32,open=(x,y)=>!!grid[(y-ty+2)*5+(x-tx+2)],zone=hollowdeepChamberAt(wx+16,wy+16),wet=kind==='water'||kind==='shallow';
 const fullyOpen=grid.every(Boolean);
 const visible=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(open(tx+dx,ty+dy))visible.push([wx+dx*32+16,wy+dy*32+16]);
 if(!visible.length){c.fillStyle=voidInk;c.fillRect(0,0,SIZE,SIZE);return;}
 for(let y=0;y<SIZE;y+=STEP){let start=0,last=null;for(let x=0;x<=SIZE;x+=STEP){let color=null;
  if(x<SIZE){const sx=wx+x+1,sy=wy+y+1,d=fullyOpen?-16:hollowdeepContourDistance(sx,sy,open);
   let depth=d;
   if(d>=14){let closest=Infinity;for(const [ox,oy] of visible)closest=Math.min(closest,Math.hypot(sx-ox,sy-oy));depth=Math.max(depth,closest-15);}
   const north=fullyOpen||hollowdeepContourDistance(sx,sy+24,open)<0||visible.some(([ox,oy])=>oy>sy&&Math.abs(ox-sx)<27&&oy-sy<77);
   color=ink(sx,sy,d,depth,north);
   if(!color&&zone&&!wet){const v=Math.sin(sx*.032+sy*.019)+Math.cos(sy*.038-sx*.022);if(v>1.15&&Math.sin(sx*.092-sy*.071)>.05)color=ramps[zone.tone]?.[Number(v>1.65)]||null;}
  }
  if(color!==last||x===SIZE){if(last){c.fillStyle=last;c.fillRect(start,y,x-start,STEP);}start=x;last=color;}
 }}
}
// The tile-centre topology stays immutable; this overlay is cached with the
// exact surrounding native floor cells instead of a per-frame world scan.
export function drawHollowdeepContour(c,x,y,tx,ty,kind,openAt,providedGrid=null){
 const grid=providedGrid??[];if(!providedGrid)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)grid.push(Number(openAt(tx+dx,ty+dy)));
 if(grid.every(v=>!v)){c.fillStyle=voidInk;c.fillRect(x,y,SIZE,SIZE);return;}
 if(grid.every(Boolean)&&!hollowdeepChamberAt(tx*32+16,ty*32+16))return;
 const id=`${tx}:${ty}:${kind}:${grid.join('')}`;let image=cache.get(id);
 if(!image){image=makeCanvas();if(!image){c.save();c.translate(x,y);paint(c,tx,ty,grid,kind);c.restore();return;}paint(image.getContext('2d'),tx,ty,grid,kind);if(cache.size>=LIMIT)cache.delete(cache.keys().next().value);cache.set(id,image);}
 c.imageSmoothingEnabled=false;c.drawImage(image,x,y);
}
export const hollowdeepContourCacheStats=()=>({entries:cache.size,limit:LIMIT});

// Shared exact cell painter for the native detail and lightweight cave worker.
// Fully closed rock is opaque void; avoid generating limestone hidden below it.
export function paintHollowdeepCell(c,x,y,tx,ty,kind,openAt,kindAt){
 const grid=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)grid.push(Number(openAt(tx+dx,ty+dy)));
 if(grid.every(v=>!v)){c.fillStyle=voidInk;c.fillRect(x,y,SIZE,SIZE);return;}
 if(kind==='water'||kind==='shallow')drawCavePoolCell(c,x,y,42,tx,ty,kindAt);else drawCaveFloorCell(c,x,y,SIZE,42,tx,ty,null);
 drawHollowdeepContour(c,x,y,tx,ty,kind,openAt,grid);
}
