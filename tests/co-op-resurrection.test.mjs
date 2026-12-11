import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,expeditionCameraTarget} from '../src/core.mjs';
import {tickPartyResurrections} from '../src/resurrection.mjs';
import {cleanInput} from '../src/rooms.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {pirateShip,syncPirateShipPlayer} from '../src/pirate-ship.mjs';
import {WILD_LANDS_GATES,WILD_LANDS_EXIT,nearbyShadowGate,interactShadowGate} from '../src/wild-lands-world.mjs';
import {expeditionRoom,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';

function game() {
  const g=new Game(()=>.5,{deferWorld:true});
  Object.assign(g,{phase:'play',openingBoard:false,enemies:[],persist:()=>{},onSound:()=>{}});
  g.projectileBlocked=()=>false;
  const helper=g.addPlayer('pad:0'),body=g.addPlayer('pad:1');
  Object.assign(helper,{x:500,y:500});
  Object.assign(body,{x:540,y:500,hp:0,maxHp:143});
  return {g,helper,body};
}
const top={'pad:0':{resurrect:true,interact:true}};
function hold(g,steps,inputs=top) {
  for(let i=0;i<steps;i++) tickPartyResurrections(g,.05,inputs);
}
test('top-face hold is continuous, restores full health and consumes the completed press',()=>{
  const {g,helper,body}=game();
  hold(g,59);
  assert.equal(body.hp,0);
  assert.ok(body.revive>2.9);
  hold(g,1,{});
  assert.equal(body.revive,0);
  hold(g,59);
  assert.equal(body.hp,0);
  const output=tickPartyResurrections(g,.05,top);
  assert.equal(output[helper.device].interact,false);
  assert.equal(body.hp,143);
  assert.equal(body.invuln-.05,3);
  assert.equal(body.resurrectionLightAt,g.time);
  assert.equal(tickPartyResurrections(g,.05,top)[helper.device].interact,false);
  hold(g,1,{});
  assert.equal(tickPartyResurrections(g,.05,top),top);
  assert.equal(cleanInput({resurrect:true}).resurrect,true);
});
test('moving away cancels the hold and a mastered rescue still requires three seconds',()=>{
  const {g,helper,body}=game();
  helper.field.skills??={};helper.field.skills.quick_revive=1;
  hold(g,59);
  helper.x=100;
  hold(g,1);
  assert.equal(body.revive,0);
  helper.x=463;
  hold(g,59);
  assert.equal(body.hp,0);
  hold(g,1);
  assert.equal(body.hp,143);
});
test('ship-deck resurrection damages and pushes nearby foes on that deck only',()=>{
  const {g,helper,body}=game();
  assert.ok(enterWildLands(g,{persistent:true}).ok);
  const ship=pirateShip(g);
  function onShip(actor,x,level='deck'){
    Object.assign(actor,{pirateRide:{shipId:ship.id,level,x,y:14}});
    syncPirateShipPlayer(g,actor);
    return actor;
  }
  onShip(helper,-132);
  onShip(body,-110);
  body.hp=0;
  const close=onShip({id:10,kind:'skeleton',hp:80},-70);
  const far=onShip({id:11,kind:'skeleton',hp:80},35);
  const below=onShip({id:12,kind:'skeleton',hp:80},-70,'hold');
  const friendly=onShip({id:13,kind:'skeleton',hp:80,faction:'ally'},-55);
  g.enemies=[close,far,below,friendly];
  hold(g,60);
  assert.equal(body.hp,143);
  assert.ok(close.hp<80&&close.pirateRide.x>-70);
  assert.deepEqual([far.hp,below.hp,friendly.hp],[80,80,80]);
});
test('camera framing is unchanged when a corpse is far from the surviving player',()=>{
  const {g,helper,body}=game();
  const expected=expeditionCameraTarget({...g,players:[helper]},1200,720);
  Object.assign(body,{x:1600,y:1350});
  assert.deepEqual(expeditionCameraTarget(g,1200,720),expected);
  body.hp=1;
  assert.notDeepEqual(expeditionCameraTarget(g,1200,720),expected);
});
test('Shadow Realm entrance and exit work with a fallen rider elsewhere',()=>{
  const {g,helper,body}=game();
  assert.ok(enterWildLands(g,{persistent:true}).ok);
  const gate=WILD_LANDS_GATES.find(p=>p.id==='shadow');
  Object.assign(helper,{x:gate.x,y:gate.y});
  Object.assign(body,{hp:0,pirateRide:{shipId:'elsewhere',level:'deck'},x:7000,y:4000});
  assert.ok(nearbyShadowGate(g,helper));
  assert.ok(interactShadowGate(g,helper));
  assert.equal(expeditionRoom(g,helper),'shadow');
  assert.equal(expeditionRoom(g,body),null);
  assert.equal(body.pirateRide.shipId,'elsewhere');
  assert.deepEqual(g.portalTransition.ids,[helper.id]);
  Object.assign(helper,WILD_LANDS_EXIT);
  assert.ok(withExpeditionPlayer(g,helper,()=>interactShadowGate(g,helper)));
  assert.equal(expeditionRoom(g,helper),null);
});
