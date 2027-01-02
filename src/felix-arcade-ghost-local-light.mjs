// A few bounded, reusable light stamps for the native 10px garden cells.
// Illumination is applied to actual nearby path and hedge materials, before
// sprites. The raised leaf lip is separately lit through its own silhouette.
export const GHOST_LIGHT_RADIUS=22,GHOST_LIGHT_Y=20;
const WIDE=GHOST_LIGHT_RADIUS*2+1,HIGH=GHOST_LIGHT_Y*2+1;
const PALETTES=Object.freeze({'#e34651':'#ff7580','#f0a4ca':'#ffc6e2','#75dce6':'#9bf3f6','#efad67':'#ffd38e'});
const weak='#b5d6ff',flash='#f0f4e5';
export function ghostLocalLightColor(profile,mode,flashing=false){
 if(mode==='return'||mode==='pen')return null;
 return mode==='frightened'?(flashing?flash:weak):PALETTES[profile]||'#d7d7be';
}
const bands=Object.freeze([.95,.88,.77,.62,.44,.27,.13,.04]);
export function ghostLocalLightAlpha(dx,dy){
 const distance=Math.hypot(dx/GHOST_LIGHT_RADIUS,dy/GHOST_LIGHT_Y);return distance>=1?0:bands[Math.min(bands.length-1,Math.floor(distance*bands.length))];
}
function cellAt(maze,geo,x,y){
 const cx=Math.floor((x-geo.OX)/geo.T),cy=Math.floor((y-geo.OY)/geo.T);
 return cx<0||cx>=geo.W||cy<0||cy>=geo.H?-1:cy*geo.W+cx;
}
function clearRay(maze,geo,sx,sy,tx,ty,target){
 const span=Math.hypot(tx-sx,ty-sy),steps=Math.max(1,Math.ceil(span/2));
 for(let j=1;j<steps;j++){const q=j/steps,k=cellAt(maze,geo,sx+(tx-sx)*q,sy+(ty-sy)*q);if(k>=0&&k!==target&&maze.cells[k]==='#')return false;}
 return true;
}
export function ghostLocalLightCells(maze,geo,x,y){
 const paths=[],walls=[],{W,H,T,OX,OY}=geo;
 const loX=Math.max(0,Math.floor((x-GHOST_LIGHT_RADIUS-OX)/T)),hiX=Math.min(W-1,Math.floor((x+GHOST_LIGHT_RADIUS-OX)/T));
 const loY=Math.max(0,Math.floor((y-GHOST_LIGHT_Y-OY)/T)),hiY=Math.min(H-1,Math.floor((y+GHOST_LIGHT_Y-OY)/T));
 for(let cy=loY;cy<=hiY;cy++)for(let cx=loX;cx<=hiX;cx++){
  const xx=OX+cx*T,yy=OY+cy*T,id=cy*W+cx;
  if(!ghostLocalLightAlpha(Math.max(0,Math.abs(x-xx-T/2)-T/2),Math.max(0,Math.abs(y-yy-T/2)-T/2)))continue;
  const tx=xx+T/2,ty=yy+T/2;
  if(!clearRay(maze,geo,x,y,tx,ty,id))continue;
  (maze.cells[id]==='#'?walls:paths).push({id,x:xx,y:yy});
 }
 return {paths,walls};
}
export function prepareGhostGardenLights(maze,geo,lights){
 const result=[];
 for(const source of lights){
  if(!source.color)continue;
  const xs=[source.x],left=geo.OX,right=left+geo.W*geo.T;
  // Both mouths of the actual wrap tunnel receive the same moving light.
  // Side copies are clipped to the board, never to the score/HUD.
  if(source.x-left<GHOST_LIGHT_RADIUS)xs.push(source.x+geo.W*geo.T);
  if(right-source.x<GHOST_LIGHT_RADIUS)xs.push(source.x-geo.W*geo.T);
  for(const x of xs)result.push({...source,x,...ghostLocalLightCells(maze,geo,x,source.y)});
 }
 return result;
}
const stamps=new Map();
function stamp(color){
 if(stamps.has(color))return stamps.get(color);
 const result=typeof OffscreenCanvas==='function'?new OffscreenCanvas(WIDE,HIGH):globalThis.document?.createElement?.('canvas');
 if(!result)return null;result.width=WIDE;result.height=HIGH;const pen=result.getContext('2d');if(!pen)return null;
 const m=color.match(/^#([0-9a-f]{6})$/i),v=m?parseInt(m[1],16):0xffffff;
 const rgb=[(v>>16)&255,(v>>8)&255,v&255],im=pen.createImageData(WIDE,HIGH);
 for(let y=0;y<HIGH;y++)for(let x=0;x<WIDE;x++){const a=ghostLocalLightAlpha(x-GHOST_LIGHT_RADIUS,y-GHOST_LIGHT_Y),i=(y*WIDE+x)*4;im.data[i]=rgb[0];im.data[i+1]=rgb[1];im.data[i+2]=rgb[2];im.data[i+3]=Math.round(a*255);}
 pen.putImageData(im,0,0);if(stamps.size>=8)stamps.delete(stamps.keys().next().value);stamps.set(color,result);return result;
}
function paintStamp(c,light,alpha,blend){
 const img=stamp(light.color),old=c.globalAlpha;c.globalAlpha=old*alpha*(light.strength??1);c.globalCompositeOperation=blend;
 if(img){c.imageSmoothingEnabled=false;c.drawImage(img,Math.round(light.x)-GHOST_LIGHT_RADIUS,Math.round(light.y)-GHOST_LIGHT_Y);}
 else{
  // Same stepped radial alpha for non-DOM test/fallback contexts.
  c.fillStyle=light.color;
  for(let y=-GHOST_LIGHT_Y;y<=GHOST_LIGHT_Y;y++)for(let x=-GHOST_LIGHT_RADIUS;x<=GHOST_LIGHT_RADIUS;x++){
   const a=ghostLocalLightAlpha(x,y);if(!a)continue;c.globalAlpha=old*alpha*(light.strength??1)*a;c.fillRect(Math.round(light.x+x),Math.round(light.y+y),1,1);
  }
 }
 c.globalAlpha=old;
}
function clipCells(c,cells,tile){c.beginPath();for(const q of cells)c.rect(q.x,q.y,tile,tile);c.clip();}
export function drawGhostGardenTerrainLights(c,lights,geo){
 for(const light of lights){
  if(light.paths.length){c.save();clipCells(c,light.paths,geo.T);paintStamp(c,light,.21,'screen');c.restore();}
  if(light.walls.length){
   // Light reflects more strongly off bright foliage than dull soil. The
   // translucent tint preserves the original leaf planes/cluster texture.
   c.save();clipCells(c,light.walls,geo.T);paintStamp(c,light,.54,'source-over');c.restore();
  }
 }
}
function capMask(c,cap,shift=0){
 const {xx,yy,T,seed,leftConnected,rightConnected}=cap,l=leftConnected?0:1,z=rightConnected?T:T-1,a=2+seed%2,b=T-4-seed%2;
 c.rect(xx,yy,T,4);c.rect(xx+l,yy-2,z-l,3);
 c.rect(xx+l+(leftConnected?0:1),yy-3,z-l-(leftConnected?0:1)-(rightConnected?0:1),2);
 c.rect(xx+a,yy-3+shift,3,2);c.rect(xx+b,yy-2-shift,3,2);
}
const capIndices=new WeakMap();
export function drawGhostGardenCapLights(c,lights,caps,active,geo){
 let byCell=capIndices.get(caps);if(!byCell){byCell=new Map(caps.map(cap=>[cap.y*geo.W+cap.x,cap]));capIndices.set(caps,byCell);}
 const shifts=new Map(active.map(a=>[a.cap,a.shift]));
 for(const light of lights){
  const nearby=light.walls.map(q=>byCell.get(q.id)).filter(Boolean);if(!nearby.length)continue;
  c.save();c.beginPath();for(const cap of nearby)capMask(c,cap,shifts.get(cap)||0);c.clip();paintStamp(c,light,.54,'source-over');c.restore();
 }
}
