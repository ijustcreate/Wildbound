import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give} from '../src/items.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {flooHearths,flooDestinationKnown,flooDialogueView,flooDialogueAction,startFlooTravel} from '../src/floo-travel.mjs';
import {discoverFloo,knowsFloo} from '../src/floo-knowledge.mjs';
import {flooDigitalAccessBlocked} from '../src/digital-floo.mjs';
import {enterWildLandsByFloo,lobbyFlooDestinations} from '../src/lobby-floo.mjs';
import {ALLEY_SHOP_HEARTH,tickAlley} from '../src/diagon-alley.mjs';
import {IRI_TWILIGHT_HEARTH_ID,brinebellHearth,iriTwilightHearth} from '../src/brinebell-layout.mjs';
import {iriDreamGeometry,inIriHouse,tickIriDream} from '../src/iri-dream.mjs';
import {witchAction} from '../src/lobby-floo-witch.mjs';
import {enableExpeditionLayers,expeditionReality,withExpeditionLayer,withExpeditionTravellers,switchExpeditionFlooReality} from '../src/expedition-player-layers.mjs';
import {trainWorldBlocked} from '../src/train-test.mjs';
const powder=p=>p.inventory.find(i=>i?.type==='floo_powder')?.qty||0;
function lobby(count=1){
 const g=new Game(()=>.5,{deferWorld:true});g.persist=g.onSound=()=>{};
 const p=Array.from({length:count},(_,i)=>g.addPlayer(i?'pad:'+i:'keyboard','Scout '+i));
 return {g,p};
}
function prepare(g){g.trainTest.preparing=false;g.trainTest.streamDisabled=true;}
const hearth=(g,id)=>flooHearths(g.trainTest.design,ALLEY_SHOP_HEARTH).find(h=>h.id===id);
function trip(g,p,to){
 assert.ok(startFlooTravel(g,p,ALLEY_SHOP_HEARTH,true));
 assert.ok(flooDialogueView(g,p,ALLEY_SHOP_HEARTH).choices.some(c=>c.action==='floo:'+to&&!c.disabled),to);
 flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:'+to);
 g.trainTest.time+=1;tickAlley(g,0);
}
test('physical Twilight house visit teaches each character separately, ordinary visit does not, and saved ledger survives reload',()=>{
 const {g,p:[a,b]}=lobby(2);g.phase='play';assert.ok(enterWildLands(g,{persistent:true}).ok);prepare(g);
 const geometry=iriDreamGeometry(g);Object.assign(a,geometry.primary);Object.assign(b,{x:geometry.floor.x-60,y:geometry.floor.y});
 const state={};
 tickIriDream(g,state);assert.equal(knowsFloo(a,IRI_TWILIGHT_HEARTH_ID),false);
 enableExpeditionLayers(g);withExpeditionTravellers(g,[a],()=>switchExpeditionFlooReality(g,true));
 tickIriDream(g,state);assert.equal(knowsFloo(a,IRI_TWILIGHT_HEARTH_ID),true);assert.equal(knowsFloo(b,IRI_TWILIGHT_HEARTH_ID),false);
 Object.assign(b,geometry.alternate,{twilightReality:true});tickIriDream(g,state);assert.equal(knowsFloo(b,IRI_TWILIGHT_HEARTH_ID),true);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(restored.players.every(p=>knowsFloo(p,IRI_TWILIGHT_HEARTH_ID)));
});
test('mouse route grants debug access to both special hearths; ordinary journal alone cannot bypass arcade key',()=>{
 const {g,p:[a,b]}=lobby(2);
 const all=flooHearths(null,ALLEY_SHOP_HEARTH),arcade=all.find(h=>h.id==='felix-arcade');
 discoverFloo(null,b,'felix-arcade');assert.equal(flooDestinationKnown(b,arcade),false);
 give(a.inventory,'starter_wand');witchAction(g,a,'teach');
 assert.ok(knowsFloo(a,IRI_TWILIGHT_HEARTH_ID));assert.equal(flooDigitalAccessBlocked(a,arcade),false);
 assert.equal(flooDigitalAccessBlocked(b,arcade),true);
 give(b.inventory,'real_world_pixel',1);assert.equal(flooDigitalAccessBlocked(b,arcade),false);
 assert.ok(lobbyFlooDestinations(a,[a]).some(d=>d.id===IRI_TWILIGHT_HEARTH_ID&&!d.disabled));
});
test('lobby Floo arrives physically inside Twilight Iri refuge and ordinary return is a separate address, with no HP reset',()=>{
 const {g,p:[a]}=lobby();give(a.inventory,'starter_wand');give(a.inventory,'floo_powder',3);witchAction(g,a,'teach');
 assert.ok(enterWildLandsByFloo(g,a,IRI_TWILIGHT_HEARTH_ID).ok);prepare(g);
 assert.equal(expeditionReality(g,a),true);assert.equal(g.trainTest.activeTwilightReality,true);
 assert.ok(inIriHouse(g,a));assert.equal(trainWorldBlocked(g,a.x,a.y,9),false);
 assert.equal(powder(a),2);
 const original=brinebellHearth(g.trainTest.design),other=iriTwilightHearth(g.trainTest.design);assert.notEqual(original.id,other.id);
 const before=a.hp;Object.assign(a,{...other.approach,ui:null});trip(g,a,original.id);
 assert.equal(expeditionReality(g,a),false);assert.ok(inIriHouse(g,a));assert.equal(powder(a),1);assert.equal(a.hp,before);
 Object.assign(a,{...original.approach,ui:null});trip(g,a,IRI_TWILIGHT_HEARTH_ID);
 assert.equal(expeditionReality(g,a),true);assert.equal(powder(a),0);assert.ok(inIriHouse(g,a));
});
test('split expedition Floo transfers consenting explorer only and keeps the other realm actors and powder intact',()=>{
 const {g,p:[a,b]}=lobby(2);g.phase='play';assert.ok(enterWildLands(g,{persistent:true}).ok);prepare(g);
 const original=brinebellHearth(g.trainTest.design);give(a.inventory,'floo_powder',2);give(b.inventory,'floo_powder',2);
 discoverFloo(g,a,IRI_TWILIGHT_HEARTH_ID);Object.assign(a,original.approach);Object.assign(b,{x:a.x+120,y:a.y+120});
 const old={x:b.x,y:b.y};const ordinaryEnemy={id:999999,kind:'wolf',hp:1,x:a.x+400,y:a.y};g.enemies.push(ordinaryEnemy);
 assert.ok(startFlooTravel(g,a,ALLEY_SHOP_HEARTH,true));flooDialogueAction(g,a,ALLEY_SHOP_HEARTH,'floo:'+IRI_TWILIGHT_HEARTH_ID);
 assert.ok(b.ui?.flooInvite);g.trainTest.flooTransfer.invites[0].answer=false;b.ui=null;
 g.trainTest.time+=1;tickAlley(g,0);
 assert.equal(expeditionReality(g,a),true);assert.equal(expeditionReality(g,b),false);
 assert.deepEqual({x:b.x,y:b.y},old);assert.equal(powder(a),1);assert.equal(powder(b),2);
 assert.ok(!g.enemies.includes(ordinaryEnemy));withExpeditionLayer(g,null,()=>assert.ok(g.enemies.includes(ordinaryEnemy)),false);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(restored.players[0].twilightReality,true);assert.notEqual(restored.players[1].twilightReality,true);
});
test('all six consenting lobby travelers safely land inside Twilight house without overlapping',()=>{
 const {g,p:party}=lobby(6);const a=party[0];give(a.inventory,'starter_wand');give(a.inventory,'floo_powder',1);witchAction(g,a,'teach');
 assert.ok(enterWildLandsByFloo(g,a,IRI_TWILIGHT_HEARTH_ID,party).ok);
 for(const [i,p] of party.entries()){
  assert.ok(p.twilightReality&&inIriHouse(g,p)&&knowsFloo(p,IRI_TWILIGHT_HEARTH_ID));
  assert.equal(trainWorldBlocked(g,p.x,p.y,9),false);
  assert.ok(party.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=20));
 }
});
