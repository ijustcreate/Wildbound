import {pixelLine,pixelPolygon} from '../../pixel-shapes.mjs';
import {forestHash} from '../../forest-landscape.mjs';
import {compilePixelRecipe} from '../../pixel-recipe.mjs';
import {drawPixelRecipe} from '../../pixel-recipe-canvas.mjs';

// One scenery pixel per world unit, same as the Greyhaven stonework.
// The warm edges of the stone share a ramp with the bone and metal fixtures.
export const basalt=['#0c0d1b','#16172b','#25283c','#393c52','#505469','#6c7285','#9294a1','#c0b7ac'];
export const brass=['#241728','#503039','#825045','#b17b54','#dda669','#f6d797','#fff4cf'];
export const ivory=['#312135','#62444a','#916e61','#c29c78','#e6ca9a','#fff0bc'];
export const jade=['#081922','#0b3636','#115046','#1f8060','#4cc481','#a6fa93','#edffc9'];
export const noise=forestHash;
export const pick=(n,x,y)=>Math.floor(forestHash(x,y)*n);
export function raster(w,h){
 const image=document.createElement('canvas');
 image.width=w;image.height=h;
 const c=image.getContext('2d',{willReadFrequently:true});
 c.imageSmoothingEnabled=false;
 return c;
}
export function box(c,x,y,w,h,color){
 if(w<1||h<1)return;
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
export function cut(c,color,pts){
 pixelPolygon(c,pts.map(([x,y])=>({x,y})),color);
}
export function line(c,color,pts,width=1){
 for(let i=1;i<pts.length;i++){
  const [x,y]=pts[i-1],[u,v]=pts[i];
  pixelLine(c,{x,y},{x:u,y:v},color,width);
 }
}
export function oval(c,x,y,w,h,color){
 for(let i=-h;i<=h;i++){
  const edge=Math.floor(w*Math.sqrt(1-i*i/(h+.25)**2));
  box(c,x-edge,y+i,edge*2+1,1,color);
 }
}
export function glow(c,x,y,r,color,squash=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(1,squash);
 const light=c.createRadialGradient(0,0,0,0,0,r);
 light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
 box(c,-r,-r,r*2,r*2,light);c.restore();
}
export function relief(c,x,y,w,h,ramp=basalt,shade=3){
 box(c,x,y,w,h,ramp[0]);
 box(c,x+1,y+1,w-2,h-2,ramp[shade-1]);
 box(c,x+1,y+1,w-3,h-3,ramp[shade]);
 box(c,x+2,y+1,w-4,1,ramp[shade+1]);
 box(c,x+1,y+2,1,h-5,ramp[shade+1]);
}
export function gem(c,x,y,size=5){
 for(let row=-size;row<=size;row++){
  const half=size-Math.abs(row);
  box(c,x-half,y+row,half*2+1,1,basalt[0]);
  box(c,x-half+1,y+row,half*2-1,1,row>0?brass[2]:brass[4]);
  box(c,x-half+2,y+row,half*2-3,1,jade[0]);
  box(c,x-half+3,y+row,half*2-5,1,row>0?jade[1]:jade[3]);
  if(half>3){
   box(c,x-half+3,y+row,half-3,1,row>0?jade[2]:jade[4]);
   const span=half-4-Math.abs(row);
   if(span>0)box(c,x-Math.ceil(span*.5),y+row,span,1,row>0?jade[3]:jade[5]);
   if(row<0)box(c,x-half+3,y+row,1,1,jade[5]);
  }
 }
 box(c,x-1,y-1,2,2,jade[6]);
}

// Fixed-view indexed sprites, bottom centre anchors. Leave dots transparent.
function stamp(rows,palette){
 const width=Math.max(...rows.map(r=>r.length)),height=rows.length;
 const compiled=compilePixelRecipe({width,height,x:-Math.floor(width/2),y:1-height,
  palette,rows:rows.map(r=>r.padEnd(width,'.'))});
 return (c,x,y)=>drawPixelRecipe(c,compiled,0,Math.round(x),Math.round(y));
}
const bones={k:ivory[0],a:ivory[1],b:ivory[2],c:ivory[3],d:ivory[4],e:ivory[5]};
export const skull=stamp([
 '...kkkkk...',
 '..kdedddk..',
 '.keddcccck.',
 '.kdddbccbk.',
 '.kckkckkak.',
 '..akkbkkak.',
 '..kcakcbk..',
 '...kdbcbk..',
 '...kakakk..',
 '....kkkk...',
],bones);
export const bone=stamp([
 '...........ka.',
 '..........kddk',
 '.......kkcdbak',
 '.kk.kkcddbaka.',
 'kddcddbaak....',
 'kbbbaak.......',
 '.kck..........',
 '..a...........',
],bones);
export const candle=stamp([
 '...l...',
 '..ly...',
 '..ywl..',
 '..hwl..',
 '...y...',
 '..dkc..',
 '..ehc..',
 '..edb..',
 '..edc..',
 '..edb..',
 '..edb..',
 '.cddb..',
 '.cbaba.',
],{...bones,h:'#fff9da',l:'#eb6727',y:'#ffbf47',w:'#ffffad'});
export function vigil(c,x,y,spread=1){
 glow(c,x,y-9,34,'#ff943863',.88);
 oval(c,x,y,10,3,'#100c1f8a');
 box(c,x-8,y-2,16,3,'#94684b');
 box(c,x-6,y-2,10,2,'#edd196');
 for(const [dx,dy] of [[0,-4],[-5,pick(4,x,y)-2],[5,pick(3,y,x)]]){
  if(!dx)box(c,x-2,y-6,4,6,'#c08d63');
  candle(c,x+dx*spread,y+dy);
 }
 glow(c,x,y-11,15,'#ffba4059');
 box(c,x,y-13,1,3,'#fff8cd');
}
export const rune=stamp([
 '......g......',
 '.....lgl.....',
 '....dg.gd....',
 '...dg...gd...',
 '..dg..g..gd..',
 '.dg..ghg..gd.',
 '.g..gd.dg..g.',
 'dg.gd.g.dg.gd',
 '.gg..ghg..gg.',
 '..g...l...g..',
 '...g..g..g...',
 '....g.g.g....',
 '.....glg.....',
 '......g......',
 '......l......',
],{d:jade[2],g:jade[4],l:jade[5],h:jade[6]});
export const pennant=stamp([
 '..kkk.............kkk..',
 '..kggkkkkkkkkkkkkkggk..',
 '.abdhddddddhddddddhdba.',
 'kbaaabbbbbbbbbbbbaaabk',
 '..krdrrrvrrvvrrrvrrvk..',
 '..krdrrrvrrvvrrrvrrvk..',
 '..krdrravrrvvrraarrvk..',
 '..kvrrraavrvvraaarvvk..',
 '..kvrvraavrvvrvaarrvk..',
 '..kvrvravvrvvrvavrvrk..',
 '..kvrvrvvvrhvrvvvrvrk..',
 '..kvrvrvvrdhdvvvvrvrk..',
 '..kvrvrvrdhahdvvvrvrk..',
 '..kvrvrvdhavahdvvrvrk..',
 '..kvrvrvddavaddvvrvrk..',
 '..kvrvrvdvavadbvvrvrk..',
 '..kvrvrvvrvhvrvvvrvrk..',
 '..kvrvravrdhdvavvrvrk..',
 '..kvrvraavrdvraaarvrk..',
 '..kvvvravvrvvrvaavvvk..',
 '..kavvraavrvvrvaavvak..',
 '..kavrravvrvvrvavrva...',
 '...avrraavrvvrvavrva...',
 '...avrvaavrvvrvavrvk...',
 '...avvvkavrvvrvavvak...',
 '...ava.kavvrvrvavvak...',
 '...aa..kavrvrvvava.k...',
 '...ka..kavvvvva.aa.....',
 '...k....avvvva..ka.....',
 '........kavava...k.....',
 '........ka.aa..........',
 '...........k...........',
],{k:'#180f22',a:'#35152c',v:'#5e1b38',r:'#922b45',d:'#ca6b52',b:brass[1],h:brass[5],g:brass[3]});
