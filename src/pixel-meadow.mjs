import {railwayMeadowDistance} from './railway-meadow-field.mjs';
import {inWildLandmark} from './wild-landmark-buildings.mjs';
import {VILLA_OVERLOOK,inOverlookGround,overlookNorth} from './overlook-maze-layout.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';
import {MOONVEIL_CIRCLE} from './wild-runic-sanctuary-site.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {railwaySurface} from './railway-water.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {forestHash,forestNoise,routeDistance,clearingDistance,forestPavingAt} from './forest-landscape.mjs';
import {boundlessRegionPlan,regionRouteDistance} from './boundless-generation.mjs';
import {castleIslandGrassAt,castleIslandShoreRegion,wildLandsTop} from './wild-north-geography.mjs';
import {stationVegetationBlocked} from './wild-station-grounds.mjs';
import {wildTallCropFieldAt} from './wild-wheat-fields.mjs';
import {wildTrailCover} from './wild-terrain-transitions.mjs';
export const MEADOW_CHUNK=256;
export function meadowTerrain(g,x,y){
 if(g.trainTest){
  const d=g.trainTest.design;
  return x>=0&&y>=wildLandsTop(d)&&x<d.width&&y<d.height?railwaySurface(d,x,y):null;
 }
 const tx=Math.floor(x/32),ty=Math.floor(y/32);
 if(tx>=0&&ty>=0&&tx<50&&ty<50)return g.terrain[ty*50+tx];
 if(g.mapMode!=='boundless')return null;
 const p=boundlessRegionPlan(g,Math.floor(tx/50),Math.floor(ty/50));
 return p.terrain[((ty%50+50)%50)*50+(tx%50+50)%50];
}
export function meadowAllowed(g,x,y,margin=0,bayouBlades=false,cultivated=false){
 if(g.trainTest){
  const t=g.trainTest,d=t.design,biome=d.wildLands&&wildLandsGround(d,x,y),bayou=bayouBlades&&biome==='swamp';
  const campus=d.wildLands&&!d.activeRoom&&y<0&&castleIslandShoreRegion(x,y);
  const meadow=campus?castleIslandGrassAt(x,y,margin):bayou||['forest','jungle','house'].includes(biome);
  if(d.wildLands&&(d.activeRoom||!cultivated&&wildTallCropFieldAt(x,y)||!meadow||
   inWildLandmark(d,x,y,margin+12)||(y<0?wildLandsPathAt(x,y):wildTrailCover(x,y)>.35)||stationVegetationBlocked(d,x,y,margin+6)||
   WILD_LANDS_SITES.some(s=>!s.room&&(s===MOONVEIL_CIRCLE?Math.hypot(s.x-x,s.y-y)<142:
    s.item&&Math.abs(s.x-x)<(s.kind==='boardwalk'?220:12)+margin&&Math.abs(s.y-y)<(s.kind==='boardwalk'?160:9)+margin))))return false;
  if(bayou){
   // Leave shallow water and the crowded waterline to the wetland plants.
   const edge=margin+2;
   if(wildLandsSurfaceAt(d,x,y)!=='grass'||wildLandsSurfaceAt(d,x-edge,y)!=='grass'||wildLandsSurfaceAt(d,x+edge,y)!=='grass'||
    wildLandsSurfaceAt(d,x,y-edge)!=='grass'||wildLandsSurfaceAt(d,x,y+edge)!=='grass')return false;
  }else if(meadowTerrain(g,x,y)!=='grass')return false;
  const s=d.station;
  if(s&&(Math.abs(x-s.x)<s.w/2+44+margin&&Math.abs(y-s.y)<s.h/2+100+margin||Math.abs(x-s.platformX)<s.platformLength/2+20+margin&&Math.abs(y-s.platformY)<s.platformWidth/2+30+margin))return false;
  if(t.meadowRailField&&margin<=32)return railwayMeadowDistance(t.meadowRailField,x,y)>d.gauge/2+26+margin;
  t.meadowMask??=new Map();const key=Math.floor(x/16)+':'+Math.floor(y/16);let distance=t.meadowMask.get(key);
  if(distance===undefined){
   distance=Math.min(...[t.route,...(t.otherRoutes||[])].map(r=>nearestTrainTrack(r,Math.floor(x/16)*16+8,Math.floor(y/16)*16+8).distance));
   if(t.meadowMask.size>=16000)t.meadowMask.delete(t.meadowMask.keys().next().value);
   t.meadowMask.set(key,distance);
  }
  return distance>d.gauge/2+26+margin;
 }

 if((g.generatedEnvironment||g.environment)==='shadow'){
  if(meadowTerrain(g,x,y)!=='shadow_soil')return false;
  const cx=Math.floor(x/1600),cy=Math.floor(y/1600),lx=x-cx*1600,ly=y-cy*1600;
  if(((lx-800)/180)**2+((ly-816)/140)**2<1)return false;
  const state=cx===0&&cy===0?g.realmState:boundlessRegionPlan(g,cx,cy).realmState;
  const ox=state?.originX||0,oy=state?.originY||0;
  return ![...(state?.links||[]).map(([a,b])=>[state.chambers[a],state.chambers[b]]),...(state?.enchantedPaths||[])].some(([p,q])=>{const px=p.x-ox,py=p.y-oy,dx=q.x-p.x,dy=q.y-p.y,t=Math.max(0,Math.min(1,((lx-px)*dx+(ly-py)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(lx-px-dx*t,ly-py-dy*t)<23+margin;});
 }
 if(meadowTerrain(g,x,y)!=='grass')return false;
 if((g.generatedEnvironment||g.environment)==='house'&&g.house){
  if(overlookNorth(g)&&inOverlookGround(VILLA_OVERLOOK,x,y,margin+5))return false;
  const inside=(r,pad=0)=>x>=r.x-pad&&x<r.x+r.w+pad&&y>=r.y-pad&&y<r.y+r.h+pad;
  return ![...(g.house.floors||[]),...(g.house.paths||[]),...(g.house.pools||[])].some(r=>inside(r,5+margin))&&!(g.house.furniture||[]).some(f=>!f.destroyed&&inside(f,5+margin));
 }
 if(x>=0&&x<1600&&y>=0&&y<1600){
  if(routeDistance(g.forestLandscape,x,y)<29+margin||clearingDistance(x,y,g.seed)<.97||forestPavingAt(g.forestLandscape,x,y))return false;
  if(g.forestLandscape.landmarks?.some(l=>Math.hypot((x-l.x)/130,(y-l.y)/100)<.86))return false;
 }else if(g.mapMode==='boundless'){
  const p=boundlessRegionPlan(g,Math.floor(x/1600),Math.floor(y/1600));
  if(regionRouteDistance(p,x,y)<56+margin)return false;
 }
 return true;
}
export function meadowTerrainKey(g,x,y){
 if(g.trainTest)return [g.trainTest.design.width,g.trainTest.design.height,g.trainTest.design.river.x,g.trainTest.design.river.width,JSON.stringify(g.trainTest.design.station),x,y].join(':');
 let key='';const plans=new Map();
 for(let ty=y/32;ty<(y+256)/32;ty++)for(let tx=x/32;tx<(x+256)/32;tx++){
  let terrain=null;
  if(tx>=0&&tx<50&&ty>=0&&ty<50)terrain=g.terrain[ty*50+tx];
  else if(g.mapMode==='boundless'){const cx=Math.floor(tx/50),cy=Math.floor(ty/50),id=cx+','+cy;let plan=plans.get(id);if(!plan){plan=boundlessRegionPlan(g,cx,cy);plans.set(id,plan);}terrain=plan.terrain[((ty%50+50)%50)*50+(tx%50+50)%50];}
  key+=terrain+',';
 }
 return key+(g.generatedEnvironment==='shadow'?':enchanted'+(g.realmState?.enchantedForestVersion||0):'');
}
export function paintPixelMeadow(g,x,y){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const c=canvas.getContext('2d'),colors=g.generatedEnvironment==='shadow'?['#383044','#41384f','#4b4059','#554861']:['#45672f','#537535','#62813c','#718f46'];
 // Cache the apron once; edge feathering must not multiply terrain queries
 // for every pixel of a streamed meadow chunk.
 const mask=g.trainTest?.design.wildLands?new Uint8Array(70*70):null;
 if(mask)for(let row=0;row<70;row++)for(let col=0;col<70;col++)mask[row*70+col]=meadowAllowed(g,x+(col-3)*4+2,y+(row-3)*4+2)?1:0;
 for(let dy=0;dy<256;dy+=4)for(let dx=0;dx<256;dx+=4){
  const wx=x+dx,wy=y+dy;
  const indexInMask=(dy/4+3)*70+dx/4+3;
  if(!(mask?mask[indexInMask]:meadowAllowed(g,wx+2,wy+2)))continue;
  // Feather the painted carpet before paths, snow and other exclusions.
  // Sampling in world coordinates also preserves seams between chunks.
  if(mask){
   const edge=(mask[indexInMask-3]+mask[indexInMask+3]+mask[indexInMask-210]+mask[indexInMask+210])/4;
   c.globalAlpha=edge*edge;
  }
  const n=forestNoise(wx/130,wy/130,g.seed)*.82+forestNoise(wx/23,wy/23,g.seed+91)*.18;
  const index=Math.min(3,Math.floor(n*4));c.fillStyle=colors[index];c.fillRect(dx/2,dy/2,2,2);
  // Grouped edge teeth share the patch color, rather than peppering every cell.
  if(forestHash(wx,g.seed+wy)>.88&&(mask?mask[indexInMask-70]:meadowAllowed(g,wx+2,wy-2)))c.fillRect(dx/2,dy/2-1,2,1);
 }
 c.globalAlpha=1;
 return canvas;
}

export function paintCoarseMeadow(c,g,bounds){
 const colors=['#45672f','#537535','#62813c','#718f46'];
 for(let y=bounds.top;y<bounds.bottom;y+=16)for(let x=bounds.left;x<bounds.right;x+=16){if(!meadowAllowed(g,x+2,y+2))continue;const n=forestNoise(x/130,y/130,g.seed)*.82+forestNoise(x/23,y/23,g.seed+91)*.18;c.fillStyle=colors[Math.min(3,Math.floor(n*4))];c.fillRect(x,y,16,16);}
}
