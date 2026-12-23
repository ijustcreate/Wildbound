import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {arrowBeyondWorld} from '../src/projectile-range.mjs';
import {TWILIGHT_MAP_BOUNDS} from '../src/wildbound-twilight-edge.mjs';
import {projectedAimTrajectory} from '../src/bow-aim.mjs';
import {rangedLaunchOrigin} from '../src/ranged-launch.mjs';
import {count} from '../src/items.mjs';
function setup(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Archer');g.start();g.persist=()=>{};g.onSound=()=>{};
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 g.enemies=[];g.scenery=[];
 return {g,p};
}
function arm(g,p,x,y,dx=1,dy=0){
 Object.assign(p,{x,y,faceX:dx,faceY:dy,hp:100,charge:1.2,bowAiming:true,swimming:false,trainRide:null,ui:null,equipment:{hand1:'bow'},inventory:[{type:'arrow',qty:10}],jumpHeight:0,jumpVelocity:0,groundHeight:0,trainVisualLift:0});
 g.arrows=[];g.loot=[];g.enemies=[];
}
function assertClearRange(g,p,at){
 const origin=rangedLaunchOrigin(p,g.time,'bow',{world:g,charge:1.2});
 assert.ok(!arrowBeyondWorld(g,origin.x,origin.y));
 const guide=projectedAimTrajectory(p,{origin,direction:{x:p.faceX,y:p.faceY},kind:'bow',charge:1.2,world:g});
 assert.ok(guide.at(-1).distance>=95,at+' projected aim unexpectedly ended at feet');
 assert.ok(g.fireArrow(p,1.2));assert.equal(count(p,'arrow'),9);
 const shot=g.arrows[0],start={x:shot.x,y:shot.y};
 g.tickProjectiles(.05);
 assert.equal(g.arrows.length,1,at+' shot disappeared on first frame');
 assert.ok(Math.hypot(shot.x-start.x,shot.y-start.y)>20);
 assert.equal(g.loot.length,0,at+' premature ground pickup');
 for(let i=0;i<3;i++)g.tickProjectiles(.05);
 assert.ok(Math.hypot(shot.x-start.x,shot.y-start.y)>85,at+' shot did not travel');
}
test('Actual north desert and northern Wilds arrows fly normally instead of dropping at the bow',()=>{
 const {g,p}=setup();
 for(const [name,x,y] of [['desert',9010,-936],['northern',9600,-6200],['Frostmere',8790,2570],['east coast',17200,1500]]){
  arm(g,p,x,y);assertClearRange(g,p,name);
 }
});
test('Wilds arrow guide boundary matches the actual surface map and classic/lobby boundaries remain intact',()=>{
 const {g}=setup(),b=TWILIGHT_MAP_BOUNDS;
 assert.equal(arrowBeyondWorld(g,9010,-1000),false);
 assert.equal(arrowBeyondWorld(g,b.left+2,(b.top+b.bottom)/2),false);
 assert.equal(arrowBeyondWorld(g,b.right+1,0),true);
 assert.equal(arrowBeyondWorld(g,9000,b.top-1),true);
 assert.equal(arrowBeyondWorld(g,9000,b.bottom+1),true);
 assert.equal(arrowBeyondWorld({},400,-5),true);
 assert.equal(arrowBeyondWorld({},400,400),false);
 assert.equal(arrowBeyondWorld({trainTest:{design:{width:800,height:500}}},810,250),true);
});
test('North desert real target takes damage before grounded arrow drop',()=>{
 const {g,p}=setup();arm(g,p,9010,-936);
 const target={id:90101,x:9130,y:-936,hp:100,maxHp:100,kind:'skeleton'};
 g.enemies=[target];assert.ok(g.fireArrow(p,.4));
 for(let i=0;i<35&&target.hp===100;i++)g.tickProjectiles(.025);
 assert.ok(target.hp<100,'north arrow did not damage a real target');
});

