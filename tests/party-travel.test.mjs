import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {setMultiplayerViewMode} from '../src/multiplayer-view-setting.mjs';
import {requestPartyTravel,partyTravelAction,partyTravelView,tickPartyTravel} from '../src/party-travel.mjs';
import {npcDialogueAction} from '../src/npc-quests.mjs';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
function setup(){setMultiplayerViewMode('together');const g=new Game(),p=g.addPlayer('keyboard','Rowan'),q=g.addPlayer('pad:0','Thistle');g.start();g.openingBoard=false;g.scenery=[];g.terrain.fill('grass');p.x=p.y=400;q.x=450;q.y=400;return{g,p,q};}
test('unanimous consent waits, rejects, and commits only after every participant agrees',()=>{
 const {g,p,q}=setup(),r=g.addPlayer('pad:1','Moss'),s=g.addPlayer('pad:2','Pine');r.x=480;r.y=400;s.x=500;s.y=400;let commits=0;
 assert.equal(requestPartyTravel(g,p,'gate','enter the gate',()=>commits++),true);assert.equal(commits,0);assert.match(partyTravelView(g,q).text,/Rowan wants/);
 g.inventoryAction(q,'party-yes');assert.equal(commits,0);g.inventoryAction(r,'party-no');assert.equal(commits,0);assert.ok(g.players.every(q=>!q.ui));
 requestPartyTravel(g,p,'gate','enter the gate',()=>commits++);g.inventoryAction(q,'party-yes');g.inventoryAction(r,'party-yes');assert.equal(commits,0);g.inventoryAction(s,'party-yes');assert.equal(commits,1);assert.ok(g.players.every(q=>!q.ui));
});
test('real storage portal declines without entry, then moves everyone and returns by unanimous vote',()=>{
 const {g,p,q}=setup();g.portal(p);const saved=[];g.persist=()=>saved.push(g.players.map(q=>q.room));const door=g.portals[0];p.x=door.x;p.y=door.y;
 assert.equal(g.enterRoom(p,door),true);assert.equal(p.room,null);assert.equal(q.room,null);
 g.inventoryAction(q,'party-no');assert.equal(p.room,null);assert.equal(q.room,null);
 g.enterRoom(p,door);g.inventoryAction(q,'party-yes');assert.equal(p.room,door.id);assert.equal(q.room,door.id);assert.notEqual(p.roomX,q.roomX);assert.deepEqual(saved,[[door.id,door.id]]);
 g.leaveRoom(p);g.inventoryAction(q,'party-no');assert.equal(p.room,door.id);assert.equal(q.room,door.id);
 g.leaveRoom(p);g.inventoryAction(q,'party-yes');assert.equal(p.room,null);assert.equal(q.room,null);
});
test('stale roster, changed scene or closed invite cancel without move; dynamic untouched',()=>{
 const {g,p,q}=setup();let commits=0;requestPartyTravel(g,p,'gate','enter',()=>commits++);q.room=99;tickPartyTravel(g);assert.equal(commits,0);assert.equal(p.ui,null);
 q.room=null;requestPartyTravel(g,p,'gate','enter',()=>commits++);q.ui=null;tickPartyTravel(g);assert.equal(commits,0);assert.equal(p.ui,null);
 setMultiplayerViewMode('dynamic');assert.equal(requestPartyTravel(g,p,'gate','enter',()=>commits++),false);
});
