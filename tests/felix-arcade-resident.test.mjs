import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give} from '../src/items.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM,felixArcadeBlocked} from '../src/felix-arcade-layout.mjs';
import {arcadeFelixResident,tickFelixArcadeResident,yieldFelixArcadeResident,arcadeFelixDialogueView,arcadeFelixSpeech,FELIX_ARCADE_REMAINS} from '../src/felix-arcade-resident.mjs';
import {interactFelixArcade,felixArcadePrompt} from '../src/felix-arcade-room.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
import {activeArcadeSeat} from '../src/felix-arcade-seating.mjs';
const setup=()=>{const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');g.persist=()=>{};give(p.inventory,'floo_powder',2);give(p.inventory,'real_world_pixel',1);assert.equal(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok,true);g.trainTest.preparing=false;return {g,p,a:arcadeFelixResident(g)};};
test('native Game ticks separate non-player resident and cycles naturally through games and sleep',()=>{const {g,p,a}=setup();const start={x:a.x,y:a.y};for(let i=0;i<40;i++)g.update(.05,{keyboard:{}});assert.ok(Math.hypot(a.x-start.x,a.y-start.y)>5);assert.equal(g.players.length,1);assert.ok(!g.players.includes(a));let sleeping=false,playing=new Set(),resumed=false;for(let i=0;i<2200;i++){tickFelixArcadeResident(g,.05);assert.equal(felixArcadeBlocked(a.x,a.y,7),false);if(a.phase==='playing'){playing.add(a.cabinet);if(sleeping)resumed=true;}if(a.phase==='sleeping')sleeping=true;if(resumed)break;}assert.ok(playing.size>=2);assert.ok(sleeping);assert.ok(resumed);});
test('cabinet yield never spends coins; right stool remains available while Felix sleeps on his private bench',()=>{const {g,p,a}=setup();a.phase='playing';a.cabinet='star-runner';p.x=a.x;p.y=a.y;const inv=JSON.stringify(p.inventory);yieldFelixArcadeResident(g,p,{id:'star-runner'});assert.equal(a.phase,'yield');assert.equal(a.cabinet,null);assert.equal(JSON.stringify(p.inventory),inv);Object.assign(p,{x:422,y:186});a.phase='sleeping';a.x=38;a.y=282;a.timer=18;assert.equal(interactFelixArcade(g,p),true);assert.ok(activeArcadeSeat(g,p));assert.equal(a.phase,'sleeping');});
test('both remains produce distinct local world speech without an interaction lock; direct talk reaches all lore',()=>{const {g,p,a}=setup();const text=[];for(const rem of FELIX_ARCADE_REMAINS){Object.assign(p,{x:rem.x,y:rem.y});Object.assign(a,{x:rem.x-24,y:rem.y});p.ui=null;p.consumeInput=false;assert.equal(felixArcadePrompt(g,p),'INSPECT REMAINS');assert.equal(interactFelixArcade(g,p),true);assert.equal(p.ui,null);assert.equal(p.consumeInput,false);text.push(arcadeFelixSpeech(g).text);}assert.notEqual(text[0],text[1]);Object.assign(p,{x:242,y:115});Object.assign(a,{x:242,y:117});assert.equal(interactFelixArcade(g,p),true);assert.match(npcDialogueView(g,p).text,/curious/);npcDialogueAction(g,p,'felix:games');npcDialogueAction(g,p,'felix:feedback');assert.match(npcDialogueView(g,p).text,/one better/);npcDialogueAction(g,p,'felix:art');assert.match(npcDialogueView(g,p).text,/silhouette/);npcDialogueAction(g,p,'felix:experiments');npcDialogueAction(g,p,'felix:construct');assert.match(npcDialogueView(g,p).text,/Every thing is a construct/);npcDialogueAction(g,p,'felix:time');assert.match(npcDialogueView(g,p).text,/Time doesn’t work the same in here/);npcDialogueAction(g,p,'close');assert.equal(p.ui,null);assert.equal(g.players.length,1);});
test('remains inspect points and game route leave the real hearth and gallery doorway open',()=>{const {g,p,a}=setup();for(const pt of [{x:68,y:70},{x:520,y:104},{x:540,y:104}])assert.equal(felixArcadeBlocked(pt.x,pt.y,7),false);assert.equal(FELIX_ARCADE_REMAINS.length,2);assert.ok(FELIX_ARCADE_REMAINS.every(o=>o.x>450&&o.y>220));assert.ok(!g.players.includes(a));});
test('Felix will not hijack dialogue from a second controller, and neither resident nor conversation becomes a player',()=>{const {g,p,a}=setup();Object.assign(p,{x:242,y:115});Object.assign(a,{x:242,y:117});interactFelixArcade(g,p);const ui=p.ui;assert.ok(ui);p.device='pad:2';npcDialogueAction(g,p,'close');assert.equal(p.ui,ui);p.device='keyboard';npcDialogueAction(g,p,'close');assert.equal(p.ui,null);assert.equal(g.players.length,1);assert.notEqual(p.id,a.id);});

test('every canonical cabinet approach wins over nearby remains but inspecting either skeleton still works',async()=>{
 const {FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,arcadeCabinetAccess,nearestArcadeCabinet}=await import('../src/felix-arcade-layout.mjs');
 const {nearArcadeFelixRemains}=await import('../src/felix-arcade-resident.mjs');
 const {g,p}=setup();
 for(const cab of [...FELIX_ARCADE_CABINETS,...FELIX_ARCADE_FURNITURE.filter(c=>['cocktail','pinball'].includes(c.kind))]){
  Object.assign(p,arcadeCabinetAccess(cab));p.ui=null;
  assert.ok(nearestArcadeCabinet(p),cab.id);
  assert.equal(nearArcadeFelixRemains(p),undefined,cab.id);
  assert.notEqual(felixArcadePrompt(g,p),'INSPECT REMAINS',cab.id);
 }
 for(const rem of FELIX_ARCADE_REMAINS){Object.assign(p,rem);p.ui=null;assert.equal(nearArcadeFelixRemains(p),rem);assert.equal(felixArcadePrompt(g,p),'INSPECT REMAINS');}
});
