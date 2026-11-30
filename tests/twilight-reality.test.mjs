import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enableExpeditionLayers,focusExpeditionLayer,switchPartitionedExpeditionLayer,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {inTwilightReality,twilightRealityTransition,tickTwilightConsumption} from '../src/twilight-reality.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {EMPRESS_PEARL,MOONWALKER_SHOES} from '../src/wildbound-desktop-items.mjs';
import {nothingWorld,returnFromNothing} from '../src/wildbound-desktop-portal.mjs';
import {TWILIGHT_MUMBLE} from '../src/pixel-chat.mjs';
import {npcDialogueAction,npcDialogueView} from '../src/npc-quests.mjs';
import {QUIDDITCH_COACH,interactQuidditchScene,quidditchScenePrompt} from '../src/quidditch-scene.mjs';
import {visibleTrainNotice} from '../src/train-arrival-notice.mjs';

function expedition(){
 const game=new Game(()=>.37,{deferWorld:true});
 const hero=game.addPlayer('keyboard','Iris'),guest=game.addPlayer('pad:0','Rowan');
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.persist=()=>{};
 game.trainTest.preparing=false;
 enableExpeditionLayers(game);
 hero.equipment.feet=MOONWALKER_SHOES;
 hero.twilightReality=true;
 focusExpeditionLayer(game);
 return {game,hero,guest};
}

test('taking the shoes off can return a Twilight explorer at full health on the same floor',()=>{
 const {game,hero,guest}=expedition();
 withExpeditionPlayer(game,hero,()=>switchPartitionedExpeditionLayer(game,'hogwarts-b1'));
 focusExpeditionLayer(game);
 Object.assign(hero,{x:410,y:380,hp:hero.maxHp});
 hero.equipment.feet=null;
 assert.equal(tickTwilightConsumption(game,hero,2),false);
 assert.ok(hero.hp<hero.maxHp);
 assert.equal(hero.twilightConsumption,2);
 hero.equipment.feet=MOONWALKER_SHOES;
 assert.equal(tickTwilightConsumption(game,hero,1),false);
 assert.equal(hero.twilightConsumption,undefined);
 assert.equal(inTwilightReality(game,hero),true);
 hero.equipment.feet=null;
 assert.equal(tickTwilightConsumption(game,hero,8),true);
 assert.deepEqual([hero.x,hero.y,hero.wildLandsRoom,hero.hp],[410,380,'hogwarts-b1',hero.maxHp]);
 assert.equal(twilightRealityTransition(hero).entering,false);
 assert.equal(inTwilightReality(game,guest),false);
 hero.equipment.feet=MOONWALKER_SHOES;
 assert.equal(tickTwilightConsumption(game,hero,8),false);
 assert.equal(inTwilightReality(game,hero),false);
});

test('the same map in each reality has separate actors and retains both through a save',()=>{
 const {game,hero,guest}=expedition();
 const twilightLoot={type:'potion',qty:1,x:610,y:875};
 const ordinaryLoot={type:'fruit',qty:3,x:630,y:875};
 withExpeditionPlayer(game,hero,()=>{game.loot=[twilightLoot];assert.equal(nothingWorld(game),false);});
 withExpeditionPlayer(game,guest,()=>{game.loot=[ordinaryLoot];assert.equal(nothingWorld(game),true);});
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
 const [loadedHero,loadedGuest]=restored.players;
 assert.equal(inTwilightReality(restored),true);
 assert.equal(inTwilightReality(restored,loadedGuest),false);
 withExpeditionPlayer(restored,loadedHero,()=>assert.deepEqual(restored.loot,[twilightLoot]));
 withExpeditionPlayer(restored,loadedGuest,()=>assert.deepEqual(restored.loot,[ordinaryLoot]));
 loadedHero.inventory.push({type:EMPRESS_PEARL,qty:1});
 assert.equal(returnFromNothing(restored,loadedHero),false);
});

test('the pitch’s own interaction opens a Twilight echo for the coach',()=>{
 const {game,hero}=expedition();
 switchPartitionedExpeditionLayer(game,'quidditch-pitch');
 Object.assign(hero,{x:QUIDDITCH_COACH.x,y:QUIDDITCH_COACH.y,jumpHeight:0,broomMount:null});
 assert.equal(quidditchScenePrompt(game,hero),'Listen to Madam Hooch');
 assert.equal(interactQuidditchScene(game,hero),true);
 const view=npcDialogueView(game,hero);
 assert.equal(view.npc.name,QUIDDITCH_COACH.name);
 assert.equal(view.text,TWILIGHT_MUMBLE);
 assert.deepEqual(view.choices,[{label:'Step away',action:'close'}]);
 assert.equal(npcDialogueAction(game,hero,'quidditch:reset'),true);
 assert.equal(hero.ui.twilightMumble.name,QUIDDITCH_COACH.name);
 assert.equal(npcDialogueAction(game,hero,'choice:0'),true);
 assert.equal(hero.ui,null);
});

test('a student’s spoken train notice mumbles only for Twilight listeners',()=>{
 const {game,hero,guest}=expedition(),train=game.trainTest;
 const text='The view is clear today.',until=train.time+7;
 Object.assign(train,{studentSpeech:{text,until},notice:'Harry Potter: '+text,noticeUntil:until});
 assert.equal(visibleTrainNotice(game,hero),'Harry Potter: '+TWILIGHT_MUMBLE);
 assert.equal(visibleTrainNotice(game,guest),'Harry Potter: '+text);
 train.notice='Compartment door opened.';
 assert.equal(visibleTrainNotice(game,hero),train.notice);
});
