import test from 'node:test';import assert from 'node:assert/strict';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
import {huntWallSolid,huntWallClear,huntWallHit,huntWallContact,huntBuildingRoute,huntWallSegments,huntWallSegmentHP,damageHuntWall,huntNearbyWallBreach,exportHuntWallDamage,restoreHuntWallDamage,HUNT_WALL_MAX_HP} from '../src/felix-arcade-survivor-building-collision.mjs';
const step=(g,n)=>{for(let i=0;i<n;i++)g.update(1/60,{})};
function fixture({enemy=false,projectiles=[],playerInside=true}={}){
 const g=createSurvivorGame({seed:17});g.start();const b=g.inspect().buildings[0],d=g.exportSave(),x=b.x+b.w/2,y=b.y+16;
 Object.assign(d.p,{x:playerInside?x:b.x-20,y,hp:600,maxHp:600,inv:0});d.p.weapons=[{id:'sword',level:1,cd:99}];d.enemies=enemy?[{...d.enemies[0],id:'zombie',x:b.x-11,y,hp:600,maxHp:600,age:1,cast:99,warning:0,attack:0,slow:0}]:[];d.projectiles=projectiles;d.spawnClock=99;d.burstClock=99;d.waveBanner=0;d.objectives=[];d.wallDamage=[];assert(g.importSave(d));return{g,b,x,y};
}
const bolt=(b,y,hostile,i=0)=>({uid:9000+i,x:hostile?b.x-18:b.x+15,y:y-6,vx:hostile?275:-275,vy:0,age:0,life:3,r:2,damage:20,pierce:0,hostile,color:'#ffffff',hit:[],style:'bolt',blast:hostile?0:16});
test('single wall slab cracks, then opens movement and LOS without clearing neighboring walls or actual southern door',()=>{
 const b={id:'test',x:100,y:100,w:48,h:36},bs=[b],a={x:82,y:112},p={x:123,y:112},contact=huntWallContact(bs,a.x,a.y,p.x,p.y,0);
 assert(contact&&contact.segmentId.startsWith('west'));assert(huntWallHit(bs,a.x,a.y,p.x,p.y,0)!==null);assert(huntBuildingRoute(bs,{...a,age:1},p,2));let hit=damageHuntWall(bs,contact,5);assert.equal(hit.hp,HUNT_WALL_MAX_HP-5);assert(huntWallSolid(bs,101,112,2));
 const records=exportHuntWallDamage(bs),copy=[{id:b.id,x:b.x,y:b.y,w:b.w,h:b.h}];assert(restoreHuntWallDamage(copy,records));assert.deepEqual(exportHuntWallDamage(copy),records);
 hit=damageHuntWall(bs,contact,99);assert(hit.broken);assert(huntWallClear(bs,a.x,a.y,p.x,p.y,2));assert(!huntWallSolid(bs,101,112,2));assert(huntWallSolid(bs,101,130,2));assert(huntWallClear(bs,124,155,124,115,4));
 assert.equal(huntBuildingRoute(bs,{...a,age:2},p,2),null);assert(huntNearbyWallBreach(bs,{houseId:b.id,x:101,y:119},2));
 assert(!restoreHuntWallDamage(copy,[{houseId:'bad',segmentId:'bad',hp:0}]));assert.deepEqual(exportHuntWallDamage(copy),records);
});
test('real hostile shots chip the impacted slab, stop until destroyed; next projectile crosses opening; player shots and blast cannot damage walls',()=>{
 const {g,b,y}=fixture();let s=g.exportSave();s.projectiles=Array.from({length:10},(_,i)=>bolt(b,y,false,i));assert(g.importSave(s));step(g,30);assert.deepEqual(g.inspect().wallDamage,[]);
 for(let i=0;i<3;i++){s=g.exportSave();s.projectiles=[bolt(b,y,true,i)];assert(g.importSave(s));step(g,20);const after=g.inspect();assert.equal(after.wallDamage.length,1);assert.equal(after.wallDamage[0].hp,Math.max(0,36-13*(i+1)));assert.equal(g.getState().hp,600);}
 assert(huntWallClear(g.inspect().buildings,b.x-20,y-6,b.x+20,y-6,2));const persisted=g.exportSave(),h=createSurvivorGame({seed:99});assert(h.importSave(persisted));assert.deepEqual(h.inspect().wallDamage,g.inspect().wallDamage);
 s=h.exportSave();s.projectiles=[bolt(b,y,true,6)];assert(h.importSave(s));step(h,30);assert(h.getState().hp<600);
 const legacy=structuredClone(persisted);delete legacy.wallDamage;assert(h.importSave(legacy));assert.deepEqual(h.inspect().wallDamage,[]);assert(!huntWallClear(h.inspect().buildings,b.x-20,y-6,b.x+20,y-6,2));
 const bad=structuredClone(persisted);bad.wallDamage=[{houseId:'wrong',segmentId:'north:0',hp:0}];const before=h.exportSave();assert(!h.importSave(bad));assert.deepEqual(h.exportSave(),before);
});
test('actual melee attacker outside shelter strikes progressively, opens the slab, then enters and attacks player',()=>{
 const {g,b,y}=fixture({enemy:true});let first=null,broken=null,entered=false;for(let i=0;i<1200;i++){
  g.update(1/60,{});const q=g.inspect(),r=q.wallDamage[0],e=q.enemies[0];assert(e);
  if(!first&&r){first=r;assert(r.hp>0&&r.hp<HUNT_WALL_MAX_HP);assert.equal(g.getState().hp,600);}
  if(r?.hp===0&&!broken){broken=r;const w=huntWallSegments(q.buildings[0]).find(s=>s.id===r.segmentId),cy=(w.t+w.b)/2;assert(huntWallClear(q.buildings,b.x-20,cy,b.x+15,cy,2));}
  if(broken&&e.x>b.x+3){entered=true;if(g.getState().hp<600)break;}
 }
 assert(first&&broken&&entered);assert(g.getState().hp<600);assert(g.inspect().wallDamage.length===1);
});
