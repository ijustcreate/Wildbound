import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

// A single continuous, stepped pixel silhouette following the five curled
// tail hinges. Render a wide outer coat and broad interior fur planes rather
// than a chain of round blobs or the mouse's naked segmented tail.
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const point=(p,x,y)=>({x:p.x+x,y:p.y+y});
function sampleSpline(a,b,c,d,t){
  const x=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  return {x:x(a.x,b.x,c.x,d.x),y:x(a.y,b.y,c.y,d.y)};
}
export function drawSquirrelTail(c,p,pal,shape){
  const nodes=['tailBase','tailA','tailMid','tailB','tailTip'].map(k=>p[k]);
  if(nodes.some(v=>!v))return;
  const centers=[];
  for(let i=0;i<4;i++)for(let k=0;k<4;k++)centers.push(sampleSpline(nodes[Math.max(0,i-1)],nodes[i],nodes[i+1],nodes[Math.min(i+2,4)],k/4));
  centers.push(nodes[4]);
  // Let the fur open over the upper bend, then taper to an unmistakable
  // fluffy tip. Width is in native pixels; perspective is implicit in the
  // projected curve, not a static billboard.
  const radii=[1.35,2.65,5.2,5.7,1.15],width=(shape.tailWidth??8.5)/8.5;
  const path=centers.map((pos,i)=>{
    const before=centers[Math.max(0,i-1)],after=centers[Math.min(centers.length-1,i+1)];
    const dx=after.x-before.x,dy=after.y-before.y,len=Math.hypot(dx,dy)||1;
    const seg=Math.min(3,Math.floor(i/4)),t=(i-seg*4)/4;
    return {pos,nx:-dy/len,ny:dx/len,r:lerp(radii[seg],radii[seg+1],t)*width};
  });
  const side=(v,offset)=>point(v.pos,v.nx*offset,v.ny*offset);
  const sweep=(radius,inset=0,lean=0)=>{
    const adjusted=path.map((v,i)=>{const r=Math.max(.25,v.r*radius-inset);return {...v,r,offset:lean*r};});
    return [...adjusted.map(v=>side(v,v.r+v.offset)),...adjusted.slice().reverse().map(v=>side(v,-v.r+v.offset))];
  };
  pixelPolygon(c,sweep(1),pal.outline);
  pixelPolygon(c,sweep(1,.65),pal.tailShade);
  // Consistent upper-left light: select the actual outer side in the broad
  // section of the curve. Keep dark outer rim and lower coat visible.
  const mid=path[8],lit=(mid.nx*-.5+mid.ny*-.85)>=0?1:-1;
  pixelPolygon(c,sweep(.83,.4,lit*.16),pal.tail);
  const upper=path.slice(3,15);
  const glints=upper.map((v,i)=>side(v,lit*v.r*(.58+.08*Math.sin(i*Math.PI/10))));
  const inner=upper.slice().reverse().map((v,i)=>side(v,lit*v.r*(.12+.08*Math.cos(i))));
  pixelPolygon(c,[...glints,...inner],pal.tailLight);
  // The lower curl has a pale ventral coat distinct from the lighting ramp.
  // Derive its side from the projected anatomical root, not the screen
  // facing or a painted-on stripe. It follows all five donor hinges, with a
  // tapered start/end and the previous silhouette/dark edge unchanged.
  const root=nodes[0],bend=path[8];
  const inward=bend.nx*(root.x-bend.pos.x)+bend.ny*(root.y-bend.pos.y);
  const under=Math.abs(inward)>.2?Math.sign(inward):(bend.ny>=0?1:-1);
  const lower=path.slice(3,13);
  const band=(outer,inner)=>[
    ...lower.map((v,i)=>side(v,under*v.r*(inner+(outer-inner)*Math.sin(Math.PI*i/(lower.length-1))))),
    ...lower.slice().reverse().map(v=>side(v,under*v.r*inner))
  ];
  pixelPolygon(c,band(.76,.18),pal.tailUnderShade??pal.bellyShade??'#c6aa8c');
  pixelPolygon(c,band(.61,.25),pal.tailUnder??'#f1e4cd');
  // Two restrained, short coat locks follow the curve, never randomized.
  for(const i of [7,10,13]){
    const a=path[i],b=path[i+2],pa=side(a,lit*a.r*.50),pb=side(b,lit*b.r*.37);
    pixelLine(c,pa,pb,pal.tailHoney??pal.light,1);
  }
}
