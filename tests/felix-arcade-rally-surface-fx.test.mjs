import test from 'node:test';import assert from 'node:assert/strict';
import {createWildboundRallyGame,RALLY_TRACKS,RALLY_CARS,rallyPoint,rallySurface} from '../src/felix-arcade-rally.mjs';
import {rallyChassis} from '../src/felix-arcade-rally-environment.mjs';
import {nearestSample} from '../src/felix-arcade-rally-geometry.mjs';
import {createRallySurfaceFx,RALLY_SPRAY_LIMIT,drawRallyBoostStreaks} from '../src/felix-arcade-rally-surface-fx.mjs';
import {RALLY_BOOST_ZONES,rallyBoostSide} from '../src/felix-arcade-rally-contact-gates.mjs';
const profile=RALLY_CARS.find(c=>c.id==='court-car-0');
export function setupHazard(kind,canvas=null){
 const g=createWildboundRallyGame({seed:42,canvas});g.selectCar(profile.id);g.selectTrack(0);g.start();const tr=RALLY_TRACKS[0],zone=kind==='water'?{at:.84,span:.018,side:-1}:{at:.43,span:.022,side:1};
 let d=(zone.at-zone.span-.005)*tr.totalLength,side=tr.width*.31*zone.side;
 if(kind==='boost'){const pad=RALLY_BOOST_ZONES[tr.id][0];d=(pad.from+pad.to)/2*tr.totalLength;side=rallyBoostSide(0)*tr.width*.25;}
 const q=rallyPoint(tr,d),x=q.x+q.normalX*side,y=q.y+q.normalY*side,h=q.angle+Math.PI/2,speed=75;
 const save=g.exportSave();save.countdown=0;save.time=7;save.camX=x;save.camY=y;
 Object.assign(save.player,{x,y,heading:h,vx:Math.sin(h)*speed,vy:-Math.cos(h)*speed,speed,hint:q.index,lastDistance:q.distance??d,progress:d,surface:'road',offroad:false});
 save.rivals.forEach((r,i)=>{r.finishTime=10+i;r.laps=3;r.nextGate=1;r.earnedGate=12;r.finishPosition=i+1});save.finishers=save.rivals.map(r=>r.driver);
 if(!g.importSave(save))throw Error('fixture import');g.setPaused(false);return g;
}
test('true existing pockets distinguish wet water vs mud, both actually emit from tire contacts',()=>{
 for(const kind of ['water','mud']){const g=setupHazard(kind);let found=false;for(let i=0;i<120;i++){g.update(1/60,{fire:true});if(g.getState().surface===kind){found=true;if(g.inspectSurfaceFx().emitted[kind]>=4)break;}}
  assert(found,kind);const info=g.inspectSurfaceFx();assert(info.emitted[kind]>=4&&info.count<=RALLY_SPRAY_LIMIT);assert(info.drops.some(d=>d.kind===kind&&d.z>0&&d.size<=(kind==='water'?2:3)));g.dispose();}
 const g=setupHazard('boost');g.update(1/60,{fire:true});assert(g.getState().boost>0&&g.getState().padBoosts===1);g.dispose();
});
test('the wet pool is deterministic, rearward/outward and bounded; leaving dries out',()=>{
 const a=createRallySurfaceFx(),b=createRallySurfaceFx(),r={driver:'YOU',surface:'water',x:100,y:100,vx:120,vy:0,heading:Math.PI/2,offroad:false},q=rallyChassis(profile,r.heading);
 for(let i=0;i<300;i++){for(const f of [a,b]){f.emit(r,q,1/60);f.tick(1/60);}}
 const x=a.inspect();assert.deepEqual(x,b.inspect());assert(x.count>10&&x.count<=RALLY_SPRAY_LIMIT);assert(x.drops.every(d=>d.vx<0&&d.x<r.x));assert(x.drops.some(d=>d.y>r.y)&&x.drops.some(d=>d.y<r.y));
 r.surface='road';for(let i=0;i<45;i++){a.emit(r,q,1/60);a.tick(1/60);}assert.equal(a.inspect().count,0);a.reset();assert.equal(a.inspect().emitted.water,0);
});
test('boost streaks run backwards in actual projected movement and are local to the car',()=>{
 const r={x:100,y:100,heading:Math.PI/2,vx:150,vy:0,boost:1},q=rallyChassis(profile,r.heading),lines=[];let p;
 const c={save(){},restore(){},beginPath(){},moveTo(x,y){p=[x,y]},lineTo(x,y){lines.push([p,[x,y]])},stroke(){}};
 assert.equal(drawRallyBoostStreaks(c,r,q,(x,y)=>({x,y:y*.76}),.48),8);assert(lines.every(([a,b])=>a[0]>b[0]&&Math.abs(a[1]-76)<30&&Math.abs(b[0]-100)<80));r.boost=0;assert.equal(drawRallyBoostStreaks(c,r,q,(x,y)=>({x,y}),1),0);
});
