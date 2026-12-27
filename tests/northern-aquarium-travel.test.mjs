import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {northernAquariumRoute,northernAquariumTube,squidWaterBlocked} from '../src/northern-squid-water.mjs';
import {trainWorld} from '../src/train-track.mjs';
import {railAquariumViewer} from '../src/northern-rail.mjs';
import {tunnelProjection,nearestReefSwimPoint} from '../src/northern-aquarium-travel.mjs';
import {railwaySurface} from '../src/railway-water.mjs';
import {trainPrompt} from '../src/train-test.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
function setup(guest=false){const g=new Game(()=>.4,{deferWorld:true}),p=g.addPlayer('keyboard','Reef explorer');if(guest)g.addPlayer('gamepad0','Guest');g.start();g.persist=()=>{};enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);return {g,p,t};}
const tick=(g,n=1,input={})=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:input});};
function place(p,q){Object.assign(p,q,{room:null,ui:null,swimming:false,trainDeck:false,underBridge:false,trainGround:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,diveDepth:0,breath:20,charge:0,consumeInput:false});delete p.trainRide;delete p.northernAquarium;delete p.northernTunnel;}
test('surface stays ordinary until a continuous three-second dive regardless of breath; reef and surface use same coordinates',()=>{
 const {g,p,t}=setup();const q=nearestReefSwimPoint(t,{x:7080,y:-4610});assert.ok(q);place(p,q);
 tick(g,10);assert.ok(p.swimming);assert.equal(p.northernAquarium,undefined);
 assert.equal(railAquariumViewer(g,[p],[p.id],[]),null);
 tick(g,60);assert.equal(p.breath,20);assert.equal(p.northernAquarium,undefined);
 tick(g,35,{attack:true});assert.equal(p.northernAquarium,undefined);tick(g,5);tick(g,58,{attack:true});assert.equal(p.northernAquarium,undefined);
 tick(g,3,{attack:true});assert.ok(p.northernAquarium);assert.ok(p.breath>15&&p.breath<18);
 assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1);
 assert.equal(railAquariumViewer(g,[p],[p.id],[]),p);
 const before=p.breath;tick(g,20);assert.ok(p.northernAquarium);assert.ok(p.breath<before-.9);
 const from={x:p.x,y:p.y};tick(g,10,{x:1});
 assert.ok(p.x>from.x||p.y!==from.y);assert.ok(!squidWaterBlocked(t,p.x,p.y,8));
 const position={x:p.x,y:p.y},remaining=p.breath;tick(g,1,{jump:true});
 assert.equal(p.northernAquarium,undefined);assert.ok(p.swimming);assert.equal(p.diveDepth,0);
 assert.ok(Math.hypot(p.x-position.x,p.y-position.y)<1);assert.equal(p.breath,remaining);
 tick(g,5);assert.ok(p.breath>remaining);
});
test('portal mouths admit walking/interacting onto actual glass corridor at native scale and keep guest on surface',()=>{
 const {g,p,t}=setup(true),guest=g.players[1];const tube=northernAquariumTube(northernAquariumRoute(t));assert.ok(tube.length>2);
 for(const [q,sign] of [[tube[0],1],[tube.at(-1),-1]]){
  place(p,trainWorld(q,-sign*38,0));p.tunnelMouthAfter=0;
  const guestAt={x:guest.x,y:guest.y};assert.match(trainPrompt(g,p),/Enter glass tunnel/);
  tick(g,1,{interact:true});
  assert.ok(p.northernTunnel);assert.equal(p.swimming,false);assert.equal(p.breath,20);assert.ok(tunnelProjection(t,p.x,p.y).distance<25);
  assert.equal(railAquariumViewer(g,[p,guest],[p.id],[]),p);assert.equal(railAquariumViewer(g,[p,guest],[guest.id],[]),null);
  const before={x:p.x,y:p.y};tick(g,10,{x:Math.cos(q.a)*sign,y:Math.sin(q.a)*sign});
  assert.ok(length(p,before)>20);assert.ok(p.northernTunnel&&!p.swimming);
  assert.ok(tunnelProjection(t,p.x,p.y).distance<61);
  assert.ok(length(guest,guestAt)<1);
  // Exit with reverse input along the same rail corridor.
  for(let i=0;i<40&&p.northernTunnel;i++)tick(g,1,{x:-Math.cos(q.a)*sign,y:-Math.sin(q.a)*sign});
  assert.equal(p.northernTunnel,undefined);assert.equal(railwaySurface(t.design,p.x,p.y),'grass');
  tick(g,1);
 }
});
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test('underwater state survives checkpoint and empty breath washes ashore',()=>{
 const {g,p,t}=setup();const q=nearestReefSwimPoint(t,{x:7080,y:-4610});place(p,q);
 tick(g,5);for(let i=0;i<130&&!p.northernAquarium;i++)tick(g,1,{attack:true});assert.ok(p.northernAquarium);
 p.breath=.1;
 const copy=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));const swimmer=copy.players[0];copy.persist=()=>{};copy.trainTest.preparing=false;copy.trainTest.streamDisabled=true;stopRailwayStream(copy.trainTest);
 assert.equal(swimmer.northernAquarium,true);assert.equal(swimmer.breath,.1);
 tick(copy,4);
 assert.ok(swimmer.hp>0);assert.equal(swimmer.northernAquarium,undefined);assert.equal(swimmer.swimming,false);
 assert.equal(swimmer.breath,20);assert.equal(swimmer.field.aquariumWashouts,1);assert.equal(railwaySurface(copy.trainTest.design,swimmer.x,swimmer.y),'grass');
});
