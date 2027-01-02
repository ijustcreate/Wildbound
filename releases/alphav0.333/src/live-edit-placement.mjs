import {rugPatterns} from './house-furniture-model.mjs';
import {drawHarborPlant} from './brinebell-flora.mjs';
import {brinebellBoats,moveMooredBoat} from './brinebell-boats.mjs';
import {brinebellState} from './brinebell.mjs';
import {paintHogwartsSubject} from './hogwarts-castle-art.mjs';
import {paintHogwartsThemedProp} from './hogwarts-themed-prop-art.mjs';
import {paintCampusFixture} from './wild-north-art.mjs';
import {paintDuellingClubSubject} from './hogwarts-duelling-club-art.mjs';
import {drawProp} from './environment.mjs';
import {treeBase,treeStructure,forestTreeForm} from './forest-tree-art.mjs';
import {fittingHeight,drawTempleFitting} from './rainwheel-terrain-art.mjs';
import {houseClockMount} from './wall-clock.mjs';
import {realmFootprint} from './realm-world.mjs';
import {houseFurnitureKinds} from './house-furniture-model.mjs';
import {houseFurnitureTurn,furnitureSelectionBounds} from './furniture-art.mjs';
import {wildHomesteadYardAt,wildHomestead} from './wild-homestead-layout.mjs';
import {retiredOverlookTree} from './overlook-maze-layout.mjs';
import {wildLandmarkBuildings} from './wild-landmark-buildings.mjs';
import {updateNativePropPlacement} from './wild-native-biomes.mjs';
import {isRailwayTree,railwayTreeClear} from './railway-tree-clearance.mjs';
import {HOGWARTS_APPROACH,HOGWARTS_TOWERS,HOGWARTS_WINGS,hogwartsCampusFixtures,hogwartsEstateAt,moveHogwartsCampusFixture,wildLandsTop} from './wild-north-geography.mjs';
import {HOGWARTS_DUELLING_CLUB as duellingClub} from './hogwarts-duelling-club-layout.mjs';
import {HOGWARTS_PLAN_SCALE,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {HOGWARTS_FLOORS,castleEditorFixtures,castleFixtureKey,hogwartsThemedProps,moveCastleProp,canMoveHogwartsClubFixture,hogwartsClubFixtures,moveHogwartsClubFixture} from './hogwarts-castle.mjs';

const nativePrefix='native:';
const clubPrefix='hogwarts-club:';
const templateGroups=['floors','floorZones','walls','doors','furniture','paths','pools','trees','vehicles','rooms','apertures'];
const fixedScenery=/mausoleum|shrine|ruin|portal|bridge|gravestone|ladder|hatch|campfire|rail/;
const labelFor=value=>String(value||'Object').replaceAll('_',' ').replace(/^[a-z]/,letter=>letter.toUpperCase());
const knownBounds=shape=>!!shape&&Number.isFinite(shape.x+shape.y+shape.w+shape.h)&&shape.w>0&&shape.h>0;

function propBounds(prop){
 const size=prop.size||48,root=prop.rootY??prop.y;
 if(prop.procedural&&!prop.realm&&!prop.graveyard&&['tree','snow_tree','leafless_tree'].includes(prop.kind)){
  const shape=treeStructure(prop),base=treeBase(prop),scale=size/64;
  let left=-14,right=14,top=-12;
  for(const [x,y,rx,ry] of forestTreeForm(prop,shape).crowns){
   const center=x*shape.width+y*shape.lean,r=(rx+2)*shape.width+Math.abs(ry*shape.lean);
   left=Math.min(left,center-r);right=Math.max(right,center+r);top=Math.min(top,(y-ry-2)*shape.height);
  }
  return {x:base.x+left*scale,y:base.y+top*scale,w:(right-left)*scale,h:(5-top)*scale};
 }
 const w=prop.width||size*.65;
 const h=prop.height||size*.8;
 return {x:prop.x-w/2,y:Math.min(prop.y-size*.5,root-h),w,h:Math.max(h,root-prop.y+size*.5)+8};
}

// Cache alpha extents in local coordinates so moving a prop only translates its box.
const paintedExtents=new Map();
function measured(key,x,y,pad,paint,fallback){
 if(typeof document==='undefined')return fallback;
 let bounds=paintedExtents.get(key);
 if(!bounds){
  const scale=Math.min(1,160/pad),half=Math.ceil(pad*scale);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=half*2;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.translate(half,half);c.scale(scale,scale);paint(c);
  const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
  let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
  for(let i=3;i<pixels.length;i+=4){
   if(!pixels[i])continue;
   const at=(i-3)/4,px=at%canvas.width,py=Math.floor(at/canvas.width);
   left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
  }
  bounds=right<left?{x:fallback.x-x,y:fallback.y-y,w:fallback.w,h:fallback.h}:
   {x:(left-half)/scale,y:(top-half)/scale,w:(right-left+1)/scale,h:(bottom-top+1)/scale};
  if(paintedExtents.size>=768)paintedExtents.delete(paintedExtents.keys().next().value);
  paintedExtents.set(key,bounds);
 }
 return {...bounds,x:x+bounds.x,y:y+bounds.y};
}

function sceneryBounds(prop,game,measure){
 if(prop.harborPlant){
  const z=prop.size/54,fall={x:prop.x-49*z,y:prop.rootY-46*z,w:98*z,h:60*z};
  if(!measure)return fall;
  return measured(['brinebell planting',prop.kind,prop.seed,prop.size].join('/'),prop.x,prop.rootY,Math.max(64,80*z),
   c=>drawHarborPlant(c,{...prop,x:0,y:0,rootY:0},{time:0,players:[]}),fall);
 }
 const fallback=propBounds(prop);
 if(!measure)return fallback;
 const sprite=game.spriteLibrary?.[prop.kind],sourceX=prop.artSourceX??prop.x,sourceY=prop.artSourceY??prop.y;
 const key=['scenery',prop.id,prop.kind,prop.size,prop.width,prop.height,prop.seed,sourceX,sourceY,
  prop.treeType,prop.treeVariant,prop.variant,prop.fallen,prop.season,sprite?.revision].join('/');
 const pad=Math.max(80,prop.size*3||0,prop.height*2||0,prop.width*2||0);
 return measured(key,prop.x,prop.y,pad,c=>{
  c.translate(-prop.x,-prop.y);
  drawProp(c,prop,0,{generatedEnvironment:prop._biome||'forest',environment:prop._biome||'forest',spriteLibrary:game.spriteLibrary},{dynamicShadows:true});
 },fallback);
}

function furnitureBounds(f,house){
 if(f.atlasKey||f.brinebellPart)return {x:f.x,y:f.y-f.artLift,w:f.w,h:f.h+f.artLift};
 if(f.rainPart){
  const z=fittingHeight(house,f);
  if(f.rainPart==='stair')return {x:f.x,y:f.y-f.high,w:f.w,h:f.h+f.high-f.low};
  const key=['temple',f.rainPart,f.w,f.h,f.rise,f.variant].join('/');
  return measured(key,f.x,f.y-z,Math.max(220,f.w+30,f.h+180),
   c=>drawTempleFitting(c,{time:0,players:[]},{...f,x:0,y:0},0),{x:f.x,y:f.y-z,w:f.w,h:f.h});
 }
 if(f.kind==='christmas_tree')return {x:f.x+f.w/2-26,y:f.y+f.h-92,w:52,h:99};
 if(f.kind==='wall_clock'){
  const mount=houseClockMount(house,f);
  return mount?{x:mount.x-10,y:mount.wall.y+mount.wall.h/2-13,w:22,h:25}:
   {x:f.x+f.w/2-10,y:f.y+f.h-47,w:22,h:50};
 }
 return furnitureSelectionBounds(f)??{x:f.x,y:f.y,w:f.w,h:f.h};
}

function houseBounds(house){
 const floors=house.floors.filter(knownBounds);
 const x=Math.min(...floors.map(floor=>floor.x)),y=Math.min(...floors.map(floor=>floor.y));
 return {x,y,w:Math.max(...floors.map(floor=>floor.x+floor.w))-x,h:Math.max(...floors.map(floor=>floor.y+floor.h))-y};
}

function entry(id,category,label,object,bounds,move,relativeTo=null){
 return {descriptor:{id,category,label,x:object.x,y:object.y,bounds,readOnly:!move},move,relativeTo};
}

function campusTargets(design,category,id,point,add){
 if(design.activeRoom||id&&!id.startsWith('hogwarts-campus:'))return;
 if(point&&!hogwartsEstateAt(point.x,point.y,240))return;
 const world=item=>({x:HOGWARTS_APPROACH.x+item.x,y:HOGWARTS_APPROACH.y+item.y});
 if(!category||category==='props')for(const item of hogwartsCampusFixtures(design)){
  const position=world(item),span=item.kind==='lantern'?10:item.kind==='shrub'?23:28;
  const height=item.kind==='lantern'?42:item.kind==='shrub'?32:25;
  if(id&&id!=='hogwarts-campus:'+item.id)continue;
  const bounds=measured(['campus',item.kind,item.variant,item.scale].join('/'),position.x,position.y,96,
   c=>paintCampusFixture(c,{...item,x:0,y:0}),{x:position.x-span,y:position.y-height,w:span*2,h:height+7});
  add(entry(`hogwarts-campus:${item.id}`,'props',labelFor(item.kind),position,
   bounds,
   to=>moveHogwartsCampusFixture(design,item.id,to)));
 }
 if(!category||category==='buildings'){
  for(const wing of HOGWARTS_WINGS){
   const {x,y}=world(wing),label=wing.kind==='entrance'?'Hogwarts main entrance':`Hogwarts ${wing.kind}`;
   add(entry(`hogwarts-campus:wing:${wing.x}:${wing.y}`,'buildings',label,{x,y:y+wing.d},
    {x,y:y-wing.h,w:wing.w,h:wing.d+wing.h},null));
  }
  for(const tower of HOGWARTS_TOWERS){
   const {x,y}=world(tower),roof=tower.r*.85;
   add(entry(`hogwarts-campus:tower:${tower.x}:${tower.y}`,'buildings','Hogwarts tower',{x,y:y+tower.r},
    {x:x-tower.r,y:y-tower.h-roof+tower.r,w:tower.r*2,h:tower.h+roof},null));
  }
 }
}

const clubLabels={desk:'Duelling Club sign-up desk',chest:'Duelling prize chest',board:'Duelling event board',
 bench:'Spectator bench',brazier:'Duelling Club brazier',banner:'Club banner',sconce:'Wall sconce',bars:'Iron grille'};
function clubTargets(design,category,id,add){
 if(design.activeRoom!==duellingClub.room||category&&category!=='props'||id&&!id.startsWith(clubPrefix))return;
 for(const prop of hogwartsClubFixtures(design)){
  const kind=prop.kind.slice('duelling-club-'.length);
  const anchor=hogwartsWorldPoint({x:prop.x*HOGWARTS_PLAN_SCALE,y:prop.y*HOGWARTS_PLAN_SCALE});
  const lift=kind==='bench'?14:kind==='brazier'?29:35,w=prop.w*HOGWARTS_PLAN_SCALE,h=prop.h*HOGWARTS_PLAN_SCALE;
  const move=canMoveHogwartsClubFixture(prop)?to=>moveHogwartsClubFixture(design,prop.id,to):null;
  if(id&&id!==clubPrefix+prop.id)continue;
  const bounds=measured(['club',kind,prop.w,prop.h,prop.variant].join('/'),anchor.x,anchor.y,Math.max(100,w+64,h+64),
   c=>{c.scale(HOGWARTS_PLAN_SCALE,HOGWARTS_PLAN_SCALE);paintDuellingClubSubject(c,{...prop,x:0,y:0},0);},
   {x:anchor.x-4,y:anchor.y-lift,w:w+8,h:h+lift});
  add(entry(clubPrefix+prop.id,'props',clubLabels[kind]||labelFor(kind),anchor,
   bounds,move));
 }
}

export const castlePropsAvailable=design=>!!design?.wildLands&&Object.hasOwn(HOGWARTS_FLOORS,design.activeRoom);
function castleTargets(design,category,id,point,add){
 if(category&&category!=='props')return;
 const room=design.activeRoom,scale=HOGWARTS_PLAN_SCALE;
 for(const themed of [false,true]){
  const records=themed?hogwartsThemedProps(room,design):castleEditorFixtures(room,design);
  for(const prop of records){
   const key=themed?prop.id:castleFixtureKey(prop),editorId=`castle:${room}:${key}`;
   if(id&&id!==editorId)continue;
   const at=hogwartsWorldPoint({x:prop.x*scale,y:prop.y*scale}),pad=Math.max(120,prop.w*scale+80,prop.h*scale+80);
   if(point&&(Math.abs(point.x-at.x)>pad+32||Math.abs(point.y-at.y)>pad+32))continue;
   const bounds=measured(editorId,at.x,at.y,pad,c=>{
    c.scale(scale,scale);c.translate(-prop.x,-prop.y);
    if(themed)paintHogwartsThemedProp(c,prop,0);
    else paintHogwartsSubject(c,prop,0);
   },{x:at.x,y:at.y-24,w:prop.w*scale,h:prop.h*scale+24});
   add(entry(editorId,'props',prop.name||labelFor(prop.kind),at,bounds,to=>moveCastleProp(design,key,to,themed)));
  }
 }
}

function moveAsset(asset,to){
 if(isRailwayTree(asset)){asset.artSourceX??=asset.x;asset.artSourceY??=asset.y;}
 const dx=to.x-asset.x,dy=to.y-asset.y;
 asset.x=to.x;asset.y=to.y;
 if(Number.isFinite(asset.rootY))asset.rootY+=dy;
 if(asset.graveyardFootprint){asset.graveyardFootprint.x+=dx;asset.graveyardFootprint.y+=dy;}
 if(asset.debris)for(const bit of asset.debris){if(Number.isFinite(bit.x+bit.y)&&!bit.local){bit.x+=dx;bit.y+=dy;}}
}

function moveBuilding(house,from,to){
 const dx=to.x-from.x,dy=to.y-from.y;
 const pieces=new Set(templateGroups.flatMap(group=>house[group]||[]));
 for(const item of pieces)moveAsset(item,{x:item.x+dx,y:item.y+dy});
 house.destructionRevision=(house.destructionRevision||0)+1;
}

function placementEntries(g,{category,point,id}={}){
 const results=[];
 const add=(candidate)=>{
  if(candidate.descriptor.category==='trees'){
   const tree=candidate.tree;
   if(tree&&Number.isFinite(tree.size)){
    candidate.descriptor.fields={size:tree.size};
    const palm=tree.kind==='palm',root=tree.rootY??tree.y+tree.size*(palm?.19:.35),s=tree.size/64;
    if(tree.realm)candidate.descriptor.footprint=realmFootprint(tree);
    else if(tree.graveyardFootprint)candidate.descriptor.footprint={...tree.graveyardFootprint};
    else if(tree.procedural&&['tree','snow_tree','leafless_tree'].includes(tree.kind)){
     const w=(tree.kind==='snow_tree'?16:24)*s,h=(tree.kind==='snow_tree'?6:8)*s;
     candidate.descriptor.footprint={x:tree.x-w/2,y:root-h,w,h};
    }
   }
  }
  if((!category||category===candidate.descriptor.category)&&(!id||id===candidate.descriptor.id))results.push(candidate);
 };
 const t=g.trainTest,d=t?.design;
 if(!d?.wildLands)return results;
 if(!d.activeRoom&&(!category||category==='props')){
  brinebellState(g);
  for(const boat of brinebellBoats(g)){
   const key='brinebell-boat:'+boat.id;if(id&&id!==key)continue;
   const bounds={x:boat.x-70,y:boat.y-60,w:140,h:110};
   if(point&&Math.hypot(point.x-boat.x,point.y-boat.y)>110)continue;
   add(entry(key,'props',boat.name,boat,bounds,to=>moveMooredBoat(g,boat,to)));
  }
 }
 campusTargets(d,category,id,point,add);
 if(castlePropsAvailable(d)){
  clubTargets(d,category,id,add);
  castleTargets(d,category,id,point,add);
  return results;
 }
 const houses=!id||/^(building|furniture|house-tree):/.test(id)?wildLandmarkBuildings(d):[];
 for(const house of houses){
  const buildingId=(house.temple||house.brinebell)&&house.floors?.length?`building:${house.id}`:null;
  if(category==='buildings'||!category){
   // The Homestead, station and shop footprints have separate gameplay anchors.
   // The Jungle Temple uses the same layout objects for paint and collision.
   if(buildingId){
    const bounds=houseBounds(house);
    add(entry(buildingId,'buildings',house.name||'Jungle Temple',bounds,bounds,to=>moveBuilding(house,bounds,to)));
   }
  }
  if(category==='props'||!category)for(const [i,item] of (house.furniture||[]).entries()){
   if(item.destroyed||!knownBounds(item))continue;
   const key=`furniture:${house.id}:${item.id??i}`;
   if(id&&id!==key)continue;
   if(point&&(Math.abs(point.x-item.x)>item.w+260||Math.abs(point.y-item.y)>item.h+320))continue;
   const bounds=furnitureBounds(item,house);
   const candidate=entry(key,'props',labelFor(item.brinebellPart?item.brinebellPart.replace(/([a-z])([A-Z])/g,'$1 $2'):item.rainPart?'temple_'+item.rainPart:item.kind),item,bounds,
    to=>moveAsset(item,to),buildingId);
   if(!house.temple&&(houseFurnitureKinds.has(item.kind)||item.brinebellPart)){
    const fields={w:item.w,h:item.h,artTurn:houseFurnitureTurn(item)};
    if(item.kind==='rug')fields.rugPattern=item.rugPattern??0;
    if(item.brinebellPart==='bell')fields.bellFacing=item.bellFacing??(fields.artTurn*2);
     if(['chest','wrapped_gift'].includes(item.kind))fields.opened=!!item.opened;
    if(['lamp','ceiling_light'].includes(item.kind)){fields.lightMode=item.lightMode||'auto';fields.lightRadius=item.lightRadius||200;}
    Object.assign(candidate.descriptor,{fields,kind:item.kind,houseId:house.id,footprint:{x:item.x,y:item.y,w:item.w,h:item.h}});
    candidate.asset=item;
   }
   candidate.descriptor.groundLayer=item.rainPart?item.rainPart==='stair':item.kind==='rug'||!!item.ground;
   add(candidate);
  }
  if(category==='trees'||!category)for(const [i,item] of (house.trees||[]).entries()){
   if(id&&id!==`house-tree:${house.id}:${item.id??i}`)continue;
   if(point&&Math.hypot(point.x-item.x,point.y-item.y)>item.size*3+40)continue;
   if(item.depleted||item.falling)continue;
   if(point&&!railwayTreeClear(t,item))continue;
   add({...entry(`house-tree:${house.id}:${item.id??i}`,'trees',labelFor(item.kind||'Tree'),item,sceneryBounds(item,g,!!(id||point)),to=>{
    if(!railwayTreeClear(t,item,to))return false;
    moveAsset(item,to);
    if(!wildHomesteadYardAt(d,item.x,item.rootY??item.y,0))t.liveEditOutlyingTrees=true;
   },buildingId),tree:item});
  }
 }
 if((category==='props'||category==='trees'||!category)&&(!id||id.startsWith(nativePrefix))){
  const props=new Set();
  if(point){
   for(let y=Math.floor((point.y-160)/256);y<=Math.floor((point.y+200)/256);y++){
    for(let x=Math.floor((point.x-160)/256);x<=Math.floor((point.x+160)/256);x++){
     for(const prop of t.nativeCollision?.get(`${x}:${y}`)||[])props.add(prop);
    }
   }
   for(const prop of t.visibleForest||[])props.add(prop);
  }else if(!id){for(const prop of t.visibleForest||[])props.add(prop);}
  else if(id){
   const key=id.split(':').slice(2,7).join(':');
   if(!t.wildNativeWorlds?.has(key)){
    for(const prop of [...(t.northDesertScenery||[]),...(t.visibleForest||[])])if(nativePrefix+prop.id===id)props.add(prop);
   }
   for(const prop of t.wildNativeWorlds?.get(key)?.accepted||[])props.add(prop);
  }
  for(const item of props){
   if(!item.id?.startsWith(`wild-native:${d.activeRoom||'surface'}:`)||item.depleted||item.falling||fixedScenery.test(item.kind))continue;
   const group=isRailwayTree(item)?'trees':'props';
   if(id&&id!==nativePrefix+item.id||category&&group!==category)continue;
   const reach=Math.max(100,item.size*3||0,item.height*2||0,item.width*2||0);
   if(point&&(Math.abs(point.x-item.x)>reach||Math.abs(point.y-item.y)>reach))continue;
   add({...entry(nativePrefix+item.id,group,labelFor(item.kind),item,sceneryBounds(item,g,!!(id||point)),to=>updateNativePropPlacement(t,item,to)),tree:item});
  }
 }
 return results;
}

// Inspect-only fallback for actual rendered fixed scenery that is deliberately
// excluded from editable placement targets. Do not generate distant props.
export function inspectSceneryTargets(game,point,tolerance=8,id=null){
 const props=[...new Set([...(game.trainTest?.visibleForest||[]),...(game.scenery||[])])];
 const hits=[];
 for(const prop of props){
  if(!prop?.id||prop.depleted||prop.falling||!Number.isFinite(prop.x+prop.y)||id&&'inspect-scenery:'+prop.id!==id)continue;
  const reach=Math.max(100,prop.size*3||0,prop.height*2||0,prop.width*2||0);
  if(point&&(Math.abs(point.x-prop.x)>reach||Math.abs(point.y-prop.y)>reach))continue;
  const bounds=sceneryBounds(prop,game,!!point);
  if(point&&Math.hypot(point.x-Math.max(bounds.x,Math.min(point.x,bounds.x+bounds.w)),point.y-Math.max(bounds.y,Math.min(point.y,bounds.y+bounds.h)))>tolerance)continue;
  hits.push({id:'inspect-scenery:'+prop.id,nativeId:prop.id,category:'props',kind:prop.kind,label:labelFor(prop.kind),x:prop.x,y:prop.y,bounds,readOnly:true});
 }
 return hits.sort((a,b)=>b.bounds.y+b.bounds.h-a.bounds.y-a.bounds.h);
}
export function placementTargets(game,point,category,tolerance=12){
 if(!Number.isFinite(point?.x+point?.y))return [];
 const distance=({bounds:b})=>Math.hypot(point.x-Math.max(b.x,Math.min(point.x,b.x+b.w)),point.y-Math.max(b.y,Math.min(point.y,b.y+b.h)));
 return placementEntries(game,{point,category}).map(item=>item.descriptor).filter(item=>distance(item)<=tolerance)
  .sort((a,b)=>distance(a)-distance(b)||Number(!!a.groundLayer)-Number(!!b.groundLayer)||((b.bounds.y+b.bounds.h)-(a.bounds.y+a.bounds.h)));
}

export function scenePlacements(game,category){
 return placementEntries(game,{category}).map(item=>item.descriptor);
}

const customPrefix='furniture:homestead:editor-';
export function placementValue(target){
 return target?{x:target.x,y:target.y,...target.fields,...(target.id.startsWith(customPrefix)?{kind:target.kind}:{})}:null;
}

export function getPlacement(game,id){
 return placementEntries(game,{id})[0]?.descriptor??null;
}

function validDestination(game,id,point,bounds){
 const d=game.trainTest?.design;
 if(!d?.wildLands||!Number.isFinite(point?.x+point?.y))return false;
 if(id.startsWith('castle:'))return castlePropsAvailable(d);
 if(id.startsWith(clubPrefix))return d.activeRoom===duellingClub.room;
 if(point.x<0||point.y<wildLandsTop(d)||point.x+(bounds?.w||0)>d.width||point.y+(bounds?.h||0)>d.height)return false;
 if(id.startsWith(nativePrefix)){
  const [, , , , ,cx,cy]=id.split(':');
  if(Math.floor(point.x/1600)!==Number(cx)||Math.floor(point.y/1600)!==Number(cy))return false;
 }
 return true;
}

export function applyPlacement(game,id,point){
 let target=placementEntries(game,{id})[0];
 const home=id.startsWith(customPrefix)?wildLandmarkBuildings(game.trainTest.design).find(h=>h.id==='homestead'):null;
 if(home&&!point){
  if(target?.asset){home.furniture.splice(home.furniture.indexOf(target.asset),1);home.destructionRevision++;game.boundlessSceneryRevision=(game.boundlessSceneryRevision||0)+1;}
  return true;
 }
 if(!point||!validDestination(game,id,point))return false;
 if(point.size!=null&&(!Number.isFinite(point.size)||point.size<12||point.size>512))return false;
 if(['w','h'].some(k=>point[k]!=null&&(!Number.isFinite(point[k])||point[k]<4||point[k]>1024)))return false;
 if(point.lightRadius!=null&&(!Number.isFinite(point.lightRadius)||point.lightRadius<40||point.lightRadius>400))return false;
 if(point.lightMode!=null&&!['auto','on','off'].includes(point.lightMode))return false;
 if(point.rugPattern!=null&&(!Number.isInteger(point.rugPattern)||!rugPatterns[point.rugPattern]))return false;
 if(point.bellFacing!=null&&(!Number.isInteger(point.bellFacing)||point.bellFacing<0||point.bellFacing>7))return false;
 if(point.artTurn!=null&&(!Number.isInteger(point.artTurn)||point.artTurn<0||point.artTurn>3))return false;
 if(!target&&home&&houseFurnitureKinds.has(point.kind)&&point.w&&point.h){
  home.furniture.push({id:id.slice('furniture:homestead:'.length),...(point.kind==='chest'?{chestId:id,loot:[]}:{}),...(point.kind==='ceiling_light'?{wallMounted:true}:{}),kind:point.kind,x:point.x,y:point.y,w:point.w,h:point.h});
  target=placementEntries(game,{id})[0];
 }

 if(!target?.move||!validDestination(game,id,point,id.startsWith('building:')?target.descriptor.bounds:null))return false;
 if(target.move(point)===false)return false;
 if(target.tree&&point.size!=null&&point.size!==target.tree.size){
  target.tree.rootY??=target.tree.y+target.tree.size*(target.tree.kind==='palm'?.19:.35);
  target.tree.size=point.size;
 }
 if(target.asset){
  for(const key of Object.keys(target.descriptor.fields))if(point[key]!=null)target.asset[key]=point[key];
  if(target.asset.kind==='chair'&&point.artTurn!=null){
   target.asset.chairFacing=['south','west','north','east'][point.artTurn];
   target.asset.faceX=[0,-1,0,1][point.artTurn];target.asset.faceY=[1,0,-1,0][point.artTurn];
  }
  const house=wildLandmarkBuildings(game.trainTest.design).find(h=>h.id===target.descriptor.houseId);
  if(house)house.destructionRevision++;
 }
 game.boundlessSceneryRevision=(game.boundlessSceneryRevision||0)+1;
 if(game.house)game.house.destructionRevision=(game.house.destructionRevision||0)+1;
 return true;
}

export function placementOverride(game,id,point){
 const relativeTo=placementEntries(game,{id})[0]?.relativeTo;
 const parent=relativeTo?getPlacement(game,relativeTo):null;
 return parent?{...point,x:point.x-parent.x,y:point.y-parent.y,relativeTo}:{...point};
}

export function restorePlacementOverrides(game,edits){
 const t=game.trainTest;
 const ordered=Object.entries(edits||{}).sort(([a],[b])=>Number(b.startsWith('building:'))-Number(a.startsWith('building:')));
 for(const [id,edit] of ordered){
  const parent=edit.relativeTo?getPlacement(game,edit.relativeTo):null;
  if(edit.relativeTo&&!parent)continue;
  const point=parent?{...edit,x:parent.x+edit.x,y:parent.y+edit.y}:edit;
  // Preserve a genuine user Live Edit moving a former border tree elsewhere.
  // Default/stale records at its removed location must not restore the row.
  const legacyPrefix='house-tree:homestead:';
  if(t?.design.wildLands&&!t.design.activeRoom&&id.startsWith(legacyPrefix)){
   const house=wildHomestead(t.design),tree=retiredOverlookTree(house,id.slice(legacyPrefix.length));
   if(tree&&!house.trees.includes(tree)&&(point.x!==tree.x||point.y!==tree.y)&&validDestination(game,id,point)&&railwayTreeClear(t,tree,point)){
    house.trees.push(tree);
    if(applyPlacement(game,id,point))continue;
    house.trees=house.trees.filter(item=>item!==tree);
   }
  }
  if(applyPlacement(game,id,point))continue;
  if(t&&id.startsWith(nativePrefix)&&validDestination(game,id,point)){
   (t.liveEditNativePlacements??={})[id.slice(nativePrefix.length)]={...point};
  }
 }
}
