import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {flooHearths,flooHearthName,flooDialogueView,flooDialogueAction,tickFlooTravel,HOMESTEAD_HEARTH} from '../src/floo-travel.mjs';
import {ALLEY_SHOP_HEARTH,completeHearthTravel,interactFlooHearth} from '../src/diagon-alley.mjs';
import {enterWildLandsByFloo,lobbyFlooDestinations} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_NAME,FELIX_ARCADE_HEARTH} from '../src/felix-arcade-layout.mjs';
import {give,take} from '../src/items.mjs';
import {REAL_WORLD_PIXEL} from '../src/wildbound-desktop-items.mjs';
import {flooFireTint,hasRealWorldPixels,digitalFlooScanProgress,DIGITAL_FLOO_EFFECT} from '../src/digital-floo.mjs';
import {expeditionRoom,expeditionLayersActive} from '../src/expedition-player-layers.mjs';
import {trainWorldBlocked,trainPrompt} from '../src/train-test.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {knowsFloo,discoverFloo} from '../src/floo-knowledge.mjs';
const powder=p=>p.inventory.filter(i=>i?.type==='floo_powder').reduce((n,i)=>n+i.qty,0);
const advance=g=>{for(let i=0;i<9;i++)g.update(.05,{keyboard:{}})};
test('real-world pixels individually reveal the arcade; an eligible whole party lands safely and restores room',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),players=['keyboard','pad:1','pad:2','pad:3'].map((device,i)=>g.addPlayer(device,'Explorer '+i));
 const initiator=players[0];give(initiator.inventory,'floo_powder',2);
 assert.equal(knowsFloo(initiator,FELIX_ARCADE_ROOM),false);
 const def=flooHearths(null,ALLEY_SHOP_HEARTH).find(x=>x.id===FELIX_ARCADE_ROOM);
 assert.deepEqual(def,FELIX_ARCADE_HEARTH);assert.equal(flooHearthName(def),FELIX_ARCADE_NAME);
 assert.ok(!lobbyFlooDestinations(initiator,players).some(h=>h.id===FELIX_ARCADE_ROOM));
 assert.equal(enterWildLandsByFloo(g,initiator,FELIX_ARCADE_ROOM,players).ok,false);assert.equal(powder(initiator),2);
 give(initiator.inventory,REAL_WORLD_PIXEL,2);
 assert.equal(lobbyFlooDestinations(initiator,players).find(h=>h.id===FELIX_ARCADE_ROOM)?.disabled,true);
 assert.equal(enterWildLandsByFloo(g,initiator,FELIX_ARCADE_ROOM,players).ok,false);
 for(const p of players.slice(1))give(p.inventory,REAL_WORLD_PIXEL,1);
 assert.equal(lobbyFlooDestinations(initiator,players).find(h=>h.id===FELIX_ARCADE_ROOM)?.disabled,false);
 assert.equal(enterWildLandsByFloo(g,initiator,FELIX_ARCADE_ROOM,players).ok,true);
 assert.equal(g.trainTest.design.activeRoom,FELIX_ARCADE_ROOM);
 assert.equal(expeditionLayersActive(g),true);
 assert.equal(g.portalTransition.effect,DIGITAL_FLOO_EFFECT);
 assert.equal(flooFireTint(g,FELIX_ARCADE_ROOM),'blue');
 assert.ok(players.every(p=>hasRealWorldPixels(p)&&digitalFlooScanProgress(g,p)===0));
 assert.equal(initiator.inventory.find(i=>i?.type===REAL_WORLD_PIXEL).qty,2);
 assert.deepEqual(players.map(powder),[1,0,0,0]);
 for(const [i,p] of players.entries()){
  assert.equal(expeditionRoom(g,p),FELIX_ARCADE_ROOM);
  assert.equal(knowsFloo(p,FELIX_ARCADE_ROOM),true);
  assert.equal(trainWorldBlocked(g,p.x,p.y,9),false);
  assert.ok(players.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=20));
 }
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(restored.trainTest.design.activeRoom,FELIX_ARCADE_ROOM);
 assert.ok(restored.players.every(p=>expeditionRoom(restored,p)===FELIX_ARCADE_ROOM));
 assert.ok(restored.players.every(p=>hasRealWorldPixels(p)&&digitalFlooScanProgress(restored,p)===1));
});
test('last-pinch traveler can leave safely via the real Floo dialogue and standard party-transfer pipeline',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');
 give(p.inventory,REAL_WORLD_PIXEL);give(p.inventory,'floo_powder',1);assert.equal(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok,true);
 assert.equal(powder(p),0);take(p.inventory,REAL_WORLD_PIXEL,1);assert.equal(hasRealWorldPixels(p),false);g.trainTest.preparing=false;
 Object.assign(p,FELIX_ARCADE_HEARTH.approach);assert.match(trainPrompt(g,p),/RETURN BY FLOO/);
 assert.equal(interactFlooHearth(g,p),true);
 const choice=flooDialogueView(g,p,ALLEY_SHOP_HEARTH).choices.find(c=>c.action==='floo:homestead');
 assert.ok(choice&&!choice.disabled);assert.match(choice.label,/free/i);
 flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,choice.action);
 assert.equal(g.trainTest.flooTransfer.freeReturn,true);
 assert.equal(flooFireTint(g,FELIX_ARCADE_ROOM),'blue');
 advance(g);
 assert.equal(g.trainTest.design.activeRoom||null,null);
 assert.equal(expeditionRoom(g,p),null);assert.equal(powder(p),0);
 assert.equal(g.trainTest.flooTransfer,undefined);
 assert.equal(g.portalTransition.effect,DIGITAL_FLOO_EFFECT);
 assert.equal(trainWorldBlocked(g,p.x,p.y,9),false);
});
test('shared no-split Floo decline leaves both explorers inside the arcade',()=>{
 const storage=new Map(),old=globalThis.localStorage;
 globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 storage.set('wildbound-multiplayer-view-mode','together');
 try{
  const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer'),q=g.addPlayer('pad:1','Friend');
  give(p.inventory,'floo_powder',1);give(p.inventory,REAL_WORLD_PIXEL);give(q.inventory,REAL_WORLD_PIXEL);
  assert.equal(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok,true);g.trainTest.preparing=false;
  Object.assign(p,FELIX_ARCADE_HEARTH.approach);assert.equal(interactFlooHearth(g,p),true);
  flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:homestead');
  assert.ok(g.trainTest.flooTransfer.invites.some(i=>i.id===q.id));
  assert.equal(powder(p),0);
  g.inventoryAction(q,'floo-decline');advance(g);
  assert.equal(g.trainTest.flooTransfer,undefined);
  assert.equal(expeditionRoom(g,p),FELIX_ARCADE_ROOM);
  assert.equal(expeditionRoom(g,q),FELIX_ARCADE_ROOM);
  assert.equal(powder(p),0);
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});

test('arcade Floo to whale ticks cabin fade and movement and recovers a saved arrival',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');g.persist=()=>{};
 give(p.inventory,'floo_powder',3);give(p.inventory,REAL_WORLD_PIXEL);discoverFloo(g,p,'whale-boat');
 assert.equal(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok,true);g.trainTest.preparing=false;
 Object.assign(p,FELIX_ARCADE_HEARTH.approach);assert.equal(interactFlooHearth(g,p),true);
 flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:whale-boat');advance(g);
 assert.equal(p.room,'whale-stomach');assert.equal(p.whaleCabin,true);assert.equal(powder(p),1);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));restored.persist=()=>{};restored.trainTest.preparing=false;
 const q=restored.players[0],oldX=q.roomX;
 for(let i=0;i<45;i++)restored.update(.05,{keyboard:i<5?{x:1}:{}});
 assert.equal(q.whaleFade,0,'arrival fade finishes even with arcade underlying scene');
 assert.ok(q.roomX>oldX,'movement belongs to cabin instead of arcade');
 assert.equal(expeditionRoom(restored,q),FELIX_ARCADE_ROOM,'return layer stays intact');
});

test('saved arcade discovery cannot substitute for the carried key; dropping it hides the destination and stale actions spend nothing',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');
 give(p.inventory,'floo_powder',4);discoverFloo(g,p,'homestead');discoverFloo(g,p,FELIX_ARCADE_ROOM);
 assert.ok(!lobbyFlooDestinations(p).some(h=>h.id===FELIX_ARCADE_ROOM));
 assert.equal(enterWildLandsByFloo(g,p,'homestead').ok,true);g.trainTest.preparing=false;
 give(p.inventory,REAL_WORLD_PIXEL,1);
 Object.assign(p,HOMESTEAD_HEARTH.approach||{x:HOMESTEAD_HEARTH.x,y:HOMESTEAD_HEARTH.y+11});
 assert.ok(interactFlooHearth(g,p));
 assert.ok(flooDialogueView(g,p,ALLEY_SHOP_HEARTH).choices.some(c=>c.action==='floo:'+FELIX_ARCADE_ROOM&&!c.disabled));
 take(p.inventory,REAL_WORLD_PIXEL,1);
 flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:'+FELIX_ARCADE_ROOM);
 assert.equal(g.trainTest.flooTransfer,undefined);assert.equal(powder(p),3);
 give(p.inventory,REAL_WORLD_PIXEL,1);
 flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:'+FELIX_ARCADE_ROOM);
 assert.ok(g.trainTest.flooTransfer);assert.equal(flooFireTint(g,'homestead'),'blue');
 take(p.inventory,REAL_WORLD_PIXEL,1);
 advance(g);
 assert.equal(expeditionRoom(g,p),null);assert.equal(g.trainTest.flooTransfer,undefined);assert.equal(powder(p),3);
});
test('split-world trip only offers and materializes eligible explorers; the arrival scan is local and immediately expires',()=>{
 const storage=new Map(),old=globalThis.localStorage;globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 storage.set('wildbound-multiplayer-view-mode','dynamic');
 try{
  const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer'),q=g.addPlayer('pad:1','Friend'),r=g.addPlayer('pad:2','No key');
  give(p.inventory,'floo_powder',3);for(const hero of g.players)discoverFloo(g,hero,'homestead');
  assert.equal(enterWildLandsByFloo(g,p,'homestead').ok,true);g.trainTest.preparing=false;
  give(p.inventory,REAL_WORLD_PIXEL);give(q.inventory,REAL_WORLD_PIXEL);
  Object.assign(p,HOMESTEAD_HEARTH.approach||{x:HOMESTEAD_HEARTH.x,y:HOMESTEAD_HEARTH.y+11});
  assert.ok(interactFlooHearth(g,p));flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:'+FELIX_ARCADE_ROOM);
  assert.deepEqual(g.trainTest.flooTransfer.invites.map(i=>i.id),[q.id]);assert.ok(q.ui?.flooInvite);assert.ok(!r.ui?.flooInvite);
  g.inventoryAction(q,'floo-join');advance(g);
  assert.equal(expeditionRoom(g,p),FELIX_ARCADE_ROOM);assert.equal(expeditionRoom(g,q),FELIX_ARCADE_ROOM);assert.equal(expeditionRoom(g,r),null);
  assert.equal(g.portalTransition.effect,DIGITAL_FLOO_EFFECT);assert.deepEqual(g.portalTransition.ids,[p.id,q.id]);
  assert.ok(digitalFlooScanProgress(g,p)<1);assert.ok(digitalFlooScanProgress(g,q)<1);assert.equal(digitalFlooScanProgress(g,r),1);
  for(let i=0;i<15;i++)g.update(.05,{});
  assert.ok(g.players.every(hero=>digitalFlooScanProgress(g,hero)===1));assert.equal(powder(p),1);
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});
