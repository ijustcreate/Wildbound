import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {TWILIGHT_PYRAMID_CHAMBER as C,TWILIGHT_PYRAMID_ROOM as ROOM,TWILIGHT_PYRAMID_EXIT} from '../src/twilight-pyramid-layout.mjs';
import {MOONWALKER_SHOES} from '../src/wildbound-desktop-items.mjs';
import {prismContactVelocity,PRISM_DEFAULT_SPEED,PRISM_MAX_SPEED,captureVoidPrismContacts,tickVoidPrismSpin,voidPrismMotion} from '../src/void-prism-spin.mjs';
const point=a=>({x:C.x+27*Math.cos(a),y:C.y+27*Math.sin(a)});
const actor=(id,a=0)=>({id,...point(a),hp:100,wildLandsRoom:ROOM,twilightReality:true,field:{}});
const mock=players=>({phase:'play',time:0,trainTest:{design:{wildLands:true,activeRoom:ROOM},expeditionRoomActors:{}},players});
function move(g,p,a,dt=.05){const before=captureVoidPrismContacts(g);Object.assign(p,point(a));g.time+=dt;tickVoidPrismSpin(g,before,dt);}
test('actual signed tangential movement pushes, radial / teleport / airborne movement does not',()=>{
 const p=actor(1),sample={p,...point(0),canPush:true};
 assert.ok(prismContactVelocity(sample,{...p,...point(.12)},.05).speed>0);
 assert.ok(prismContactVelocity(sample,{...p,...point(-.12)},.05).speed<0);
 assert.equal(prismContactVelocity(sample,{...p,x:C.x+30,y:C.y},.05),null);
 assert.equal(prismContactVelocity(sample,{...p,...point(Math.PI)},.05),null);
 assert.equal(prismContactVelocity(sample,{...p,...point(.12),jumpHeight:60},.05),null);
});
test('multiple contacts average target speed, momentum persists and wisps lag reversals',()=>{
 const p=actor(1),q=actor(2,Math.PI),g=mock([p,q]);tickVoidPrismSpin(g,[],0);
 assert.equal(voidPrismMotion(g).speed,PRISM_DEFAULT_SPEED);
 for(let i=1;i<45;i++){const before=captureVoidPrismContacts(g);Object.assign(p,point(i*.13));Object.assign(q,point(Math.PI+i*.13));g.time+=.05;tickVoidPrismSpin(g,before,.05);}
 const fast=voidPrismMotion(g);assert.ok(fast.speed>.36&&fast.speed<=PRISM_MAX_SPEED);
 const before=captureVoidPrismContacts(g);Object.assign(p,point(44*.13-.13));Object.assign(q,point(Math.PI+44*.13-.13));g.time+=.05;tickVoidPrismSpin(g,before,.05);
 const reversing=voidPrismMotion(g);assert.ok(reversing.speed<fast.speed&&reversing.wispSpeed>reversing.speed&&Math.abs(reversing.wispTwist-fast.wispTwist)<.06);
 let a=43*.13;for(let i=0;i<40;i++){a-=.13;const old=captureVoidPrismContacts(g);Object.assign(p,point(a));Object.assign(q,point(Math.PI+a));g.time+=.05;tickVoidPrismSpin(g,old,.05);}
 const reversed=voidPrismMotion(g);assert.ok(reversed.speed<-.36&&reversed.wispSpeed<-.25);
 Object.assign(p,{x:C.x+80,y:C.y+80});Object.assign(q,{x:C.x-80,y:C.y-80});
 for(let i=0;i<70;i++){const samples=captureVoidPrismContacts(g);g.time+=.05;tickVoidPrismSpin(g,samples,.05);}
 assert.equal(voidPrismMotion(g).speed,reversed.speed);assert.notEqual(voidPrismMotion(g).turns,reversed.turns);
 p.wildLandsRoom=q.wildLandsRoom=null;g.time+=.05;tickVoidPrismSpin(g,[],.05);
 p.wildLandsRoom=ROOM;g.time+=2;tickVoidPrismSpin(g,[],.05);assert.equal(voidPrismMotion(g,[p]).speed,reversed.speed);
 const solo=mock([actor(9)]);assert.equal(voidPrismMotion(solo).speed,PRISM_DEFAULT_SPEED);
});
test('native game controller walk around prism changes free spin and save/restore retains character preference',()=>{
 const g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','Prism Spin');g.persist=g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;g.openingBoard=false;g.phase='play';enableExpeditionLayers(g);
 Object.assign(p,point(0),{hp:100,wildLandsRoom:ROOM,twilightReality:true});p.equipment.feet=MOONWALKER_SHOES;focusExpeditionLayer(g);
 const step=input=>g.update(.025,{keyboard:input});
 function circle(sign,frames){for(let i=0;i<frames;i++){const dx=p.x-C.x,dy=p.y-C.y,r=Math.hypot(dx,dy)||1;const correction=(r-27)*.05;step({x:-sign*dy/r-dx/r*correction,y:sign*dx/r-dy/r*correction});}}
 circle(1,65);assert.ok(p.field.voidPrismSpin?.speed>.25);circle(-1,85);const speed=voidPrismMotion(g).speed;assert.ok(speed<-.24);
 Object.assign(p,{x:C.x+80,y:C.y+60});for(let i=0;i<15;i++)step({});assert.equal(voidPrismMotion(g).speed,speed);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),copy=restored.players[0];assert.equal(copy.field.voidPrismSpin.speed,speed);assert.equal(voidPrismMotion(restored).speed,speed);
 // Use real exit and re-enter partition, no game-global speed leakage.
 Object.assign(p,TWILIGHT_PYRAMID_EXIT);step({interact:true});assert.equal(p.wildLandsRoom,null);assert.equal(p.field.voidPrismSpin.speed,speed);
 p.wildLandsRoom=ROOM;Object.assign(p,{x:C.x,y:C.y+55});focusExpeditionLayer(g);step({});assert.equal(voidPrismMotion(g).speed,speed);
});
