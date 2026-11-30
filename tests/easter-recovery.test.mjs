import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {BACKPACK_SLOTS,count} from '../src/items.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {focusExpeditionLayer,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
import {npcDialogueAction,npcDialogueView} from '../src/npc-quests.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {HOLIDAY_DOORS,HOLIDAY_EXIT,holidayDoorArrival} from '../src/holiday-layout.mjs';
import {holidayResidents,visibleHuntEggs} from '../src/holiday-world.mjs';
import {holidayWorldPoint} from '../src/holiday-size.mjs';
import {EASTER_INTERACTIVE_PROPS} from '../src/easter-wilds-layout.mjs';
import {EASTER_ORCHARD_BASKET} from '../src/easter-wilds-interactions.mjs';

const room='holiday-easter';
const door=HOLIDAY_DOORS.find(entry=>entry.room===room);
const basket=holidayWorldPoint(room,EASTER_INTERACTIVE_PROPS.find(prop=>prop.id===EASTER_ORCHARD_BASKET));
const roundTrip=game=>restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
const reserve=p=>p.field?.easterPrizeEggs||0;
const eggs=p=>count(p,'easter_egg');
const at=(p,point)=>Object.assign(p,{x:point.x,y:point.y,consumeInput:false,ui:null});

function expedition(coop=false){
 const game=new Game(()=>.5,{deferWorld:true});
 const hero=game.addPlayer('keyboard','Zinn');
 const other=coop?game.addPlayer('pad:0','Ada'):null;
 game.persist=()=>{};
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 enter(game,hero);
 return {game,hero,other};
}

function enter(game,p){
 at(p,holidayDoorArrival(door));
 assert.ok(withExpeditionPlayer(game,p,()=>trainInteraction(game,p)));
 assert.equal(p.wildLandsRoom,room);
 focusExpeditionLayer(game);
}

function collect(game,p,locations){
 for(const egg of locations){
  at(p,egg);
  assert.match(trainPrompt(game,p),/Pick up painted egg/);
  assert.ok(trainInteraction(game,p));
 }
}

function sortBasket(game,p){
 at(p,basket);
 assert.match(trainPrompt(game,p),/Sort the orchard basket/);
 assert.ok(trainInteraction(game,p));
 game.trainTest.time+=3;
}

function talkToBunny(game,p){
 const bunny=holidayResidents(game).find(resident=>resident.id==='easter-bunny');
 assert.ok(trainInteraction(game,at(p,bunny)));
 assert.equal(p.ui.holidayNpc,'easter-bunny');
}

function trade(game,p,key,times=1){
 for(let i=0;i<times;i++)assert.ok(npcDialogueAction(game,p,key));
}

test('a fresh Easter visitor can buy five chocolates first and earn all three prizes',()=>{
 const {game,hero}=expedition();
 assert.equal(reserve(hero),0);
 const hunt=visibleHuntEggs(hero);
 assert.equal(hunt.length,38);
 collect(game,hero,hunt.slice(0,5));
 talkToBunny(game,hero);
 trade(game,hero,'chocolate',5);
 assert.equal(count(hero,'easter_chocolate'),5);
 assert.match(npcDialogueView(game,hero).quest.description,/Ask Ada at the orchard basket/);
 at(hero,basket);
 assert.match(trainPrompt(game,hero),/spare prize eggs/);
 sortBasket(game,hero);
 assert.equal(eggs(hero),1);
 assert.equal(reserve(hero),1);
 collect(game,hero,hunt.slice(5));
 talkToBunny(game,hero);
 trade(game,hero,'chess');
 trade(game,hero,'bunny');
 trade(game,hero,'console');
 assert.equal(count(hero,'canopy_chess_set'),1);
 assert.equal(count(hero,'bunny_costume'),1);
 assert.equal(count(hero,'pocket_game_console'),1);
 assert.equal(eggs(hero),0);
 assert.equal(reserve(hero),0);
 assert.equal(visibleHuntEggs(hero).length,0);
 sortBasket(game,hero);
 assert.equal(reserve(hero),0);
 assert.equal(count(hero,'easter_chocolate'),5);
});

test('a legacy exhausted hunt at 19 eggs recovers the console across checkpoint reloads',()=>{
 const {game,hero}=expedition();
 collect(game,hero,visibleHuntEggs(hero));
 sortBasket(game,hero);
 talkToBunny(game,hero);
 trade(game,hero,'chocolate',5);
 trade(game,hero,'chess');
 trade(game,hero,'bunny');
 assert.equal(hero.field.easterPrizeEggs,undefined);
 assert.equal(eggs(hero),19);
 assert.equal(visibleHuntEggs(hero).length,0);
 assert.ok(trainInteraction(game,at(hero,HOLIDAY_EXIT)));
 assert.equal(hero.wildLandsRoom,null);

 const restored=roundTrip(game),returning=restored.players[0];
 enter(restored,returning);
 talkToBunny(restored,returning);
 trade(restored,returning,'console');
 assert.match(npcDialogueView(restored,returning).notice,/Ask Ada at the orchard basket/);
 assert.equal(eggs(returning),19);
 assert.equal(count(returning,'pocket_game_console'),0);
 sortBasket(restored,returning);
 sortBasket(restored,returning);
 assert.equal(eggs(returning),19);
 assert.equal(reserve(returning),1);

 const resumed=roundTrip(restored),resuming=resumed.players[0];
 assert.equal(reserve(resuming),1);
 talkToBunny(resumed,resuming);
 trade(resumed,resuming,'console');
 trade(resumed,resuming,'console');
 assert.equal(count(resuming,'pocket_game_console'),1);
 assert.equal(eggs(resuming),0);
 assert.equal(reserve(resuming),0);
 const finished=roundTrip(resumed).players[0];
 assert.equal(count(finished,'pocket_game_console'),1);
 assert.deepEqual(finished.field.holidayProgress.rewards,['chess','bunny','console']);
});

test('spare eggs stay personal, cannot buy chocolate, and survive a failed full-pack trade',()=>{
 const {game,hero,other}=expedition(true);
 enter(game,other);
 collect(game,hero,visibleHuntEggs(hero));
 sortBasket(game,hero);
 talkToBunny(game,hero);
 trade(game,hero,'chocolate',39);
 assert.equal(eggs(hero),0);
 sortBasket(game,hero);
 assert.equal(reserve(hero),35);
 assert.equal(reserve(other),0);
 assert.equal(visibleHuntEggs(other).length,38);
 sortBasket(game,other);
 assert.equal(eggs(other),1);
 assert.equal(reserve(other),0);
 talkToBunny(game,hero);
 trade(game,hero,'chocolate');
 assert.equal(count(hero,'easter_chocolate'),39);
 assert.equal(reserve(hero),35);

 hero.inventory=Array.from({length:BACKPACK_SLOTS},()=>({type:'wood',qty:1}));
 trade(game,hero,'console');
 assert.match(npcDialogueView(game,hero).notice,/space in your backpack/);
 assert.equal(reserve(hero),35);
 assert.equal(count(hero,'pocket_game_console'),0);
 hero.inventory.pop();
 trade(game,hero,'console');
 assert.equal(reserve(hero),15);
 assert.equal(count(hero,'pocket_game_console'),1);
});
