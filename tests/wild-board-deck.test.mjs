import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildBoardCards,boardSites,drawWildBoardCard} from '../src/wild-board-cards.mjs';
import {boardLanding,boardQuestPoint,beginBoardEncounter,inBoardRoom,tickBoardEncounters} from '../src/wild-board-encounters.mjs';
import {enableExpeditionLayers,withExpeditionLayer} from '../src/expedition-player-layers.mjs';

test('every Wilds card stages on its own map and each deck draws without repeating',()=>{
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');
 g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true,homeStart:true});
 const home={x:p.x,y:p.y},board=g.trainTest.homesteadBoard={};
 for(const travel of [false,true]){
  const cards=wildBoardCards.filter(c=>(c.site!=='home')===travel);
  const seen=new Set();for(const _ of cards)seen.add(drawWildBoardCard(g,board,travel).id);
  assert.equal(seen.size,cards.length);
 }
 for(const card of wildBoardCards){
  const site=boardSites[card.site];
  inBoardRoom(g,site.room,()=>{
   const point=boardLanding(g,card.site==='home'?home:site);
   assert.ok(point,'Clear arrival for '+card.name);
   const quest=beginBoardEncounter(g,board,card,point,p.id,home);
   assert.ok(quest.steps.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.y)),card.name);
   tickBoardEncounters(g,board,.05,{});
   assert.equal(quest.done,false,card.name+' must have an objective');
   const original=g.players;g.players=[p];
   try{
    for(let i=0;i<16&&!quest.done;i++){
     if(card.mode==='defeat'||card.mode==='challenge'&&quest.index)for(const actor of g.enemies)if(actor.group===quest.group)actor.hp=0;
     if(card.mode==='survive')quest.time=120;
     if(card.mode==='mireheart')(g.trainTest.wildSlimeHollow??={}).cleared=true;
     if(card.hazard==='lightning')quest.time=quest.index*3+2.4;
     const target=boardQuestPoint(quest);Object.assign(p,{x:target.x,y:target.y,hp:100});
     tickBoardEncounters(g,board,.05,{});
     tickBoardEncounters(g,board,.05,{[p.device]:{interact:true}});
    }
    assert.ok(quest.done,card.name+' has a reachable completion condition');
   }finally{g.players=original;}
   board.quests=[];g.enemies=[];
  });
 }
});

test('the Shadow Realm return moves one traveler home while a companion remains on the surface',()=>{
 const g=new Game(()=>.4,{deferWorld:true}),p=g.addPlayer('keyboard','Roller'),q=g.addPlayer('pad:0','Witness');
 g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true,homeStart:true});
 const home={x:q.x,y:q.y},board=g.trainTest.homesteadBoard={};
 enableExpeditionLayers(g);p.wildLandsRoom='shadow';
 withExpeditionLayer(g,'shadow',()=>{
  const card=wildBoardCards.find(c=>c.site==='shadow');
  const quest=beginBoardEncounter(g,board,card,boardSites.shadow,p.id,home);
  quest.done=true;Object.assign(p,{x:quest.x,y:quest.y});
  tickBoardEncounters(g,board,.05,{keyboard:{jump:true}});
 });
 assert.equal(p.wildLandsRoom,null);assert.equal(q.wildLandsRoom,null);
 assert.deepEqual({x:q.x,y:q.y},home);assert.ok(Math.hypot(p.x-home.x,p.y-home.y)<330);
});
