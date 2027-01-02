export const WALL_SECTION_SIZE=40;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const cols=b=>Math.ceil(b.w/WALL_SECTION_SIZE);
export const rows=b=>Math.ceil(b.h/WALL_SECTION_SIZE);
export const sectionRect=(b,n)=>({x:b.x+(n%cols(b))*WALL_SECTION_SIZE,y:b.y+Math.floor(n/cols(b))*WALL_SECTION_SIZE,
  w:Math.min(WALL_SECTION_SIZE,b.w-(n%cols(b))*WALL_SECTION_SIZE),h:Math.min(WALL_SECTION_SIZE,b.h-Math.floor(n/cols(b))*WALL_SECTION_SIZE)});
const at=sectionRect;
export const rectDistance=(r,x,y)=>Math.hypot(x-clamp(x,r.x,r.x+r.w),y-clamp(y,r.y,r.y+r.h));
export function cells(b,x,y,r){
  const result=[],nx=cols(b),ny=rows(b);
  for(let cy=clamp(Math.floor((y-r-b.y)/WALL_SECTION_SIZE),0,ny-1);cy<=clamp(Math.floor((y+r-b.y)/WALL_SECTION_SIZE),0,ny-1);cy++)
    for(let cx=clamp(Math.floor((x-r-b.x)/WALL_SECTION_SIZE),0,nx-1);cx<=clamp(Math.floor((x+r-b.x)/WALL_SECTION_SIZE),0,nx-1);cx++){
      const n=cy*nx+cx,rect=at(b,n);if(rectDistance(rect,x,y)<=r)result.push({n,rect});
    }
  return result;
}
export function sectionBlocked(b,x,y,r=8){
  if(b.destroyed)return false;
  const dx=x-clamp(x,b.x,b.x+b.w);
  if(!(Math.abs(dx)<r))return false;
  const dy=y-clamp(y,b.y,b.y+b.h);
  if(!(Math.abs(dy)<r))return false;
  if(!b.sectionDamage)return !dx||!dy||Math.hypot(dx,dy)<r;
  return cells(b,x,y,r).some(({n,rect})=>!b.sectionDamage[n]?.broken&&rectDistance(rect,x,y)<r);
}
