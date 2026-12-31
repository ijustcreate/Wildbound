// Fixed authored dens, with each skeletal group containing exactly two
// actors. Distinct living, arachnid and undead pockets share no spawn cells.
export const BURROW_DEN_ROOMS=Object.freeze([
 {left:1,right:5,y:3},{left:7,right:10,y:3},{left:13,right:16,y:3},{left:19,right:22,y:3},
 {left:1,right:5,y:8},{left:7,right:10,y:8},{left:13,right:16,y:8},{left:19,right:22,y:8}
].map(Object.freeze));
const PAIR=['skeleton','skeleton'],MAGES=['skeleton','skeleton_wizard'];
export const BURROW_DEN_WAVES=Object.freeze([
 ['slime','spider','ghost','bat',PAIR,'slime'],
 ['bat','spider','ghost','imp',PAIR,PAIR,'slime'],
 ['golem','spider','ghost',MAGES,PAIR,'bat','slime','imp'],
 ['golem',MAGES,'spider',MAGES,PAIR,'ghost','imp',['zombie','zombie']],
 ['golem',MAGES,PAIR,MAGES,PAIR,'spider',['zombie','zombie'],['imp','ghost']]
].map(row=>Object.freeze(row.map(v=>Object.freeze(Array.isArray(v)?[...v]:[v])))));
export const BURROW_MAX_FOES=16;
export const BURROW_GROUNDED=new Set(['slime','skeleton','skeleton_wizard','zombie','golem']);
export function burrowTimeBonus(wave,levelTime){
 const par=65+wave*9;return {par,points:Math.max(0,Math.floor((par-Math.max(0,levelTime))/5))*25};
}
export function buildBurrowDens(grid,wave){
 const dens=[],spawns=[];
 for(const [index,ids] of BURROW_DEN_WAVES[wave-1].entries()){
  const room=BURROW_DEN_ROOMS[index],{left,right,y}=room,cx=Math.floor((left+right)/2),large=ids.includes('golem');
  grid.clearHorizontalTunnel(left,right,y);
  if(large||ids.some(id=>['bat','spider','imp','ghost'].includes(id)))grid.clearHorizontalTunnel(left,right,y-1);
  dens.push({index,left,right,y,kind:large?'golem':ids[0]});
  const x0=ids.length===1?cx:Math.max(left,cx-1);
  ids.forEach((id,i)=>spawns.push({id,x:x0+i*2,y,den:index,large:id==='golem'}));
 }
 return {dens,spawns};
}
export function burrowGolemWall(grid,e,target){
 if(e.id!=='golem'||e.gy<2||target.gy!==e.gy||Math.abs(target.gx-e.gx)!==2)return null;
 const sign=Math.sign(target.gx-e.gx),x=e.gx+sign,y=e.gy;
 // No stone crushing, no blind excavation. Exactly one intervening column,
 // two dirt cells, and room on either side. The player may retreat after
 // the warning, but the commitment still applies only to this wall.
 if(!grid.isEmpty(e.gx,y-1)||!grid.isDirt(x,y)||!grid.isDirt(x,y-1)||!grid.isEmpty(x+sign,y))return null;
 if(grid.isEmpty(e.gx,y+1)||grid.isEmpty(x+sign,y+1))return null;
 return {x,y,dir:sign<0?1:3};
}
export function validBurrowBreach(grid,e,b){
 if(!b||!Number.isFinite(b.t)||!Number.isInteger(b.x)||!Number.isInteger(b.y)||![1,3].includes(b.dir)||b.y!==e.gy||b.x!==e.gx+(b.dir===1?-1:1))return false;
 const target={gx:b.x+(b.dir===1?-1:1),gy:b.y};return !!burrowGolemWall(grid,e,target);
}
