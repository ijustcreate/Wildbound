import {nearestTrainTrack} from './train-track.mjs';
import {railSpanBroken} from './railway-bridge-support.mjs';
import {exposedRailSample} from './northern-rail-layout.mjs';
import {stationHardscapeHeightAt} from './railway-station.mjs';
import {HOGSMEADE_BUILDINGS,inHogsmeadeBuilding} from './hogsmeade-layout.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';

const surface=t=>!!(t?.design?.wildLands&&!t.design.activeRoom&&!t.activeTwilightReality);
// These are real wooden floors in the outdoor world (not separate rooms).
// They must neither develop ice holes nor become wet from a neighbouring cell.
export const wildIceIndoorFloorAt=(t,x,y)=>surface(t)&&
 HOGSMEADE_BUILDINGS.some(site=>inHogsmeadeBuilding(site,x,y));
// A small immutable route-cell index avoids even invoking nearest-track search
// for the great majority of lake points far from actual railway geometry.
const railCells=new WeakMap(),RAIL_BUCKET=192;
function nearRailCell(route,x,y,width){
 let entry=railCells.get(route);
 if(!entry||entry.width!==width){
  const cells=new Set();
  for(let i=1;i<route.points.length;i++){
   const a=route.points[i-1],b=route.points[i];
   for(let by=Math.floor((Math.min(a.y,b.y)-width)/RAIL_BUCKET);by<=Math.floor((Math.max(a.y,b.y)+width)/RAIL_BUCKET);by++)
    for(let bx=Math.floor((Math.min(a.x,b.x)-width)/RAIL_BUCKET);bx<=Math.floor((Math.max(a.x,b.x)+width)/RAIL_BUCKET);bx++)cells.add(bx+':'+by);
  }
  entry={width,cells};railCells.set(route,entry);
 }
 return entry.cells.has(Math.floor(x/RAIL_BUCKET)+':'+Math.floor(y/RAIL_BUCKET));
}
export function wildIceRailAt(t,x,y){
 if(!surface(t))return false;
 const d=t.design,width=(d.gauge||24)/2+17;
 for(const route of [t.route,...(t.otherRoutes||[])]){
  if(!route||!nearRailCell(route,x,y,width))continue;
  const q=nearestTrainTrack(route,x,y);
  if(q.distance<width&&exposedRailSample(route,q)&&!railSpanBroken(d,route,q.s))return true;
 }
 return false;
}
export const wildIceOverheadAt=(t,x,y)=>surface(t)&&
 (stationHardscapeHeightAt(t.design,x,y)>0||wildIceRailAt(t,x,y));
export const wildIceSurfaceProtectedAt=(t,x,y)=>surface(t)&&
 (wildIceIndoorFloorAt(t,x,y)||wildIceOverheadAt(t,x,y)||wildLandsPathAt(x,y));
