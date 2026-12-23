import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {Profiles} from '../src/profiles.mjs';
import {captureClassicVictory,isClassicVictory,startClassicVictoryRecord,restoreClassicLobbyChest,placeClassicVictoryParty,LOBBY_VICTORY_CHEST} from '../src/classic-victory-lobby.mjs';
import {LobbyState,PlayableLobby} from '../src/playable-lobby.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
function win(n=1){
 const g=new Game(()=>.42);g.houseWorldsEnabled=false;g.environment='forest';
 for(let i=0;i<n;i++)g.addPlayer(i?'preview:'+i:'keyboard','Explorer '+i);
 g.start();startClassicVictoryRecord(g);g.openingBoard=false;g.bloom=3;
 const p=g.players[0];p.x=800;p.y=850;p.progress=48;g.enemies=[];
 for(let i=0;i<100&&g.phase==='play';i++)g.update(.05,{keyboard:{interact:true}});
 assert.equal(g.phase,'sealing');while(g.phase==='sealing')g.update(.05,{});
 assert.equal(g.phase,'won');assert.ok(g.victoryRewards.length);return g;
}
test('Classic finish deposits untouched rewards once, even if the original won checkpoint is restored',()=>{
 const g=win(2),data={};assert.ok(isClassicVictory(g));
 const saved=JSON.parse(JSON.stringify(saveSession(g)));captureClassicVictory(data,g);
 const exact=structuredClone(g.victoryRewards);assert.deepEqual(data.classicVictoryLobby.rewards,exact);
 assert.notEqual(data.classicVictoryLobby.rewards,g.victoryRewards);
 const lobby=new Game();restoreClassicLobbyChest(data,lobby);
 const p=lobby.addPlayer('keyboard');lobby.openInventory(p,'victory');
 assert.equal(p.ui.panel,'chest');assert.equal(lobby.storageFor(p),lobby.lobbyVictoryRewards);
 p.inventory=[];lobby.inventoryAction(p,'lootAll');
 assert.equal(lobby.lobbyVictoryRewards.filter(Boolean).length,0);
 assert.deepEqual(p.inventory.filter(Boolean).map(x=>x.type).sort(),exact.map(x=>x.type).sort());
 captureClassicVictory(data,lobby);captureClassicVictory(data,restoreSession(saved));
 assert.deepEqual(data.classicVictoryLobby.rewards,[]);
 const next=win();captureClassicVictory(data,next);
 assert.equal(data.classicVictoryLobby.ids.length,2);assert.ok(data.classicVictoryLobby.rewards.length);
});
test('Full inventory retains unclaimed treasure in the lobby and across profile reload',()=>{
 const g=win(),data={};captureClassicVictory(data,g);const lobby=new Game();restoreClassicLobbyChest(data,lobby);
 const p=lobby.addPlayer('keyboard');p.inventory=Array.from({length:32},()=>({type:'stick',qty:99}));
 const before=structuredClone(lobby.lobbyVictoryRewards);lobby.openInventory(p,'victory');lobby.inventoryAction(p,'lootAll');assert.deepEqual(lobby.lobbyVictoryRewards,before);
 captureClassicVictory(data,lobby);const reload=new Game();restoreClassicLobbyChest(JSON.parse(JSON.stringify(data)),reload);
 assert.deepEqual(reload.lobbyVictoryRewards,before);
});
test('Non-Classic victories do not enter the lobby reward ledger',()=>{
 for(const flags of [{houseWorldsEnabled:true},{trainTest:{persistent:true}},{localWorld:{name:'Persistent'}}]){
 const g={...win(),...flags},data={};assert.equal(isClassicVictory(g),false);captureClassicVictory(data,g);assert.deepEqual(data,{});
 }
});
test('All six returning named explorers have real positions in chest reach',()=>{
 const g=new Game();for(let i=0;i<6;i++){const p=g.addPlayer(i?'preview:'+i:'keyboard');p.profileId='hero'+i;}
 const lobby={state:new LobbyState()};lobby.state.sync(g.players);for(const s of lobby.state.members.values())s.spawned=true;
 placeClassicVictoryParty(lobby,g.players);const points=[...lobby.state.members.values()];
 assert.equal(new Set(points.map(s=>s.x+','+s.y)).size,6);
 for(const p of g.players){const s=lobby.state.members.get(p.id);assert.ok(Math.hypot(s.x-LOBBY_VICTORY_CHEST.x,s.y-LOBBY_VICTORY_CHEST.y)<LOBBY_VICTORY_CHEST.reach);assert.equal(lobby.state.nearest(p,[],[LOBBY_VICTORY_CHEST])?.id,'victory-chest');}
});
