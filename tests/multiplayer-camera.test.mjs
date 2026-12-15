import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_DEFAULTS as S,MultiplayerCamera,cameraRects,cameraFit,normalizeCameraSettings} from '../src/multiplayer-camera.mjs';
const p=(id,x,y=200)=>({id,x,y});
test('near party shares a readable view; distant pair splits at zoom floor',()=>{const c=new MultiplayerCamera();assert.equal(c.update([p(1,100),p(2,130)],640,400,0).length,1);const views=c.update([p(1,100),p(2,1500)],640,400,.016);assert.equal(views.length,2);for(const v of views)assert.ok(v.camera.zoom>=S.minZoom);});
test('three and four separated players gain their own views; nearby pair stays together',()=>{const c=new MultiplayerCamera(),players=[p(1,100,100),p(2,1600,100),p(3,100,1600),p(4,1600,1600)];assert.equal(c.update(players.slice(0,3),640,400,0).length,3);assert.equal(c.update(players,640,400,0).length,4);players[1].x=120;assert.equal(new MultiplayerCamera().update(players,640,400,0).length,3);});
test('regrouping respects hysteresis and a continuous merge delay',()=>{const c=new MultiplayerCamera();c.update([p(1,0),p(2,1500)],640,400,0);let players=[p(1,400),p(2,430)];assert.equal(c.update(players,640,400,.1).length,2);for(let i=0;i<9;i++)c.update(players,640,400,.1);assert.equal(c.groups.length,1);});
test('brief reunion followed by separation resets merge timer',()=>{const c=new MultiplayerCamera();c.update([p(1,0),p(2,1500)],640,400,0);c.update([p(1,0),p(2,20)],640,400,.3);c.update([p(1,0),p(2,1500)],640,400,.3);assert.equal(c.update([p(1,0),p(2,20)],640,400,.3).length,2);});
test('join, removal and replacement player objects keep valid unique ownership',()=>{const c=new MultiplayerCamera();c.update([p(1,0),p(2,1500)],640,400,0);const views=c.update([p(2,1400),p(3,1450)],640,400,0);assert.deepEqual(views.flatMap(v=>v.players.map(p=>p.id)),[2,3]);assert.equal(views[0].camera.x,1425);assert.deepEqual(c.update([],640,400,0),[]);});
test('six participants never create more than four viewports',()=>{const views=new MultiplayerCamera().update(Array.from({length:6},(_,i)=>p(i,i*1600,i%2*1800)),640,400,0);assert.equal(views.length,4);assert.equal(new Set(views.flatMap(v=>v.players.map(p=>p.id))).size,6);});
test('all layouts occupy the canvas without overlaps or a blank fourth slot',()=>{for(const count of [1,2,3,4])for(const twoLayout of ['auto','vertical','horizontal'])for(const threeLayout of ['wide','tall']){const views=cameraRects(count,320,210,{...S,twoLayout,threeLayout});assert.equal(views.length,count);for(const a of views){assert.ok(a.w>0&&a.h>0&&a.x+a.w<=320&&a.y+a.h<=210);for(const b of views)if(a!==b)assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);}if(count===3)assert.ok(views.some(v=>v.w===320||v.h===210));}});
test('settings sanitize corrupt values and keep the zoom range ordered',()=>{const s=normalizeCameraSettings({minZoom:2,maxZoom:.5,mergeRatio:99,padding:'broken',twoLayout:'diagonal'});assert.equal(s.minZoom,2);assert.equal(s.maxZoom,2);assert.equal(s.mergeRatio,.95);assert.equal(s.padding,S.padding);assert.equal(s.twoLayout,'auto');});
test('jumping headroom participates in group fit and targets stay finite',()=>{const a=cameraFit([p(1,50,50),{...p(2,50,50),jumpHeight:160}],320,210);assert.ok(a.y<50);assert.ok(Number.isFinite(a.zoom));});
test('disabling automatic split retains one camera',()=>assert.equal(new MultiplayerCamera().update([p(1,0),p(2,9000)],640,400,0,{...S,enabled:false}).length,1));

test('overlapping coordinates in different expedition rooms still require separate panes',()=>{
 const camera=new MultiplayerCamera(),settings={...S,enabled:false};
 const alice={...p(1,100),wildLandsRoom:'hogwarts-floor-1'},bob={...p(2,100),wildLandsRoom:'hogwarts-floor-2'};
 const views=camera.update([alice,bob],640,400,.016,settings);
 assert.deepEqual(views.map(view=>view.players.map(player=>player.id)),[[1],[2]]);
 assert.equal(camera.mergeProgress,0);
 bob.wildLandsRoom='hogwarts-floor-1';
 assert.deepEqual(camera.update([alice,bob],640,400,.016,settings).map(view=>view.players.map(player=>player.id)),[[1,2]]);
});

test('surface players stay together while travelers get distinct map panes',()=>{
 const players=[{...p(1,100),wildLandsRoom:null},{...p(2,100),wildLandsRoom:'diagon'},p(3,100),{...p(4,100),wildLandsRoom:'hogwarts-divination'}];
 const camera=new MultiplayerCamera();
 for(let frame=0;frame<25;frame++){
  const views=camera.update(players,640,400,.1);
  assert.deepEqual(views.map(view=>view.players.map(player=>player.id)),[[1,3],[2],[4]]);
 }
});

test('each of six different rooms has a visible pane',()=>{
 const players=Array.from({length:6},(_,i)=>({...p(i,100),wildLandsRoom:i===0?null:`room-${i}`}));
 const views=new MultiplayerCamera().update(players,640,400,.1);
 assert.equal(views.length,6);
 assert.deepEqual(views.flatMap(view=>view.players),players);
 assert.ok(views.every(view=>view.w>0&&view.h>0&&view.x+view.w<=640&&view.y+view.h<=400));
});

test('player view slots follow roster order even when players cross screen axes',()=>{const players=[p(1,1600,1600),p(2,0,1600),p(3,1600,0),p(4,0,0)],views=new MultiplayerCamera().update(players,640,400,0);assert.deepEqual(views.map(v=>v.players[0].id),[1,2,3,4]);});

test('full regroup presents one completely aligned split frame before removing the divider',()=>{const c=new MultiplayerCamera(),ps=[p(1,0),p(2,2000)];c.update(ps,640,400,0);ps[1].x=20;let aligned=false;for(let i=0;i<15;i++){const views=c.update(ps,640,400,.1);if(views.length===2&&c.mergeProgress===1)aligned=true;if(views.length===1){assert.ok(aligned);return;}}assert.fail('never regrouped');});

test('fade duration is independent of a longer regroup dwell',()=>{const c=new MultiplayerCamera(),s={...S,mergeDelay:1,mergeFade:.2},ps=[p(1,0),p(2,2000)];c.update(ps,640,400,0,s);ps[1].x=20;c.update(ps,640,400,0,s);for(let i=0;i<7;i++)c.update(ps,640,400,.1,s);assert.equal(c.mergeProgress,0);c.update(ps,640,400,.2,s);assert.ok(Math.abs(c.mergeProgress-.5)<.0001);});

test('returning players stay split through the wide range on either axis',()=>{
 for(const axis of ['x','y']){
  const c=new MultiplayerCamera(),ps=[p(1,0,0),p(2,0,0)],s={...S,gameplayScale:true};
  const size=axis==='x'?640:400;
  const draw=()=>c.update(ps,640,400,.1,s);
  ps[1][axis]=Math.floor(size/S.minZoom-2*S.padding);
  assert.equal(draw().length,1);
  ps[1][axis]++;
  assert.equal(draw().length,2);
  ps[1][axis]=size-2*S.padding+10;
  for(let i=0;i<15;i++)assert.equal(draw().length,2);
  assert.equal(c.mergeProgress,0);
  ps[1][axis]=Math.floor(size*S.mergeRatio-2*S.padding);
  for(let i=0;i<12;i++)draw();
  const views=draw();
  assert.equal(views.length,1);
  assert.equal(views[0].camera.zoom,1);
 }
});
test('a reserved panel narrows the reunion range and small views allow adjacent players',()=>{
 const c=new MultiplayerCamera(),ps=[p(1,0),p(2,1200)];
 const settle=(distance,sharedWidth)=>{
  ps[1].x=distance;
  for(let i=0;i<15;i++)c.update(ps,640,400,.1,{...S,gameplayScale:true,sharedWidth});
  return c.groups.length;
 };
 assert.equal(settle(1200,640),2);
 assert.equal(settle(300,320),2);
 assert.equal(settle(30,180),1);
});
