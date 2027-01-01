import {outlyingPierAt} from './brinebell-layout.mjs';
import {meadowColors,meadowTone,wildMeadowLight,wildMeadowPixel} from './meadow-art.mjs';
import {railwayMeadowDistance} from './railway-meadow-field.mjs';
import {inWildLandmark} from './wild-landmark-buildings.mjs';
import {VILLA_OVERLOOK,WILDS_OVERLOOK,inOverlookGround,inOverlookWestVerge,overlookNorth} from './overlook-maze-layout.mjs';
import {wildLandsPathAt,sandEdge} from './wild-lands-geography.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';
import {MOONVEIL_CIRCLE} from './wild-runic-sanctuary-site.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {railwaySurface} from './railway-water.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {forestHash,routeDistance,clearingDistance,forestPavingAt} from './forest-landscape.mjs';
import {boundlessRegionPlan,regionRouteDistance} from './boundless-generation.mjs';
import {castleBeachCampClearing,castleIslandGrassAt,castleIslandShoreRegion,wildLandsTop} from './wild-north-geography.mjs';
import {stationVegetationBlocked} from './wild-station-grounds.mjs';
import {bareCropBedAt} from './wild-wheat-fields.mjs';
import {wildTrailCover} from './wild-terrain-transitions.mjs';
import {northDesertMargin,northDesertWoodlandMargin} from './wildbound-north-desert.mjs';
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
export function meadowAllowed(g,x,y,margin=0,bayouBlades=false,cultivated=false,sites=WILD_LANDS_SITES){
 if(g.trainTest){
  const t=g.trainTest,d=t.design;
  if(d.wildLands&&d.activeRoom)return false;
  if(t.meadowRailField&&margin<=32&&!(railwayMeadowDistance(t.meadowRailField,x,y)>d.gauge/2+26+margin))return false;
  const biome=d.wildLands&&wildLandsGround(d,x,y),bayou=bayouBlades&&biome==='swamp';
  if(d.wildLands&&!d.activeRoom&&outlyingPierAt(x,y,margin+6))return false;
  const campus=d.wildLands&&!d.activeRoom&&y<0&&castleIslandShoreRegion(x,y);
  if(campus&&Math.abs(x-3888)<160&&Math.abs(y+3026)<160&&
   castleBeachCampClearing(x,y,margin-6+8*Math.sin(x*.088+y*.053)+6*Math.sin(y*.13)))return false;
  let meadow=campus?castleIslandGrassAt(x,y,margin):bayou||['forest','jungle','house'].includes(biome);
  // Keep the meadow carpet behind the same fine edge painted on the west bend.
  if(d.wildLands&&!d.activeRoom&&x>1650&&x<2700&&y>570&&y<1010&&(meadow||biome==='beach')){
   const edge=sandEdge(x,y)+10+margin;
   const blend=Math.min(1,(x-1650)/150,(2700-x)/150);
   meadow=edge<(meadow?1:-1)*32*(1-blend);
  }
  // Feather the carpet against the actual dune contour, not the 32px biome grid.
  if(d.wildLands&&meadow&&x>7900&&x<8640&&y>0&&y<860){
   const edge=9*Math.sin(x*.051-y*.034)+5*Math.sin(x*.13+y*.083);
   const taper=Math.min(1,y/140,(860-y)/140,(x-7900)/100,(8640-x)/100);
   if(northDesertWoodlandMargin(x,y,90)<(65+edge)*taper-26)return false;
  }
  if(d.wildLands&&meadow&&y>400&&y<1050&&x>5500&&x<9750){
   const edge=8*Math.sin(x*.051-y*.034)+5*Math.sin(x*.13+y*.083);
   const dune=northDesertMargin(x,y,90),wood=northDesertWoodlandMargin(x,y,90);
   if(x>6250&&x<7600&&dune<-130&&Math.abs(wood)<56&&wood<22+edge)return false;
   if(y>720&&wood<-110&&Math.abs(dune)<62&&dune>-28+edge)return false;
  }
  // The rectangular village exclusion spans open ground between the inn
  // and joke shop. Let the meadow follow the snow in that gap alone.
  const verge=x>8000&&x<8350&&y<3960&&y>=3906-margin&&
   y<3906-margin+Math.min(1,(x-8000)/65,(8350-x)/65)*(39+9*Math.sin(x*.08)+5*Math.sin(x*.17));
  // Reconnect real meadow blades to the restored dry western hedge verge.
  // Retain the wider landmark reservation for props and keep blades clear
  // of hedge masonry and the original north/south entrance paths.
  const maze=WILDS_OVERLOOK,overlookVerge=x>=maze.x-76-margin-12&&x<maze.x-margin-5&&
   y>=maze.y+16+margin&&y<maze.y+maze.h-margin&&inOverlookWestVerge(maze,Math.max(maze.x-76,x),y);
  if(d.wildLands&&(!meadow||!cultivated&&bareCropBedAt(x,y)||
   (!verge&&!overlookVerge&&inWildLandmark(d,x,y,margin+12))||(y<0?wildLandsPathAt(x,y):wildTrailCover(x,y)>.35)||stationVegetationBlocked(d,x,y,margin+6)||
   sites.some(s=>!s.room&&(s===MOONVEIL_CIRCLE?Math.hypot(s.x-x,s.y-y)<142:
    s.item&&Math.abs(s.x-x)<(s.kind==='boardwalk'?220:12)+margin&&Math.abs(s.y-y)<(s.kind==='boardwalk'?160:9)+margin))))return false;
  if(bayou){
   // Leave shallow water and the crowded waterline to the wetland plants.
   const edge=margin+2;
   if(wildLandsSurfaceAt(d,x,y)!=='grass'||wildLandsSurfaceAt(d,x-edge,y)!=='grass'||wildLandsSurfaceAt(d,x+edge,y)!=='grass'||
    wildLandsSurfaceAt(d,x,y-edge)!=='grass'||wildLandsSurfaceAt(d,x,y+edge)!=='grass')return false;
  }else if(meadowTerrain(g,x,y)!=='grass')return false;
  const s=d.station;
  if(s&&(Math.abs(x-s.x)<s.w/2+44+margin&&Math.abs(y-s.y)<s.h/2+100+margin||Math.abs(x-s.platformX)<s.platformLength/2+20+margin&&Math.abs(y-s.platformY)<s.platformWidth/2+30+margin))return false;
  if(t.meadowRailField&&margin<=32)return true;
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
export function paintPixelMeadow(g,x,y,allowed=meadowAllowed){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const c=canvas.getContext('2d'),colors=g.generatedEnvironment==='shadow'?['#383044','#41384f','#4b4059','#554861']:meadowColors;
 // Cache the apron once; edge feathering must not multiply terrain queries
 // for every pixel of a streamed meadow chunk.
 const mask=(allowed!==meadowAllowed||g.trainTest?.design.wildLands)?new Uint8Array(70*70):null;
 if(mask){
  // The mask extends ten units beyond each side. Boardwalks have the
  // largest exclusion rectangle. Retain exact checks for nearby sites.
  const sites=allowed===meadowAllowed?WILD_LANDS_SITES.filter(s=>!s.room&&
   Math.abs(s.x-x-128)<=138+220&&Math.abs(s.y-y-128)<=138+160):null;
  for(let row=0;row<70;row++)for(let col=0;col<70;col++){
   const wx=x+(col-3)*4+2,wy=y+(row-3)*4+2;
   mask[row*70+col]=(sites?meadowAllowed(g,wx,wy,0,false,false,sites):allowed(g,wx,wy))?1:0;
  }
 }
 // Forest/jungle meadow gets its fine native pixel carpet from a single
 // 128x128 ImageData transfer. Same worker cache dimensions and no extra
 // masks, imagery or live raster draws. Each 4-world-unit mask cell hosts
 // four 2-world-unit texels; world coordinates keep chunk borders aligned.
 if(g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom&&mask&&g.generatedEnvironment!=='shadow'){
  const data=c.createImageData(128,128),pixels=data.data;
  for(let dy=0;dy<256;dy+=4)for(let dx=0;dx<256;dx+=4){
   const i=(dy/4+3)*70+dx/4+3;if(!mask[i])continue;
   const edge=(mask[i-3]+mask[i+3]+mask[i-210]+mask[i+210])/4;
   const alpha=Math.round(edge*edge*255);
   if(!alpha)continue;
   const wx=x+dx,wy=y+dy,light=wildMeadowLight(wx+2,wy+2,g.seed);
   for(let oy=0;oy<2;oy++)for(let ox=0;ox<2;ox++){
    const color=wildMeadowPixel(wx+ox*2,wy+oy*2,light,g.seed);
    const p=((dy/2+oy)*128+dx/2+ox)*4;
    pixels[p]=color[0];pixels[p+1]=color[1];pixels[p+2]=color[2];pixels[p+3]=alpha;
   }
  }
  c.putImageData(data,0,0);return canvas;
 }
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
  const index=meadowTone(wx,wy,g.seed);c.fillStyle=colors[index];c.fillRect(dx/2,dy/2,2,2);
  // Grouped edge teeth share the patch color, rather than peppering every cell.
  if(forestHash(wx,g.seed+wy)>.88&&(mask?mask[indexInMask-70]:meadowAllowed(g,wx+2,wy-2)))c.fillRect(dx/2,dy/2-1,2,1);
 }
 c.globalAlpha=1;
 return canvas;
}

export function paintCoarseMeadow(c,g,bounds){
 const colors=['#45672f','#537535','#62813c','#718f46'];
 for(let y=bounds.top;y<bounds.bottom;y+=16)for(let x=bounds.left;x<bounds.right;x+=16){if(!meadowAllowed(g,x+2,y+2))continue;c.fillStyle=g.trainTest?.design.wildLands?'rgb('+wildMeadowPixel(x,y,wildMeadowLight(x,y,g.seed),g.seed).join(',')+')':colors[meadowTone(x,y,g.seed)];c.fillRect(x,y,16,16);}
}
