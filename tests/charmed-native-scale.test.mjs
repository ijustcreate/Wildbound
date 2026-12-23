import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {cycleFollowerControl} from '../src/follower-control.mjs';
import {expeditionPlayerPresentation,followingHeroPresentation} from '../src/controlled-unit.mjs';
import {actorRenderSize,creatureRenderSize,PLAYER_RENDER_SIZE} from '../src/render-settings.mjs';
import {expeditionCreatureRenderSize,expeditionPartyRenderSize} from '../src/expedition-render-size.mjs';

function charmed(kind,details={}){
 const game=new Game(()=>.5);game.phase='play';game.openingBoard=false;game.scenery=[];game.house=null;game.terrain.fill('grass');
 const owner=game.addPlayer('keyboard');Object.assign(owner,{x:300,y:300,hp:60,faceX:1,faceY:0,mana:999});
 game.persist=()=>{};game.onSound=()=>{};
 const actor={id:game.nextId++,kind,hp:200,maxHp:200,x:330,y:300,speed:90,damage:10,cooldown:0,state:'hunt',faceX:0,faceY:1,...details};
 game.enemies=[actor];owner.equipment.hand1='friendship_wand';
 assert.equal(game.fireSpell(owner),true);
 const bolt=game.spells[0];actor.x=bolt.x+20;actor.y=bolt.y;
 for(let n=0;n<12&&actor.faction!=='ally';n++)game.tickAdventure(.01,{});
 assert.equal(actor.faction,'ally');assert.equal(actor.allyOwner,owner.id);
 return {game,owner,actor};
}

for(const [kind,expected] of [['elephant',64],['zebra',44],['forest_fox',32],['lion',43]]){
 test('Friendship wand '+kind+' keeps the exact outdoor draw size through control and release',()=>{
  const {game,owner,actor}=charmed(kind);
  assert.equal(expeditionCreatureRenderSize(actor),expected);
  const classic=actorRenderSize(actor);
  assert.equal(cycleFollowerControl(game,owner),actor);
  for(let direction=0;direction<8;direction++){
   actor.faceX=Math.sin(direction*Math.PI/4);actor.faceY=Math.cos(direction*Math.PI/4);
   const presentation=expeditionPlayerPresentation(game,owner);
   assert.equal(presentation.kind,kind);
   assert.equal(expeditionPartyRenderSize(presentation),expected,'Expedition native scale');
   assert.equal(actorRenderSize(presentation),classic,'Classic native scale');
  }
  assert.equal(expeditionPartyRenderSize(followingHeroPresentation(owner)),PLAYER_RENDER_SIZE);
  assert.equal(cycleFollowerControl(game,owner),null);
  assert.equal(expeditionCreatureRenderSize(actor),expected);
  assert.equal(actorRenderSize(actor),classic);
  assert.equal(expeditionPartyRenderSize(expeditionPlayerPresentation(game,owner)),PLAYER_RENDER_SIZE);
 });
}

test('special authored scales survive the presentation flag, including player id zero and a small reindeer',()=>{
 const specials=[
  {kind:'elephant',expected:64},{kind:'zebra',expected:44},{kind:'forest_fox',expected:32},
  {kind:'zombie',zombieVariant:'gravebell',expected:64},{kind:'spider',denQueen:true,expected:156},
  {kind:'spider',spiderling:true,expected:15},{kind:'reed_shark_mako',reedSharkLeader:true,expected:32*1.15},
  {kind:'wolf',voidFamiliar:true,expected:43*.72},{kind:'wolf',holidayReindeer:true,expected:43*.5},
  {kind:'slime',wildSlimeRole:'boss',expected:43*2.55},{kind:'fox',vixenPresto:true,expected:43*1.65}
 ];
 for(const {expected,...actor} of specials){
  assert.equal(expeditionCreatureRenderSize(actor),expected);
  assert.equal(expeditionPartyRenderSize({...actor,isPlayer:true,controlledBy:0}),expected);
 }
 assert.equal(actorRenderSize({kind:'elephant',isPlayer:true,controlledBy:0}),creatureRenderSize('elephant'));
 const reindeer={kind:'wolf',holidayReindeer:true};
 assert.equal(actorRenderSize({...reindeer,isPlayer:true,controlledBy:0}),actorRenderSize(reindeer));
 assert.equal(expeditionPartyRenderSize({sprite:'explorer-teal',isPlayer:true}),PLAYER_RENDER_SIZE);
 assert.equal(expeditionPartyRenderSize({trainStudent:true},32),32);
});
