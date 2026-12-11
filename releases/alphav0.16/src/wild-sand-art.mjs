import {sketchBeachMargin,sketchUniformSurfaceTile,wildLandsPathAt} from './wild-lands-geography.mjs';
import {castleIslandSandEdge,castleIslandShoreRegion} from './wild-north-geography.mjs';
import {wildHash,wildLandsGround,wildLandsSurface,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {forestGroundTone} from './forest-art.mjs';

const SAND=['#bca479','#c6ad80','#d0b68a','#d8bf93','#dfc89f'];
const CASTLE_SAND=['#c5b38b','#cebe95','#d9caa3','#e1d4b0','#e9dfbf'];
const grassPlan={seed:42,routeField:new Float32Array(10000).fill(200)};
const sandEdge=(x,y)=>sketchBeachMargin(x,y)+7*Math.sin(x*.083-y*.091)+4*Math.sin(x*.149+y*.155);

export function wildSandTone(x,y){
 const dune=.66*Math.sin(x*.025+y*.037+Math.sin(y*.018))+.34*Math.sin(x*.053-y*.067);
 const grain=(wildHash(Math.floor(x/4),Math.floor(y/4))-.5)*.24;
 const shades=castleIslandShoreRegion(x,y)?CASTLE_SAND:SAND;
 return shades[Math.max(0,Math.min(shades.length-1,Math.round(2+2*dune+grain)))];
}

export function drawCastleBeachEdge(c,x,y,originX,originY,scale){
 const cx=x+16,cy=y+16;
 if(!castleIslandShoreRegion(cx,cy)||wildLandsPathAt(cx,cy)||Math.abs(castleIslandSandEdge(cx,cy))>=46)return false;
 const step=Math.max(4,scale);
 for(let dy=0;dy<32;dy+=step)for(let dx=0;dx<32;dx+=step){
  const px=x+dx+step/2,py=y+dy+step/2,edge=castleIslandSandEdge(px,py);
  const grain=wildHash(px,py),sandy=edge+(grain-.48)*9>0;
  const left=(x+dx-originX)/scale,top=(y+dy-originY)/scale,size=step/scale;
  c.fillStyle=sandy?wildSandTone(px,py):forestGroundTone(grassPlan,px,py);
  c.fillRect(left,top,size,size);
  if(scale>2||grain<.81||Math.abs(edge)>=23)continue;
  c.fillStyle=sandy?(grain>.92?'#f0e5c7':'#aa9a74'):(grain>.92?'#a0a263':'#3d5838');
  c.fillRect(left+(grain>.95?0:1),top+1,1,1);
 }
 return true;
}

export function drawWildSandTile(c,d,x,y,originX,originY,scale){
 const cx=x+16,cy=y+16,ground=wildLandsGround(d,cx,cy);
 if(d.activeRoom||ground==='house'||ground==='mountain'||wildLandsPathAt(cx,cy))return;
 if(y<0&&drawCastleBeachEdge(c,x,y,originX,originY,scale))return;
 // The map biome is intentionally tile-based, but the visible coast is not.
 // Do not let that coarse classification drop the first sand pixels from an
 // otherwise valid shoreline tile; doing so creates square bites at seams.
 const margin=sketchBeachMargin(cx,cy);
 if(!Number.isFinite(margin)||margin<-92)return;
 const uniform=sketchUniformSurfaceTile(x,y);
 if(uniform&&uniform!=='grass'&&wildLandsSurface(d,cx,cy)!=='grass')return;
 // Use the fine raster for the whole transition apron. The previous 4px
 // samples were visually acceptable in the beach interior but made the
 // grass/sand boundary read as a staircase when adjacent tiles disagreed.
 const fine=uniform!=='grass'||Math.abs(margin)<82,step=fine?2:4;
 const sandy=(px,py)=>{
  const edge=sandEdge(px,py),grain=wildHash(Math.floor(px/2),Math.floor(py/2));
  // A sparse fringe on the grass side breaks the hard tile silhouette while
  // retaining an indexed-pixel edge instead of a blurred blend.
  const fringe=edge>-14&&(edge<=0?grain>.34+Math.abs(edge)/42:true);
  return (edge>0||fringe)&&(!fine||wildLandsSurfaceAt(d,px,py)==='grass');
 };
 const rect=(wx,wy,w,h,color)=>{c.fillStyle=color;c.fillRect((wx-originX)/scale,(wy-originY)/scale,w/scale,h/scale);};
 for(let yy=y;yy<y+32;yy+=step)for(let xx=x;xx<x+32;xx+=step){
  const px=xx+step/2,py=yy+step/2;
  if(sandy(px,py))rect(xx,yy,step,step,wildSandTone(px,py));
 }
 for(let i=0;i<5;i++){
  const xx=x+2+Math.floor(wildHash(x+i*31,y)*12)*2,yy=y+2+Math.floor(wildHash(x,y+i*17)*13)*2;
  if(!sandy(xx+1,yy+1)||!sandy(xx+3,yy+1))continue;
  const bright=castleIslandShoreRegion(cx,cy)?'#f0e5c7':'#e9d5ac';
  const dark=castleIslandShoreRegion(cx,cy)?'#ad9972':'#a58c62';
  rect(xx,yy,i===0?4:2,2,i%3?bright:dark);
 }
}
