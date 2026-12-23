import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {sampleTrainRoute} from '../src/train-track.mjs';
import {nativeWildIceDepthAt,nativeWildIceSubstrateDepthAt,hitNativeWildIce,tickNativeWildIceHeat} from '../src/wild-native-biomes.mjs';
import {wildIceMeltAt,wildIceRenderPatches,hitWildIce,WILD_ICE_BREAK_HITS} from '../src/wild-ice-heat.mjs';
import {wildIceRailAt,wildIceOverheadAt,wildIceIndoorFloorAt} from '../src/wild-ice-rail-cover.mjs';
import {ICE_CELL} from '../src/ice-thermal.mjs';
import {stationHardscapeHeightAt} from '../src/railway-station.mjs';
import {updateTrainWater,trainWorldBlocked} from '../src/train-test.mjs';
import {waterAt} from '../src/environment.mjs';
import {HOGSMEADE_BUILDINGS} from '../src/hogsmeade-layout.mjs';

function make(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');
 g.start();g.persist=()=>{};g.onSound=()=>{};enterWildLands(g,{persistent:true});const t=g.trainTest;
 t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 p.equipment.hand1=p.equipment.hand2=null;
 return {g,p,t};
}
const place=(p,q)=>Object.assign(p,{x:q.x,y:q.y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,breath:20,ui:null});
const tick=(g,n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
const center=(x,y)=>({x:Math.floor(x/ICE_CELL)*ICE_CELL+ICE_CELL/2,y:Math.floor(y/ICE_CELL)*ICE_CELL+ICE_CELL/2});
const patch=(t,p)=>wildIceRenderPatches(t).find(v=>p.x>=v.x&&p.x<v.x+ICE_CELL&&p.y>=v.y&&p.y<v.y+ICE_CELL);
test('Frostmere actual rail over ice is an unbreakable ceiling, not a dam across connected lake water',()=>{
 const {g,p,t}=make(),q=sampleTrainRoute(t.route,7632),n={x:-Math.sin(q.a),y:Math.cos(q.a)};
 const start=center(q.x-50*n.x,q.y-50*n.y);
 assert.equal(nativeWildIceDepthAt(t,start.x,start.y),'water');
 assert.ok(wildIceRailAt(t,q.x,q.y));
 assert.equal(nativeWildIceSubstrateDepthAt(t,q.x,q.y),'water');
 assert.equal(nativeWildIceDepthAt(t,q.x,q.y),null);
 place(p,start);
 for(let i=0;i<WILD_ICE_BREAK_HITS;i++)hitNativeWildIce(t,p.x,p.y);
 assert.ok(wildIceMeltAt(t,p.x,p.y)); updateTrainWater(t,p);assert.ok(p.swimming);
 for(let i=0;i<60&&((p.x-q.x)*n.x+(p.y-q.y)*n.y)<-3;i++)tick(g,1,{...n,attack:true});
 assert.ok(wildIceRailAt(t,p.x,p.y)&&p.swimming&&p.underWildIce&&p.underBridge,'swam onto rail-covered lake from actual opening');
 const under={x:p.x,y:p.y},breath=p.breath;
 for(let i=0;i<12;i++){tick(g,2,{jump:true});tick(g,1);assert.ok(p.swimming&&p.underWildIce&&!p.jumpHeight);}
 assert.ok(p.breath<breath&&p.diveDepth>=.65);
 assert.equal(patch(t,under),undefined,'no fracture underneath solid rail');
 for(let i=0;i<70&&(wildIceRailAt(t,p.x,p.y)||nativeWildIceDepthAt(t,p.x,p.y)!=='water');i++)tick(g,1,n);
 assert.ok(!wildIceRailAt(t,p.x,p.y)&&p.swimming&&p.underWildIce,'reached connected opposite side');
 assert.ok(((p.x-q.x)*n.x+(p.y-q.y)*n.y)>25);
 for(let i=0;i<WILD_ICE_BREAK_HITS;i++){tick(g,2,{jump:true});tick(g,1);}
 assert.ok(wildIceMeltAt(t,p.x,p.y)&&p.swimming&&!p.underWildIce,'broke out of uncovered ice');
 tick(g,20);assert.ok(p.diveDepth<.12);
});
test('Frostmere raised station deck stays dry and solid over a deliberately opened substrate tile',()=>{
 const {g,p,t}=make(),q={x:7666.812331779271,y:4270.04291433162};
 assert.ok(stationHardscapeHeightAt(t.design,q.x,q.y)>0&&wildIceOverheadAt(t,q.x,q.y));
 assert.equal(nativeWildIceSubstrateDepthAt(t,q.x,q.y),'water');assert.equal(nativeWildIceDepthAt(t,q.x,q.y),null);
 for(let i=0;i<WILD_ICE_BREAK_HITS;i++)hitWildIce(t,q.x,q.y,'water');
 assert.ok(wildIceMeltAt(t,q.x,q.y),'forced underlying cell (fixture for partial overlap)');
 place(p,q);updateTrainWater(t,p);assert.equal(waterAt(g,p.x,p.y),'grass');assert.ok(!p.swimming&&!p.underWildIce&&p.trainGround>0);
 p.swimming=true;p.diveDepth=.8;updateTrainWater(t,p);
 assert.ok(p.swimming&&p.underWildIce&&p.underBridge);
 assert.equal(hitNativeWildIce(t,p.x,p.y),false);assert.equal(p.jumpHeight,0);
});
test('real Three Broomsticks wooden floor and other Hogsmeade interiors cannot melt with a held heat source',()=>{
 const {g,p,t}=make();
 for(const q of HOGSMEADE_BUILDINGS){
  place(p,q);p.equipment.hand1='torch';
  assert.ok(wildIceIndoorFloorAt(t,p.x,p.y));
  assert.equal(nativeWildIceSubstrateDepthAt(t,p.x,p.y),null);
  assert.equal(nativeWildIceDepthAt(t,p.x,p.y),null);
  for(let i=0;i<12;i++){tickNativeWildIceHeat(g);t.time+=.15;}
  assert.ok(!wildIceMeltAt(t,p.x,p.y));assert.equal(waterAt(g,p.x,p.y),'grass');
  assert.equal(patch(t,p),undefined);
 }
});
