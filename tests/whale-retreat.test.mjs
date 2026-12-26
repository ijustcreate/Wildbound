import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {tickWhaleOcean,whaleShadowPose,oceanWhaleEligible,WHALE_ROOM} from '../src/whale.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
function setup(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.persist=()=>{};enterWildLands(g,{persistent:true});g.trainTest.preparing=false;Object.assign(p,{x:3400,y:-1600,hp:100,swimming:true,jumpHeight:0,room:null});return {g,p};}
const advance=(g,p,n,opts)=>{for(let i=0;i<n;i++)tickWhaleOcean(g,p,.1,opts);};
test('a jump retains the same hunt, sinks smoothly, then resumes progress',()=>{
 const {g,p}=setup();advance(g,p,110);const h=p.whaleHunt,age=h.age,x=h.x,y=h.y,before=whaleShadowPose(h);
 p.jumpHeight=14;p.swimming=false;advance(g,p,5);
 assert.equal(p.whaleHunt,h);assert.equal(h.age,age);assert.ok(Math.hypot(h.x-x,h.y-y)<50,'gentle residual swimming during leap');
 const descending=whaleShadowPose(h);assert.ok(descending.scale<before.scale&&descending.opacity<before.opacity&&descending.opacity>0);
 advance(g,p,10);assert.ok(whaleShadowPose(h).opacity>.5,'short water breaks keep the whale visibly present');assert.equal(h.age,age);
 p.swimming=true;p.jumpHeight=0;advance(g,p,5);assert.equal(p.whaleHunt,h);assert.ok(whaleShadowPose(h).opacity>0);assert.equal(h.age,age);
 advance(g,p,20);assert.ok(h.age>age);assert.equal(p.room,null);
});
test('an airborne escape at the swallow threshold cannot trigger the belly; landing re-emerges before chase',()=>{
 const {g,p}=setup();advance(g,p,179);const h=p.whaleHunt;assert.ok(h.age>=17);
 advance(g,p,3,{evade:true});assert.equal(p.whaleHunt,h);assert.equal(p.room,null);
 assert.ok(whaleShadowPose(h).age<17);
 p.swimming=false;p.jumpHeight=12;advance(g,p,30);assert.equal(p.room,null);assert.equal(p.whaleHunt,h);
 p.swimming=true;p.jumpHeight=0;advance(g,p,5);assert.equal(p.room,null);assert.equal(p.whaleHunt,h);
 advance(g,p,40);assert.equal(p.room,WHALE_ROOM);assert.equal(p.whaleHunt,undefined);
});
test('swimming eligibility rejects jumping and forced vehicle travel, while actual scene exit/death clears retained hunt',()=>{
 const {g,p}=setup();advance(g,p,50);p.jumpHeight=1;assert.equal(oceanWhaleEligible(g,p),false);p.jumpHeight=0;p.vehicleId='boat';assert.equal(oceanWhaleEligible(g,p),false);
 const h=p.whaleHunt;advance(g,p,1);assert.equal(p.whaleHunt,h);p.vehicleId=null;p.swimming=false;p.x=19000;p.y=6000;advance(g,p,1);assert.equal(p.whaleHunt,undefined);
 Object.assign(p,{x:3400,y:-1600,swimming:true});advance(g,p,40);p.hp=0;advance(g,p,1);assert.equal(p.whaleHunt,undefined);
 p.hp=100;advance(g,p,40);p.room='whale-stomach';advance(g,p,1);assert.equal(p.whaleHunt,undefined);
});
test('two swimmers keep independent hunts; a saved dive does not turn into an instant swallow',()=>{
 const {g,p}=setup(),q=g.addPlayer('pad:0');
 Object.assign(q,{x:10800,y:-4300,swimming:true,hp:100,room:null});advance(g,p,85);advance(g,q,40);
 p.swimming=false;advance(g,p,8);assert.ok(p.whaleHunt.depth>0);assert.equal(q.whaleHunt.depth,0);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),rp=restored.players[0];
 assert.ok(rp.whaleHunt&&rp.whaleHunt.depth>0);rp.swimming=true;rp.jumpHeight=0;tickWhaleOcean(restored,rp,.1);
 assert.equal(rp.room,null);assert.ok(rp.whaleHunt.depth>=0);
});

test('moving swimmer is pursued with a bounded turn and coherent forward motion instead of orbit teleport',()=>{
 const {g,p}=setup();p.faceX=1;p.faceY=0;advance(g,p,1);const h=p.whaleHunt,start=Math.hypot(p.x-h.x,p.y-h.y);let last={x:h.x,y:h.y,angle:h.angle};
 for(let i=0;i<95;i++){p.x+=2.4;advance(g,p,1);assert.equal(p.whaleHunt,h);const ds=Math.hypot(h.x-last.x,h.y-last.y),turn=Math.abs(Math.atan2(Math.sin(h.angle-last.angle),Math.cos(h.angle-last.angle)));assert.ok(ds<=13);assert.ok(turn<=.23);last={x:h.x,y:h.y,angle:h.angle};}
 assert.ok(Math.hypot(p.x-h.x,p.y-h.y)<start);assert.ok((p.x-h.x)*Math.cos(h.angle)+(p.y-h.y)*Math.sin(h.angle)>0,'head points toward swimmer');
});
test('expired lunge cannot swallow a swimmer when the whale is still distant',()=>{
 const {g,p}=setup();advance(g,p,1);Object.assign(p.whaleHunt,{age:22.95,x:p.x-800,y:p.y,angle:0,speed:0});advance(g,p,1);assert.equal(p.room,null);assert.equal(p.whaleHunt,undefined);assert.ok(p.whaleCooldown>0);
});
