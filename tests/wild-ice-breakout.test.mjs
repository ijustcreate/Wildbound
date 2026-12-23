import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';import {stopRailwayStream} from '../src/railway-stream.mjs';
import {ICE_CELL} from '../src/ice-thermal.mjs';import {underIceDepthFraction} from '../src/wild-ice-depth.mjs';import {hitWildIce,hitWildIceCeiling,wildIceRenderPatches,wildIceMeltAt} from '../src/wild-ice-heat.mjs';
import {nativeWildIceDepthAt,nativeWildIceSubstrateDepthAt,tickNativeWildIceHeat,hitNativeWildIce} from '../src/wild-native-biomes.mjs';
import {updateTrainWater} from '../src/train-test.mjs';import {wildIceSurfaceProtectedAt} from '../src/wild-ice-rail-cover.mjs';import {sampleTrainRoute} from '../src/train-track.mjs';
const mock=()=>({time:0,design:{wildLands:true}}),open=t=>wildIceRenderPatches(t).filter(p=>p.open),snap=n=>Math.floor(n/ICE_CELL)*ICE_CELL+ICE_CELL/2;
const nine=(x,y)=>Array.from({length:9},(_,i)=>[x+((i%3)-1)*16,y+(Math.floor(i/3)-1)*16]);
const place=(p,x,y)=>{Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:true,underWildIce:false,underBridge:false,trainGround:0,diveDepth:.65,breath:20,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});p.equipment.hand1=p.equipment.hand2=null;};
function setup(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice diver');g.start();g.persist=()=>{};g.onSound=()=>{};enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];return{g,p,t};}
const tick=(g,input={},n=1)=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
const impact=g=>{tick(g,{jump:true},2);tick(g);};
const box=v=>({w:Math.max(...v.map(a=>a.x+ICE_CELL))-Math.min(...v.map(a=>a.x)),h:Math.max(...v.map(a=>a.y+ICE_CELL))-Math.min(...v.map(a=>a.y))});
test('tenth native jump hit creates identical moderate connected openings above and below, with deterministic uneven radial cracks',()=>{
 const below=mock(),above=mock(),depth=()=> 'water';
 for(let i=1;i<=10;i++){
  assert.equal(hitWildIceCeiling(below,24,24,depth),i===10);
  assert.equal(hitWildIce(above,24,24,'water',depth),i===10);
  if(i<10)assert.equal(open(below).length,0);
 }
 assert.equal(open(below).length,4);assert.deepEqual(box(open(below)),{w:32,h:32});
 assert.deepEqual(wildIceRenderPatches(above),wildIceRenderPatches(below));
 const cracks=t=>wildIceRenderPatches(t).filter(p=>!p.open&&!p.heat);
 assert.ok(cracks(below).length>=4&&cracks(below).length<=8);
 assert.ok(new Set(cracks(below).map(p=>p.progress)).size>=2);
 const far=mock();for(let i=0;i<10;i++)hitWildIceCeiling(far,120,88,depth);
 assert.notDeepEqual(cracks(far).map(p=>p.progress).sort(),cracks(below).map(p=>p.progress).sort());
 const count=cracks(below).length;below.time=13;assert.ok(cracks(below).length<count||cracks(below).every(p=>p.progress<=.4));
 below.time=30;assert.equal(cracks(below).length,0);
});
test('blocked cardinal neighbors cannot be skipped diagonally; existing openings keep their old timer',()=>{
 const t=mock();const depth=(x,y)=>(x===24&&y===8||x===40&&y===24)?null:'water';for(let i=0;i<10;i++)hitWildIce(t,8,24,'water');t.time=9;const prior=open(t).find(p=>p.x===0&&p.y===16).remaining;
 for(let i=0;i<10;i++)hitWildIceCeiling(t,24,24,depth);
 assert.ok(!wildIceMeltAt(t,24,8)&&!wildIceMeltAt(t,40,24)&&!wildIceMeltAt(t,40,8));
 assert.ok(wildIceMeltAt(t,8,40));assert.equal(open(t).find(p=>p.x===0&&p.y===16).remaining,prior);assert.equal(open(t).length,4);
});
test('actual Wilds underwater jump input opens 32x32, frees swimmers, and refreeze advances outer cells first',()=>{
 const {g,p,t}=setup(),x=8792,y=2584;const q=g.addPlayer('pad:0','Second diver');place(p,x,y);place(q,x+96,y);updateTrainWater(t,p);updateTrainWater(t,q);assert.ok(p.underWildIce&&q.underWildIce);assert.ok(nine(x,y).every(([cx,cy])=>nativeWildIceDepthAt(t,cx,cy)==='water'));
 for(let i=1;i<=10;i++){impact(g);if(i<10){assert.ok(p.underWildIce);assert.equal(open(t).length,0);assert.equal(wildIceRenderPatches(t).find(v=>v.x===x-8&&v.y===y-8).progress,i/10);}}
 assert.deepEqual(box(open(t)),{w:32,h:32});assert.equal(open(t).length,4);const other=open(t).find(v=>v.x!==x-8||v.y!==y-8);place(q,other.x+8,other.y+8);updateTrainWater(t,q);assert.ok(p.swimming&&!p.underWildIce&&q.swimming&&!q.underWildIce);tick(g,{},24);assert.ok(p.diveDepth<.12&&q.diveDepth<.12);
 // Keep one swimmer in the center; the open edge around them reforms first.
 place(q,x+96,y);q.swimming=false;place(p,x,y);p.underWildIce=false;p.diveDepth=0;
 for(let i=0;i<160;i++){t.time+=.15;tickNativeWildIceHeat(g);}
 assert.ok(wildIceMeltAt(t,x,y));assert.ok(open(t).length<4);
 for(let i=0;i<100;i++){t.time+=.15;tickNativeWildIceHeat(g);}assert.ok(wildIceMeltAt(t,x,y));p.diveDepth=.8;for(let i=0;i<100;i++){t.time+=.15;tickNativeWildIceHeat(g);}assert.equal(open(t).length,0);updateTrainWater(t,p);assert.ok(p.underWildIce&&p.swimming);
});
test('actual rail-adjacent native ceiling breakout opens only connected unprotected cells',()=>{
 const {g,p,t}=setup(),rail=sampleTrainRoute(t.route,7632);let point;
 for(let dy=-5;dy<=5&&!point;dy++)for(let dx=-5;dx<=5&&!point;dx++){const x=snap(rail.x)+dx*16,y=snap(rail.y)+dy*16;if(nativeWildIceDepthAt(t,x,y)!=='water')continue;if(nine(x,y).some(([a,b])=>wildIceSurfaceProtectedAt(t,a,b)&&nativeWildIceSubstrateDepthAt(t,a,b)==='water'))point={x,y};}
 assert.ok(point);const protectedCells=nine(point.x,point.y).filter(([a,b])=>wildIceSurfaceProtectedAt(t,a,b));place(p,point.x,point.y);updateTrainWater(t,p);assert.ok(p.underWildIce);for(let i=0;i<10;i++)impact(g);assert.ok(p.swimming&&!p.underWildIce);assert.ok(open(t).length>1&&open(t).length<=4);for(const [a,b]of protectedCells)assert.equal(wildIceMeltAt(t,a,b),false);
});

test('actual deep dive shrinks the native depth fraction and jump cannot fatigue until released and fully risen',()=>{
 const {g,p,t}=setup(),x=8792,y=2584;place(p,x,y);updateTrainWater(t,p);const breath=p.breath;
 tick(g,{attack:true},16);assert.equal(p.diveDepth,1);assert.ok(p.breath<breath);
 impact(g);assert.ok(p.diveDepth>.65);assert.equal(open(t).length,0);assert.equal(wildIceRenderPatches(t).length,0);assert.ok(underIceDepthFraction(p)>0);
 tick(g,{},12);assert.equal(p.diveDepth,.65);assert.equal(underIceDepthFraction(p),0);
 impact(g);assert.equal(wildIceRenderPatches(t).find(v=>v.x===x-8&&v.y===y-8).progress,.1);
 for(let i=0;i<9;i++)impact(g);assert.equal(open(t).length,4);assert.ok(p.swimming&&!p.underWildIce);
});
test('actual ten distinct landings from above open the same moderate native footprint',()=>{
 const {g,p,t}=setup(),x=8792,y=2584;place(p,x,y);p.swimming=false;p.diveDepth=0;
 for(let i=1;i<=10;i++){
  Object.assign(p,{jumpHeight:18,jumpVelocity:-90,jumpPeakHeight:18,jumpAge:.2,landTime:0,groundHeight:0});
  for(let j=0;j<30&&p.jumpHeight;j++)tick(g);
  assert.equal(p.jumpHeight,0);if(i<10)assert.equal(open(t).length,0);
 }
 assert.deepEqual(box(open(t)),{w:32,h:32});assert.equal(open(t).length,4);assert.ok(p.swimming&&!p.underWildIce);
});
