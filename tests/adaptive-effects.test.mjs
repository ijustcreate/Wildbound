import test from 'node:test';
import assert from 'node:assert/strict';
import {frameLoad,reduceEffects,setAdaptiveEffects,resetCadence} from '../src/simulation-cadence.mjs';

test('adaptive effects require sustained misses and restore with headroom',()=>{
 const game={phase:'play'};
 const frames=(count,dt)=>{for(let i=0;i<count;i++)frameLoad(game,dt);};
 frames(90,.05);
 assert.equal(reduceEffects(game),false);
 setAdaptiveEffects(true);
 frames(1,.2);frames(60,1/30);
 assert.equal(reduceEffects(game),false);
 frames(16,.04);
 assert.equal(reduceEffects(game),true);
 frames(50,1/30);
 assert.equal(reduceEffects(game),true);
 frames(100,.016);
 assert.equal(reduceEffects(game),false);
 frames(20,.04);
 game.liveEditView={};
 assert.equal(reduceEffects(game),false);
 frames(1,.1);delete game.liveEditView;
 assert.equal(reduceEffects(game),false);
 frames(30,.05);resetCadence(game);
 assert.equal(reduceEffects(game),false);
 setAdaptiveEffects(false);
});
