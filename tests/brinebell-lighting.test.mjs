import test from 'node:test';
import assert from 'node:assert/strict';
import {brinebellLampFrame,brinebellLampStrength,brinebellDoorLamps} from '../src/brinebell-lighting.mjs';
import {brinebellBuildings} from '../src/brinebell-layout.mjs';
const full=()=>true;
function setup(){const g={players:[],time:23,sky:{elapsed:340},trainTest:{design:{wildLands:true}}};return {g,houses:brinebellBuildings(g.trainTest.design)};}
test('surveyed tide lamps emit anchored broad warm lights and closed building blockers',()=>{
 const {g,houses}=setup(),hall=houses.find(h=>h.key==='hall'),fixtures=hall.furniture.filter(f=>f.brinebellPart==='tideLamp'),frame=brinebellLampFrame(g,full);
 assert.ok(fixtures.length>=6);
 for(const f of fixtures){const light=frame.sources.find(s=>s.owner==='brinebell-lamp:'+f.id);assert.ok(light,f.id);assert.equal(light.x,f.x+f.w/2);assert.equal(light.height,f.lightHeight);assert.ok(light.radius>f.lightRadius);}
 assert.ok(frame.blockers.length>=houses.length);
 const next=brinebellLampFrame(g,full);assert.equal(next.blockers[0],frame.blockers[0],'static casters are reused');
});
test('daylight, Twilight, interiors, overview and distant cameras keep existing lighting',()=>{
 const {g}=setup();for(const sky of [10,120,240]){g.sky.elapsed=sky;assert.equal(brinebellLampStrength(g),0);assert.deepEqual(brinebellLampFrame(g,full),{sources:[],blockers:[]});}
 g.sky.elapsed=282;const dusk=brinebellLampStrength(g);assert.ok(dusk>0&&dusk<1);
 g.sky.elapsed=340;assert.equal(brinebellLampStrength(g),1);assert.deepEqual(brinebellLampFrame(g,()=>false),{sources:[],blockers:[]});
 g.trainTest.activeTwilightReality=true;assert.equal(brinebellLampFrame(g,full).sources.length,0);
 g.trainTest.activeTwilightReality=false;g.trainTest.design.activeRoom='test';assert.equal(brinebellLampFrame(g,full).sources.length,0);
 g.trainTest.design.activeRoom=null;g.trainTest.wildLandsOverview=true;assert.equal(brinebellLampFrame(g,full).sources.length,0);
});
test('doors have sources only for closed exteriors; destroyed or switched-off street lamps do not radiate',()=>{
 const {g,houses}=setup(),herbs=houses.find(h=>h.key==='herbs'),hall=houses.find(h=>h.key==='hall'),f=hall.furniture.find(f=>f.brinebellPart==='tideLamp');
 const key=brinebellDoorLamps(herbs)[0].owner;assert.ok(brinebellLampFrame(g,full).sources.some(s=>s.owner===key));
 g.players.push({x:herbs.base.x+herbs.base.w/2,y:herbs.base.y+herbs.base.h/2});
 f.destroyed=true;let frame=brinebellLampFrame(g,full);assert.ok(!frame.sources.some(s=>s.owner===key));assert.ok(!frame.sources.some(s=>s.owner==='brinebell-lamp:'+f.id));
 assert.ok(!frame.blockers.some(b=>b.id.includes(herbs.id)));
 f.destroyed=false;f.lightMode='off';assert.ok(!brinebellLampFrame(g,full).sources.some(s=>s.owner==='brinebell-lamp:'+f.id));
});
