import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainPrompt} from '../src/train-test.mjs';
import {wildHomesteadAt,wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {dismissHomesteadBoardResult,fallenBoardRoller,homesteadBoardSuction,homesteadBoardView} from '../src/homestead-board.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {boardTableSupport} from '../src/board-table.mjs';
import {drawWildBoardCard,wildBoardCards} from '../src/wild-board-cards.mjs';
import {onCourt,X,Y,courtBlocked} from '../src/maple-court.mjs';

function setup(finalGame=false){
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','Rowan'),q=g.addPlayer('pad:0','Rook');
 g.persist=()=>{};g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame}).ok);
 const b=wildHomesteadBoardTable(g.trainTest.design),approach={x:b.x+32,y:b.y+56};
 Object.assign(p,approach);Object.assign(q,{x:b.x+106,y:b.y+56});
 g.eventDuration=1;
 return {g,p,q,b,approach};
}
function roll(g,device,d1,d2){
 if(onCourt(g.trainTest)){
  g.update(.05,{[device]:{interact:true}});g.update(.05,{});
  for(const p of g.players)if(p.device!==device)g.update(.05,{[p.device]:{interact:true}});
 }
 const seed=[(d1-.5)/6,(d2-.5)/6,.2,.15,.1,.16,.1,.1];
 g.random=()=>seed.shift()??.1;
 g.update(.05,{[device]:{interact:true}});
 g.update(.05,{});
}
function step(g,n,inputs={}){for(let i=0;i<n;i++)g.update(.05,inputs);}
const position=({x,y})=>({x,y});

test('Solo rules require a fresh confirmation and the same house survives the change',()=>{
 const {g,p}=setup(true);
 g.players.splice(1);
 const before=position(p),house=g.house;
 step(g,4,{keyboard:{interact:true}});
 assert.ok(g.trainTest.boardInvitation);
 assert.ok(onCourt(g.trainTest));
 step(g,1);
 step(g,1,{keyboard:{interact:true}});
 assert.equal(g.trainTest.homesteadBoard.roll.playerId,p.id);
 assert.equal(g.house,house);
 assert.deepEqual(position(p),before);
 assert.equal(g.trainTest.finalGame.opened,false);
 assert.ok(!onCourt(g.trainTest));
});

test('Maple Court has a walkable bridge, survives saving and requires everyone indoors on the first roll',()=>{
 const {g,p,q}=setup(true);
 assert.ok(onCourt(g.trainTest));
 assert.equal(courtBlocked(X(156),Y(286),8),true);
 assert.equal(courtBlocked(X(68),Y(26),8),true);
 Object.assign(q,{x:X(145),y:Y(297)});
 step(g,75,{[q.device]:{x:1,y:0}});
 assert.ok(q.x>X(164),JSON.stringify(position(q)));
 assert.equal(q.swimming,false);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(onCourt(restored.trainTest));
 assert.deepEqual(position(restored.players[1]),position(q));
 step(g,1,{[p.device]:{interact:true}});
 assert.ok(onCourt(g.trainTest)&&!g.trainTest.boardInvitation);
 assert.match(g.trainTest.notice,/Rook/);
 Object.assign(q,{x:p.x+24,y:p.y});
 step(g,1);
 step(g,3,{[p.device]:{interact:true}});
 assert.equal(g.trainTest.boardInvitation.ready.size,0);
 step(g,1);step(g,1,{[p.device]:{interact:true}});
 assert.equal(g.trainTest.boardInvitation.ready.size,1);
 step(g,1,{[q.device]:{jump:true}});
 assert.ok(!g.trainTest.boardInvitation&&onCourt(g.trainTest));
 step(g,1);roll(g,p.device,1,2);
 assert.ok(!onCourt(g.trainTest));
});

test('Home rolls skip the retired rest card and still offer the merchant',()=>{
 const game={trainTest:{},random:()=>0},state={cardHistory:['wild-17']};
 const home=wildBoardCards.filter(card=>card.site==='home');
 const cards=home.map(()=>drawWildBoardCard(game,state,false));
 assert.ok(cards.every(card=>card.id!=='wild-17'));
 assert.ok(cards.some(card=>card.mechanic==='trade'));
});

test('a five reveals a destination card, survives a mid-suction save and permits an optional tabletop jump',()=>{
 const {g,p,q,b,approach}=setup();
 const other=position(q);
 roll(g,p.device,2,3);
 const s=g.trainTest.homesteadBoard;
 Object.assign(s.pawns[0],{progress:9,boardProgress:9});
 Object.assign(s.roll,{startProgress:9,targetProgress:14});
 step(g,50);
 assert.equal(s.pawns[0].progress,14);
 assert.equal(s.event.cardId,s.portal.card.id);
 assert.ok(homesteadBoardView(g,true).event.verse);
 step(g,Math.ceil((s.portal.startsAt-g.trainTest.time+.15)/.05));
 assert.equal(homesteadBoardView(g,true),null);
 assert.equal(homesteadBoardSuction(g).playerId,p.id);
 const live=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 live.persist=live.onSound=()=>{};
 const [hero,friend]=live.players,board=live.trainTest.homesteadBoard;
 step(live,20);
 assert.ok(board.follow);
 assert.deepEqual(position(friend),other);
 assert.ok(Math.hypot(hero.x-approach.x,hero.y-approach.y)>200);
 const quest=board.quests[0];
 assert.deepEqual(quest.travelers,[hero.id]);
 Object.assign(friend,{x:b.x+b.w/2,y:b.y+b.h/2,groundHeight:b.surfaceHeight});
 step(live,1,{[friend.device]:{jump:true}});
 assert.equal(homesteadBoardSuction(live,friend.id)?.playerId,friend.id);
 step(live,17);
 assert.deepEqual(quest.travelers,[hero.id,friend.id]);
 assert.ok(Math.hypot(hero.x-friend.x,hero.y-friend.y)<180);
 live.trainTest.time=board.follow.until;
 step(live,1);
 assert.ok(!board.follow&&board.burst);
 assert.equal(quest.card.id,s.event.cardId);
});

test('A pawn at the center calls Wildbound at the table and may start a fresh local board',()=>{
 const {g,p}=setup(),t=g.trainTest;
 roll(g,p.device,1,2);step(g,90);
 const s=t.homesteadBoard;
 Object.assign(s.pawns[0],{progress:47,boardProgress:47});
 s.locked=true;s.turn=0;s.turnOrder=[p.id,s.pawns[1].id];
 roll(g,p.device,1,2);step(g,85);
 assert.equal(s.pawns[0].progress,48);
 assert.match(trainPrompt(g,p),/CALL WILDBOUND/);
 const before=position(p);
 step(g,10,{[p.device]:{interact:true}});step(g,2);
 assert.equal(s.finale.hold,0);
 assert.equal(s.winnerId,undefined);
 step(g,24,{[p.device]:{interact:true}});
 assert.equal(s.winnerId,p.id);
 step(g,36);
 assert.deepEqual(position(p),before);
 assert.equal(g.phase,'play');
 assert.equal(g.trainTest,t);
 assert.match(trainPrompt(g,p),/PLAY WILDBOUND/);
 roll(g,p.device,1,2);
 assert.notEqual(t.homesteadBoard,s);
 assert.equal(t.homesteadBoard.roll.startProgress,0);
 assert.equal(g.roll,null);
});

function trail35(){
 const fixture=setup(),{g,p,q,b}=fixture;
 roll(g,p.device,1,2);
 step(g,88);
 const s=g.trainTest.homesteadBoard;
 Object.assign(s.pawns[0],{progress:26,boardProgress:26});
 Object.assign(s,{locked:true,turn:0,turnOrder:[p.id,q.id]});
 g.eventDuration=20;
 Object.assign(q,{x:b.x+90,y:b.y+56});
 roll(g,p.device,4,5);
 return {...fixture,s};
}

test('a saved Trail 35 result dismisses from the reassigned roller controller and the next explorer can roll',()=>{
 const {g,p,q,b,s}=trail35();
 assert.equal(s.roll.total,9);
 assert.equal(dismissHomesteadBoardResult(g),false,'dice and pawn movement cannot be skipped');
 step(g,73);
 assert.ok(s.event.cardId&&s.event.verse&&s.event.tip);
 assert.equal(s.roll.resolved,true);

 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const board=restored.trainTest.homesteadBoard;
 const roller=restored.players.find(player=>player.id===p.id),next=restored.players.find(player=>player.id===q.id);
 roller.device='pad:1';
 restored.update(.05,{[next.device]:{use:true}});
 assert.ok(homesteadBoardView(restored,true).roll,'other explorers cannot confirm the roller’s result');
 step(restored,4,{[roller.device]:{use:true,jump:true}});
 assert.equal(homesteadBoardView(restored,true),null);
 assert.equal(roller.jumpHeight,0,'the dismiss button is not also a jump');
 assert.equal(board.pawns[0].progress,35);
 assert.equal(board.turnOrder[board.turn],next.id);
 assert.equal(board.portal,undefined);
 Object.assign(next,{x:b.x+32,y:b.y+56});
 step(restored,27);
 roll(restored,next.device,1,2);
 assert.equal(board.roll.playerId,next.id);
});

test('holding Interact through a roll leaves the result visible until a fresh interaction or Close',()=>{
 const {g,p,s}=trail35();
 step(g,74,{[p.device]:{interact:true}});
 assert.ok(s.roll.resolved);
 step(g,1);
 step(g,1,{[p.device]:{interact:true}});
 assert.equal(s.roll,null);
 assert.equal(s.pawns[0].progress,35);

 const close=trail35();
 step(close.g,74);
 assert.equal(dismissHomesteadBoardResult(close.g),true);
 assert.equal(dismissHomesteadBoardResult(close.g),false);
 assert.equal(close.s.pawns[0].progress,35);
});

test('Final Game mode test opens the shared ward on arrival and reveals two separate islands',()=>{
 const {g,p,q}=setup(true),t=g.trainTest,ward=t.finalGame,friend=position(q);
 q.x+=2200;step(g,1);
 assert.ok(Math.hypot(q.x-friend.x,q.y-friend.y)<180);
 assert.equal(g.enemies.filter(e=>e.allyOwner==null&&!e.friendly).length,0);
 roll(g,p.device,2,3);step(g,51);
 assert.equal(ward.opened,false);assert.equal(t.homesteadBoard.portal.card.id,'final-first-hunt');
 assert.ok(g.enemies.some(e=>e.kind==='lion'&&e.fromWildboundBoard));
 step(g,66);
 assert.equal(ward.opened,true);
 assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>900);
 assert.ok(ward.cells[Math.floor(p.x/112)+','+Math.floor(p.y/112)]);
 assert.ok(!ward.cells[Math.floor((p.x+q.x)/224)+','+Math.floor((p.y+q.y)/224)]);
 assert.ok(g.enemies.filter(e=>e.fromWildboundBoard).length>=4);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(restored.trainTest.finalGame.opened,true);
 assert.deepEqual(restored.trainTest.finalGame.boardArrival,ward.boardArrival);
 assert.deepEqual(restored.trainTest.finalGame.cells,ward.cells);
});

test('Final Game uses a separate Follow button within board reach',()=>{
 const {g,p,q,b}=setup(true);
 roll(g,p.device,2,3);step(g,117);
 const s=g.trainTest.homesteadBoard,quest=s.quests.find(quest=>quest.group===s.follow.group);
 Object.assign(q,{x:b.x+b.w/2,y:b.y+b.h+100});
 step(g,1,{[q.device]:{portal:true}});
 assert.equal(homesteadBoardSuction(g,q.id),null);
 Object.assign(q,{x:b.x+b.w/2,y:b.y+b.h+24});
 assert.match(trainPrompt(g,q),/^D-up · Follow portal/i);
 step(g,1,{[q.device]:{interact:true}});
 assert.equal(homesteadBoardSuction(g,q.id),null);
 step(g,1,{[q.device]:{portal:true}});
 assert.equal(homesteadBoardSuction(g,q.id).playerId,q.id);
 step(g,17);
 assert.deepEqual(quest.travelers,[p.id,q.id]);
});

test('Final Game preserves a fallen roller’s turn until revival',()=>{
 const {g,p,q,approach}=setup(true);
 roll(g,p.device,1,2);step(g,100);
 const s=g.trainTest.homesteadBoard;
 Object.assign(s,{locked:true,turn:1,turnOrder:[p.id,q.id]});
 q.hp=0;
 assert.equal(fallenBoardRoller(g),q);
 assert.match(trainPrompt(g,p),/Rook’s turn.*resurrection/);
 step(g,1,{[p.device]:{interact:true}});
 assert.equal(s.roll,null);
 assert.equal(s.turn,1);
 q.hp=30;Object.assign(q,approach);step(g,2);
 assert.equal(fallenBoardRoller(g),null);
 roll(g,q.device,1,2);
 assert.equal(s.roll.playerId,q.id);
});
