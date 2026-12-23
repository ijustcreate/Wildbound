import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {trainInteraction,trainPrompt,trainWorldBlocked} from '../src/train-test.mjs';
import {wardrobeMagicActive,wardrobeRoomState,WARDROBE_HANDLE,WARDROBE_TEST_SWITCH,WARDROBE_ARRIVAL,WARDROBE_SOUTH_DOOR} from '../src/wardrobe-room-runtime.mjs';
import {WARDROBE_ROOM,wardrobeRoomBlocked} from '../src/wardrobe-room-layout.mjs';
import {WARDROBE_WILDS_SITE,WARDROBE_TUMNUS,wardrobeWildsPortalVisible} from '../src/wardrobe-wilds-site.mjs';
import {wardrobeLucyPosition} from '../src/wardrobe-lucy.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {expeditionRoom,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
import {snapshotWildLands,restoreWildLands} from '../src/wild-lands-session.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {give,count} from '../src/items.mjs';
import {nativeWildProps} from '../src/wild-native-biomes.mjs';
import {harvest,propBase,waterAt} from '../src/environment.mjs';
import {collectNearbyWorldLoot} from '../src/inventory-world.mjs';
function setup(coop=false){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Wardrobe explorer'),q=coop?g.addPlayer('pad0','Second explorer'):null;
 g.start();g.persist=()=>{};g.onSound=()=>{};
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 place(p,WARDROBE_WILDS_SITE.arrival.x,WARDROBE_WILDS_SITE.arrival.y-25);
 if(q)place(q,WARDROBE_WILDS_SITE.x+100,WARDROBE_WILDS_SITE.y+80);
 g.sky.elapsed=30;
 return {g,p,q,t};
}
function place(p,x,y){Object.assign(p,{x,y,hp:100,room:null,ui:null,consumeInput:false,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,jumpHeight:0,jumpVelocity:0,groundHeight:0});}
function engage(g,p){p.consumeInput=false;return trainInteraction(g,p);}
test('native Wilds portal day/dusk/dawn only; lamppost NPC remains at night',()=>{
 const {g,p,t}=setup();for(const time of [0,270,470]){g.sky.elapsed=time;assert.ok(wardrobeWildsPortalVisible(g));assert.match(trainPrompt(g,p),/Enter wardrobe world/i);}
 g.sky.elapsed=350;assert.equal(wardrobeWildsPortalVisible(g),false);assert.doesNotMatch(trainPrompt(g,p),/Enter wardrobe world/i);
 assert.equal(engage(g,p),false);assert.equal(expeditionRoom(g,p),null);
 place(p,WARDROBE_TUMNUS.x,WARDROBE_TUMNUS.y+24);
 assert.match(trainPrompt(g,p),/TALK TO MR TUMNUS/i);assert.ok(engage(g,p));assert.match(npcDialogueView(g,p).text,/visitor/i);
});
test('actual travel, protected room, close reveal, quest dialogue and same-spot return',()=>{
 const {g,p,t}=setup();
 assert.ok(engage(g,p));assert.equal(expeditionRoom(g,p),WARDROBE_ROOM);assert.equal(t.design.activeRoom,WARDROBE_ROOM);
 const s=wardrobeRoomState(g);assert.equal(s.doorsOpen,true);assert.equal(s.lucyRevealed,false);
 assert.equal(waterAt(g,p.x,p.y),'grass');assert.equal(trainWorldBlocked(g,7750,5300,7),true);
 place(p,wardrobeLucyPosition.x,wardrobeLucyPosition.y+30);assert.doesNotMatch(trainPrompt(g,p),/LUCY/i);
 place(p,WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);assert.match(trainPrompt(g,p),/Close wardrobe doors/i);
 assert.ok(engage(g,p));assert.equal(s.doorsOpen,false);assert.equal(s.lucyRevealed,true);
 place(p,wardrobeLucyPosition.x,wardrobeLucyPosition.y+26);assert.match(trainPrompt(g,p),/TALK TO LUCY/i);assert.ok(engage(g,p));
 assert.match(npcDialogueView(g,p).text,/startled|hiding/i);
 g.inventoryAction(p,'lucy:snow');g.inventoryAction(p,'lucy:accept');assert.equal(s.lucyQuestOffered,true);g.inventoryAction(p,'close');
 s.roomMinutes=720;assert.equal(wardrobeMagicActive(g),false);s.roomMinutes=780;assert.equal(wardrobeMagicActive(g),true);s.roomMinutes=899.99;assert.equal(wardrobeMagicActive(g),true);s.roomMinutes=900;assert.equal(wardrobeMagicActive(g),false);
 place(p,WARDROBE_TEST_SWITCH.x,WARDROBE_TEST_SWITCH.y+22);assert.match(trainPrompt(g,p),/Activate magical portal/i);assert.ok(engage(g,p));assert.ok(wardrobeMagicActive(g));
 place(p,WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);assert.match(trainPrompt(g,p),/Open wardrobe doors/i);assert.ok(engage(g,p));assert.equal(s.doorsOpen,true);
 place(p,WARDROBE_ARRIVAL.x,WARDROBE_ARRIVAL.y);assert.match(trainPrompt(g,p),/Go through the wardrobe/i);assert.ok(engage(g,p));assert.equal(expeditionRoom(g,p),null);
 assert.equal(p.x,WARDROBE_WILDS_SITE.arrival.x);assert.equal(p.y,WARDROBE_WILDS_SITE.arrival.y);
 // Native generated ice is a real harvest resource and the quest uses that exact item.
 g.scenery=nativeWildProps(t,{left:8900,top:5450,right:9500,bottom:6000});
 const rock=g.scenery.find(o=>['ice_rock','ice_spire'].includes(o.kind)&&!o.depleted);assert.ok(rock);
 const b=propBase(rock);place(p,b.x,b.y+28);p.faceX=0;p.faceY=-1;
 assert.ok(harvest(g,p,36,65));assert.ok(g.loot.some(l=>l.type==='raw_ice'));
 const item=g.loot.find(l=>l.type==='raw_ice');const quantity=item.qty;place(p,item.x,item.y);assert.ok(collectNearbyWorldLoot(g,p));assert.equal(count(p,'raw_ice'),quantity);
 place(p,WARDROBE_WILDS_SITE.x,WARDROBE_WILDS_SITE.y+30);assert.ok(engage(g,p));
 place(p,wardrobeLucyPosition.x,wardrobeLucyPosition.y+26);assert.ok(engage(g,p));const n=count(p,'raw_ice');g.inventoryAction(p,'lucy:ice');assert.equal(count(p,'raw_ice'),n-1);assert.equal(s.lucyQuestComplete,true);
 assert.match(npcDialogueView(g,p).text,/brothers and sister/);g.inventoryAction(p,'lucy:ice');assert.equal(count(p,'raw_ice'),n-1);
 const save=JSON.parse(JSON.stringify(snapshotWildLands(t))),restored=restoreWildLands(save);assert.equal(restored.wardrobeRoom.lucyQuestComplete,true);assert.equal(restored.wardrobeRoom.lucyRevealed,true);
});
test('split party stays in its own expedition layer and transition never pulls another player',()=>{
 const {g,p,q}=setup(true);const prev={x:q.x,y:q.y};assert.ok(engage(g,p));assert.equal(expeditionRoom(g,p),WARDROBE_ROOM);assert.equal(expeditionRoom(g,q),null);assert.deepEqual({x:q.x,y:q.y},prev);
 let outside;withExpeditionPlayer(g,q,()=>{outside=g.trainTest.design.activeRoom||null;});assert.equal(outside,null);
 assert.equal(g.trainTest.design.activeRoom,WARDROBE_ROOM);
});


test('full checkpoint restores actual split player room, closed door, quest and independent clock',()=>{
 const {g,p,q,t}=setup(true);assert.ok(engage(g,p));
 place(p,WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);assert.ok(engage(g,p));
 const s=wardrobeRoomState(g);s.roomMinutes=844;s.lucyQuestOffered=true;s.lucyQuestComplete=true;
 const saved=JSON.parse(JSON.stringify(saveSession(g))),loaded=restoreSession(saved);
 loaded.trainTest.preparing=false;loaded.trainTest.streamDisabled=true;stopRailwayStream(loaded.trainTest);loaded.persist=()=>{};loaded.onSound=()=>{};
 const [a,b]=loaded.players;
 assert.equal(expeditionRoom(loaded,a),WARDROBE_ROOM);assert.equal(expeditionRoom(loaded,b),null);
 assert.equal(loaded.trainTest.design.activeRoom,WARDROBE_ROOM);assert.equal(loaded.trainTest.wardrobeRoom.doorsOpen,false);
 assert.ok(loaded.trainTest.wardrobeRoom.lucyRevealed&&loaded.trainTest.wardrobeRoom.lucyQuestComplete);
 assert.equal(loaded.trainTest.wardrobeRoom.roomMinutes,844);
 loaded.update(.05,{keyboard:{},pad0:{}});
 assert.ok(Math.abs(loaded.trainTest.wardrobeRoom.roomMinutes-844.15)<.00001,'clock advances exactly once across split layer');
});

test('native jump enters cabinet, which can close and reopen from within; locked south exit stays sealed',()=>{
 const {g,p,t}=setup();assert.ok(engage(g,p));const s=wardrobeRoomState(g);
 s.roomMinutes=720;
 place(p,WARDROBE_HANDLE.x,WARDROBE_HANDLE.y+12);
 const tick=(n,input={})=>{for(let k=0;k<n;k++)g.update(.05,{keyboard:input});};
 tick(6,{y:-1,jump:true});assert.ok(p.jumpHeight>0);
 tick(3,{y:-1});tick(12,{});assert.ok(p.y<WARDROBE_HANDLE.y);
 place(p,WARDROBE_ARRIVAL.x+32,WARDROBE_ARRIVAL.y-6);
 assert.match(trainPrompt(g,p),/Close wardrobe doors/i);assert.ok(engage(g,p));
 assert.equal(s.doorsOpen,false);assert.equal(s.lucyRevealed,true);
 assert.equal(wardrobeRoomBlocked(p.x,p.y,7,s),false);
 assert.match(trainPrompt(g,p),/Open wardrobe doors/i);assert.ok(engage(g,p));
 assert.equal(s.doorsOpen,true);
 place(p,WARDROBE_SOUTH_DOOR.x,WARDROBE_SOUTH_DOOR.y-7);
 assert.match(trainPrompt(g,p),/Try south door/i);assert.ok(engage(g,p));
 assert.equal(s.southRattleAt,t.time);assert.equal(expeditionRoom(g,p),WARDROBE_ROOM);
 assert.equal(trainWorldBlocked(g,WARDROBE_SOUTH_DOOR.x,5580,7),true);
});
test('actual explorer input continues through reveal, stale dialogue release and Lucy walking',async()=>{
 const {wardrobeLucyLocation,wardrobeLucySpeech}=await import('../src/wardrobe-lucy.mjs');
 const {g,p,t}=setup();assert.ok(engage(g,p));const s=wardrobeRoomState(g);
 place(p,WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);assert.ok(engage(g,p));assert.ok(s.lucyRevealed);
 const tick=(n,input={})=>{for(let k=0;k<n;k++)g.update(.05,{keyboard:input});};
 // No dialogue opened implicitly when the hiding spot is revealed.
 const y0=p.y;tick(12,{y:1});assert.ok(p.y>y0+30);assert.equal(p.ui,null);
 place(p,wardrobeLucyPosition.x,wardrobeLucyPosition.y+26);assert.ok(engage(g,p));assert.ok(p.ui.wardrobeLucy);
 // Recreate a stale panel after the actor moved out of talk range (e.g. restored
 // or changed controller). Don't manually clear ui/consumeInput before the tick.
 p.x=7860;p.y=5450;const x=p.x;
 tick(10,{x:1});assert.ok(p.x>x+30);assert.equal(p.ui,null);assert.equal(p.consumeInput,false);
 let walked=0,said=false,previous=wardrobeLucyLocation(g);
 for(let i=0;i<500;i++){
  const q=wardrobeLucyLocation(g);
  if(i%60===0){p.x=q.x+35;p.y=q.y+32;}
  tick(1,{x:i%60<30?.4:-.4});
  const after=wardrobeLucyLocation(g);walked+=Math.hypot(after.x-previous.x,after.y-previous.y);previous=after;
  said ||= !!wardrobeLucySpeech(g);assert.equal(p.ui,null);
 }
 assert.ok(walked>100);assert.ok(said);
});
