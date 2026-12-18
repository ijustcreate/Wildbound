import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {HOGWARTS_CRYSTAL_FORTUNES} from '../src/hogwarts-crystal-fortunes.mjs';
import {activeDivinationSeat,divinationCrystalActive,divinationSeatedSubject} from '../src/hogwarts-divination-interactions.mjs';
import {DIVINATION_TOWER_MAP,HOGWARTS_DIVINATION_ROOM,divinationTowerWalkable} from '../src/hogwarts-divination-room.mjs';
import {hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {switchWildLandsLayer} from '../src/wild-lands-world.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';

test('the east stool has a clear approach beside the tea sideboard',()=>{
  const {sideboard}=DIVINATION_TOWER_MAP.furniture;
  const stool=DIVINATION_TOWER_MAP.tables[1].chairs[1];
  assert.ok(sideboard.x-sideboard.rx>stool.x+stool.rx);
  assert.ok(divinationTowerWalkable(stool.x,stool.y+22,9));
  assert.ok(divinationTowerWalkable(447,218,9));
  assert.ok(!divinationTowerWalkable(sideboard.x,sideboard.y));
});

function classroom(){
  const game=new Game(()=>.25,{deferWorld:true});
  game.addPlayer('keyboard','Explorer');
  game.addPlayer('pad:1','Classmate');
  game.phase='play';
  game.openingBoard=false;
  game.persist=()=>{};
  assert.ok(enterWildLands(game,{persistent:true}).ok);
  game.trainTest.preparing=false;
  switchWildLandsLayer(game,HOGWARTS_DIVINATION_ROOM);
  return game;
}

test('a chair belongs to its current sitter and a checkpoint leaves feet on clear floor',()=>{
  const game=classroom(),[player,classmate]=game.players;
  const [seat]=DIVINATION_TOWER_MAP.tables[0].chairs;
  const park=hogwartsWorldPoint({x:seat.x-25,y:seat.y});
  Object.assign(player,park);
  Object.assign(classmate,hogwartsWorldPoint({x:seat.x,y:seat.y+26}));
  assert.match(trainPrompt(game,player),/SIT ON CHAIR/);
  assert.ok(trainInteraction(game,player));
  assert.equal(activeDivinationSeat(game,player),seat);
  assert.equal(divinationSeatedSubject(player,seat).actor.animationAction,'train_sit');
  assert.match(trainPrompt(game,classmate),/SEAT OCCUPIED/);
  assert.ok(trainInteraction(game,classmate));
  assert.equal(activeDivinationSeat(game,classmate),null);
  const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
  const [restoredPlayer]=restored.players;
  assert.equal(activeDivinationSeat(restored,restoredPlayer),null);
  assert.ok(!restored.blocked(restoredPlayer.x,restoredPlayer.y,9));
  assert.match(trainPrompt(game,player),/STAND UP/);
  assert.ok(trainInteraction(game,player));
  assert.equal(activeDivinationSeat(game,player),null);
  assert.ok(trainInteraction(game,classmate));
  assert.equal(activeDivinationSeat(game,classmate),seat);
});

test('a crystal gives a random local fortune and closes if the reader leaves',()=>{
  const game=classroom(),[player,classmate]=game.players;
  const [crystal,other]=DIVINATION_TOWER_MAP.tables;
  const step=(p,x,y)=>Object.assign(p,hogwartsWorldPoint({x,y}));
  step(player,crystal.x,crystal.y+28);
  step(classmate,other.x,other.y+28);
  assert.match(trainPrompt(game,player),/READ THE CRYSTAL BALL/);
  assert.ok(trainInteraction(game,player));
  assert.equal(player.ui.hogwartsCrystal,crystal.id);
  assert.ok(!classmate.ui);
  assert.equal(divinationCrystalActive(game,crystal.id),true);
  assert.equal(divinationCrystalActive(game,other.id),false);
  const first=npcDialogueView(game,player).text;
  assert.ok(HOGWARTS_CRYSTAL_FORTUNES.includes(first));
  game.inventoryAction(player,'use');
  const second=npcDialogueView(game,player).text;
  assert.ok(HOGWARTS_CRYSTAL_FORTUNES.includes(second));
  assert.notEqual(second,first);
  step(player,280,250);
  game.update(.05,{});
  assert.equal(player.ui,null);
  assert.ok(trainInteraction(game,classmate));
  assert.equal(classmate.ui.hogwartsCrystal,other.id);
  game.inventoryAction(classmate,'down');
  game.inventoryAction(classmate,'use');
  assert.equal(classmate.ui,null);
});
