import test from 'node:test';
import assert from 'node:assert/strict';
import {LOBBY_FLOOR} from '../src/lobby-geometry.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_NAME,FELIX_ARCADE_SCALE,FELIX_ARCADE_FLOOR,FELIX_ARCADE_BOUNDS,FELIX_ARCADE_HEARTH,FELIX_ARCADE_PRIMARY,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,arcadeCabinetAccess,arcadeCabinetFootprint,felixArcadeBlocked,nearestArcadeCabinet,nearArcadeAirHockey,FELIX_ARCADE_AIR_HOCKEY} from '../src/felix-arcade-layout.mjs';
import {CABINET_SPRITE_SIZE,CABINET_SPRITE_ROWS} from '../src/felix-arcade-cabinet-pixels.mjs';
test('the separate arcade uses exact normalized lobby dimensions',()=>{
 assert.equal(FELIX_ARCADE_ROOM,'felix-arcade');assert.equal(FELIX_ARCADE_NAME,'Felix’s Arcade');
 assert.deepEqual(FELIX_ARCADE_FLOOR,Object.fromEntries(Object.entries(LOBBY_FLOOR).map(([k,v])=>[k,v*FELIX_ARCADE_SCALE])));
 assert.equal(FELIX_ARCADE_BOUNDS.w,520);assert.equal(FELIX_ARCADE_BOUNDS.h,320);
 assert.equal(FELIX_ARCADE_CABINETS.length,11);
 assert.deepEqual(FELIX_ARCADE_CABINETS.filter(c=>c.playable).map(c=>c.id),['star-runner','midnight-hunt','crystal-stack','ironwood-siege','burrow-blitz','bubble-burrow','underhold','frog-crossing','wilds-duel','wildbound-rally','prize-claw']);
 assert.equal(FELIX_ARCADE_PRIMARY.id,'midnight-hunt');
});
test('all seven cabinet designs have eight distinct, nonempty transparent-clipped pixel directions',()=>{
 const {w,h,x,y}=CABINET_SPRITE_SIZE;assert.equal(Object.keys(CABINET_SPRITE_ROWS).length,7);
 for(const dirs of Object.values(CABINET_SPRITE_ROWS)){
  assert.equal(dirs.length,8);assert.equal(new Set(dirs.map(a=>JSON.stringify(a))).size,8);
  for(const [colors,rows] of dirs){
   assert.equal(rows.length,h);assert.ok(colors.length>5&&colors.every(c=>/^#[0-9a-f]{6}$/.test(c)));
   const points=[];for(let yy=0;yy<h;yy++){const row=rows[yy];assert.equal(row.length%3,0);for(let i=0;i<row.length;i+=3){const [xx,n,col]=row.slice(i,i+3);assert.ok(xx>=0&&n>0&&xx+n<=w&&colors[col]);points.push([xx,yy,xx+n-1]);}}
   assert.ok(points.length>100);assert.ok(Math.min(...points.map(a=>a[0]))>0);assert.ok(Math.max(...points.map(a=>a[2]))<w-1);
   assert.ok(Math.max(...points.map(a=>a[1]))<=y+12);
  }
 }
});
test('cabinet bodies collide, control approaches are accessible, and each approach activates its own cabinet',()=>{
 for(const c of FELIX_ARCADE_CABINETS){
  const f=arcadeCabinetFootprint(c),a=arcadeCabinetAccess(c);
  assert.ok(f.hx>0&&f.hy>0);assert.equal(felixArcadeBlocked(c.x,c.y,7),true,c.id);
  assert.equal(felixArcadeBlocked(a.x,a.y,7),false,c.id);
  assert.equal(nearestArcadeCabinet({...a,hp:100})?.id,c.id);
  const behind={x:2*c.x-a.x,y:2*c.y-a.y,hp:100};
  assert.notEqual(nearestArcadeCabinet(behind)?.id,c.id);
 }
 for(const f of FELIX_ARCADE_FURNITURE)assert.equal(felixArcadeBlocked(f.x,f.y,7),true,f.id);
});
test('six native Floo arrivals, hearth approach, no room boundary escape, and continuous floor route',()=>{
 const h=FELIX_ARCADE_HEARTH,f=FELIX_ARCADE_FLOOR;
 assert.equal(felixArcadeBlocked(h.approach.x,h.approach.y,8),false);
 assert.equal(felixArcadeBlocked(h.x,h.y-30,8),true);
 assert.equal(felixArcadeBlocked(f.left-1,150,8),true);assert.equal(felixArcadeBlocked(260,f.bottom+1,8),true);
 const points=[h.landing];for(let radius=24;radius<=72;radius+=24)for(let i=0;i<12;i++)points.push({x:h.landing.x+Math.round(radius*Math.cos(i*Math.PI/6)),y:h.landing.y+Math.round(radius*Math.sin(i*Math.PI/6))});
 const arrivals=[];for(const p of points)if(!felixArcadeBlocked(p.x,p.y,9)&&arrivals.every(a=>Math.hypot(p.x-a.x,p.y-a.y)>=20)){arrivals.push(p);if(arrivals.length===6)break;}
 assert.equal(arrivals.length,6);
 // Same 4px lattice as the normal ground movement path, radius 8. Walk
 // from the actual landing to each cabinet front; no blocked island or
 // nominally clear but inaccessible cabinet.
 const start=[Math.round(h.landing.x/4)*4,Math.round(h.landing.y/4)*4],queue=[start],seen=new Set([start.join()]);
 for(const [x,y] of queue)for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){
  const a=[x+dx,y+dy],k=a.join();if(seen.has(k)||felixArcadeBlocked(...a,8,{x,y}))continue;
  seen.add(k);queue.push(a);
 }
 for(const c of FELIX_ARCADE_CABINETS){const a=arcadeCabinetAccess(c);assert.ok(queue.some(([x,y])=>Math.hypot(x-a.x,y-a.y)<6),c.id);}
 assert.ok(queue.some(([x,y])=>Math.hypot(x-h.approach.x,y-h.approach.y)<7));
});
test('stale actor can separate from a fixture but cannot enter a new body',()=>{
 const o=FELIX_ARCADE_PRIMARY;
 // On the front edge a tiny separating step is legal, reversal is not.
 const f=arcadeCabinetFootprint(o),a={x:o.x,y:o.y+f.hy+3},b={x:o.x,y:o.y+f.hy+4};
 assert.equal(felixArcadeBlocked(a.x,a.y,8),true);
 assert.equal(felixArcadeBlocked(b.x,b.y,8,a),false);
 assert.equal(felixArcadeBlocked(a.x,a.y,8,b),true);
});

test('air hockey table has solid body and independently reachable interaction edges',()=>{
 const t=FELIX_ARCADE_AIR_HOCKEY;
 assert.equal(t.kind,'air-hockey');
 assert.equal(felixArcadeBlocked(t.x,t.y,7),true);
 for(const a of [{x:t.x-t.hx-12,y:t.y},{x:t.x+t.hx+12,y:t.y},{x:t.x,y:t.y-t.hy-12},{x:t.x,y:t.y+t.hy+12}]){
   assert.equal(felixArcadeBlocked(a.x,a.y,7),false);
   assert.equal(nearArcadeAirHockey({...a,hp:100}),true);
 }
 assert.equal(nearArcadeAirHockey({x:260,y:103,hp:100}),false);
});

test('native radar/base capture draws every playable marquee and special fixture without exception',async()=>{
 const {drawArcadeMapFixtures}=await import('../src/felix-arcade-room-art.mjs');
 let calls=0;
 const c={fillRect(){calls++},save(){},restore(){},beginPath(){},rect(){},clip(){},drawImage(){calls++}};
 assert.doesNotThrow(()=>drawArcadeMapFixtures(c));
 assert.ok(calls>1000);
});
