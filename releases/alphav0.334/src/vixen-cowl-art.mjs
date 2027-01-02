const ink='#493329',shade='#8e482b',fur='#c66e35',light='#df934d',cream='#ecdfc2',ivory='#fbefd3';
function poly(c,color,points){c.fillStyle=color;for(let y=Math.floor(Math.min(...points.map(p=>p[1])));y<Math.ceil(Math.max(...points.map(p=>p[1])));y++){const cuts=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]>y+.5)!==(b[1]>y+.5))cuts.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2){const x=Math.ceil(cuts[i]-.5),end=Math.ceil(cuts[i+1]-.5);if(end>x)c.fillRect(x,y,end-x,1);}}}
import {hoodOpening} from './headwear-geometry.mjs';
// The opening is the very same skull-local polygon as the explorer's
// face/hair lining. Mask every painted pixel, including cheek highlights;
// no fox muzzle or nose is allowed to obscure an actual eye or mouth.
function inside(x,y,points){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
export function drawVixenCowl(c,h,d){
 const view=Math.min(d,8-d),flip=d>4?-1:1,back=view>=3,side=view===2;
 const ax=Math.round(h.x),ay=Math.round(h.y),opening=hoodOpening(d);
 const pen={set fillStyle(color){c.fillStyle=color},fillRect(x,y,w,height){for(let yy=y;yy<y+height;yy++)for(let xx=x;xx<x+w;xx++)if(!inside(xx-ax+.5,yy-ay+.5,opening))c.fillRect(xx,yy,1,1);}};
 const shape=(color,points)=>poly(pen,color,points.map(([x,y])=>[ax+x*flip,ay+y]));
 const shell=[[-7,1],[-7,-5],[-6,-8],[-3,-10],[3,-10],[6,-8],[7,-4],[7,2],[4,5],[-3,5],[-6,3]];
 shape(ink,shell);
 shape(shade,[[-6,1],[-6,-5],[-5,-8],[-3,-9],[3,-9],[5,-8],[6,-4],[6,2],[4,4],[-3,4],[-5,3]]);
 shape(fur,[[-5,1],[-6,-5],[-4,-8],[2,-9],[5,-7],[5,-3],[5,1],[2,3],[-3,3]]);
 // Two upright, distinctly fox-like ears; profile foreshortens the far ear.
 for(const [x,top,extra] of side?[[-1,-13,-1],[3,-12,1]]:view===1?[[-4,-13,-1],[3,-12,1]]:[[-4,-13,-1],[4,-13,1]]){
  shape(ink,[[x-2,-8],[x+extra,top],[x+3,-8]]);
  shape(fur,[[x-1,-8],[x+extra,top+1],[x+2,-8]]);
  if(!back)shape(cream,[[x,-9],[x+extra,top+2],[x+1,-9]]);
 }
 if(back){
  shape(light,[[-4,-8],[-1,-9],[2,-8],[3,-5],[1,-2],[-3,-3],[-5,-5]]);
  shape(shade,[[-5,1],[-2,2],[1,1],[5,-1],[4,3],[1,5],[-3,4]]);
  shape(cream,[[-5,2],[-2,4],[0,3],[3,4],[5,2],[3,5],[-3,5]]);
  return true;
 }
 const shift=view===1?-2:side?-3:0;
 // Short fox brow and nose are above the human forehead; side view gets a
 // distinct projecting snout. Fur cheeks taper toward the neck rather than
 // a white wrap across the wearer's face.
 shape(light,[[shift-5,-8],[shift-2,-10],[shift+2,-9],[shift+4,-7],[shift+1,-6],[shift-3,-6]]);
 shape(fur,[[shift-4,-8],[shift+2,-8],[shift+3,-7],[shift,-5],[shift-4,-6]]);
 if(side){
  shape(ink,[[-5,-8],[-10,-7],[-10,-5],[-6,-4],[-4,-5],[-3,-7]]);
  shape(fur,[[-5,-7],[-9,-7],[-9,-6],[-6,-5],[-4,-6]]);
  shape(cream,[[-9,-6],[-6,-5],[-5,-5],[-7,-4],[-9,-5]]);
  shape(ink,[[-10,-7],[-9,-7],[-9,-5],[-10,-5]]);
 }else{
  shape(cream,[[shift-4,-7],[shift-2,-6],[shift,-5],[shift+2,-6],[shift+4,-7],[shift+2,-5],[shift,-4],[shift-2,-5]]);
  shape(ink,[[shift-1,-6],[shift+1,-6],[shift+1,-5],[shift-1,-5]]);
 }
 shape(ink,[[shift-4,-8],[shift-2,-8],[shift-2,-7],[shift-4,-7]]);
 if(!side)shape(ink,[[shift+2,-8],[shift+4,-8],[shift+4,-7],[shift+2,-7]]);
 shape(cream,[[-7,-3],[-6,-2],[-6,1],[-4,3],[-2,4],[-4,5],[-6,3],[-7,1]]);
 shape(cream,[[5,-3],[6,-3],[7,0],[6,3],[3,5],[1,4],[4,3],[5,1]]);
 return true;
}
function hideIcon(c){
 // A tanned whole fox pelt: pointed ears, tapered paws and long brush tail.
 // Strong cut silhouette reads as loot at 24px, with layered fur grain at 48.
 poly(c,ink,[[11,4],[17,9],[23,7],[30,4],[32,13],[37,17],[43,15],[42,21],[34,26],[36,31],[44,35],[43,40],[36,39],[31,35],[28,39],[30,44],[25,46],[21,40],[18,33],[12,34],[5,39],[3,34],[10,27],[9,22],[4,18],[6,14],[12,15],[10,9]]);
 poly(c,shade,[[12,6],[17,11],[23,9],[29,6],[30,14],[35,18],[41,17],[40,20],[32,26],[34,32],[42,36],[41,38],[36,37],[30,33],[26,39],[28,43],[25,44],[22,39],[19,31],[13,32],[6,37],[5,34],[12,27],[11,21],[6,18],[7,16],[13,17],[12,10]]);
 poly(c,fur,[[13,8],[18,13],[24,10],[28,8],[29,15],[34,20],[38,19],[31,25],[32,31],[39,35],[36,35],[29,31],[25,36],[21,30],[15,30],[9,33],[14,27],[13,21],[10,18],[15,19]]);
 poly(c,light,[[15,11],[19,15],[24,12],[27,14],[26,19],[30,23],[27,28],[23,31],[18,28],[16,21],[13,18]]);
 poly(c,cream,[[14,13],[17,14],[17,18],[20,22],[19,26],[15,23],[14,19]]);
 poly(c,cream,[[27,13],[29,16],[27,20],[24,23],[23,26],[26,27],[29,23],[31,21]]);
 poly(c,fur,[[21,27],[25,29],[26,35],[25,39],[28,43],[25,44],[22,39],[19,34]]);
 poly(c,cream,[[24,38],[26,39],[28,43],[25,44],[23,42]]);
 poly(c,ivory,[[25,42],[28,43],[25,44],[24,43]]);
 // Sparse, elongated highlight tufts, aligned from neck toward tail.
 for(const [x,y] of [[19,17],[21,15],[22,21],[18,24],[24,26],[21,30]])poly(c,light,[[x,y],[x+2,y-1],[x+1,y+3],[x,y+4]]);
}
function cowlIcon(c){
 poly(c,ink,[[14,20],[34,20],[40,29],[43,41],[35,44],[24,42],[13,44],[5,41],[8,29]]);
 poly(c,fur,[[15,21],[32,21],[38,30],[41,40],[33,42],[24,39],[14,42],[7,40],[10,29]]);
 poly(c,light,[[15,22],[23,24],[22,38],[14,40],[10,38],[12,28]]);
 poly(c,cream,[[8,38],[14,40],[23,38],[33,40],[40,38],[41,41],[33,43],[23,40],[14,43],[7,41]]);
 poly(c,shade,[[12,10],[14,3],[21,9],[28,9],[35,3],[37,13],[36,27],[31,34],[24,36],[17,34],[11,27]]);
 poly(c,fur,[[14,11],[15,5],[21,11],[28,11],[34,5],[35,14],[34,26],[30,32],[24,34],[18,32],[13,26]]);
 poly(c,light,[[17,11],[23,10],[29,12],[27,20],[23,23],[17,19]]);
 poly(c,cream,[[14,20],[20,23],[24,27],[29,23],[34,20],[33,28],[29,31],[24,29],[18,31],[14,27]]);
 poly(c,ink,[[18,29],[24,31],[30,29],[29,34],[24,36],[19,34]]);
 poly(c,ink,[[17,18],[21,19],[20,21],[17,20]]);poly(c,ink,[[28,19],[32,18],[31,20],[28,21]]);
 poly(c,ink,[[22,24],[27,24],[25,27],[23,27]]);
 poly(c,cream,[[15,7],[19,12],[15,12]]);poly(c,cream,[[33,7],[33,12],[29,12]]);
}
export const vixenIcons={vixen_hide:hideIcon,vixen_cowl:cowlIcon};
