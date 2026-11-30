import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {focusExpeditionLayer,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
import {pocketController} from '../src/holiday-console-prop.mjs';
import {HOLIDAY_DOORS,holidayDoorArrival} from '../src/holiday-layout.mjs';
import {joinPocketConsole,placePocketConsole,pocketGamePrompt,releasePocketController,startReadyPocketGame} from '../src/holiday-pocket-game.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {trainInteraction} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';

const at=(player,point)=>Object.assign(player,{x:point.x,y:point.y,ui:null,consumeInput:false});

function consoleParty(){
 const game=new Game(()=>.5,{deferWorld:true});
 const host=game.addPlayer('keyboard','Console Host'),guest=game.addPlayer('pad:0','Console Guest');
 game.persist=()=>{};
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 const door=HOLIDAY_DOORS.find(door=>door.id==='easter');
 for(const player of [host,guest]){
  at(player,holidayDoorArrival(door));
  assert.ok(withExpeditionPlayer(game,player,()=>trainInteraction(game,player)));
  focusExpeditionLayer(game);
 }
 at(host,{x:7890,y:5115});
 host.faceX=0;host.faceY=-1;
 assert.ok(placePocketConsole(game,host));
 const station=game.pocketConsole,left=pocketController(station,0),right=pocketController(station,1);
 at(host,left);at(guest,right);
 return {game,host,guest,station,left,right};
}

test('an interrupted solo countdown waits for a new Interact and preserves its controller',()=>{
 const {game,host,guest,station,right}=consoleParty();
 let blocked=true,attempts=0;
 const start=()=>{attempts++;return !blocked;};

 assert.ok(joinPocketConsole(game,host,start));
 assert.equal(pocketGamePrompt(game,host),'Play solo now');
 assert.equal(attempts,0);
 station.readyAt=performance.now()-1;
 startReadyPocketGame(game,start);
 assert.equal(attempts,1);
 assert.deepEqual([...station.players.keys()],[host.id]);
 assert.match(pocketGamePrompt(game,host),/Retry.*cancel/);

 blocked=false;
 at(guest,{x:right.x+151,y:right.y});
 startReadyPocketGame(game,start);
 assert.equal(attempts,1);
 assert.ok(joinPocketConsole(game,host,start));
 assert.equal(attempts,2);
});

test('either grip can be reclaimed after cancellation, walking away, or controller disconnect',()=>{
 const {game,host,guest,station,left,right}=consoleParty();
 let attempts=0;
 const start=()=>{attempts++;};
 assert.ok(joinPocketConsole(game,host,start));
 at(host,right);
 assert.equal(pocketGamePrompt(game,host),'Cancel my controller');
 assert.ok(joinPocketConsole(game,host,start));
 assert.equal(station.players.size,0);
 assert.equal(station.readyAt,undefined);

 at(host,left);
 assert.ok(joinPocketConsole(game,guest,start));
 at(guest,{x:right.x+97,y:right.y});
 station.readyAt=performance.now()-1;
 startReadyPocketGame(game,start);
 assert.equal(attempts,0);
 assert.equal(station.players.size,0);

 at(guest,right);
 assert.ok(joinPocketConsole(game,guest,start));
 releasePocketController(game,guest.id);
 assert.equal(pocketGamePrompt(game,guest),'Play with controller 2');
 assert.equal(station.readyAt,undefined);
 assert.ok(joinPocketConsole(game,host,start));
 assert.ok(joinPocketConsole(game,guest,start));
 assert.equal(attempts,1);
 assert.deepEqual([...station.players.values()].map(player=>player.slot),[0,1]);
});

test('fresh and previously stuck or pending checkpoint JSON restore the console without reservations',()=>{
 const {game,host,guest,station,left,right}=consoleParty();
 const placement={x:station.x,y:station.y,room:station.room,owner:station.owner};
 assert.ok(joinPocketConsole(game,host,()=>false));
 const fresh=JSON.parse(JSON.stringify(saveSession(game)));
 assert.deepEqual(fresh.state.pocketConsole,placement);
 assert.equal(station.players.size,1);

 for(const old of [fresh,{...fresh,state:{...fresh.state,pocketConsole:{...placement,players:{}}}},
  {...fresh,state:{...fresh.state,pocketConsole:{...placement,players:{},readyAt:2515}}}]){
  const restored=restoreSession(structuredClone(old)),restoredStation=restored.pocketConsole;
  assert.deepEqual(restoredStation,{...placement,players:new Map()});
  const restoredHost=restored.players.find(player=>player.id===host.id);
  const restoredGuest=restored.players.find(player=>player.id===guest.id);
  at(restoredHost,left);at(restoredGuest,{x:right.x+151,y:right.y});
  assert.equal(pocketGamePrompt(restored,restoredHost),'Play with controller 1');
  let starts=0;
  assert.ok(joinPocketConsole(restored,restoredHost,()=>{starts++;}));
  assert.equal(starts,1);
 }
});
