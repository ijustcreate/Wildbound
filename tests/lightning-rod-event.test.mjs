import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';import {stopRailwayStream} from '../src/railway-stream.mjs';
import {trainPrompt,trainInteraction} from '../src/train-test.mjs';
import {wildHomestead,wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {wildBoardCards} from '../src/wild-board-cards.mjs';import {beginBoardEncounter,tickBoardEncounters} from '../src/wild-board-encounters.mjs';
import {rodIsOutdoors,rodPlacement,activeRodStrike,lightningRodPoint} from '../src/homestead-lightning-rod.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
const setup=()=>{const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Rod QA'),other=g.addPlayer('pad:0','Partner');g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true,homeStart:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];const b=t.homesteadBoard={quests:[],treasureMarks:0,pawns:g.players.map(p=>({id:p.id,device:p.device,name:p.name,hp:p.hp,progress:0,boardProgress:0,rolls:0})),turnOrder:[],turn:0,round:1,locked:false,roll:null,rollCooldown:0,event:null},card=wildBoardCards.find(c=>c.id==='wild-8'),point={x:p.x,y:p.y},q=beginBoardEncounter(g,b,card,point,p.id,point);return{g,p,other,t,b,q,card};};
const place=(p,x,y)=>Object.assign(p,{x,y,hp:100,room:null,trainRide:null,swimming:false,wildLandsRoom:null,ui:null,faceX:0,faceY:1,jumpHeight:0,groundHeight:0});
const outside=(g,q)=>{for(let r=32;r<700;r+=16)for(let i=0;i<16;i++){const x=q.rod.origin.x+Math.cos(i*Math.PI/8)*r,y=q.rod.origin.y+Math.sin(i*Math.PI/8)*r;if(rodIsOutdoors(g,x,y))return{x,y}}throw Error('outdoor spot');};
test('one physical rod near actual board, no proximity/old timer completion, explicit pickup by one player, indoor reject, native outdoor place, exact wand loot preserved on reload',()=>{
 const {g,p,other,t,b,q,card}=setup(),board=wildHomesteadBoardTable(t.design);
 assert.equal(q.steps.length,1);assert.ok(Math.hypot(q.rod.x-board.x-board.w/2,q.rod.y-board.y-board.h/2)<95);assert.equal(rodIsOutdoors(g,q.rod.x,q.rod.y),false);
 assert.equal(beginBoardEncounter(g,b,card,p,other.id,p),q);assert.equal(b.quests.length,1);
 place(p,q.rod.x,q.rod.y);for(let i=0;i<80;i++)tickBoardEncounters(g,b,.1,{});assert.equal(q.done,false);assert.equal(g.loot.filter(l=>l.type==='storm_wand').length,0);
 assert.match(trainPrompt(g,p),/TAKE LIGHTNING ROD/);assert.ok(trainInteraction(g,p));assert.equal(q.rod.carrier,p.id);assert.match(trainPrompt(g,p),/CARRY LIGHTNING ROD OUTSIDE/);trainInteraction(g,p);assert.equal(q.done,false);
 place(other,q.rod.x,q.rod.y);assert.ok(!trainPrompt(g,other).includes('TAKE LIGHTNING ROD'));
 const saved=JSON.parse(JSON.stringify(saveSession(g))),restored=restoreSession(saved);restored.persist=restored.onSound=()=>{};restored.trainTest.streamDisabled=true;stopRailwayStream(restored.trainTest);const rp=restored.players.find(a=>a.id===p.id),rq=restored.trainTest.homesteadBoard.quests[0];assert.equal(rq.rod.carrier,rp.id);
 const spot=outside(restored,rq);place(rp,spot.x,spot.y);assert.match(trainPrompt(restored,rp),/PLACE LIGHTNING ROD/);const target=rodPlacement(restored,rp);assert.ok(trainInteraction(restored,rp));assert.equal(rq.done,true);assert.equal(restored.trainTest.homesteadBoard.treasureMarks,1);
 const loot=restored.loot.filter(l=>l.type==='storm_wand');assert.equal(loot.length,1);assert.deepEqual([loot[0].x,loot[0].y],[target.x,target.y]);assert.ok(loot[0].manualPickup);assert.deepEqual([activeRodStrike(restored).x,activeRodStrike(restored).y],[target.x,target.y]);
 trainInteraction(restored,rp);tickBoardEncounters(restored,restored.trainTest.homesteadBoard,.05,{});assert.equal(restored.loot.filter(l=>l.type==='storm_wand').length,1);const again=restoreSession(JSON.parse(JSON.stringify(saveSession(restored))));assert.equal(again.loot.filter(l=>l.type==='storm_wand').length,1);assert.equal(again.trainTest.homesteadBoard.treasureMarks,1);
});
test('legacy partially completed three-rod save migrates to original physical rod; room transfer drops safely rather than completes',()=>{
 const {g,p,t,b,q}=setup();delete q.rod;q.index=2;q.time=12;q.steps=[{x:8100,y:7000},{x:8200,y:7000},{x:8400,y:7400}];tickBoardEncounters(g,b,.1,{});assert.ok(q.rod);assert.equal(q.index,0);assert.equal(q.steps.length,1);place(p,q.rod.x,q.rod.y);trainInteraction(g,p);const saved={x:q.rod.x,y:q.rod.y};p.wildLandsRoom='caverns';p.x=9000;p.y=8000;tickBoardEncounters(g,b,.1,{});assert.equal(q.rod.carrier,null);assert.deepEqual([q.rod.x,q.rod.y],[saved.x,saved.y]);assert.equal(q.done,false);assert.equal(g.loot.filter(l=>l.type==='storm_wand').length,0);
});
test('carrying permits opening the actual exterior door, walking through and placing on native outdoor ground',()=>{
 const {g,p,t,b,q}=setup();place(p,q.rod.x,q.rod.y);assert.ok(trainInteraction(g,p));
 const d=wildHomestead(t.design).doors.find(d=>d.id.includes(':door:')&&d.y===7354)||wildHomestead(t.design).doors.find(d=>d.y===7354);
 const x=d.x+d.w/2,y=d.y-24;place(p,x,y);assert.ok(!trainPrompt(g,p).includes('CARRY LIGHTNING ROD OUTSIDE'));assert.ok(trainInteraction(g,p));assert.ok(d.open);
 for(let i=0;i<40;i++){g.enemies=[];g.update(.025,{keyboard:{y:1}});if(rodPlacement(g,p))break;}
 assert.ok(rodPlacement(g,p),JSON.stringify({x:p.x,y:p.y,open:d.open}));assert.ok(trainInteraction(g,p));assert.ok(q.done);
});
