import test from 'node:test';
import assert from 'node:assert/strict';
import {tickSquirrelTree,startSquirrelTreeHitEscape,squirrelRefugeTree,tickSquirrelPopulation} from '../src/squirrel-canopy.mjs';
import {timeOfDay} from '../src/night-cycle.mjs';
import {defaultSquirrelMouseMotion,squirrelSleepPose} from '../src/squirrel-mouse-motion.mjs';
const tree=(id,x,y)=>({id,x,y:y-35,rootY:y,size:100,treeType:'oak',kind:'tree',procedural:true,seed:123});
const actor=(id=1,x=100,y=158)=>({id,x,y,homeX:x,homeY:y,kind:'squirrel',hp:22,speed:112,faction:'neutral',faceX:1,faceY:0});
const game=(trees,actors)=>({seed:17,phase:'play',time:0,sky:{elapsed:305},scenery:trees,enemies:actors,players:[],nextId:100,wildFaunaState:{seeded:true},blocked(){return false;},moveActor(a,dx,dy){a.x+=dx;a.y+=dy;return Math.hypot(dx,dy);}});
function ticks(g,a,n){let phases=new Set();for(let i=0;i<n;i++){g.time+=.05;g.sky.elapsed+=.05;tickSquirrelTree(g,a,.05,g.players);phases.add(a.squirrelTree?.phase);assert.ok(Number.isFinite(a.x+a.y+(a.groundHeight||0)));}return phases;}
test('actual night clock seeks, climbs and sleeps in real foliage, dawn wakes and descends',()=>{
 const p=tree('oak',100,100),a=actor(),g=game([p],[a]);assert.equal(timeOfDay(g),'night');
 const phases=ticks(g,a,180);for(const v of ['approach','climb','branch','sleep'])assert.ok(phases.has(v),v);
 assert.equal(a.animationAction,'sleep');assert.equal(a.moving,false);assert.ok(a.groundHeight>16);assert.equal(squirrelRefugeTree(g,a),p);
 const pt=[a.x,a.y,a.groundHeight];ticks(g,a,400);assert.deepEqual([a.x,a.y,a.groundHeight],pt);
 g.sky.elapsed=450;assert.equal(timeOfDay(g),'dawn');
 const day=ticks(g,a,100);assert.ok(day.has('return')&&day.has('descend'));assert.equal(a.groundHeight,0);assert.notEqual(a.animationAction,'sleep');
});
test('nonlethal trunk contact awakens and leaps out then returns after safe cooldown; felling still escapes',()=>{
 const p=tree('oak',100,100),q=tree('oak2',245,110),a=actor(),g=game([p,q],[a]);ticks(g,a,160);assert.equal(a.squirrelTree.phase,'sleep');
 const host=squirrelRefugeTree(g,a);assert.equal(startSquirrelTreeHitEscape(g,host,{x:a.x-20,y:a.y}),1);host.harvest=1;assert.equal(a.animationAction,'leap');assert.equal(a.squirrelTree.phase,'drop');
 const phases=ticks(g,a,130);assert.ok(phases.has('escape'));assert.ok(phases.has('ground'));ticks(g,a,300);assert.equal(a.squirrelTree.phase,'sleep');
 const newHost=squirrelRefugeTree(g,a);newHost.falling=1;
 const fall=ticks(g,a,100);assert.ok(fall.has('drop')&&fall.has('escape'));assert.equal(a.hp,22);
});
test('night roost never approaches trees across water and remains safely visible on dry bank',()=>{
 const p=tree('across-water',220,100),a=actor(),g=game([p],[a]);g.squirrelSurfaceAt=(x,y)=>x>130&&x<185?'water':'grass';
 ticks(g,a,300);assert.equal(a.x,100);assert.equal(a.groundHeight||0,0);assert.equal(a.animationAction,'sleep');assert.equal(g.enemies.length,1);
});
test('a player approaching wakes a tree sleeper into ordinary refuge before dawn',()=>{
 const p=tree('oak',100,100),a=actor(),g=game([p],[a]);ticks(g,a,160);assert.equal(a.squirrelTree.phase,'sleep');
 g.players=[{id:2,x:a.x-20,y:a.y,hp:100}];ticks(g,a,1);assert.equal(a.squirrelTree.phase,'perch');assert.notEqual(a.animationAction,'sleep');
 g.players=[];ticks(g,a,80);assert.equal(a.squirrelTree.phase,'sleep');
});
test('resting pose stays in the same native skeleton with lower muzzle and tail',()=>{
 const a=actor(),model=defaultSquirrelMouseMotion(),s=squirrelSleepPose(model,0,a);assert.deepEqual(Object.keys(s),Object.keys(model.joints));
 assert.ok(s.muzzle[2]<model.joints.muzzle.position[2]);assert.ok(s.tailTip[2]<model.joints.tailTip.position[2]);
});
