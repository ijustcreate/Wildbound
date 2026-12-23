import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {nativeWildIceDepthAt,tickNativeWildIceHeat} from '../src/wild-native-biomes.mjs';
import {wildIceMeltDepthAt,wildIceRenderPatches} from '../src/wild-ice-heat.mjs';
import {wildIceRailAt,wildIceSurfaceProtectedAt} from '../src/wild-ice-rail-cover.mjs';
import {sampleTrainRoute} from '../src/train-track.mjs';
import {tickVehicleEffects,enterOrExitHouseVehicle} from '../src/house-vehicles.mjs';
import {tickVehicleIceLoad} from '../src/vehicle-ice-load.mjs';
import {waterAt} from '../src/environment.mjs';
import {classicIceMeltDepthAt} from '../src/ice-thermal.mjs';

function make(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice motorist');
 g.start();g.persist=()=>{};g.onSound=()=>{};enterWildLands(g,{persistent:true});const t=g.trainTest;
 t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];p.equipment.hand1=p.equipment.hand2=null;
 return {g,p,t};
}
const car=(p,x,y,extra={})=>({id:'test-car',x,y,w:96,h:144,speed:0,heading:.37,seats:{driver:p.id},occupiedBy:p.id,engineOn:true,...extra});
function tick(g,v,n,move=0){for(let i=0;i<n;i++){g.time+=.05;g.trainTest.time+=.05;v.x+=move;tickVehicleEffects(g,v,.05);}}
test('fast crossing keeps native deep ice intact; a later stationary load opens physical connected hole once and ejects riders into it',()=>{
 const {g,p,t}=make();const v=car(p,8700,2570,{speed:120});const q=g.addPlayer('pad:0');v.seats.front=q.id;
 let splashes=0;g.onSound=name=>{if(name==='splash')splashes++;};g.house={vehicles:[v],pools:[],floors:[],walls:[],doors:[],furniture:[],trees:[]};Object.assign(p,{vehicleId:v.id,x:v.x,y:v.y});Object.assign(q,{vehicleId:v.id,x:v.x,y:v.y});
 assert.equal(nativeWildIceDepthAt(t,v.x,v.y),'water');
 tick(g,v,40,6);
 assert.equal(wildIceRenderPatches(t).length,0);assert.ok(!v.submerging);
 v.speed=0;
 tick(g,v,17);assert.equal(wildIceMeltDepthAt(t,v.x,v.y),null);assert.ok(wildIceRenderPatches(t).some(c=>!c.open&&c.progress>=.4));
 tick(g,v,4);assert.equal(wildIceMeltDepthAt(t,v.x,v.y),'water');assert.ok(v.submerging&&v.waterEntry.ice);
 const open=wildIceRenderPatches(t).filter(c=>c.open);assert.ok(open.length>20&&open.length<150);
 assert.ok(open.every(c=>!wildIceSurfaceProtectedAt(t,c.x+8,c.y+8)));
 assert.equal(enterOrExitHouseVehicle(g,p),true);assert.equal(p.vehicleId,v.id);
 tick(g,v,80);assert.ok(v.ridersEjected&&v.sink===1);for(const rider of [p,q]){assert.equal(rider.vehicleId,null);assert.ok(rider.swimming);assert.equal(waterAt(g,rider.x,rider.y),'water');}
 const exits=[p.x,p.y,q.x,q.y];tick(g,v,20);assert.deepEqual([p.x,p.y,q.x,q.y],exits);assert.equal(v.occupiable,false);assert.equal(splashes,1,'one vehicle entry splash');
});
test('protected rail/platform and floating vehicles do not fracture native ice',()=>{
 const {g,p,t}=make(),r=sampleTrainRoute(t.route,7632),station={x:7666.812331779271,y:4270.04291433162};
 assert.ok(wildIceRailAt(t,r.x,r.y));
 for(const loc of [r,station]){const v=car(p,loc.x,loc.y);tick(g,v,35);assert.equal(wildIceMeltDepthAt(t,v.x,v.y),null);assert.ok(!v.submerging);}
 const v=car(p,8790,2570,{hover:true});tick(g,v,35);
 assert.equal(wildIceRenderPatches(t).length,0);
});
test('shallow native shore and Classic ice open without sinking',()=>{
 const {g,p,t}=make();const v=car(p,9200,5712,{w:64,h:100});
 assert.equal(nativeWildIceDepthAt(t,v.x,v.y),'shallow');
 tick(g,v,22);assert.equal(wildIceMeltDepthAt(t,v.x,v.y),'shallow');assert.ok(!v.submerging);
 const classic={generatedEnvironment:'ice',terrain:Array(2500).fill('ice'),time:0};const cv=car(p,800,800);
 for(let i=0;i<20;i++)tickVehicleIceLoad(classic,cv,.05);
 assert.equal(classicIceMeltDepthAt(classic,800,800),'shallow');assert.ok(!cv.submerging);
});

test('actual motion, not throttle or indicated speed, determines load',()=>{
 const {g,p,t}=make();
 const v=car(p,8700,2570,{speed:120});
 // A blocked vehicle may report engine speed without any translation.
 tick(g,v,22);assert.ok(v.submerging&&v.waterEntry.ice);
 const coasting=car(p,8810,2710,{speed:0});
 tick(g,coasting,30,6);
 assert.ok(!coasting.submerging);assert.equal(wildIceMeltDepthAt(t,coasting.x,coasting.y),null);
});
