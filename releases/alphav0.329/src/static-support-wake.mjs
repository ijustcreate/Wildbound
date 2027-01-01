import {OCEAN_SWELL,oceanArrivalPhase,shoreArrival} from './ocean-swell.mjs';

// Low-cost directional flow separation at the existing physical waterline.
// Marks are world-space horizontal pixel spans, not glowing circular rings.
// The bow crest wraps around upstream shoulders; two broken leeward seams
// advect in the same direction and beat as the prevailing ocean swell.
const {x:dx,y:dy}=OCEAN_SWELL,tx=-dy,ty=dx;
const bow=[[-.94,-.34],[-.69,-.72],[-.28,-.96],[.25,-.97],[.68,-.73],[.94,-.34]];
export function supportWakeMarks({x,y,halfWidth=5,halfDepth=3},time,visit){
 const phase=shoreArrival(oceanArrivalPhase(x,y),time||0),pulse=.5+.5*Math.cos(phase*Math.PI*2);
 const rx=halfWidth+3,ry=halfDepth+2,span=Math.max(3,Math.min(10,Math.round(halfWidth*.28+3)));
 const point=(across,along)=>[Math.round(x+(tx*across+dx*along)*rx),Math.round(y+(ty*across+dy*along)*ry)];
 const mark=(a,b,w,h,color)=>{const [u,v]=point(a,b);visit(Math.round(u-w/2),v,w,h,color);};
 // Near contact: dark displaced water below the pale crest. Broken, narrow
 // high-water glints and foam remain readable against the moving surface.
 for(let i=0;i<bow.length;i++){
  const [a,b]=bow[i],lift=.05+pulse*.12;
  mark(a*(1+lift),b*(1+lift),span+1,2,'#244e5470');
  mark(a*(1.12+lift),b*(1.12+lift),span,1,pulse>.58?'#e4eee0bd':'#c4e4d6a0');
 }
 // Visible near-side seam hugs the footing rather than floating several
 // pixels away. It is a broken stepped arc, strongest at the corners;
 // an advancing patch of foam spills around the downstream shoulder.
 const drift=Math.round(pulse*2),baseY=halfDepth+1;
 for(const [a,b,l] of [[-1.12,.18,.8],[-.85,.72,1],[-.44,1.02,1.1],[.27,1.11,1],[.82,.78,1.1],[1.10,.19,.8]]){
  const w=Math.max(2,Math.round(span*l)),u=Math.round(x+a*(halfWidth+3)+drift-w/2),v=Math.round(y+b*baseY);
  if(Math.abs(a)>.8)visit(u,v,w,1,'#28545b95');
  visit(u+(a>0?1:0),v+1,w,Math.max(1,halfWidth>10?2:1),pulse>.33?'#dceee1b7':'#bbddcf9d');
 }
 // The two separated streams stretch and fade downstream rather than
 // expanding uniformly. A stable offset per support prevents synchronized pulses.
 for(const side of [-1,1])for(let i=0;i<2;i++){
  const p=(phase+side*.08+i*.43+1)%1;
  mark(side*(.93+.35*p),.52+p*(halfWidth>12?1.72:2.6),Math.max(2,span-1),1,p<.35?'#d5e9d3a3':'#9fcac37a');
 }
}
const isWet=value=>value===true||value==='water'||value==='shallow';
export function drawSupportWake(c,support,time,waterAt,{bounds,wet,frontOnly=false}={}){
 const {x,y,halfWidth=5,halfDepth=3}=support,pad=halfWidth+halfDepth*4+14;
 if(bounds&&(x+pad<bounds.left||x-pad>bounds.right||y+pad<bounds.top||y-pad>bounds.bottom))return 0;
 if(!(wet??isWet(waterAt(x,y))))return 0;
 let n=0;
 supportWakeMarks(support,time,(a,b,w,h,color)=>{
  if(frontOnly&&b<y&&a+w>x-halfWidth&&a<x+halfWidth)return;
  if(!isWet(waterAt(a,b))||!isWet(waterAt(a+w-1,b))||!isWet(waterAt(a+(w>>1),b)))return;
  c.fillStyle=color;c.fillRect(a,b,w,h);n++;
 });
 return n;
}
