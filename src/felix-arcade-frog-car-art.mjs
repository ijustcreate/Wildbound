// Actual Wildbound parked road-car art, reduced to the exact 16px lane.
// Native side views 16 / 48 from the current 64-heading original road atlas.
// The chassis occupies the existing collision length; wheel poses never turn.
import {RALLY_CARS} from './felix-arcade-rally-car-art.mjs';
import {NATIVE_CROSSING_CAR_PIXELS} from './felix-arcade-frog-native-road-cars.mjs';
export const CROSSING_CARS=Object.freeze([...RALLY_CARS.map(c=>({id:c.id,color:c.color,width:c.native.w,length:c.native.h})),{id:'diesel-truck',color:'#6ba0a1',width:100,length:220}].map(Object.freeze));
const decoded=new Map(),sprites=new Map();
const modelIndex=o=>((o.carIndex%14)+14)%14;
function nativeFrame(i,d){const k=i*2+(d<0?1:0);let frame=decoded.get(k);if(frame)return frame;
 const [w,h,palette,packed]=NATIVE_CROSSING_CAR_PIXELS[i][d<0?1:0];
 frame={w,h,palette,data:Uint8Array.from(atob(packed),s=>s.charCodeAt(0))};decoded.set(k,frame);return frame;}
function paintCrossingCar(c,o,screenX,y){
 const l=Math.max(1,Math.round(o.len)),d=o.speed>0?1:-1,px=Math.round(screenX),cy=Math.round(y),frame=nativeFrame(modelIndex(o),d);
 // Keep original side projection and baseline. Taller native box vehicles
 // are fitted only to the shared 16px lane, while horizontal area always
 // spans the physical obstacle. A pixel's source sample is fixed, not phase-driven.
 const h=Math.max(1,Math.min(16,Math.round(l*frame.h/frame.w))),top=16-h;
 for(let v=0;v<h;v++){
  const sy=Math.min(frame.h-1,Math.floor((v+.5)*frame.h/h));let k=-1,start=0;
  const flush=(u)=>{if(k<0||frame.palette[k].endsWith('00'))return;c.fillStyle=frame.palette[k];c.fillRect(px+start,cy+top+v,u-start,1);};
  for(let u=0;u<l;u++){const sx=Math.min(frame.w-1,Math.floor((u+.5)*frame.w/l));const ink=frame.data[sy*frame.w+sx];if(ink!==k){flush(u);start=u;k=ink;}}
  flush(l);
 }
}
export function drawCrossingCar(c,o,screenX,y,time){
 const l=Math.max(1,Math.round(o.len)),index=modelIndex(o),d=o.speed>0?1:-1,key=index+':'+l+':'+d;
 let tile=sprites.get(key);
 if(!tile&&typeof c.drawImage==='function'&&typeof OffscreenCanvas==='function'){
  tile=new OffscreenCanvas(l,16);paintCrossingCar(tile.getContext('2d'),o,0,0);
  if(sprites.size>=128)sprites.delete(sprites.keys().next().value);sprites.set(key,tile);
 }
 if(tile&&typeof c.drawImage==='function')c.drawImage(tile,Math.round(screenX),Math.round(y));
 else paintCrossingCar(c,o,screenX,y);
 // The semi alone has an independent exhaust puff, not a rotating tire texture.
 if(CROSSING_CARS[index]?.id==='diesel-truck')for(let i=1;i<=3;i++){
  const phase=(time*3+i*.31)%1;c.globalAlpha=(1-phase)*.22;c.fillStyle='#a9afa9';c.fillRect(Math.round((d>0?screenX:screenX+l)-d*(5+i*5+phase*8)),Math.round(y)+8-Math.round(phase*3),2+Math.floor(phase*3),2);c.globalAlpha=1;
 }
}
