
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildBoardCards,boardSites,wildBoardPortal,drawWildBoardCard,applyWildBoardPack,retireLanternBoardState} from '../src/wild-board-cards.mjs';
import {beginBoardEncounter,tickBoardEncounters} from '../src/wild-board-encounters.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {homesteadBoardView} from '../src/homestead-board.mjs';
const legacy={id:'wild-7',name:'The White Hush Comes Home',classic:'The white hush',site:'home',actors:[],mode:'trail',steps:['Relight the path lantern','Relight the porch lantern','Relight the door lantern'],verse:'Snow swallows every step from sight.',prop:'lantern',hazard:'whiteout'};
function game(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');g.persist=g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok);g.trainTest.preparing=false;return {g,p};}
test('Retired house lantern is absent from two full sequential deck cycles; other lanterns and events stay',()=>{
 const {g}=game(),s={cardHistory:['wild-7']};
 assert.ok(!wildBoardCards.some(c=>c.id===legacy.id));
 assert.ok(wildBoardCards.some(c=>c.id==='wild-20'&&c.prop==='lantern'));
 for(const id of ['wild-6','wild-8','wild-12'])assert.ok(wildBoardCards.some(c=>c.id===id));
 const expected=wildBoardCards.filter(c=>c.site==='home'&&c.id!=='wild-17').length;
 for(let cycle=0;cycle<2;cycle++){const draw=new Set();for(let i=0;i<expected;i++){const c=drawWildBoardCard(g,s,false);assert.ok(c&&!draw.has(c.id)&&c.id!==legacy.id);draw.add(c.id);}assert.equal(draw.size,expected);}
});
test('Old board packs cannot reintroduce unfinished home card',()=>{
 const pack=structuredClone({cards:wildBoardCards,sites:boardSites,portal:wildBoardPortal});
 try{applyWildBoardPack({...pack,cards:[...pack.cards,legacy]});assert.ok(!wildBoardCards.some(c=>c.id===legacy.id));}
 finally{applyWildBoardPack(pack);}
});
test('Legacy checkpoint retires only unfinished household lantern, keeping progress/roll and no rewards',()=>{
 const {g,p}=game(),other=wildBoardCards.find(c=>c.id==='wild-8'),home={x:p.x,y:p.y};
 const quest={card:legacy,group:123,room:null,index:1,time:11,steps:legacy.steps.map((label,i)=>({x:home.x+i*100,y:home.y,label})),done:false};
 const otherQuest={card:other,group:124,room:null,index:0,time:0,steps:[{...home,label:other.steps[0]}],done:false};
 const roll={playerId:p.id,total:9,resolved:true,elapsed:4,homeCard:{card:legacy,home,playerId:p.id}};
 const state=g.trainTest.homesteadBoard={pawns:[{id:p.id,device:p.device,progress:35}],turnOrder:[p.id],turn:0,round:4,locked:true,roll,quests:[quest,otherQuest],treasureMarks:2,forecast:legacy,event:{cardId:legacy.id,name:legacy.name,tip:legacy.steps[1]},cardHistory:['wild-6',legacy.id,'wild-12']};
 const priorLoot=g.loot.length,priorCoins=p.coins;
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),s=restored.trainTest.homesteadBoard;
 assert.equal(s.quests.length,1);assert.equal(s.quests[0].card.id,'wild-8');
 assert.equal(s.pawns[0].progress,35);assert.equal(s.turn,0);assert.equal(s.round,4);assert.equal(s.treasureMarks,2);
 assert.deepEqual(s.cardHistory,['wild-6','wild-12']);assert.equal(s.forecast,undefined);
 assert.ok(s.roll.resolved);assert.equal(s.roll.homeCard,undefined);assert.equal(homesteadBoardView(restored,true).event,null);
 assert.equal(restored.loot.length,priorLoot);assert.equal(restored.players[0].coins,priorCoins);
 assert.equal(retireLanternBoardState(s),false,'migration is idempotent');
 assert.equal(beginBoardEncounter(restored,s,legacy,home,p.id,home),null,'direct old result cannot restage');
 const scratch={quests:[quest],treasureMarks:3};tickBoardEncounters(restored,scratch,.05,{});assert.equal(scratch.quests.length,0);assert.equal(scratch.treasureMarks,3);
});

