// Extents use street-plan coordinates. Openings are measured at ground level.
export function makeLots(X,Y,unit,cottages){
 const parcels=[
  [38,-12,99,51],[173,0,233,49],[193,84,241,135],[197,138,231,178],
  [78,224,113,279],[115,224,141,273],[3,230,46,284],[1,144,28,191]
 ];
 const garages=[[181,39,12,16,0],[215,128,16,11,1]];
 const patios=[[57,-3],[213,7],[234,106],[214,174],[103,268],[124,265],[12,278],[14,186]];
 return parcels.map(([l,t,r,b],index)=>{
  const home=cottages[index],{nx,ny,x,y}=home.entry;
  const left=X(l),top=Y(t),right=X(r),bottom=Y(b),fences=[];
  const gate={x:nx<0?left:nx>0?right:x,y:ny<0?top:ny>0?bottom:y};
  const bay=garages[index-1];
  const garage=bay?{x:X(bay[0]-bay[2]/2),y:Y(bay[1]-bay[3]/2),w:bay[2]*unit,h:bay[3]*unit,west:!!bay[4],walls:[]}:null;
  const piece=(x,y,w,h,kind='fence')=>({x,y,w,h,kind});
  if(garage){
   const {x:a,y:d,w,h,west,walls}=garage;
   walls.push(piece(a,d,w,10,'wall'),piece(a+w-10,d+10,10,h-10,'wall'),
    west?piece(a,d+h-10,w-10,10,'wall'):piece(a,d+10,10,h-10,'wall'));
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
   if(ny&&d===gate.y)gaps.push([gate.x,index?52:68]);
   if(garage&&!garage.west&&d===bottom)gaps.push([X(181),84]);
   rail(false,d,left,right,gaps);
  }
  const [u,v]=patios[index],patio={x:X(u),y:Y(v)};
  const table=piece(patio.x-24,patio.y-15,48,30,'table');
  const chairs=[-1,1].map(side=>({...piece(patio.x+side*43-10,patio.y-10,20,20,'chair'),artTurn:side>0?1:3}));
  return {index,left,top,right,bottom,gate,garage,fences,patio,table,chairs};
 });
}
export const contains=(r,x,y,pad=0)=>x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;
export function lotBlocked(lot,x,y,r){
 if(x<lot.left-r-5||x>lot.right+r+5||y<lot.top-r-5||y>lot.bottom+r+5)return false;
 const hits=f=>contains(f,x,y,r);
 return lot.fences.some(hits)||lot.garage?.walls.some(hits)||hits(lot.table)||lot.chairs.some(hits);
}
