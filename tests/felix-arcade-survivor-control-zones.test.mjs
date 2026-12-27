import test from 'node:test';import assert from 'node:assert/strict';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
import {HUNT_ZONE_RADIUS,HUNT_ZONE_HALF,HUNT_ZONE_DURATION,huntZoneContains,huntZoneGuardianKind,drawHuntControlZone,drawHuntZoneMarker,huntZoneEdgeIndicator,drawHuntZoneEdge} from '../src/felix-arcade-survivor-objectives.mjs';
import {huntClimate,huntSolid,huntWater} from '../src/felix-arcade-survivor-world.mjs';
const step=(g,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++){if(g.getState().mode==='upgrade')g.chooseUpgrade(2);else g.update(1/60,{});}};
function fixture(){
 const g=createSurvivorGame({seed:17});g.start();const d=g.exportSave();d.enemies=[];d.gems=[];d.p.weapons=[{id:'sword',level:1,cd:99}];d.p.inv=999;d.spawnClock=99;d.burstClock=99;d.wave=3;d.time=80;d.miniWaves=[3];d.waveBanner=0;
 d.objectives=[{id:'zone:3',kind:'zone',x:d.p.x-40,y:d.p.y,progress:0,done:false}];assert(g.importSave(d));return g;
}
test('larger filled control area uses exact 48px collision radius and native triangle marker',()=>{
 const o={x:100,y:100,progress:3.5};assert.equal(HUNT_ZONE_RADIUS,48);assert(huntZoneContains(o,{x:148,y:100}));assert(!huntZoneContains(o,{x:148.1,y:100}));
 let r,alpha=.8;const calls=[],c={globalAlpha:alpha,beginPath(){},arc(x,y,v){r=v},fill(){calls.push(['fill',r,this.globalAlpha])},stroke(){calls.push(['stroke',r,this.globalAlpha])},fillRect(x,y,w,h){calls.push(['rect',x,y,w,h,this.fillStyle])}};
 drawHuntControlZone(c,100,100,o,true);assert.equal(c.globalAlpha,alpha);assert.equal(calls.filter(a=>a[0]==='fill').length,3);assert.equal(calls[0][1],HUNT_ZONE_RADIUS);
 calls.length=0;drawHuntZoneMarker(c,30,30);const widths=calls.filter(a=>a[0]==='rect'&&a.at(-1)==='#a9ef9a').map(a=>a[3]);assert(widths.length>=3&&widths.every((n,i)=>i===0||n>widths[i-1]));
});
test('actual expanded capture zone progresses outside old 31px, triggers exactly one biome guardian at half, and saves it',()=>{
 const g=fixture(),o=g.inspect().objectives[0],d=g.exportSave();assert.equal(Math.hypot(d.p.x-o.x,d.p.y-o.y),40);
 step(g,3.3);assert(g.inspect().objectives[0].progress>3.2);assert.equal(g.exportSave().enemies.some(e=>e.guardianZone===o.id),false);
 step(g,.35);let saved=g.exportSave(),z=saved.objectives[0],guardian=saved.enemies.find(e=>e.guardianZone===o.id);
 assert(z.guardianSpawned&&z.progress>=HUNT_ZONE_HALF);assert(guardian?.mini&&guardian.uid===z.guardianUid);assert.equal(guardian.id,huntZoneGuardianKind(huntClimate(o.x,o.y),3));assert(!huntSolid(g.inspect().buildings,guardian.x,guardian.y,3));assert.notEqual(huntWater(guardian.x,guardian.y),'deep');assert(Math.hypot(guardian.x-saved.p.x,guardian.y-saved.p.y)>45);
 assert.equal(saved.bossSpawned,false);assert.equal(saved.bossDead,false);
 const restored=createSurvivorGame({seed:99});assert(restored.importSave(saved));assert.equal(restored.exportSave().objectives[0].guardianUid,guardian.uid);
 const before=Math.hypot(guardian.x-saved.p.x,guardian.y-saved.p.y);
 step(restored,2.5);saved=restored.exportSave();const later=saved.enemies.find(e=>e.guardianZone===o.id);assert(later);assert(Math.hypot(later.x-saved.p.x,later.y-saved.p.y)<before||later.warning>0||later.bossPhase>0);
 // Actual guardian defeat awards the existing key, with no final-boss flag.
 saved.enemies=[{...later,hp:1,x:saved.p.x+20,y:saved.p.y,cast:99,warning:0,attack:0}];saved.p.weapons=[{id:'sword',level:5,cd:0}];saved.objectives[0].progress=3.4;assert(restored.importSave(saved));step(restored,.3);
 const done=restored.exportSave();assert.equal(done.enemies.filter(e=>e.guardianZone===o.id).length,0);assert(done.objectives[0].guardianSpawned);assert(done.gems.some(a=>a.kind==='key'));assert.equal(done.bossDead,false);
 step(restored,1);assert.equal(restored.exportSave().enemies.filter(e=>e.guardianZone===o.id).length,0);
 step(restored,5);assert(restored.inspect().objectives[0].done);assert.equal(restored.inspect().objectives.filter(a=>a.id==='reward:'+o.id).length,1);
});
test('outside the true enlarged boundary progress decays rather than captures',()=>{
 const g=fixture(),d=g.exportSave();d.objectives[0].progress=1;d.p.x=d.objectives[0].x+HUNT_ZONE_RADIUS+2;assert(g.importSave(d));step(g,.5);assert(g.inspect().objectives[0].progress<1);
});

test('nearest offscreen control zone is a tiny directional arrow outside HUD; on-screen and completed objectives draw nothing',()=>{
 const base={player:{x:192,y:108},objectives:[{id:'left',kind:'zone',x:-200,y:108,done:false},{id:'right',kind:'zone',x:800,y:108,done:false}],viewX:0,viewY:0,width:384,height:216};
 let a=huntZoneEdgeIndicator(base);assert.equal(a.id,'left');assert.equal(a.x,8);assert.equal(a.y,108);assert(Math.abs(Math.abs(a.angle)-Math.PI)<.0001);
 a=huntZoneEdgeIndicator({...base,objectives:[{id:'north',kind:'zone',x:192,y:-50}],top:80});assert.equal(a.y,88);assert.equal(a.x,192);
 assert.equal(huntZoneEdgeIndicator({...base,objectives:[{id:'close',kind:'zone',x:100,y:100},{id:'far',kind:'zone',x:800,y:108}]}),null);
 assert.equal(huntZoneEdgeIndicator({...base,objectives:[{id:'done',kind:'zone',x:-200,y:108,done:true}]}),null);
 const pixels=[],c={globalAlpha:.5,fillRect(...args){pixels.push(args)}};assert(drawHuntZoneEdge(c,base));assert.equal(c.globalAlpha,.5);assert(pixels.length>10&&pixels.length<100);assert(pixels.every(([x,y,w,h])=>x>=2&&x<=14&&y>=102&&y<=114&&w===1&&h===1));
});
