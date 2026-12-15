import {paintWildFootbridge} from './wild-footbridge-art.mjs';
import {X,Y,unit,bridge,creekDistance} from './maple-court.mjs';
import {waterRunsAt} from './wild-lands-art.mjs';
import {drawWildWater} from './wild-water-art.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {forestHash} from './forest-landscape.mjs';

const tiles=new Map();
function surface(x,y){
 const d=creekDistance(x,y);
 return d>7*unit?'grass':d>5*unit?'shallow':'water';
}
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
  if(n>.48&&Math.abs(y-Y(bridge[1]))>105){
   const [px,py]=tile.shore[Math.floor(tile.shore.length/2)];
   props.push({x:px,y:py,rootY:py,size:28+n*18,kind:n>.69?'forest_cattail_tuft':'forest_moss_rock_scatter'});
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
  for(const p of props)drawForestAsset(c,p,g.time,g);
 }
 paintWildFootbridge(c,{x:X(x),y:Y(y)+10,w:w*unit,h:h*unit});
 c.restore();
}
