import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame,SURVIVOR_ENEMIES} from '../src/felix-arcade-survivor.mjs';
import {HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT} from '../src/felix-arcade-survivor-world.mjs';
import {drawHuntRat,huntRatSteering} from '../src/felix-arcade-survivor-rat.mjs';
import {HUNT_OPENING_TARGETS,huntOpeningTarget,huntSpawnIntensity} from '../src/felix-arcade-survivor-opening.mjs';
const viewport=p=>({x:Math.max(0,Math.min(HUNT_WORLD_WIDTH-384,p.x-192)),y:Math.max(0,Math.min(HUNT_WORLD_HEIGHT-216,p.y-108))});
const visible=(e,p)=>{const c=viewport(p);return e.x>=c.x&&e.x<=c.x+384&&e.y>=c.y&&e.y<=c.y+216};
test('rat native 8-way silhouettes, skitter and death stay small and distinct',()=>{
 const poses=new Set();for(let d=0;d<8;d++)for(let f=0;f<4;f++){const points=[],c={globalAlpha:1,fillRect(...p){points.push([this.fillStyle,...p])}};assert(drawHuntRat(c,{x:20,y:20,dir:d,action:'walk',frame:f}));
 assert(points.length>15&&points.every(p=>p[1]>=4&&p[1]<=36&&p[2]>=7&&p[2]<=29));poses.add(JSON.stringify(points));}
 assert(poses.size>=24);
 for(let k=0;k<40;k++){const r=huntRatSteering(0,k*.25,70);assert(r.x>.9&&Math.abs(Math.hypot(r.x,r.y)-1)<1e-9&&r.surge>=.7&&r.surge<=1.1);}
 assert.deepEqual(SURVIVOR_ENEMIES.slice(12).map(e=>e.id),['beholder','skeleton_archer','rat']);
 const r=SURVIVOR_ENEMIES.at(-1);assert(r.hp<12&&r.speed>30&&r.speed<69&&r.damage<7);
});
test('wave one living target steps and mean-one later surge profile',()=>{
 assert.deepEqual(HUNT_OPENING_TARGETS,[1,2,2,3,2,3,3,5,3,4,5,5,5]);
 assert.deepEqual(HUNT_OPENING_TARGETS.map((_,i)=>huntOpeningTarget((i+.5)*40/13)),HUNT_OPENING_TARGETS);
 const values=Array.from({length:1000},(_,i)=>huntSpawnIntensity((i+.5)/100));
 assert(Math.abs(values.reduce((a,b)=>a+b,0)/values.length-1)<.01);assert.equal(Math.min(...values),.55);assert.equal(Math.max(...values),1.35);
});
test('actual first wave staggered living population, offscreen arrival, rat present and no forced removal on dips',()=>{
 const g=createSurvivorGame({seed:4321});g.start();assert.equal(g.inspect().enemies.length,1);
 const d=g.exportSave();d.p.inv=999;d.p.weapons[0].cd=999;assert(g.importSave(d));
 let prev=new Set(),seen=new Set(),peak=0,visiblePeak=0,births=[],lastTarget=1;
 for(let i=0;i<2398;i++){const s=g.inspect(),t=s.state.time,ids=new Set(s.enemies.map(e=>e.uid)),target=huntOpeningTarget(t);
 for(const e of s.enemies){seen.add(e.id);if(!prev.has(e.uid)){assert(!visible(e,s.player),'enemy first appeared inside screen');births.push({t,id:e.id,alive:s.enemies.length,target});}}
 if(prev.size>0)assert([...prev].every(id=>ids.has(id)),'population dip removed live enemy');
 if(ids.size>prev.size&&prev.size>0)assert(ids.size<=Math.max(target,lastTarget),'birth exceeded active target');
 peak=Math.max(peak,ids.size);visiblePeak=Math.max(visiblePeak,s.enemies.filter(e=>visible(e,s.player)).length);prev=ids;lastTarget=target;g.update(1/60,{});
 }
 assert(peak<=5&&peak>=4);assert(visiblePeak<=5);assert(seen.has('rat'));assert(births.length<=5&&births.length>=4);
 console.log(JSON.stringify({births,peak,visiblePeak}));
});
test('a real sword hit kills rat and its ordinary XP drop can be collected and saved',()=>{
 const g=createSurvivorGame({seed:4321});g.start();const s=g.exportSave(),a=s.enemies[0];s.spawnClock=99;s.burstClock=99;s.p.dir=6;s.enemies=[{...a,id:'rat',x:s.p.x+13,y:s.p.y,hp:8,maxHp:8,age:1,dir:2}];assert(g.importSave(s));g.update(1/60,{});
 const q=g.inspect();assert.equal(q.state.kills,1);assert.equal(q.deaths[0].id,'rat');assert(q.gems.some(e=>e.kind==='xp'));
 for(let i=0;i<60;i++)g.update(1/60,{x:1,y:0});assert(g.getState().xp>=1);
 const restored=createSurvivorGame({seed:1});assert(restored.importSave(g.exportSave()));assert.equal(restored.getState().kills,1);assert.equal(restored.getState().xp,g.getState().xp);
});
test('actual later admission pulses have a breathing window and higher sustained surge',()=>{
 const g=createSurvivorGame({seed:77});g.start();const d=g.exportSave();d.time=40;d.wave=2;d.p.inv=999;d.p.weapons[0].cd=999;d.enemies=[];d.spawnClock=.01;d.burstClock=99;assert(g.importSave(d));
 const known=new Set(),counts={breath:0,surge:0};
 for(let i=0;i<600;i++){g.update(1/60,{});const a=g.inspect(),t=a.state.time-40;for(const e of a.enemies)if(!known.has(e.uid)){known.add(e.uid);if(!e.local){if(t<2)counts.breath++;if(t>=4&&t<8)counts.surge++;}}}
 assert(counts.breath>0&&counts.surge/4>counts.breath/2*1.5,JSON.stringify(counts));console.log(JSON.stringify({laterAdmissionsPerSecond:{breath:counts.breath/2,surge:counts.surge/4},counts}));
});
