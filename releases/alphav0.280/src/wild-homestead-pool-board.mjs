import {wildHomestead,wildHomesteadBackyardAt,frontierHome} from './wild-homestead-layout.mjs';

const placements=new WeakMap();

export function wildHomesteadDivingBoard(design){
 if(frontierHome(design))return null;
 if(!design?.wildLands||design.activeRoom)return null;
 if(placements.has(design))return placements.get(design);
 const home=wildHomestead(design);
 const pool=home?.pools.find(p=>p.w>=124&&p.h>=60&&wildHomesteadBackyardAt(design,p.x+p.w/2,p.y+p.h/2));
 let board=null;
 if(pool){
  const baseX=pool.x-18,tipX=pool.x+Math.min(59,Math.floor(pool.w*.38));
  const halfWidth=8,height=14;
  const fixtures=[...home.walls,...home.doors,...home.furniture,...home.floors];
  const mid=Math.round(pool.y+pool.h*.52);
  const y=[mid,mid-22,mid+22,mid-42,mid+42].find(y=>y>pool.y+22&&y<pool.y+pool.h-22&&
   !fixtures.some(f=>f.kind!=='rug'&&f.x<pool.x&&f.x+f.w>baseX-20&&f.y<y+halfWidth+8&&f.y+f.h>y-halfWidth-8));
  if(y!==undefined)board={id:`${pool.id}:springboard`,kind:'pool-springboard',baseX,tipX,y,halfWidth,height,pool};
 }
 placements.set(design,board);
 return board;
}
