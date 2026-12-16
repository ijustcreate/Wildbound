import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enterShackTunnel} from '../src/hogwarts-travel.mjs';
import {hogwartsWorldPoint} from '../src/hogwarts-coordinates.mjs';
import {stations,tunnelTrail} from '../src/tunnel-secrets.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {BACKPACK_SLOTS,count} from '../src/items.mjs';
import {SCOOBY_SNACK} from '../src/scooby-pet.mjs';

test('Keeper trail survives reload in reverse order and pays once after a full bag',()=>{
 let g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Keeper');
 g.openingBoard=false;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 assert.ok(enterShackTunnel(g,p));
 function use(i){
  const [,x,y]=stations[i];
  Object.assign(p,hogwartsWorldPoint({x:(x-144)*1.5,y:y*1.5}),{consumeInput:false,previousInput:{}});
  assert.ok(trainInteraction(g,p));
 }
 function reload(){
  g=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  p=g.players[0];
 }
 use(5);use(3);use(3);reload();
 assert.equal(tunnelTrail(g,p).lit,2);
 use(2);use(0);
 assert.match(g.trainTest.notice,/bridge bell/);
 use(1);
 const original=p.inventory;
 p.inventory=Array.from({length:BACKPACK_SLOTS},()=>({type:'wood',qty:99}));
 use(0);
 assert.match(g.trainTest.notice,/Make room/);
 assert.match(trainPrompt(g,p),/OPEN/);
 p.inventory=original;
 const before=count(p,SCOOBY_SNACK);
 use(0);reload();use(0);
 assert.equal(count(p,SCOOBY_SNACK),before+5);
 assert.equal(tunnelTrail(g,p).state.claimed,true);
});