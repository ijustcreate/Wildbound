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
export const BURROW_MAX_ROCKS=8;
export const BURROW_GROUNDED=new Set(['slime','skeleton','skeleton_wizard','zombie','golem']);
export function burrowTimeBonus(wave,levelTime){
 const par=65+wave*9;return {par,points:Math.max(0,Math.floor((par-Math.max(0,levelTime))/5))*25};
}
// Real earth contact: floor or a vertical earth/rock side. Painted backing
// and ladder rungs are not collision surfaces; ceilings do not support slime.
export function burrowSlimeContact(grid,x,y,preferred=0){
 if(!grid.isEmpty(x,y))return null;
 const wall=d=>d===0?!grid.isEmpty(x,y+1):d===1?!grid.isEmpty(x-1,y):d===3?!grid.isEmpty(x+1,y):false;
 return [preferred,0,1,3].find(wall)??null;
}
export function buildBurrowDens(grid,wave){
 const dens=[],spawns=[];
 const authored=BURROW_DEN_WAVES[wave-1];
 // Carve every den first: later room/tunnel junctions may change support.
 for(const [index,ids] of authored.entries()){
  const room=BURROW_DEN_ROOMS[index],{left,right,y}=room,large=ids.includes('golem');
  grid.clearHorizontalTunnel(left,right,y);
  if(large||ids.some(id=>['bat','spider','imp','ghost'].includes(id)))grid.clearHorizontalTunnel(left,right,y-1);
  dens.push({index,left,right,y,kind:large?'golem':ids[0]});
 }
 const occupied=new Set();
 for(const [index,ids] of authored.entries()){
  const {left,right,y}=dens[index],cx=Math.floor((left+right)/2),x0=ids.length===1?cx:Math.max(left,cx-1);
  for(const [i,id] of ids.entries()){
   const ideal=x0+i*2,grounded=BURROW_GROUNDED.has(id),fits=(x,yy)=>grid.isEmpty(x,yy)&&!occupied.has(x+','+yy)&&(!grounded||!grid.isEmpty(x,yy+1))&&(id!=='golem'||grid.isEmpty(x,yy-1));
   const cells=[];for(let xx=left;xx<=right;xx++)if(fits(xx,y))cells.push(xx);
   cells.sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal)||a-b);
   let x=cells[0]??ideal,yy=y;
   if(!fits(x,yy))while(yy<grid.height-1&&grid.isEmpty(x,yy+1))yy++;
   occupied.add(x+','+yy);spawns.push({id,x,y:yy,den:index,large:id==='golem'});
  }
 }
 return {dens,spawns};
}
// A genuinely single-column barrier between the golem and a nearby open
// tunnel. Detection works to either side, up to three Manhattan cells,
// including a player one row above/below the golem's feet.
function breachGeometry(grid,e,x,y,dir){
 if(e.id!=='golem'||y<2||y!==e.gy||![1,3].includes(dir)||x!==e.gx+(dir===1?-1:1))return false;
 const sign=dir===1?-1:1;
 return grid.isEmpty(e.gx,y)&&grid.isEmpty(e.gx,y-1)&&!grid.isEmpty(e.gx,y+1)&&grid.isDirt(x,y)&&grid.isDirt(x,y-1)&&grid.isEmpty(x+sign,y);
}
export function burrowGolemWall(grid,e,target){
 if(!target||!Number.isInteger(target.gx)||!Number.isInteger(target.gy))return null;
 const dx=target.gx-e.gx,dy=target.gy-e.gy;if(Math.abs(dx)<2||Math.abs(dx)+Math.abs(dy)>3||Math.abs(dy)>1)return null;
 const sign=Math.sign(dx),x=e.gx+sign,y=e.gy,dir=sign<0?1:3;
 if(!breachGeometry(grid,e,x,y,dir))return null;
 // The far side must be one contiguous, open tunnel, not another wall.
 for(let col=x+sign;sign>0?col<=target.gx:col>=target.gx;col+=sign)if(!grid.isEmpty(col,y))return null;
 if(dy&&!grid.isEmpty(target.gx,target.gy))return null;
 return {x,y,dir};
}
export function validBurrowBreach(grid,e,b){
 return !!b&&Number.isFinite(b.t)&&Number.isInteger(b.x)&&Number.isInteger(b.y)&&breachGeometry(grid,e,b.x,b.y,b.dir);
}
// Rocks remain safely supported until a player removes the one earth cell
// under them. The authored den lane below is open and contains real enemies.
export function buildBurrowRockfalls(grid,dens,wave){
 const stones=[],used=new Set(),max=Math.min(BURROW_MAX_ROCKS,[4,5,6,6,7][wave-1]||4);
 const offer=(x,y,landingY=null)=>{
  if(stones.length>=max||used.has(x)||x===11||y<1||y>=grid.height-2||!grid.isDirt(x,y)||!grid.isDirt(x,y+1))return false;
  if(landingY!==null&&!grid.isEmpty(x,landingY))return false;
  grid.placeRock(x,y);used.add(x);stones.push({x,y,landingY});return true;
 };
 const order=dens.slice((wave-1)%dens.length).concat(dens.slice(0,(wave-1)%dens.length));
 for(const den of order){
  const cx=Math.floor((den.left+den.right)/2),cols=[cx-1,cx+1,den.left+1,den.right-1,cx];
  for(const x of cols){if(x<den.left||x>den.right||!grid.isEmpty(x,den.y))continue;
   let top=den.y;while(top>1&&grid.isEmpty(x,top-1))top--;
   if(offer(x,top-2,top))break;
  }
 }
 // Keep a few ordinary buried stones only if safely supported. They never
 // auto-drop at wave start merely because a nearby den was authored open.
 for(const [x,y] of [[7,2+wave%2],[15,3],[21,5],[3,6],[6,1],[18,7],[9,6],[22,6]])offer(x,y);
 return stones;
}
