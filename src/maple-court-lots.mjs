import {sectionBlocked} from './structure-sections.mjs';
import {makeYard} from './maple-yard-layout.mjs';
import {PARK_SHIFT} from './maple-park-layout.mjs';
// Extents use street-plan coordinates. Openings are measured at ground level.
export function makeLots(X,Y,unit,cottages){
 const parcels=[
  [38,-12,99,51],[176,-50+PARK_SHIFT,232,20+PARK_SHIFT],[193,84,241,135],[197,138,231,178],
  [78,224,113,279],[115,224,141,273],[3,230,46,284],[1,149,28,191]
 ];
 const garages=[[183.5,9.5+PARK_SHIFT,13,19,0],[215,128,16,11,1]];
 return parcels.map(([l,t,r,b],index)=>{
  const home=cottages[index],{nx,ny,x,y}=home.entry;
  const left=X(l),top=Y(t),right=X(r),bottom=Y(b),fences=[];
  const gate={x:nx<0?left:nx>0?right:x,y:ny<0?top:ny>0?bottom:y};
  const bay=garages[index-1];
  const garage=bay?{x:X(bay[0]-bay[2]/2),y:Y(bay[1]-bay[3]/2),w:bay[2]*unit,h:bay[3]*unit,west:!!bay[4],walls:[]}:null;
  const piece=(x,y,w,h,kind='fence')=>({x,y,w,h,kind});
  if(garage){
   const {x:a,y:d,w,h,west,walls}=garage;
   walls.push(piece(a,d,w,10,'wall'));
   if(index===2&&west){
    // Opposite the DeLorean's west vehicle entrance: a pedestrian
    // door opens east directly into the repair family's own yard.
    const start=d+(h-44)/2,end=start+44;
    walls.push(piece(a+w-10,d+10,10,start-d-10,'wall'),piece(a+w-10,end,10,d+h-end,'wall'));
    garage.yardDoor={...piece(a+w-10,start,10,44,'door'),open:true};
   }else walls.push(piece(a+w-10,d+10,10,h-10,'wall'));
   walls.push(west?piece(a,d+h-10,w-10,10,'wall'):piece(a,d+10,10,h-10,'wall'));
  }
  function rail(vertical,fixed,start,end,openings){
   let cursor=start;
   const span=(a,d)=>{
    if(d-a<6)return;
    fences.push(vertical?piece(fixed-3,a,6,d-a):piece(a,fixed-3,d-a,6));
   };
   for(const [at,pad] of openings.sort((a,b)=>a[0]-b[0])){
    span(cursor,at-pad);cursor=Math.max(cursor,at+pad);
   }
   span(cursor,end);
  }
  for(const a of [left,right]){
   const gaps=[];
   if(nx&&a===gate.x)gaps.push([gate.y,52]);
   if(garage?.west&&a===left)gaps.push([Y(128),78]);
   rail(true,a,top,bottom,gaps);
  }
  for(const d of [top,bottom]){
   const gaps=[];
   if(garage&&!garage.west&&d===bottom)gaps.push([garage.x+garage.w/2,garage.w/2]);
   if(ny&&d===gate.y)gaps.push([gate.x,index?52:68]);
   rail(false,d,left,right,gaps);
  }
  // Preserve original damage indices when opening the Park front lawn.
  // Keep the rear fence and upper east run. The lower east and front-right
  // runs were explicitly crossed out in the approved visual markup.
  const visibleFences=index===1?fences.flatMap((f,i)=>{
   if(f.w>f.h&&Math.abs(f.y-bottom+3)<.1&&f.x>gate.x)return [];
   if(f.h>f.w&&Math.abs(f.x-right+3)<.1)return [{...f,h:Math.min(f.h,Y(14.5)-f.y),layoutIndex:i}];
   return [{...f,layoutIndex:i}];
  }):fences;
  // The dotted markup closes the rear side garden along the house front,
  // but leaves the new oak and the entire former front lawn unenclosed.
  // Never recycle the removed south fence's save key (index 4).
  if(index===1)visibleFences.push({...piece(home.right,home.front-3,right-home.right,6),layoutIndex:5});
  return {index,left,top,right,bottom,gate,garage,fences:visibleFences,...makeYard(index,X,Y)};
 });
}
export const contains=(r,x,y,pad=0)=>x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;
// Native yard prop geometry projects the tabletop 10–12px above its ground footprint.
export const yardRaisedHeight=f=>({chair:11,picnic:10,tea:10,desk:10,pingpong:12}[f?.kind]||0);
export function lotBlocked(lot,x,y,r,west=false,elevation=0,clearsFence=false){
 if(x<lot.left-r-5||x>lot.right+r+5||y<lot.top-r-5||y>lot.bottom+r+5)return false;
 const hits=f=>contains(f,x,y,r);
 return (!clearsFence&&lot.fences.some(f=>sectionBlocked(f,x,y,Math.max(.001,r))))||lot.garage?.walls.some(hits)||(lot.fixtures||lot.props).some(f=>!f.destroyed&&(!west||!['bike','bicycle','ball','chalk','scooter','practice_ball'].includes(f.kind))&&(f.prop||f).w>0&&f.kind!=='scooter'&&(!yardRaisedHeight(f)||elevation<yardRaisedHeight(f))&&hits(f));
}
