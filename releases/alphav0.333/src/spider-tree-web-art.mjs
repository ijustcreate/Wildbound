import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {leafClusterMotion,vegetationWindStrength} from './vegetation-motion.mjs';
import {forestSettings} from './forest-settings.mjs';
import {webSilkColor} from './spider-silk-palette.mjs';

// Match the exact native foliage raster's wind setting and world seed.
export function treeWebBranchMotion(p,time,index,g={}){
 const raw=leafClusterMotion(p.artSourceX??p.x,p.artSourceY??p.y,time,index,vegetationWindStrength(g)*forestSettings.wind);
 return {x:Math.round(raw.x*forestSettings.canopySway),y:Math.round(raw.y*forestSettings.canopySway)};
}
export function treeWebTether(p,strand,time,g={}){
 const size=Math.max(18,p.size||40),cx=p.x,top=p.y-size*.56;
 const sx=cx-size*.2+strand*size*.2,ex=sx+Math.sin(strand*2.1)*size*.13;
 const sway=treeWebBranchMotion(p,time,strand%2+1,g);
 // Upper anchor shares its branch pose; lower anchor and final root tail
 // remain at exactly the same world coordinates at every time/weather.
 return [{x:Math.round(sx+sway.x),y:Math.round(top+size*.22+sway.y)},
 {x:Math.round(sx+size*.1+sway.x*.5),y:Math.round(top+size*.56+sway.y*.5)},
 {x:Math.round(ex-size*.08),y:Math.round(p.y-size*.05)},
 {x:Math.round(ex),y:Math.round(p.y+size*.25)}];
}

export function drawTreeWeb(c,p,time=0,g={}){
 if(!p.webbed||p.falling||p.fallen||p.depleted)return;
 const size=Math.max(18,p.size||40),cx=p.x,top=p.y-size*.56,twilight=g?.trainTest?.activeTwilightReality===true;
 const shimmer=(a,b,index)=>{
  if(!twilight)return;
  const t=(time*.29+index*.31+Math.abs(cx)%19/19)%1,fade=Math.sin(Math.PI*t);
  const at=q=>({x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q});
  c.save();c.globalAlpha*=.15+.3*fade;pixelLine(c,at(Math.max(0,t-.04)),at(Math.min(1,t+.04)),'#aad9ff',1);c.restore();
 };
 c.save();c.globalAlpha*=twilight?.84:.72;
 if(!['tree','palm','snow_tree','mangrove','old_cypress','grave_forest_tree','leafless_tree'].includes(p.kind)){
  const width=Math.max(14,p.width||size*.72),depth=Math.max(12,p.depth||size*.45),y=p.kind==='mausoleum'?p.y-size*.34:p.y-size*.14;
  const bounds=[{x:cx-width*.53,y:y-depth*.28},{x:cx-width*.42,y:y-depth*.48},{x:cx+width*.37,y:y-depth*.45},{x:cx+width*.53,y:y-depth*.13},{x:cx+width*.42,y:y+depth*.35},{x:cx-width*.38,y:y+depth*.46},{x:cx-width*.53,y:y+depth*.12}];
  pixelPolygon(c,bounds,webSilkColor('#c8c4d116',twilight));
  for(let i=0;i<9;i++){
   const t=i/8,x=cx-width*.48+t*width*.96;
   const a={x:cx,y:y-depth*.44},b={x:Math.round(x+Math.sin(i*2.2)*depth*.25),y:y+depth*.43};
   pixelLine(c,a,b,i%3?webSilkColor('#dcdae19b',twilight):webSilkColor('#f0edf0b5',twilight),1);if(i%3===0)shimmer(a,b,i);
  }
  for(let i=1;i<=4;i++){
   const yy=y-depth*.44+i*depth*.17,rx=width*(.12+i*.09),arc=[];
   for(let n=0;n<=10;n++){const a=Math.PI*.08+n*Math.PI*.084;arc.push({x:Math.round(cx+Math.cos(a)*rx),y:Math.round(yy+Math.sin(a)*depth*.06)});}
   for(let n=0;n<arc.length-1;n++)pixelLine(c,arc[n],arc[n+1],webSilkColor('#d6d4de83',twilight),1);
  }
  c.restore();return;
 }
 const fans=[
  {x:cx-size*.13,y:top+size*.24,rx:size*.2,ry:size*.22,start:-.95,end:.92},
  {x:cx+size*.13,y:top+size*.23,rx:size*.2,ry:size*.21,start:2.19,end:4.08},
 ];
 for(let f=0;f<fans.length;f++){
  const fan=fans[f],count=5,edges=[],flow=treeWebBranchMotion(p,time,f+1,g);
  c.save();c.translate(flow.x,flow.y);
  for(let i=0;i<=count;i++){
   const a=fan.start+(fan.end-fan.start)*i/count;
   edges.push({x:Math.round(fan.x+Math.cos(a)*fan.rx),y:Math.round(fan.y+Math.sin(a)*fan.ry)});
  }
  pixelPolygon(c,[{x:fan.x,y:fan.y},...edges],webSilkColor('#d9dce514',twilight));
  for(let i=0;i<edges.length;i++){
   const edge=edges[i],a=fan.start+(fan.end-fan.start)*i/count;
   const mid={x:Math.round((fan.x+edge.x)*.5+Math.sin(a)*size*.025),y:Math.round((fan.y+edge.y)*.5+size*.025)};
   const color=i%3===0?webSilkColor('#f0edf0bc',twilight):webSilkColor('#d8d9e19a',twilight);pixelLine(c,{x:fan.x,y:fan.y},mid,color,1);pixelLine(c,mid,edge,color,1);if(i===1||i===4)shimmer(mid,edge,i+f*5);
  }
  for(let ring=1;ring<=3;ring++){
   const t=ring/4,arc=[];
   for(let i=0;i<=8;i++){
    const q=i/8,a=fan.start+(fan.end-fan.start)*q;
    arc.push({x:Math.round(fan.x+Math.cos(a)*fan.rx*t),y:Math.round(fan.y+Math.sin(a)*fan.ry*t+Math.sin(q*Math.PI)*size*.025)});
   }
   for(let i=0;i<arc.length-1;i++)pixelLine(c,arc[i],arc[i+1],ring===4?webSilkColor('#dfe0e39b',twilight):webSilkColor('#d4d4df70',twilight),1);
  }
  c.restore();
 }
 // Authored forest branch fans have their own short wood-anchored silk.
 // The generic root tethers would add repetitive, unsupported long dangling strands.
 for(let strand=0;!p.forestSilk&&strand<3;strand++){
  const nodes=treeWebTether(p,strand,time,g),color=webSilkColor(strand%2?'#dfe0e39a':'#f0edf09c',twilight);
  for(let i=0;i<nodes.length-1;i++)pixelLine(c,nodes[i],nodes[i+1],color,1);

 }
 c.restore();
}
