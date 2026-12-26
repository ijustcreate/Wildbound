import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {LobbyPractice} from '../src/lobby-practice.mjs';
import {LOBBY_FIREPLACE_GOAL} from '../src/lobby-fireplace-ball.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {flooHearths} from '../src/floo-travel.mjs';
import {ALLEY_SHOP_HEARTH} from '../src/diagon-alley.mjs';
import {discoverFloo} from '../src/floo-knowledge.mjs';
import {give} from '../src/items.mjs';
import {trainWorldBlocked,trainPrompt} from '../src/train-test.mjs';
import {hearthBlocks} from '../src/floo-footprint.mjs';
import {enterWhale,whaleRoomStep,whalePrompt,WHALE_HEARTH} from '../src/whale.mjs';

test('native body stops at whole fireplace lip, sides still clear and embedded saves can retreat',()=>{
 const h={x:100,y:100};
 assert.equal(hearthBlocks(h,100,103,8),true);
 assert.equal(hearthBlocks(h,100,111,8),false);
 assert.equal(hearthBlocks(h,132,103,8),false);
 assert.equal(hearthBlocks(h,100,105,8,{x:100,y:104}),false);
 assert.equal(hearthBlocks(h,100,103,8,{x:100,y:104}),true);
});

test('lobby avatar stops outside while ball and projectile retain the physical goal slot',()=>{
 const g=new LobbyPractice(),p=g.addPlayer('keyboard');
 const h=LOBBY_FIREPLACE_GOAL;
 Object.assign(p,{x:h.x,y:h.y+32});
 for(let i=0;i<25;i++)g.moveActor(p,0,-2);
 assert.ok(p.y>=h.y+10&&p.y<=h.y+13,p.y);
 assert.equal(g.blocked(h.x,h.y,4),false);
 g.moveActor(p,0,10);assert.ok(p.y>=h.y+20);
});

test('linked hearths stop actual players in front, and every arrival remains usable',()=>{
 for(const base of flooHearths(null,ALLEY_SHOP_HEARTH).filter(h=>h.id!=='whale-boat')){
  const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard');
  for(const h of flooHearths(null,ALLEY_SHOP_HEARTH))discoverFloo(g,p,h.id);
  give(p.inventory,'starter_wand');give(p.inventory,'floo_powder',3);
  assert.ok(enterWildLandsByFloo(g,p,base.id,[p]).ok,base.id);
  g.trainTest.preparing=false;g.portalTransition=null;
  const h=flooHearths(g.trainTest.design,ALLEY_SHOP_HEARTH).find(h=>h.id===base.id),q=g.players[0];
  assert.equal(trainWorldBlocked(g,q.x,q.y,8),false,h.id+' landing');
  assert.equal(trainWorldBlocked(g,h.x,h.y-4,8),true,h.id+' firebox');
  if(['castle-greyhaven','hogwarts-observatory'].includes(h.id)){
   // Existing props obstruct the center aisle; the authored side/front path
   // remains legal without shifting the hearth or neighboring furniture.
   Object.assign(q,h.approach);
  }else{
   Object.assign(q,{x:h.x,y:h.y+30});
   assert.equal(trainWorldBlocked(g,q.x,q.y,8),false,h.id+' approach start');
   for(let i=0;i<20;i++)g.moveActor(q,0,-2);
   assert.ok(q.y-h.y>=8&&q.y-h.y<=16,h.id+' stop '+(q.y-h.y));
  }
  assert.equal(trainWorldBlocked(g,q.x,q.y,8),false,h.id+' stop clear');
  assert.match(trainPrompt(g,q),/FLOO/,h.id+' prompt');
 }
});
test('whale cabin movement stops against the fireplace sill and can still tend it',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.persist=()=>{};
 enterWhale(g,p,{visit:true});
 Object.assign(p,{whaleDeck:true,whaleCabin:true,roomX:WHALE_HEARTH.x,roomY:WHALE_HEARTH.y+32});
 for(let i=0;i<25;i++)whaleRoomStep(g,p,{y:-1},{},.025);
 assert.ok(p.roomY>=WHALE_HEARTH.y+11&&p.roomY<=WHALE_HEARTH.y+14,p.roomY);
 assert.equal(whalePrompt(p),'TEND FIREPLACE');
 for(let i=0;i<10;i++)whaleRoomStep(g,p,{y:1},{},.025);
 assert.ok(p.roomY>WHALE_HEARTH.y+25);
});
