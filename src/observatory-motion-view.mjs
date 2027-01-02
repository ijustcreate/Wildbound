// DeviceOrientation uses intrinsic Z-X'-Y'' rotations in earth east/north/up.
// Follow the rear camera normal, not the phone's top edge: a vertical phone
// looking north is altitude 0, a rear camera tipped toward the zenith is +90.
const DEG=Math.PI/180;
const wrap=a=>((a%360)+360)%360;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const shortestAngle=(from,to)=>((to-from+540)%360)-180;
export function deviceSkyOrientation(event,screenAngle=0,lastAz=0) {
  if(!Number.isFinite(event?.beta)||!Number.isFinite(event?.gamma))return null;
  const compass=Number.isFinite(event.webkitCompassHeading)&&event.webkitCompassHeading>=0&&
    (!Number.isFinite(event.webkitCompassAccuracy)||event.webkitCompassAccuracy>=0);
  const absolute=compass||!!event.absolute||event.type==='deviceorientationabsolute';
  const alpha=compass?wrap(-event.webkitCompassHeading):event.alpha;
  if(!Number.isFinite(alpha))return null;
  const a=alpha*DEG,b=event.beta*DEG,g=event.gamma*DEG;
  const cA=Math.cos(a),sA=Math.sin(a),cB=Math.cos(b),sB=Math.sin(b),cG=Math.cos(g),sG=Math.sin(g);
  const x=[cA*cG-sA*sB*sG,sA*cG+cA*sB*sG,-cB*sG];
  const y=[-sA*cB,cA*cB,sB];
  const z=[cA*sG+sA*sB*cG,sA*sG-cA*sB*cG,cB*cG];
  const forward=z.map(v=>-v),horizontal=Math.hypot(forward[0],forward[1]);
  const az=horizontal>1e-7?wrap(Math.atan2(forward[0],forward[1])/DEG):wrap(lastAz);
  const alt=Math.atan2(forward[2],horizontal)/DEG;
  // The OS reports angle relative to the device's natural portrait axes.
  // Reorient the physical top vector to the *display's* top in landscape.
  const angle=(Number(screenAngle)||0)*DEG;
  const screenUp=x.map((v,i)=>v*Math.sin(angle)+y[i]*Math.cos(angle));
  const bearing=az*DEG,elevation=alt*DEG;
  const right=[Math.cos(bearing),-Math.sin(bearing),0];
  const up=[-Math.sin(bearing)*Math.sin(elevation),-Math.cos(bearing)*Math.sin(elevation),Math.cos(elevation)];
  const roll=-Math.atan2(dot(screenUp,right),dot(screenUp,up))/DEG;
  return {az,alt,roll,absolute,source:compass?'phone compass':absolute?'absolute orientation':'relative orientation',
    accuracy:compass&&Number.isFinite(event.webkitCompassAccuracy)?event.webkitCompassAccuracy:null};
}
export function motionOffsets(sample,aim,force=false) {
  if(!sample)return {az:0,alt:0};
  return {az:!sample.absolute||force?shortestAngle(sample.az,aim.az):0,alt:force?aim.alt-sample.alt:0};
}
export function motionAim(sample,offset={az:0,alt:0}) {
  return {az:wrap(sample.az+offset.az),alt:clamp(sample.alt+offset.alt,0,90),roll:sample.roll};
}
export function smoothMotionAim(current,next,dt) {
  const t=1-Math.exp(-Math.max(.001,dt)*15);
  return {az:wrap(current.az+shortestAngle(current.az,next.az)*t),
    alt:current.alt+(next.alt-current.alt)*t,roll:current.roll+shortestAngle(current.roll,next.roll)*t};
}
