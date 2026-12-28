import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {Profiles} from '../src/profiles.mjs';
import {give,count} from '../src/items.mjs';
import {witchView,witchAction} from '../src/lobby-floo-witch.mjs';
import {flooHearths,THREE_BROOMSTICKS_HEARTH} from '../src/floo-travel.mjs';
import {lobbyFlooUnlocked,lobbyFlooDestinations,enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {ALLEY_SHOP_HEARTH} from '../src/diagon-alley.mjs';
import {knowsFloo,discoverFloo} from '../src/floo-knowledge.mjs';
import {wildsUnlocked} from '../src/expedition-menu.mjs';
import {carriesInnWand} from '../src/hogsmeade.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {IRI_TWILIGHT_HEARTH_ID} from '../src/brinebell-layout.mjs';
import {expeditionRoom} from '../src/expedition-player-layers.mjs';
const hearths=()=>flooHearths(null,ALLEY_SHOP_HEARTH);
function fresh(two=false){
 const g=new Game(()=>.42,{deferWorld:true}),profiles=new Profiles();
 g.persist=g.onSound=()=>{};profiles.save=()=>{};
 const a=g.addPlayer('keyboard');profiles.assign(a,profiles.create('Fern'));
 const b=two?g.addPlayer('pad:1'):null;if(b)profiles.assign(b,profiles.create('Alder'));
 return {g,profiles,a,b};
}
test('fresh hero can explicitly learn every current Floo address, without a wand or inherited campaign completion',()=>{
 const {g,a,b}=fresh(true);
 assert.equal(carriesInnWand(a),false);
 assert.equal(lobbyFlooUnlocked(g),false);assert.equal(wildsUnlocked(g),false);
 assert.deepEqual(lobbyFlooDestinations(a),[]);assert.deepEqual(lobbyFlooDestinations(b),[]);
 assert.ok(witchView(a).choices.some(c=>c.action==='teach'));
 assert.ok(!witchView(a).choices.some(c=>c.action==='gift'));
 let saves=0;g.persist=()=>saves++;
 witchAction(g,a,'gift');assert.equal(count(a,'floo_powder'),0);assert.equal(saves,0);
 witchAction(g,a,'teach');assert.equal(saves,1);
 const all=hearths().map(h=>h.id);
 assert.ok(all.includes('felix-arcade')&&all.includes(IRI_TWILIGHT_HEARTH_ID));
 assert.deepEqual(new Set(a.field.floo),new Set(['lobby',...all]));
 assert.ok(lobbyFlooDestinations(a).every(d=>!d.disabled));
 assert.deepEqual(new Set(lobbyFlooDestinations(a).map(d=>d.id)),new Set(all));
 assert.equal(lobbyFlooUnlocked(g),false,'untrained party member still gates group travel');assert.equal(wildsUnlocked(g),false);
 assert.ok(!b.field.debugFlooAll);assert.deepEqual(lobbyFlooDestinations(b),[]);
 assert.ok(witchView(a).choices.some(c=>c.action==='gift'));
 witchAction(g,a,'gift');witchAction(g,a,'gift');assert.equal(count(a,'floo_powder'),3);assert.equal(saves,2);
 witchAction(g,b,'teach');assert.equal(lobbyFlooUnlocked(g),true);assert.equal(wildsUnlocked(g),false);
});
test('mouse teaching and knowledge survive profile capture, stale checkpoint reconcile and hero switching',async()=>{
 const {g,profiles,a}=fresh();
 const original=profiles.data.heroes[0];
 const older=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 witchAction(g,a,'teach');witchAction(g,a,'gift');await profiles.capture(g);
 const newer=new Profiles();
 newer.data=JSON.parse(JSON.stringify(profiles.data));newer.save=()=>{};
 newer.reconcileCheckpoint(older);
 assert.ok(older.players[0].field.debugFlooAll&&older.players[0].field.flooGift);
 assert.ok(hearths().every(h=>knowsFloo(older.players[0],h.id)));
 assert.ok(lobbyFlooUnlocked(older));assert.equal(wildsUnlocked(older),false);
 const back=restoreSession(JSON.parse(JSON.stringify(saveSession(older))));
 assert.ok(back.players[0].field.debugFlooAll&&knowsFloo(back.players[0],'felix-arcade'));
 const unrelated=newer.create('Bramble');newer.assign(a,unrelated);
 assert.ok(!a.field.debugFlooAll);assert.equal(knowsFloo(a,'felix-arcade'),false);
 newer.assign(a,newer.data.heroes.find(h=>h.id===original.id));
 assert.ok(a.field.debugFlooAll);assert.ok(hearths().every(h=>knowsFloo(a,h.id)));
 // Conversely, a newer normal profile cannot accidentally erase a valid
 // explicit debug lesson stored in the same hero's older checkpoint.
 const checkpoint=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const record=newer.data.heroes.find(h=>h.id===a.profileId);
 delete record.field.debugFlooAll;record.field.floo=[];record.revision=Date.now()+10000;
 newer.reconcileCheckpoint(checkpoint);assert.ok(checkpoint.players[0].field.debugFlooAll);
 assert.ok(hearths().every(h=>knowsFloo(checkpoint.players[0],h.id)));
});
test('a fresh taught hero can actually travel to the castle astronomy hearth, Iri Void house, arcade and inn; each journey spends powder',()=>{
 const astronomy=hearths().find(h=>/astronomy|observatory/i.test(h.name||h.id));
 assert.ok(astronomy,'castle astronomy hearth must remain in network');
 for(const target of [astronomy.id,IRI_TWILIGHT_HEARTH_ID,'felix-arcade',THREE_BROOMSTICKS_HEARTH.id]){
  const {g,a}=fresh();witchAction(g,a,'teach');witchAction(g,a,'gift');
  assert.equal(wildsUnlocked(g),false);assert.ok(lobbyFlooUnlocked(g));
  assert.ok(lobbyFlooDestinations(a).some(d=>d.id===target&&!d.disabled),target);
  const result=enterWildLandsByFloo(g,a,target);assert.ok(result.ok,target+': '+result.message);
  assert.equal(count(a,'floo_powder'),2);
  assert.ok(knowsFloo(a,target));
  if(target==='felix-arcade')assert.equal(expeditionRoom(g,a),'felix-arcade');
  if(target===IRI_TWILIGHT_HEARTH_ID)assert.ok(a.twilightReality);
  if(target===astronomy.id)assert.equal(expeditionRoom(g,a),astronomy.room);
 }
});
test('ordinary discovery alone still respects campaign/inn/arcade gates; debug lesson never grants physical items except explicit one-time gift',()=>{
 const {g,a}=fresh();give(a.inventory,'floo_powder',2);
 discoverFloo(g,a,THREE_BROOMSTICKS_HEARTH.id);discoverFloo(g,a,'felix-arcade');
 assert.equal(lobbyFlooUnlocked(g),false);assert.equal(lobbyFlooDestinations(a).find(d=>d.id===THREE_BROOMSTICKS_HEARTH.id)?.disabled,true);
 assert.ok(!lobbyFlooDestinations(a).some(d=>d.id==='felix-arcade'));
 assert.equal(enterWildLandsByFloo(g,a,THREE_BROOMSTICKS_HEARTH.id).ok,false);
 assert.equal(enterWildLandsByFloo(g,a,'felix-arcade').ok,false);
 assert.equal(count(a,'floo_powder'),2);
 const inventory=structuredClone(a.inventory),coins=a.coins;
 witchAction(g,a,'teach');
 assert.deepEqual(a.inventory,inventory);assert.equal(a.coins,coins);assert.equal(carriesInnWand(a),false);
 assert.ok(!a.field.wildboundPorted);assert.equal(wildsUnlocked(g),false);
});