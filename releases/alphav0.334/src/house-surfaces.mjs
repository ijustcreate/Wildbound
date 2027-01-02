import {hasKettle} from './house-appliance-state.mjs';
import {houseFurnitureTurn} from './furniture-art.mjs';
import {houseStoveBurners} from './house-furniture-model.mjs';
export function kettlePosition(f){
 const {x,y}=houseStoveBurners(1,1)[0];
 const [u,v]=[[x,y],[1-y,x],[1-x,1-y],[y,1-x]][houseFurnitureTurn(f)];
 return {kind:'kettle',u,v};
}
export const SURFACE_PROPS=['recipe_book','cutting_board','fruit_bowl','kettle','mug','plate','candle','vase','bread_board'];
export const SURFACE_FURNITURE=['table','desk','counter','dresser','bookcase','stove'];
const contains=(r,x,y,pad=0)=>x>=r.x-pad&&x<r.x+r.w+pad&&y>=r.y-pad&&y<r.y+r.h+pad;
export function vegetationBlocked(g,x,y,pad=5){return (g.house?.furniture||[]).some(f=>!f.destroyed&&f.kind!=='rug'&&contains(f,x,y,pad))||(g.house?.floors||[]).some(f=>contains(f,x,y));}
export function houseFloorZones(h){
 if(h.floorZones)return h.floorZones;
 if(h.name!=='The Garden Villa'||h.floorplanVersion!==3)return [];
 return [{x:496,y:496,w:240,h:176,material:'checker'},{x:864,y:496,w:240,h:176,material:'carpet'},{x:864,y:688,w:240,h:256,material:'carpet'}];
}
export function furnishSurface(f){
 if(f.kind==='stove'){
  const props=(f.surfaceItems||[]).filter(item=>item.kind!=='kettle');
  if(hasKettle(f))props.push(kettlePosition(f));
  return props;
 }
 if(f.surfaceItems)return f.surfaceItems;
 if(f.kind==='counter')return [{kind:'cutting_board',u:.5,v:.55},{kind:'fruit_bowl',u:.78,v:.5}];
 if(f.kind==='table')return f.w>=72?[{kind:'recipe_book',u:.3,v:.48},{kind:'fruit_bowl',u:.76,v:.48}]:[{kind:'fruit_bowl',u:.28,v:.45},{kind:'mug',u:.73,v:.55}];
 if(f.kind==='desk'&&houseFurnitureTurn(f)===1)return [{kind:'recipe_book',u:.5,v:.4},{kind:'candle',u:.6,v:.8}];
 if(f.kind==='desk')return [{kind:'recipe_book',u:.4,v:.5},{kind:'candle',u:.8,v:.4}];
 return [];
}
export function surfaceAction(g,p){
 const targets=[];
 for(const f of g.house?.furniture||[])if(!f.destroyed)for(const prop of visibleSurfaceItems(g,f)){
  if(prop.kind!=='candle')continue;
  const x=f.x+f.w*(prop.u??.5),y=f.y+f.h*(prop.v??.5),d=Math.hypot(p.x-x,p.y-y);
  if(d<65)targets.push({f,prop,x,y,d});
 }
 return targets.sort((a,b)=>a.d-b.d)[0]||null;
}
export function visibleSurfaceItems(g,f){
 return furnishSurface(f).filter(prop=>f.kind!=='counter'||!(g.house?.furniture||[]).some(appliance=>!appliance.destroyed&&['sink','stove'].includes(appliance.kind)&&contains(appliance,f.x+f.w*(prop.u??.5),f.y+f.h*(prop.v??.5),4)));
}
export function interactHouseSurface(g,p){
 const target=surfaceAction(g,p);if(!target)return false;const {f,prop}=target;
 f.surfaceItems=structuredClone(furnishSurface(f));const stored=f.surfaceItems.find(q=>q.kind===prop.kind&&q.u===prop.u&&q.v===prop.v);stored.lit=!prop.lit;g.message(stored.lit?'Table candle lit.':'Table candle extinguished.');g.persist?.();
 return true;
}
export {drawHouseSurfaceModel as drawSurfaceProp} from './house-surface-art.mjs';
