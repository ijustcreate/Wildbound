import test from 'node:test';
import assert from 'node:assert/strict';
import {createFlamePath,validFlamePath,FLAME_CAP,flamePathStats,drawHuntArea} from '../src/felix-arcade-survivor-effects.mjs';
import {createSurvivorGame,WEAPONS} from '../src/felix-arcade-survivor.mjs';
import {SURVIVOR_ICON_IDS} from '../src/felix-arcade-survivor-icons.mjs';
test('Flame Path is real selectable skill and native 12px icon',()=>{
 assert.equal(WEAPONS.flamepath.title,'Flame Path');assert(SURVIVOR_ICON_IDS.includes('flamepath'));
 const g=createSurvivorGame({seed:17});g.start();const save=g.exportSave();
 save.mode='upgrade';save.choices=[{id:'w:flamepath',title:'Flame Path',description:WEAPONS.flamepath.description,icon:'flamepath',category:'SKILL'},{id:'w:wand',title:'Wand',description:'upgrade',category:'UPGRADE',icon:'wand'},{id:'heal',title:'Heal',description:'Heal',category:'ITEM',icon:'heart'}];
 assert(g.importSave(save));assert(g.chooseUpgrade(0));assert(g.getState().weapons.some(w=>w.id==='flamepath'&&w.level===1));
 for(let i=0;i<30;i++)g.update(1/60,{x:1});const a=g.inspect();assert(a.flamePath.patches.length>1);assert(a.flamePath.patches.at(-1).x>a.flamePath.patches[0].x);
 assert(a.flamePath.patches.every(v=>v.x<=a.player.x));
 const restored=createSurvivorGame({seed:1});assert(restored.importSave(g.exportSave()));assert.deepEqual(restored.inspect().flamePath,a.flamePath);
 assert(restored.restart());assert.equal(restored.inspect().counts.flamePatches,0);const old=g.exportSave();delete old.flamePath;assert(restored.importSave(old));assert.equal(restored.inspect().counts.flamePatches,0);
});
test('patches use a single nonstacking damage tick per enemy and distinct actual upgrade duration/damage',()=>{
 const trail=createFlamePath(), weak=flamePathStats(1,{damage:8,range:11}),strong=flamePathStats(5,{damage:19,range:15});
 assert(strong.duration>weak.duration);assert(strong.damage>weak.damage);
 for(const x of [100,112,124])assert(trail.deposit(x,100,weak));
 const near={x:112,y:100,def:{r:5}},far={x:200,y:100,def:{r:5}};const hits=[];
 for(let i=0;i<24;i++)trail.update(1/60,()=>[near,far],(e,a)=>hits.push([e,a]));
 assert.deepEqual(hits,[[near,8]]);
 trail.reset();trail.deposit(112,100,strong);
 for(let i=0;i<24;i++)trail.update(1/60,()=>[near,far],(e,a)=>hits.push([e,a]));
 assert.deepEqual(hits.at(-1),[near,19]);
 for(let i=0;i<140;i++)trail.update(1/60,()=>[],()=>{});assert.equal(trail.patches.length,1);assert(trail.patches[0].t>1);
 for(let i=0;i<220;i++)trail.update(1/60,()=>[],()=>{});assert.equal(trail.patches.length,0);
});
test('hard cap, reuse, validation, and no duplicate moving/idle deposit',()=>{
 const trail=createFlamePath(),stats=flamePathStats(5,{damage:22,range:16});
 for(let i=0;i<80;i++)trail.deposit(i*12+1,200,stats);assert.equal(trail.patches.length,FLAME_CAP);
 assert(!trail.deposit(trail.patches.at(-1).x,200,stats));assert(validFlamePath(trail.exportSave()));
 assert(!validFlamePath({clock:0,patches:[...trail.patches,trail.patches[0]]}));assert(!validFlamePath({clock:0,patches:[{...trail.patches[0],max:99}]}));
});
test('actual simulation damage from flame and upgraded save fixture',()=>{
 const run=level=>{
 const g=createSurvivorGame({seed:17});g.start();const d=g.exportSave();d.p.weapons=[{id:'flamepath',level,cd:0}];d.spawnClock=99;d.burstClock=99;d.enemies=d.enemies.slice(0,1).map(e=>({...e,x:d.p.x-12,y:d.p.y,hp:600,maxHp:600,age:4,slow:8,warning:0,attack:0}));assert(g.importSave(d));
 for(let i=0;i<42;i++)g.update(1/60,{x:1});const a=g.inspect();assert(a.flamePath.patches.length>1);assert(a.enemies[0].hp<600);return {damage:600-a.enemies[0].hp,duration:a.flamePath.patches[0].max};};
 const low=run(1),high=run(5);assert(high.damage>low.damage);assert(high.duration>low.duration);
});
test('AOE is filled in multiple feather bands, expands and fades, and restores alpha',()=>{
 const draws=[];let curr=0;const c={globalAlpha:1,beginPath(){},arc(x,y,r){curr=r},stroke(){draws.push(['stroke',curr,this.globalAlpha])},fill(){draws.push(['fill',curr,this.globalAlpha])}};
 drawHuntArea(c,30,20,50,'#ffffff',.1);const early=draws.splice(0);drawHuntArea(c,30,20,50,'#ffffff',.8);const late=draws.splice(0);assert.equal(c.globalAlpha,1);assert.equal(early.filter(v=>v[0]==='fill').length,3);assert(late[0][1]>early[0][1]);assert(late[0][2]<early[0][2]);drawHuntArea(c,30,20,50,'#ffffff',.5,'warning');assert.equal(draws[0][1],50);
});
