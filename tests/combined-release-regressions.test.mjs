import test from 'node:test';
import assert from 'node:assert/strict';
import {rollEnemySetGear,enemyThreat} from '../src/enemy-gear-rewards.mjs';
import {GHOST_DROPS,ITEMS,REAPER_SET,rollGear} from '../src/items.mjs';
import {rollProgressionGear} from '../src/loot-progression.mjs';
import {victoryRewards} from '../src/victory-chest.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,switchPartitionedExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {tickCinderWraithPursuit} from '../src/cinder-wraith-pursuit.mjs';
import {spawnSmokeMonster} from '../src/smoke-monster.mjs';
import {MOONVEIL_CIRCLE} from '../src/wild-runic-sanctuary-site.mjs';
import {trainWorldBlocked} from '../src/train-test.mjs';

test('set gear prefers an unowned piece 70% of the time and includes stored bag gear',()=>{
 const [owned,missing]=REAPER_SET;
 const player={equipment:{},inventory:[{type:'armor_bag',contents:[{type:owned,qty:1}]}]};
 let unowned=0;
 for(let roll=0;roll<100;roll++)if(rollEnemySetGear([player],[owned,missing],()=>roll/100)[0]===missing)unowned++;
 assert.equal(unowned,70);
 const repeated=rollEnemySetGear([player,player,player],[owned,missing],()=>.99);
 assert.deepEqual(repeated,[owned,owned,owned]);
});
test('enemy exclusives stay out of normal gear and a starter victory awards two shared items',()=>{
 for(const type of [...GHOST_DROPS,...REAPER_SET])assert.ok(ITEMS[type].bossOnly,type);
 for(const rarity of ['common','rare','unique','legendary'])for(let i=0;i<80;i++){
  const random=()=>i/80;
  for(const type of [rollGear(random,rarity),rollProgressionGear(random,{minRarity:rarity})])assert.ok(type&&!ITEMS[type].bossOnly);
 }
 for(const size of [1,2,4]){
  const party=Array.from({length:size},()=>({level:1,equipment:{hand1:'bow'}}));
  assert.deepEqual(victoryRewards(party,()=>.37).map(item=>[ITEMS[item.type].rarity,item.qty]),
   [['rare',1],['common',1]]);
 }
 assert.equal(enemyThreat({kind:'hunter',maxHp:210,damage:24}).rank,'Boss');
 assert.equal(enemyThreat({kind:'anaconda',maxHp:380,damage:26}).rank,'Elite');
});
function wildFixture(){
 const game=new Game(()=>.5);game.addPlayer('keyboard');
 game.start();game.persist=()=>{};game.onSound=()=>{};
 assert.ok(enterWildLands(game).ok);game.trainTest.preparing=false;game.openingBoard=false;
 return {game,player:game.players[0]};
}
test('flight clears Mermaid Lagoon boulders while a walking explorer still hits their footprints',()=>{
 const {game,player}=wildFixture();
 const x=17056,y=5328;
 assert.ok(trainWorldBlocked(game,x,y,8,false,true,0,false,player));
 player.broomMount={kind:'broom'};player.jumpHeight=42;
 assert.equal(trainWorldBlocked(game,x,y,8,false,true,42,false,player),false);
 assert.ok(trainWorldBlocked(game,17284,5207,8,false,true,42,false,player),'tall stone remains solid');
});
test('the same living cinder wraith follows a guide into another layer and returns through the crossing',()=>{
 const {game,player}=wildFixture();
 enableExpeditionLayers(game);
 const {x,y}=MOONVEIL_CIRCLE;
 Object.assign(player,{x:x+20,y});
 const core=spawnSmokeMonster(game,{x,y},{source:'sanctuary'});
 game.trainTest.moonveilSanctuary={summoned:true};core.ritualGuide=player.id;
 tickCinderWraithPursuit(game,.05,new Set(['surface']));
 switchPartitionedExpeditionLayer(game,'hogwarts-b1');
 Object.assign(player,{x:600,y:400});
 tickCinderWraithPursuit(game,.05,new Set(['hogwarts-b1']));
 assert.ok(game.enemies.includes(core));
 assert.equal(game.enemies.filter(actor=>actor.smokeMonsterCoreId===core.id).length,6);
 assert.equal(core.x,600);
 Object.assign(player,{x:3000,y:400});delete core.smokeGuidePoint;
 tickCinderWraithPursuit(game,.05,new Set(['hogwarts-b1']));
 assert.ok(!game.enemies.includes(core));
 assert.ok(game.trainTest.expeditionRoomActors.surface.enemies.includes(core));
 assert.ok(core.hp>0);assert.equal(core.x,x+20);
});

test('victory tiers follow party level and keep legendary rewards occasional',()=>{
 for(const [level,chance,expected] of [[1,0,0],[4,0,25],[7,5,95],[11,20,80]]){
  const tiers=Array.from({length:100},(_,i)=>{
   const loot=victoryRewards([{level}],()=>i/100);
   assert.equal(loot.length,2);
   assert.notEqual(loot[0].type,loot[1].type);
   assert.equal(ITEMS[loot[1].type].rarity,level>=7?'rare':'common');
   return ITEMS[loot[0].type].rarity;
  });
  assert.equal(tiers.filter(r=>r==='legendary').length,chance);
  assert.equal(tiers.filter(r=>r==='unique').length,expected);
 }
});
