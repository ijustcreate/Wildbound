import {rodIsOutdoors} from '../src/homestead-lightning-rod.mjs';
import {interactBoardLightningRod} from '../src/wild-board-encounters.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildBoardCards,boardSites,drawWildBoardCard} from '../src/wild-board-cards.mjs';
import {boardLanding,boardQuestPoint,beginBoardEncounter,inBoardRoom,tickBoardEncounters} from '../src/wild-board-encounters.mjs';
import {enableExpeditionLayers,withExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {drySupplyInside} from '../src/dry-supply-event.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';

test('every Wilds card stages on its own map and each deck draws without repeating',()=>{
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');
 g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true,homeStart:true});
 const home={x:p.x,y:p.y},board=g.trainTest.homesteadBoard={};
 for(const travel of [false,true]){
  const cards=wildBoardCards.filter(c=>c.hazard!=='stampede'&&(c.site!=='home')===travel);
  const seen=new Set();for(const _ of cards)seen.add(drawWildBoardCard(g,board,travel).id);
  assert.equal(seen.size,cards.length);
 }
 for(const card of wildBoardCards){
  if(card.site==='home'&&card.hazard==='stampede'){
   assert.equal(beginBoardEncounter(g,board,card,home,p.id,home),null);
   assert.ok(!g.enemies.some(e=>e.stampeding));
   continue;
  }
  const site=boardSites[card.site];
  inBoardRoom(g,site.room,()=>{
   const point=boardLanding(g,card.site==='home'?home:site);
   assert.ok(point,'Clear arrival for '+card.name);
   const quest=beginBoardEncounter(g,board,card,point,p.id,home);
   assert.ok(quest.steps.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.y)),card.name);
   for(const points of [quest.choices,quest.harvest]){
    if(!points)continue;
    for(const [i,a] of points.entries()){
     assert.ok(!g.blocked(a.x,a.y,9),card.name);
     for(const b of points.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>70,card.name);
    }
   }
   if(card.prop==='eye')assert.ok(quest.steps[0].x<quest.steps[2].x&&quest.steps[2].x<quest.steps[1].x);
   if(card.id==='wild-6'){
    // Actual carry/drop/open is covered by dry-supplies.test.mjs, not the
    // generic teleport-to-next-marker simulation below.
    const crates=quest.drySupplies.crates,house=wildHomestead(g.trainTest.design);
    assert.equal(crates.length,3);assert.ok(crates.every(c=>!drySupplyInside(house,c.x,c.y)&&!g.blocked(c.x,c.y,9)&&!c.opened));
    assert.equal(quest.drySupplies.unlocked,false);board.quests=[];g.enemies=[];return;
   }
   tickBoardEncounters(g,board,.05,{});
   assert.equal(quest.done,false,card.name+' must have an objective');
   const original=g.players;g.players=[p];
   try{
    for(let i=0;i<16&&!quest.done;i++){
     if(card.mode==='defeat'||card.mode==='challenge'&&quest.index)for(const actor of g.enemies)if(actor.group===quest.group)actor.hp=0;
     if(card.mode==='survive')quest.time=120;
     if(card.mode==='mireheart')(g.trainTest.wildSlimeHollow??={}).cleared=true;
     if(card.id==='wild-8'){
      Object.assign(p,{x:quest.rod.x,y:quest.rod.y,hp:100,ui:null});
      assert.ok(interactBoardLightningRod(g,p));
      let place;for(let r=32;r<700&&!place;r+=16)for(let k=0;k<16;k++){
       const x=quest.rod.origin.x+Math.cos(k*Math.PI/8)*r,y=quest.rod.origin.y+Math.sin(k*Math.PI/8)*r;
       if(rodIsOutdoors(g,x,y)){place={x,y};break;}
      }
      assert.ok(place);Object.assign(p,place,{faceX:0,faceY:1});assert.ok(interactBoardLightningRod(g,p));break;
     }
     const target=boardQuestPoint(quest);Object.assign(p,{x:target.x,y:target.y,hp:100});
     // Staged home events contain actual timed reinforcements. Give their
     // warning/root delays time to elapse, rather than assuming one frame.
     const interval=['wild-4','wild-11'].includes(card.id)?1.1:.05;
     tickBoardEncounters(g,board,interval,{});
     tickBoardEncounters(g,board,interval,{[p.device]:{interact:true}});
    }
    assert.ok(quest.done,card.name+' has a reachable completion condition');
    if(card.id==='wild-4')assert.equal(quest.homeRaid.members.filter(m=>m.status!=='queued').length,20);
    if(card.id==='wild-11')assert.equal(quest.plantInvasion.sent,5);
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

test('the ward gates Twenty Thunders and only the struck runner pursues the attacker',()=>{
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer'),other=g.addPlayer('pad:0','Partner');
 g.onSound=g.persist=()=>{};
 enterWildLands(g,{persistent:true,homeStart:true,finalGame:true});
 const t=g.trainTest,home={x:p.x,y:p.y},board={};
 t.preparing=false;
 const draw=()=>drawWildBoardCard(g,{cardHistory:wildBoardCards.filter(c=>c.id!=='wild-14').map(c=>c.id)},false);
 const card=draw();
 assert.equal(card.id,'wild-14');
 beginBoardEncounter(g,board,card,home,p.id,home);
 const herd=g.enemies.filter(e=>e.stampeding),lead=herd[0];
 assert.equal(herd.length,20);
 for(let i=0;i<58;i++)g.update(.05,{});
 assert.ok(herd.every(e=>!e.aggro));
 Object.assign(p,{x:lead.x-46,y:lead.y,faceX:1,faceY:0,equipment:{hand1:'sword'},attack:0});
 Object.assign(other,{x:lead.x,y:lead.y-16});
 g.attack(p);
 for(let i=0;i<10;i++)g.update(.02,{});
 assert.ok(lead.hp<lead.maxHp);
 assert.equal(lead.faunaCombat?.targetId,p.id);
 assert.ok(herd.slice(1).every(e=>!e.aggro));
 t.finalGame.opened=true;
 g.update(.05,{});
 assert.ok(g.enemies.includes(lead));
 assert.ok(herd.slice(1).every(e=>!g.enemies.includes(e)));
 assert.notEqual(draw().id,card.id);
 beginBoardEncounter(g,board,card,home,p.id,home);
 assert.equal(g.enemies.filter(e=>e.stampeding).length,1);
});
