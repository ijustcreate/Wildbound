import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildboundRallyGame,RALLY_TRACKS,rallyPoint,RALLY_CARS} from '../src/felix-arcade-rally.mjs';
import {RALLY_BOOST_ZONES,rallyBoostSide,rallySweptGate,rallyBoostZone} from '../src/felix-arcade-rally-contact-gates.mjs';
import {nearestSample,normalizeAngle} from '../src/felix-arcade-rally-geometry.mjs';
function setup(trackIndex,carId,pos,{speed=11,side=0,gate=1,lap=0,reverse=false,gatePlane=false,time=7,lastLap=0}={}){
 const g=createWildboundRallyGame({seed:42});g.selectCar(carId);g.selectTrack(trackIndex);g.start();const d=g.exportSave(),t=RALLY_TRACKS[trackIndex],q=rallyPoint(t,pos);if(gatePlane){const line=rallyPoint(t,0),signed=pos>t.totalLength/2?pos-t.totalLength:pos;Object.assign(q,{x:line.x+Math.cos(line.angle)*signed,y:line.y+Math.sin(line.angle)*signed,normalX:line.normalX,normalY:line.normalY,angle:line.angle});}
 d.countdown=0;d.time=time;const f=reverse?-1:1;
 Object.assign(d.player,{x:q.x+q.normalX*side,y:q.y+q.normalY*side,heading:q.angle+Math.PI/2,vx:Math.cos(q.angle)*speed*f,vy:Math.sin(q.angle)*speed*f,speed,hint:q.index,lastDistance:(pos+t.totalLength)%t.totalLength,progress:lap*t.totalLength+pos,nextGate:gate,laps:lap,earnedGate:lap*4+gate-1,lastLap});
 d.rivals.forEach((r,i)=>{const dist=t.totalLength*(.3+i*.09),a=rallyPoint(t,dist);Object.assign(r,{x:a.x,y:a.y,hint:a.index,lastDistance:dist,progress:dist,heading:a.angle+Math.PI/2})});
 assert(g.importSave(d));g.setPaused(false);return g;
}
function advance(g,n,input={fire:true}){for(let i=0;i<n;i++)g.update(1/60,input);}
test('each of ten visible pad strips boosts a slow RV and compact car, including footprint overlap edge, without repeated triggers',()=>{
 for(const [i,t] of RALLY_TRACKS.entries())for(const [index,z] of RALLY_BOOST_ZONES[t.id].entries())for(const profile of ['rv','court-car-0']){
  const p=(z.from+z.to)/2*t.totalLength,g=setup(i,profile,p,{speed:11});
  advance(g,1);assert(g.getState().boost>1,profile+' '+t.id);assert(g.getState().speed>35);assert.equal(g.getState().padBoosts,1);
  const s=g.exportSave(),h=createWildboundRallyGame();assert(h.importSave(s));h.setPaused(false);advance(h,10);assert.equal(h.getState().padBoosts,1);
  const edge=setup(i,profile,p,{speed:11,side:rallyBoostSide(index)*(t.width*.46)});advance(edge,1);assert.equal(edge.getState().padBoosts,1,'edge '+profile+' '+t.id);
  const wrong=setup(i,profile,p,{speed:11,side:-rallyBoostSide(index)*t.width*.24});advance(wrong,1);assert.equal(wrong.getState().padBoosts,0,'empty lane '+profile+' '+t.id);
 }
});
test('reverse or far-off-pad driving does not activate boost',()=>{
 const t=RALLY_TRACKS[0],z=RALLY_BOOST_ZONES[t.id][0],p=(z.from+z.to)/2*t.totalLength;
 const reverse=setup(0,'rv',p,{speed:22,reverse:true});advance(reverse,3,{secondary:true});assert.equal(reverse.getState().padBoosts,0);
 const q=rallyPoint(t,p),pos={x:q.x+q.normalX*(t.width*.5+18),y:q.y+q.normalY*(t.width*.5+18),radius:10};assert.equal(rallyBoostZone(t,nearestSample(t,pos,q.index,14),pos),-1);
});
test('all five actual near-edge forward checkerboard crossings award exactly one lap, missing checkpoint is allowed but reverse cannot',()=>{
 for(const [i,t] of RALLY_TRACKS.entries())for(const side of [-1,1]){
  const g=setup(i,'court-car-0',t.totalLength-2,{speed:150,side:side*(t.width*.5+7),gate:4,gatePlane:true});
  advance(g,4);assert.equal(g.getState().lap,1,t.id+' near-edge');assert.equal(g.getState().checkpoint,1);assert.equal(g.getState().gatePasses,1);
  let saved=g.exportSave();assert.equal(saved.player.laps,1);const h=createWildboundRallyGame();assert(h.importSave(saved));assert.equal(h.getState().lap,1);
  const bad=setup(i,'court-car-0',t.totalLength-2,{speed:145,gate:3,gatePlane:true});advance(bad,4);assert.equal(bad.getState().lap,1);assert.equal(bad.getState().checkpoint,1);assert.equal(bad.getState().gateMisses,0);
  const reverse=setup(i,'court-car-0',2,{speed:55,gate:4,reverse:true,gatePlane:true});advance(reverse,7,{secondary:true});assert.equal(reverse.getState().lap,0);
 }
});
test('wrong branch and teleport cannot earn physical gate, reverse reopens last checkpoint with no lap',()=>{
 const t=RALLY_TRACKS[3],q=rallyPoint(t,t.totalLength*.5),b=rallyPoint(t,t.totalLength*.5-2),a=rallyPoint(t,t.totalLength*.5+2);
 const fake={sample:t.samples[(q.index+Math.floor(t.samples.length/2))%t.samples.length]};
 assert.equal(rallySweptGate(t,2,b,a,fake,fake,1/60,150,10,rallyPoint),0);
 assert.equal(rallySweptGate(t,2,rallyPoint(t,t.totalLength*.5-70),rallyPoint(t,t.totalLength*.5+70),nearestSample(t,b),nearestSample(t,a),1/60,150,10,rallyPoint),0);
 const g=setup(3,'court-car-0',t.totalLength*.5+2,{speed:55,gate:3,reverse:true});advance(g,7,{secondary:true});assert.equal(g.getState().checkpoint,2);assert.equal(g.getState().gateReopens,1);assert.equal(g.getState().lap,0);
});
export function driveGateRally(g,profile,limit=60*180){
 const car=RALLY_CARS.find(c=>c.id===profile);for(let i=0;i<limit&&g.getState().mode==='playing';i++){
  const {player:p,track:t}=g.snapshot(),s=t.samples[p.hint],aim=rallyPoint(t,s.distance+24+p.speed*.23),err=normalizeAngle(Math.atan2(aim.y-p.y,aim.x-p.x)+Math.PI/2-p.heading),bend=Math.abs(normalizeAngle(aim.angle-s.angle)),target=car.stats.speed*(1-bend*.67),brake=p.speed>target+12||Math.abs(err)>1&&p.speed>70;
  g.update(1/60,{x:Math.max(-1,Math.min(1,err*2.5)),fire:!brake,secondary:brake});
 }
 return g.getState();
}
test('all five courses finish through real controls for compact and RV, ordered three-lap count',()=>{
 for(let i=0;i<RALLY_TRACKS.length;i++)for(const profile of ['rv','court-car-0']){
  const g=createWildboundRallyGame({seed:42});g.selectCar(profile);g.selectTrack(i);g.start();const s=driveGateRally(g,profile);
  assert.equal(s.lap,3,JSON.stringify({track:i,profile,s}));assert.equal(s.gatePasses,12);assert(s.padBoosts>=1);assert(s.finishTime>0);
 }
});

test('generous verge crossing on each course credits the next ordered gate and finish',()=>{
 for(const [i,t] of RALLY_TRACKS.entries()) for(const gate of [1,2,3,4]) {
  const gdist=gate===4?0:t.totalLength*gate/4,q=rallyPoint(t,gdist);
  const tx=Math.cos(q.angle),ty=Math.sin(q.angle),side=t.width*.77;
  const at=offset=>({x:q.x+q.normalX*side+tx*offset,y:q.y+q.normalY*side+ty*offset});
  const a=at(-2),b=at(2),near1=nearestSample(t,a,q.index,24),near2=nearestSample(t,b,q.index,24);
  assert.equal(rallySweptGate(t,gate,a,b,near1,near2,1/60,160,8,rallyPoint),1,t.id+' CP'+gate);
  const g=setup(i,'court-car-0',t.totalLength-2,{speed:145,side:t.width*.74,gate:4,gatePlane:true});
  advance(g,4);assert.equal(g.getState().lap,1,t.id+' forgiving finish');
 }
});

test('five-second minimum applies to initial and repeated laps; a forward 7s recross counts without intermediate gates',()=>{
 for(const [i,t] of RALLY_TRACKS.entries()){
  const make=(time,lastLap=0,lap=0,reverse=false)=>setup(i,'court-car-0',reverse?2:t.totalLength-2,{speed:145,gate:1,lap,time,lastLap,reverse,gatePlane:true});
  for(const [time,lastLap,lap,expected] of [[3,0,0,0],[7,0,0,1],[9,7,1,1],[14,7,1,2]]){
   const g=make(time,lastLap,lap);advance(g,5);assert.equal(g.getState().lap,expected,t.id+' at '+time);
  }
  const g=make(14,7,1,true);advance(g,5,{secondary:true});assert.equal(g.getState().lap,1);
 }
});
