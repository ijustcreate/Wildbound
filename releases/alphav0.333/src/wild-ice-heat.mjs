import {equipmentIceHeatRadius} from './equipment-ice-heat.mjs';
import {clearShot} from './navigation.mjs';
import {submergedEquipment} from './swim-equipment.mjs';
import {ICE_CELL as CELL,ICE_REFREEZE_SECONDS,ICE_BREAK_HITS,makeIceField,thermalIceAt,beginIceSample,heatIceCell,heatIceProp,strikeIceOpening,iceStrikeCue,openIce,markIceStress,finishIceSample,iceRenderPatches,iceHeatEligible} from './ice-thermal.mjs';

// The procedural snow/ice raster is immutable. The sparse shared field is
// disposable surface state, not a saved terrain mutation.
export const WILD_ICE_REFREEZE_SECONDS=ICE_REFREEZE_SECONDS;
export const WILD_ICE_BREAK_HITS=ICE_BREAK_HITS;
const fields=new WeakMap();
const meltKinds=new Set(['ice_rock','ice_spire','snow_drift']);
const isSurface=t=>!!(t?.design?.wildLands&&!t.design.activeRoom&&!t.activeTwilightReality);
function field(t,create=false){
 let f=fields.get(t);
 if(f&&f.source!==t.design){fields.delete(t);f=null;}
 if(!f&&create){f=makeIceField(t.design);fields.set(t,f);}
 return f;
}
export function wildIceMeltDepthAt(t,x,y){
 if(!isSurface(t))return null;
 return thermalIceAt(field(t),x,y)?.depth??null;
}
export function wildIceMeltAt(t,x,y){return !!wildIceMeltDepthAt(t,x,y);}
export function hitWildIce(t,x,y,depth='water',depthAt,notify=null,below=false){
 if(!isSurface(t)||wildIceMeltAt(t,x,y))return false;
 const f=field(t,true),broken=strikeIceOpening(f,x,y,t.time,depth,depthAt);notify?.(iceStrikeCue(f,x,y,t.time,broken,below));return broken;
}
// Ceiling and surface impacts share the same 32 x 32 connected opening.
// Only deep water supports the submerged strike.
export function hitWildIceCeiling(t,x,y,depthAt,notify=null){
 if(!isSurface(t)||wildIceMeltAt(t,x,y)||depthAt(x,y)!=='water')return false;
 return hitWildIce(t,x,y,'water',depthAt,notify,true);
}
// Vehicle footprints are sampled by the same native ice predicate as heat/jumps.
// No immutable terrain mutation and no artificial repeated foot hits.
export function loadWildIce(t,cells,depthAt,hits=null){
 if(!isSurface(t))return 0;const f=field(t,true);let count=0;
 for(const {tx,ty} of cells){const x=(tx+.5)*CELL,y=(ty+.5)*CELL,depth=depthAt(t,x,y);if(!depth)continue;
  if(hits!=null)markIceStress(f,tx,ty,t.time,depth,hits);
  else if(openIce(f,tx,ty,t.time,depth))count++;
 }return count;
}
export function wildIceRenderPatches(t,bounds){
 return isSurface(t)?iceRenderPatches(field(t),t.time,bounds):[];
}
export function wildIceHasMeltedProps(t){return isSurface(t)&&!!field(t)?.props.size;}
export function wildIcePropMelted(t,p){return isSurface(t)&&meltKinds.has(p?.kind)&&!!field(t)?.props.has(p.id);}
export function holdWildIceProp(t,p){
 // Contact uses the same sustained heat path as ambient held equipment. A
 // single strike cannot instantly thaw a solid ice prop.
 if(!isSurface(t)||p?._biome!=='ice'||!meltKinds.has(p.kind)||p.depleted||p.falling)return false;
 field(t,true);return true;
}
export function tickWildIceHeat(g,t,sampleTile,propsNear){
 if(!isSurface(t))return;
 const now=t.time,f=field(t,true);
 if(!beginIceSample(f,now))return;
 const actors=[...(g.players||[]),...(g.enemies||[])].filter(iceHeatEligible);
 const warm=actors.filter(p=>!submergedEquipment(p)).map(p=>[p,equipmentIceHeatRadius(p)]).filter(([,r])=>r>0);
 // At most eight sparse fine-cell neighbourhood samples/second per heat holder. Share the
 // union of heat coverage, and never scan immutable world terrain.
 for(const [p,r] of warm){
  for(let ty=Math.floor((p.y-r)/CELL);ty<=Math.floor((p.y+r)/CELL);ty++){
   for(let tx=Math.floor((p.x-r)/CELL);tx<=Math.floor((p.x+r)/CELL);tx++){
    const x=(tx+.5)*CELL,y=(ty+.5)*CELL;
    if(Math.hypot(x-p.x,y-p.y)>r)continue;
    const depth=sampleTile(x,y);if(!['ice','water','shallow'].includes(depth))continue;
    if(!thermalIceAt(f,x,y)&&!clearShot(g,p,{x,y}))continue;
    heatIceCell(f,tx,ty,now,depth==='shallow'?'shallow':'water',Math.max(0,Math.min(1,(22-Math.hypot(x-p.x,y-p.y))/12)));
   }
  }
  for(const prop of propsNear(p,r)){
   if(prop._biome!=='ice'||!meltKinds.has(prop.kind)||prop.depleted||prop.falling)continue;
   const x=prop.x,y=prop.rootY??prop.y,dist=Math.hypot(x-p.x,y-p.y);
   if(dist>r)continue;
   const n=Math.max(0,dist-Math.min(18,(prop.size||32)*.35))/Math.max(1,dist);
   if(!f.props.has(prop.id)&&!clearShot(g,p,{x:p.x+(x-p.x)*n,y:p.y+(y-p.y)*n}))continue;
   if(heatIceProp(f,prop.id,prop,now))delete t.nativeFarView;
  }
 }
 finishIceSample(f,now,v=>(g.players||[]).some(p=>p.hp>0&&!p.room&&p.swimming&&!p.underWildIce&&(p.diveDepth||0)<=.12&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&p.x>=v.x&&p.x<v.x+CELL&&p.y>=v.y&&p.y<v.y+CELL)||(g.enemies||[]).some(a=>a.hp>0&&a.iceEnemyWater?.mode==="swim"&&!a.room&&!a.trainRide&&a.x>=v.x&&a.x<v.x+CELL&&a.y>=v.y&&a.y<v.y+CELL));
 for(const [id,v] of f.props)if(v.until<=now){
  const p=v.prop,clearance=Math.max(12,(p.size||32)*.36)+12;
  if(actors.some(a=>Math.hypot(a.x-p.x,a.y-(p.rootY??p.y))<clearance))v.until=now+.18;
  else{f.props.delete(id);delete t.nativeFarView;}
 }
}

export function drawWildIceMelt(c,t,bounds){
 if(!isSurface(t))return;
 const f=field(t);
 if(!f?.tiles.size)return;
 c.save();
 for(const v of f.tiles.values()){
  const {x,y}=v,remaining=6*(1-v.freezeProgress);
  if(x+CELL<bounds.left||x>bounds.right||y+CELL<bounds.top||y>bounds.bottom)continue;
  // The dynamic overlay is drawn after the static streamed ground, with
  // ice-rim discontinuities only along the outside of adjacent melted cells.
  const north=!wildIceMeltAt(t,x+CELL/2,y-CELL/2),south=!wildIceMeltAt(t,x+CELL/2,y+CELL*1.5);
  const west=!wildIceMeltAt(t,x-CELL/2,y+CELL/2),east=!wildIceMeltAt(t,x+CELL*1.5,y+CELL/2);
  const h=(Math.imul(x,17)^Math.imul(y,53))>>>0;
  const edge=(a,b)=>2.1+Math.sin(a*.23+b*.12)*1.45+Math.sin(a*.08-b*.2)*1.4;
  // Distinct water color on the connected patch, ragged ice edge ONLY
  // where it meets unheated ground. Do not outline every 32px map cell.
  // Four-pixel spans align across the procedural cell boundaries.
  for(let row=0;row<CELL;row+=4){
   let start=0,last=null;
   for(let col=0;col<=CELL;col+=4){
    let tone=null;
    if(col<CELL){
     const wx=x+col+2,wy=y+row+2;
     const dist=Math.min(north?row+2-edge(wx,y):Infinity,south?CELL-row-2-edge(wx,y+CELL):Infinity,
      west?col+2-edge(wy,x):Infinity,east?CELL-col-2-edge(wy,x+CELL):Infinity);
     if(dist>=0){
      const wave=Math.sin(wx*.027+wy*.035)+.5*Math.sin(wx*.09-wy*.04);
      tone=dist<2?'#9bc5d0':dist<5?'#416e85':remaining<.65?'#76a6b8':wave>.25?'#548fa5':'#4c829b';
     }
    }
    if(tone===last)continue;
    if(last){c.fillStyle=last;c.fillRect(x+start,y+row,col-start,4);}
    start=col;last=tone;
   }
  }
  // Quiet flat water glints instead of a rectangular seam around each tile.
  if(h%3===0){c.fillStyle='#82b4c6';c.fillRect(x+4+h%4,y+4+Math.floor((t.time*5+h%13)%6),5,1);}
 }
 c.restore();
}
