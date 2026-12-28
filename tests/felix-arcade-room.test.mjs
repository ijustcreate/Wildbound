import test from 'node:test';
import assert from 'node:assert/strict';
import {LOBBY_FLOOR} from '../src/lobby-geometry.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_NAME,FELIX_ARCADE_SCALE,FELIX_ARCADE_FLOOR,FELIX_ARCADE_BOUNDS,FELIX_ARCADE_MAIN_BOUNDS,FELIX_ARCADE_ANNEX,FELIX_ARCADE_DOORWAY,FELIX_ARCADE_SKEEBALL,FELIX_ARCADE_SKEEBALL_LANES,nearestArcadeSkeeBall,nearArcadeSkeeBall,FELIX_ARCADE_HEARTH,FELIX_ARCADE_PRIMARY,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,arcadeCabinetAccess,arcadeCabinetFootprint,felixArcadeBlocked,nearestArcadeCabinet,nearArcadeAirHockey,FELIX_ARCADE_AIR_HOCKEY,FELIX_ARCADE_LEADERBOARD,nearArcadeLeaderboard,FELIX_ARCADE_GAME_TITLES,FELIX_ARCADE_GHOST_MAZE,FELIX_ARCADE_DECOR,arcadeCabinetForward} from '../src/felix-arcade-layout.mjs';
import {CABINET_SPRITE_SIZE,CABINET_SPRITE_ROWS} from '../src/felix-arcade-cabinet-pixels.mjs';
test('the separate arcade uses exact normalized lobby dimensions',()=>{
 assert.equal(FELIX_ARCADE_ROOM,'felix-arcade');assert.equal(FELIX_ARCADE_NAME,'Felix’s Arcade');
 assert.deepEqual(FELIX_ARCADE_FLOOR,Object.fromEntries(Object.entries(LOBBY_FLOOR).map(([k,v])=>[k,v*FELIX_ARCADE_SCALE])));
 assert.equal(FELIX_ARCADE_MAIN_BOUNDS.w,520);assert.equal(FELIX_ARCADE_BOUNDS.w,852);assert.equal(FELIX_ARCADE_BOUNDS.h,320);
 assert.equal(FELIX_ARCADE_CABINETS.length,15);
 assert.deepEqual(FELIX_ARCADE_CABINETS.filter(c=>c.playable).map(c=>c.id),['star-runner','midnight-hunt','crystal-stack','ironwood-siege','burrow-blitz','bubble-burrow','underhold','frog-crossing','wilds-duel','arcade-chess','wildbound-rally','sky-squadron','prize-claw','ember-vanguard','legendary-frontier']);
 assert.equal(FELIX_ARCADE_PRIMARY.id,'midnight-hunt');
});
test('all twelve retained cabinet designs have eight distinct, nonempty transparent-clipped pixel directions',()=>{
 const {w,h,x,y}=CABINET_SPRITE_SIZE;assert.equal(Object.keys(CABINET_SPRITE_ROWS).length,12);assert.equal(new Set(FELIX_ARCADE_CABINETS.map(c=>c.theme)).size,12);assert.ok(FELIX_ARCADE_CABINETS.every(o=>CABINET_SPRITE_ROWS[o.theme]));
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
 const board=FELIX_ARCADE_LEADERBOARD;
 for(const face of [board.y+19])assert.ok(queue.some(([x,y])=>Math.hypot(x-board.x,y-face)<7),'leaderboard side '+face);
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

test('the physical leaderboard has a solid support, clear readable sides and all 20 registered games',()=>{
 const board=FELIX_ARCADE_LEADERBOARD;
 assert.equal(Object.keys(FELIX_ARCADE_GAME_TITLES).length,20);
 assert.equal(felixArcadeBlocked(board.x,board.y,7),true);
 for(const side of [1]){
  const hero={x:board.x,y:board.y+side*19,hp:100};
  assert.equal(felixArcadeBlocked(hero.x,hero.y,7),false);
  assert.equal(nearArcadeLeaderboard(hero),true);
  assert.equal(nearArcadeLeaderboard({...hero,jumpHeight:5}),false);
  assert.equal(nearArcadeLeaderboard({...hero,device:'net:0'}),false);
 }
 for(const cabinet of FELIX_ARCADE_CABINETS)assert.equal(nearArcadeLeaderboard({...arcadeCabinetAccess(cabinet),hp:100}),false,cabinet.id);
 assert.equal(nearArcadeLeaderboard({x:20,y:50,hp:100}),false);
});
test('all scored gallery rows draw with initials, without malformed names or giant score overflow',async()=>{
 const {drawArcadeLeaderboard}=await import('../src/felix-arcade-room-art.mjs');const board=FELIX_ARCADE_LEADERBOARD;
 let calls=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 const written=new Set();let color='';
 const c={set fillStyle(v){color=v},fillRect(x,y,w,h){assert.ok(Number.isFinite(x+y+w+h));calls++;left=Math.min(left,x);right=Math.max(right,x+w);top=Math.min(top,y);bottom=Math.max(bottom,y+h);if(color==='#99c9bf'){const col=Math.floor((x-(board.x-82)-4)/37),row=Math.floor((y-1-8)/6);if(col>=0&&col<4&&row>=0&&row<5)written.add(row*4+col)}}};
 const rows=Object.entries(FELIX_ARCADE_GAME_TITLES).map(([gameId,title],i)=>({gameId,title,playerName:'<💚Test😀 VERY LONG NAME '+i+' !!!>',score:9999999999999999-i}));
 drawArcadeLeaderboard(c,board,rows);
 assert.ok(calls>400&&calls<2400,'compact pixel display has bounded native paint complexity');
 assert.ok(left>=board.x-82&&right<=board.x+74);
 assert.ok(top>=0&&bottom<=board.y+board.hy+1,'all physical records remain at the rear wall fixture, including its mounting lip');
 assert.equal(written.size,Object.keys(FELIX_ARCADE_GAME_TITLES).length-2,'all scored games actually have native title pixels, except physical Skee-Ball and unscored Prize Claw');
});

test('Ghost Maze tabletop is reachable from both seats and routes to its own game',()=>{const o=FELIX_ARCADE_GHOST_MAZE;for(const y of [o.y-o.hy-12,o.y+o.hy+12]){assert.equal(felixArcadeBlocked(o.x,y,7),false);assert.equal(nearestArcadeCabinet({x:o.x,y,hp:100})?.id,'ghost-maze');}assert.equal(felixArcadeBlocked(o.x,o.y,7),true);});

test('projected attract pixels animate with bounded paint calls and ambient dust has no idle footfall allocation',async()=>{
 const {drawArcadeAttract,drawArcadeAmbient}=await import('../src/felix-arcade-room-art.mjs');
 const calls=[],ctx={fillRect(...args){calls.push([this.fillStyle,...args])},save(){},restore(){}};
 const cab=FELIX_ARCADE_CABINETS.find(c=>c.id==='star-runner');
 drawArcadeAttract(ctx,cab,0);const a=JSON.stringify(calls);assert.ok(calls.length>0&&calls.length<=300);calls.length=0;
 drawArcadeAttract(ctx,cab,1);assert.notEqual(JSON.stringify(calls),a);assert.ok(calls.length>0&&calls.length<=300);
 calls.length=0;drawArcadeAttract(ctx,{...cab,dir:4},1);assert.ok(calls.length>0&&calls.length<=120);
 calls.length=0;drawArcadeAmbient(ctx,1,[{x:10,y:10,hp:100,moving:false}]);assert.equal(calls.length,16);
 calls.length=0;drawArcadeAmbient(ctx,1,[{x:10,y:10,hp:100,moving:true}]);assert.equal(calls.length,19);
});

test('requested room arrangement keeps every marquee and fixture in its intended live position',()=>{
 const by=id=>FELIX_ARCADE_CABINETS.find(c=>c.id===id), prop=id=>FELIX_ARCADE_FURNITURE.find(f=>f.id===id);
 assert.deepEqual([by('prize-claw').x,by('prize-claw').y,by('prize-claw').dir],[340,72,0]);assert.deepEqual([by('crystal-stack').x,by('crystal-stack').y,by('crystal-stack').dir],[400,294,4]);
 for(const id of ['burrow-blitz','bubble-burrow']){const c=by(id),f=arcadeCabinetForward(c);assert.equal(c.dir,7);assert.ok(f.x>0&&f.y>0);}
 for(const id of ['underhold','frog-crossing']){const c=by(id),f=arcadeCabinetForward(c);assert.equal(c.dir,1);assert.ok(f.x<0&&f.y>0);}
 const bench=prop('bench'),counter=prop('counter'),seat=prop('counter-stool');assert.equal(bench.y+bench.hy,FELIX_ARCADE_FLOOR.bottom);assert.equal(counter.x+counter.hx,FELIX_ARCADE_FLOOR.right);assert.ok(seat.y+seat.hy<counter.y-counter.hy);assert.ok(Math.abs(seat.x-counter.x)<counter.hx);assert.equal(prop('left-chair'),undefined);
 assert.equal(FELIX_ARCADE_DECOR.length,3);const [top,middle,bottom]=FELIX_ARCADE_DECOR;assert.ok(FELIX_ARCADE_DECOR.every(r=>r.w>r.h&&r.x+r.w/2===260&&r.w===top.w&&r.h===top.h));assert.equal(middle.y-top.y,bottom.y-middle.y);
 // The exact opaque sprite runs no longer overlap any part of the wall sign.
 const sign={left:201,right:319,top:2,bottom:31},S=CABINET_SPRITE_SIZE;
 for(const c of FELIX_ARCADE_CABINETS){const rows=CABINET_SPRITE_ROWS[c.theme][c.dir][1];for(let y=0;y<rows.length;y++){const yy=c.y-S.y+y;if(yy<sign.top||yy>sign.bottom)continue;for(let i=0;i<rows[y].length;i+=3){const x=c.x-S.x+rows[y][i],end=x+rows[y][i+1];assert.ok(end<=sign.left||x>=sign.right,c.id+' blocks the wall sign');}}}
});

 test('Rally and Dragons face down in old score area; no vending behind Underhold',()=>{const row=FELIX_ARCADE_CABINETS.filter(c=>c.y===294).sort((a,b)=>a.x-b.x);assert.deepEqual(row.map(c=>c.x),[120,190,330,400]);for(const id of ['wildbound-rally','sky-squadron']){const cab=FELIX_ARCADE_CABINETS.find(c=>c.id===id);assert.equal(cab.dir,0);assert.equal(cab.y,72);}assert.ok(!FELIX_ARCADE_FURNITURE.some(o=>o.id==='vending'));});

test('a genuine door route connects the main floor and every annex fixture',()=>{
 const d=FELIX_ARCADE_DOORWAY,a=FELIX_ARCADE_ANNEX,y=(d.top+d.bottom)/2;
 for(let x=490;x<=558;x+=2)assert.equal(felixArcadeBlocked(x,y,8),false,'unobstructed threshold '+x);
 for(const y of [45,154,230,302])assert.equal(felixArcadeBlocked(522,y,7),true,'outside doorway '+y);
 const queue=[[68,88]],seen=new Set(['68,88']);
 for(const [x,y] of queue)for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){const q=[x+dx,y+dy],k=q.join();if(seen.has(k)||felixArcadeBlocked(...q,8,{x,y}))continue;seen.add(k);queue.push(q);}
 assert.ok(queue.some(([x,y])=>Math.hypot(x-FELIX_ARCADE_LEADERBOARD.x,y-(FELIX_ARCADE_LEADERBOARD.y+16))<5),'walk behind both lanes to wall score board');
 for(const id of ['wildwest-pinball','jungle-temple-pinball','skee-ball','skee-ball-2']){
  const fixture=FELIX_ARCADE_FURNITURE.find(f=>f.id===id),spot=arcadeCabinetAccess(fixture);
  assert.equal(felixArcadeBlocked(spot.x,spot.y,8),false,id);
  assert.ok(queue.some(([x,y])=>Math.hypot(x-spot.x,y-spot.y)<6),id);
  const p={...spot,hp:100};if(id.startsWith('skee-ball'))assert.equal(nearestArcadeSkeeBall(p)?.id,id);else assert.equal(nearestArcadeCabinet(p)?.id,id);
 }
});

test('widened gallery gives a generous front-to-rear path clear for an oversized explorer',()=>{
 const a=FELIX_ARCADE_ANNEX,d=FELIX_ARCADE_DOORWAY,b=FELIX_ARCADE_LEADERBOARD;
 const [left,right]=FELIX_ARCADE_FURNITURE.filter(f=>f.kind==='pinball');
 const [first,second]=FELIX_ARCADE_SKEEBALL_LANES;
 assert.equal(a.right-a.left,304,'modest annex width, original entrance preserved');
 assert.equal(left.x-left.hx-a.left,39,'doorway-side clearance');
 const aisleWidth=first.x-first.hx-(right.x+right.hx);
 assert.ok(aisleWidth>=32,'wide route between pinball and Skee-Ball');
 assert.ok(first.y-first.hy-(b.y+b.hy)>=52,'clear physical floor behind lanes');
 assert.ok(first.y-first.hy-27-(b.y+b.hy)>=30,'visible space between the tall backboxes and wall records');
 assert.equal(first.y,second.y);assert.equal(b.x,(first.x+second.x)/2-4,'wall board centered behind pair');
 const west=Math.round((a.left+left.x-left.hx)/2),aisle=Math.round((right.x+right.hx+first.x-first.hx)/2),mid=(d.top+d.bottom)/2;
 const front=right.y+right.hy+28,rear=b.y+26;
 const route=[[490,mid],[west,mid],[west,front],[aisle,front],[aisle,rear],[b.x,rear]];
 function clearSegment([x0,y0],[x1,y1]){
  const distance=Math.hypot(x1-x0,y1-y0);
  for(let i=0;i<=Math.ceil(distance);i++){
   const t=i/Math.max(1,Math.ceil(distance)),x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;
   assert.equal(felixArcadeBlocked(x,y,12),false,'wide aisle clear '+x.toFixed(1)+','+y.toFixed(1));
  }
 }
 for(let i=1;i<route.length;i++)clearSegment(route[i-1],route[i]);
 assert.equal(nearArcadeLeaderboard({x:b.x,y:rear,hp:100}),true);
 for(const o of [left,right,first,second]){const p=arcadeCabinetAccess(o);assert.equal(felixArcadeBlocked(p.x,p.y,10),false,o.id);}
});
