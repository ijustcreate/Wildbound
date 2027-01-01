// Original native chitin gear: dark tapered segmented blade and angular royal
// purple shell. Integer scanlines preserve the explorer rig's pixel grid.
import {hoodOpening} from './headwear-geometry.mjs';
const I='#171721',D='#292832',B='#464450',L='#696871',H='#939099';
const P='#251631',S='#51256f',M='#7c38a1',V='#a95bc8',G='#d28bea';
function poly(c,color,points){
 c.fillStyle=color;
 let min=Infinity,max=-Infinity;for(const p of points){min=Math.min(min,p[1]);max=Math.max(max,p[1]);}
 for(let y=Math.floor(min);y<Math.ceil(max);y++){const cuts=[];for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];if((a[1]>y+.5)!==(b[1]>y+.5))cuts.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2){const x=Math.ceil(cuts[i]-.5),end=Math.ceil(cuts[i+1]-.5);if(end>x)c.fillRect(x,y,end-x,1);}
 }
}
function blade(c,hand,tip,scale=1){
 const dx=tip.x-hand.x,dy=tip.y-hand.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
 const at=(v)=>[hand.x+dx*v[0]-uy*v[1]*scale,hand.y+dy*v[0]+ux*v[1]*scale],p=(k,v)=>poly(c,k,v.map(at));
 // Back ridge broadens into the hooked chitin shoulder; keen edge tapers
 // continuously into the point. The guard is deliberately iron, not gold.
 p(I,[[-.27,-1.7],[-.27,1.7],[.13,1.6],[.16,3.5],[.50,3.1],[.83,1.7],[1.04,0],[.83,-1.3],[.40,-2.8],[.16,-3.1],[.13,-1.6]]);
 p(D,[[.16,-2.3],[.39,-2.05],[.80,-.9],[1,0],[.81,1.2],[.5,2.4],[.18,2.65]]);
 p(B,[[.18,-2.25],[.42,-1.9],[.79,-.7],[.98,0],[.74,.25],[.4,.8],[.18,.7]]);
 p(L,[[.18,-2.2],[.42,-1.8],[.82,-.55],[.97,0],[.72,-.15],[.4,-.85],[.18,-1.3]]);
 // Broad overlapping chitin ridges; one-pixel diagonal crests follow taper.
 for(const [t,w]of [[.26,2.28],[.41,2.05],[.56,1.65],[.70,1.15],[.82,.72]]){
  p(I,[[t-.045,-w],[t+.025,w],[t+.095,w],[t+.02,-w]]);
  p(B,[[t-.065,-w],[t-.005,w],[t+.02,w],[t-.035,-w]]);
  p(H,[[t-.065,-w],[t-.04,-w+.75],[t-.015,-w+.55],[t-.035,-w]]);
 }
 p(I,[[.05,-4.7],[.12,-5.1],[.19,-4.0],[.16,4.2],[.09,5.1],[.04,4.5]]);
 p(B,[[.08,-4.4],[.13,-4.65],[.15,-3.7],[.12,3.8],[.09,4.5],[.07,3.7]]);
 p(L,[[.08,-4.4],[.12,-4.55],[.12,1],[.08,1]]);
 p(D,[[-.23,-1.1],[.045,-1.15],[.045,1.25],[-.23,1.2]]);
 for(const t of [-.20,-.12,-.04])p(L,[[t,-1.1],[t+.025,-1.1],[t+.055,1.15],[t+.03,1.15]]);
 p(I,[[-.32,-1.6],[-.22,-1.6],[-.22,1.6],[-.32,1.6],[-.36,0]]);
 p(B,[[-.31,-.9],[-.24,-.9],[-.24,.9],[-.31,.9],[-.33,0]]);
}
export function drawOlthoiSword(c,id,hand,tip){if(id!=='olthoi_sword')return false;// The claw makes a longer blade than an ordinary short sword; the
 // authored hand/attack vector sets direction and preserves foreshortening.
 const extended={x:hand.x+(tip.x-hand.x)*1.25,y:hand.y+(tip.y-hand.y)*1.25};
 blade(c,hand,extended,.86);return true;}
function inside(x,y,points){let b=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],q=points[j];if((a[1]>y)!==(q[1]>y)&&x<(q[0]-a[0])*(y-a[1])/(q[1]-a[1])+a[0])b=!b;}return b;}
export function drawOlthoiHelm(c,h,d){
 const ax=Math.round(h.x),ay=Math.round(h.y),v=Math.min(d,8-d),flip=d>4?-1:1,open=hoodOpening(d);
 // No worn chitin pixel may obscure the face aperture, even on a diagonal.
 const pen={set fillStyle(k){c.fillStyle=k;},fillRect(x,y,w,hh){for(let yy=y;yy<y+hh;yy++)for(let xx=x;xx<x+w;xx++)if(!inside(xx-ax+.5,yy-ay+.5,open))c.fillRect(xx,yy,1,1);}};
 const p=(k,a)=>poly(pen,k,a.map(([x,y])=>[ax+x*flip,ay+y]));
 const shell=[
  [[-8,-5],[-7,-10],[-3,-13],[3,-13],[7,-10],[8,-5],[7,4],[4,6],[2,3],[-2,3],[-4,6],[-7,4]],
  [[-8,-5],[-7,-10],[-2,-13],[4,-12],[7,-9],[8,-3],[7,4],[4,6],[-1,4],[-5,5],[-7,2]],
  [[-8,-4],[-7,-10],[-2,-13],[4,-12],[8,-8],[8,2],[5,6],[1,6],[-3,4],[-7,2]],
  [[-8,-4],[-6,-10],[-2,-13],[4,-12],[7,-9],[8,-3],[7,4],[2,6],[-4,5],[-7,2]],
  [[-8,-4],[-7,-10],[-3,-13],[3,-13],[7,-10],[8,-4],[7,4],[3,6],[-3,6],[-7,4]]
 ][v];p(P,shell);
 const outer=shell.map(([x,y])=>[x*.89,y<0?y+1:y-1]);p(S,outer);
 if(v===0){
  p(M,[[-6,-9],[-3,-12],[0,-12],[0,-5],[-3,-6],[-6,-4]]);
  p(V,[[0,-12],[3,-12],[6,-9],[6,-4],[3,-6],[0,-5]]);
  p(G,[[-5,-9],[-3,-11],[-1,-11],[-1,-9],[-4,-8]]);
  p(S,[[-7,-4],[-5,-3],[-4,5],[-6,3]]);p(M,[[5,-3],[7,-4],[6,3],[4,5]]);
  p(P,[[-6,-6],[-3,-7],[0,-5],[3,-7],[6,-6],[5,-4],[0,-3],[-5,-4]]);
  p(G,[[-6,-7],[-3,-8],[0,-6],[3,-8],[6,-7],[3,-6],[0,-4],[-3,-6]]);
 }else if(v===1||v===2){
  p(M,[[-6,-9],[-2,-12],[2,-11],[5,-8],[1,-5],[-5,-4]]);
  p(V,[[2,-11],[5,-10],[7,-7],[6,-3],[3,-4],[1,-5]]);
  p(G,[[-5,-9],[-2,-11],[1,-10],[-1,-8],[-5,-7]]);
  p(P,[[-7,-6],[-3,-7],[1,-5],[4,-7],[6,-6],[1,-3],[-5,-4]]);
  p(V,[[3,-4],[6,-5],[7,-1],[5,4],[2,5],[2,0]]);
  p(S,[[2,0],[5,-1],[5,4],[2,5]]);
 }else{
  p(M,[[-6,-9],[-3,-12],[0,-12],[0,3],[-4,4],[-6,2]]);
  p(V,[[0,-12],[4,-11],[6,-8],[6,1],[3,4],[0,3]]);
  p(P,[[-1,-11],[1,-11],[1,4],[-1,4]]);
  p(G,[[-5,-8],[-3,-11],[-1,-11],[-1,-9],[-3,-7]]);
  p(S,[[-6,-2],[-3,0],[0,-1],[3,0],[6,-2],[5,3],[3,5],[-3,5],[-5,3]]);
  p(V,[[-5,-1],[-3,1],[0,0],[3,1],[5,-1],[3,2],[0,1],[-3,2]]);
 }
 return true;
}
const swordIcon=c=>blade(c,{x:12,y:35},{x:37,y:7},1.85);
const helmIcon=c=>{c.save();c.translate(24,27);c.scale(2,2);drawOlthoiHelm(c,{x:0,y:0},1);c.restore();};
function clawIcon(c){
 poly(c,I,[[7,39],[5,29],[9,17],[20,10],[32,3],[42,3],[39,9],[31,13],[24,19],[20,27],[22,34],[15,43],[9,45]]);
 poly(c,D,[[8,38],[7,29],[12,18],[22,11],[33,5],[40,4],[36,10],[29,14],[22,20],[18,28],[20,34],[14,41],[10,43]]);
 poly(c,B,[[10,27],[14,18],[23,12],[34,6],[38,5],[32,10],[25,15],[18,23],[16,30],[18,34],[13,39],[10,37]]);
 poly(c,L,[[12,26],[16,19],[24,13],[32,9],[25,15],[19,22],[16,28],[13,34]]);
 for(const [x,y]of [[13,20],[18,16],[24,12],[30,8]])poly(c,I,[[x,y],[x+4,y+2],[x+3,y+5],[x-1,y+1]]);
}
function carapaceIcon(c){
 poly(c,P,[[7,13],[16,5],[26,3],[37,7],[42,17],[39,30],[31,42],[20,45],[10,38],[6,28]]);
 poly(c,S,[[9,14],[17,7],[26,5],[36,9],[40,17],[37,29],[30,40],[21,43],[12,36],[8,28]]);
 poly(c,M,[[10,15],[18,8],[25,6],[24,26],[19,41],[12,34],[9,27]]);
 poly(c,V,[[26,6],[36,10],[39,18],[35,28],[29,38],[23,41],[25,25]]);
 poly(c,G,[[12,15],[18,10],[23,8],[23,12],[17,15],[12,23]]);
 for(const [x,y]of [[13,19],[11,28],[16,35],[27,13],[26,22],[24,31]])poly(c,S,[[x,y],[x+4,y+2],[x+10,y-1],[x+6,y+3],[x+3,y+4]]);
}
export const olthoiForgeIcons={olthoi_sword:swordIcon,olthoi_helm:helmIcon,olthoi_severed_claw:clawIcon,olthoi_queen_carapace:carapaceIcon};
