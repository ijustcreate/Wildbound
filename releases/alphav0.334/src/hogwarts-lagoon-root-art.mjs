// One woody, ceiling-fed root system, in the tunnel's native art coordinates.
// Widths are authored half-widths; linked strokes share exact control points.
// The entire network is inked in common passes to avoid stacked outline seams
// at branch junctions. Collision remains the original blocked trunk footing.
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

const P=(id,points,wet=false)=>Object.freeze({id,points:Object.freeze(points.map(Object.freeze)),wet});
export const LAGOON_ROOTS=Object.freeze([
 P('ceiling-trunk',[[1163,37,.4],[1170,51,2.2],[1180,74,5.9],[1188,100,8.7],[1195,125,11.4],[1199,149,13.8],[1201,173,14.2],[1197,189,7.7]]),
 P('upper-right-root',[[1195,125,7.8],[1204,103,6.4],[1217,79,5.1],[1222,58,2.5],[1224,43,.5]]),
 P('ceiling-fork',[[1180,74,4.8],[1167,66,4],[1155,51,2.5],[1149,37,.65],[1147,28,.25]]),
 P('upper-filament',[[1217,79,3.3],[1232,71,2.4],[1238,58,1.1],[1241,48,.25]]),
 P('canopy-cross-root',[[1195,125,11],[1172,111,10.2],[1149,102,9.5],[1120,98,8.5],[1089,99,6.4],[1060,108,4.7],[1029,117,3.8],[985,126,2.5],[966,139,.35]]),
 P('old-left-root',[[1149,102,7.4],[1128,87,6],[1101,79,4.9],[1075,81,3.8],[1047,89,2.7],[1017,102,1.8],[991,109,.35]]),
 P('left-ceiling-split',[[1101,79,4.5],[1091,67,3.2],[1077,57,1.8],[1063,51,.35]]),
 P('left-rim-filament',[[1060,108,2.5],[1048,102,1.9],[1034,97,.85],[1019,100,.3]]),
 P('left-bank-tip',[[985,126,2.6],[971,132,1.9],[958,148,.25]]),
 P('pool-west-root',[[1201,173,11.4],[1189,191,10.2],[1168,207,9],[1144,218,7.6],[1118,228,5.4],[1102,239,3.8],[1093,247,2.1],[1087,252,.35]],true),
 P('pool-west-fork',[[1168,207,5.2],[1153,206,4.1],[1139,201,3.2],[1126,195,2.4],[1114,194,.4]],true),
 P('pool-deep-root',[[1201,173,10.7],[1208,194,9.5],[1205,211,8.7],[1196,229,6.8],[1182,243,5.4],[1166,257,3.6],[1153,264,2.1],[1147,273,.3]],true),
 P('pool-deep-fork',[[1182,243,3.8],[1175,250,2.9],[1169,263,1.6],[1168,270,.3]],true),
 P('east-bank-root',[[1201,173,10],[1217,184,7.8],[1231,199,5.8],[1249,214,4.2],[1265,225,2.7],[1274,240,.35]]),
 P('east-bank-fork',[[1231,199,3.5],[1235,211,2],[1239,219,.35]]),
]);
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const cat=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
const hash=(x,y)=>{let n=Math.imul((x|0)+31,374761393)^Math.imul((y|0)+71,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
export function lagoonRootSamples(path){
 const a=path.points,out=[];
 for(let i=0;i<a.length-1;i++){
  const p=a[Math.max(0,i-1)],q=a[i],r=a[i+1],s=a[Math.min(a.length-1,i+2)];
  const steps=Math.max(3,Math.ceil(Math.hypot(r[0]-q[0],r[1]-q[1])/2.7));
  for(let j=0;j<steps;j++){const t=j/steps;
   out.push({x:cat(p[0],q[0],r[0],s[0],t),y:cat(p[1],q[1],r[1],s[1],t),w:limit(cat(p[2],q[2],r[2],s[2],t),.2,15)});
  }
 }
 const last=a.at(-1);out.push({x:last[0],y:last[1],w:last[2]});
 let length=0;for(let i=0;i<out.length;i++){
  const p=out[i],before=out[Math.max(0,i-1)],after=out[Math.min(i+1,out.length-1)],dx=after.x-before.x,dy=after.y-before.y,n=Math.hypot(dx,dy)||1;
  p.nx=dy/n;p.ny=-dx/n;if(i)length+=Math.hypot(p.x-before.x,p.y-before.y);p.distance=length;
 }
 for(const p of out)p.u=p.distance/(length||1);
 return out;
}
const network=LAGOON_ROOTS.map(path=>({path,samples:lagoonRootSamples(path)}));
const point=(p,v=0,dx=0,dy=0)=>({x:p.x+p.nx*p.w*v+dx,y:p.y+p.ny*p.w*v+dy});
function inkStrip(c,samples,color,size=1,bias=0,dx=0,dy=0){
 if(samples.length<2)return;
 const upper=samples.map(p=>point(p,bias+size,dx,dy)),lower=samples.map(p=>point(p,bias-size,dx,dy)).reverse();
 pixelPolygon(c,[...upper,...lower],color);
}
function toneStrand(c,samples,v,color,i,j){
 for(let k=i+1;k<=j;k++)pixelLine(c,point(samples[k-1],v),point(samples[k],v),color);
}
export function drawLagoonRootNetwork(c){
 // The pale top of a stone or root is never another whole black stroke.
 // All shadow silhouettes first, all outlines next, then shared warm bark.
 for(const {samples} of network)inkStrip(c,samples,'#17222d9c',1.08,-.08,2,3);
 for(const {samples} of network)inkStrip(c,samples,'#332b30',1);
 for(const {samples} of network)inkStrip(c,samples,'#624638',.82,.07,0,-.55);
 for(const {samples} of network)inkStrip(c,samples,'#80583e',.43,.28,0,-.55);
 for(const {path,samples} of network){
  // Follow the rounded centerline; every groove is clipped by construction
  // to the local width. Texture phases use stable world anchors, not frames.
  for(let i=2;i<samples.length-2;){
   const p=samples[i],r=hash(p.x,p.y),j=Math.min(samples.length-2,i+2+Math.floor(r*4)),w=Math.min(p.w,samples[j].w);
   if(w>1.45){
    const damp=path.wet&&p.u>.60;
    toneStrand(c,samples,.35+r*.26,damp?'#775f4b':'#a47853',i,j);
    if(w>3.5)toneStrand(c,samples,-.24-r*.35,damp?'#304b4a':'#463438',i,Math.min(j,i+3));
    if(w>6.2&&r>.32)toneStrand(c,samples,.02,damp?'#5c5948':'#6f4f3b',i,Math.min(j,i+2));
   }
   i=j+1+Math.floor(r*2);
  }
  // Ceiling-facing roots emerge from the rock shade instead of ending as
  // bright detached antlers in the unlit void beyond the cave rim.
  const upper=samples.filter(p=>p.y<70),shade=samples.filter(p=>p.y<58),hidden=samples.filter(p=>p.y<45);
  if(upper.length>1)inkStrip(c,upper,'#22212b66',1.02);
  if(shade.length>1)inkStrip(c,shade,'#181b25a8',1.1);
  if(hidden.length>1)inkStrip(c,hidden,'#161820ee',1.15);
  // Wet roots progressively lose warm contrast through the pool's blue
  // water. The last hair-thin tip remains visible, never a sawn-off end.
  if(path.wet){
   const start=samples.findIndex(p=>p.u>.72);
   if(start>0)inkStrip(c,samples.slice(start),'#31565b63',.92);
   const deep=samples.findIndex(p=>p.u>.88);
   if(deep>0)inkStrip(c,samples.slice(deep),'#285d6578',.97);
  }
 }
}
