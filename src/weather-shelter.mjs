import {onCourt} from './maple-court.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {brinebellBuildings} from './brinebell-layout.mjs';
import {railwayStations,stationHouse} from './railway-station.mjs';
import {stationAssetHouse,stationEntrances} from './station-building.mjs';
import {HOGSMEADE_BUILDINGS} from './hogsmeade-layout.mjs';
import {BAYOU_GOBLIN_HUT as hut} from './bayou-goblin-hut-layout.mjs';
import {houseDoorProgress} from './house-door-motion.mjs';

export const contains=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
export function weatherBounds(camera,w,h){
 const dx=w/(2*camera.zoom),dy=h/(2*camera.zoom);
 return {left:camera.x-dx,top:camera.y-dy,right:camera.x+dx,bottom:camera.y+dy};
}
export function weatherShelters(g,bounds){
 const result=[],near=f=>f.x+f.w+128>bounds.left&&f.x-128<bounds.right&&f.y+f.h+128>bounds.top&&f.y-128<bounds.bottom;
 const collect=(house,floors=house?.floors,apertures=[],lift=36)=>{
  if(!floors?.some(near))return;
  const occupied=(g.players||[]).some(p=>!p.room&&p.hp>0&&floors.some(f=>contains(f,p.x,p.y)));
  for(const f of floors.filter(near)){
   result.push({floor:f,house,apertures,lift,occupied});
  }
 };
 const d=g.trainTest?.design;
 if(!d){collect(g.house);return result;}
 if(d.activeRoom)return result;
 if(d.wildLands){
  collect(wildHomestead(d));
  // Maple Court keeps the homestead but replaces the surrounding Wilds.
  // The hidden station floor otherwise cuts a rectangle out of the dawn
  // light and rain over the road beside the RV.
  if(onCourt(g.trainTest))return result;
  for(const house of brinebellBuildings(d))collect(house,house.floors,house.apertures,house.brinebell?0:36);
  const opening=(x,y,w)=>({x:x-w/2,y:y-4,w,h:8,kind:'door',open:true});
  collect(hut,[hut],[opening(hut.cx,hut.front,hut.doorHalf*2)],54);
  for(const b of HOGSMEADE_BUILDINGS){
   const floor={x:b.x-b.w/2,y:b.y-b.h/2,w:b.w,h:b.h};if(!near(floor))continue;
   const front=floor.y+floor.h,doors=g.trainTest.hogsmeade?.[b.id];
   const slots=[{...opening(b.x,front,36),open:!!(doors?.open||doors?.broken)}];
   if(b.tone!=='shack')for(const side of [-1,1])slots.push({...opening(b.x+side*b.w*.286,front,30),kind:'window'});
   collect(b,[floor],slots,45);
  }
 }
 for(const world of railwayStations(d)){
  const local=stationHouse(world);if(!local.floors.some(near))continue;
  const house=stationAssetHouse(world,local);
  collect(house,local.floors,stationEntrances(world.station).map(e=>({kind:'door',open:true,x:e.x-(e.nx?4:34),y:e.y-(e.nx?34:4),w:e.nx?8:68,h:e.nx?68:8})),55);
 }
 return result;
}
export function clipDryInteriors(c,shelters,bounds){
 for(const {floor:f,occupied} of shelters){
  if(!occupied)continue;
  c.beginPath();c.rect(bounds.left-200,bounds.top-200,bounds.right-bounds.left+400,bounds.bottom-bounds.top+400);
  c.rect(f.x,f.y-22,f.w,f.h+22);c.clip('evenodd');
 }
}
// Resolve at the projected contact. A closed roof is visible farther north than its floor.
export function rainRoofAt(shelters,x,y){
 for(const {floor:f,lift,occupied} of shelters){
  if(!occupied&&contains(f,x,y+lift))return 'roof';
  if(contains(f,x,y))return 'sheltered';
 }
 return null;
}
function rayBox(x,y,dx,dy,r){
 let tmin=-Infinity,tmax=Infinity;
 for(const [o,d,lo,hi] of [[x,dx,r.x,r.x+r.w],[y,dy,r.y,r.y+r.h]]){
  if(Math.abs(d)<.00001){if(o<lo||o>hi)return Infinity;continue;}
  const a=(lo-o)/d,b=(hi-o)/d;
  tmin=Math.max(tmin,Math.min(a,b));tmax=Math.min(tmax,Math.max(a,b));
 }
 return tmax>=Math.max(0,tmin)?Math.max(0,tmin):Infinity;
}
export function daylightBeams(s,angle,time){
 const f=s.floor,dx=-Math.cos(angle),dy=-Math.sin(angle),beams=[];
 const structure=[...(s.house.walls||[]),...(s.house.doors||[]),...(s.apertures||[])];
 for(const slot of structure){
  const glass=slot.kind==='window',door=['door','garage','gate'].includes(slot.kind);
  if(!glass&&!door&&!slot.destroyed)continue;
  const amount=slot.destroyed?1:glass?.65:houseDoorProgress(slot,time);
  if(amount<.025)continue;
  const ax=slot.x+slot.w/2,ay=slot.y+slot.h/2;
  // Receivers must lie on the inner side of an exterior wall facing the sun.
  const sides=[[Math.abs(slot.x-f.x),1,0],[Math.abs(slot.x+slot.w-f.x-f.w),-1,0],
    [Math.abs(slot.y-f.y),0,1],[Math.abs(slot.y+slot.h-f.y-f.h),0,-1]].sort((a,b)=>a[0]-b[0]);
  const [distance,nx,ny]=sides[0];if(distance>12||nx*dx+ny*dy<.12)continue;
  const breadth=(nx?slot.h:slot.w)*(glass?.83:amount),tx=ny?1:0,ty=nx?1:0;
  const fromX=nx===1?slot.x+slot.w:nx===-1?slot.x:ax,fromY=ny===1?slot.y+slot.h:ny===-1?slot.y:ay;
  const blockers=structure.filter(w=>w!==slot&&!w.destroyed&&w.kind!=='window'&&!(w.open&&doorway(w)));
  const reach=glass?92:128;
  for(let left=-breadth/2;left<breadth/2;left+=4){
   const span=Math.min(4,breadth/2-left),x=fromX+tx*left+nx*.5,y=fromY+ty*left+ny*.5;
   const ox=x+tx*span/2,oy=y+ty*span/2;
   let length=reach;
   for(const wall of blockers)length=Math.min(length,rayBox(ox,oy,dx,dy,wall));
   if(length>1)beams.push({x,y,dx,dy,tx,ty,span,length,amount,reach});
  }
 }
 return beams;
}
const doorway=w=>['gate','door','garage'].includes(w.kind);
export function beamExposure(beams,x,y){
 let value=0;
 for(const b of beams){
  const along=b.tx?(y-b.y)/b.dy:(x-b.x)/b.dx;
  if(along<0||along>b.length)continue;
  const across=b.tx?x-b.x-b.dx*along:y-b.y-b.dy*along;
  if(across>=0&&across<=b.span)value=Math.max(value,b.amount*(1-along/b.reach));
 }
 return value;
}

