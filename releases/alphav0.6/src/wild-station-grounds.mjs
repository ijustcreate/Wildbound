import {railwayStations,stationHardscapeHeightAt,stationPoint,stationTicketBooths} from './railway-station.mjs';

const floorFixtures=new Set(['trunks','parcels','luggage_cart','owl_crate','flower_tub','lantern','brazier','steam_vent']);
const grounds=new WeakMap();
const overlaps=(b,x,y,margin)=>x>b.left-margin&&x<b.right+margin&&y>b.top-margin&&y<b.bottom+margin;

function stationFixtureBounds(design){
 const worlds=railwayStations(design);
 let yards=grounds.get(worlds);
 if(yards)return yards;
 const booths=stationTicketBooths(design);
 yards=worlds.map((world,i)=>{
  const fixtures=world.station.props.filter(prop=>floorFixtures.has(prop.kind)).map(prop=>{
   const {x,y}=stationPoint(world,prop),wide=prop.kind==='luggage_cart'?25:17;
   return {left:x-wide,top:y-12,right:x+wide,bottom:y+8};
  });
  const booth=booths[i]?.footprint;
  if(booth)fixtures.push({left:booth.x,top:booth.y,right:booth.x+booth.w,bottom:booth.y+booth.h});
  return {
   fixtures,left:Math.min(...fixtures.map(b=>b.left)),top:Math.min(...fixtures.map(b=>b.top)),
   right:Math.max(...fixtures.map(b=>b.right)),bottom:Math.max(...fixtures.map(b=>b.bottom)),
  };
 });
 grounds.set(worlds,yards);
 return yards;
}

// Use each platform and the actual pavers rather than clearing an entire
// circle. The extra clearance for solid props keeps canopy and roots off the
// working space even when the ground beneath needs only a narrow verge.
export function stationVegetationBlocked(d,x,y,margin=0){
 if(!d?.wildLands||d.activeRoom||!d.wildStops?.length)return false;
 if(stationHardscapeHeightAt(d,x,y,margin)>0)return true;
 return stationFixtureBounds(d).some(yard=>overlaps(yard,x,y,margin)&&yard.fixtures.some(b=>overlaps(b,x,y,margin)));
}
