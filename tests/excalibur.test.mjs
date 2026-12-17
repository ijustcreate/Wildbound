import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {SUNSTONE,FERN_GLADE} from '../src/fern-glade.mjs';
import {excaliburAway,sunstoneMotion} from '../src/excalibur.mjs';
import {withExpeditionTravellers} from '../src/expedition-player-layers.mjs';
import {REDWOOD_LAKE} from '../src/redwood-layout.mjs';
import {equip} from '../src/items.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {lightSources} from '../src/night-cycle.mjs';

function setup(){
 const g=new Game(()=>.42,{deferWorld:true});
 g.addPlayer('keyboard','Explorer');
 g.addPlayer('pad0','Knight');
 g.phase='play';g.openingBoard=false;
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 const t=g.trainTest;
 t.preparing=false;t.streamDisabled=true;
 for(const p of g.players)Object.assign(p,{x:SUNSTONE.x-26,y:SUNSTONE.y,hp:100,
  equipment:{head:'arthur_crown'},inventory:[],swimming:false,jumpHeight:0});
 return {g,t,p:g.players[0],q:g.players[1]};
}
const full=()=>Array.from({length:32},()=>({type:'sword',qty:1}));
const glow=g=>lightSources(g).some(light=>light.owner==='prop:fern-glade:sunstone');

test('carried crown only wiggles the sword, full pack and nearby chest stay safe',()=>{
 const {g,t,p}=setup();
 p.equipment.head=null;p.inventory=[{type:'arthur_crown',qty:1}];
 assert.match(trainPrompt(g,p),/PULL SWORD/);
 assert.ok(trainInteraction(g,p));
 assert.equal(sunstoneMotion(t).kind,'tug');
 t.time+=1;
 assert.equal(sunstoneMotion(t),null);
 assert.deepEqual(p.inventory,[{type:'arthur_crown',qty:1}]);
 p.equipment.head='arthur_crown';p.inventory=full();
 assert.ok(trainInteraction(g,p));
 assert.match(t.notice,/Make room/);
 assert.equal(excaliburAway(g),false);
 Object.assign(p,{x:FERN_GLADE.x-23,y:FERN_GLADE.y});
 assert.match(trainPrompt(g,p),/OPEN SILVER CHEST/);
});

test('a single pull empties the stone across scenes, reload and Lady of the Lake rewards',()=>{
 const {g,p,q}=setup();
 assert.ok(glow(g));
 assert.ok(trainInteraction(g,p));
 assert.equal(p.inventory[0].type,'excalibur');
 assert.equal(p.equipment.head,'arthur_crown');
 assert.ok(!glow(g));
 assert.doesNotMatch(trainPrompt(g,p),/RETURN/);
 withExpeditionTravellers(g,[q],()=>{
  assert.doesNotMatch(trainPrompt(g,q),/PULL/);
  assert.equal(trainInteraction(g,q),false);
  Object.assign(q,{x:REDWOOD_LAKE.x,y:REDWOOD_LAKE.y});
  assert.ok(trainInteraction(g,q));
  assert.equal(q.inventory.length,0);
 });
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(excaliburAway(restored));
 assert.ok(equip(p,0));
 assert.ok(excaliburAway(g));
 g.players=[q];
 assert.equal(excaliburAway(g),false);
});

test('return requires a held sword, preserves sockets and allows the next crowned player to pull',()=>{
 const {g,p,q}=setup();
 p.equipment={hand2:'excalibur',hand1:'sword'};
 p.equipmentSockets={hand2:['dark_essence']};
 p.inventory=full();
 assert.match(trainPrompt(g,p),/RETURN EXCALIBUR/);
 assert.ok(trainInteraction(g,p));
 assert.equal(p.equipment.hand2,'excalibur');
 p.inventory[0]=null;
 assert.ok(trainInteraction(g,p));
 assert.equal(p.equipment.hand2,null);
 assert.equal(p.equipment.hand1,'sword');
 assert.equal(p.inventory[0].type,'dark_essence');
 assert.ok(glow(g));
 assert.ok(trainInteraction(g,q));
 assert.equal(q.inventory[0].type,'excalibur');
});

test('a dropped or stored blade keeps the socket empty',()=>{
 const {g,p}=setup(),sword={type:'excalibur',qty:1};
 g.loot.push(sword);
 assert.ok(excaliburAway(g));
 g.loot.pop();
 p.chests=[[{type:'bag',contents:[sword]}]];
 assert.ok(excaliburAway(g));
});
