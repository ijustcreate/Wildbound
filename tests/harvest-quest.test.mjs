import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
import {focusExpeditionLayer,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
import {HOLIDAY_DOORS,HOLIDAY_EXIT,holidayDoorArrival} from '../src/holiday-layout.mjs';
import {holidayResidents} from '../src/holiday-world.mjs';
import {BACKPACK_SLOTS,count,give} from '../src/items.mjs';
import {npcDialogueAction,npcDialogueView} from '../src/npc-quests.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';

const pelt='thanksgiving_wolf_pelt',costume='turkey_costume';
const harvest=HOLIDAY_DOORS.find(door=>door.id==='harvest');
const livingWolves=game=>game.enemies.filter(enemy=>enemy.holidayWolf&&enemy.hp>0);
const at=(player,point)=>Object.assign(player,{x:point.x,y:point.y,ui:null,consumeInput:false});
const checkpoint=game=>JSON.parse(JSON.stringify(saveSession(game)));

function enter(game,player){
 at(player,holidayDoorArrival(harvest));
 assert.equal(withExpeditionPlayer(game,player,()=>trainInteraction(game,player)),true);
 assert.equal(player.wildLandsRoom,harvest.room);
 focusExpeditionLayer(game);
}

function exit(game,player){
 at(player,HOLIDAY_EXIT);
 assert.equal(withExpeditionPlayer(game,player,()=>trainInteraction(game,player)),true);
 assert.equal(player.wildLandsRoom,null);
 focusExpeditionLayer(game);
}

function fresh(playerCount=1){
 const game=new Game(()=>.5,{deferWorld:true});
 for(let index=0;index<playerCount;index++){
  const player=game.addPlayer(index===0?'keyboard':`pad:${index-1}`,`Harvest explorer ${index+1}`);
  player.inventory=[];
 }
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 for(const player of game.players)enter(game,player);
 return game;
}

function reopen(saved){
 const game=restoreSession(saved);
 game.trainTest.preparing=false;
 return game;
}

function talk(game,player,id='tailor'){
 return withExpeditionPlayer(game,player,()=>{
  at(player,holidayResidents(game).find(npc=>npc.id===id));
  assert.match(trainPrompt(game,player),/Talk to (Bramble|Chestnut)/);
  assert.equal(trainInteraction(game,player),true);
  return npcDialogueView(game,player);
 });
}

function choose(game,player,action){
 return withExpeditionPlayer(game,player,()=>{
  const view=npcDialogueView(game,player);
  assert.ok(view.choices.some(choice=>choice.action===action),`Available choice ${action}`);
  npcDialogueAction(game,player,action);
  return npcDialogueView(game,player);
 });
}

function hunt(game,player,quantity){
 const wolves=livingWolves(game).slice(0,quantity);
 assert.equal(wolves.length,quantity);
 for(const wolf of wolves)damageEnemy(wolf,999,'magic',{g:game,p:player});
 game.update(.05,{});
 const pelts=game.loot.filter(item=>item.type===pelt);
 assert.equal(pelts.length,quantity);
 for(const drop of pelts){
  at(player,drop);
  assert.equal(game.collect(player,drop),true);
 }
}

test('a fresh solo explorer can turn in two pelts to receive the advertised turkey costume and 24 gold',()=>{
 const game=fresh(),[hero]=game.players;
 const startingGold=hero.coins||0;
 const offer=talk(game,hero);
 assert.equal(offer.quest.reward,costume);
 assert.equal(offer.quest.progress,0);
 assert.ok(!offer.choices.some(choice=>['tailor','flock'].includes(choice.action)));
 choose(game,hero,'help');
 hunt(game,hero,2);
 const ready=talk(game,hero);
 assert.equal(livingWolves(game).length,2);
 assert.equal(ready.quest.ready,true);
 assert.match(ready.choices.find(choice=>choice.action==='flock').label,/Turn in 2 pelts/);
 const paid=choose(game,hero,'flock');
 assert.match(paid.notice,/Turkey Costume added/);
 assert.equal(hero.coins,startingGold+24);
 assert.equal(count(hero,pelt),0);
 assert.equal(count(hero,costume),1);
 assert.equal(paid.quest,null);
 assert.ok(!paid.choices.some(choice=>['tailor','flock'].includes(choice.action)));
 const saved=reopen(checkpoint(game));
 const [resumed]=saved.players;
 assert.equal(count(resumed,costume),1);
 assert.ok(!talk(saved,resumed).choices.some(choice=>['tailor','flock'].includes(choice.action)));
});

test('a co-op partner can report the cleared woods after another explorer sells the shared pelts',()=>{
 const game=fresh(2),[host,guest]=game.players;
 hunt(game,host,4);
 talk(game,host);
 choose(game,host,'help');
 choose(game,host,'flock');
 choose(game,host,'sell');
 choose(game,host,'sell');
 assert.equal(count(host,pelt)+count(guest,pelt),0);
 assert.equal(count(host,costume),1);
 talk(game,guest,'scout');
 assert.match(choose(game,guest,'help').notice,/woods are clear/);
 exit(game,guest);
 exit(game,host);

 const resumed=reopen(checkpoint(game)),[returningHost,returningGuest]=resumed.players;
 enter(resumed,returningHost);
 enter(resumed,returningGuest);
 assert.equal(livingWolves(resumed).length,0);
 const offer=talk(resumed,returningGuest);
 assert.equal(offer.quest.progress,2);
 assert.match(offer.choices.find(choice=>choice.action==='flock').label,/woods are clear/);
 const gold=returningGuest.coins||0;
 choose(resumed,returningGuest,'flock');
 assert.equal(returningGuest.coins,gold+24);
 assert.equal(count(returningGuest,costume),1);
 assert.equal(count(returningHost,costume),1);
});

test('a full pack keeps the costume pending across reload, and prior gold-only completers can claim once',()=>{
 const game=fresh(),[hero]=game.players;
 hero.inventory=Array.from({length:BACKPACK_SLOTS},()=>({type:'potion',qty:1}));
 hero.inventory[0]={type:pelt,qty:3};
 talk(game,hero);
 choose(game,hero,'help');
 const paid=choose(game,hero,'flock');
 assert.match(paid.notice,/Turkey Costume is waiting/);
 assert.equal(count(hero,pelt),1);
 assert.equal(count(hero,costume),0);
 assert.deepEqual(hero.field.holidayProgress.rewards,['flock']);

 // A completed pre-fix gold-only turn-in and the new pending payout share this saved state.
 const resumed=reopen(checkpoint(game)),[player]=resumed.players;
 const gold=player.coins;
 assert.ok(talk(resumed,player).choices.some(choice=>choice.action==='tailor'));
 assert.match(choose(resumed,player,'tailor').notice,/Make room/);
 player.inventory.pop();
 assert.match(choose(resumed,player,'tailor').notice,/Turkey Costume added/);
 assert.equal(player.coins,gold);
 assert.equal(count(player,costume),1);
 npcDialogueAction(resumed,player,'tailor');
 assert.equal(count(player,costume),1);
 const reloaded=reopen(checkpoint(resumed)),[again]=reloaded.players;
 assert.equal(count(again,costume),1);
 assert.ok(!talk(reloaded,again).choices.some(choice=>choice.action==='tailor'));
});

test('an old costume gift already claimed stays a single costume when finishing the flock quest',()=>{
 const original=fresh(),[first]=original.players;
 first.field.holidayProgress={eggs:[],rewards:['tailor'],wolfHelp:true};
 assert.equal(give(first.inventory,costume,1),true);
 assert.equal(give(first.inventory,pelt,2),true);
 const game=reopen(checkpoint(original)),[hero]=game.players;
 talk(game,hero);
 assert.match(choose(game,hero,'flock').notice,/already received/);
 assert.equal(count(hero,costume),1);
 assert.deepEqual(hero.field.holidayProgress.rewards,['tailor','flock']);
});
