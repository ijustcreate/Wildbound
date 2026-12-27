import test from 'node:test';import assert from 'node:assert/strict';
import {emberLevel} from '../src/felix-arcade-ember-levels.mjs';
import {createEmberVanguardGame} from '../src/felix-arcade-ember-vanguard.mjs';
test('ward mounts are limited, rooted to real ledges, safe from gaps and vents, and absent from corridor/climb',()=>{
 let count=0;
 for(let stage=1;stage<=8;stage++){const lev=emberLevel(stage),mounts=lev.enemies.filter(o=>o.id==='ward_mount');assert.equal(mounts.length,[1,6,7,8].includes(stage)?2:0);
  for(const m of mounts){assert.ok(lev.platforms.some(a=>a.y===m.y&&m.x-12>=a.x&&m.x+12<=a.x+a.w));assert.ok(!lev.hazards.some(h=>h.y===m.y&&Math.abs(h.x-m.x)<h.w+18));assert.ok(m.x>100&&m.x<lev.len-320);count++;}
 }
 assert.equal(count,8);
});
test('actual fixed weapon aims, fires at a readable interval without moving, then is destroyed by regular player fire and saves persist',()=>{
 const g=createEmberVanguardGame({seed:14});g.start();let s=g.exportSave(),m=s.enemies.find(v=>v.id==='ward_mount');assert.ok(m);const uid=m.uid;
 s.player.x=m.x-65;s.player.y=m.y;s.player.inv=99;s.camX=Math.max(0,s.player.x-132);s.enemies=s.enemies.filter(v=>v.uid===uid);s.pods=[];m.shot=.39;assert.ok(g.importSave(s));g.setPaused(false);
 for(let n=0;n<18;n++)g.update(1/60,{});let a=g.inspect();assert.equal(a.hostiles.length,0);assert.equal(a.enemies[0].x,m.x);assert.equal(a.enemies[0].y,m.y);assert.ok(a.enemies[0].shot<.12);
 for(let n=0;n<13;n++)g.update(1/60,{});a=g.inspect();assert.equal(a.hostiles.length,1);assert.ok(a.hostiles[0].vx<0);assert.equal(a.enemies[0].x,m.x);assert.ok(a.enemies[0].shot>2);
 const before=a.score;for(let n=0;n<105;n++)g.update(1/60,{fire:true});a=g.inspect();assert.ok(!a.enemies.some(v=>v.uid===uid));assert.ok(a.score>=before+100);assert.ok(a.kills>=1);
 const save=g.exportSave(),h=createEmberVanguardGame();assert.ok(h.importSave(save));assert.deepEqual(h.exportSave(),save);
});
