import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give} from '../src/items.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enterWhale,whaleRoomStep,whaleTide,whaleDialogueAction,whaleDialogueView,WHALE_ROOM,tickWhaleOcean,washAshore} from '../src/whale.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {trainWorldBlocked} from '../src/train-test.mjs';
import {witchView,witchAction} from '../src/lobby-floo-witch.mjs';
import {knowsFloo,discoverFloo} from '../src/floo-knowledge.mjs';
import {lobbyFlooDestinations,enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {startFlooTravel,flooDialogueView,HOMESTEAD_HEARTH,flooDialogueAction,tickFlooTravel} from '../src/floo-travel.mjs';
import {ALLEY_SHOP_HEARTH} from '../src/diagon-alley.mjs';
function setup(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.persist=()=>{};p.whaleShore={x:1200,y:-800};return {g,p};}
test('mouse offers the explicit debug lesson regardless of wand, gifts once and trades food rather than selling',()=>{
 const {g,p}=setup();assert.equal(witchView(p).choices.length,4);assert.ok(witchView(p).choices.some(c=>c.action==='trade-menu'));assert.equal(knowsFloo(p,'homestead'),false);witchAction(g,p,'teach');assert.ok(knowsFloo(p,'homestead'));
 give(p.inventory,'starter_wand');assert.equal(witchView(p).choices.length,5);witchAction(g,p,'teach');assert.ok(knowsFloo(p,'homestead'));
 witchAction(g,p,'gift');witchAction(g,p,'gift');assert.equal(p.inventory.find(i=>i?.type==='floo_powder').qty,3);
 p.coins=10;witchAction(g,p,'buy');assert.equal(p.coins,10);give(p.inventory,'apple');witchAction(g,p,'trade:apple');assert.equal(p.coins,10);assert.equal(p.inventory.find(i=>i?.type==='floo_powder').qty,4);assert.ok(!p.inventory.some(i=>i?.type==='apple'));
});
test('unknown destinations are hidden and cannot be forged into lobby travel',()=>{
 const {g,p}=setup();give(p.inventory,'floo_powder',2);assert.deepEqual(lobbyFlooDestinations(p).map(h=>h.id),[]);
 assert.equal(enterWildLandsByFloo(g,p,'homestead').ok,false);assert.equal(p.inventory.find(i=>i?.type==='floo_powder').qty,2);
 discoverFloo(g,p,'homestead');assert.deepEqual(lobbyFlooDestinations(p).map(h=>h.id),['homestead']);
 give(p.inventory,'real_world_pixel',1);assert.deepEqual(lobbyFlooDestinations(p).map(h=>h.id).sort(),['felix-arcade','homestead']);
});
test('surges warn, push swimmers to rear death, and spare the deck',()=>{
 const {g,p}=setup();enterWhale(g,p);assert.equal(p.room,WHALE_ROOM);assert.ok(whaleTide(24).warning);assert.equal(whaleTide(31).strength,1);
 g.time=31;p.roomX=820;p.roomY=350;whaleRoomStep(g,p,{}, {},.5);assert.ok(p.whaleFall);whaleRoomStep(g,p,{}, {},1.3);assert.equal(p.room,null);assert.deepEqual([p.x,p.y],[1200,-800]);assert.equal(p.field.whaleWashouts,1);
 enterWhale(g,p,{visit:true});const x=p.roomX;whaleRoomStep(g,p,{}, {},.5);assert.equal(p.roomX,x);
});
test('ladder and cabin connect to resident, fireplace and living escape',()=>{
 const {g,p}=setup();enterWhale(g,p);p.roomX=665;p.roomY=421;whaleRoomStep(g,p,{interact:true},{},.016);assert.ok(p.whaleClimb);whaleRoomStep(g,p,{}, {},.9);assert.equal(p.whaleDeck,true);
 p.roomX=590;p.roomY=316;whaleRoomStep(g,p,{interact:true},{},.016);assert.equal(p.whaleCabin,true);assert.ok(knowsFloo(p,'whale-boat'));
 p.ui={whale:true,index:0};whaleDialogueAction(g,p,'escape');assert.equal(p.field.whaleEscape,true);
 p.ui.hearth=true;whaleDialogueAction(g,p,'pepper');assert.equal(p.room,WHALE_ROOM);
 give(p.inventory,'stick',1);give(p.inventory,'torch');whaleDialogueAction(g,p,'light');assert.equal(p.field.whaleFire,true);
 whaleDialogueAction(g,p,'pepper');assert.ok(p.whaleEscapeSequence);whaleRoomStep(g,p,{}, {},3.1);assert.equal(p.room,null);assert.equal(p.field.whaleWashouts,undefined);
});
test('room exit shortcut cannot bypass the escape and fishing shop is transactional',()=>{
 const {g,p}=setup();enterWhale(g,p);assert.equal(g.leaveRoom(p),false);assert.equal(p.room,WHALE_ROOM);
 p.ui={whale:true,index:0};p.coins=14;whaleDialogueAction(g,p,'rod');assert.equal(p.coins,14);
 p.coins=15;whaleDialogueAction(g,p,'rod');assert.equal(p.coins,0);assert.ok(p.inventory.some(i=>i?.type==='whale_fishing_pole'));
});
test('approaching a hearth discovers only that hearth; unknown direct actions spend nothing',()=>{
 const {g,p:original}=setup();enterWildLands(g,{persistent:true});const p=g.players[0];Object.assign(p,{x:HOMESTEAD_HEARTH.x,y:HOMESTEAD_HEARTH.y-2});
 give(p.inventory,'floo_powder',2);assert.ok(startFlooTravel(g,p,ALLEY_SHOP_HEARTH));assert.ok(knowsFloo(p,'homestead'));
 assert.deepEqual(flooDialogueView(g,p,ALLEY_SHOP_HEARTH).choices.filter(c=>c.action.startsWith('floo:')).map(c=>c.action),[]);
 flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:nocturne-curios');assert.equal(g.trainTest.flooTransfer,undefined);
});
test('Floo visits reach the cabin and return through the ordinary travel pipeline',()=>{
 const {g,p}=setup();give(p.inventory,'floo_powder',3);discoverFloo(g,p,'whale-boat');discoverFloo(g,p,'homestead');
 assert.ok(enterWildLandsByFloo(g,p,'whale-boat').ok);const traveler=g.players[0];assert.equal(traveler.room,WHALE_ROOM);
 traveler.field.whaleFire=true;Object.assign(traveler,{roomX:440,roomY:265});assert.ok(startFlooTravel(g,traveler,ALLEY_SHOP_HEARTH));
 flooDialogueAction(g,traveler,ALLEY_SHOP_HEARTH,'floo:homestead');
 g.trainTest.preparing=false;for(let i=0;i<10;i++)g.update(.05,{keyboard:{}});
 assert.equal(traveler.room,null);assert.equal(g.trainTest.design.activeRoom||null,null);
 assert.ok(Math.hypot(traveler.x-HOMESTEAD_HEARTH.x,traveler.y-HOMESTEAD_HEARTH.y)<90);
 assert.equal(traveler.inventory.find(i=>i?.type==='floo_powder').qty,1);
});
test('stomach checkpoint preserves location and knowledge; shore landing is walkable',()=>{
 const {g,p}=setup();give(p.inventory,'floo_powder',1);discoverFloo(g,p,'whale-boat');
 assert.ok(enterWildLandsByFloo(g,p,'whale-boat').ok);const traveler=g.players[0];delete traveler.whaleShore;
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(restored.players[0].room,WHALE_ROOM);assert.ok(knowsFloo(restored.players[0],'whale-boat'));
 assert.ok(washAshore(g,traveler,true));assert.equal(traveler.room,null);assert.equal(trainWorldBlocked(g,traveler.x,traveler.y,8),false);
});
test('leaving whale waters clears pursuit and inventory cannot freeze a surge',()=>{
 const {g,p}=setup();enterWildLands(g,{persistent:true});const q=g.players[0];Object.assign(q,{x:500,y:-2000,swimming:true,whaleShore:{x:1200,y:-800}});
 for(let i=0;i<60;i++)tickWhaleOcean(g,q,.1);assert.ok(q.whaleHunt?.age>5);
 q.swimming=false;q.x=19000;q.y=6000;tickWhaleOcean(g,q,.1);assert.equal(q.whaleHunt,undefined);
 enterWhale(g,q);q.roomX=800;q.roomY=350;q.ui={panel:'pack'};g.trainTest.time=31;
 whaleRoomStep(g,q,{}, {},.1);assert.ok(q.roomX>810);
});

test('whale fishing requires an equipped pole and a timed bite',()=>{
 const {g,p}=setup();enterWhale(g,p,{visit:true});p.whaleCabin=false;p.roomX=735;p.roomY=341;give(p.inventory,'whale_fishing_pole');
 whaleRoomStep(g,p,{interact:true},{},.02);assert.equal(p.waterFishing,undefined);
 p.equipment.hand1='whale_fishing_pole';
 whaleRoomStep(g,p,{interact:true},{},.02);assert.ok(p.waterFishing);
 const before=p.inventory.filter(Boolean).reduce((n,i)=>n+i.qty,0);
 p.waterFishing.age=p.waterFishing.bobAt;
 whaleRoomStep(g,p,{jump:true},{},.02);
 assert.equal(p.inventory.filter(Boolean).reduce((n,i)=>n+i.qty,0),before+1);
 assert.equal(p.waterFishing,undefined);
 whaleRoomStep(g,p,{interact:true},{},.02);assert.ok(p.waterFishing);
 whaleRoomStep(g,p,{x:1},{},.02);assert.equal(p.waterFishing,undefined);
});
test('resident supplies are a one-time complete kit and a safe escape needs a fire',()=>{
 const {g,p}=setup();enterWhale(g,p,{visit:true});p.ui={whale:true,index:0};whaleDialogueAction(g,p,'supplies');
 assert.ok(p.field.whaleKit);assert.equal(p.inventory.find(i=>i?.type==='stick')?.qty,2);whaleDialogueAction(g,p,'supplies');assert.equal(p.inventory.find(i=>i?.type==='stick')?.qty,2);
 whaleDialogueAction(g,p,'escape');p.ui.hearth=true;whaleDialogueAction(g,p,'pepper');assert.equal(p.whaleEscapeSequence,undefined);
 whaleDialogueAction(g,p,'light');whaleDialogueAction(g,p,'pepper');assert.ok(p.whaleEscapeSequence);
});

test('swimmers can round the visible hull and reach the ladder without crossing the boat',()=>{
 const {g,p}=setup();enterWhale(g,p);
 const swim=(x,y)=>{for(let i=0;i<450&&Math.hypot(p.roomX-x,p.roomY-y)>5;i++){
  const dx=x-p.roomX,dy=y-p.roomY,n=Math.hypot(dx,dy);g.time+=.02;
  whaleRoomStep(g,p,{x:dx/n,y:dy/n},{},.02);
 }assert.ok(Math.hypot(p.roomX-x,p.roomY-y)<6,`Could not reach ${x},${y}: ${p.roomX},${p.roomY}`);};
 swim(220,455);swim(665,470);swim(665,421);
 whaleRoomStep(g,p,{interact:true},{},.02);assert.ok(p.whaleClimb);
 whaleRoomStep(g,p,{}, {},.9);assert.equal(p.whaleDeck,true);
});

test('an unlit whale fireplace cannot spend powder or start a journey',()=>{
 const {g}=setup();enterWildLands(g,{persistent:true});const p=g.players[0];enterWhale(g,p,{visit:true});
 p.roomX=440;p.roomY=265;give(p.inventory,'floo_powder',2);discoverFloo(g,p,'homestead');
 startFlooTravel(g,p,ALLEY_SHOP_HEARTH);flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:homestead');
 assert.equal(g.trainTest.flooTransfer,undefined);assert.equal(p.inventory.find(i=>i?.type==='floo_powder').qty,2);
 give(p.inventory,'stick');give(p.inventory,'torch');flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'poke');
 assert.equal(p.field.whaleFire,true);flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:homestead');assert.ok(g.trainTest.flooTransfer);
});

test('new sailing-boat deck connects ladder to cabin and migrates old deck saves',()=>{
 const {g,p}=setup();enterWhale(g,p);Object.assign(p,{whaleDeck:true,whaleCabin:false,roomX:665,roomY:346});
 for(let i=0;i<100&&Math.hypot(p.roomX-590,p.roomY-316)>4;i++){
  const dx=590-p.roomX,dy=316-p.roomY,n=Math.hypot(dx,dy);whaleRoomStep(g,p,{x:dx/n,y:dy/n},{},.02);
 }
 assert.ok(Math.hypot(p.roomX-590,p.roomY-316)<5);
 whaleRoomStep(g,p,{interact:true},{},.02);assert.equal(p.whaleCabin,true);
 p.roomX=455;p.roomY=282;whaleRoomStep(g,p,{interact:true},{},.02);assert.equal(p.whaleCabin,false);assert.equal(p.roomX,590);
 p.whaleArtVersion=1;p.roomX=350;p.roomY=380;whaleRoomStep(g,p,{}, {},.02);assert.equal(p.roomX,665);assert.equal(p.roomY,346);
});

test('blocked last shore cannot trap either a living escape or a washout',()=>{
 for(const dead of [false,true]){
  const {g,p}=setup();give(p.inventory,'floo_powder',1);discoverFloo(g,p,'whale-boat');
  assert.ok(enterWildLandsByFloo(g,p,'whale-boat').ok);
  const traveler=g.players[0];
  traveler.whaleShore={x:1200,y:-800};
  if(dead)traveler.whaleFall={age:1.2};
  else traveler.whaleEscapeSequence={age:2.9};
  whaleRoomStep(g,traveler,{}, {},.2);
  assert.equal(traveler.room,null);
  assert.ok(traveler.hp>0);
  assert.equal(traveler.field.whaleWashouts||0,Number(dead));
  assert.equal(trainWorldBlocked(g,traveler.x,traveler.y,8),false);
  assert.deepEqual(traveler.whaleShore,{x:traveler.x,y:traveler.y});
 }
});


test('whale jaw opens before the bite and closes while the swallow fade begins',async()=>{
 const {whaleBreachPose}=await import('../src/ocean-whale-art.mjs');
 const start=whaleBreachPose(13.5),open=whaleBreachPose(16.2),bite=whaleBreachPose(17.1),closed=whaleBreachPose(17.9);
 assert.equal(start.jaw,0);assert.ok(open.jaw>.98);assert.ok(bite.jaw<open.jaw&&bite.jaw>.1);assert.ok(closed.jaw<.12);
 assert.ok(start.rise<open.rise&&open.rise<bite.rise);assert.equal(closed.rise,1);
});
