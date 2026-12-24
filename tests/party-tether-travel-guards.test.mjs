import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enterWhale,whaleRoomStep,tickWhaleOcean,WHALE_ROOM} from '../src/whale.mjs';
import {WHALE_DOOR} from '../src/whale-layout.mjs';
import {setMultiplayerViewMode} from '../src/multiplayer-view-setting.mjs';
import {partyTravelAction} from '../src/party-travel.mjs';
import {travelTrial} from '../src/sister-trial.mjs';
const store=new Map();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)}});setMultiplayerViewMode('together');
function setup(){const g=new Game(()=>.5,{deferWorld:true}),a=g.addPlayer('keyboard','Rowan'),b=g.addPlayer('pad:1','Thistle');g.persist=()=>{};return {g,a,b};}

test('whale cabin transfer requires the second controller, rejection leaves both on deck',()=>{
 const {g,a,b}=setup();for(const p of [a,b]){enterWhale(g,p,{visit:true});Object.assign(p,{whaleDeck:true,whaleCabin:false,roomX:WHALE_DOOR.x,roomY:WHALE_DOOR.y});}
 whaleRoomStep(g,a,{interact:true},{},.05);assert.ok(a.ui?.partyTravel);assert.ok(b.ui?.partyTravel);assert.equal(a.whaleCabin,false);assert.equal(b.whaleCabin,false);
 partyTravelAction(g,b,'party-no');assert.equal(a.whaleCabin,false);assert.equal(b.whaleCabin,false);assert.equal(a.ui,null);assert.equal(b.ui,null);
 whaleRoomStep(g,a,{interact:true},{},.05);partyTravelAction(g,b,'party-yes');assert.equal(a.whaleCabin,true);assert.equal(b.whaleCabin,true);assert.notEqual(a.roomX,b.roomX);assert.equal(a.ui,null);assert.equal(b.ui,null);
});

test('automatic whale swallow cannot separate a shared-screen party',()=>{
 const {g,a,b}=setup();enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 for(const [i,p] of [a,b].entries())Object.assign(p,{x:3400+i*24,y:-1600,hp:100,swimming:true,jumpHeight:0,room:null});
 for(let i=0;i<190;i++)tickWhaleOcean(g,a,.1);assert.notEqual(a.room,WHALE_ROOM);assert.equal(a.room,null);assert.equal(b.room,null);assert.ok(a.whaleCooldown>0);
});

test('private solo trial cannot be entered while together mode is enabled',()=>{
 const {g,a,b}=setup();assert.equal(travelTrial(g,a,true),true);assert.equal(a.room,null);assert.equal(a.wildLandsRoom,undefined);assert.equal(b.wildLandsRoom,undefined);
});
