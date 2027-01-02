import {westernHomeView,westernExteriorWall,drawWesternHomeWall,westernHomeTrim} from './western-homestead-art.mjs';
import {garageBench} from './treasure-workshop.mjs';
import {backyardBall} from './backyard-ball.mjs';
import {drawLobbyPlayBall} from './lobby-prop-art.mjs';
import {drawRoofFragments} from './house-roof-damage.mjs';
import {rainwheelSite} from './rainwheel-site.mjs';
import {brinebellBuildings} from './brinebell-layout.mjs';
import {drawBrinebellFixture} from './brinebell-fixture-art.mjs';
import {drawSurfaceTempleGround,drawTempleFitting,fittingHeight} from './rainwheel-terrain-art.mjs';
import {paintHouseAO} from './ambient-occlusion.mjs';
import {drawHouseFloor,drawHouseWall,drawHouseDoor,drawHouseFenceBand,houseFenceBands,isVerticalHouseFence} from './house-architecture-art.mjs';
import {houseDoorProgress} from './house-door-motion.mjs';
import {drawHouseInteriorWalls} from './house-interior-art.mjs';

import {drawFurniture,drawWindow,drawHouseCar,drawVehicleEffects} from './house-render.mjs';
import {drawHouseAppliances} from './house-living.mjs';
import {drawHouseLampLight,houseLightSources} from './house-lights.mjs';
import {houseRoofSubjects,drawHouseRoofGeometry,drawHouseRoofLightGeometry} from './house-roof.mjs';
import {drawPavingTile} from './house-paving.mjs';
import {visibleSurfaceItems} from './house-surfaces.mjs';
import {drawHousePool} from './expansion.mjs';
import {drawBreakable,drawStructureDebris,WALL_SECTION_SIZE} from './structure-destruction.mjs';
import {WILD_HOMESTEAD,WILDS_OVERLOOK,inOverlookGround} from './overlook-maze-layout.mjs';
import {flooFireTint} from './floo-travel.mjs';
import {drawFlooHearth} from './floo-art.mjs';
import {drawHomesteadStockings} from './homestead-stockings-art.mjs';
import {wildHomestead,wildHomesteadAt} from './wild-homestead-layout.mjs';
import {frontierHome} from './wild-homestead-layout.mjs';
import {frontierYard,tradeProp} from './maple-trade-art.mjs';
import {wildHomesteadDivingBoard,poolSpringboardActorDepth} from './wild-homestead-pool-board.mjs';
import {drawDivingBoard,drawDivingBoardShadow} from './wild-homestead-pool-art.mjs';
import {inHogsmeade} from './hogsmeade-layout.mjs';
import {inBayouGoblinHut} from './bayou-goblin-hut-layout.mjs';
const cache=new WeakMap();
export function wildLandmarkBuildings(d){
 if(!d.wildLands||d.activeRoom)return [];let result=cache.get(d);if(result)return result;
 result=[wildHomestead(d),rainwheelSite(d),...brinebellBuildings(d)].filter(Boolean);cache.set(d,result);return result;
}
export function inWildLandmark(d,x,y,padding=0){
 if(!d.wildLands||d.activeRoom)return false;
 if(inOverlookGround(WILDS_OVERLOOK,x,y,padding)||wildHomesteadAt(d,x,y,padding)||
    inHogsmeade(x,y,padding)||inBayouGoblinHut(x,y,padding))return true;
 // Rainwheel is the only temple. Meadow samples should not construct
 // the harbor or join all floor and stair arrays for every grass cell.
 const temple=rainwheelSite(d);
 for(const f of temple.floors)if(x>f.x-padding&&x<f.x+f.w+padding&&y>f.y-padding&&y<f.y+f.h+padding)return true;
 for(const f of temple.stairs)if(x>f.x-padding&&x<f.x+f.w+padding&&y>f.y-padding&&y<f.y+f.h+padding)return true;
 return false;
}
const paving=new WeakMap();
function drawHomesteadPaths(c,house,western=false){
 let yard=paving.get(house);
 if(!yard){
  const dx=WILD_HOMESTEAD.x-800,dy=WILD_HOMESTEAD.y-800,terrain=Array(2500).fill('grass'),tiles=[];
  for(let j=0;j<50;j++)for(let i=0;i<50;i++){
   const x=i*32,y=j*32,px=dx+x+16,py=dy+y+16;
   if(house.paths.some(r=>!r.curvedFront&&!r.steppingStone&&px>=r.x&&px<r.x+r.w&&py>=r.y&&py<r.y+r.h)){
    terrain[j*50+i]='path';tiles.push({x,y});
   }
  }
  yard={terrain,tiles,dx,dy,steps:house.paths.filter(r=>r.steppingStone)};
  const rows=house.villaFrontWalk;
  if(rows?.length){
   const left=Math.floor(Math.min(...rows.map(r=>r.x))/32)*32,top=rows[0].y,right=Math.ceil(Math.max(...rows.map(r=>r.x+r.w))/32)*32,bottom=rows.at(-1).y+rows.at(-1).h;
   const raster=document.createElement('canvas');raster.width=right-left;raster.height=bottom-top;
   const pen=raster.getContext('2d');pen.translate(-left,-top);pen.imageSmoothingEnabled=false;
   const mask=new Path2D();mask.moveTo(rows[0].x,top);for(const row of rows)mask.lineTo(row.x,row.y+row.h/2);
   mask.lineTo(rows.at(-1).x,bottom);mask.lineTo(rows.at(-1).x+rows.at(-1).w,bottom);
   for(const row of rows.slice().reverse())mask.lineTo(row.x+row.w,row.y+row.h/2);mask.lineTo(rows[0].x+rows[0].w,top);mask.closePath();
   pen.save();pen.clip(mask);for(let y=Math.floor(top/32)*32;y<bottom;y+=32)for(let x=left;x<right;x+=32)drawPavingTile(pen,{},x,y);
   pen.restore();yard.curve={raster,left,top,mask};
  }
  paving.set(house,yard);
 }
 c.save();c.translate(yard.dx,yard.dy);
 for(const {x,y} of yard.tiles){
  if(!western){drawPavingTile(c,yard,x,y);continue;}
  c.fillStyle=['#ae7747','#b27a48','#ab7444'][((x+y*3)/32)%3];c.fillRect(x,y,32,32);
  c.fillStyle='#91613d';c.fillRect(x+((x+y)%13)+4,y+7,5,2);c.fillStyle='#c99153';c.fillRect(x+16,y+22,7,2);
 }
 c.restore();
 // Small irregular stone faces set flush into the grass. Pixel-stair silhouette,
 // beveled upper-left rim and interrupted highlight, rather than more paving tiles.
 for(const r of yard.steps){
  const {x,y,w,h}=r,i=r.steppingStone;
  c.fillStyle='#484f42';c.fillRect(x+3,y+h-3,w-6,3);c.fillRect(x+1,y+4,w-2,h-7);
  c.fillStyle=western?'#a68b69':'#a2a69b';c.fillRect(x+2,y+3,w-4,h-7);c.fillRect(x+5,y+1,w-10,h-4);
  c.fillStyle=western?'#c2a581':'#c5c7b9';c.fillRect(x+5,y+1,w-11,2);c.fillRect(x+2,y+4,2,h-8);
  c.fillStyle=western?'#8c765d':'#7d8a7e';c.fillRect(x+5,y+h-5,w-10,2);c.fillRect(x+w-4,y+5,2,h-9);
  c.fillStyle='#d2d5be';c.fillRect(x+7+i*2,y+4,4,1);c.fillStyle='#92998d';c.fillRect(x+w-10,y+7,3,2);
 }
 if(yard.curve){const {raster,left,top,mask}=yard.curve;if(western){c.fillStyle='#b27a48';c.fill(mask);}else c.drawImage(raster,left,top);}
}

function drawWallGroundShadow(c,wall){
 if(wall.destroyed||wall.kind==='window')return;
 c.fillStyle='#19232466';
 if(!wall.sectionDamage){c.fillRect(wall.x+3,wall.y+5,wall.w,wall.h+3);return;}
 const cell=WALL_SECTION_SIZE,columns=Math.ceil(wall.w/cell);
 for(let y=0;y<wall.h;y+=cell)for(let x=0;x<wall.w;x+=cell){
  const index=(y/cell)*columns+x/cell;
  if(!wall.sectionDamage[index]?.broken)c.fillRect(wall.x+x+3,wall.y+y+5,Math.min(cell,wall.w-x),Math.min(cell,wall.h+3-y));
 }
}

export function drawWildBuildingGround(c,d,bounds=null,g=null){
 const visible=(p,margin)=>!bounds||(p.x+margin>bounds.left&&p.x-margin<bounds.right&&p.y+margin>bounds.top&&p.y-margin<bounds.bottom);
 const assetVisible=(f,pad=0)=>visible({x:f.x+f.w/2,y:f.y+f.h/2},Math.max(f.w,f.h)/2+pad);
 for(const h of wildLandmarkBuildings(d)){
  if(![...h.floors,...h.paths,...h.pools].some(f=>visible({x:f.x+f.w/2,y:f.y+f.h/2},Math.max(f.w,f.h)/2+40)))continue;
  if(h.temple)drawSurfaceTempleGround(c,h,g?.time||0);
  else{
   const west=frontierHome(d)&&h.id==='homestead';
   if(!h.brinebell)drawHomesteadPaths(c,h,west);drawHouseFloor(c,west?westernHomeView(h):h);
   for(const pool of h.pools)if(visible({x:pool.x+pool.w/2,y:pool.y+pool.h/2},Math.max(pool.w,pool.h)/2+18)){
    if(frontierHome(d)&&h.id==='homestead')frontierYard(c,pool);
    else drawHousePool(c,g||{},pool);
   }
   const board=wildHomesteadDivingBoard(d);
   if(board&&visible({x:(board.baseX+board.tipX)/2,y:board.y},60))drawDivingBoardShadow(c,board,g?.trainTest);
  }
  for(const rug of h.furniture||[])if(!h.temple&&rug.kind==='rug'&&!rug.destroyed&&assetVisible(rug)){
   drawBreakable(c,g||{},rug,(pen,asset)=>drawFurniture(pen,asset,g||{}),'wild-floor-rug:'+(rug.rugPattern||0));
  }
  if(!h.temple&&g?.liveEditView?.shadows!==false)paintHouseAO(c,h,{bounds,material:h.brinebell?'wood':'stone'});
  if(h.id==='homestead')drawRoofFragments(c,{house:h,time:g?.time},false,visible);
  for(const wall of h.walls)if(!h.temple&&assetVisible(wall,8))drawWallGroundShadow(c,wall);
  for(const asset of [...h.walls,...h.doors,...h.furniture])if((asset.debris?.length||asset.sectionDamage)&&assetVisible(asset,24)){
   drawStructureDebris(c,{house:h},asset,{brokenCells:true});
  }
  if(!h.temple)for(const v of h.vehicles)if((!frontierHome(d)||v.kind==='time-machine'&&v.mapleWest)&&visible(v,140))drawVehicleEffects(c,v);

 }
}
const landmarkBounds=new WeakMap();
function buildingInView(h,bounds,revision){
 let box=landmarkBounds.get(h);
 if(!box||box.revision!==revision||box.damage!==h.destructionRevision){
  box={revision,damage:h.destructionRevision,left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
  for(const assets of [h.walls,h.doors,h.furniture])for(const asset of assets){
   const x=asset.x+asset.w/2,y=asset.y+asset.h;
   if(!Number.isFinite(x)||!Number.isFinite(y))continue;
   box.left=Math.min(box.left,x);box.right=Math.max(box.right,x);
   box.top=Math.min(box.top,y);box.bottom=Math.max(box.bottom,y);
  }
  landmarkBounds.set(h,box);
 }
 return box.right>bounds.left-200&&box.left<bounds.right+200&&box.bottom>bounds.top-200&&box.top<bounds.bottom+200;
}
export function wildBuildingSubjects(d,bounds=null,revision=0){
 const subjects=[];
 for(const h of wildLandmarkBuildings(d)){
  if(!bounds||buildingInView(h,bounds,revision))for(const asset of [...h.walls,...h.doors,...h.furniture.filter(f=>h.temple?f.rainPart!=='stair':f.kind!=='rug'&&!f.ground)]){
   if(asset.kind==='floo-hearth'||frontierHome(d)&&asset.kind==='garage_button')continue;
   if(isVerticalHouseFence(asset)){
    for(const band of houseFenceBands(asset))subjects.push({wildBuildingAsset:asset,fenceBand:band,depth:band.depth,x:asset.x+asset.w/2,y:band.depth});
    continue;
   }
   subjects.push({wildBuildingAsset:asset,templeHeight:h.temple?fittingHeight(h,asset):0,
   ...(!h.temple&&h.walls.includes(asset)?{wallHouse:h}:{}),
   ...(asset.kind==='wall_clock'?{clockHouse:h}:{}),
   depth:asset.y+asset.h-(asset.brinebellPart==='witchHearth'?16:0),x:asset.x+asset.w/2,y:asset.y+asset.h});
  }
  for(const vehicle of h.vehicles)if(!frontierHome(d)||vehicle.kind==='time-machine'&&vehicle.mapleWest)subjects.push({wildBuildingAsset:vehicle,wildBuildingVehicle:true,x:vehicle.x,y:vehicle.y,depth:vehicle.y});
  const bench=!frontierHome(d)&&h.id==='homestead'&&garageBench(h);
  if(bench)subjects.push({...bench,wildBuildingAsset:{kind:'garage-bench'},depth:bench.y+4});
  const ball=!frontierHome(d)&&backyardBall(h);
  if(ball)subjects.push({wildBuildingAsset:ball,x:ball.x,y:ball.y,depth:poolSpringboardActorDepth(wildHomesteadDivingBoard(d),ball,ball.y+4)});
  if(h.hearth&&!h.hearth.destroyed){const {x,y}=h.hearth;subjects.push({wildBuildingAsset:{kind:'floo-hearth'},x,y,depth:y-16});}
 }
 const board=wildHomesteadDivingBoard(d);
 if(board)subjects.push({wildBuildingAsset:board,x:(board.baseX+board.tipX)/2,y:board.y,depth:board.y-board.halfWidth-1});
 return subjects;
}
export function drawWildBuildingSubject(c,g,o){
 const b=o.wildBuildingAsset;
 if(frontierHome(g.trainTest?.design)&&b.id?.startsWith('homestead:')&&!b.destroyed){
  const part=b.television||['tv','television'].includes(b.kind)?'bookcase':
   ({desk:'writingdesk',stove:'oven',lamp:'beaconlamp',christmas_tree:'herbpots',wrapped_gift:'floursack'})[b.kind];
  if(part)return tradeProp(c,{...b,part,artLift:Math.max(12,48-b.h)},g);
 }
 if(b.kind==='garage-bench'){
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(o.x+x,o.y+y,w,h);};
  r(-21,0,45,7,'#1b171766');
  for(const x of [-18,13]){r(x,-14,6,18,'#35232a');r(x+1,-10,3,13,'#9d623e');}
  r(-21,-23,42,17,'#34222a');r(-20,-22,40,11,'#b87943');r(-20,-12,40,2,'#ebb46e');
  r(-19,-8,38,1,'#77442e');r(-16,-24,15,7,'#273846');r(-17,-26,18,3,'#8ca3a2');
  r(-15,-26,13,1,'#d3d9b9');r(8,-22,3,9,'#502f22');r(5,-23,10,4,'#394650');r(5,-23,9,1,'#d8d3ae');
  return;
 }
 if(b.kind==='practice_ball'){drawLobbyPlayBall(c,b);return;}
 if(b.brinebellHouse){
  const house=brinebellBuildings(g.trainTest.design).find(h=>h.id===b.brinebellHouse);
  if(!g.players.some(p=>!p.room&&house.floors.some(f=>p.x>f.x&&p.x<f.x+f.w&&p.y>f.y&&p.y<f.y+f.h)))return;
 }
 if(b.brinebellPart==='witchHearth'&&!b.destroyed){
  c.save();c.translate(b.x+b.w/2,b.y+b.h);drawFlooHearth(c,g.time,flooFireTint(g,'brinebell-sedge-salve'),true);c.restore();return;
 }
 if(b.brinebellPart){drawBrinebellFixture(c,b,g);return;}
 if(b.rainPart){drawTempleFitting(c,g,b,o.templeHeight);return;}
 if(b.kind==='pool-springboard'){drawDivingBoard(c,b,g.trainTest);return;}
 if(o.wildBuildingVehicle){
  drawHouseCar(c,b,g);return;
 }
 if(b.kind==='floo-hearth'){
  c.save();c.translate(o.x,o.y);
  drawFlooHearth(c,g.time,flooFireTint(g,'homestead'),true);
  drawHomesteadStockings(c);
  c.restore();return;
 }
 if(b.destroyed)return;
 if(o.fenceBand){drawHouseFenceBand(c,b,o.fenceBand,{groundShadow:false});return;}
 if(o.wallHouse)drawHouseInteriorWalls(c,o.wallHouse,g.players,undefined,{wall:b});
 if(b.kind==='wall_clock'){drawFurniture(c,b,{house:o.clockHouse,players:g.players});return;}
 // Moving artwork can extend beyond the authored collision rectangle.
 if(['door','gate','garage'].includes(b.kind)){drawHouseDoor(c,b,{progress:houseDoorProgress(b,g.time||0)});return;}
 if(b.kind==='fence'){drawHouseWall(c,b,{groundShadow:false});return;}
 const wall=['wall','window'].includes(b.kind);
 const key=wall?(frontierHome(g.trainTest?.design)&&o.wallHouse?.id==='homestead'?'western-home-wall':'wild-wall'):
  'wild-furniture:'+JSON.stringify([b.opened,b.artTurn,b.facing,b.chairFacing,b.faceX,b.faceY,b.applianceOn,b.lightMode,visibleSurfaceItems(g,b)]);
 drawBreakable(c,g,b,(pen,asset)=>{
  if(asset.kind==='window')drawWindow(pen,asset);
  else if(wall&&frontierHome(g.trainTest?.design)&&o.wallHouse?.id==='homestead'&&westernExteriorWall(asset,o.wallHouse))drawWesternHomeWall(pen,asset);
  else if(wall)drawHouseWall(pen,asset,{groundShadow:false});
  else drawFurniture(pen,asset,g);
 },key,{debris:false});
 drawHouseLampLight(c,g,b);
}

// The roof (including attic trim and lights) belongs in the same painter
// queue as the house walls, vehicles, actors and nearby scenery.
export function wildHomesteadRoofSubjects(g,visible){
 const d=g.trainTest?.design;if(d?.activeRoom||g.liveEditView?.mapZoom)return [];
 const home=wildHomestead(d);if(!home||!visible(WILD_HOMESTEAD,930))return [];
 const west=frontierHome(d),view={house:west?westernHomeView(home):home,players:g.players,sky:g.sky,time:g.time};
 return houseRoofSubjects(view,visible).map(({geometry,depth})=>({
  x:geometry.floor.x+geometry.floor.w/2,y:depth,depth,
  courtPaint:c=>{
   drawHouseRoofGeometry(c,geometry,false);
   if(west)westernHomeTrim(c,geometry.floor);
   else drawHouseRoofLightGeometry(c,view,geometry);
  },
 }));
}
export function drawWildHomesteadDetails(c,g,visible,lightPass=false){
 const d=g.trainTest?.design;if(d?.activeRoom)return;
 const home=wildHomestead(d);if(!home||!visible(WILD_HOMESTEAD,930))return;
 const west=frontierHome(d);
 const house=west?westernHomeView(home):home;
 const view={house,players:g.players,sky:g.sky,time:g.time};
 if(!lightPass){
  if(!west)drawHouseAppliances(c,view,false);
  if(!g.liveEditView?.mapZoom){
   drawRoofFragments(c,view,true,visible);
  }
  return;
 }
 const occupied=home.floors.some(f=>g.players.some(p=>!p.room&&p.hp>0&&p.x>=f.x&&p.x<=f.x+f.w&&p.y>=f.y&&p.y<=f.y+f.h));
 if(occupied){
  for(const light of houseLightSources(view)){
   if(!visible(light,light.radius))continue;
   c.save();c.globalCompositeOperation='screen';c.translate(light.x,light.y);c.scale(1,.64);
   const glow=c.createRadialGradient(0,0,1,0,0,light.radius*.67);
   glow.addColorStop(0,light.color+'34');glow.addColorStop(1,light.color+'00');
   c.fillStyle=glow;c.fillRect(-light.radius,-light.radius,2*light.radius,2*light.radius);c.restore();
  }

 }
}
