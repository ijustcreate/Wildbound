// Contact geometry for actual visible Rally strips and transverse gate bands.
// It does not depend on a sampled nearest distance having crossed the exact
// gate coordinate on the same frame. Physics still supplies continuous motion.
import {wrappedDelta,mod} from './felix-arcade-rally-geometry.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const RALLY_BOOST_ZONES=Object.freeze({
 maple:[{from:.08,to:.114},{from:.51,to:.544}],frost:[{from:.045,to:.078},{from:.46,to:.495}],ember:[{from:.09,to:.123},{from:.86,to:.894}],beach:[{from:.045,to:.078},{from:.46,to:.49}],desert:[{from:.05,to:.095},{from:.82,to:.85}],shadow:[{from:.03,to:.06},{from:.61,to:.64}],sky:[{from:.055,to:.10},{from:.5,to:.54}],
 'mosswood-expedition':[{from:.045,to:.065},{from:.285,to:.305},{from:.52,to:.54},{from:.77,to:.79}],
 'tideline-expedition':[{from:.065,to:.085},{from:.285,to:.305},{from:.51,to:.53},{from:.75,to:.77}],
 'sunstone-expedition':[{from:.055,to:.075},{from:.29,to:.31},{from:.545,to:.565},{from:.79,to:.81}]
});
export const rallyBoostSide=index=>index%2?-1:1;
export function rallyBoostZone(track,near,r){
 const s=near.sample,radius=clamp(Number(r.radius)||8,6,14);
 const lane=(r.x-s.x)*s.normalX+(r.y-s.y)*s.normalY,along=(r.x-s.x)*s.tangentX+(r.y-s.y)*s.tangentY;
 const u=mod(s.distance+along,track.totalLength)/track.totalLength,reach=radius*.7/track.totalLength;
 // Exactly one lane: alternating left/right across consecutive strips.
 // Chassis overlap is allowed, but driving wholly in the empty lane never boosts.
 return (RALLY_BOOST_ZONES[track.id]||[]).findIndex((z,i)=>{
  const side=rallyBoostSide(i),lateral=lane*side,overlap=radius*.65;
  return lateral>=-overlap&&lateral<=track.width*.5+overlap&&u>=z.from-reach&&u<=z.to+reach;
 });
}
// Checkpoints accept the shoulder and a generous adjacent corner-cut corridor.
// Physical crossing remains preferred; a local forward centerline projection
// can recover a curved or oblique pass that missed the finite stripe.
export function rallySweptGate(track,gate,from,to,before,after,dt,speed,radius,pointAt){
 if(!from||!to||!before?.sample||!after?.sample||![from.x,from.y,to.x,to.y,dt,speed].every(Number.isFinite))return 0;
 if(Math.hypot(to.x-from.x,to.y-from.y)>Math.max(12,speed*dt*3+4))return 0; // no teleport/recovery crossing
 const distance=gate===4?0:track.totalLength*gate/4,q=pointAt(track,distance);
 const span=track.width*1.25+20;
 if(Math.abs(wrappedDelta(distance,before.sample.distance,track.totalLength))>span||Math.abs(wrappedDelta(distance,after.sample.distance,track.totalLength))>span)return 0;
 const tx=Math.cos(q.angle),ty=Math.sin(q.angle);
 const a=(from.x-q.x)*tx+(from.y-q.y)*ty,b=(to.x-q.x)*tx+(to.y-q.y)*ty,d=b-a;
 const overlap=clamp(Number(radius)||8,6,14);
 const width=track.width*.86+overlap; // road, verge, and a sensible corner cut
 if(Math.abs(d)>1e-6&&a*b<=0){
  const fraction=clamp(-a/d,0,1),x=from.x+(to.x-from.x)*fraction,y=from.y+(to.y-from.y)*fraction;
  const lane=(x-q.x)*q.normalX+(y-q.y)*q.normalY;
  if(Math.abs(lane)<=width)return Math.sign(d);
 }
 // The nearest sample is discrete and curved corners can cross the course
 // distance without crossing its straight stripe. Recover only a small,
 // continuous motion across the same ordered local gate, close to the road.
 const prev=wrappedDelta(distance,before.sample.distance,track.totalLength);
 const next=wrappedDelta(distance,after.sample.distance,track.totalLength);
 const travel=next-prev;
 const near=(v,s)=>Math.hypot(v.x-s.x,v.y-s.y);
 if(gate!==4&&prev*next<=0&&Math.abs(travel)>1e-6&&Math.abs(travel)<=Math.max(20,speed*dt*4+10)
   &&near(from,before.sample)<=width&&near(to,after.sample)<=width
   &&Math.abs(d)>.06&&Math.sign(d)===Math.sign(travel))return Math.sign(travel);
 return 0;
}
export function rallyTrackProgress(car,track,near,dt,from,before,pointAt,raceTime){
 const d=near.sample.distance,last=car.lastDistance,delta=wrappedDelta(last,d,track.totalLength);
 car.lastDistance=d;
 if(near.distance<=track.width*.5+6&&Math.abs(delta)<=Math.max(26,car.speed*dt*4+9))car.progress+=delta;
 const cross=gate=>rallySweptGate(track,gate,from,car,before,near,dt,car.speed,car.radius,pointAt);
 // Intermediate checkpoints are informational. A real forward finish-line
 // crossing counts after five seconds, whether or not those gates were visited.
 if(cross(4)>0&&Number.isFinite(raceTime)&&raceTime-(car.lastLap||0)>=5){
  car.laps++;car.nextGate=1;car.progress=car.laps*track.totalLength+Math.max(0,wrappedDelta(0,d,track.totalLength));
  car.gatePasses=(car.gatePasses||0)+1;car.lastGateEvent='FINISH';return true;
 }
 // Reverse across the most recently earned checkpoint reopens that gate;
 // a completed lap is not decremented by reversing over its finish stripe.
 if(car.nextGate>1&&cross(car.nextGate-1)<0){
  car.nextGate--;car.gateReopens=(car.gateReopens||0)+1;car.lastGateEvent='REOPEN CP'+car.nextGate;return false;
 }
 if(car.nextGate<4&&cross(car.nextGate)>0){
  const was=car.nextGate,official=car.laps*track.totalLength+(was===4?track.totalLength:track.totalLength*was/4);
  const gateDistance=was===4?0:track.totalLength*was/4;
  car.progress=official+Math.max(0,wrappedDelta(gateDistance,d,track.totalLength));
  car.gatePasses=(car.gatePasses||0)+1;
  car.nextGate++;car.lastGateEvent='CP'+was;return false;
 }
 return false;
}
