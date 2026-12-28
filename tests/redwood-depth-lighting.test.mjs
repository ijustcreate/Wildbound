import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {REDWOOD_GUIDE,REDWOOD_HEIGHTS,REDWOOD_HOLLOWS,REDWOOD_DECKS,REDWOOD_SITE,REDWOOD_ELDER,REDWOOD_RESIDENT,redwoodDeckAt,redwoodHomeBlocked} from '../src/redwood-layout.mjs';
import {redwoodTier,moveRedwoodCanopy} from '../src/redwood-traversal.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {redwoodLanternLift,redwoodElevatedLight} from '../src/redwood-lighting.mjs';
import {redwoodGroundFocus} from '../src/redwood-depth-art.mjs';
import {lightSources} from '../src/night-cycle.mjs';
import {dreamRealmSources} from '../src/iri-dream.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';

function setup(){const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');enterWildLands(g,{persistent:true});g.persist=()=>{};g.trainTest.preparing=false;return {g,p};}
test('final climb visibly occupies a clear landing lane outside both NPC interaction radii',()=>{
 const {g,p}=setup(),link=REDWOOD_HOLLOWS.at(-1),a=link.a;
 assert.ok(redwoodDeckAt(3,a.x,a.y,0));assert.equal(redwoodHomeBlocked(3,a.x,a.y,6),false);
 assert.ok(Math.hypot(a.x-REDWOOD_ELDER.x,a.y-REDWOOD_ELDER.y)>34);
 assert.ok(Math.hypot(a.x-REDWOOD_RESIDENT.x,a.y-REDWOOD_RESIDENT.y)>34);
 Object.assign(p,{...REDWOOD_GUIDE.findLast(x=>x.tier===3&&x!==REDWOOD_GUIDE.at(-1)),redwoodTier:3});
 for(let i=0;i<80;i++){const dx=a.x-p.x,dy=a.y-p.y,d=Math.hypot(dx,dy);if(d<2)break;moveRedwoodCanopy(g,p,{}, {},1/60,dx/d,dy/d,118);}
 assert.ok(Math.hypot(p.x-a.x,p.y-a.y)<3);assert.match(trainPrompt(g,p),/CLIMB UP/);assert.ok(trainInteraction(g,p));assert.equal(redwoodTier(g.trainTest,p),4);
});
test('lantern light is modeled at every platform height, and ordinary world/other actors retain exact coordinates',()=>{
 const {g,p}=setup();p.equipment.hand1='lantern';g.trainTest.preparing=false;
 const src=()=>lightSources(g).find(s=>s.owner==='actor:'+p.id);
 for(let tier=0;tier<=4;tier++){
  Object.assign(p,{...REDWOOD_SITE,redwoodTier:tier,trainGround:REDWOOD_HEIGHTS[tier],groundHeight:0,jumpHeight:0});
  assert.equal(redwoodLanternLift(p),REDWOOD_HEIGHTS[tier]);assert.equal(src().height,30+REDWOOD_HEIGHTS[tier]);
  assert.equal(src().groundLift||0,REDWOOD_HEIGHTS[tier]);assert.equal(src().radius,280);
 }
 p.equipment.hand1='dreamember_lantern';enableExpeditionLayers(g);p.twilightReality=true;focusExpeditionLayer(g);
 const dream=dreamRealmSources(g,[p]).find(s=>s.kind==='lantern');assert.equal(dream.y,p.y-15-366);assert.equal(dream.groundY,p.y);
 assert.equal(redwoodElevatedLight({redwoodFall:true,redwoodTier:4},{height:30},null).height,30);
 assert.equal(redwoodGroundFocus({redwoodTier:2},3,288),false);
 assert.equal(redwoodGroundFocus({redwoodTier:3},3,288),true);
 assert.equal(redwoodGroundFocus({redwoodMixed:true},4,366),true);
 assert.equal(redwoodGroundFocus({player:{redwoodTier:4}},4,366),true);
});
