import {HOLLOWDEEP_BOUNDS} from './hollowdeep-gallery.mjs';
import {paintHollowdeepCell} from './hollowdeep-contour-art.mjs';
export const CAVE_DETAIL_SIZE=512,CAVE_GRID_SIDE=20;
const kinds=['cave_void','cave_floor','water','shallow','other'];
export function caveTerrainCode(kind){return kind==='cave_void'||!kind?0:kind==='cave_floor'?1:kind==='water'?2:kind==='shallow'?3:4;}
export function caveChunkGrid(x,y,kindAt){
 const gx=Math.floor(x/32),gy=Math.floor(y/32),grid=new Uint8Array(CAVE_GRID_SIDE*CAVE_GRID_SIDE);
 for(let y=0;y<CAVE_GRID_SIDE;y++)for(let x=0;x<CAVE_GRID_SIDE;x++)grid[y*CAVE_GRID_SIDE+x]=caveTerrainCode(kindAt(gx+x-2,gy+y-2));return grid;
}
export function advanceCaveDetailChunk(c,x,y,grid,index=0,deadline=Infinity){
 const gx=Math.floor(x/32),gy=Math.floor(y/32),kindAt=(a,b)=>kinds[grid[(b-gy+2)*CAVE_GRID_SIDE+a-gx+2]]??'cave_void',openAt=(a,b)=>kindAt(a,b)!=='cave_void';
 const b=HOLLOWDEEP_BOUNDS;c.imageSmoothingEnabled=false;if(!index){c.fillStyle='#101923';c.fillRect(0,0,256,256);}
 c.save();c.scale(.5,.5);for(;index<256;index++){
  const ix=index%16,iy=Math.floor(index/16),wx=x+ix*32,wy=y+iy*32;
  if(!(wx+32<b.left-64||wx>b.right+64||wy+32<b.top-64||wy>b.bottom+64)){
   const tx=gx+ix,ty=gy+iy,lx=ix*32,ly=iy*32;
   c.save();c.beginPath();c.rect(lx,ly,32,32);c.clip();paintHollowdeepCell(c,lx,ly,tx,ty,kindAt(tx,ty),openAt,kindAt);c.restore();
  }
  if((globalThis.performance?.now?.()??Date.now())>deadline){index++;break;}
 }c.restore();return index;
}
export function paintCaveDetailChunk(c,x,y,grid){advanceCaveDetailChunk(c,x,y,grid);}
