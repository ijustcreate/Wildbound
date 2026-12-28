import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {townBell,ringBell,canRingBell} from '../src/brinebell-bell.mjs';
import {trainPrompt,trainInteraction} from '../src/train-test.mjs';
test('Brinebell hall bell rings on actual native interaction in both realms, without opening quests',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Bell QA');g.persist=()=>{};enterWildLands(g,{persistent:true});g.phase='play';g.openingBoard=false;g.trainTest.preparing=false;enableExpeditionLayers(g);
 const t=g.trainTest,sounds=[];g.onSound=(name,src)=>sounds.push({name,src});
 for(const twilight of [false,true]){
  p.twilightReality=twilight;focusExpeditionLayer(g);const f=townBell(g);assert.ok(f);
  const x=f.x+f.w/2,y=f.y+f.h/2;Object.assign(p,{x,y:y+30,room:null,ui:null,hp:100,swimming:false,underBridge:false,trainRide:null,faceX:0,faceY:-1});
  assert.equal(canRingBell(g,p),true);assert.match(trainPrompt(g,p),/RING THE HARBOR BELL/);
  t.time=20;assert.ok(trainInteraction(g,p));assert.equal(p.ui,null);assert.equal(sounds.at(-1).name,'brinebellToll');assert.deepEqual(sounds.at(-1).src,{x,y});
  const n=sounds.length;assert.ok(trainInteraction(g,p));assert.equal(sounds.length,n,'contact debounce prevents toll spam');
  t.time+=.6;p.faceY=1;assert.equal(ringBell(g,p,59,true),false);p.faceY=-1;assert.ok(ringBell(g,p,59,true));assert.equal(sounds.length,n+1);
  p.x=x+70;assert.equal(canRingBell(g,p),false);
 }
 assert.equal(sounds.filter(s=>s.name==='brinebellToll').length,4,'same-time realm switch cannot inherit debounce');
 assert.equal(p.npcQuests?.keeperTrail,undefined,'does not advance tunnel keeper quest');
 assert.equal(p.npcQuests?.brinebell,undefined,'does not open ordinary NPC errands');
});
