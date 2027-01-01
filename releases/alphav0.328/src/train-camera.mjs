// Rail camera is presentation-only. Use the actual occupied service and
// carriage's track tangent, not the avatar's facing, walking or requested throttle.
import {railServiceOfRide} from './railway-service-id.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=n=>{const t=clamp(n,0,1);return t*t*(3-2*t);};
function riders(t,players,groups){
 return players.flatMap(p=>{
  if(!p.trainRide||p.room||!Number.isFinite(p.x+p.y))return [];
  const service=railServiceOfRide(t,p.trainRide),state=t.railServiceState&&t.railService!==service?t.railServiceState[service]:t;
  const car=groups?.[t.railServiceState?service:'A']?.[p.trainRide.car];
  if(!state||state.derailed||!car||!Number.isFinite(car.a+state.speed))return [];
  const lift=p.trainVisualLift??(20+(car.z||0));
  return [{p,car,state,lift:Number.isFinite(lift)?lift:0}];
 });
}
function extent(players,rail){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const p of players){
  const r=rail.find(q=>q.p===p),y=p.y-(r?.lift||0);
  left=Math.min(left,p.x-13);right=Math.max(right,p.x+13);
  top=Math.min(top,y-40-(p.jumpHeight||0));bottom=Math.max(bottom,y+7);
 }
 return {left,right,top,bottom};
}
function axis(value,half,lo,hi,pad){
 const min=hi-half+pad,max=lo+half-pad;
 if(min<=max)return clamp(value,min,max);
 // In a crowded group prioritize fitting everyone over cosmetic padding.
 return hi-lo<=2*half?clamp(value,hi-half,lo+half):(lo+hi)/2;
}
export function constrainTrainCamera(camera,players,frame,groups,t){
 if(!frame||!players.length||!Number.isFinite(camera.zoom)||camera.zoom<=0)return camera;
 const rail=riders(t,players,groups);if(!rail.length)return camera;
 const {left,right,top,bottom}=extent(players,rail),z=camera.zoom;
 // Dynamic split is a polygon. Its safe inscribed square is centered at the
 // pane centroid, not at the bounding box center. Keep the sprite inside it.
 const dx=(frame.offsetX||0)/z,dy=(frame.offsetY||0)/z;
 const w=frame.w,h=frame.h,pad=Math.min(24,Math.min(w,h)*.1)/z;
 camera.x=axis(camera.x-dx,w/(2*z),left,right,pad)+dx;
 camera.y=axis(camera.y-dy,h/(2*z),top,bottom,pad)+dy;
 return camera;
}
export function trainCameraTarget(t,players,target,w,h,groups,{minZoom=.62}={}){
 if(!t||t.wildLandsOverview||!players?.length||!target||!(target.zoom>0)||!Number.isFinite(w+h)||w<=0||h<=0)return null;
 const rail=riders(t,players,groups);if(!rail.length)return null;
 let amount=0,leadX=0,leadY=0;
 const speeds=rail.map(({state,car})=>{
  const speed=Math.abs(state.speed),max=clamp(t.design?.maxSpeed||170,80,240);
  const strength=smooth((speed-3)/Math.max(1,max-3));
  amount=Math.max(amount,strength);return {strength,dx:Math.cos(car.a)*Math.sign(state.speed),dy:Math.sin(car.a)*Math.sign(state.speed)};
 });
 // A maximum 29% scale reduction. Never force a camera already zoomed out
 // for a group to zoom IN, or override the caller's existing minimum.
 const floor=Math.min(target.zoom,Math.max(minZoom,target.zoom*.71));
 const zoom=target.zoom-(target.zoom-floor)*amount;
 for(const {strength,dx,dy} of speeds){
  const cap=Math.min(w*.22/(zoom*Math.max(.001,Math.abs(dx))),h*.22/(zoom*Math.max(.001,Math.abs(dy))));
  leadX+=dx*cap*strength;leadY+=dy*cap*strength;
 }
 const frame={w,h,offsetX:0,offsetY:0};
 return constrainTrainCamera({x:target.x+leadX/players.length,y:target.y+leadY/players.length,zoom,railCamera:true,railFrame:frame},players,frame,groups,t);
}
