import {REDWOOD_HEIGHTS,redwoodBridgeThresholds} from './redwood-layout.mjs';
import {preserveDiagnosticLighting} from './ao-lighting-view.mjs';

// Logical world coordinates remain on the real footprint. Projected light
// moves to the platform's actual vertical plane, independently of jumping.
export const redwoodLanternLift=p=>!p?.redwoodFall&&!p?.room&&!p?.trainRide&&!p?.pirateRide&&REDWOOD_HEIGHTS[p?.redwoodTier]||0;
export function redwoodElevatedLight(p,light,room){
 const lift=room?0:redwoodLanternLift(p);if(!light||!lift)return light;
 return {...light,height:(light.height??30)+lift,groundLift:lift,redwoodTier:p.redwoodTier};
}
export function drawRedwoodRaisedPool(c,support,renderer,frame){
 if(!renderer?.worldLights||!frame?.sources?.some(s=>s.redwoodTier===support.tier))return;
 const z=REDWOOD_HEIGHTS[support.tier];
 c.save();c.beginPath();
 if(support.a){
  const {a,b,width,length}=support,dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
  const [start,end]=redwoodBridgeThresholds(support),edge=width-3;
  const at=(t,side)=>[a.x+dx*t*length-dy*edge*side,a.y+dy*t*length+dx*edge*side-z];
  for(const [i,p] of [at(start,-1),at(end,-1),at(end,1),at(start,1)].entries())i?c.lineTo(...p):c.moveTo(...p);
  c.closePath();
 }else c.ellipse(support.x,support.y-z,support.rx*.94,support.ry*.94,0,0,Math.PI*2);
 c.clip();
 preserveDiagnosticLighting(c,()=>renderer.worldLights.drawGround(c,frame,s=>s.redwoodTier===support.tier));
 c.restore();
}
