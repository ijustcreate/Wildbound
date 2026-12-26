import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {floatingPlatforms,floatingFootprint,floatingPlatformHeight,floatingRider,WILD_FLOATING_LOGS} from '../src/floating-platforms.mjs';
import {railwayTravelSurface} from '../src/railway-water.mjs';
import {wildHomestead,wildHomesteadPoolAt} from '../src/wild-homestead-layout.mjs';
import {tickJump,startJump} from '../src/jumping.mjs';
import {updateTrainWater} from '../src/train-test.mjs';

function game(court=false){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.start();g.persist=()=>{};g.onSound=()=>{};
 enterWildLands(g,{persistent:true,homeStart: court,finalGame:court});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 if(g.trainTest.finalGame)g.trainTest.finalGame.opened=!court;g.enemies=[];return {g,p,t:g.trainTest};
}
function place(p,f,offset=0){Object.assign(p,{x:f.x+offset,y:f.y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,swimming:true,ui:null});delete p.floatingPlatformId;}
const step=(g,p,input={})=>{g.update(.016,{[p.device]:input});};
test('Six logs are physically over water across three Wilds sites; one raft fits the backyard pool',()=>{
 const {g,p,t}=game();const logs=floatingPlatforms(t).filter(f=>f.kind==='log');
 assert.equal(logs.length,6);assert.equal(new Set(logs.map(f=>f.site)).size,3);
 for(const f of logs){
  for(const dx of [-f.rx+3,0,f.rx-3])for(const dy of [-f.ry+3,0,f.ry-3])if(floatingFootprint(f,f.x+dx,f.y+dy,-1)){
   assert.notEqual(railwayTravelSurface(t.design,f.x+dx,f.y+dy),'grass',f.id+' dry');
   assert.equal(g.blocked(f.x+dx,f.y+dy,5,false,true,false,0),false,f.id+' blocked');
  }
 }
 const court=game(true),floats=floatingPlatforms(court.t);assert.equal(floats.length,1);const raft=floats[0];assert.equal(raft.kind,'raft');
 assert.ok(wildHomesteadPoolAt(court.t.design,raft.x,raft.y));const pool=wildHomestead(court.t.design).pools[0];
 assert.ok(raft.x-raft.rx>pool.x&&raft.x+raft.rx<pool.x+pool.w&&raft.y-raft.ry>pool.y&&raft.y+raft.ry<pool.y+pool.h);
 court.t.design.activeRoom='shadow';assert.equal(floatingPlatforms(court.t).length,0);
});
test('A swimmer stays below the float, can jump and land on the disc, then step off into water',()=>{
 const {g,p,t}=game(true),f=floatingPlatforms(t)[0];
 place(p,f);step(g,p);assert.ok(p.swimming);assert.equal(p.floatingPlatformId,undefined);
 step(g,p,{jump:true});
 for(let i=0;i<160&&!floatingRider(t,p);i++)step(g,p,{jump:i<15});
 assert.ok(floatingRider(t,p),'jump should land on solid floating disc');assert.ok(!p.swimming&&p.groundHeight>=3);
 const bob=[];for(let i=0;i<90;i++){step(g,p);bob.push(p.groundHeight);assert.ok(floatingRider(t,p)&&!p.jumpHeight&&!p.swimming);}
 assert.ok(Math.max(...bob)-Math.min(...bob)>.5,'standing actor follows bob');
 for(let i=0;i<100&&!p.swimming;i++)step(g,p,{x:1});
 assert.ok(p.swimming&&!p.floatingPlatformId&&p.groundHeight===0,'walking off returns to swimming');
});
test('A real jump crosses from water to a log; two riders depress it, jump away and let it rise',()=>{
 const {g,p,t}=game(),f=WILD_FLOATING_LOGS[2];place(p,f,-23);
 // Real jumping and water update, no fake deck flag; p may stand anywhere in footprint.
 step(g,p,{jump:true});for(let i=0;i<150&&!floatingRider(t,p);i++)step(g,p,{jump:i<12});
 assert.ok(floatingRider(t,p));assert.equal(p.swimming,false);
 const q=g.addPlayer('pad:0');place(q,f,20);q.jumpHeight=15;q.jumpVelocity=-70;
 for(let i=0;i<40&&!floatingRider(t,q);i++){t.time+=.016;tickJump(q,.016,g);updateTrainWater(t,q);}
 assert.ok(floatingRider(t,q));for(let i=0;i<80;i++){t.time+=.016;tickJump(p,.016,g);tickJump(q,.016,g);}
 let loaded=0;for(let i=0;i<187;i++){t.time+=.016;tickJump(p,.016,g);tickJump(q,.016,g);loaded+=floatingPlatformHeight(g,f)/187;}assert.ok(loaded<=5.5);assert.ok(!p.swimming&&!q.swimming);
 assert.ok(startJump(q));for(let i=0;i<80;i++){t.time+=.016;q.x=f.x+100;tickJump(p,.016,g);}
 let returning=0;for(let i=0;i<187;i++){t.time+=.016;tickJump(p,.016,g);returning+=floatingPlatformHeight(g,f)/187;} assert.ok(returning>loaded+.8,JSON.stringify({loaded,returning}));assert.ok(!q.floatingPlatformId);
});

test('The backyard raft can be jumped onto from the existing dry pool edge',()=>{
 const {g,p,t}=game(true),f=floatingPlatforms(t)[0],pool=wildHomestead(t.design).pools[0];
 place(p,f);p.x=pool.x+pool.w+5;p.swimming=false;step(g,p);
 assert.ok(!p.swimming);
 step(g,p,{x:-1,jump:true});
 for(let i=0;i<130&&!floatingRider(t,p);i++){
  const dx=p.x-f.x;
  step(g,p,{x:dx>14?-1:dx < -18?1:0,jump:i<28});
 }
 assert.ok(floatingRider(t,p),JSON.stringify({p:[p.x,p.y],f:[f.x,f.y],swimming:p.swimming}));
});

test('Pool float wake emits broken changing hull arcs in water-only clipped bounds',async()=>{
 const {drawPoolFloatWake}=await import('../src/floating-platform-art.mjs');
 const {g,t}=game(true),f=floatingPlatforms(t)[0],pool=wildHomestead(t.design).pools.find(p=>f.x>=p.x&&f.x<p.x+p.w);
 const calls=[],ctx={save(){calls.push('save')},restore(){calls.push('restore')},beginPath(){},rect(...r){calls.push(['clip',...r])},clip(){},ellipse(...r){calls.push(r)},stroke(){calls.push('stroke')},fillRect(...r){calls.push(r)}};
 t.time=.2;drawPoolFloatWake(ctx,g,f,8,pool);const before=JSON.stringify(calls);
 assert.deepEqual(calls[1],['clip',pool.x+6,pool.y+6,pool.w-12,pool.h-12]);assert.ok(calls.length<=48);assert.equal(calls.at(-1),'restore');
 calls.length=0;t.time=.9;drawPoolFloatWake(ctx,g,f,4,pool);assert.notEqual(JSON.stringify(calls),before);
 calls.length=0;drawPoolFloatWake(ctx,g,{...f,vx:32,vy:6},4,pool);assert.ok(calls.length>10&&calls.length<=48);
});
test('Only known Garden Villa patio bench is given a clean flat picnic tabletop',async()=>{
 const {houseFurnitureModel}=await import('../src/house-furniture-model.mjs');
 const {t}=game(true),h=wildHomestead(t.design),table=h.furniture.find(f=>f.picnicTable);
 assert.ok(table&&table.kind==='bench'&&table.surfaceHeight===8);
 const picnic=houseFurnitureModel('bench',table.w,table.h,false,0,true),regular=houseFurnitureModel('bench',table.w,table.h,false);
 assert.equal(picnic.length,12);assert.ok(regular.length>picnic.length);
 for(let z=0;z<picnic.length;z++)assert.deepEqual(picnic[z],regular[z].slice(0,picnic[z].length));
 assert.ok(!h.furniture.filter(f=>f.kind!=='bench').some(f=>f.picnicTable));
});