// Shared screen-space heading for both visual skins. Positive player yaw points
// the nose right; eye-level bank remains a separate longitudinal roll pose.
export const SKY_MAX_YAW=19*Math.PI/180;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const skyYaw=v=>Number.isFinite(v)?clamp(v,-SKY_MAX_YAW,SKY_MAX_YAW):0;
export const validSkyYaw=v=>v===undefined||Number.isFinite(v)&&Math.abs(v)<=SKY_MAX_YAW+1e-9;
export function easeSkyYaw(previous,steer,dt){const p=skyYaw(previous);return p+(clamp(steer,-1,1)*SKY_MAX_YAW-p)*(1-Math.exp(-dt*15));}
export function skyRotate(x,y,heading){const a=skyYaw(heading),c=Math.cos(a),s=Math.sin(a);return {x:x*c-y*s,y:x*s+y*c};}
export function skyPlayerShot(p,x,y,vx,vy,t=1.4){const offset=skyRotate(x,y,p.yaw),velocity=skyRotate(vx,vy,p.yaw);return {x:p.x+offset.x,y:p.y+offset.y,vx:velocity.x,vy:velocity.y,t};}
export function skyBombVelocity(p,forward){const heading=skyYaw(p.yaw);return {vx:Math.sin(heading)*forward,heading,forward};}
export const skyBombForwardY=b=>(b.forward||0)*Math.cos(skyYaw(b.heading));
// Deterministic smooth lateral flight: starts at the exact authored spawn lane,
// varies by species and individual formation member, never teleports or snaps at a wall.
const DRIFT={scout:[26,1.05],wing:[31,.84],interceptor:[52,1.32],bomber:[22,.68],ace:[57,1.56],elite:[34,.73]};
export function skyEnemyDrift(e,left,right){const [amp,rate]=DRIFT[e.type]||DRIFT.wing,age=Math.max(0,e.age-(e.driftStart||0)),base=clamp(e.base,left,right),phase=(e.dir||1)*.65+(e.uid%5-2)*.31;
 const q=Math.sin(age*rate+phase)*(1-Math.exp(-age*1.65)),reach=q<0?Math.min(amp,base-left):Math.min(amp,right-base);return base+q*reach;}
export const skyEnemyYaw=(prior,vx,dt)=>easeSkyYaw(prior,-clamp(vx/58,-1,1),dt);
