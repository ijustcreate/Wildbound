import {test} from 'node:test';
import assert from 'node:assert/strict';
import {grassPalette} from '../src/tall-grass.mjs';
import {twilightWheatActive,wheatDreamLightAt,twilightWheatPalette} from '../src/twilight-wheat-art.mjs';
test('native wheat palettes are material-specific and ordinary golden wheat is unchanged',()=>{
 const p={grassVariant:'wheat',grassShade:1};
 assert.deepEqual(grassPalette(p,'forest'),['#7f6031','#bd914a','#e1b970','#f6dda0']);
 const muted=grassPalette(p,'forest',true);assert.equal(muted[3],twilightWheatPalette[3]);
 assert.ok(muted.every(s=>parseInt(s.slice(1,3),16)<166));
 for(const grassVariant of ['lavender','reedgrass','cavegrass'])assert.deepEqual(grassPalette({grassVariant},'forest',true),grassPalette({grassVariant},'forest'));
});
test('Twilight-only material is controlled by the active expedition reality',()=>{
 const g={trainTest:{design:{wildLands:true},activeTwilightReality:false}};assert.equal(twilightWheatActive(g),false);
 g.trainTest.activeTwilightReality=true;assert.equal(twilightWheatActive(g),true);
 g.trainTest.design.wildLands=false;assert.equal(twilightWheatActive(g),false);
});
test('Dreamember restoration stays gold in the core and feathers to zero outside',()=>{
 const a={x:0,y:0,radius:150,kind:'lantern'};
 assert.equal(wheatDreamLightAt([a],117,0),1);
 assert.ok(wheatDreamLightAt([a],132,0)>0&&wheatDreamLightAt([a],132,0)<1);
 assert.equal(wheatDreamLightAt([a],150,0),0);assert.equal(wheatDreamLightAt([a],170,0),0);
 const b={x:140,y:0,radius:90,kind:'candle',clip:{x:130,y:-20,w:40,h:40}};
 assert.equal(wheatDreamLightAt([a,b],145,0),1);assert.equal(wheatDreamLightAt([a,b],180,0),0);
});
