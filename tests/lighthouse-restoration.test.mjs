import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreLighthousePart,lighthouseBeamTime,lighthouseBeaconPrompt,lighthouseGeneratorPrompt} from '../src/lighthouse-restoration.mjs';
import {drawLighthouseGenerator} from '../src/lighthouse-generator-art.mjs';
const fixture=()=>({g:{time:30,trainTest:{}},p:{inventory:[]},q:{inventory:[]}});
test('beacon requires exactly one existing Legendary Essence, remains lit and static, co-op cannot pay twice',()=>{
 const {g,p,q}=fixture();assert.match(lighthouseBeaconPrompt({}),/1 Legendary Essence/);
 assert.equal(restoreLighthousePart(g,p,'beacon').changed,false);
 assert.equal(g.trainTest.twilightLighthouse.lit,false);
 p.inventory=[{type:'legendary_essence',qty:2}];q.inventory=[{type:'legendary_essence',qty:1}];
 assert.equal(restoreLighthousePart(g,p,'beacon').changed,true);const state=g.trainTest.twilightLighthouse;assert.equal(state.firstLitAt,30);assert.equal(state.lit,true);assert.equal(state.powered,false);assert.equal(p.inventory[0].qty,1);assert.equal(lighthouseBeamTime(state,100),0);
 assert.equal(restoreLighthousePart(g,q,'beacon').changed,false);assert.equal(q.inventory[0].qty,1);assert.equal(state.firstLitAt,30);
});
test('generator requires already-lit beacon and complete recipe; no partial payment, one repair starts continuous rotation',()=>{
 const {g,p,q}=fixture();p.inventory=[{type:'web_silk',qty:3},{type:'golem_core',qty:1}];
 assert.equal(restoreLighthousePart(g,p,'generator').changed,false);assert.equal(p.inventory.length,2);
 q.inventory=[{type:'legendary_essence',qty:1}];assert.equal(restoreLighthousePart(g,q,'beacon').changed,true);
 const state=g.trainTest.twilightLighthouse;assert.ok(lighthouseGeneratorPrompt(state).includes('3 Web Silk + 1 Golem Core'));
 const core=p.inventory.pop();assert.equal(restoreLighthousePart(g,p,'generator').changed,false);assert.equal(p.inventory[0].qty,3);
 p.inventory.push(core);g.time=70;assert.equal(restoreLighthousePart(g,p,'generator').changed,true);assert.equal(p.inventory.length,0);assert.equal(state.powered,true);
 assert.equal(lighthouseBeamTime(state,70),0);assert.equal(lighthouseBeamTime(state,80),10);
 const saved=JSON.parse(JSON.stringify(g));q.inventory=[{type:'web_silk',qty:3},{type:'golem_core',qty:1}];assert.equal(restoreLighthousePart(saved,q,'generator').changed,false);assert.equal(q.inventory.length,2);assert.equal(lighthouseBeamTime(saved.trainTest.twilightLighthouse,90),20);
});
test('legacy lit repaired tower stays lit and rotating without charging any owner retroactively',()=>{
 const {g,p}=fixture();g.trainTest.twilightLighthouse={powered:true,lit:true};
 assert.equal(restoreLighthousePart(g,p,'beacon').changed,false);assert.equal(restoreLighthousePart(g,p,'generator').changed,false);assert.equal(lighthouseBeamTime(g.trainTest.twilightLighthouse,30),30);
});
test('native generator damaged pose is stable, repaired wheels and indicator animate with bounded original painting',()=>{
 const draw=(powered,t)=>{const a=[];const c={globalAlpha:1,save(){},restore(){},fillRect(...v){a.push([this.fillStyle,...v])},beginPath(){},moveTo(){},lineTo(){},closePath(){},ellipse(){},fill(){a.push([this.fillStyle])}};drawLighthouseGenerator(c,powered,t);return a;};
 const damaged=draw(false,0),also=draw(false,7),repaired=draw(true,0),moving=draw(true,1);
 assert.deepEqual(damaged,also);assert.notDeepEqual(repaired,moving);assert.notDeepEqual(damaged,repaired);assert.ok(repaired.length<600);
});

test('generator physical base blocks entry from front/side but permits strictly outward legacy escape, other floors unaffected',async()=>{
 const {blockedLighthouseInterior}=await import('../src/wildbound-twilight-lighthouse.mjs'),{TWILIGHT_LIGHTHOUSE:{x,y}}=await import('../src/wildbound-twilight-edge.mjs'),room='twilight-lighthouse-machine';
 assert.ok(blockedLighthouseInterior(x-30,y+10,8,room));assert.ok(!blockedLighthouseInterior(x-30,y+25,8,room));
 assert.ok(blockedLighthouseInterior(x-30,y+19,8,room,{x:x-30,y:y+25}));
 assert.ok(!blockedLighthouseInterior(x-30,y+12,8,room,{x:x-30,y:y+4}));
 assert.ok(blockedLighthouseInterior(x-30,y+2,8,room,{x:x-30,y:y+4}));
 assert.ok(!blockedLighthouseInterior(x-30,y+10,8,'twilight-lighthouse-keeper'));
});
