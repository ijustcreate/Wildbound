import test from 'node:test';
import assert from 'node:assert/strict';
import {LOBBY_OBJECTS,LobbyState,PlayableLobby,moveLobbyCharacter,lobbyCamera} from '../src/playable-lobby.mjs';
import {Game} from '../src/core.mjs';
import {LobbyPractice} from '../src/lobby-practice.mjs';
import {LOBBY_DESK_BELL} from '../src/lobby-geometry.mjs';
import {LOBBY_HOP_FURNITURE,LobbyFurnitureStreaks} from '../src/lobby-furniture-streak.mjs';
import {LOBBY_ROOM_ART_BOUNDS} from '../src/lobby-room-art.mjs';
import {lobbyLabelY} from '../src/lobby-scene.mjs';
import {playerFrame,defaultPlayerMotion} from '../src/player-motion.mjs';
import {controllerButtonNames,controllerFamily} from '../src/controls.mjs';

test('Switch Pro controllers use Nintendo face-button labels',()=>{
  const pad={id:'Nintendo Co., Ltd. Pro Controller (057e/2009)',mapping:'standard'};
  assert.equal(controllerFamily(pad),'switch');
  assert.deepEqual([controllerButtonNames(pad)[0],controllerButtonNames(pad)[1]],['B','A']);
});

test('Expedition menu Confirm and Back follow physical Xbox and Nintendo face buttons',()=>{
  for(const [id,confirm,back] of [
    ['Xbox Wireless Controller',0,1],
    ['Nintendo Co., Ltd. Pro Controller (057e/2009)',1,0],
  ]){
    const game=new Game(),p=game.addPlayer('pad:0'),lobby=Object.create(PlayableLobby.prototype),actions=[];
    lobby.getGame=()=>game;lobby.state=new LobbyState();lobby.state.sync(game.players);
    lobby.nodes=new Map([[p.id,{dataset:{ownerDevice:p.device},updateControllerFamily(){},expeditionNavigate:action=>actions.push(action)}]]);
    const s=lobby.state.members.get(p.id);s.panel='environment';
    const pad={id,index:0,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
    pad.buttons[confirm].pressed=true;lobby.controller(pad,[]);
    assert.equal(actions.at(-1).accept,true,`${controllerFamily(pad)} A confirms the selected map`);
    assert.equal(actions.at(-1).back,false);
    pad.buttons[confirm].pressed=false;pad.buttons[back].pressed=true;lobby.controller(pad,[]);
    assert.equal(actions.at(-1).back,true,`${controllerFamily(pad)} B backs out of the map menu`);
    assert.equal(actions.at(-1).accept,false);
  }
});

test('Lobby footsteps match gameplay distance and stop advancing against room boundaries',()=>{
  const s={x:300,y:300,step:0};moveLobbyCharacter(s,{x:1,y:0},88/180);
  assert.ok(Math.abs(s.step-88*.13)<1e-8);
  const model=defaultPlayerMotion();
  assert.ok(Math.abs(playerFrame({...s,animationAction:'run'},0,model)-model.clips.run.length)<1e-8);
  s.x=1016;const step=s.step;moveLobbyCharacter(s,{x:1,y:0},1);
  assert.equal(s.step,step);assert.equal(s.moving,false);
});

test('Board requires every joined player to choose, spawn, and confirm before countdown',()=>{
  const lobby=new LobbyState(),players=[{id:1,profileId:'a'},{id:2}];lobby.sync(players);
  lobby.members.get(1).spawned=true;lobby.members.get(1).panel=null;players[0].ready=true;
  assert.equal(lobby.tick(4,players),false);assert.equal(lobby.countdown,null);
  players[1].profileId='b';players[1].ready=true;lobby.members.get(2).spawned=true;lobby.members.get(2).panel=null;
  assert.equal(lobby.tick(1,players),false);assert.equal(lobby.countdown,2);
  assert.equal(lobby.tick(2,players),true);assert.equal(lobby.tick(1,players),false);
});
test('Joining, settings changes, selection panels, and disconnection cancel the countdown',()=>{
  const lobby=new LobbyState(),players=[{id:1,profileId:'a'}];lobby.sync(players);
  const s=lobby.members.get(1);s.spawned=true;s.panel=null;players[0].ready=true;
  lobby.tick(1,players);lobby.invalidate(players);assert.equal(lobby.countdown,null);assert.equal(players[0].ready,false);
  players[0].ready=true;lobby.tick(1,players);s.panel='difficulty';lobby.tick(.1,players);assert.equal(lobby.countdown,null);
  s.panel=null;players[0].lobbyDisconnected=true;assert.equal(lobby.tick(4,players),false);
  players[0].lobbyDisconnected=false;players.push({id:2});lobby.sync(players);assert.equal(players[0].ready,false);
});
test('Interactions require a spawned character near an object; lobby positions do not move game spawn',()=>{
  const lobby=new LobbyState(),p={id:1,x:1000,y:1000};lobby.sync([p]);
  const s=lobby.members.get(1);s.x=770;s.y=420;assert.equal(lobby.nearest(p),null);
  s.spawned=true;assert.equal(lobby.nearest(p).id,'board');assert.equal(p.x,1000);
  s.x=60;s.y=560;assert.equal(lobby.nearest(p),undefined);
});

test('Explorer station occupies the former map position and opens with the lobby interact button',()=>{
  const lever=LOBBY_OBJECTS.find(o=>o.id==='target-lever'),station=LOBBY_OBJECTS.find(o=>o.id==='character-station');
  assert.equal(station.x,635);assert.equal(station.y,165);const map=LOBBY_OBJECTS.find(o=>o.id==='environment'),dice=LOBBY_OBJECTS.find(o=>o.id==='dice-count');assert.deepEqual([map.x,map.y],[625,548]);assert.deepEqual([dice.x,dice.y],[780,548]);
  const game=new Game(),p=game.addPlayer('keyboard');
  const lobby=Object.create(PlayableLobby.prototype);let opened=null;
  Object.assign(lobby,{getGame:()=>game,state:new LobbyState(),practice:new LobbyPractice(),sync(){},draw(){},area:{querySelector:()=>({textContent:''})},openCharacterStation(player){opened=player;}});
  lobby.state.sync(game.players);Object.assign(lobby.state.members.get(p.id),{spawned:true,panel:null,x:station.x,y:station.y});
  lobby.update(.01,{keyboard:{lobbyInteract:true}});
  assert.equal(opened,p);
});

test('Lobby inventory equips the saved hero, blocks practice input, and cancels readiness',()=>{
  const game=new Game(),p=game.addPlayer('keyboard'),q=game.addPlayer('pad:0');
  const lobby=Object.create(PlayableLobby.prototype);
  Object.assign(lobby,{getGame:()=>game,state:new LobbyState(),practice:new LobbyPractice(),sync(){},draw(){},area:{querySelector:()=>({textContent:''})}});
  lobby.state.sync(game.players);
  for(const player of game.players){player.profileId='hero-'+player.id;player.ready=true;Object.assign(lobby.state.members.get(player.id),{spawned:true,panel:null});}
  p.inventory=[{type:'sword',qty:1}];
  const tick=input=>lobby.update(.05,input);
  const s=lobby.state.members.get(p.id),x=s.x;
  tick({keyboard:{inventory:true,x:1,attack:true}});
  assert.equal(p.ui.panel,'pack');assert.equal(q.ui,null);assert.equal(p.ready,false);assert.equal(s.x,x);assert.equal(lobby.state.countdown,null);
  tick({});tick({keyboard:{use:true,attack:true}});
  assert.equal(p.equipment.hand1,'sword');assert.equal(lobby.practice.players.find(a=>a.id===p.id).equipment.hand1,'sword');assert.equal(s.x,x);
  tick({});tick({keyboard:{close:true,jump:true}});
  assert.equal(p.ui,null);assert.equal(lobby.practice.players.find(a=>a.id===p.id).jumpHeight||0,0);
  tick({});tick({'pad:0':{inventory:true}});assert.equal(q.ui.panel,'pack');assert.equal(p.ui,null);
  tick({});tick({'pad:0':{inventory:true}});assert.equal(q.ui,null);
  game.start();assert.equal(p.equipment.hand1,'sword');
});

test('Lobby camera fits the room and outer station labels at common viewport sizes',()=>{
  for(const [w,h] of [[1264,600],[1904,970],[784,470],[600,740]]){
    const camera=lobbyCamera(w,h);
    const {left,top,right,bottom}=LOBBY_ROOM_ART_BOUNDS;
    for(const [x,y] of [[left,top],[right,bottom],...LOBBY_OBJECTS.map(o=>[o.x,lobbyLabelY(o)])]){
      const sx=w/2+(x-camera.x)*camera.zoom,sy=h/2+(y-camera.y)*camera.zoom;
      assert.ok(sx>=-.001&&sx<=w+.001&&sy>=-.001&&sy<=h+.001);
    }
  }
});

test('The bell has one aligned fixture and interaction at the bottom left',()=>{
  const lobby=Object.create(PlayableLobby.prototype),hero={id:1};
  const heard=[];
  Object.assign(lobby,{state:new LobbyState(),practice:new LobbyPractice(),sound:(name,point)=>heard.push([name,point])});
  lobby.state.sync([hero]);
  const member=lobby.state.members.get(hero.id);
  const {x,y}=LOBBY_DESK_BELL;
  Object.assign(member,{spawned:true,x,y:y+23});
  const board=LOBBY_OBJECTS.find(object=>object.id==='board');
  assert.ok(x<board.x&&y>board.y);
  assert.equal(lobby.state.nearest(hero)?.id,'desk-bell');
  assert.ok(lobby.practice.blocked(x,y));
  assert.ok(!lobby.practice.blocked(975,336));
  assert.ok(!lobby.practice.blocked(120,280));
  lobby.open(hero,'desk-bell');
  lobby.open(hero,'desk-bell');
  assert.deepEqual(heard,[['lobbyBell',LOBBY_DESK_BELL]],'A second Interact during the cue does not overlap the dings');
  lobby.practice.time+=.7;
  lobby.open(hero,'desk-bell');
  assert.equal(heard.length,2);
});

test('The right-hand seat course scores every distinct seat transfer until the floor',()=>{
  const [first,second,third]=LOBBY_HOP_FURNITURE;
  assert.ok(first.x===second.x&&second.x===third.x&&first.x>900);
  assert.ok(first.y+first.h<second.y&&second.y+second.h<third.y);
  const active=new LobbyFurnitureStreaks(),furniture=new LobbyPractice().house.furniture;
  const actor={id:42,x:first.x-30,y:first.y-30,groundHeight:0,jumpHeight:0,jumpVelocity:0};
  const update=()=>active.update([actor],furniture);
  const jump=destination=>{
    Object.assign(actor,{jumpHeight:30,jumpVelocity:200,jumpAge:0,jumpSupportHeight:actor.groundHeight});update();
    Object.assign(actor,{x:destination.x+destination.w/2,y:destination.y+destination.h/2,
      jumpHeight:24,jumpVelocity:-200,jumpAge:.4});update();
    Object.assign(actor,{groundHeight:destination.surfaceHeight,jumpHeight:0,jumpVelocity:0});return update();
  };
  update();
  assert.deepEqual(jump(first),[]);
  assert.deepEqual(jump(first),[]);
  assert.equal(jump(second)[0].count,1);
  assert.deepEqual(jump(second),[]);
  assert.equal(jump(first)[0].count,2);
  assert.equal(jump(second)[0].count,3);
  assert.equal(jump(third)[0].count,4);
  Object.assign(actor,{x:actor.x-100,groundHeight:0});
  assert.deepEqual(update(),[{playerId:42,count:0,best:4,finished:4,kind:'end'}]);
  assert.deepEqual(jump(third),[]);
});


test('shared ready confirmation and back consume jump until release for every player',()=>{
 for(const wings of [false,true]){
  const game=new Game(),p=game.addPlayer('pad:0');p.profileId='chosen';if(wings)p.equipment.shoulders='succubus_wings';
  const lobby=Object.create(PlayableLobby.prototype);
  Object.assign(lobby,{getGame:()=>game,state:new LobbyState(),practice:new LobbyPractice(),sync(){},draw(){},syncBoardReadyMenu(){},renderBoardReadyMenu(){},area:{querySelector:()=>({textContent:''})}});
  lobby.state.sync(game.players);Object.assign(lobby.state.members.get(p.id),{spawned:true,panel:null,x:400,y:350});
  lobby.update(.02,{});lobby.openBoardReadyMenu(p);
  lobby.update(.02,{'pad:0':{jump:true,tvA:true,use:true}});
  lobby.controller({index:0,buttons:[{pressed:true}],axes:[]},[]);
  assert.equal(lobby.boardReadyMenuOpen,false);assert.equal(p.ready,true);
  for(let i=0;i<8;i++)lobby.update(.02,{'pad:0':{jump:true,tvA:true,use:true}});
  const actor=lobby.practice.players[0];assert.equal(actor.jumpHeight||0,0);assert.equal(!!actor.wingHover,false);
  lobby.update(.02,{});lobby.update(.02,{'pad:0':{jump:true}});lobby.update(.02,{'pad:0':{jump:true}});
  assert.ok(actor.jumpHeight>0,'A fresh jump still works');
  Object.assign(actor,{jumpHeight:0,jumpVelocity:0,wingHover:false});lobby.update(.02,{});
  lobby.openBoardReadyMenu(p);lobby.closeBoardReadyMenu();lobby.update(.02,{'pad:0':{jump:true,use:true}});
  assert.equal(actor.jumpHeight||0,0);
 }
});
