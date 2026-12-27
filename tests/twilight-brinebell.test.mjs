import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give} from '../src/items.mjs';
import {discoverFloo} from '../src/floo-knowledge.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {brinebellBuildings,brinebellHearth,surveyPoint} from '../src/brinebell-layout.mjs';
import {brinebellSubjects} from '../src/brinebell-art.mjs';
import {iriDreamGeometry,iriDreamDiscovered,dreamRealmSources} from '../src/iri-dream.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {HOMESTEAD_HEARTH} from '../src/floo-travel.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {updateTrainWater,trainWorldBlocked,trainInteraction} from '../src/train-test.mjs';

function setup(){
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard');
 discoverFloo(g,p,'brinebell-sedge-salve');give(p.inventory,'floo_powder',2);
 assert.ok(enterWildLandsByFloo(g,p,'brinebell-sedge-salve').ok);g.trainTest.preparing=false;
 const houses=brinebellBuildings(g.trainTest.design),herbs=iriDreamGeometry(g);
 enableExpeditionLayers(g);p.twilightReality=true;focusExpeditionLayer(g);
 return {g,p,houses,herbs};
}
const around=(x,y,r)=>({left:x-r,top:y-r,right:x+r,bottom:y+r});
const bottom=h=>Math.max(...h.floors.map(f=>f.y+f.h));
const animator={draw(){}};

test('Twilight exterior keeps all surveyed building depth subjects with normal culling and collision',()=>{
 const {g,p,houses}=setup();
 // Outside all houses: each actual roof must exist at its occupied floor depth.
 Object.assign(p,surveyPoint(486,290));
 for(const h of houses){
  const bounds=around(h.x,h.y,600),subjects=brinebellSubjects(g,bounds,animator,[p.id]);
  assert.ok(subjects.some(s=>s.depth===bottom(h)),h.name+' missing roof');
  assert.ok(trainWorldBlocked(g,h.base.x,h.base.y,5),h.name+' wall must still be solid');
 }
 assert.equal(brinebellSubjects(g,around(0,0,200),animator,[p.id]).length,0);
});

test('Twilight Floo house is cut away on arrival; discovery and ordinary return preserve the paired Iri lighting',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard');g.openingBoard=false;g.persist=g.onSound=()=>{};
 for(const id of ['homestead','brinebell-sedge-salve'])discoverFloo(g,p,id);give(p.inventory,'floo_powder',5);
 assert.ok(enterWildLandsByFloo(g,p,'homestead').ok);g.trainTest.preparing=false;delete g.portalTransition;p.equipment.feet='moonwalker_shoes';
 enableExpeditionLayers(g);p.twilightReality=true;focusExpeditionLayer(g);
 Object.assign(p,{x:HOMESTEAD_HEARTH.x,y:HOMESTEAD_HEARTH.y+19});g.moveActor(p,0,-25);
 assert.ok(trainInteraction(g,p));assert.ok(npcDialogueView(g,p).choices.some(c=>c.action==='floo:brinebell-sedge-salve'));
 g.inventoryAction(p,'floo:brinebell-sedge-salve');for(let i=0;i<28;i++)g.update(.05,{keyboard:{}});
 const hearth=brinebellHearth(g.trainTest.design),houses=brinebellBuildings(g.trainTest.design),herbs=iriDreamGeometry(g);
 assert.ok(Math.hypot(p.x-hearth.x,p.y-hearth.y)<40);assert.equal(p.twilightReality,true);
 assert.ok(iriDreamDiscovered(g));Object.assign(p,herbs.primary);
 const inner=brinebellSubjects(g,around(p.x,p.y,250),animator,[p.id]);
 assert.ok(inner.some(s=>s.depth===herbs.candle.y));
 assert.equal(inner.filter(s=>s.depth===herbs.primary.y).length,2,'paired Iri');
 assert.equal(dreamRealmSources(g).some(s=>s.kind==='candle'),true);
 Object.assign(p,{x:herbs.house.x,y:herbs.house.y+80});
 assert.equal(dreamRealmSources(g).some(s=>s.kind==='candle'),false);
 assert.ok(dreamRealmSources(g).some(s=>s.kind==='window'));
 for(const h of houses){
  Object.assign(p,{x:h.x,y:h.y-32});
  for(const direction of [1,-1]){
   for(let i=0;i<17;i++)g.moveActor(p,0,4*direction);
   assert.ok(Math.abs(p.y-h.y-(direction===1?36:-32))<1,h.name+' doorway blocked');
  }
 }
 p.twilightReality=false;focusExpeditionLayer(g);Object.assign(p,herbs.primary);
 assert.ok(iriDreamDiscovered(g));assert.equal(brinebellSubjects(g,around(p.x,p.y,250),animator,[p.id]).filter(s=>s.depth===herbs.primary.y).length,2);
});

test('visible Twilight stone bridge retains upper deck and lower water passage',()=>{
 const {g,p}=setup(),pt=surveyPoint(872,130);Object.assign(p,pt,{swimming:false,underBridge:false,trainDeck:false,trainGround:0});
 updateTrainWater(g.trainTest,p,p);assert.equal(p.trainDeck,true);assert.equal(p.trainGround,10);assert.equal(p.swimming,false);
 Object.assign(p,{swimming:true,underBridge:false,trainDeck:false,trainGround:0});updateTrainWater(g.trainTest,p,p);assert.ok(p.swimming&&p.underBridge&&!p.trainDeck);
});
