import {activeHouse,faceHouseTableChairs,hasGardenVillaFloorplan,isPublishedGardenVilla} from './house-design.mjs';
import {houseFloorZones} from './house-surfaces.mjs';
import {fitGardenVilla} from './house-scale.mjs';
import {WILD_HOMESTEAD,alignOverlookGate,removeOverlookBorderTrees} from './overlook-maze-layout.mjs';
import {villaWalkRows} from './maple-park-layout.mjs';
import {BOARD_TABLE} from './board-table-geometry.mjs';

const size=800;
export const HOMESTEAD_HEARTH=Object.freeze({
 id:'homestead',room:null,x:WILD_HOMESTEAD.x-100,y:WILD_HOMESTEAD.y-84,
});

const houses=new WeakMap();
// The same design can be rendered twice in a frame for two different dates.
const frontierViews=new WeakSet();
export const frontierHome=d=>frontierViews.has(d);
export function withFrontierHome(t,west,draw){
 if(!west||!t.finalGame?.neighborhood||t.finalGame.opened||t.design.activeRoom||frontierHome(t.design))return draw();
 const design=t.design;
 frontierViews.add(design);
 try{return draw();}finally{frontierViews.delete(design);}
}
const layouts=new WeakMap();
const collections=['walls','doors','furniture','vehicles','trees'];
const applianceState=['containerOpened','loot','santaLetterDropped','breakLootDropped','destroyed','sectionDamage','destructionRevision','opened','open','lightMode','applianceOn','waterLevel','surfaceItems','falling','fallen','depleted','harvest','logCount','chunks','chipped'];
const vehicleState=['x','y','heading','damage','hoodOpen','enginePartInstalled','submerging','sink','occupiable','seats','occupiedBy','mapleWest'];
const contains=(r,x,y,pad=0)=>x>=r.x-pad&&x<r.x+r.w+pad&&y>=r.y-pad&&y<r.y+r.h+pad;

export function wildHomesteadSource(design){
 if(!design?.wildLands||design._stationContext)return null;
 let source=layouts.get(design);
 if(!source){source=design.wildHomesteadSource||activeHouse();layouts.set(design,source);}
 return source;
}

function chooseHearth(house){
 const structure=[...house.walls,...house.doors];
 const fixtures=house.furniture.filter(f=>!['rug','plant'].includes(f.kind));
 const blockedBy=(x,y,b,back)=>b.x<x+27&&b.x+b.w>x-27&&b.y<y+26&&b.y+b.h>y-back;
 const available=(x,y)=>house.floors.some(f=>x>=f.x+26&&x<f.x+f.w-26&&y>=f.y+47&&y<f.y+f.h-27)
  &&!structure.some(b=>blockedBy(x,y,b,24))&&!fixtures.some(b=>blockedBy(x,y,b,40));
 const {x,y}=HOMESTEAD_HEARTH;
 if(available(x,y))return HOMESTEAD_HEARTH;
 const candidates=house.floors.flatMap(f=>{
  const points=[];
  for(let py=f.y+50;py<f.y+f.h-28;py+=22)for(let px=f.x+27;px<f.x+f.w-26;px+=22)
   if(available(px,py))points.push({x:px,y:py});
  return points;
 });
 candidates.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
 // Every valid layout reserves an unobstructed central player gallery.
 return {...HOMESTEAD_HEARTH,...(candidates[0]||WILD_HOMESTEAD)};
}

function boardRug(board){
 return {id:'homestead:board-rug',kind:'rug',rugPattern:1,x:board.x-20,y:board.y-50,w:board.w+40,h:112};
}

function chooseBoard(house,villa){
 const {w,h}=BOARD_TABLE,px=WILD_HOMESTEAD.x+(villa?-36:36),py=WILD_HOMESTEAD.y+34;
 const fixtures=[...house.walls,...house.doors,...house.furniture.filter(f=>!['rug','plant'].includes(f.kind)),
  {x:house.hearth.x-37,y:house.hearth.y-42,w:74,h:72}];
 const clear=(x,y,sx,sy)=>!fixtures.some(f=>f.x<x+sx&&f.x+f.w>x&&f.y<y+sy&&f.y+f.h>y);
 const spots=[];
 for(const f of house.floors)for(let y=f.y+48;y+h+48<f.y+f.h;y+=16)for(let x=f.x+24;x+w+24<f.x+f.w;x+=16){
  if(!clear(x-8,y-8,w+16,h+16)||!clear(x+16,y+h,w-32,41))continue;
  if(villa){
   if(x>=WILD_HOMESTEAD.x)continue;
   const rug=boardRug({x,y,w});
   if(!contains(f,rug.x,rug.y)||!contains(f,rug.x+rug.w-1,rug.y+rug.h-1)||!clear(rug.x,rug.y,rug.w,rug.h))continue;
  }
  spots.push({x,y});
 }
 spots.sort((a,b)=>Math.hypot(a.x-px,a.y-py)-Math.hypot(b.x-px,b.y-py));
 return spots[0]?{...BOARD_TABLE,...spots[0]}:null;
}

export function wildHomestead(design){
 const source=wildHomesteadSource(design);if(!source)return null;
 let house=houses.get(design);
 if(!house){
  const dx=WILD_HOMESTEAD.x-size,dy=WILD_HOMESTEAD.y-size;
  const move=(b,kind=b.kind)=>{
   let saveX=b.x;
   if(source.name==='The Garden Villa'){
    if(b.chestId==='house-engine-part'&&b.x===248&&b.y===1184)saveX=352;
    if(kind==='tree'&&b.x===232&&b.y===1248)saveX=400;
    if(kind==='piano'&&b.x===1072&&b.y===736&&!isPublishedGardenVilla(source))saveX=1040;
   }
   return {...structuredClone(b),kind,x:b.x+dx,y:b.y+dy,
    id:'homestead:'+(b.id||kind||'asset')+':'+saveX+':'+b.y};
  };
  house={...source,id:'homestead',destructionRevision:0,
   floors:source.floors.map(b=>move(b)),floorZones:houseFloorZones(source).map(b=>move(b)),
   walls:source.walls.map(b=>move(b,b.kind||'wall')),doors:source.doors.map(b=>move(b,b.kind||'door')),
   furniture:source.furniture.map(b=>move(b)),paths:source.paths.map(b=>move(b)),pools:source.pools.map(b=>move(b)),
   trees:source.trees.map(b=>({...move(b,'tree'),procedural:true})),vehicles:(source.vehicles||[]).map(b=>move(b)),
   rooms:source.rooms.map(b=>move(b)),
  };
  fitGardenVilla(house,dx,dy);
  alignOverlookGate(house,dx,dy);
  removeOverlookBorderTrees(house,dx,dy);
  faceHouseTableChairs(house);
  // The original bay is only clear on the door axis. Keep the save identity
  // derived from the authored position while placing this legacy parked car.
  const car=house.vehicles.find(v=>v.id==='homestead:villa-car:400:1168');
  const garage=house.doors.find(d=>d.kind==='garage'&&d.x===384+dx&&d.y===1344+dy);
  if(source.name==='The Garden Villa'&&car&&garage){
   car.x=garage.x+garage.w/2;
   car.y+=40;
  }
  if(isPublishedGardenVilla(source)){
   // The desktop has a site-specific rug placement. Keep the original save ID
   // so any browser Live Edit overrides still apply to the same rug.
   const rug=house.furniture.find(f=>f.id==='homestead:rug:920:720');
   if(rug){rug.x=8326;rug.y=6974;}
  }
  const villa=hasGardenVillaFloorplan(source);
  if(villa){const i=house.paths.findIndex(r=>r.x===dx+736&&r.y===dy+1120&&r.w===128&&[352,464].includes(r.h));
   if(i>=0){const rows=villaWalkRows(house.paths[i],dx,dy);house.paths.splice(i,1,...rows);house.villaFrontWalk=rows;}
   // Restore grass on the north-west pool approach and north lip of the east apron.
   // Match the exact published Villa pool and the four shipped paving rectangles.
   const pathAt=(x,y,w,h)=>house.paths.find(r=>r.x===dx+x&&r.y===dy+y&&r.w===w&&r.h===h);
   const upper=pathAt(744,160,80,64),north=pathAt(744,224,152,48),west=pathAt(816,272,80,128),south=pathAt(480,400,768,80);
   if(upper&&north&&west&&south&&house.pools.some(p=>p.x===dx+896&&p.y===dy+224&&p.w===272&&p.h===176)){
    const gate=house.doors.find(d=>d.kind==='gate'&&d.y===dy+144&&d.h===16&&d.w===52);
    const gateX=gate?gate.x+gate.w/2:dx+856;
    house.paths=house.paths.filter(r=>r!==upper);
    Object.assign(north,{x:dx+800,w:96});
    Object.assign(west,{x:dx+800,w:96});
    Object.assign(south,{w:704});
    // Draw a shorter east extension from the lower edge of the patio only.
    house.paths.push({...south,x:dx+1184,y:dy+432,w:64,h:48});
    // Three low, walkable stones connect the patio to the real aligned gate.
    // Inset outlines leave grass visible, with no new collision or raised surface.
    for(const [i,off,y,w,h] of [[0,1,165,29,15],[1,-2,185,24,14],[2,0,205,30,16]])
     house.paths.push({id:'homestead:maze-step:'+i,kind:'steppingStone',x:Math.round(gateX+off-w/2),y:dy+y,w,h,steppingStone:i+1});
   }
   // Narrow only the two stock aprons. Preserve edited/user-added path data.
   const side=house.paths.findIndex(r=>r.x===dx+1120&&r.y===dy+472&&r.w===128&&r.h===176);
   if(side>=0){const r=house.paths[side];house.paths.splice(side,1,{...r,x:dx+1152,w:64,h:144},{...r,y:dy+552,w:96,h:64});}
   const drive=house.paths.find(r=>r.x===dx+352&&r.y===dy+1360&&r.w===192&&r.h===224);
   if(drive){drive.x+=24;drive.w=144;}
  }
  // Ground-only woven runner aligned to the actual interior garage door.
  // No new furniture collision, saved object, or change to the doorway.
  if(villa){
   const bay=house.floors.find(f=>f.garageBay);
   const main=house.floors.find(f=>f!==bay&&bay&&Math.abs(f.y+f.h-bay.y)<1);
   const door=main&&house.doors.find(d=>d.kind==='door'&&Math.abs(d.y-bay.y)<1&&d.w>d.h&&d.x>=main.x&&d.x+d.w<=bay.x+bay.w);
   if(door){
    const w=Math.min(32,door.w-4),x=Math.round(door.x+(door.w-w)/2),end=door.y-3;
    let start=Math.max(main.y+12,end-132);
    // Respect authored or user-edited fixture footprints; never cover an appliance.
    for(const b of [...house.walls,...house.furniture]){
     if(b.kind==='rug'||b.kind==='fence'||b.destroyed||b.x>=x+w||b.x+b.w<=x||b.y>=end||b.y+b.h<=start)continue;
     start=Math.max(start,b.y+b.h+5);
    }
    if(end-start>=40)house.garageRunner={kind:'rug',x,y:start,w,h:end-start,rugPattern:2};
   }
  }
  house.hearth=chooseHearth(house);
  const villaBoard=villa?chooseBoard(house,true):null;
  house.board=villaBoard||chooseBoard(house,false);
  if(villaBoard)house.furniture.push(boardRug(villaBoard));
  const {x,y}=house.hearth;
  const hearth={id:'homestead:fireplace',kind:'floo-hearth',x:x-24,y:y-36,w:48,h:37,solid:false};
  house.furniture.push(hearth);
  house.hearth={...house.hearth,get destroyed(){return !!hearth.destroyed;}};
  houses.set(design,house);
 }
 return house;
}

export function wildHomesteadAt(design,x,y,padding=0){
 if(!design?.wildLands||design.activeRoom||Math.abs(x-WILD_HOMESTEAD.x)>size+padding||Math.abs(y-WILD_HOMESTEAD.y)>size+padding)return false;
 const home=wildHomestead(design);
 return !!home&&[home.floors,home.paths,home.pools].some(shapes=>shapes.some(r=>contains(r,x,y,padding)));
}

export function wildHomesteadPoolAt(design,x,y){
 if(frontierHome(design))return false;
 if(!design?.wildLands||design.activeRoom||Math.abs(x-WILD_HOMESTEAD.x)>size||Math.abs(y-WILD_HOMESTEAD.y)>size)return false;
 return wildHomestead(design)?.pools.some(r=>contains(r,x,y))||false;
}

export function wildHomesteadYardAt(design,x,y,padding=0){
 const localX=x-WILD_HOMESTEAD.x+size,localY=y-WILD_HOMESTEAD.y+size;
 return design?.wildLands&&!design.activeRoom&&localX>288-padding&&localX<1312+padding&&localY>112-padding&&localY<1520+padding;
}

export function onHomesteadProperty(design,{x,y}){
 return wildHomesteadYardAt(design,x,y)||wildHomesteadAt(design,x,y);
}

export function wildHomesteadBackyardAt(design,x,y){
 // The Garden Villa's fenced north garden ends at the rear wall (layout y=480).
 return y<WILD_HOMESTEAD.y-size+480&&wildHomesteadYardAt(design,x,y);
}

export function wildHomesteadHearth(design){return wildHomestead(design)?.hearth||HOMESTEAD_HEARTH;}
export function wildHomesteadBoardTable(design){return design&&!design.activeRoom?wildHomestead(design)?.board||null:null;}

export function snapshotWildHomestead(design){
 const home=wildHomestead(design);if(!home)return undefined;
 const records={};
 for(const collection of collections){
  const keys=collection==='vehicles'?vehicleState:applianceState;
  for(const asset of home[collection]){
   const state=Object.fromEntries(keys.filter(key=>Object.hasOwn(asset,key)).map(key=>[key,asset[key]]));
   if(Object.keys(state).length)records[asset.id]=state;
  }
 }
 return records;
}

export function restoreWildHomestead(design,records){
 if(!records||typeof records!=='object')return;
 const home=wildHomestead(design);if(!home)return;
 for(const collection of collections){
  const keys=collection==='vehicles'?vehicleState:applianceState;
  for(const asset of home[collection]){
   const state=records[asset.id];if(!state||typeof state!=='object')continue;
   for(const key of keys)if(Object.hasOwn(state,key))asset[key]=structuredClone(state[key]);
  }
 }
}
