import {wildLandsRiverDistance} from './wild-lands-geography.mjs';
import {drawMinnows} from './maple-wildlife.mjs';
import {paintWildFootbridge} from './wild-footbridge-art.mjs';
import {X,Y,unit,bridge,creekDistance,creekSurface as surface} from './maple-court.mjs';
import {waterRunsAt} from './wild-lands-art.mjs';
import {drawWildWater} from './wild-water-art.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {forestHash} from './forest-landscape.mjs';
import {MAPLE_NORTH_RIVER,MAPLE_RIVER_BRIDGE,mapleRiverSurface} from './maple-north-river.mjs';

const tiles=new Map();
function tileAt(x,y){
 const id=x+','+y;
 if(tiles.has(id))return tiles.get(id);
 let tile=null;
 const d=creekDistance(x+16,y+16);
 if(d<7*unit+24){
  const runs=d<5*unit-24?{wet:[[x,y,32,32]],shallow:[],shore:[]}:waterRunsAt(x,y,surface);
  const wet=new Path2D(),shallow=new Path2D();
  for(const r of runs.wet)wet.rect(...r);
  for(const r of runs.shallow)shallow.rect(...r);
  tile={wet,shallow,shore:runs.shore};
 }
 tiles.set(id,tile);
 return tile;
}
export function drawCourtCreek(c,bounds,g,mini){
 const left=Math.max(X(129),bounds.left-48),right=Math.min(X(320),bounds.right+48);
 const top=Math.max(Y(110),bounds.top-48),bottom=Math.min(Y(400),bounds.bottom+48);
 if(right<=left||bottom<=top)return;
 const wet=new Path2D(),freshShallows=new Path2D(),freshBanks=[],props=[];
 for(let y=Math.floor(top/32)*32;y<bottom;y+=32)for(let x=Math.floor(left/32)*32;x<right;x+=32){
  const tile=tileAt(x,y);if(!tile)continue;
  wet.addPath(tile.wet);freshShallows.addPath(tile.shallow);
  if(!tile.shore.length)continue;
  freshBanks.push(tile.shore);
  const n=forestHash(x,y);
  if(n>.21&&Math.abs(y-Y(bridge[1]))>105){
   const [px,py]=tile.shore[Math.floor(tile.shore.length/2)];
   props.push({x:px,y:py,rootY:py,size:36+n*24,kind:n>.59?'forest_cattail_tuft':'forest_moss_rock_scatter'});
  }
 }
 c.save();
 const clip=new Path2D();
 clip.rect(left,top,right-left,bottom-top);
 const [x,y,w,h]=bridge;
 c.clip(clip);

 if(mini){c.fillStyle='#577f78';c.fill(wet);}
 else{
  drawWildWater(c,g,{left,top,width:right-left,height:bottom-top},{wet,inland:wet,freshShallows,freshBanks,coastalBanks:[]})?.();
  c.save();c.clip(wet);
  drawMinnows(c,bounds,g.time||0);
  c.restore();
  for(const p of props)drawForestAsset(c,p,g.time,g);
 }
 paintWildFootbridge(c,{x:X(x),y:Y(y)+10,w:w*unit,h:h*unit});
 // Dark iron straps and recessed brass nails mark the joists at each end.
 for(const side of [-1,1]){
  const u=X(x)+side*(w*unit/2-24),v=Y(y)-h*unit/2+6;
  c.fillStyle='#493832';c.fillRect(u-5,v,10,h*unit-13);
  c.fillStyle='#626059';c.fillRect(u-3,v,6,h*unit-14);
  c.fillStyle='#bda579';c.fillRect(u-3,v,1,h*unit-14);
  for(let k=5;k<h*unit-16;k+=20){
   c.fillStyle='#343137';c.fillRect(u-2,v+k,4,4);
   c.fillStyle='#edc786';c.fillRect(u-2,v+k,3,2);
  }
 }
 c.restore();
}
const northTiles=new Map();
function northWaterTile(x,y){
 const id=x+','+y;
 if(northTiles.has(id))return northTiles.get(id);
 // Center distance is 1-Lipschitz; no two-pixel shore samples required on a dry tile beyond the possible bank.
 if(wildLandsRiverDistance(x+16,y+16)>200){northTiles.set(id,null);return null;}
 const runs=waterRunsAt(x,y,mapleRiverSurface),wet=new Path2D(),shallow=new Path2D();
 if(!runs.wet.length){northTiles.set(id,null);return null;}
 for(const r of runs.wet)wet.rect(...r);
 for(const r of runs.shallow)shallow.rect(...r);
 const tile={wet,shallow,shore:runs.shore};northTiles.set(id,tile);return tile;
}
export function drawNorthRiver(c,bounds,g,mini){
 const b=MAPLE_NORTH_RIVER,left=Math.max(b.left,bounds.left-32),top=Math.max(b.top,bounds.top-32),right=Math.min(b.right,bounds.right+32),bottom=Math.min(b.bottom,bounds.bottom+32);
 if(right<=left||bottom<=top)return;
 const wet=new Path2D(),freshShallows=new Path2D(),freshBanks=[],props=[];let hasWater=false;
 for(let y=Math.floor(top/32)*32;y<bottom;y+=32)for(let x=Math.floor(left/32)*32;x<right;x+=32){
  const tile=northWaterTile(x,y);if(!tile)continue;hasWater=true;wet.addPath(tile.wet);freshShallows.addPath(tile.shallow);
  if(tile.shore.length){freshBanks.push(tile.shore);const n=forestHash(x,y);
   const [px,py]=tile.shore[Math.floor(tile.shore.length/2)],bridge=MAPLE_RIVER_BRIDGE;
   if(n>.6&&Math.abs(px-bridge.x)>bridge.w/2+18)props.push({x:px,y:py,rootY:py,size:25+n*20,kind:'forest_cattail_tuft'});
  }
 }
 c.save();if(mini){c.fillStyle='#577f78';c.fill(wet);}else if(hasWater){
  drawWildWater(c,g,{left,top,width:right-left,height:bottom-top},{wet,inland:wet,freshShallows,freshBanks,coastalBanks:[]})?.();
  for(const p of props)drawForestAsset(c,p,g.time,g);
 }
 paintWildFootbridge(c,MAPLE_RIVER_BRIDGE);c.restore();
}
