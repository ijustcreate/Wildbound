import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {PlayableLobby,LobbyState} from '../src/playable-lobby.mjs';
import {LobbyPractice} from '../src/lobby-practice.mjs';
import {count} from '../src/items.mjs';
import {ROOM_STATIONS} from '../src/shops.mjs';
import {lobbyPadInput} from '../src/controls.mjs';

function setup(){
  const game=new Game(),p=game.addPlayer('keyboard'),q=game.addPlayer('pad:0');
  const lobby=Object.create(PlayableLobby.prototype);
  Object.assign(lobby,{getGame:()=>game,state:new LobbyState(),practice:new LobbyPractice(),sync(){},draw(){},area:{querySelector:()=>({textContent:''})}});
  lobby.state.sync(game.players);
  for(const [i,player] of game.players.entries()){player.profileId='storage-'+i;Object.assign(lobby.state.members.get(player.id),{spawned:true,panel:null,x:300+i*200,y:350,faceX:0,faceY:-1});}
  const tick=(input={})=>lobby.update(.05,input);
  const enter=()=>{tick({keyboard:{portal:true}});const door=game.portals.find(d=>d.owner===p.id);assert.ok(door?.lobby);tick();Object.assign(lobby.state.members.get(p.id),{x:door.x,y:door.y});tick();assert.equal(p.room,door.id);return door;};
  return {game,p,q,lobby,tick,enter};
}

test('lobby physical D-pad Up toggles storage and R dashes without left-shoulder or potion overlap',()=>{
 const {game,q,lobby,tick}=setup(),pad={buttons:Array.from({length:17},()=>({pressed:false}))};
 pad.buttons[12].pressed=true;tick({[q.device]:lobbyPadInput(pad)});assert.equal(game.portals.filter(d=>d.owner===q.id).length,1);
 tick({[q.device]:lobbyPadInput(pad)});assert.equal(game.portals.length,1,'held Up opens only once');
 pad.buttons[12].pressed=false;tick({[q.device]:lobbyPadInput(pad)});pad.buttons[12].pressed=true;tick({[q.device]:lobbyPadInput(pad)});assert.equal(game.portals.length,0,'fresh Up closes outside storage');
 pad.buttons[12].pressed=false;pad.buttons[6].pressed=true;tick({[q.device]:lobbyPadInput(pad)});const a=lobby.practice.players.find(a=>a.id===q.id);assert.equal(a.dashTime||0,0);
 pad.buttons[6].pressed=false;tick({[q.device]:lobbyPadInput(pad)});pad.buttons[7].pressed=true;
 assert.equal(lobbyPadInput(pad).potion,false);tick({[q.device]:{...lobbyPadInput(pad),x:1}});assert.ok(a.dashTime>0);assert.ok(a.dodge>0);
});
test('Lobby portal opens on a fresh owner input, enters, and returns without moving expedition coordinates',()=>{
  const {game,p,q,lobby,tick,enter}=setup(),original=[p.x,p.y];
  let saved=0;game.persist=()=>{saved++;assert.deepEqual([p.x,p.y],original);};
  const door=enter();assert.deepEqual([p.x,p.y],original);assert.equal(q.room,null);assert.equal(game.phase,'lobby');
  const s=lobby.state.members.get(p.id),position=[s.x,s.y];
  tick({keyboard:{x:1,attack:true}});assert.deepEqual([s.x,s.y],position);assert.ok(p.roomX>160);assert.equal(lobby.practice.players.find(a=>a.id===p.id).attack,0);
  tick();tick({keyboard:{portal:true}});assert.equal(p.room,null);assert.deepEqual([p.x,p.y],original);assert.deepEqual([s.x,s.y],[door.x,door.y]);assert.equal(game.portals.length,0);assert.ok(saved>=3);
  tick({keyboard:{portal:true}});assert.equal(game.portals.length,0,'holding return does not reopen');
  tick();tick({keyboard:{portal:true}});assert.equal(game.portals.length,1);
});
test('Lobby storage edits actual chest contents and dispensing completes without ticking the expedition',()=>{
  const {game,p,lobby,tick,enter}=setup();p.inventory=[];p.chests[0]=[{type:'potion',qty:4}];enter();
  Object.assign(p,{roomX:60,roomY:115});tick({keyboard:{interact:true,lobbyInteract:true,use:true}});assert.equal(p.ui.storage,0);assert.equal(game.storageFor(p),p.chests[0]);assert.equal(count(p,'potion'),0,'opening chest must not activate its first slot');
  game.inventoryAction(p,'panel:chest');game.inventoryAction(p,'select:0');tick();tick({keyboard:{use:true}});
  assert.equal(count(p,'potion'),4);assert.ok(!p.chests[0].some(Boolean));game.inventoryAction(p,'close');tick();
  Object.assign(p,{roomX:ROOM_STATIONS.vending.x,roomY:ROOM_STATIONS.vending.y+22,coins:100});tick({keyboard:{interact:true}});assert.equal(p.ui.shop,'vending');
  game.purchaseVending(p,0);for(let i=0;i<35;i++)tick();assert.equal(p.vendingOrders[0].ready,true);assert.ok(game.collectVending(p));assert.equal(count(p,'potion'),5);assert.equal(game.time,0);
});
test('Room Return UI restores the lobby position and storage access blocks ready countdown',()=>{
  const {game,p,q,lobby,tick,enter}=setup(),original=[p.x,p.y],door=enter();p.ready=q.ready=true;
  assert.equal(lobby.state.tick(4,game.players),false);
  game.leaveRoom(p);tick();assert.equal(p.room,null);assert.deepEqual([p.x,p.y],original);const s=lobby.state.members.get(p.id);assert.deepEqual([s.x,s.y],[door.x,door.y]);
});
test('Lobby portal is suppressed during inventory, pause, disconnected or unselected sessions',()=>{
  const {game,p,lobby,tick}=setup();game.openInventory(p);tick({keyboard:{portal:true}});assert.equal(game.portals.length,0);
  p.ui=null;tick();lobby.update(.05,{keyboard:{portal:true}},true);assert.equal(game.portals.length,0);
  tick();p.lobbyDisconnected=true;tick({keyboard:{portal:true}});assert.equal(game.portals.length,0);
});

test('Lobby outside-owner toggle closes empty portals and gives an inside guest the standard escape countdown',()=>{
 const {game,p,q,lobby,tick}=setup(),worlds=game.players.map(p=>[p.x,p.y]);
 tick({keyboard:{portal:true}});tick();tick({keyboard:{portal:true}});assert.equal(game.portals.length,0);
 tick();tick({keyboard:{portal:true}});const d=game.portals[0];tick();Object.assign(lobby.state.members.get(q.id),{x:d.x,y:d.y});tick();assert.equal(q.room,d.id);
 tick({keyboard:{portal:true}});assert.equal(d.closing,10);tick();tick({keyboard:{portal:true}});assert.ok(d.closing<10);const hp=q.hp;
 for(let n=0;n<202;n++)tick();assert.equal(q.room,null);assert.equal(q.hp,hp-q.maxHp*.5);assert.equal(game.portals.length,0);assert.deepEqual(game.players.map(p=>[p.x,p.y]),worlds);
});
