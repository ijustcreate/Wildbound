// Original board-level detail; neither cosmetic track nor bug placement changes
// the actual lane traffic/hazard model. Bug spawn RNG is independent of the
// saved effect/score RNG and the persisted bug schema remains unchanged.
const W=338,TILE=17;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function crossingBugs(seed,stage){
 const r=random((Number(seed)||0)^Math.imul(stage,0x9e3779b1));
 // One approachable first insect remains near the player. The other
 // bank visitors form uneven groups/gaps instead of a standing formation.
 const rows=[10,10,10,5,5,5,2,1],bugs=[];
 for(let id=0;id<rows.length;id++){
  const row=rows[id];let x=id===0?195+Math.round(r()*4)-2:20+Math.round(r()*(W-40));
  for(let tries=0;id&&tries<32&&bugs.some(b=>b.row===row&&Math.abs(x-b.x)<32);tries++)x=20+Math.round(r()*(W-40));
  bugs.push({id,x,row,kind:id%3,phase:r()*Math.PI*2,caught:false});
 }
 return bugs;
}
export function crossingBugPosition(b,time){
 const phase=b.phase,v=.85+(b.id%4)*.21,ax=b.id===0?3:5+(b.id*3)%9,ay=b.id===0?1.6:1.8+(b.id%3)*.75;
 const drift=Math.sin(time*v+phase)*ax+Math.sin(time*(v*.57)+phase*1.8)*(b.id===0?0:2.3);
 return {x:clamp(b.x+drift,8,W-8),y:b.row*TILE+TILE/2-3+Math.sin(time*(1.55+b.id*.13)+phase)*ay};
}
// A constant-speed lane lets us reconstruct the latest quarter-second of tire
// contact directly, without particle allocation or accumulating an old track.
export function crossingTireTracks(o,car,screenX,y){
 if(o.kind!=='cart'||car?.id==='hover-car')return [];
 const d=o.speed>0?1:-1,back=d>0?screenX:screenX+o.len,span=Math.max(5,Math.min(18,Math.round(Math.abs(o.speed)*.24))),long=['rv','maple-sundae','diesel-truck'].includes(car?.id),offset=long?5:4,segments=[];
 for(let i=0;i<3;i++){
  const start=Math.round(span*i/3),end=Math.round(span*(i+1)/3),w=Math.max(1,end-start),x=d>0?back-end:back+start;
  for(const dy of [-offset,offset])segments.push({x:Math.round(x),y:y+8+dy,w,h:1,alpha:[.20,.11,.05][i]});
 }
 return segments;
}
