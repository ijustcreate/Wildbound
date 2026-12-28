// One pixel of gentle separation only on a rear piece's visible pixels.
// Ground, tile outlines, and empty sky never enter the accumulated silhouette.
const scratch=()=>document.createElement('canvas').getContext('2d');
export function chessOverlapCandidates(cart,wizard,teams){
  const bounds=[];
  const marked=new Set(), fronts=new Set();
  for(const unit of cart){
    if(unit.spectator||unit.clip||unit.fall||unit.square==null)continue;
    const team=wizard?teams[unit.piece===unit.piece.toUpperCase()?'w':'b']:null;
    const basic=!wizard||team.regular;
    const r=basic?10:24,top=basic?22:58;
    const box={unit,l:unit.x-r,r:unit.x+r,t:unit.y-top-(unit.hop||0),b:unit.y+5};
    for(const rear of bounds){
      if(box.l>rear.r+1||box.r<rear.l-1||box.t>rear.b+1||box.b<rear.t-1)continue;
      marked.add(rear.unit);marked.add(unit);fronts.add(unit);
    }
    bounds.push(box);
  }
  return {marked,fronts};
}
export function beginChessOverlap(state,cart,wizard){
  const d=state.boardDensity,w=state.canvas.width,h=state.canvas.height;
  const o=state.chessOverlap??={mask:scratch(),actor:scratch(),edge:scratch()};
  const size=96*d;
  for(const [c,x,y] of [[o.mask,w,h],[o.actor,size,size],[o.edge,size,size]]){
    if(c.canvas.width!==x||c.canvas.height!==y){c.canvas.width=x;c.canvas.height=y;}
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';
    c.clearRect(0,0,x,y);c.imageSmoothingEnabled=false;
  }
  Object.assign(o,chessOverlapCandidates(cart,wizard,state.teams));
  Object.assign(o,{d,mx:(w/d-392)/2,my:(h/d-270)/2,size});
  return o;
}
export function paintChessOverlap(c,o,unit,paint){
  if(!o.marked.has(unit))return;
  const {actor,edge,mask,d,mx,my,size}=o;
  const x=Math.round(unit.x)-48,y=Math.round(unit.y)-64;
  const dx=Math.round((x+mx)*d),dy=Math.round((y+my)*d);
  actor.setTransform(1,0,0,1,0,0);actor.clearRect(0,0,size,size);actor.setTransform(d,0,0,d,0,0);
  paint(actor,48,64);
  if(o.fronts.has(unit)){
  edge.globalCompositeOperation='source-over';edge.clearRect(0,0,size,size);
  // Dilate the front silhouette by exactly one native logical pixel.
  for(const [ox,oy] of [[-d,0],[d,0],[0,-d],[0,d]])edge.drawImage(actor.canvas,ox,oy);
  edge.globalCompositeOperation='destination-out';edge.drawImage(actor.canvas,0,0);
  edge.globalCompositeOperation='destination-in';edge.drawImage(mask.canvas,-dx,-dy);
  edge.globalCompositeOperation='source-in';edge.fillStyle='rgba(232,220,190,.68)';edge.fillRect(0,0,size,size);
  edge.globalCompositeOperation='source-over';
  c.drawImage(edge.canvas,x,y,96,96);
  }
  mask.drawImage(actor.canvas,dx,dy);
}
