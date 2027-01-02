// Driving is simulation-neutral: target from the actual vehicle's signed speed
// and heading, not the requested input or the driver's facing sprite.
import {expeditionHouseFor} from './expedition-player-layers.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=n=>{const t=clamp(n,0,1);return t*t*(3-2*t);};
const occupied=(v,p)=>v.id===p.vehicleId&&(v.occupiedBy===p.id||v.seats?.[p.vehicleSeat]===p.id||Object.values(v.seats||{}).includes(p.id));
function roadVehicle(g,p){
 if(!p.vehicleId||p.room||p.trainRide||p.pirateRide||p.northernAquarium||p.northernTunnel)return null;
 const v=expeditionHouseFor(g,p)?.vehicles?.find(v=>occupied(v,p))||g.relicHovercars?.find(v=>occupied(v,p));
 if(!v||v.voidSkiff||v.submerging||v.sink>0||!Number.isFinite(v.speed)||!Number.isFinite(v.heading))return null;
 return v;
}

// Bound the camera to the playable world where one exists, retaining group
// visibility when the world and framing constraints can't both be satisfied.
function axis(value,half,lo,hi,first,last,padding){
 const visibleLo=last-half+padding,visibleHi=first+half-padding;
 if(last-first>half*2)return (first+last)/2;
 if(visibleLo>visibleHi)return clamp(value,last-half,first+half);
 if(lo==null||hi==null)return clamp(value,visibleLo,visibleHi);
 const worldLo=lo+half,worldHi=hi-half;
 if(worldLo>worldHi)return clamp((lo+hi)/2,visibleLo,visibleHi);
 const minimum=Math.max(worldLo,visibleLo),maximum=Math.min(worldHi,visibleHi);
 return minimum<=maximum?clamp(value,minimum,maximum):clamp(value,visibleLo,visibleHi);
}

// Return null while walking (the ordinary camera path is completely unchanged).
// A stationary occupied vehicle does return its unshifted target, so stopping
// and reversing never retain the previous heading bias.
export function drivingCameraTarget(g,players,target,w,h,{bounds,minZoom=.25}={}){
 if(!players?.length||!target?.zoom||!Number.isFinite(w+h)||w<=0||h<=0||g.openingBoard||g.liveEditView?.expand||g.trainTest?.wildLandsOverview)return null;
 let count=0,zoomStrength=0,leadX=0,leadY=0;
 const vehicles=[];
 // First choose the final zoom, so the look-ahead is a fraction of the
 // visible frame rather than a fixed world-distance lost when zooming out.
 for(const p of players){
  const v=roadVehicle(g,p);
  if(!v)continue;
  count++;
  const speed=Math.abs(v.speed),fade=smooth((speed-5)/20);
  const strength=smooth((speed-12)/208);
  zoomStrength=Math.max(zoomStrength,strength);
  vehicles.push({v,speed,fade,strength});
 }
 if(!count)return null;
 const floor=Math.min(target.zoom,Math.max(.74,minZoom));
 const zoom=target.zoom-(target.zoom-floor)*zoomStrength;
 // Ease toward the rear 16–20% of the view at driving speed. Short turns
 // and slow parking retain a gentle world-space lead. Use signed velocity
 // and each individual pane's aspect ratio, not sprite facing or screen size.
 for(const {v,speed,fade,strength} of vehicles){
  const dx=Math.sin(v.heading),dy=-Math.cos(v.heading);
  const cap=Math.min(w*.199/(zoom*Math.max(.001,Math.abs(dx))),h*.199/(zoom*Math.max(.001,Math.abs(dy))));
  const lead=Math.min(cap,Math.max(speed*.65,cap*.86*strength))*fade*Math.sign(v.speed);
  leadX+=dx*lead;leadY+=dy*lead;
 }
 // Keep walkers/passengers in a shared view, and opposing drivers cancel
 // rather than drag one another around. Bias is local to this camera group.
 let x=target.x+leadX/players.length,y=target.y+leadY/players.length;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const p of players){left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);}
 const halfW=w/(2*zoom),halfH=h/(2*zoom),padding=Math.min(52,Math.min(halfW,halfH)*.28);
 x=axis(x,halfW,bounds?.left,bounds?.right,left,right,padding);
 y=axis(y,halfH,bounds?.top,bounds?.bottom,top,bottom,padding);
 return {x,y,zoom,roadCamera:true};
}
