import assert from 'node:assert/strict';
import test from 'node:test';
import {BACKPACK_SLOTS,ITEMS} from '../src/items.mjs';
import {
 HOGWARTS_DUELLING_EVENTS,HOGWARTS_DUELLING_REWARDS,dailyHogwartsDuelRival,hogwartsDuelDay,hogwartsDuelProgress,
 hogwartsDuelRewardStatus,recordHogwartsDuelResult,claimHogwartsDuelReward,
} from '../src/hogwarts-duelling-rewards.mjs';

test('practice awards unlock independently and duplicate or losing results cannot pay twice',()=>{
 const first={coins:4,inventory:[],npcQuests:{other:{completed:true}}},second={coins:4,inventory:[]};
 const lost=recordHogwartsDuelResult(first,{id:'practice-1',mode:'practice',tier:1,won:false});
 assert.deepEqual(lost,{ok:true,won:false,coins:0});
 assert.equal(hogwartsDuelRewardStatus(first,'initiate-kit'),'locked');
 const won=recordHogwartsDuelResult(first,{id:'practice-2',mode:'practice',tier:'initiate',won:true});
 assert.deepEqual(won,{ok:true,won:true,coins:4,dailyBonus:0});
 assert.equal(hogwartsDuelRewardStatus(first,'initiate-kit'),'ready');
 assert.equal(hogwartsDuelRewardStatus(first,'adept-kit'),'locked');
 assert.equal(hogwartsDuelRewardStatus(second,'initiate-kit'),'locked');
 const restored=JSON.parse(JSON.stringify(first));
 assert.equal(recordHogwartsDuelResult(restored,{id:'practice-2',mode:'practice',tier:1,won:true}).reason,'recorded');
 assert.equal(restored.coins,8);
 assert.equal(restored.npcQuests.other.completed,true);
 assert.equal(hogwartsDuelProgress(restored).matches,2);
 assert.equal(hogwartsDuelProgress(restored).unlockedTier,2);
 assert.equal(recordHogwartsDuelResult(restored,{id:'skip',mode:'practice',tier:4,won:true}).reason,'tier-locked');
 for(let tier=2;tier<=5;tier++){
  assert.equal(hogwartsDuelProgress(restored).unlockedTier,tier);
  assert.equal(recordHogwartsDuelResult(restored,{id:'stage-'+tier,mode:'practice',tier,won:true}).ok,true);
 }
 assert.deepEqual(hogwartsDuelProgress(restored).practiceWins,[1,1,1,1,1]);
 assert.equal(hogwartsDuelProgress(restored).unlockedTier,5);
 assert.equal(hogwartsDuelRewardStatus(restored,'master-kit'),'ready');
});

test('a full backpack leaves club awards and coins available until the whole prize fits',()=>{
 let saves=0;
 const game={persist(){saves++;}},player={inventory:Array.from({length:BACKPACK_SLOTS},()=>({type:'lantern',qty:1})),coins:2};
 recordHogwartsDuelResult(player,{id:'rival-finish',mode:'rival',opponentId:'duel-rival',won:true});
 assert.equal(hogwartsDuelRewardStatus(player,'rival-win'),'ready');
 assert.equal(claimHogwartsDuelReward(game,player,'rival-win').reason,'backpack-full');
 assert.equal(player.coins,10);
 assert.equal(saves,0);
 player.inventory.pop();
 assert.equal(claimHogwartsDuelReward(game,player,'rival-win').ok,true);
 assert.equal(claimHogwartsDuelReward(game,player,'rival-win').reason,'claimed');
 assert.equal(player.inventory.at(-1).type,'alley_moonstitch_robe');
 assert.equal(player.coins,28);
 assert.equal(saves,1);
 assert.ok(HOGWARTS_DUELLING_REWARDS.every(definition=>ITEMS[definition.item]));
 recordHogwartsDuelResult(player,{id:'sparring-finish',mode:'pvp',won:true});
 assert.equal(hogwartsDuelRewardStatus(player,'pvp-win'),'ready');
 assert.equal(player.coins,28);
});

test('event definitions supply the arena rules and the daily rival rotates with one bonus per UTC day',()=>{
 const player={inventory:[]},options=['one','two','three'];
 const before=new Date('2026-11-29T23:59:59.000Z'),after=new Date('2026-11-30T00:00:00.000Z');
 assert.equal(hogwartsDuelDay(before),'2026-11-29');
 assert.notEqual(dailyHogwartsDuelRival(options,before),dailyHogwartsDuelRival(options,after));
 assert.equal(HOGWARTS_DUELLING_EVENTS.find(event=>event.id==='ward-pressure').wardPulseSeconds,5);
 assert.equal(HOGWARTS_DUELLING_EVENTS.find(event=>event.id==='sixth-bell').limitSeconds,60);
 const daily=(id,date)=>recordHogwartsDuelResult(player,{id,date,mode:'rival',eventId:'daily-rival',won:true});
 assert.equal(daily('day-one-first',before).dailyBonus,6);
 assert.equal(daily('day-one-second',before).dailyBonus,0);
 assert.equal(daily('day-two-first',after).dailyBonus,6);
 assert.equal(daily('stale-day-one',before).dailyBonus,0);
 assert.equal(hogwartsDuelProgress(player).eventWins['daily-rival'],2);
 assert.equal(recordHogwartsDuelResult(player,{id:'wrong-tier',mode:'practice',tier:1,eventId:'ward-pressure',won:true}).reason,'event');
 assert.equal(hogwartsDuelProgress(player).eventWins['ward-pressure'],undefined);
 recordHogwartsDuelResult(player,{id:'right-tier',mode:'practice',tier:2,eventId:'ward-pressure',won:true});
 assert.equal(hogwartsDuelProgress(player).eventWins['ward-pressure'],1);
 assert.equal(hogwartsDuelRewardStatus(player,'ward-win'),'ready');
 assert.equal(hogwartsDuelRewardStatus(player,'circuit-win'),'locked');
 assert.deepEqual(hogwartsDuelProgress(player).practiceWins,[0,0,0,0,0]);
});
