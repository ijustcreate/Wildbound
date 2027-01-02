import {eastwoodTrailCover,eastwoodTrailDistance} from './eastwood-lookout-layout.mjs';
import {forestHash,forestNoise} from './forest-landscape.mjs';
import {mossbellPathAt,moonveilPathAt,tideglassTrailAt,tideglassTrailDistance,wildLandsTrailDistance} from './wild-lands-geography.mjs';

// Visual-only height compositing; the shared traversal/grass mask remains exact.
export const TERRAIN_HEIGHT_BLEND=1;
const heights={grass:.62,ice:.77,graveyard:.46,swamp:.36,beach:.24};
const materials={
 grass:['#567244','#65814c','#718950'],
 ice:['#adc1c6','#c2d6dc','#d9e9eb'],
 graveyard:['#354b43','#43584c','#53654e'],
 swamp:['#414e37','#506344','#5c7050'],
 beach:['#b3a47a','#c5b78b','#d3c698'],
};
const roads=['#827357','#8c7c5f','#96856a','#a19170'];
const RGB=new Map();
for(const color of [...Object.values(materials).flat(),...roads]){
 const hex=parseInt(color.slice(1),16);
 RGB.set(color,[hex>>>16,(hex>>>8)&255,hex&255]);
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const groundKind=kind=>['forest','jungle','house'].includes(kind)?'grass':kind==='frozen-water'?'ice':kind;
const routeEdge=(x,y)=>52+7*Math.sin(x*.055+y*.035)+4*Math.sin(x*.109-y*.078);

export function wildTrailCover(x,y){
 if(mossbellPathAt(x,y)||moonveilPathAt(x,y)||tideglassTrailAt(x,y))return 1;
 return Math.max(eastwoodTrailCover(x,y),clamp((routeEdge(x,y)+10-wildLandsTrailDistance(x,y))/22,0,1));
}

// Sample all four neighbours from world coordinates so a streamed chunk boundary
// uses the same terrain mix as a normal tile boundary.
export function paintWildTerrainTransition(c,x,y,originX,originY,scale,kindAt){
 const kinds=[];
 for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
  kinds.push(groundKind(kindAt(x+16+col*32,y+16+row*32)));
 }
 // The coast already has a continuous two-unit contour. A second coarse
 // gradient here used to lay squares of translucent grass over the sand.
 // A real river can occupy a neighboring sample. Only on dry snow-to-
 // grass tiles, treat these unavailable samples as the current land kind;
 // otherwise a riverbank suppressed the entire snow transition stencil.
 if(kinds.includes('ice')&&kinds.includes('grass')&&['ice','grass'].includes(kinds[4])&&!kinds.includes('beach'))for(let i=0;i<kinds.length;i++)if(kinds[i]==null)kinds[i]=kinds[4];
 const coast=kinds.includes('beach')&&kinds.some(k=>k==='grass'||k==='swamp'||k==='graveyard');
 const border=!coast&&kinds.every(kind=>materials[kind])&&new Set(kinds).size>1;
 const path=eastwoodTrailDistance(x+16,y+16)<40||wildLandsTrailDistance(x+16,y+16)<98||
  // Allow for the half diagonal even when the tile center is outside the woods.
  mossbellPathAt(x+16,y+16)||moonveilPathAt(x+16,y+16)||tideglassTrailDistance(x+16,y+16)<61;
 if(!border&&!path)return;
 const base=c.globalAlpha;
 for(let py=0;py<32;py+=4)for(let px=0;px<32;px+=4){
  const wx=x+px+2,wy=y+py+2;
  const noise=forestNoise(wx/42,wy/42,73),grain=forestHash(wx,wy);
  const v=clamp(Math.floor((noise*.75+grain*.25)*3),0,2);
  let color,opacity;
  if(border){
   // World-space noise keeps adjacent tiles and streamed chunks continuous.
   const dx=clamp((px+18+(noise-.5)*13)/32,0,1.999),dy=clamp((py+18+(noise-.5)*13)/32,0,1.999);
   const ix=Math.floor(dx),iy=Math.floor(dy),u=dx-ix,t=dy-iy,k=iy*3+ix;
   const area=[kinds[k],kinds[k+1],kinds[k+3],kinds[k+4]],weights=[(1-u)*(1-t),u*(1-t),(1-u)*t,u*t];
   if(TERRAIN_HEIGHT_BLEND){
    // Height-biased blending preserves raised snow/ground clumps above lower
    // material without muddying two monotone palettes. World coordinates keep
    // chunk boundaries continuous, and collision is still original kindAt.
    let total=0;
    for(let i=0;i<4;i++){
     const field=(heights[area[i]]??.5)+(noise-.5)*.23+(grain-.5)*.12;
     const ridge=weights[i]*(.46+field*1.18);
     weights[i]=ridge*ridge*(.64+weights[i]*.36);total+=weights[i];
    }
    if(total>0)for(let i=0;i<4;i++)weights[i]/=total;
   }
   let red=0,green=0,blue=0;const coverage={};
   for(let i=0;i<4;i++){
    const [r,g,b]=RGB.get(materials[area[i]][v]),w=weights[i];
    red+=r*w;green+=g*w;blue+=b*w;
    coverage[area[i]]=(coverage[area[i]]||0)+w;
   }
   // Use the dominant material, not this tile's identity: both sides of a
   // seam then agree, while the native texture survives away from the edge.
   opacity=clamp((1-Math.max(...Object.values(coverage)))*4,0,1);
   color=`rgb(${Math.round(red)} ${Math.round(green)} ${Math.round(blue)})`;
  }
  const left=(x+px-originX)/scale,top=(y+py-originY)/scale,pixel=4/scale;
  if(opacity>.08){c.globalAlpha=base*opacity;c.fillStyle=color;c.fillRect(left,top,pixel,pixel);}
  if(path){
   let cover=wildTrailCover(wx,wy);
   // Keep exact full path and fully unpainted terrain. At the visual seam only,
   // higher roots/grass overtake compacted soil in small coherent clusters.
   if(TERRAIN_HEIGHT_BLEND&&cover>0&&cover<1){
    const soil=.43+(noise-.5)*.14,vegetation=.62+(grain-.5)*.12;
    const shoulder=clamp(cover+(soil-vegetation)*.65*4*cover*(1-cover),0,1);
    cover=shoulder*shoulder*(3-2*shoulder);
   }
   if(cover<=.05)continue;
   c.globalAlpha=base*cover*(.86+grain*.14);
   c.fillStyle=roads[Math.floor(noise*3.99)];
   c.fillRect(left,top,pixel,pixel);
   if(grain>.87&&cover>.45){
    c.fillStyle=grain>.95?'#bcaa83':'#716e4f';
    c.fillRect(left,top,Math.max(1,pixel*.5),Math.max(1,pixel*.25));
   }
  }
 }
 c.globalAlpha=base;
}
