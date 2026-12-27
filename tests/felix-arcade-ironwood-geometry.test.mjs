import test from 'node:test';
import assert from 'node:assert/strict';
import {createIronwoodSiegeGame,IRONWOOD_STAGES,IRONWOOD_ARENA_WIDTH} from '../src/felix-arcade-ironwood-siege.mjs';
import {IRONWOOD_LEGACY_ARENA_WIDTH,ironwoodPropX} from '../src/felix-arcade-ironwood-geometry.mjs';
const old=IRONWOOD_LEGACY_ARENA_WIDTH,wide=IRONWOOD_ARENA_WIDTH;
function oldSnapshot(stage,gateOpen=false){
 const g=createIronwoodSiegeGame({seed:42});g.start();const d=g.exportSave();delete d.arenaWidth;
 Object.assign(d,{stage,stageId:IRONWOOD_STAGES[stage].id,completed:IRONWOOD_STAGES.slice(0,stage+(gateOpen?1:0)).map(s=>s.id),mapSelected:stage,camera:stage*old+15,gateOpen,time:15,score:4321,kills:12});
 d.ratings=Object.fromEntries(d.completed.map(s=>[s,2]));
 const local=gateOpen?old-32:205;d.player.x=stage*old+local;d.player.hp=72;d.player.mana=44;
 d.enemies=gateOpen?[]:[{...d.enemies[0],x:stage*old+local+30,targetX:d.player.x}];d.props=d.props.map((p,i)=>({...p,x:Math.floor(i/2)*old+(i%2?285:104),hp:i===stage*2+1?0:p.hp}));
 d.drops=gateOpen?[{x:(stage+1)*old-17-20,y:166,kind:'heal',hearts:5,life:45}]:[{x:d.player.x+10,y:166,kind:'mana',life:20}];
 return d;
}
test('actual arena is 21.4 percent wider while source viewport and first cache stay native',()=>{
 assert.equal(wide,544);assert.equal(old,448);assert(wide/old>1.15&&wide/old<1.25);
 const g=createIronwoodSiegeGame({seed:42});g.start();assert.equal(g.snapshot().props[0].x,104);assert.equal(g.snapshot().props[1].x,381);
 assert.equal(g.exportSave().arenaWidth,wide);
 for(let i=0;i<2000;i++)g.update(1/60,{x:1});
 // Cannot skip a still-locked encounter; movement remains normal world units.
 assert(g.snapshot().player.x<=wide-17);assert.equal(g.getState().stage,1);
});
test('old active fight migrates once without changing actual combat offsets, health, mana, star record or loot',()=>{
 const stage=12,d=oldSnapshot(stage),g=createIronwoodSiegeGame();assert(g.importSave(d));
 let v=g.exportSave();assert.equal(v.player.x,stage*wide+205);assert.equal(v.enemies[0].x-v.player.x,30);assert.equal(v.enemies[0].targetX,v.player.x);assert.equal(v.drops[0].x-v.player.x,10);assert.equal(v.player.hp,72);assert.equal(v.player.mana,44);assert.equal(v.score,4321);assert.deepEqual(v.ratings,d.ratings);assert.equal(v.props[stage*2+1].hp,0);assert.equal(v.props[stage*2+1].x,ironwoodPropX(stage,1));
 const h=createIronwoodSiegeGame();assert(h.importSave(v));assert.deepEqual(h.snapshot(),g.snapshot());assert.equal(h.exportSave().arenaWidth,wide);
});
test('old open-gate player and completion heal remain at same actual distance from widened exit',()=>{
 const stage=6,d=oldSnapshot(stage,true),g=createIronwoodSiegeGame();assert(g.importSave(d));const v=g.exportSave();
 assert.equal(v.player.x,(stage+1)*wide-32);assert.equal(v.drops[0].x,(stage+1)*wide-37);
 for(let n=0;n<120&&g.getState().mode==='playing';n++)g.update(1/60,{x:1});
 assert.equal(g.getState().mode,'map');assert(g.getState().completedStages.includes(IRONWOOD_STAGES[stage].id));assert.equal(g.getState().mapUnlocked,stage+1);
});
